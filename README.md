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
Pages. The build versions PDF download links using SHA-256 prefixes. Generated
PDFs and versioned HTML stay out of Git.

See [the CV guide](capybara/README.md) for editing, previews, and build details.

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
