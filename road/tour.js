(() => {
    const tour = document.querySelector('#road-tour');
    if (!tour) return;
    const stops = Array.from(tour.querySelectorAll('.road-cards article'));
    if (!stops.length) return;
    const pt = document.documentElement.lang === 'pt-BR';
    const tools = tour.querySelector('.road-tools');
    const atlas = tour.querySelector('.road-atlas');
    const map = atlas.querySelector('svg');
    const leg = map.querySelector('.road-leg');
    const pins = Array.from(atlas.querySelectorAll('.road-pin'));
    const regionButton = tour.querySelector('.road-region');
    const continent = atlas.querySelector('.road-continent');
    const help = tour.querySelector('.road-help');
    const explore = tour.querySelector('.road-explore');
    const options = tour.querySelector('#road-options');
    const play = tour.querySelector('.road-play');
    const newer = tour.querySelector('.road-newer');
    const older = tour.querySelector('.road-older');
    const status = tour.querySelector('.road-announcement');
    const skip = tour.querySelector('.road-skip');
    let finishIntro;
    const languages = document.querySelectorAll('.language-switch a');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const query = new URLSearchParams(location.search);
    // Keep links to the three former group summaries working.
    const legacyStops = new Map([
        ['leipzig-arrival', 'move-to-leipzig'],
        ['biodeepfuse-sao-carlos', 'marar-prize'],
        ['usp-phd-start', 'phd-at-usp']
    ]);
    const linkedStop = query.get('stop');
    const linkedEvent = query.get('event') || legacyStops.get(linkedStop) || linkedStop;
    const initial = stops.findIndex(stop => stop.id === linkedEvent);
    let started = initial >= 0;
    let playing = false;
    const clock = tour.querySelector('.road-clock');
    const duration = clock.max;
    const clockText = tour.querySelector('.clock-time');
    const positionText = tour.querySelector('.clock-position');
    const directionText = tour.querySelector('.clock-direction');
    let direction;
    function setDirection(order) {
        direction = order === 'oldest' ? -1 : 1;
        const newestFirst = pt ? 'Do mais recente ao mais antigo' : 'Newest to oldest';
        const oldestFirst = pt ? 'Do mais antigo ao mais recente' : 'Oldest to newest';
        directionText.textContent = direction === 1 ? newestFirst : oldestFirst;
    }
    setDirection(query.get('order'));
    const first = () => direction === 1 ? 0 : stops.length - 1;
    const last = () => direction === 1 ? stops.length - 1 : 0;
    let current = initial >= 0 ? initial : first();
    let elapsed = 0;
    let since = 0;
    let frameId;
    let finished = false;
    let animation;
    let region;
    let atlasInView = false;
    let motion;
    let shownFrame;
    let zoomLevel = 1;
    const zoomIn = tour.querySelector('[data-zoom="in"]');
    const zoomOut = tour.querySelector('[data-zoom="out"]');
    const resetZoom = tour.querySelector('[data-zoom="reset"]');
    const maxZoom = 16;
    const locator = document.createElement('span');
    locator.className = 'road-locator';
    locator.hidden = true;
    atlas.append(locator);
    const frames = {
        world: { x: -100, y: -74, w: 299, h: 135 },
        europe: { x: 3, y: -58.5, w: 16, h: 13.5 }
    };

    const title = card => card.querySelector('h3').textContent;
    const date = card => card.querySelector('.road-date').textContent;
    const pinFor = city => pins.find(pin => pin.dataset.city === city);
    const playLabel = play.querySelector('span');
    function updateControls() {
        newer.disabled = current === 0;
        older.disabled = current === stops.length - 1;
        if (playing) playLabel.textContent = pt ? 'Pausar' : 'Pause';
        else if (finished || current === last()) playLabel.textContent = pt ? 'Rever' : 'Replay';
        else if (started) playLabel.textContent = pt ? 'Retomar' : 'Resume';
        else playLabel.textContent = pt ? 'Iniciar' : 'Play';
    }

    function pause() {
        if (playing) elapsed = Math.min(duration, performance.now() - since);
        cancelAnimationFrame(frameId);
        playing = false;
        animation?.pause();
        updateControls();
        paintClock(elapsed);
    }

    function position(element, x, y, frame) {
        element.style.left = (x - frame.x) / frame.w * 100 + '%';
        element.style.top = (y - frame.y) / frame.h * 100 + '%';
    }

    // Try both sides of each pin and reserve label space in priority order.
    // Names are part of the buttons, so nearby cities can be selected by name.
    const markers = [...pins, continent];
    function layoutLabels() {
        const width = atlas.clientWidth;
        const height = atlas.clientHeight;
        if (!width || !height) return;
        const visible = markers.filter(pin => !pin.hidden).map(pin => {
            const label = pin.firstElementChild;
            return {
                pin, label, x: pin.offsetLeft, y: pin.offsetTop,
                w: label.offsetWidth, h: label.offsetHeight,
                priority: Number(pin.hasAttribute('aria-current'))
            };
        });
        const occupied = visible.map(({x, y}) => [x - 5, y - 5, x + 5, y + 5]);
        for (const {pin, label, x, y, w, h, priority} of visible.sort((a, b) => b.priority - a.priority)) {
            const above = [x - w / 2, y - h - 6];
            const below = [x - w / 2, y + 6];
            const left = [x - w - 7, y - h / 2];
            const right = [x + 7, y - h / 2];
            const preferred = {
                'sao-carlos': [left, [x - w, y + 11]],
                'sao-paulo': [[x, y + 11], [x + 32, y + 11]],
                'bsb-host': [right, [x + 17, y - h / 2], [x + 8, y - h]],
                'joao-pessoa': [above, right]
            }[pin.dataset.city] || [];
            const positions = [...preferred, above, below, left, right,
                [x + 11, y - h - 4], [x + 11, y + 4], [x - w - 11, y + 4], [x - w - 11, y - h - 4]]
                .map(([l, t]) => [bounded(l, 1, width - w - 1), bounded(t, 1, height - h - 1)]);
            const space = positions.find(([l, t]) => occupied.every(([x1, y1, x2, y2]) =>
                l >= x2 || t >= y2 || l + w <= x1 || t + h <= y1));
            const show = space || priority || pin.matches(':focus-visible, :hover');
            label.style.visibility = show ? 'visible' : 'hidden';
            if (!show) continue;
            const [l, t] = space || positions[0];
            occupied.push([l, t, l + w, t + h]);
            label.style.left = 'calc(50% + ' + (l - x) + 'px)';
            label.style.top = 'calc(50% + ' + (t - y) + 'px)';
        }
    }
    // Firefox scales strokes inside external SVG references. Set both widths
    // in geographic units so city and world views use the same thin outlines.
    function updateMapScale() {
        if (!shownFrame || !atlas.clientWidth || !atlas.clientHeight) return;
        const unit = Math.sqrt(shownFrame.w * shownFrame.h / (atlas.clientWidth * atlas.clientHeight));
        map.style.strokeWidth = .85 * unit;
        leg.style.strokeWidth = 1.5 * unit;
    }
    new ResizeObserver(() => {
        updateMapScale();
        layoutLabels();
    }).observe(atlas);
    document.fonts.ready.then(layoutLabels);
    for (const pin of markers) {
        for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
            pin.addEventListener(event, layoutLabels);
        }
    }

    function paintFrame(frame) {
        shownFrame = frame;
        map.setAttribute('viewBox', [frame.x, frame.y, frame.w, frame.h].join(' '));
        updateMapScale();
        for (const pin of pins) {
            const {x, y} = pin.dataset;
            const inBounds = x >= frame.x && x <= frame.x + frame.w && y >= frame.y && y <= frame.y + frame.h;
            const regionalPin = pin.dataset.region === 'europe';
            pin.hidden = !inBounds || (regionalPin && region === 'world' && zoomLevel < 6);
            position(pin, x, y, frame);
        }
        continent.hidden = region !== 'world' || zoomLevel >= 6 || 11 < frame.x || 11 > frame.x + frame.w ||
            -51 < frame.y || -51 > frame.y + frame.h;
        if (!continent.hidden) position(continent, 11, -51, frame);
        layoutLabels();
        atlas.classList.toggle('magnified', zoomLevel > 1);
        zoomIn.disabled = zoomLevel >= maxZoom;
        zoomOut.disabled = resetZoom.disabled = zoomLevel <= 1;
    }

    function bounded(value, min, max) { return Math.max(min, Math.min(max, value)); }

    // Keep the geographic point under the cursor or pinch midpoint anchored.
    function zoomAt(level, point, anchor) {
        reading();
        cancelAnimationFrame(motion);
        locator.hidden = true;
        const bounds = frames[region];
        zoomLevel = bounded(level, 1, maxZoom);
        const w = bounds.w / zoomLevel;
        const h = bounds.h / zoomLevel;
        paintFrame({
            x: bounded(point.x - anchor.x * w, bounds.x, bounds.x + bounds.w - w),
            y: bounded(point.y - anchor.y * h, bounds.y, bounds.y + bounds.h - h), w, h
        });
    }

    function fraction(x, y) {
        const rect = atlas.getBoundingClientRect();
        return {x: (x - rect.left) / rect.width, y: (y - rect.top) / rect.height};
    }

    function geography(anchor) {
        return {x: shownFrame.x + anchor.x * shownFrame.w, y: shownFrame.y + anchor.y * shownFrame.h};
    }

    function zoomButton(factor) {
        const center = {x: .5, y: .5};
        const pin = atlas.querySelector('.road-pin[aria-current]:not([hidden])');
        const point = factor > 1 && pin ? {x: Number(pin.dataset.x), y: Number(pin.dataset.y)} : geography(center);
        zoomAt(zoomLevel * factor, point, center);
    }

    zoomIn.addEventListener('click', () => zoomButton(2));
    zoomOut.addEventListener('click', () => zoomButton(.5));
    resetZoom.addEventListener('click', () => zoomButton(0));
    tour.addEventListener('keydown', event => {
        const offset = {ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2]}[event.key];
        if (!offset || zoomLevel <= 1 || event.defaultPrevented || event.altKey ||
            event.ctrlKey || event.metaKey || event.target.closest('.road-panel, .road-cards')) return;
        event.preventDefault();
        const center = {x: .5, y: .5};
        zoomAt(zoomLevel, geography({x: center.x + offset[0], y: center.y + offset[1]}), center);
    });
    atlas.addEventListener('wheel', event => {
        if (!(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        const anchor = fraction(event.clientX, event.clientY);
        const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
        zoomAt(zoomLevel * Math.exp(-delta * .008), geography(anchor), anchor);
    }, {passive: false});

    let drag;
    let skipClick = false;
    function beginDrag(x, y) {
        drag = {x, y, point: geography(fraction(x, y))};
    }
    function pan(x, y) {
        if (!drag || (Math.hypot(x - drag.x, y - drag.y) < 5 && !skipClick)) return;
        skipClick = true;
        zoomAt(zoomLevel, drag.point, fraction(x, y));
    }
    atlas.addEventListener('click', event => {
        if (skipClick && event.detail !== 0) { event.preventDefault(); event.stopImmediatePropagation(); skipClick = false; }
    }, true);
    atlas.addEventListener('pointerdown', event => {
        skipClick = false;
        if (event.pointerType === 'touch' || event.button !== 0 || zoomLevel <= 1 || event.target.closest('.road-continent')) return;
        beginDrag(event.clientX, event.clientY);
    });
    atlas.addEventListener('pointermove', event => {
        if (drag && event.pointerType !== 'touch') {
            pan(event.clientX, event.clientY);
            if (skipClick) atlas.setPointerCapture(event.pointerId);
        }
    });
    window.addEventListener('pointerup', event => { if (event.pointerType !== 'touch') drag = null; });
    window.addEventListener('pointercancel', () => { drag = null; });

    let pinch;
    function fingers(touches) {
        const [a, b] = touches;
        const middle = fraction((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
        return {middle, distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))};
    }
    function touchStart(event) {
        if (event.target.closest('.road-continent')) return;
        if (event.touches.length === 2) {
            event.preventDefault();
            const {middle, distance} = fingers(event.touches);
            pinch = {point: geography(middle), distance, level: zoomLevel};
            drag = null;
            skipClick = true;
            reading();
        } else if (event.touches.length === 1 && zoomLevel > 1) {
            beginDrag(event.touches[0].clientX, event.touches[0].clientY);
        }
    }
    atlas.addEventListener('touchstart', touchStart, {passive: false});
    atlas.addEventListener('touchmove', event => {
        if (pinch && event.touches.length === 2) {
            event.preventDefault();
            const {middle, distance} = fingers(event.touches);
            zoomAt(pinch.level * distance / pinch.distance, pinch.point, middle);
        } else if (drag && event.touches.length === 1) {
            event.preventDefault();
            pan(event.touches[0].clientX, event.touches[0].clientY);
        }
    }, {passive: false});
    function endTouch(event) {
        pinch = drag = null;
        if (event.touches.length === 1 && zoomLevel > 1) beginDrag(event.touches[0].clientX, event.touches[0].clientY);
    }
    atlas.addEventListener('touchend', endTouch);
    atlas.addEventListener('touchcancel', endTouch);

    function moveHighlight(start, end, frame) {
        const origin = shownFrame;
        const began = performance.now();
        locator.hidden = false;
        function step(now) {
            const elapsed = Math.min(1, (now - began) / 850);
            const ease = elapsed * elapsed * (3 - 2 * elapsed);
            const mix = (a, b) => Number(a) + (b - a) * ease;
            const camera = {
                x: mix(origin.x, frame.x), y: mix(origin.y, frame.y),
                w: mix(origin.w, frame.w), h: mix(origin.h, frame.h)
            };
            paintFrame(camera);
            position(locator, mix(start.x, end.x), mix(start.y, end.y), camera);
            if (elapsed < 1) motion = requestAnimationFrame(step);
            else locator.hidden = true;
        }
        motion = requestAnimationFrame(step);
    }

    function drawMap(view, previousCity) {
        cancelAnimationFrame(motion);
        locator.hidden = true;
        const target = pinFor(stops[current].dataset.city);
        const keepView = zoomLevel > 1 && previousCity && target && !target.hidden &&
            (region === view || (region === 'world' && zoomLevel >= 6));
        if (!keepView) { region = view; zoomLevel = 1; }
        const frame = keepView ? shownFrame : frames[view];
        const europe = region === 'europe';
        atlas.classList.toggle('regional', europe);
        const {city, from} = stops[current].dataset;
        for (const pin of pins) {
            pin.removeAttribute('aria-current');
            if (pin.dataset.city === city) pin.setAttribute('aria-current', 'step');
        }
        regionButton.querySelector('span').textContent = europe ? (pt ? 'Mundo' : 'World') : (pt ? 'Europa' : 'Europe');
        const previous = pinFor(previousCity);
        const next = pinFor(city);
        if (shownFrame && previous && next && previous !== next && !reduced.matches) {
            moveHighlight(previous.dataset, next.dataset, frame);
        } else {
            paintFrame(frame);
        }
        animation?.cancel();
        animation = null;
        leg.removeAttribute('d');
        if (from && region === 'world') {
            const start = pinFor(from).dataset;
            const end = pinFor(city).dataset;
            const midX = (Number(start.x) + Number(end.x)) / 2;
            const midY = Math.min(start.y, end.y) - 12;
            leg.setAttribute('d', 'M' + start.x + ' ' + start.y + ' Q' + midX + ' ' + midY + ' ' + end.x + ' ' + end.y);
            if (!reduced.matches) animation = leg.animate([{strokeDashoffset: 1}, {strokeDashoffset: 0}], {duration: 900});
        }
    }

    const panel = tour.querySelector('.road-panel');
    const panelTitle = panel.querySelector('#panel-title');
    const list = panel.querySelector('.road-list');
    const restart = panel.querySelector('.restart-row');
    const helpContent = panel.querySelector('#road-help');
    let opener;

    function closePanel() {
        if (!opener) return;
        if (panel.contains(document.activeElement)) {
            (opener.hidden ? atlas : opener).focus({preventScroll: true});
        }
        opener.setAttribute('aria-expanded', 'false');
        panel.hidden = options.hidden = helpContent.hidden = true;
        opener = null;
    }

    function togglePanel(button, city) {
        const alreadyOpen = button === opener;
        closePanel();
        if (alreadyOpen) return;
        reading();
        opener = button;
        button.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        const showHelp = button === help;
        options.hidden = showHelp;
        helpContent.hidden = !showHelp;
        restart.hidden = Boolean(city);
        panelTitle.textContent = button.querySelector('span').textContent;
        let target = panel.querySelector('.road-close');
        if (!showHelp) {
            list.replaceChildren();
            let year;
            stops.forEach((stop, index) => {
                if (city && stop.dataset.city !== city) return;
                if (year !== stop.dataset.year) {
                    year = stop.dataset.year;
                    const heading = document.createElement('h4');
                    heading.textContent = year;
                    list.append(heading);
                }
                const item = document.createElement('button');
                item.type = 'button';
                const when = document.createElement('span');
                when.textContent = date(stop);
                item.append(when, title(stop));
                if (current === index) {
                    item.setAttribute('aria-current', 'step');
                    target = item;
                }
                item.addEventListener('click', () => {
                    choose(index);
                    const card = stops[index];
                    card.tabIndex = -1;
                    card.focus({preventScroll: true});
                    card.scrollIntoView({block: 'nearest'});
                });
                list.append(item);
            });
            list.scrollTop = target.offsetTop - list.offsetTop - list.clientHeight / 2;
        }
        target.focus({preventScroll: true});
        panel.scrollIntoView({block: 'nearest'});
    }

    explore.addEventListener('click', () => togglePanel(explore));
    help.addEventListener('click', () => togglePanel(help));
    panel.querySelector('.road-close').addEventListener('click', closePanel);
    list.addEventListener('keydown', event => {
        if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const items = Array.from(list.querySelectorAll('button'));
        const index = items.indexOf(event.target);
        const next = {ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: items.length - 1};
        items[bounded(next[event.key], 0, items.length - 1)].focus();
    });

    function syncSelection(stop) {
        for (const link of languages) {
            const url = new URL(link.href);
            url.searchParams.set('order', direction === 1 ? 'latest' : 'oldest');
            url.searchParams.set('event', stop.id);
            link.href = url.href;
        }
    }

    function showCard(index, announce = false) {
        closePanel();
        const previousCity = stops[current].dataset.city;
        current = index;
        elapsed = 0;
        finished = false;
        paintClock(0);
        const stop = stops[index];
        for (const item of stops) item.hidden = item !== stop;
        syncSelection(stop);
        const pin = pinFor(stop.dataset.city);
        drawMap(stop.dataset.from ? 'world' : pin?.dataset.region || region || 'world', previousCity);
        updateControls();
        if (announce) status.textContent = title(stop) + ', ' + date(stop);
    }

    function choose(index) {
        reading();
        showCard(index, true);
    }

    function paintClock(ms) {
        const number = Math.abs(current - first()) + 1;
        const position = String(number).padStart(2, '0') + '/' + stops.length;
        if (positionText.textContent !== position) positionText.textContent = position;
        clock.value = finished ? duration : ms;
        const seconds = Math.ceil((duration - ms) / 1000);
        const time = finished ? (pt ? 'Fim' : 'Done') :
            (playing ? '' : pt ? 'Pausado ' : 'Paused ') + String(seconds).padStart(2, '0') + 's';
        if (clockText.textContent !== time) clockText.textContent = time;
    }

    function tick(now) {
        if (!playing) return;
        const ms = Math.max(0, now - since);
        if (ms >= duration) {
            showCard(current + direction);
            if (current === last()) {
                finished = true;
                pause();
                return;
            }
            since = now;
        }
        paintClock(Math.max(0, now - since));
        frameId = requestAnimationFrame(tick);
    }

    function run() {
        if (playing) return;
        closePanel();
        if (current === last()) showCard(first());
        started = playing = true;
        since = performance.now() - elapsed;
        updateControls();
        paintClock(elapsed);
        if (animation?.playState === 'paused') animation.play();
        frameId = requestAnimationFrame(tick);
    }

    for (const button of tour.querySelectorAll('[data-start]')) {
        button.addEventListener('click', () => {
            pause();
            setDirection(button.dataset.start);
            showCard(first(), true);
            play.focus({preventScroll: true});
            run();
        });
    }

    for (const pin of pins) {
        const events = stops.filter(entry => entry.dataset.city === pin.dataset.city);
        if (events.length > 1) {
            pin.setAttribute('aria-expanded', 'false');
            pin.setAttribute('aria-controls', 'road-options');
        }
        pin.addEventListener('click', () => {
            if (opener === pin) { closePanel(); return; }
            const active = events.includes(stops[current]) ? stops[current] : events[0];
            choose(stops.indexOf(active));
            if (events.length > 1) togglePanel(pin, pin.dataset.city);
        });
        pin.addEventListener('focus', reading);
    }

    regionButton.addEventListener('click', () => {
        reading();
        closePanel();
        drawMap(region === 'world' ? 'europe' : 'world');
    });
    continent.addEventListener('click', () => {
        regionButton.click();
        regionButton.focus({preventScroll: true});
    });
    newer.addEventListener('click', () => choose(current - 1));
    older.addEventListener('click', () => choose(current + 1));
    play.addEventListener('click', () => playing ? pause() : run());

    // Keep shortcuts local to the tour. Space, Enter and Tab remain native.
    const shortcuts = new Map([
        ['j', older], ['k', newer], ['p', play], ['e', explore], ['?', help],
        ['+', zoomIn], ['-', zoomOut], ['0', resetZoom], ['m', regionButton]
    ]);
    tour.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
            event.isComposing || event.target.closest('input, select, textarea, [contenteditable]')) return;
        if (finishIntro && event.key === 'Escape') {
            event.preventDefault();
            finishIntro();
            return;
        }
        if (event.key === 'Escape' && opener) {
            event.preventDefault();
            closePanel();
            return;
        }
        const button = shortcuts.get(event.key.toLowerCase());
        if (!button || event.repeat) return;
        event.preventDefault();
        finishIntro?.();
        button.click();
        if (!tour.contains(document.activeElement)) tour.focus({preventScroll: true});
    });

    function reading() { started = true; pause(); }
    const stories = tour.querySelector('.road-cards');
    stories.addEventListener('focusin', reading);
    stories.addEventListener('click', reading);
    function checkVisibility() {
        if (document.hidden) pause();
        else if (!finishIntro && atlasInView && !started && !reduced.matches) run();
    }
    document.addEventListener('visibilitychange', checkVisibility);
    reduced.addEventListener('change', () => {
        if (reduced.matches) { finishIntro?.(); pause(); drawMap(region); }
    });

    function playIntro() {
        const command = tour.querySelector('.road-command');
        const text = command.textContent;
        const listeners = new AbortController();
        const {signal} = listeners;
        const intro = createTerminalIntro(signal);
        finishIntro = () => {
            listeners.abort();
            tour.classList.remove('typing-command', 'printing-road');
            command.classList.remove('terminal-command-typing');
            command.textContent = text;
            if (document.activeElement === skip) tour.focus({preventScroll: true});
            skip.hidden = true;
            finishIntro = null;
            // Let a shortcut that skipped the intro take effect before autoplay.
            queueMicrotask(checkVisibility);
        };
        skip.addEventListener('click', finishIntro, {signal});
        for (const event of ['focusin', 'pointerdown']) {
            tour.addEventListener(event, ({target}) => {
                if (target !== tour && !skip.contains(target)) finishIntro();
            }, {signal});
        }

        skip.hidden = false;
        tour.classList.add('typing-command');
        intro.type(command, text, () => {
            tour.classList.replace('typing-command', 'printing-road');
            const controls = tools.querySelectorAll('.road-zoom, .clock-panel, .road-controls');
            const story = Array.from(stops[current].children, element => ({
                element, steps: element.matches('p, h3') ? 'lines' : 1
            }));
            // Give the pane borders a head start, then print the first event only.
            intro.print([
                { element: atlas, steps: 14, interval: 20 },
                ...Array.from(controls, element => ({ element })),
                ...story
            ], finishIntro, 120);
        });
    }

    tour.querySelector('.road-prompt').hidden = false;
    tools.hidden = false;
    stories.querySelector('.pane-title').hidden = false;
    tour.tabIndex = 0;
    tour.classList.add('ready');
    showCard(current);
    if (document.activeElement === document.body && !location.hash) {
        tour.classList.add('initial-focus');
        tour.addEventListener('blur', () => tour.classList.remove('initial-focus'), {once: true});
        tour.focus({preventScroll: true});
        if (!reduced.matches && initial < 0 && window.createTerminalIntro && tour.animate) playIntro();
    }
    const observer = new IntersectionObserver(([entry]) => {
        atlasInView = entry.intersectionRatio >= .5;
        checkVisibility();
    }, {threshold: [0, .5]});
    observer.observe(atlas);
})();
