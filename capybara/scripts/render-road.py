"""Render both Road pages into the Pages artifact from one bilingual event collection."""
import json
import sys
from datetime import date
from html import escape
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "data/road.json"


def render_card(event, places, lang):
    content = event[lang]
    title = escape(content["title"])
    city = event.get("city", "")
    place = ""
    if city:
        name, country = places[city][lang]
        prefix = ("Based in " if lang == "en" else "Minha base em ") if event.get("based") else ""
        place = f'<p class="road-place">{escape(content.get("placeLabel", prefix + name + ", " + country))}</p>'
    photo = ""
    if "photo" in event:
        img = event["photo"]
        photo = (f'<img src="{escape(img["src"])}" width="{int(img["width"])}" height="{int(img["height"])}" '
                 f'alt="{escape(content["alt"])}" title="{escape(content["photoTitle"])}" loading="lazy" decoding="async">')
    year = event.get("start", "")[:4]
    when = content["date"] + (" de " if lang == "pt" else " ") + year
    if len(event.get("start", "")) < 10:
        when = content["date"]
        year = "efestus" if not year else year
    return f'''<article id="{escape(event["id"])}" data-city="{escape(city)}" data-from="{escape(event.get("from", ""))}" data-year="{year}">
  <p class="road-date">{escape(when)}</p>
  <h3>{title}</h3>
  {place}
  <p>{content["body"]}</p>
  {photo}
</article>'''


def render_group(group, places, by_id, lang):
    members = group["events"]
    city = by_id[members[0]]["city"]
    place = ", ".join(places[city][lang])
    if all(by_id[slug].get("based") for slug in members):
        place = ("Based in " if lang == "en" else "Minha base em ") + place
    content = group[lang]
    slug = escape(group["id"])
    count = len(members)
    label = f"See {count} events" if lang == "en" else f"Ver {count} eventos"
    return f'''<section class="road-group" id="{slug}" data-city="{escape(city)}" hidden
    data-events="{escape(' '.join(members))}" data-photo="{escape(group.get('photoEvent', ''))}">
  <p class="road-date">{escape(content["date"])}</p>
  <h3>{escape(content["title"])}</h3>
  <p class="road-place">{escape(place)}</p>
  <p>{escape(content["summary"])}</p>
  <button type="button" class="road-disclosure" aria-controls="{slug}-events" aria-expanded="false" data-label="{label}">{label}</button>
  <div id="{slug}-events" class="road-members" hidden></div>
</section>'''


