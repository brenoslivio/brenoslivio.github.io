const scope = '/js/rebuilt/';
const mime = {
    html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript',
    mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml',
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
    mp4: 'video/mp4', pdf: 'application/pdf', woff2: 'font/woff2', xml: 'application/xml'
};

async function preview(host, files, title, signal, onPreviewReady) {
    const reg = await navigator.serviceWorker.register(scope + 'sw.js');
    if (!reg.active || reg.active.state !== 'activated') {
        const sw = reg.installing || reg.waiting || reg.active;
        await new Promise((resolve, reject) => {
            sw.addEventListener('statechange', () => {
                if (sw.state === 'activated') resolve();
                if (sw.state === 'redundant') reject(Error('Service Worker'));
            });
        });
    }
    signal.throwIfAborted();
    const id = crypto.randomUUID();
    const prefix = scope + id + '/';
    const cacheName = 'rebuild-' + id;
    const cache = await caches.open(cacheName);
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.hidden = true;
    const dispose = () => {
        frame.remove();
        caches.delete(cacheName);
    };
    try {
        await Promise.all(files.map(({ path, data }) => cache.put(prefix + path,
            new Response(data, { headers: {
                'Content-Type': mime[path.split('.').pop()] || 'text/plain',
                'Cache-Control': 'no-store'
            } }))));
        signal.throwIfAborted();
        signal.addEventListener('abort', dispose, { once: true });
        window.addEventListener('pagehide', event => {
            if (!event.persisted) dispose();
        }, { signal });
        frame.src = prefix + (document.documentElement.lang === 'pt-BR' ? 'pt-br/' : '');
        await new Promise((resolve, reject) => {
            frame.addEventListener('load', () => {
                const doc = frame.contentDocument;
                if (!doc) return;
                if (!doc.querySelector('main')) return reject(Error('Preview'));
                // Keep absolute site links, including dynamically added ones,
                // in this delivery scope without editing the generated files.
                doc.addEventListener('click', event => {
                    const link = event.target.closest('a[href]');
                    if (!link || link.origin !== location.origin || link.pathname.startsWith(scope)) return;
                    link.href = prefix + link.pathname.slice(1) + link.search + link.hash;
                }, true);
                resolve();
            });
            signal.addEventListener('abort', () => reject(signal.reason), { once: true });
            host.append(frame);
        });
        const message = document.createElement('p');
        message.className = 'terminal-message';
        message.textContent = onPreviewReady();
        frame.before(message);
        frame.hidden = false;
    } catch (error) {
        dispose();
        throw error;
    }
}

function supported() {
    return WebAssembly.Suspending && WebAssembly.promising && window.isSecureContext &&
        navigator.serviceWorker && window.DecompressionStream;
}

function startGuest() {
    return new Worker(new URL('./rebuild-worker.js?v=10', import.meta.url), { type: 'module' });
}

function bootTitle(pt) {
    return pt ? 'Inicialização do NixOS (snapshot salvo)' : 'NixOS boot log (saved snapshot)';
}
function bootExcerpt(text, pt) {
    return `${bootTitle(pt)}\n${text}\n`;
}

// Show the recorded systemd messages separately from live resume progress.
let idle;
function finishCommands(guest) {
    clearTimeout(guest.timer);
    if (!guest.ready && guest.panel) {
        guest.panel.querySelector('.guest-title').textContent = '';
        guest.panel.querySelector('pre').textContent = '';
    }
    for (const resolve of guest.waiting.splice(0)) resolve(null);
}

export function discard() {
    if (!idle) return;
    finishCommands(idle);
    idle.worker.terminate();
    idle = undefined;
}

function prepare(host, pt) {
    const worker = startGuest();
    const panel = host.querySelector('.guest-startup');
    const title = panel?.querySelector('.guest-title');
    if (title) title.textContent = pt ? 'Carregando snapshot do NixOS…' : 'Loading NixOS snapshot…';
    const guest = { worker, panel, downloaded: 0, log: '', waiting: [] };
    idle = guest;
    worker.onerror = () => { if (idle === guest) discard(); };
    worker.onmessage = ({ data }) => {
        if (idle !== guest) return;
        if (data.error) return discard();
        if (data.command) guest.waiting.shift()(data.result);
        if (data.bootLog) {
            if (panel) {
                title.textContent = bootTitle(pt);
                panel.querySelector('pre').textContent = data.bootLog;
            }
            guest.log += bootExcerpt(data.bootLog, pt);
        }
        if (data.downloaded) guest.downloaded = data.downloaded;
        if (data.log) guest.log += data.log;
        if (data.phase === 'ready') {
            guest.ready = true;
            const login = panel?.querySelector('.guest-login');
            const system = guest.log.match(/^([^ |]+) \| (NixOS \S+) \| systemd/m);
            if (system && login) {
                const [, hostname, version] = system;
                login.textContent = pt ? `${version}   Boas-vindas a ${hostname}!` : `${version}   Welcome to ${hostname}!`;
            }
        }
    };
}

