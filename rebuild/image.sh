#!/usr/bin/env bash
# Run from the repository root on aarch64-linux with Node 24.
set -euo pipefail
dest=$(realpath -m "${1:?supply an empty directory for the image assets}")
work=$(mktemp -d)
trap 'rm -r -- "$work"' EXIT
sdk=unkernel-0.3.0-261211-8c60aa6
curl -fsSL --retry 3 "https://registry.npmjs.org/unkernel/-/$sdk.tgz" -o "$work/sdk.tgz"
expected='jT9F0JIsmmdXmi2217tgIWDaE5HtquEUkrlj8mhFLBdKhTqlXebkZUqVgoavG6YUThvKMOQB9dnZreEOrpn+8g=='
test "$(openssl dgst -sha512 -binary "$work/sdk.tgz" | openssl base64 -A)" = "$expected"
mkdir "$work/$sdk"
tar -xzf "$work/sdk.tgz" --strip-components=1 -C "$work/$sdk"

# No Pages-specific sitemap override. This is the literal guest command.
nix build .#website
# Hash the output directory, not the result symlink pointing into the store.
nix hash path "$(readlink -f result)" > "$work/reference.narhash"
metadata=$(nix flake metadata --json .)
snapshot=$(jq -er .path <<<"$metadata")
epoch=$(jq -er .lastModified <<<"$metadata")
# Nix CLI, DB schema and derivation JSON version must match the lock.
nix=$(nix build --no-link --print-out-paths --impure --expr \
  '(builtins.getFlake (toString ./.)).inputs.nixpkgs.legacyPackages.aarch64-linux.nix.out')
e2fs=$(nix build --no-link --print-out-paths --impure --expr \
  '(builtins.getFlake (toString ./.)).inputs.nixpkgs.legacyPackages.aarch64-linux.e2fsprogs.bin')
export PATH="$nix/bin:$e2fs/bin:$PATH"
python3 rebuild/inputs.py > "$work/paths"
test "$(head -1 "$work/paths")" = "$nix"
mapfile -t paths < <(tail -n +2 "$work/paths")
root="$work/root"
mkdir -p "$root/nix"/{store,home,site}
ln -s "$nix" "$root/nix/tools"
cp -R "$snapshot/." "$root/nix/site/"
chmod -R u+w "$root/nix/site"
find "$root/nix/site" -exec touch -h -d "@$epoch" {} +
cmp flake.nix "$root/nix/site/flake.nix"
cmp flake.lock "$root/nix/site/flake.lock"
test ! -e "$root/nix/site/result"
nix-store --dump-db "${paths[@]}" | nix-store --store "$root" --option use-sqlite-wal false --load-db

# Stream store files directly into ext4. Preserve absolute symlink targets.
tar --format=gnu --owner=0 --group=0 --hard-dereference --transform='flags=r;s,^nix/,,' \
    -cf - -C "$root" nix/store nix/var nix/home nix/tools nix/site -C / "${paths[@]#/}" |
  mke2fs -q -F -t ext4 -O ^has_journal -N 200000 -b 4096 -d - "$work/nix.img" 1600M
node rebuild/profile.mjs "$work/$sdk/dist/node.mjs" "$work/nix.img" \
    "$work/reference.narhash" "$work/reads.json"
python3 rebuild/pack.py "$work/nix.img" "$work/reads.json" "$work/$sdk" \
    "$work/reference.narhash" "$dest"
