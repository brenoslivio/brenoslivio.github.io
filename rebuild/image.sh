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
host=$(nix build --no-link --print-out-paths .#nixosConfigurations.ahimsa-website.config.system.build.toplevel)
procps=$(nix build --no-link --print-out-paths .#nixosConfigurations.ahimsa-website.pkgs.procps.out)
python3 rebuild/inputs.py "$host" "$procps" > "$work/paths"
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

# Unkernel supplies stage 1 and mounts this root beneath a private overlay.
# Provide devtmpfs links needed by NixOS before handing PID 1 to stage 2.
mkdir -p "$root"/{sbin,etc,root,home,dev,proc,sys,run,tmp,usr/lib,usr/bin}
chmod 1777 "$root/tmp"
ln -s usr/bin "$root/bin"
ln -s "$host/sw/bin/bash" "$root/usr/bin/sh"
# Private commands for the homepage. Keep coreutils whoami on the build PATH.
for command in whoami guitar help funfact fastfetch; do
  install -Dm755 "$root/nix/site/rebuild/terminal.sh" "$root/usr/lib/terminal/$command"
done
for command in top free uptime; do
  ln -s "$procps/bin/$command" "$root/usr/lib/terminal/$command"
done
# The public home contains links into the checkout. No generated pages or PDFs.
home="$root/home/brenoslivio"
mkdir -p "$home"/{works,faq,road}
ln -s /nix/site/flake.{nix,lock} "$home/"
for page in publications proceedings abstracts; do
  ln -s /nix/site/works/index.html "$home/works/$page.html"
done
for page in desktop nix ahimsa; do
  ln -s /nix/site/faq/index.html "$home/faq/$page.html"
done
ln -s /nix/site/road/index.html "$home/road/index.html"
echo nixos > "$root/usr/lib/kw-distro"
basename "$host" > "$root/usr/lib/kw-image"
cat > "$root/sbin/init" <<EOF
#!/bin/sh
export PATH=$host/sw/bin:/usr/bin:/bin
chown 1000:100 /home/brenoslivio
ln -sfn /proc/self/fd /dev/fd
ln -sfn /proc/self/fd/0 /dev/stdin
ln -sfn /proc/self/fd/1 /dev/stdout
ln -sfn /proc/self/fd/2 /dev/stderr
exec $host/init "\$@"
EOF
chmod 755 "$root/sbin/init"

# Stream store files directly into ext4. Preserve absolute symlink targets.
tar --format=gnu --owner=0 --group=0 --hard-dereference -cf - \
    -C "$root" bin sbin etc root home dev proc sys run tmp usr nix -C / "${paths[@]#/}" |
  mke2fs -q -F -t ext4 -O ^has_journal -N 240000 -b 4096 -d - "$work/nix.img" 2048M
node rebuild/profile.mjs "$work/$sdk/dist/node.mjs" "$work/nix.img" \
    "$work/reference.narhash" "$work/reads.json" "$work/idle.snap"
python3 rebuild/pack.py "$work/nix.img" "$work/reads.json" "$work/$sdk" \
    "$work/reference.narhash" "$work/idle.snap" "$dest"