export function command(host, pt, name, directory) {
    if (!supported()) return null;
    if (!idle) prepare(host, pt);
    clearTimeout(idle.timer);
    idle.timer = setTimeout(discard, 120000);
    return new Promise(resolve => {
        idle.waiting.push(resolve);
        idle.worker.postMessage({ command: name, pt, directory });
    });
}

export async function run(host, pt, signal, began, onPreviewReady) {
    const t = (en, br) => pt ? br : en;
    const guest = idle;
    if (guest) {
        idle = undefined;
        finishCommands(guest);
    }
    const panel = document.createElement('div');
    const bar = document.createElement('div');
    const status = document.createElement('span');
    const meter = document.createElement('span');
    const stop = document.createElement('button');
    const log = document.createElement('pre');
    panel.className = 'build-panel';
    panel.setAttribute('aria-live', 'off');
    bar.className = 'build-status';
    status.setAttribute('role', 'status');
    stop.textContent = t('Cancel', 'Cancelar');
    log.tabIndex = 0;
    log.setAttribute('aria-label', t('Build log', 'Log da compilação'));
    bar.append(status, meter, stop);
    panel.append(bar, log);
    host.querySelector('.build-panel')?.remove();
    host.append(panel);
    const session = new AbortController();
    const cancel = () => session.abort();
    signal.addEventListener('abort', cancel, { once: true });
    stop.onclick = cancel;
    let downloaded = guest?.downloaded ?? 0;
    if (guest) log.append(guest.log);
    const tick = () => {
        const seconds = ((performance.now() - began) / 1000).toFixed(1);
        meter.textContent = (downloaded / 1e6).toFixed(1) + ' MB  /  ' + seconds + ' s';
    };
    tick();
    const timer = setInterval(tick, 100);
    let worker = guest?.worker;
    try {
        if (!supported()) {
            throw Error(t('Use a browser with WebAssembly JSPI over HTTPS or localhost.',
                'Use um navegador com WebAssembly JSPI em HTTPS ou localhost.'));
        }
        status.textContent = guest?.ready ? t('Building with Nix', 'Compilando com Nix')
            : t('Resuming NixOS ARM64', 'Retomando NixOS ARM64');
        stop.focus({ preventScroll: true });
        host.scrollIntoView({ block: 'nearest' });
        worker ??= startGuest();
        const files = await new Promise((resolve, reject) => {
            session.signal.addEventListener('abort', () => reject(session.signal.reason), { once: true });
            worker.onerror = e => reject(Error(e.message || 'Web Worker'));
            worker.onmessage = ({ data }) => {
                if (data.error) reject(Error(data.error));
                if (data.downloaded) downloaded = data.downloaded;
                if (data.bootLog) log.append(bootExcerpt(data.bootLog, pt));
                if (data.log) {
                    const pinned = log.scrollHeight - log.scrollTop - log.clientHeight < 24;
                    log.append(data.log);
                    if (pinned) log.scrollTop = log.scrollHeight;
                }
                if (data.phase === 'build') status.textContent = t('Building with Nix', 'Compilando com Nix');
                if (data.phase === 'verify') status.textContent = t('Comparing Nix hashes', 'Comparando hashes do Nix');
                if (data.files) resolve(data.files);
            };
            worker.postMessage('nix build .#website');
        });
        worker.terminate();
        status.textContent = t('Opening preview', 'Abrindo prévia');
        await preview(panel, files, t('Rebuilt website', 'Site reconstruído'), session.signal, onPreviewReady);
        status.textContent = t('✓ Reproducibility verified. The builds are identical.',
            '✓ Reprodutibilidade verificada. As compilações são idênticas.');
        log.classList.add('complete');
        log.scrollTop = log.scrollHeight;
        if (stop === document.activeElement) panel.scrollIntoView({ block: 'nearest' });
        stop.textContent = t('Close', 'Fechar');
        clearInterval(timer);
        tick();
        await new Promise(resolve => session.signal.addEventListener('abort', resolve, { once: true }));
    } catch (error) {
        if (!session.signal.aborted) {
            status.textContent = t('Build failed', 'Falha na compilação');
            status.className = 'terminal-error';
            log.append('\n' + error.message);
            log.scrollTop = log.scrollHeight;
            stop.remove();
        }
    } finally {
        worker?.terminate();
        clearInterval(timer);
        signal.removeEventListener('abort', cancel);
        if (session.signal.aborted) panel.remove();
    }
}
