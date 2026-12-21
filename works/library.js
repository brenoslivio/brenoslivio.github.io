(() => {
    const main = document.querySelector('main');
    const nav = main.querySelector('.contents');
    const tabs = [...nav.querySelectorAll('a')];
    const sections = tabs.map(link => document.querySelector(link.hash));
    if (!sections.length || sections.some(section => !section) || !main.querySelector('dialog')?.showModal) return;

    const t = (en, br) => document.documentElement.lang === 'pt-BR' ? br : en;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const copy = t('Copy citation', 'Copiar referência');
    const search = t('Search by title, author, venue or year', 'Buscar por título, autor, evento ou ano');
    const help = t('Keyboard shortcuts', 'Atalhos do teclado');
    const languages = document.querySelectorAll('.language-switch a');
    const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const names = tabs.map(tab => tab.textContent);
    let category, matches, active, finishIntro;

    const app = document.createElement('div');
    app.id = 'works-terminal';
    app.tabIndex = 0;
    app.setAttribute('role', 'region');
    app.setAttribute('aria-label', main.querySelector('h1').textContent);
    app.innerHTML = `
        <div class="command-bar">
            <span aria-hidden="true"><b>brenoslivio@ahimsa</b>:<strong>~</strong>$ <span class="command">works</span></span>
            <button class="skip" hidden>${t('Skip', 'Pular')}</button>
            <button class="help"><kbd>[?]</kbd> ${t('Help', 'Ajuda')}</button>
        </div>
        <div class="tools">
            <label class="search"><kbd>[/]</kbd><input type="search" autocomplete="off" spellcheck="false"
                aria-label="${search}" placeholder="${t('Search this category', 'Buscar nesta categoria')}"></label>
        </div>
        <div class="empty" hidden>
            <p>${t('No matching works.', 'Nenhum trabalho encontrado.')}</p>
            <button class="reset">${t('Clear search', 'Limpar busca')}</button>
        </div>
        <span role="status" class="visually-hidden"></span>`;
    const tools = app.querySelector('.tools');
    const input = tools.querySelector('input');
    const skip = app.querySelector('.skip');
    const status = app.querySelector('[role=status]');
    const empty = app.querySelector('.empty');

    const popup = document.createElement('dialog');
    popup.className = 'library-dialog';
    popup.setAttribute('aria-labelledby', 'dialog-title');
    popup.innerHTML = `<form method="dialog"><h2 id="dialog-title"></h2>
        <button autofocus>${t('Close', 'Fechar')}</button></form><div class="panel"></div>`;
    function showPanel(title, body) {
        popup.querySelector('h2').textContent = title;
        popup.querySelector('.panel').replaceChildren(body);
        popup.showModal();
    }
    popup.addEventListener('click', event => {
        if (event.target === popup) popup.close();
    });
    app.querySelector('.help').addEventListener('click', () => {
        const list = document.createElement('dl');
        for (const [key, label] of [
            ['1–3', names.join(' / ')], ['/', search],
            ['j / ↓', t('Next citation', 'Próxima referência')],
            ['k / ↑', t('Previous citation', 'Referência anterior')],
            ['y', copy], ['Enter', t('Enlarge figure or open PDF', 'Ampliar figura ou abrir PDF')],
            ['Esc', t('Close or clear search', 'Fechar ou limpar busca')]
        ]) {
            const term = document.createElement('dt');
            const description = document.createElement('dd');
            term.textContent = key;
            description.textContent = label;
            list.append(term, description);
        }
        showPanel(help, list);
    });

    // Read the existing HTML once. Each citation and its original links stay in
    // the same section, including when another category is being displayed.
    const keywords = new Map();
    const note = main.querySelector('.contribution');
    const canonical = document.querySelector('link[rel=canonical]').href;
    const sentence = text => text.trim().replace(/([^.!?])$/, '$1.');
    for (const article of main.querySelectorAll('article')) {
        const title = article.querySelector('cite').textContent;
        const authors = article.querySelector('.authors');
        const venue = article.querySelector('.venue').textContent;
        const year = article.closest('.year')?.querySelector('h3').textContent;
        const resources = article.querySelector('.resources');
        const source = new URL(resources.querySelector('a').getAttribute('href'), canonical);
        const citation = [sentence(authors.textContent.replaceAll('†', '')), sentence(title),
            sentence(year ? venue + ', ' + year : venue), source.href].join(' ');
        keywords.set(article, normalize([citation, article.id.replaceAll('-', ' ')].join(' ')));
        article.tabIndex = -1;
        if (note && authors.querySelector('sup')) authors.after(note.cloneNode(true));

        const button = document.createElement('button');
        button.className = 'copy';
        button.innerHTML = `<kbd>[y]</kbd> <span>${copy}</span>`;
        button.setAttribute('aria-label', copy + ' — ' + title);
        resources.append(button);
        let timer;
        button.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(citation);
                const label = button.querySelector('span');
                status.textContent = label.textContent = t('Copied!', 'Copiada!');
                clearTimeout(timer);
                timer = setTimeout(() => label.textContent = copy, 1800);
            } catch {
                const text = document.createElement('textarea');
                text.readOnly = true;
                text.value = citation;
                text.setAttribute('aria-label', copy);
                showPanel(copy, text);
                text.select();
            }
        });
    }
    note?.remove();

    function setActive(article) {
        active?.classList.remove('active');
        active?.removeAttribute('aria-current');
        active = article;
        active?.classList.add('active');
        active?.setAttribute('aria-current', 'true');
        for (const link of languages) link.hash = active?.id || category.id;
    }
    function filter(preferred) {
        const terms = normalize(input.value.trim()).split(/\s+/);
        matches = [...category.querySelectorAll('article')].filter(article => {
            article.hidden = !terms.every(term => keywords.get(article).includes(term));
            return !article.hidden;
        });
        for (const group of category.querySelectorAll('.year')) {
            group.hidden = !group.querySelector('article:not([hidden])');
        }
        empty.hidden = !!matches.length;
        const index = sections.indexOf(category);
        tabs[index].querySelector('span').textContent = matches.length;
        status.textContent = matches.length ? names[index] + ' ' + matches.length : empty.querySelector('p').textContent;
        setActive(matches.includes(preferred) ? preferred : matches[0]);
    }
    function showCategory(section, article) {
        category = section;
        input.value = '';
        sections.forEach((item, i) => {
            item.hidden = item !== section;
            if (item.hidden) tabs[i].removeAttribute('aria-current');
            else tabs[i].setAttribute('aria-current', 'location');
            tabs[i].querySelector('span').textContent = item.querySelectorAll('article').length;
        });
        filter(article);
    }
    function remember(id, push = false) {
        if (location.hash !== '#' + id) history[push ? 'pushState' : 'replaceState'](null, '', '#' + id);
    }
    function showStart() {
        window.scrollTo({top: 0, behavior: 'instant'});
    }
    function revealArticle(article) {
        if (article === matches[0]) showStart();
        else article.scrollIntoView({block: 'start'});
    }
    function fromHash() {
        finishIntro?.();
        const target = document.getElementById(location.hash.slice(1));
        const section = sections.find(item => item.contains(target)) || sections[0];
        const article = target?.closest('article');
        showCategory(section, article);
        if (article) revealArticle(article);
        else if (!location.hash || target === section) showStart();
        if (document.activeElement === document.body) app.focus({preventScroll: true});
    }
    tabs.forEach((tab, i) => {
        tab.append(' ', document.createElement('span'));
        sections[i].tabIndex = -1;
        sections[i].querySelector('h2').classList.add('visually-hidden');
        tab.addEventListener('click', event => {
            if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            showCategory(sections[i]);
            remember(category.id, true);
            showStart();
            app.focus({preventScroll: true});
        });
    });
    // The selected citation determines the starting position, not a previous scroll offset.
    history.scrollRestoration = 'manual';
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('pageshow', event => {
        if (event.persisted) fromHash();
        else if (active === matches[0] && location.hash !== '#media-panel') showStart();
    });
    input.addEventListener('input', () => {
        filter();
        remember(category.id);
        showStart();
    });
    function clearSearch() {
        input.value = '';
        filter();
        showStart();
    }
    empty.querySelector('button').addEventListener('click', () => {
        clearSearch();
        input.focus();
    });

    function goTo(article) {
        setActive(article);
        remember(article.id);
        article.focus({preventScroll: true});
        revealArticle(article);
        status.textContent = article.querySelector('cite').textContent;
    }
    for (const event of ['focusin', 'click']) {
        app.addEventListener(event, ({target}) => {
            const article = target.closest('article');
            if (article) setActive(article);
        });
    }
    app.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
        const key = event.key.toLowerCase();
        if (finishIntro) {
            finishIntro();
            if (key === 'escape') return;
        }
        if (key === 'escape') {
            event.preventDefault();
            if (input.value) clearSearch();
            app.focus({preventScroll: true});
            return;
        }
        if (event.target === input) {
            if (key === 'enter' && active) goTo(active);
            return;
        }
        if (key === 'enter' && event.target.closest('a, button')) return;
        const step = {j: 1, arrowdown: 1, k: -1, arrowup: -1}[key];
        if (!step && !['1', '2', '3', '/', '?', 'y', 'enter'].includes(key)) return;
        event.preventDefault();
        if (event.repeat && !step) return;
        if (tabs[Number(key) - 1]) tabs[Number(key) - 1].click();
        else if (key === '/') {
            input.focus();
            input.select();
        } else if (key === '?') app.querySelector('.help').click();
        else if (active) {
            // After a manual scroll, act on a citation the reader can see.
            const top = tools.getBoundingClientRect().bottom;
            const visible = article => {
                const rect = article.getBoundingClientRect();
                return rect.bottom > top && rect.top < innerHeight;
            };
            if (!visible(active)) setActive(matches.find(visible) || active);
            if (step) goTo(matches[(matches.indexOf(active) + step + matches.length) % matches.length]);
            else if (key === 'y') active.querySelector('.copy').click();
            else (active.querySelector('a.preview') || active.querySelector('.resources a')).click();
        }
    });

    function playIntro() {
        const controller = new AbortController();
        const {signal} = controller;
        const intro = createTerminalIntro(signal);
        const command = app.querySelector('.command');
        finishIntro = () => {
            controller.abort();
            app.classList.remove('typing', 'printing');
            command.classList.remove('terminal-command-typing');
            command.textContent = 'works';
            if (document.activeElement === skip) app.focus({preventScroll: true});
            skip.hidden = true;
            finishIntro = null;
        };
        skip.hidden = false;
        skip.addEventListener('click', finishIntro, {signal});
        for (const event of ['pointerdown', 'focusin']) {
            app.addEventListener(event, ({target}) => {
                if (target !== skip) finishIntro();
            }, {signal});
        }
        reduced.addEventListener('change', finishIntro, {signal});
        app.classList.add('typing');
        intro.type(command, 'works', () => {
            app.classList.replace('typing', 'printing');
            intro.print([
                {element: tools},
                ...matches.map(element => ({element, steps: 6, interval: 20}))
            ], finishIntro);
        });
    }

    nav.before(app);
    tools.prepend(nav);
    app.append(...sections);
    main.append(popup);
    main.classList.add('enhanced');
    const autoFocus = document.activeElement === document.body;
    if (autoFocus) {
        app.classList.add('initial-focus');
        app.addEventListener('blur', () => app.classList.remove('initial-focus'), {once: true});
    }
    fromHash();
    if (autoFocus && !location.hash && !reduced.matches && window.createTerminalIntro && app.animate) playIntro();
})();
