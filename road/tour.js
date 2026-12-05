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
    let timer;
    let animation;
    let region;
    let expandedCity;
    let visible = false;
    let motion;
    let shownFrame;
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
        else if (older.disabled) play.textContent = pt ? '↻ Rever' : '↻ Replay';
        else if (started) play.textContent = pt ? '▶ Retomar' : '▶ Resume';
        else play.textContent = pt ? '▶ Iniciar' : '▶ Play';
    }

    function pause() {
        clearTimeout(timer);
        playing = false;
        animation?.pause();
        updateControls();
    }

    function position(element, x, y, frame) {
        element.style.left = (x - frame.x) / frame.w * 100 + '%';
        element.style.top = (y - frame.y) / frame.h * 100 + '%';
    }

    function paintFrame(frame) {
        shownFrame = frame;
        map.setAttribute('viewBox', [frame.x, frame.y, frame.w, frame.h].join(' '));
        for (const pin of pins) position(pin, pin.dataset.x, pin.dataset.y, frame);
        if (region === 'world') position(regionButton, 11, -51, frame);
    }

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
        region = view;
        const frame = frames[view];
        const europe = view === 'europe';
        atlas.classList.toggle('regional', europe);
        const {city, from} = stops[current].dataset;
        for (const pin of pins) {
            pin.hidden = pin.dataset.region !== view;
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
        if (from && view === 'world') {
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

    function tick() {
        timer = setTimeout(() => {
            showCard(current + 1);
            if (current === stops.length - 1) pause();
            else tick();
        }, 5000);
    }

    function run() {
        if (playing) return;
        if (current === stops.length - 1) showCard(0);
        started = true;
        playing = true;
        closeCity();
        updateControls();
        if (animation?.playState === 'paused') animation.play();
        tick();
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
