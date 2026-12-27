# Curriculum vitae

Two traditional academic CVs share one content file:

- `cv.pdf`: full CV (five pages), built by CI and linked by the website.
- `cv-short.pdf`: abbreviated CV (two pages).

Both versions include all publication entries, grouped by authorship and review status,
and the same bioinformatics tools list. The short CV selects entries and omits
some complete details, keeping the full CV's wording except for concise
presentation-topic summaries. Research Software and Resources appears only in
the full CV, leaving room for larger type and more spacing in the short CV.
The short CV also omits the header's Research Interests paragraph; both versions
retain the detailed PhD research description under Education.
The short CV uses 10.25-point body text and 13-point section headings. Dates sit
in a left column, with titles and descriptions aligned together in the right
column, as in the full CV. Margins of 17 mm horizontally and 13 mm vertically
keep the indented layout within two pages.
The PhD research description appears above the thesis title in both versions.
The short CV uses 0.38em line leading and 0.4em entry spacing, with larger 0.6em
gaps in Employment History. The compact skills rows
use 0.3em spacing. This keeps distinct roles separated within two pages without
reducing the font size.
Selected presentations show the year, conference, oral presentation type, and
research subject, with a link on the conference name. Exact dates, session codes,
full titles, author lists, and the BAGECO flash talk remain in the full CV.
Both versions include every publication. The short CV uses 9.5-point
citations with 0.36em line leading and 0.25em list spacing to keep it within two pages.
It retains all three reviewing journals, efestus leadership and TechShift Summit
participation, and HIDA-sponsored instructor training. The BSc entry includes
specialisations, GPA, rank, the 600-hour research thesis and its title, and the supervisor.
Both versions include the 2026 evaluator role at the 34th SIICUSP under Academic
Service. The full CV adds the official Portuguese event name; the short CV uses
only the shared opening text, with the subsection label and year inline.

Each CV links to the other version beside the name. Only the full CV links to
`media-coverage.pdf` at the end of the Research interests paragraph. Publish all three
PDFs together so the links also work in downloaded copies with internet access.
Page counts describe the current content; review pagination after adding details.

## Files

```text
capybara/
├── src/
│   ├── icons/         # ORCID, GitHub, and LinkedIn SVGs and their MIT licence
│   ├── content.typ    # All CV content, funding calculations, and section order
│   ├── style.typ      # Typography, icons, colours, and layout helpers
│   ├── cv.typ         # Full CV entry point
│   ├── cv-short.typ   # Abbreviated CV entry point
│   └── media-coverage.typ  # A4 report with linked headlines
├── data/
│   └── metrics.json   # Citation counts and actual snapshot dates
├── scripts/
│   ├── build.sh       # Assemble the site and version the PDF links
│   └── check-site.py  # Validate hashes, download links, and metadata
└── README.md
```

## Editing

Use British English in CV prose and labels. Preserve the original spelling of
published paper and presentation titles, official project and course names, and
URLs. Both PDFs use the British English language setting.

Most edits belong in [`src/content.typ`](src/content.typ). Comment banners mark
sections, with funding records, bibliography entries, and presentation citations
alongside the functions that display them. Search for the section name to jump
to it. The header and research interests are at the beginning; `document()` at
the end controls section order and page breaks.

Each section takes a `short` argument. Keep a single shared wording for every
included sentence, entry title, and link label. Use `if not short` or entry
selection to omit details; presentation-topic summaries are the exception to
shared wording and must remain faithful to the full titles. Formatting
may differ: combine bullets into paragraphs, place dates inline, or omit
subheadings. Version-switch links, document metadata, and footer labels also
differ by version.
The two entry files only call `document()` with the appropriate option.

- Edit [`src/style.typ`](src/style.typ) for fonts, colours, icons, and spacing.
- Edit [`data/metrics.json`](data/metrics.json) for citation counts and their
  actual retrieval dates.
- Update publication entries and their status grouping when a preprint or
  accepted paper is published.
- Edit [`src/media-coverage.typ`](src/media-coverage.typ) to update the report.
  Keep each outlet’s entries together. The report counts entries and outlets
  automatically. Update the archive date when revising the report.
- Rebuild the PDFs after editing and check their pagination.

## Build and deployment

[The Pages workflow](../.github/workflows/pages.yml) runs on pull requests,
pushes to `main`, and manual dispatch. It builds the site with `nix build`,
checks the PDF links and compares a rebuild of all four packages before
uploading the site. Only builds
on `main` deploy to GitHub Pages. Failed builds leave the live site unchanged.

The repository's Pages publishing source must be **GitHub Actions**, with
`breno.science` retained as the custom domain. No generated PDFs, link manifests,
or versioned HTML need to be committed.

The website output in `result/` contains public assets, the three PDFs, and
`capybara/cv-versions.json`. It never edits source HTML or local preview PDFs.
The uploaded `github-pages` artifact is available from the workflow run, and the
run summary lists all three versioned download URLs. PR artifacts are for review;
their URLs do not become live unless deployed from `main`.

### Building the PDFs

From the repository root, build the same PDFs that the website publishes.

