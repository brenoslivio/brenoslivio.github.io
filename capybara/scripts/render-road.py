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

        def label(english, portuguese):
            return english if en else portuguese

        def key(value):
            return f'<kbd aria-hidden="true">[{value}]</kbd>'

        shortcuts = [
            ("j", "Older event", "Evento mais antigo"),
            ("k", "Newer event", "Evento mais recente"),
            ("p", "Play, pause or replay", "Iniciar, pausar ou rever"),
            ("e", "Event list", "Lista de eventos"),
            ("+ / −", "Zoom in or out", "Aumentar ou diminuir zoom"),
            ("0", "Reset zoom", "Restaurar zoom"),
            ("m", "World or Europe", "Mundo ou Europa"),
            ("?", "Show or hide help", "Mostrar ou ocultar ajuda"),
            ("Esc", "Close panel", "Fechar painel"),
        ]
        help_rows = "".join(f'<div><dt>{shortcut}</dt><dd>{label(text, translated)}</dd></div>'
                            for shortcut, text, translated in shortcuts)
        markup = f'''<div id="road-tour" role="region" aria-label="{label('Interactive tour', 'Percurso interativo')}">
  <div class="road-prompt" hidden aria-hidden="true"><b>brenoslivio<span>@ahimsa-website</span></b>:<strong>~</strong>$ <span class="road-command">road</span></div>
  <button type="button" class="road-skip" hidden>{label('Skip', 'Pular')}<span>{label(' animation', ' animação')}</span></button>
  <div class="road-tools" hidden>
    <div class="road-map">
      <span class="pane-title">{label('Map', 'Mapa')}</span>
      <a class="road-credit" href="https://www.naturalearthdata.com/">Natural Earth</a>
      <div class="road-atlas" tabindex="0" role="group" aria-label="{label('Interactive map', 'Mapa interativo')}">
        <svg aria-hidden="true" preserveAspectRatio="none">
          <use href="/road/world.svg?v=2#land"/>
          <use href="/road/world.svg?v=2#land" x="360"/>
          <path class="road-leg" pathLength="1"/>
        </svg>
        {''.join(pins)}
        <button type="button" class="road-continent"><span>{label('Europe', 'Europa')}</span></button>
      </div>
      <div class="road-zoom" role="group" aria-label="{label('Map controls', 'Controles do mapa')}">
        <button type="button" data-zoom="out" aria-keyshortcuts="-" aria-label="{label('Zoom out', 'Diminuir zoom')}">[−]</button>
        <button type="button" data-zoom="in" aria-keyshortcuts="+" aria-label="{label('Zoom in', 'Aumentar zoom')}">[+]</button>
        <button type="button" data-zoom="reset" aria-keyshortcuts="0">{key('0')} {label('Reset', 'Restaurar')}</button>
        <button type="button" class="road-region" aria-keyshortcuts="m">{key('m')} <span></span></button>
      </div>
      <div class="clock-panel">
        <div class="clock-caption">
          <span class="clock-position"></span>
          <progress aria-describedby="road-direction" class="road-clock" max="10000" value="0" aria-label="{label('Time until next event', 'Tempo até o próximo evento')}"></progress>
          <span class="clock-time"></span>
        </div>
        <span class="clock-direction" id="road-direction"></span>
      </div>
    </div>
    <div class="road-controls">
      <button type="button" class="road-older" aria-keyshortcuts="j">{key('j')} {label('Older', 'Mais antigo')}</button>
      <button type="button" class="road-play" aria-keyshortcuts="p">{key('p')} <span></span></button>
      <button type="button" class="road-newer" aria-keyshortcuts="k">{key('k')} {label('Newer', 'Mais recente')}</button>
      <button type="button" class="road-explore" aria-keyshortcuts="e" aria-expanded="false" aria-controls="road-options">{key('e')} <span>{label('Events', 'Eventos')}</span></button>
      <button type="button" class="road-help" aria-keyshortcuts="?" aria-expanded="false" aria-controls="road-help">{key('?')} <span>{label('Help', 'Ajuda')}</span></button>
    </div>
    <div class="road-panel" hidden>
      <div class="panel-heading">
        <strong id="panel-title"></strong>
        <button type="button" class="road-close" aria-keyshortcuts="Escape">{key('Esc')} {label('Close', 'Fechar')}</button>
      </div>
      <div id="road-options" hidden>
        <div class="restart-row">
          <span>{label('Restart from', 'Reiniciar a partir de')}</span>
          <button type="button" data-start="latest">{label('Latest', 'Mais recente')}</button>
          <button type="button" data-start="oldest">{label('Oldest', 'Mais antigo')}</button>
        </div>
        <div class="road-list" role="group" aria-labelledby="panel-title"></div>
      </div>
      <div id="road-help" hidden>
        <dl>{help_rows}</dl>
        <p>{label('Use shortcuts while focused in the tour. Drag or use arrow keys on a zoomed map. Pinch or use Ctrl/⌘ + scroll to zoom.', 'Use os atalhos com o foco no percurso. Com zoom, arraste o mapa ou use as setas. Use dois dedos ou Ctrl/⌘ + rolagem para ajustar o zoom.')}</p>
      </div>
    </div>
    <span class="road-announcement" role="status"></span>
  </div>
  <div class="road-cards">
    <span class="pane-title" hidden>{label('Event', 'Evento')}</span>
    {cards}
  </div>
</div>'''
        page = site / path
        source = page.read_text()
        marker = "<!-- ROAD EVENTS -->"
        if source.count(marker) != 1:
            raise ValueError(f"Missing Road placeholder in {path}")
        page.write_text(source.replace(marker, markup))


if __name__ == "__main__":
    render(Path(sys.argv[1]))
