// Only dry runs may populate the disk. Snapshot the idle NixOS guest, then
// profile a separate restore so the published state never sees build outputs.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { boot, build, environment, shell, output, terminalCommand } from '../js/guest.mjs';

const [sdk, image, reference, profile, snapshot] = process.argv.slice(2);
const { createKernel, encodeSnapshot, decodeSnapshot } = await import(pathToFileURL(sdk));
const log = text => process.stdout.write(text);
const checkEmpty = `
    test ! -e /nix/site/result
    for p in /nix/store/*-cv /nix/store/*-cv-short /nix/store/*-media-coverage /nix/store/*-breno.science; do
        test ! -e "$p"
    done
`;
const setup = await createKernel({ memoryMiB: 1280, disks: [{ kind: 'file', path: image }] });
try {
    // The first traversal discovers the root attributes, the next caches
    // packages.aarch64-linux.website under that root in Nix's eval cache.
    await shell(setup, `
        mkdir -p /mnt /nix
        mount -t ext4 -o noatime /dev/wda /mnt
        mount --bind /mnt/nix /nix
        ${environment}
        nix build --dry-run .#website
        nix build --dry-run .#website
        ${checkEmpty}
        cd /
        sync
        umount /nix
        umount /mnt
    `, log);
} finally {
    setup.stop();
    await setup.exited;
}

// Only the second boot should discover the disk as a distro.
execFileSync('e2label', [image, 'kwroot']);
const fd = fs.openSync(image, 'r');
const reads = new Set();
const disk = {
    size: fs.fstatSync(fd).size,
    read(off, views) {
        for (const view of views) {
            const end = off + view.length;
            for (let b = Math.floor(off / 4096); b * 4096 < end; b++) reads.add(b);
            if (fs.readSync(fd, view, 0, view.length, off) !== view.length) throw Error('Short disk read');
            off = end;
        }
    },
    write() { throw Error('Read-only root disk'); }
};
// Capture only after systemd has finished starting services.
const idle = await createKernel({ memoryMiB: 896, distro: disk });
const consoleOutput = new Response(idle.output).text();
try {
    await shell(idle, boot + `
        /run/current-system/systemd/bin/systemctl is-system-running --wait
        ${checkEmpty}
    `, log);
    fs.writeFileSync(snapshot, encodeSnapshot(await idle.snapshot({ stop: true })));
} finally {
    idle.stop();
    await idle.exited;
}

// Keep a short excerpt from this exact boot. Never publish the full console.
const bootLog = stripVTControlCharacters(await consoleOutput)
    .split(/[\r\n]+/)
    .filter(line => /^\[\s*\d+\.\d+\] systemd\[1\]: (Detected architecture |Hostname set to |Reached target Browser build environment|Started Unkernel local process transport)/.test(line))
    .join('\n');
if (!bootLog) throw Error('Missing NixOS boot log');

// Prefetch only what a browser needs after resuming, excluding boot-only reads.
reads.clear();
const vm = await createKernel({ distro: disk, restore: decodeSnapshot(fs.readFileSync(snapshot)) });
try {
    const narHash = fs.readFileSync(reference, 'utf8').trim();
    await shell(vm, boot + checkEmpty, log);
    for (const pt of [false, true]) {
        const page = fs.readFileSync(pt ? 'pt-br/index.html' : 'index.html', 'utf8');
        for (const command of ['whoami', 'guitar', 'help', 'funfact']) {
            const html = await terminalCommand(vm, command, pt);
            const expected = page.split(`<!-- ${command} -->`)[1]?.split(`<!-- /${command} -->`)[0].trim();
            if (html !== expected) throw Error(`Unexpected ${command} output`);
            console.log(`Verified ${command} (${pt ? 'pt-BR' : 'en'}) in ahimsa-website`);
        }
    }
    for (const [directory, expected] of [
        ['', ['faq/', 'flake.lock', 'flake.nix', 'road/', 'works/']],
        ['works', ['abstracts.html', 'proceedings.html', 'publications.html']],
        ['faq', ['ahimsa.html', 'desktop.html', 'nix.html']],
        ['road', ['index.html']]
    ]) {
        const listing = await terminalCommand(vm, 'ls', false, directory);
        const cwd = await terminalCommand(vm, 'pwd', false, directory);
        if (listing !== expected.join('\n') || cwd !== '/home/brenoslivio' + (directory ? '/' + directory : '')) {
            throw Error('Unexpected home contents: ' + cwd + '\n' + listing);
        }
    }
    for (const [command, pattern] of [
        ['hostname', /^ahimsa-website$/], ['uname -a', /Linux ahimsa-website/],
        ['free -h', /Mem:/], ['uptime', /load average/], ['date', /\d\d:\d\d/],
        ['top', /\b1 root .*systemd/], ['nix --version', /nix \(Nix\)/],
        ['cat /etc/os-release', /ID="?nixos/]
    ]) {
        const text = await terminalCommand(vm, command, false);
        if (!pattern.test(text)) throw Error(command + ': ' + text);
    }
    for (const path of ['flake.nix', 'flake.lock']) {
        const file = await terminalCommand(vm, 'cat ' + path, false);
        if (file !== fs.readFileSync(path, 'utf8').trimEnd()) throw Error('Unexpected ' + path);
    }
    const info = await terminalCommand(vm, 'fastfetch', false);
    if (!info.includes('brenoslivio@ahimsa-website') || !info.includes('NixOS') || !info.includes('Linux')) {
        throw Error('Unexpected Fastfetch output: ' + info);
    }
    console.log(info);
    await shell(vm, build, log);
    const files = await output(vm, narHash, log);
    for (const name of ['cv', 'cv-short', 'media-coverage']) {
        if (!files.some(file => file.path === `capybara/${name}.pdf`)) throw Error(`Missing ${name}.pdf`);
    }
    fs.writeFileSync(profile, JSON.stringify({ bootLog, reads: [...reads] }));
    console.log(`Verified NAR hash for ${files.length} files. Read ${reads.size} disk blocks.`);
} finally {
    vm.stop();
    fs.closeSync(fd);
}
