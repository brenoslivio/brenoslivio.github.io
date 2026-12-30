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

The homepage terminal resumes an idle NixOS guest (about 22 MB). It shows
selected systemd messages from the snapshot's original boot. The boot log
and animation controls share the first line.

The terminal runs commands as `brenoslivio` in `/home/brenoslivio`. The
[homepage programs](rebuild/terminal.sh) read the localized biography,
guitar player, help and fun fact from the checkout. Fastfetch reports the
guest's system information. The welcome line uses the running NixOS version
and hostname. Type `help` for the complete list of shortcuts.

- Tab completes commands and paths. Press it twice for ambiguous matches.
  Right arrow accepts a suggestion. Up and down recall previous commands.
- Try `cd works`, `ls`, `pwd` and `cd ..`. The worker starts each command in
  the selected guest directory. The browser turns the listing into links
  and adds the versioned CV download to the home directory listing.
- `top` repeatedly samples the guest with procps. Use P or M to sort
  by CPU or memory. Press Q or Escape to quit.
  Refreshes pause in background tabs.
- Type `nix build .#website` or select the command below the player. The
  fixed build runs in the original checkout, independent of the prompt path.

The browser handles line editing, history, navigation and clearing the
screen. The [worker command table](js/guest.mjs) restricts executable paths,
arguments and working directories. No visitor input is passed to a shell.
The private commands leave the normal coreutils available for the build.

Data Saver skips automatic startup. Static content remains available without
JSPI or if the guest takes longer than eight seconds to respond. System inspection
requires the guest. Skipping the animation reveals the page immediately.
An unused guest is released after two minutes or when leaving the page.

You can complete three builds, including builds inside previews.
Reloading the main page resets the count. Reloading a preview keeps it.
Failed and cancelled attempts don't count. The first run downloads
roughly 81 MB in total, including startup. Use HTTPS or localhost and a browser
with WebAssembly JSPI, Service Workers and Cache Storage. The timer runs
from the command or click through opening the iframe. The download counter
includes the data already fetched for that guest. Cancel stops the worker.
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

The ephemeral [ahimsa-website](rebuild/ahimsa-website.nix) host lives in
this flake and uses its locked nixpkgs. To build just the NixOS system
on an ARM64 Linux builder, run

```sh
nix build --no-link --print-out-paths .#nixosConfigurations.ahimsa-website.config.system.build.toplevel
```

[unkernel](https://github.com/pithings/unkernel/tree/8c60aa6) supplies
the ARM64 kernel and early boot in WebAssembly. NixOS runs its stage 2
init and starts systemd with a dedicated `website.target`. Its only
required service handles local commands from the worker. The guest has
no network interface to the outside or access to host directories.

1. The reference is the exact output of `nix build .#website`, including
   its default sitemap. The separate Pages build retains per-page Git dates.
   Run `nix hash path "$(readlink -f result)"` to get the reference NAR hash.
   Resolving the symlink ensures Nix hashes the actual website directory.
2. The disk contains the repository snapshot with its commit timestamp,
   locked nixpkgs, the NixOS system, Nix and the build inputs of the four
   original derivations. Two dry runs populate Nix's own evaluation cache
   before the disk is labelled `kwroot`. All four output paths must be absent.
3. CI boots `ahimsa-website`, waits for systemd, checks the outputs are
   absent again and saves an idle [unkernel snapshot](https://github.com/pithings/unkernel#save-and-restore-a-machine).
   A separate restore profiles disk reads and verifies a complete build.
   Its writes stay in a disposable overlay. The packer compresses disk
   blocks in first-read order. Identical prefetched blocks share a slot,
   and the remaining blocks stay available on demand.
4. Each build uses its own copy of the idle guest. The kernel, snapshot
   and read-only disk come from one manifest. The worker checks the OS,
   hostname and PID 1 before signalling readiness. Only the command or
   click starts prefetching build inputs and running `nix build .#website`.
   The worker streams guest output and runs
   `nix hash path .` inside the rebuilt output directory.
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
