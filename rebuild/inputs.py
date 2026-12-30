"""Find the actual build inputs of the repository's four ARM64 derivations."""
import json
import sys
from pathlib import Path
from subprocess import check_output

STORE = Path('/nix/store')


def read(command, *args):
    return check_output([command, *args], text=True).strip()


def drv(path):
    data = json.loads(read('nix', 'derivation', 'show', path))
    return next(iter(data['derivations'].values()))


def inputs():
    # Use Nix from the locked package set for the VM too.
    nixpkgs = read('nix', 'eval', '--impure', '--raw', '--expr',
                   '(builtins.getFlake (toString ./.)).inputs.nixpkgs.outPath')
    nix = read('nix', 'eval', '--impure', '--raw', '--expr',
               f'(import {nixpkgs} {{ system = "aarch64-linux"; }}).nix.outPath')
    packages = ('website', 'cv', 'cv-short', 'media-coverage')
    targets = [drv('.#packages.aarch64-linux.' + name) for name in packages]
    excluded = {d['env']['out'] for d in targets}
    roots = {nix, nixpkgs}
    for d in targets:
        for name, spec in d['inputs']['drvs'].items():
            dep = drv(STORE / name)
            for output in spec['outputs']:
                roots.add(str(STORE / dep['outputs'][output]['path']))
    return nix, sorted(roots - excluded), excluded


if __name__ == '__main__':
    nix, roots, excluded = inputs()
    paths = read('nix-store', '--query', '--requisites', *sys.argv[1:], *roots).splitlines()
    if excluded.intersection(paths):
        raise RuntimeError('Generated output in the dependency closure')
    print(nix)
    print(*paths, sep='\n')
