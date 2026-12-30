import { boot, build, shell, output, terminalCommand, guestCommands } from './guest.mjs?v=7';

const base = '/rebuild/';
const log = text => postMessage({ log: text });
const phase = name => postMessage({ phase: name });
let downloaded = 0;

// Serialize terminal commands on the same guest, even during startup.
const ready = Promise.withResolvers();
let commands = ready.promise;
const { promise: requested, resolve: startBuild } = Promise.withResolvers();
self.onmessage = ({ data }) => {
    if (data === 'nix build .#website') {
        self.onmessage = null;
        startBuild();
        return;
    }
    if (!guestCommands.includes(data?.command)) return;
    commands = commands.then(async vm => {
        const result = await terminalCommand(vm, data.command, data.pt, data.directory);
        postMessage({ command: data.command, result });
        return vm;
    }).catch(fail);
};

async function fetchPart({ hash, bytes }) {
    const response = await fetch(base + hash + '.bin');
    if (!response.ok) throw Error('HTTP ' + response.status + ' ' + hash);
    const data = await response.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', data);
    const actual = Array.from(new Uint8Array(digest), v => v.toString(16).padStart(2, '0')).join('');
    if (data.byteLength !== bytes || actual !== hash) throw Error('SHA-256: ' + hash + '.bin');
    downloaded += bytes;
    postMessage({ downloaded });
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')),
        { headers: { 'Content-Type': 'application/wasm' } });
}

// Blocks are packed in first-read order. The remaining blocks are still
// addressable if this kernel reads a different part of the filesystem.
async function openDisk(manifest, snapshotReady) {
    const { size, chunks, group, prefetch } = manifest;
    const index = new Uint32Array(await (await fetchPart(manifest.index)).arrayBuffer());
    const cache = new Map();
    const pending = new Map();
    const blank = new Uint8Array(4096);
    function load(id) {
        if (!pending.has(id)) {
            pending.set(id, fetchPart(chunks[id]).then(r => r.arrayBuffer())
                .then(buffer => cache.set(id, new Uint8Array(buffer))));
        }
        return pending.get(id);
    }
    // Reserve bandwidth for the snapshot. Fetch the first two chunks
    // alongside it, then keep four requests in flight while Nix runs.
    let next = 0;
    async function preload() {
        await requested;
        if (next < Math.min(2, prefetch)) await load(next++);
        await snapshotReady;
        while (next < prefetch) await load(next++);
    }
    for (let i = 0; i < 4; i++) preload().catch(fail);

    async function transfer(off, views) {
        for (const view of views) {
            for (let i = 0; i < view.length;) {
                const block = Math.floor(off / 4096);
                const start = off % 4096;
                const n = Math.min(4096 - start, view.length - i);
                const slot = index[block] - 1;
                let data = blank;
                if (slot >= 0) {
                    const id = Math.floor(slot / group);
                    if (!cache.has(id)) await load(id);
                    const from = slot % group * 4096;
                    data = cache.get(id).subarray(from, from + 4096);
                }
                view.set(data.subarray(start, start + n), i);
                off += n;
                i += n;
            }
        }
    }
    return {
        size,
        read: (off, views) => transfer(off, views).catch(fail),
        write() { throw Error('Read-only root disk'); }
    };
}

function fail(error) {
    postMessage({ error: error.message || String(error) });
    self.close();
}

async function run() {
    const response = await fetch(base + 'manifest.json', { cache: 'no-cache' });
    if (!response.ok) throw Error('HTTP ' + response.status + ' /rebuild/manifest.json');
    const manifest = await response.json();
    if (manifest.bootLog) postMessage({ bootLog: manifest.bootLog });
    const snapshotReady = fetchPart(manifest.snapshot).then(r => r.arrayBuffer());
    const [{ createKernel, decodeSnapshot }, kernel, snapshot, disk] = await Promise.all([
        import(base + manifest.sdk + '/web.mjs'),
        fetchPart(manifest.kernel).then(r => WebAssembly.compileStreaming(r)),
        snapshotReady,
        openDisk(manifest, snapshotReady)
    ]);
    // The snapshot contains a booted, offline NixOS guest before the website build.
    phase('restore');
    const vm = await createKernel({
        kernel, distro: disk, restore: decodeSnapshot(new Uint8Array(snapshot)),
        log: msg => log(msg + '\n')
    });
    try {
        await shell(vm, boot, log);
        phase('ready');
        ready.resolve(vm);
        await requested;
        await commands;
        phase('build');
        await shell(vm, build, log);
        phase('verify');
        const files = await output(vm, manifest.narHash, log);
        postMessage({ files }, files.map(({ data }) => data.buffer));
    } finally {
        vm.stop();
    }
}

run().catch(fail);
