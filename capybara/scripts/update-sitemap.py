"""Date the canonical sitemap in the build artifact, leaving the source list intact."""

from datetime import date, datetime, timezone
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET


NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
ROOT = Path(__file__).resolve().parents[2]


def content_sources(route):
    # Exclude shared styling, scripts and generated CV hash changes.
    yield route.lstrip("/") + "index.html"
    section = route.removeprefix("/pt-br")
    if section == "/road/":
        yield "data/road.json"
        yield "capybara/scripts/render-road.py"
    elif section == "/faq/":
        yield "imgs/bioautoml-fast-desktop.webp"
        yield "imgs/bioautoml-fast-desktop.png"
    elif section == "/":
        yield "imgs/me_square.jpg"
        yield "imgs/guitar-solo.mp4"
        yield "imgs/guitar-solo-reverse.mp4"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def update(output, source=None, epoch=None):
    tree = ET.parse(source or ROOT / "sitemap.xml")
    ET.register_namespace("", NS)
    # A flake snapshot has no .git directory. Pages supplies the dated XML.
    if source:
        fallback = datetime.fromtimestamp(int(epoch), timezone.utc).date().isoformat()
    else:
        dirty = set(git("diff", "--name-only", "HEAD").splitlines())
    for entry in tree.findall(f"{{{NS}}}url"):
        lastmod = entry.find(f"{{{NS}}}lastmod")
        if lastmod is None:
            lastmod = ET.SubElement(entry, f"{{{NS}}}lastmod")
        if source:
            lastmod.text = lastmod.text or fallback
            continue
        route = urlsplit(entry.findtext(f"{{{NS}}}loc")).path
        sources = list(content_sources(route))
        changed = git("log", "-1", "--format=%cs", "--", *sources)
        # Only local edits lack a commit date. Never use checkout times in CI.
        for name in dirty.intersection(sources):
            path = ROOT / name
            if path.is_file():
                changed = max(changed, date.fromtimestamp(path.stat().st_mtime).isoformat())
        lastmod.text = date.fromisoformat(changed).isoformat()
    ET.indent(tree, space="  ")
    tree.write(output, encoding="UTF-8", xml_declaration=True)


if __name__ == "__main__":
    update(*sys.argv[1:])