def render(site):
    data = json.loads(DATA.read_text())
    places = data["places"]
    events = sorted((e for e in data["events"] if "start" in e), key=lambda e: e["start"], reverse=True)
    for event in data["events"]:
        if "after" in event:
            anchor = next(i for i, e in enumerate(events) if e["id"] == event["after"])
            events.insert(anchor, event)
    if len({e["id"] for e in events}) != len(events):
        raise ValueError("Duplicate Road event identifier")
    by_id = {e["id"]: e for e in events}
    groups = data.get("groups", [])
    used_ids = set(by_id)
    grouped = set()
    for group in groups:
        members = group["events"]
        if group["id"] in used_ids or len(members) < 2 or len(set(members)) != len(members):
            raise ValueError(f'Invalid Road group: {group["id"]}')
        if grouped.intersection(members) or not set(members) <= by_id.keys():
            raise ValueError(f'Unknown or repeated group member in {group["id"]}')
        if len({by_id[m]["city"] for m in members}) != 1:
            raise ValueError(f'Road group spans multiple cities: {group["id"]}')
        cover = group.get("photoEvent")
        if cover and (cover not in members or "photo" not in by_id[cover]):
            raise ValueError(f'Invalid group photo in {group["id"]}')
        used_ids.add(group["id"])
        grouped.update(members)
    for event in events:
        if event.get("from"):
            assert event["from"] in places and event["city"] in places
        if "photo" in event and not (site / event["photo"]["src"].lstrip("/")).is_file():
            raise ValueError(f'Missing image for {event["id"]}')
    for lang, path in [("en", "road/index.html"), ("pt", "pt-br/ate-aqui/index.html")]:
        en = lang == "en"
        cards = "\n".join(render_card(event, places, lang) for event in events)
        summaries = "\n".join(render_group(group, places, by_id, lang) for group in groups)
        pins = []
        for slug, place in places.items():
            if not any(e.get("city") == slug for e in events):
                continue
            name = escape(place[lang][0])
            pins.append(f'<button type="button" class="road-pin" data-city="{slug}" data-x="{place["lon"]}" '
                        f'data-y="{-place["lat"]}" data-region="{place.get("region", "world")}" '
                        f'aria-label="{name}"><span>{name}</span></button>')
        markup = f'''<div id="road-tour">
  <div class="road-tools" hidden>
    <div class="road-atlas">
      <svg aria-hidden="true" preserveAspectRatio="none">
        <defs><pattern id="road-grid" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M15 0H0V15" fill="none" stroke="#aa8ab6" stroke-width=".2" opacity=".35"/></pattern></defs>
        <image href="/road/world.svg" x="-180" y="-90" width="360" height="180"/>
        <image href="/road/world.svg" x="180" y="-90" width="360" height="180"/>
        <rect x="-180" y="-90" width="540" height="180" fill="url(#road-grid)"/>
        <path class="road-leg" pathLength="1"/>
      </svg>
      {''.join(pins)}
      <button type="button" class="road-region"></button>
      <div class="road-zoom" role="group" aria-label="{'Map zoom' if en else 'Zoom do mapa'}">
        <button type="button" data-zoom="out" aria-label="{'Zoom out' if en else 'Diminuir zoom'}" title="{'Zoom out' if en else 'Diminuir zoom'}">−</button>
        <button type="button" data-zoom="in" aria-label="{'Zoom in' if en else 'Aumentar zoom'}" title="{'Zoom in' if en else 'Aumentar zoom'}">+</button>
        <button type="button" data-zoom="reset" aria-label="{'Reset map view' if en else 'Restaurar vista do mapa'}" title="{'Reset map view' if en else 'Restaurar vista do mapa'}">⟲</button>
      </div>
      <a class="road-credit" href="https://www.naturalearthdata.com/">Natural Earth</a>
    </div>
    <div class="clock-panel">
      <div class="clock-caption"><span class="clock-position"></span><span class="clock-time"></span></div>
      <progress class="road-clock" max="5000" value="0" aria-label="{'Tempo até o próximo evento' if not en else 'Time until next event'}"></progress>
    </div>
    <div class="road-controls">
      <button type="button" class="road-newer">‹ {'Newer' if en else 'Mais recente'}</button>
      <button type="button" class="road-play"></button>
      <button type="button" class="road-older">{'Older' if en else 'Anterior'} ›</button>
    </div>
    <div class="restart-row"><span>{'Restart from' if en else 'Reiniciar a partir de'}</span>
      <button type="button" data-start="latest">{'Latest' if en else 'Mais recente'}</button>
      <button type="button" data-start="oldest">{'Oldest' if en else 'Mais antigo'}</button>
    </div>
    <label class="road-picker">{'Choose an event' if en else 'Escolha um evento'}<select></select></label>
    <div class="road-visits" hidden></div>
    <span class="road-announcement" role="status"></span>
  </div>
  <div class="road-cards">{cards}
{summaries}</div>
</div>'''
        page = site / path
        source = page.read_text()
        marker = "<!-- ROAD EVENTS -->"
        if source.count(marker) != 1:
            raise ValueError(f"Missing Road placeholder in {path}")
        page.write_text(source.replace(marker, markup))


if __name__ == "__main__":
    render(Path(sys.argv[1]))
