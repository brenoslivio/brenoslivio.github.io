#!/usr/bin/env bash
set -euo pipefail

# Build the deployment artifact without rewriting source HTML or local previews.
repo_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
cd -- "$repo_dir"
if [[ $# != 0 && $# != 4 && $# != 6 ]]; then
  echo "Usage: bash capybara/scripts/build.sh [FULL_PDF SHORT_PDF MEDIA_PDF VERSION [SITEMAP OUTPUT_DIR]]" >&2
  exit 2
fi
full_pdf=${1:-}
short_pdf=${2:-}
media_pdf=${3:-}
link_version=${4:-}
sitemap=${5:-}
output_dir=${6:-}

pdf_version() {
  if command -v nix >/dev/null; then
    nix --offline --extra-experimental-features nix-command hash path --base16 "$1" | cut -c1-16
  elif [[ -z "$full_pdf" ]]; then
    # Keep the standalone Typst build usable on machines without Nix.
    sha256sum "$1" | cut -c1-16
  else
    echo "Nix is required to version prebuilt PDFs" >&2
    return 1
  fi
}

# Standalone builds without Nix also need a shared version for PDF cross-links.
source_version() {
  local digest
  digest=$(
    {
      typst --version
      sha256sum capybara/scripts/build.sh
      find capybara/src capybara/data -type f -print0 \
        | LC_ALL=C sort -z | xargs -0 sha256sum
    } | sha256sum
  )
  printf '%s' "${digest:0:16}"
}

build_dir=$(mktemp -d)
trap 'rm -rf -- "$build_dir"' EXIT
site_dir="$build_dir/site"
mkdir -p "$site_dir/capybara"

# Copy only public assets, never sources or old local preview PDFs.
cp -- index.html style.css media.css robots.txt CNAME \
  google*.html "$site_dir/"
cp -R -- js imgs fonts research works events road faq pt-br "$site_dir/"
chmod -R u+w "$site_dir"
python3 capybara/scripts/render-road.py "$site_dir"
if [[ -n "$sitemap" ]]; then
  python3 capybara/scripts/update-sitemap.py "$site_dir/sitemap.xml" "$sitemap" "$SOURCE_DATE_EPOCH"
else
  python3 capybara/scripts/update-sitemap.py "$site_dir/sitemap.xml"
fi

# The report has no links back to the CVs, so its final hash is available first.
if [[ -n "$media_pdf" ]]; then
  install -m644 "$media_pdf" "$site_dir/capybara/media-coverage.pdf"
else
  link_version=$(source_version)
  typst compile --root capybara --ignore-system-fonts \
    capybara/src/media-coverage.typ "$site_dir/capybara/media-coverage.pdf"
fi
media_hash=$(pdf_version "$site_dir/capybara/media-coverage.pdf")

if [[ -n "$full_pdf" ]]; then
  install -m644 "$full_pdf" "$site_dir/capybara/cv.pdf"
  install -m644 "$short_pdf" "$site_dir/capybara/cv-short.pdf"
else
  for name in cv cv-short; do
    typst compile --root capybara --ignore-system-fonts \
      --input "cv-link-version=$link_version" --input "media-link-version=$media_hash" \
      "capybara/src/$name.typ" "$site_dir/capybara/$name.pdf"
  done
  if [[ "$(source_version)" != "$link_version" ]]; then
    echo "PDF inputs changed during compilation. Run the build again." >&2
    exit 1
  fi
fi

# Only the mutual CV links need a shared source hash to avoid a circular dependency.
full_hash=$(pdf_version "$site_dir/capybara/cv.pdf")
short_hash=$(pdf_version "$site_dir/capybara/cv-short.pdf")
while IFS= read -r -d '' page; do
  sed -i -E \
    -e "s|(href=[\"']/capybara/cv\\.pdf)(\\?v=[[:alnum:]._-]+)?([\"'])|\\1?v=$full_hash\\3|g" \
    -e "s|(href=[\"']/capybara/cv-short\\.pdf)(\\?v=[[:alnum:]._-]+)?([\"'])|\\1?v=$short_hash\\3|g" \
    "$page"
done < <(find "$site_dir" -type f -name '*.html' -print0)
printf '{"full":"%s","short":"%s","media":"%s","embedded":"%s"}\n' \
  "$full_hash" "$short_hash" "$media_hash" "$link_version" > "$site_dir/capybara/cv-versions.json"

python3 capybara/scripts/check-site.py "$site_dir"
# Preserve any previous artifact if compilation or validation fails.
if [[ -n "$output_dir" ]]; then
  mv -- "$site_dir" "$output_dir"
else
  rm -rf -- "$repo_dir/_site"
  mv -- "$site_dir" "$repo_dir/_site"
fi

echo "PDF link versions: full=$full_hash short=$short_hash media=$media_hash"
