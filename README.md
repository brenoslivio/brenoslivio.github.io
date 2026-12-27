# breno.science

My academic website: <https://breno.science>. Contact: <breno@breno.science>.

## Building and previewing the site

With Nix flakes enabled, run these commands from the repository root.

```sh
nix run                # Serve the built site at http://127.0.0.1:8000
nix build              # Build the website and all three PDFs in result/
nix build .#cv         # Build result/cv.pdf
nix build .#cv-short   # Build result/cv-short.pdf
nix build .#media-coverage  # Build result/media-coverage.pdf
nix develop            # Open a shell with the build tools
nix flake check        # Validate the site and the links inside the PDFs
```

Restart the server to rebuild after edits. Use `nix run . -- 8080` to change
the port. When adding new source files, use `git add` so the flake sees them.

`nix build` is shorthand for `nix build .#website`. Each build points
`result` at its output in the Nix store. Use `-o` to keep separate links,
for example `nix build .#cv -o result-cv`. The three PDFs depend only on the
Typst sources, data and toolchain, so editing CSS reuses them.

For writable copies, `nix run .#cv` compiles all three preview PDFs in
`capybara/` and `nix run .#build` assembles the site in `_site/`.

## Reproducing the Pages build

The Nix sandbox has no Git history. By default, `nix build` and `nix run`
use the revision date (UTC) for every sitemap entry. Pages supplies a dated
sitemap from the full checkout. To reproduce that build and ask Nix to
rebuild and compare all four outputs, run the following in Bash.

```sh
dates=$(mktemp)
nix develop -c python3 capybara/scripts/update-sitemap.py "$dates"
nix build --override-input sitemap "path:$dates"
nix flake check --override-input sitemap "path:$dates"
nix build --override-input sitemap "path:$dates" --no-link --rebuild .#cv .#cv-short .#media-coverage .#website
rm "$dates"
```

The override applies only to these commands and leaves `flake.lock` intact.
After Nix fetches the pinned dependencies, compilation works offline.

## Deployment

GitHub Actions builds the site, both CVs and the media coverage report on
pull requests and pushes to `main`. Successful builds on `main` deploy the contents of `result/` to GitHub
Pages. The build versions PDF download links using Nix archive (NAR) hash prefixes. Generated
PDFs and versioned HTML stay out of Git.

See [the CV guide](capybara/README.md) for editing, previews, and build details.

## Rebuilding in the browser

Click **Did I take reproducibility too far?** below the guitar player.
You can complete three builds, including builds inside previews.
Reloading the main page resets the count. Reloading a preview keeps it.
Failed and cancelled attempts don't count. The first run downloads
roughly 100 MB on demand. Use HTTPS or localhost and a browser with WebAssembly
JSPI, Service Workers and Cache Storage. The timer includes downloads,
compilation, verification and opening the iframe. Cancel stops the worker.
Close or `clear` removes the preview and its cached files.

Pages runs [the image builder](rebuild/image.sh) on ARM64 Linux. To reproduce
that step on an ARM64 Linux machine with Nix flakes, Node 24, Python 3, jq,
OpenSSL, curl and GNU tar, run these commands from the checkout.

```sh
bash rebuild/image.sh result-rebuild
nix run
```

The local preview server also accepts a copy of the generated `rebuild/`
directory as `result-rebuild/`. Regenerate it after changing the site.
The regular website derivation stays independent of its VM image.

1. The reference is the exact output of `nix build .#website`, including
   its default sitemap. The separate Pages build retains per-page Git dates.
   Run `nix hash path "$(readlink -f result)"` to get the reference NAR hash.
   Resolving the symlink ensures Nix hashes the actual website directory.
2. The disk contains the repository snapshot with its commit timestamp,
   locked nixpkgs, Nix and the build inputs of the four original derivations.
   [unkernel](https://github.com/pithings/unkernel/tree/8c60aa6) boots Linux
   ARM64 without networking. Two dry runs populate Nix's own evaluation
   cache. The image builder checks that all four output paths are absent.
3. A separate disposable boot records block reads and verifies the result.
   Its writes stay in memory. The packer compresses the original disk in
   first-read order and keeps the remaining blocks available on demand.
4. Each browser build starts with fresh writable storage. The worker streams
   guest output and runs `nix hash path .` inside the rebuilt output directory.
   The preview opens only if this NAR hash matches the reference. Downloaded
   VM chunks have separate SHA-256 checks. The Service Worker only controls previews under
   `/js/rebuilt/`. The live site is never used as a fallback for missing files.

To test a running preview in a fresh Chromium context, set `CHROMIUM` to
the executable path and run the browser test from a temporary directory.

```sh
testdir=$(mktemp -d)
npm install --prefix "$testdir" --ignore-scripts playwright-core@1.66.1
cp rebuild/browser.mjs "$testdir/"
RECURSIVE=1 node "$testdir/browser.mjs" http://127.0.0.1:8000/
node "$testdir/browser.mjs" http://127.0.0.1:8000/pt-br/
```

## Road pages and sitemap

Both Road pages use the events and locations in [data/road.json](data/road.json).
Each event has a stable ID, an ISO start date for sorting, and English and
Portuguese copy. Use `based` for a home-base pin and `from` for a documented
move. Optional bilingual groups reference event IDs in reading order. The tour sorts
groups by their newest member and shows ungrouped events individually.
To preview the generated pages, run `nix run` and open `/road/` or `/pt-br/road/`.

Keep only canonical page URLs in `sitemap.xml`. Pages and `nix run .#build`
derive `lastmod` from each page’s Git history, including the shared Road data
and renderer. The local `_site/` build also accounts for uncommitted content edits.
Use a full Git checkout for accurate dates. When adding a page, update
`PAGE_PAIRS` in `capybara/scripts/check-site.py` and list any additional content
sources in `capybara/scripts/update-sitemap.py`.