```sh
nix build .#cv -o result-cv               # result-cv/cv.pdf
nix build .#cv-short -o result-cv-short   # result-cv-short/cv-short.pdf
nix build .#media-coverage -o result-media # result-media/media-coverage.pdf
```

The [flake lock](../flake.lock) pins a revision of `nixos-unstable` that
provides Typst and both imported packages. The sandbox needs no user cache
or system fonts. See [the site guide](../README.md#reproducing-the-pages-build)
for the full build and reproducibility checks.

### Local previews

Open `src/cv.typ`, `src/cv-short.typ` or `src/media-coverage.typ` in Tinymist. The VS Code tasks
**Preview full academic CV**, **Preview abbreviated academic CV**, and
**Preview both academic CVs** compile ignored PDFs under `capybara/` without
hashing or modifying website links. **Ctrl+Shift+B** previews both.

Tinymist uses `capybara/` as the root, disables system fonts, and exports to
`$root/$name`. Automatic export is disabled. The PDF export button remains
available. Preview PDFs link to the stable public PDF URLs without a query string.

From the repository root, run `nix run .#cv` to compile all three preview PDFs.
To compile one PDF directly in `nix develop` or with an installed Typst
CLI, use the corresponding command below.

```sh
typst compile --root capybara --ignore-system-fonts capybara/src/cv.typ capybara/cv.pdf
typst compile --root capybara --ignore-system-fonts capybara/src/cv-short.typ capybara/cv-short.pdf
typst compile --root capybara --ignore-system-fonts capybara/src/media-coverage.typ capybara/media-coverage.pdf
```

Run `nix run .#build` to assemble a local copy in `_site/`, or `nix run` to serve
the Nix website package at <http://127.0.0.1:8000>. Without Nix, use Typst 0.15.1, Python 3,
Bash, Git, and standard GNU command-line tools to run the build script directly.

```sh
bash capybara/scripts/build.sh
```

The standalone script writes ignored `_site/` files. Outside Nix, Typst downloads
the pinned packages on first use and caches them outside the repository.

## Website cache busting

The build versions two kinds of links:

- Website links to the CVs and the full CV’s link to the media report use the
  first 16 hexadecimal characters of the destination PDF’s Nix archive (NAR) hash.
  For example, run `nix hash path --base16 result/capybara/cv.pdf | cut -c1-16`.
  Standalone builds without Nix retain the plain file SHA-256 fallback.
  The build compiles the report first and passes its hash to Typst through
  `media-link-version` for `/capybara/media-coverage.pdf?v=<hash>`.
- Links between the two CVs use a shared hash of the CV source tree and Typst
  version. This avoids a circular dependency between mutually linked PDFs.
  Nix passes this value through Typst's `cv-link-version` input. The standalone
  Bash build computes its own version, which also covers the script itself.

The deployed `capybara/cv-versions.json` exposes `full`, `short`, `media`, and `embedded`
hashes. GitHub Actions reads the download hashes from this manifest.
The CVs omit PDF creation timestamps so unrelated website commits can reuse
the same PDF bytes.

All three PDFs and all versioned pages deploy together. Previously downloaded PDFs
keep their embedded version; they cannot update links after a later deployment.

## Funding summary

The full CV lists ten funding entries. Nine have stated values, including
the estimated USD 1,600 for HIDA instructor training. The abbreviated CV
lists four of these entries. Both versions report the same indicative total
of **EUR 111,541**, conversion rates, and scope notes. Amounts use currency
codes, thousands separators, and two decimal places for fractional amounts.

The calculation uses fixed reporting rates from the previous CV of
BRL 1 = EUR 0.17 and USD 1 = EUR 0.85. These are not current market quotes.
Their source/date and the full award periods still need confirmation.
The total excludes cash prizes, consortium budgets, and TechShift Summit
support, which has no stated amount.
Public grant records establish the award or project but may not publish its value.

## Citation metrics

`data/metrics.json` stores Google Scholar and Scopus values separately from the
content. Update each source's counts and `as_of` date together after retrieval.
Compilation never refreshes the statistics or changes their dates automatically.

A future update script can write this JSON before compilation. It should update
each date only after a successful retrieval and retain previous values on failure.
CI compiles the CVs using the committed metrics; no automatic metrics fetching is configured.

## Fonts, icons, and attribution

Text and headings use **Libertinus Serif**, embedded in Typst and Tinymist.
System-font discovery is disabled for consistent output across machines.

The [local SVGs](src/icons/) for ORCID, GitHub, and LinkedIn come from
[`scienceicons:0.1.0`](https://typst.app/universe/package/scienceicons/0.1.0/).
They retain the [original MIT licence](src/icons/LICENSE). The `icon` helper
applies the CV's purple colour and aligns the logos with the text.

The CV imports two pinned Typst packages.

- [`heroic:0.1.2`](https://typst.app/universe/package/heroic/0.1.2/) supplies
  general-purpose contact icons, including the Scholar graduation cap.
- [`metalogo:1.2.0`](https://typst.app/universe/package/metalogo/1.2.0/) supplies
  the LaTeX wordmark in Technical Skills.
