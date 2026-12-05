# breno.science

My academic website: <https://breno.science>. Contact: <breno@breno.science>.

GitHub Actions builds the site and both Typst CVs on pull requests and pushes to
`main`. Successful builds on `main` deploy to GitHub Pages. PDF downloads use
SHA-256 prefixes generated in CI; generated PDFs and hashed HTML are deployment
artifacts, not committed source files.

See [the CV guide](capybara/README.md) for editing, previews, and build details.

Both Road pages use the events and locations in [data/road.json](data/road.json).
Each event has a stable ID, an ISO start date for sorting, and English and
Portuguese copy. Use `based` for a home-base pin and `from` for a documented
move. Optional bilingual groups reference event IDs in reading order. The tour sorts
groups by their newest member and shows ungrouped events individually.
To preview the generated pages, run `bash capybara/scripts/build.sh`,
serve `_site/`, and open `/road/` or `/pt-br/ate-aqui/`.
