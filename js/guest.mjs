// The browser and the image profiler use the same guest. Neither gets a NIC.
export const mount = `mkdir /nix
mount -t ext4 -o noatime /dev/wda /nix
cd /nix/site
export HOME=/nix/home
export PATH=/nix/tools/bin:$PATH
export NIX_CONFIG='experimental-features = nix-command flakes
sandbox = false
build-users-group =
substituters =
flake-registry =
max-jobs = 1
cores = 1
use-sqlite-wal = false
fsync-metadata = false
log-lines = 50'
`;
export const build = mount + `uname -srm
nix --version
set -v
nix build .#website
`;

export async function shell(vm, script, log) {
    const proc = await vm.spawn('/bin/sh', ['-ec', script], { pty: false });
    await proc.stdin.close();
    async function stream(pipe) {
        const reader = pipe.pipeThrough(new TextDecoderStream()).getReader();
        while (true) {
            const { done, value } = await reader.read();
            if (done) return;
            log(value);
        }
    }
    await Promise.all([stream(proc.stdout), stream(proc.stderr)]);
    const end = await proc.ended;
    if (end.type !== 'exit' || end.code !== 0) throw Error('Linux: ' + JSON.stringify(end));
}

// Hash the complete output inside Linux before copying anything into the preview.
export async function output(vm, expected, log) {
    const cwd = '/nix/site/result';
    const hash = await vm.exec('/nix/tools/bin/nix', [
        '--offline', '--extra-experimental-features', 'nix-command', 'hash', 'path', '.'
    ], { cwd });
    if (hash.exitCode !== 0) throw Error(hash.stderr || 'nix hash path failed');
    const actual = hash.stdout.trim();
    log(`Nix NAR hash: ${actual}\n`);
    if (!actual || actual !== expected) throw Error(`NAR hash mismatch. Expected ${expected}, got ${actual}`);

    const listing = await vm.exec('/bin/find', ['.', '-type', 'f', '-print0'], { cwd });
    if (listing.exitCode !== 0) throw Error('Could not list result/');
    const paths = listing.stdout.split('\0').filter(Boolean).map(p => p.slice(2)).sort();
    // Read paths, sizes and bytes from the guest, in bounded batches.
    const verified = [];
    for (let i = 0; i < paths.length; i += 32) {
        const batch = paths.slice(i, i + 32);
        const stat = await vm.exec('/bin/stat', ['-c', '%s', '--', ...batch], { cwd });
        const sizes = stat.stdout.trim().split('\n').map(Number);
        if (stat.exitCode !== 0 || sizes.length !== batch.length) throw Error('Could not read file sizes');
        const { stdout, exitCode } = await vm.exec('/bin/cat', ['--', ...batch], { cwd, encoding: 'buffer' });
        let offset = 0;
        for (const [index, path] of batch.entries()) {
            const size = sizes[index];
            const data = stdout.slice(offset, offset + size);
            verified.push({ path, data });
            offset += size;
        }
        if (exitCode !== 0 || offset !== stdout.length) throw Error('Could not read result/');
    }
    return verified;
}
