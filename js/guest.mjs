// The browser and the image profiler use the same guest. Neither gets a NIC.
export const environment = `cd /nix/site
export HOME=/nix/home
export PATH=/nix/tools/bin:/run/current-system/sw/bin:$PATH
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
export const boot = `export PATH=/run/current-system/sw/bin:$PATH
. /etc/os-release
host=$(uname -n)
init=$(cat /proc/1/comm)
test "$ID" = nixos
test "$host" = ahimsa-website
test "$init" = systemd
printf '%s | %s %s | %s (PID 1)\\n' "$host" "$NAME" "$(cat /run/current-system/nixos-version)" "$init"
uname -srm
`;
export const build = environment + `
nix --version
set -v
nix build .#website
`;

// Resolve both the command and the working directory from fixed lists here,
// on the worker side. No command line supplied by a visitor reaches a shell.
const home = '/home/brenoslivio';
const bin = '/run/current-system/sw/bin/';
const tools = '/usr/lib/terminal/';
const localized = ['whoami', 'guitar', 'help', 'funfact', 'fastfetch'];
const programs = new Map([
    ['ls', [bin + 'ls', '-1p']],
    ['pwd', [bin + 'pwd']],
    ['hostname', [bin + 'uname', '-n']],
    ['uname -a', [bin + 'uname', '-a']],
    ['date', [bin + 'date']],
    ['uptime', [tools + 'uptime']],
    ['free -h', [tools + 'free', '-h']],
    // The second sample measures the interval instead of time since boot.
    ['top', [tools + 'top', '-b', '-n', '2', '-d', '0.3', '-w', '100']],
    ['nix --version', [bin + 'nix', '--version']],
    ['cat /etc/os-release', [bin + 'cat', '/etc/os-release']],
    ['cat flake.nix', [bin + 'cat', home + '/flake.nix']],
    ['cat flake.lock', [bin + 'cat', home + '/flake.lock']]
]);
export const guestCommands = [...localized, ...programs.keys()];
export async function terminalCommand(vm, command, pt, directory = '') {
    if (!guestCommands.includes(command)) throw Error('Unknown terminal command');
    if (!['', 'works', 'faq', 'road'].includes(directory)) throw Error('Unknown directory');
    const [path, ...args] = programs.get(command) ?? [tools + command, pt ? 'pt-BR' : 'en'];
    const result = await vm.exec(path, args, {
        user: 'brenoslivio', cwd: directory ? home + '/' + directory : home,
        env: { PATH: tools + ':' + bin, LANG: 'C' }
    });
    if (result.exitCode !== 0 || !result.stdout.trim()) throw Error(result.stderr || command);
    if (command === 'top') return result.stdout.slice(result.stdout.lastIndexOf('top - ')).trimEnd();
    return localized.includes(command) && command !== 'fastfetch' ? result.stdout.trim() : result.stdout.trimEnd();
}

export async function shell(vm, script, log) {
    const proc = await vm.spawn('/bin/sh', ['-ec', script], { pty: false, user: 'root' });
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
    const options = { cwd: '/nix/site/result', user: 'root' };
    const hash = await vm.exec('/nix/tools/bin/nix', [
        '--offline', '--extra-experimental-features', 'nix-command', 'hash', 'path', '.'
    ], options);
    if (hash.exitCode !== 0) throw Error(hash.stderr || 'nix hash path failed');
    const actual = hash.stdout.trim();
    log(`Nix NAR hash: ${actual}\n`);
    if (!actual || actual !== expected) throw Error(`NAR hash mismatch. Expected ${expected}, got ${actual}`);

    const listing = await vm.exec('/run/current-system/sw/bin/find', ['.', '-type', 'f', '-print0'], options);
    if (listing.exitCode !== 0) throw Error('Could not list result/');
    const paths = listing.stdout.split('\0').filter(Boolean).map(p => p.slice(2)).sort();
    // Read paths, sizes and bytes from the guest, in bounded batches.
    const verified = [];
    for (let i = 0; i < paths.length; i += 32) {
        const batch = paths.slice(i, i + 32);
        const stat = await vm.exec('/run/current-system/sw/bin/stat', ['-c', '%s', '--', ...batch], options);
        const sizes = stat.stdout.trim().split('\n').map(Number);
        if (stat.exitCode !== 0 || sizes.length !== batch.length) throw Error('Could not read file sizes');
        const { stdout, exitCode } = await vm.exec('/run/current-system/sw/bin/cat', ['--', ...batch], { ...options, encoding: 'buffer' });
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
