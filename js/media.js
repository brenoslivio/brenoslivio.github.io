(() => {
    const widget = document.querySelector(".media-widget");
    if (!widget) return;

    const origin = "https://media.breno.science";
    const zone = "America/Sao_Paulo";
    const lang = document.documentElement.lang;
    const pt = lang.toLowerCase() === "pt-br";
    const text = pt ? {
        song: "Última música", movie: "Último filme", episode: "Último episódio",
        listening: "Ouvindo agora", watching: "Assistindo agora", paused: "Em pausa",
        empty: "Sem atividade recente", unavailable: "Reprodução indisponível no momento.",
        noWeek: "Totais semanais indisponíveis"
    } : {
        song: "Last song", movie: "Last movie", episode: "Last episode",
        listening: "Listening now", watching: "Watching now", paused: "Paused",
        empty: "No recent activity", unavailable: "Playback is temporarily unavailable.",
        noWeek: "Weekly totals unavailable"
    };
    const kinds = [
        {type: "music", key: "lastPlayedSong", label: text.song, icon: "fa-music"},
        {type: "movies", key: "lastPlayedMovie", label: text.movie, icon: "fa-film"},
        {type: "series", key: "lastPlayedEpisode", label: text.episode, icon: "fa-tv"}
    ];
    const trigger = widget.querySelector(".media-trigger");
    const panel = widget.querySelector(".media-panel");
    const desktop = window.matchMedia("(width > 68rem)");
    const list = panel.querySelector(".media-rows");
    const weekRange = panel.querySelector(".media-range");
    const weekNote = panel.querySelector(".media-week-note");
    const counters = panel.querySelectorAll("[data-minutes]");
    const playedDate = new Intl.DateTimeFormat(lang, {month: "short", day: "numeric", timeZone: zone});
    const weekDate = new Intl.DateTimeFormat(lang, {month: "short", day: "numeric", timeZone: "UTC"});
    const isoDay = new Intl.DateTimeFormat("sv-SE", {timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit"});
    const number = new Intl.NumberFormat(lang);
    const cacheKey = "public-playback-recent-v1";
    let snapshot, stats, signature, expiryTimer, closeTimer;
    let loadingRecent = false, loadingStats = false, nextStats = 0;
    let pinned = false, hovering = false;

    function element(tag, className, value) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (value) node.textContent = value;
        return node;
    }

    function itemDetail(type, item) {
        if (!item) return "";
        if (type === "movies") return String(item.year ?? "");
        if (type === "music") {
            return [item.artists?.join(", ") || item.albumArtist, item.album].filter(Boolean).join(" — ");
        }
        const episodeNumber = item.season != null && item.episode != null
            ? "S" + String(item.season).padStart(2, "0") + "E" + String(item.episode).padStart(2, "0") : "";
        return [episodeNumber, item.show && item.title].filter(Boolean).join(" — ");
    }

    function mediaRow({type, icon}, item, label, current) {
        const row = element("article", "media-row");
        const art = element("div", "media-art");
        const fallback = element("i", "fas " + icon);
        fallback.setAttribute("aria-hidden", "true");
        art.append(fallback);
        if (item?.coverArtUrl?.startsWith(origin + "/art/")) {
            const image = element("img");
            image.alt = "";
            image.onload = () => fallback.remove();
            image.onerror = () => image.remove();
            image.src = item.coverArtUrl;
            art.append(image);
        }
        const info = element("div");
        const meta = element("div", "media-meta");
        meta.append(element("span", current ? "media-current" : "", label));
        if (!current && Number.isFinite(Date.parse(item?.playedAt))) {
            const time = element("time", "", playedDate.format(new Date(item.playedAt)));
            time.dateTime = item.playedAt;
            meta.append(time);
        }
        const title = element("div", "media-item-title", item?.show || item?.title || text.empty);
        title.title = title.textContent;
        info.append(meta, title);
        const detail = itemDetail(type, item);
        if (detail) {
            const subtitle = element("div", "media-detail", detail);
            subtitle.title = detail;
            info.append(subtitle);
        }
        row.append(art, info);
        return row;
    }

    function renderRecent() {
        if (!snapshot) return;
        const live = Date.parse(snapshot.validUntil) > Date.now() ? snapshot.nowPlaying : null;
        const rows = kinds.map(kind => {
            const current = kind.type === live?.type;
            let label = kind.label;
            if (current) {
                label = live.state === "paused" ? text.paused : kind.type === "music" ? text.listening : text.watching;
            }
            return {kind, item: current ? live : snapshot[kind.key], label, current};
        });
        rows.sort((a, b) => Number(b.current) - Number(a.current));
        const next = JSON.stringify(rows);
        if (next !== signature) {
            list.replaceChildren(...rows.map(r => mediaRow(r.kind, r.item, r.label, r.current)));
            signature = next;
        }
    }

    async function getFeed(path) {
        const response = await fetch(origin + path, {credentials: "omit", signal: AbortSignal.timeout(8000)});
        if (!response.ok) throw new Error("Playback feed unavailable");
        const data = await response.json();
        if (data.schemaVersion !== 1) throw new Error("Unknown playback feed version");
        return data;
    }

    async function refreshRecent() {
        if (document.hidden || loadingRecent) return;
        loadingRecent = true;
        try {
            const data = await getFeed("/recent.json");
            const expires = Date.parse(data.validUntil);
            if (!Number.isFinite(expires)) throw new Error("Missing playback expiry");
            snapshot = data;
            renderRecent();
            clearTimeout(expiryTimer);
            if (expires > Date.now()) expiryTimer = setTimeout(renderRecent, expires - Date.now() + 1);
            // Remember history only. A fresh server response is required for a live label.
            try { localStorage.setItem(cacheKey, JSON.stringify({...data, nowPlaying: null})); } catch {}
        } catch {
            if (snapshot) renderRecent();
            else list.textContent = text.unavailable;
        } finally {
            loadingRecent = false;
        }
    }

    function weekDates() {
        // Use a UTC date for arithmetic on the São Paulo calendar day.
        const monday = new Date(isoDay.format(new Date()) + "T00:00:00Z");
        monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
        const sunday = new Date(monday);
        sunday.setUTCDate(monday.getUTCDate() + 6);
        return {start: monday.toISOString().slice(0, 10), end: sunday.toISOString().slice(0, 10)};
    }

    function renderWeek() {
        const {start, end} = weekDates();
        const formatDate = day => weekDate.format(new Date(day + "T00:00:00Z"));
        weekRange.textContent = formatDate(start) + " – " + formatDate(end);
        const tracked = Date.parse(stats?.trackingSince);
        const first = Number.isFinite(tracked) ? isoDay.format(tracked) : "";
        let seconds;
        if (stats?.thisWeek?.start === start && stats.thisWeek.end === end) {
            seconds = stats.thisWeek.seconds;
        } else if (stats && !stats.thisWeek && first >= start && first <= end) {
            // Older exporters have only lifetime totals. They are exact during the initial week.
            seconds = Object.fromEntries(kinds.map(({type}) => [type, stats[type]?.seconds]));
        }
        const available = kinds.every(({type}) => Number.isFinite(seconds?.[type]) && seconds[type] >= 0);
        for (const counter of counters) {
            if (available) {
                counter.replaceChildren(number.format(Math.floor(seconds[counter.dataset.minutes] / 60)), element("small", "", " min"));
            } else {
                counter.textContent = "—";
            }
        }
        weekNote.textContent = available ? "" : text.noWeek;
    }

    async function refreshStats() {
        if (document.hidden || loadingStats) return;
        if (Date.now() < nextStats) {
            if (stats) renderWeek();
            return;
        }
        loadingStats = true;
        try {
            stats = await getFeed("/stats");
            nextStats = Date.now() + 5 * 60_000;
        } catch {
            nextStats = Date.now() + 30_000;
        } finally {
            loadingStats = false;
            renderWeek();
        }
    }

    function setOpen(open) {
        clearTimeout(closeTimer);
        panel.hidden = !open;
        trigger.setAttribute("aria-expanded", String(open));
        if (open) {
            refresh();
            if (!desktop.matches) widget.scrollIntoView({block: "nearest"});
        }
    }
    function close() {
        pinned = false;
        if (panel.contains(document.activeElement)) trigger.focus({preventScroll: true});
        setOpen(false);
    }
    function refresh() {
        refreshRecent();
        refreshStats();
    }
    widget.addEventListener("pointerenter", event => {
        if (!desktop.matches || event.pointerType !== "mouse") return;
        hovering = true;
        setOpen(true);
    });
    widget.addEventListener("pointerleave", event => {
        if (!desktop.matches || event.pointerType !== "mouse") return;
        hovering = false;
        closeTimer = setTimeout(() => {
            if (!pinned && !widget.contains(document.activeElement)) setOpen(false);
        }, 180);
    });
    trigger.addEventListener("click", () => {
        pinned = !pinned;
        setOpen(pinned);
    });
    widget.addEventListener("focusout", () => setTimeout(() => {
        if (!widget.contains(document.activeElement) && !hovering) close();
    }, 0));
    document.addEventListener("pointerdown", event => { if (!widget.contains(event.target)) close(); });
    desktop.addEventListener("change", () => {
        hovering = false;
        close();
    });
    // Escape dismisses playback before the containing menu or page terminal.
    document.addEventListener("keydown", event => {
        if (event.key !== "Escape" || panel.hidden) return;
        event.preventDefault();
        event.stopPropagation();
        close();
    }, true);
    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        if (cached?.schemaVersion === 1) {
            snapshot = {...cached, nowPlaying: null};
            renderRecent();
        }
    } catch {}
    function openLinkedPanel() {
        if (location.hash !== "#" + panel.id) return;
        pinned = true;
        setOpen(true);
        trigger.focus({preventScroll: true});
    }
    widget.hidden = false;
    window.addEventListener("hashchange", openLinkedPanel);
    openLinkedPanel();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    refresh();
    setInterval(refreshRecent, 10_000);
    setInterval(refreshStats, 30_000);
})();
