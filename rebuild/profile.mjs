// Two separate boots. Only Nix's own dry runs can modify the published disk.
// The profiling build writes exclusively to an ephemeral copy-on-write disk.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build, mount, shell, output } from '../js/guest.mjs';

const [sdk, image, reference, profile] = process.argv.slice(2);
const { createKernel } = await import(pathToFileURL(sdk));
const log = text => process.stdout.write(text);
const options = { memoryMiB: 1280 };
const setup = await createKernel({ ...options, disks: [{ kind: 'file', path: image }] });
try {
    // The first traversal discovers the root attributes, the next caches
    // packages.aarch64-linux.website under that root in Nix's eval cache.
    await shell(setup, mount + `
        nix build --dry-run .#website
        nix build --dry-run .#website
        test ! -e result
        for p in /nix/store/*-cv /nix/store/*-cv-short /nix/store/*-media-coverage /nix/store/*-breno.science; do
            test ! -e "$p"
        done
        cd /
        sync
        umount /nix
    `, log);
} finally {
    setup.stop();
    await setup.exited;
}

const fd = fs.openSync(image, 'r');
const reads = new Set();
const writes = new Map();
function transfer(off, views, writing) {
    for (const view of views) {
        for (let i = 0; i < view.length;) {
            const block = Math.floor(off / 4096);
            const start = off % 4096;
            const n = Math.min(4096 - start, view.length - i);
            let buf = writes.get(block);
            if (!buf) {
                buf = new Uint8Array(4096);
                if (!writing || n < 4096) {
                    fs.readSync(fd, buf, 0, 4096, block * 4096);
                    reads.add(block);
                }
                if (writing) writes.set(block, buf);
            }
            if (writing) buf.set(view.subarray(i, i + n), start);
            else view.set(buf.subarray(start, start + n), i);
            i += n;
            off += n;
        }
    }
}
const disk = {
    size: fs.fstatSync(fd).size,
    read: (off, views) => transfer(off, views, false),
    write: (off, views) => transfer(off, views, true)
};
const vm = await createKernel({ ...options, disks: [disk] });
try {
    const narHash = fs.readFileSync(reference, 'utf8').trim();
    await shell(vm, build, log);
    const files = await output(vm, narHash, log);
    for (const name of ['cv', 'cv-short', 'media-coverage']) {
        if (!files.some(file => file.path === `capybara/${name}.pdf`)) throw Error(`Missing ${name}.pdf`);
    }
    fs.writeFileSync(profile, JSON.stringify([...reads]));
    console.log(`Verified NAR hash for ${files.length} files. Read ${reads.size} disk blocks.`);
} finally {
    vm.stop();
    fs.closeSync(fd);
}
