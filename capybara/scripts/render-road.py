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
    city = event["city"]
    name, country = places[city][lang]
    prefix = ("Based in " if lang == "en" else "Minha base em ") if event.get("based") else ""
    place = content.get("placeLabel") or f"{prefix}{name}, {country}"
    photo = ""
    if "photo" in event:
        img = event["photo"]
        src = escape(img["src"])
        tooltip = f' title="{escape(content["photoTitle"])}"' if "photoTitle" in content else ""
        photo = (f'<img src="{src}" width="{int(img["width"])}" height="{int(img["height"])}" '
                 f'alt="{escape(content["alt"])}"{tooltip} loading="lazy" decoding="async">')
        caption = escape(content.get("photoCaption", ""))
        if img.get("enlarge"):
            label = "Open full-size image" if lang == "en" else "Abrir imagem em tamanho original"
            photo = f'<a href="{src}" aria-label="{label}: {escape(content["alt"])}">{photo}</a>'
        if "sourceUrl" in img:
            caption = f'<a href="{escape(img["sourceUrl"])}">{caption}</a>'
        if "credit" in img:
            label = "Photo" if lang == "en" else "Foto"
            credit = f'<a href="{escape(img["creditUrl"])}">{escape(img["credit"])}</a>'
            caption = f'{label}: {credit}'
        if caption:
            photo = f'<figure>{photo}<figcaption>{caption}</figcaption></figure>'
    year = event.get("start", "")[:4]
    when = content["date"] + (" de " if lang == "pt" else " ") + year
    if len(event.get("start", "")) < 10:
        when = content["date"]
    return f'''<article id="{escape(event["id"])}" data-city="{escape(city)}" data-from="{escape(event.get("from", ""))}" data-year="{year}">
  <p class="road-date">{escape(when)}</p>
  <h3>{title}</h3>
  <p class="road-place">{escape(place)}</p>
  <p>{content["body"]}</p>
  {photo}
</article>'''


def render(site):
    data = json.loads(DATA.read_text())
    places = data["places"]
    events = sorted((e for e in data["events"] if "start" in e), key=lambda e: e["start"], reverse=True)
    for event in data["events"]:
        if "after" in event:
            anchor = next(i for i, e in enumerate(events) if e["id"] == event["after"])
            # The anchor supplies the year for the picker. The card keeps its own date label.
            events.insert(anchor, {**event, "start": events[anchor]["start"][:4]})
    if len({e["id"] for e in events}) != len(events):
        raise ValueError("Duplicate Road event identifier")
    for event in events:
        if event.get("city") not in places:
            raise ValueError(f'Missing or unknown city for {event["id"]}')
        if event.get("from") and event["from"] not in places:
            raise ValueError(f'Unknown starting city for {event["id"]}')
        if "photo" in event and not (site / event["photo"]["src"].lstrip("/")).is_file():
            raise ValueError(f'Missing image for {event["id"]}')
    for lang, path in [("en", "road/index.html"), ("pt", "pt-br/road/index.html")]:
        en = lang == "en"
        cards = "\n".join(render_card(event, places, lang) for event in events)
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
      <p class="clock-direction" id="road-direction"></p>
      <div class="clock-caption">
        <span class="clock-position"></span>
        <progress aria-describedby="road-direction" class="road-clock" max="10000" value="0" aria-label="{'Tempo até o próximo evento' if not en else 'Time until next event'}"></progress>
        <span class="clock-time"></span>
      </div>
    </div>
    <div class="road-controls">
      <button type="button" class="road-older">‹ {'Older' if en else 'Mais antigo'}</button>
      <button type="button" class="road-play"></button>
      <button type="button" class="road-newer">{'Newer' if en else 'Mais recente'} ›</button>
    </div>
    <button type="button" class="road-explore" aria-expanded="false" aria-controls="road-options">{'Explore events' if en else 'Explorar eventos'}</button>
    <div id="road-options" hidden>
      <div class="restart-row"><span>{'Restart from' if en else 'Reiniciar a partir de'}</span>
        <button type="button" data-start="latest">{'Latest' if en else 'Mais recente'}</button>
        <button type="button" data-start="oldest">{'Oldest' if en else 'Mais antigo'}</button>
      </div>
      <label class="road-picker">{'Choose an event' if en else 'Escolha um evento'}<select></select></label>
    </div>
    <div class="road-visits" hidden></div>
    <span class="road-announcement" role="status"></span>
  </div>
  <div class="road-cards">{cards}</div>
</div>'''
        page = site / path
        source = page.read_text()
        marker = "<!-- ROAD EVENTS -->"
        if source.count(marker) != 1:
            raise ValueError(f"Missing Road placeholder in {path}")
        page.write_text(source.replace(marker, markup))


if __name__ == "__main__":
    render(Path(sys.argv[1]))
