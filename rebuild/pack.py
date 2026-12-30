"""Index the unmodified ext4 image in first-read order, sharing identical blocks."""
from hashlib import sha256
from pathlib import Path
import gzip
import json
import mmap
import shutil
import struct
import sys

BLOCK = 4096
GROUP = 1024


def pack(image, profile, sdk, ref, snapshot, dest):
    dest.mkdir(parents=True, exist_ok=True)
    for name in ('LICENSE', 'LICENSE-MIT', 'THIRD-PARTY.md'):
        shutil.copyfile(sdk / name, dest / name)
    runtime = dest / sdk.name
    (runtime / '_chunks').mkdir(parents=True, exist_ok=True)
    for name in ('web.mjs', '_chunks/core.mjs'):
        shutil.copyfile(sdk / 'dist' / name, runtime / name)

    def archive(data):
        compressed = gzip.compress(data, compresslevel=6, mtime=0)
        digest = sha256(compressed).hexdigest()
        (dest / (digest + '.bin')).write_bytes(compressed)
        return dict(hash=digest, bytes=len(compressed))

    kernel = archive((sdk / 'dist/unkernel.wasm').read_bytes())
    idle = archive(snapshot.read_bytes())
    trace = json.loads(profile.read_text())
    with image.open('rb') as disk, mmap.mmap(disk.fileno(), 0, access=mmap.ACCESS_READ) as raw:
        size = len(raw)
        index = bytearray(size // BLOCK * 4)
        hot = dict.fromkeys(trace['reads'])
        chunks = []
        blank = bytes(BLOCK)
        # The checkout and its Nix store copy share large media files.
        # Retain only prefetched blocks as keys to bound packing memory.
        slots = {}

        def bundle(blocks):
            pending = bytearray()
            for b in blocks:
                data = raw[b * BLOCK:(b + 1) * BLOCK]
                if data == blank:
                    continue
                slot = slots.get(data)
                if slot is None:
                    # One-based slot, zero represents a hole.
                    slot = len(chunks) * GROUP + len(pending) // BLOCK + 1
                    if b in hot:
                        slots[data] = slot
                    pending.extend(data)
                    if len(pending) == BLOCK * GROUP:
                        chunks.append(archive(pending))
                        pending.clear()
                struct.pack_into('<I', index, b * 4, slot)
            if pending:
                chunks.append(archive(pending))

        bundle(hot)
        prefetch = len(chunks)
        bundle(i for i in range(size // BLOCK) if i not in hot)
    manifest = dict(sdk=sdk.name, kernel=kernel, snapshot=idle, bootLog=trace['bootLog'],
                    index=archive(index), size=size,
                    group=GROUP, prefetch=prefetch, chunks=chunks, narHash=ref.read_text().strip())
    (dest / 'manifest.json').write_text(json.dumps(manifest, separators=(',', ':')))
    print('Prefetch bytes:', sum(c['bytes'] for c in chunks[:prefetch]), 'kernel:', kernel['bytes'], 'snapshot:', idle['bytes'])


if __name__ == '__main__':
    pack(*map(Path, sys.argv[1:]))
