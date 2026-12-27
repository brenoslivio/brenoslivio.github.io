import { build, shell, output } from './guest.mjs?v=2';

const base = '/rebuild/';
const log = text => postMessage({ log: text });
const phase = name => postMessage({ phase: name });
let downloaded = 0;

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
async function openDisk(manifest) {
    const { size, chunks, group, prefetch } = manifest;
    const index = new Uint32Array(await (await fetchPart(manifest.index)).arrayBuffer());
    const cache = new Map();
    const pending = new Map();
    const writes = new Map();
    const blank = new Uint8Array(4096);
    function load(id) {
        if (!pending.has(id)) {
            pending.set(id, fetchPart(chunks[id]).then(r => r.arrayBuffer())
                .then(buffer => cache.set(id, new Uint8Array(buffer))));
        }
        return pending.get(id);
    }
    // Let Linux start while later Nix and Typst pages are in flight.
    let next = 0;
    async function preload() {
        while (next < prefetch) await load(next++);
    }
    for (let i = 0; i < 4; i++) preload().catch(fail);

    async function transfer(off, views, writing) {
        for (const view of views) {
            for (let i = 0; i < view.length;) {
                const block = Math.floor(off / 4096);
                const start = off % 4096;
                const n = Math.min(4096 - start, view.length - i);
                let data = writes.get(block);
                if (!data) {
                    const slot = index[block] - 1;
                    data = blank;
                    if (slot >= 0 && (!writing || n !== 4096)) {
                        const id = Math.floor(slot / group);
                        if (!cache.has(id)) await load(id);
                        const from = slot % group * 4096;
                        data = cache.get(id).subarray(from, from + 4096);
                    }
                    if (writing) {
                        data = data.slice();
                        writes.set(block, data);
                    }
                }
                if (writing) data.set(view.subarray(i, i + n), start);
                else view.set(data.subarray(start, start + n), i);
                off += n;
                i += n;
            }
        }
    }
    return {
        size,
        read: (off, views) => transfer(off, views, false).catch(fail),
        write: (off, views) => transfer(off, views, true).catch(fail)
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
    const [{ createKernel }, kernel, disk] = await Promise.all([
        import(base + manifest.sdk + '/web.mjs'),
        fetchPart(manifest.kernel).then(r => WebAssembly.compileStreaming(r)),
        openDisk(manifest)
    ]);
    const vm = await createKernel({ kernel, memoryMiB: 1280, disks: [disk], log: msg => log(msg + '\n') });
    try {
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
