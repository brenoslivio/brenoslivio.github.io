"""Check the deployment artifact's PDF hashes and migrated public metadata."""

from datetime import date
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET


PAGE_PAIRS = [
    ("/", "/pt-br/"),
    ("/works/", "/pt-br/works/"),
    ("/road/", "/pt-br/road/"),
    ("/faq/", "/pt-br/faq/"),
]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.canonicals = []
        self.meta = {}
        self.language = None
        self.alternates = {}
        self.language_links = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html":
            self.language = attrs.get("lang")
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name")
            if key:
                self.meta[key] = attrs.get("content", "")
        if tag == "a":
            self.links.append(attrs.get("href", ""))
            if "hreflang" in attrs:
                self.language_links.append((attrs["hreflang"], attrs["href"], attrs.get("aria-current")))
        if tag == "link" and attrs.get("rel") == "alternate":
            self.alternates[attrs["hreflang"]] = attrs["href"]
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href", ""))


def check(site):
    versions = json.loads((site / "capybara/cv-versions.json").read_text())
    for key in ("full", "short", "media", "embedded"):
        assert re.fullmatch(r"[0-9a-f]{16}", versions[key]), f"Invalid {key} hash"
    downloads = {}
    for key, name in (("full", "cv"), ("short", "cv-short"), ("media", "media-coverage")):
        pdf = site / f"capybara/{name}.pdf"
        with pdf.open("rb") as stream:
            assert stream.read(5) == b"%PDF-", f"Invalid {name} PDF"
        if shutil.which("nix"):
            digest = subprocess.check_output([
                "nix", "--offline", "--extra-experimental-features", "nix-command", "hash", "path", "--base16", pdf
            ], text=True)[:16]
        else:
            digest = hashlib.sha256(pdf.read_bytes()).hexdigest()[:16]
        assert versions[key] == digest, f"Incorrect {name} hash"
        downloads[f"/capybara/{name}.pdf"] = digest

    origin = "https://breno.science"
    expected_urls = set()
    for english, portuguese in PAGE_PAIRS:
        for lang, route in (("en", english), ("pt-BR", portuguese)):
            expected_urls.add(origin + route)
            path = site / route.strip("/") / "index.html"
            content = path.read_text()
            assert "https://brenoslivio.github.io" not in content, path
            assert "brenoslivio@pm.me" not in content, path
            page = Page()
            page.feed(content)
            assert page.language == lang, path
            assert page.canonicals == [origin + route], path
            assert page.meta["og:url"] == origin + route, path
            assert "noindex" not in page.meta["robots"].lower(), path
            assert page.meta["description"].strip(), path
            for key in ("title", "description", "image", "image:alt"):
                assert page.meta["og:" + key] == page.meta["twitter:" + key], path
            assert page.alternates == {
                "en": origin + english, "pt-BR": origin + portuguese, "x-default": origin + english
            }, path
            assert sorted(page.language_links) == [
                ("en", english, "true" if lang == "en" else None),
                ("pt-BR", portuguese, "true" if lang == "pt-BR" else None),
            ], path
            assert "mailto:breno@breno.science" in page.links, path
            cv_links = 0
            for href in page.links:
                target = href.split("?", 1)[0].split("#", 1)[0]
                assert not target.endswith("media-coverage.pdf"), f"Only the full CV should link to media coverage: {path}"
                if target in downloads:
                    assert href == f"{target}?v={downloads[target]}", (path, href)
                    cv_links += 1
            assert cv_links, f"No CV download on {path}"
            blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', content, re.S)
            entities = []
            for block in blocks:
                data = json.loads(block)
                entities.extend(data.get("@graph", [data]))
            webpages = [item for item in entities if item.get("@id") == origin + route + "#webpage"]
            assert len(webpages) == 1, path
            webpage = webpages[0]
            assert webpage["url"] == origin + route, path
            assert webpage["inLanguage"] == lang, path
            assert webpage["name"] == page.meta["og:title"], path
            assert webpage["description"] == page.meta["description"] == page.meta["og:description"], path

    assert (site / "CNAME").read_text().strip() == "breno.science"
    assert "Sitemap: https://breno.science/sitemap.xml" in (site / "robots.txt").read_text()
    sitemap = ET.parse(site / "sitemap.xml")
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    entries = sitemap.findall("s:url", ns)
    assert len(entries) == len(expected_urls)
    assert {entry.findtext("s:loc", namespaces=ns) for entry in entries} == expected_urls
    for entry in entries:
        date.fromisoformat(entry.findtext("s:lastmod", namespaces=ns))
    assert not (site / "capybara/src").exists(), "CV sources leaked into the artifact"
    print("Validated PDF hashes, download links, contact details, and site metadata.")


if __name__ == "__main__":
    check(Path(sys.argv[1]))
