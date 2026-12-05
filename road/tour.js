(() => {
    const tour = document.querySelector('#road-tour');
    if (!tour) return;
    const entries = Array.from(tour.querySelectorAll('.road-cards article'));
    if (!entries.length) return;
    const byId = new Map(entries.map(entry => [entry.id, entry]));
    for (const group of tour.querySelectorAll('.road-group')) {
        const members = group.querySelector('.road-members');
        for (const id of group.dataset.events.split(' ')) {
            const entry = byId.get(id);
            entry.tabIndex = -1;
            members.append(entry);
        }
        const cover = byId.get(group.dataset.photo)?.querySelector('img');
        if (cover) group.append(cover);
    }
    const stopFor = entry => entry.closest('.road-group') || entry;
    // Entries arrive newest first, so each group takes its newest member's position.
    const stops = [...new Set(entries.map(stopFor))];

    const pt = document.documentElement.lang === 'pt-BR';
    const tools = tour.querySelector('.road-tools');
    const atlas = tour.querySelector('.road-atlas');
    const map = atlas.querySelector('svg');
    const leg = map.querySelector('.road-leg');
    const pins = Array.from(atlas.querySelectorAll('.road-pin'));
    const regionButton = atlas.querySelector('.road-region');
    const visits = tour.querySelector('.road-visits');
    const select = tour.querySelector('select');
    const play = tour.querySelector('.road-play');
    const newer = tour.querySelector('.road-newer');
    const older = tour.querySelector('.road-older');
    const status = tour.querySelector('.road-announcement');
    const languages = document.querySelectorAll('.language-switch a');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const query = new URLSearchParams(location.search);
    const sharedEntry = byId.get(query.get('event'));
    const initial = sharedEntry ? stops.indexOf(stopFor(sharedEntry)) :
        stops.findIndex(stop => stop.id === query.get('stop'));
    let selectedEntry = null;
    let current = Math.max(0, initial);
    let started = initial >= 0;
    let playing = false;
    const duration = 5000;
    const clock = tour.querySelector('.road-clock');
    const clockText = tour.querySelector('.clock-time');
    const positionText = tour.querySelector('.clock-position');
    let direction = query.get('order') === 'oldest' ? -1 : 1;
    const first = () => direction === 1 ? 0 : stops.length - 1;
    const last = () => direction === 1 ? stops.length - 1 : 0;
    let elapsed = 0;
    let since = 0;
    let frameId;
    let finished = false;
    let animation;
    let region;
    let expandedCity;
    let visible = false;
    let motion;
    let shownFrame;
    let zoomLevel = 1;
    const zoomIn = atlas.querySelector('[data-zoom="in"]');
    const zoomOut = atlas.querySelector('[data-zoom="out"]');
    const resetZoom = atlas.querySelector('[data-zoom="reset"]');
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
    const overview = new Option('', '');
    overview.hidden = overview.disabled = true;
    select.append(overview);
    let group;
    for (const card of entries) {
        if (group?.label !== card.dataset.year) {
            group = document.createElement('optgroup');
            group.label = card.dataset.year;
            select.append(group);
        }
        const option = new Option(date(card) + ' — ' + title(card), card.id);
        group.append(option);
    }

    function updateControls() {
        newer.disabled = current === 0;
        older.disabled = current === stops.length - 1;
        if (playing) play.textContent = pt ? 'Ⅱ Pausar' : 'Ⅱ Pause';
        else if (finished || current === last()) play.textContent = pt ? '↻ Rever' : '↻ Replay';
        else if (started) play.textContent = pt ? '▶ Retomar' : '▶ Resume';
        else play.textContent = pt ? '▶ Iniciar' : '▶ Play';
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

    function paintFrame(frame) {
        shownFrame = frame;
        map.setAttribute('viewBox', [frame.x, frame.y, frame.w, frame.h].join(' '));
        for (const pin of pins) {
            const {x, y} = pin.dataset;
            const inBounds = x >= frame.x && x <= frame.x + frame.w && y >= frame.y && y <= frame.y + frame.h;
            const regionalPin = pin.dataset.region === 'europe';
            pin.hidden = !inBounds || (regionalPin && region === 'world' && zoomLevel < 6);
            position(pin, x, y, frame);
        }
        if (region === 'world') position(regionButton, 11, -51, frame);
        regionButton.hidden = region === 'world' && (zoomLevel >= 6 || 11 < frame.x || 11 > frame.x + frame.w || -51 < frame.y || -51 > frame.y + frame.h);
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
    atlas.addEventListener('keydown', event => {
        const offset = {ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2]}[event.key];
        if (!offset || zoomLevel <= 1) return;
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
        if (event.pointerType === 'touch' || event.button !== 0 || zoomLevel <= 1 || event.target.closest('.road-zoom, .road-region, a')) return;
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
        if (event.target.closest('.road-zoom, .road-region, a')) return;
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
        regionButton.textContent = europe ? (pt ? '‹ Mundo' : '‹ World') : (pt ? 'Europa +' : 'Europe +');
        regionButton.style.removeProperty('left');
        regionButton.style.removeProperty('top');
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

    function closeCity() {
        expandedCity = null;
        visits.hidden = true;
        visits.replaceChildren();
    }

    function syncSelection() {
        const stop = stops[current];
        overview.textContent = title(stop);
        select.value = selectedEntry?.id || '';
        for (const link of languages) {
            const url = new URL(link.href);
            for (const key of ['event', 'stop', 'details']) url.searchParams.delete(key);
            url.searchParams.set('order', direction === 1 ? 'latest' : 'oldest');
            if (selectedEntry) url.searchParams.set('event', selectedEntry.id);
            else {
                url.searchParams.set('stop', stop.id);
                if (!stop.querySelector('.road-members').hidden) url.searchParams.set('details', '1');
            }
            link.href = url.href;
        }
    }

    function setDetails(stop, open) {
        const button = stop.querySelector('.road-disclosure');
        const members = stop.querySelector('.road-members');
        members.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? (pt ? 'Ocultar eventos' : 'Hide events') : button.dataset.label;
        for (const entry of members.children) {
            if (entry === selectedEntry && open) entry.setAttribute('aria-current', 'true');
            else entry.removeAttribute('aria-current');
        }
    }

    function showCard(index, announce = false, entry = null, expanded = false) {
        const previousCity = stops[current].dataset.city;
        current = index;
        elapsed = 0;
        finished = false;
        paintClock(0);
        const stop = stops[index];
        for (const item of stops) item.hidden = item !== stop;
        const grouped = stop.classList.contains('road-group');
        selectedEntry = grouped ? entry : stop;
        if (grouped) setDetails(stop, !!entry || expanded);
        syncSelection();
        const pin = pinFor(stop.dataset.city);
        drawMap(stop.dataset.from ? 'world' : pin?.dataset.region || region || 'world', previousCity);
        closeCity();
        updateControls();
        const active = selectedEntry || stop;
        if (announce) status.textContent = title(active) + ', ' + date(active);
    }

    function choose(index, entry = null) {
        reading();
        showCard(index, true, entry);
    }

    function revealEntry(entry) {
        const stop = stopFor(entry);
        choose(stops.indexOf(stop), entry);
        if (stop !== entry) {
            entry.focus({preventScroll: true});
            entry.scrollIntoView({block: 'nearest'});
        }
    }

    for (const button of tour.querySelectorAll('.road-disclosure')) {
        button.addEventListener('click', () => {
            reading();
            selectedEntry = null;
            const open = button.getAttribute('aria-expanded') !== 'true';
            setDetails(stops[current], open);
            syncSelection();
        });
    }

    function paintClock(ms) {
        const number = Math.abs(current - first()) + 1;
        positionText.textContent = pt ? `Parada ${number} de ${stops.length}` : `Stop ${number} of ${stops.length}`;
        clock.value = finished ? duration : ms;
        const seconds = Math.ceil((duration - ms) / 1000);
        if (finished) clockText.textContent = pt ? 'Fim do percurso' : 'Tour complete';
        else if (playing) clockText.textContent = pt ? `Próximo em ${seconds} s` : `Next in ${seconds}s`;
        else clockText.textContent = pt ? `Pausado / ${seconds} s` : `Paused / ${seconds}s`;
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
        if (current === last()) showCard(first());
        started = playing = true;
        since = performance.now() - elapsed;
        closeCity();
        updateControls();
        paintClock(elapsed);
        if (animation?.playState === 'paused') animation.play();
        frameId = requestAnimationFrame(tick);
    }

    for (const button of tour.querySelectorAll('[data-start]')) {
        button.addEventListener('click', () => {
            pause();
            direction = button.dataset.start === 'oldest' ? -1 : 1;
            showCard(first(), true);
            run();
        });
    }

    for (const pin of pins) {
        pin.addEventListener('click', () => {
            const city = pin.dataset.city;
            if (expandedCity === city) { closeCity(); return; }
            const events = entries.filter(entry => entry.dataset.city === city);
            const active = selectedEntry?.dataset.city === city ? selectedEntry : events[0];
            if (events.length === 1) { revealEntry(active); return; }
            choose(stops.indexOf(stopFor(active)));
            expandedCity = city;
            const heading = document.createElement('p');
            heading.textContent = pin.textContent.trim();
            visits.append(heading);
            for (const entry of events) {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = date(entry) + ' — ' + title(entry);
                if (entry === active) button.setAttribute('aria-current', 'step');
                button.addEventListener('click', () => {
                    revealEntry(entry);
                    if (stopFor(entry) === entry) pin.focus({preventScroll: true});
                });
                visits.append(button);
            }
            visits.hidden = false;
            visits.querySelector('[aria-current]').focus({preventScroll: true});
        });
    }

    regionButton.addEventListener('click', () => {
        started = true;
        pause();
        closeCity();
        drawMap(region === 'world' ? 'europe' : 'world');
    });
    newer.addEventListener('click', () => choose(current - 1));
    older.addEventListener('click', () => choose(current + 1));
    play.addEventListener('click', () => playing ? pause() : run());
    select.addEventListener('change', () => revealEntry(byId.get(select.value)));
    function reading() { started = true; pause(); }
    select.addEventListener('focus', reading);
    select.addEventListener('pointerdown', reading);
    const stories = tour.querySelector('.road-cards');
    stories.addEventListener('focusin', reading);
    stories.addEventListener('click', reading);
    for (const pin of pins) pin.addEventListener('focus', reading);
    function checkVisibility() {
        if (!visible || document.hidden) pause();
        else if (!started && !reduced.matches) run();
    }
    document.addEventListener('visibilitychange', checkVisibility);
    reduced.addEventListener('change', () => {
        if (reduced.matches) { pause(); drawMap(region); }
    });

    showCard(current, false, sharedEntry, initial >= 0 && query.get('details') === '1');
    tools.hidden = false;
    tour.classList.add('ready');
    if (sharedEntry && stopFor(sharedEntry) !== sharedEntry) sharedEntry.scrollIntoView({block: 'nearest'});
    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= .5;
        checkVisibility();
    }, {threshold: [0, .5]});
    observer.observe(atlas);
})();
