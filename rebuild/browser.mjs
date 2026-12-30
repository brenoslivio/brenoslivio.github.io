// Run against the static preview. The only extra test dependency is playwright-core.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const origin = new URL(process.argv[2] || 'http://127.0.0.1:8000/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    // Keep third-party analytics, fonts and music services out of the measurement.
    await page.route('**/*', route => new URL(route.request().url()).origin === origin.origin
        ? route.continue() : route.abort());
    const requests = [];
    page.on('request', req => requests.push(new URL(req.url()).pathname));
    page.on('pageerror', console.error);
    // Observe the real worker messages without changing the VM or its responses.
    await page.addInitScript(() => {
        window.events = [];
        window.Worker = class extends Worker {
            constructor(...args) {
                super(...args);
                this.addEventListener('message', ({ data }) => {
                    if (data.phase) window.events.push(data.phase);
                    if (data.command && data.result) window.events.push(data.command);
                });
            }
        };
    });
    const manifest = page.waitForResponse(res =>
        new URL(res.url()).pathname === '/rebuild/manifest.json').then(res => res.json());
    const initial = Date.now();
    await page.goto(origin.href);
    await page.locator('.rebuild-start').waitFor();
    const pt = await page.locator('html').getAttribute('lang') === 'pt-BR';
    const success = pt
        ? '✓ Reprodutibilidade verificada. As compilações são idênticas.'
        : '✓ Reproducibility verified. The builds are identical.';
    const messages = pt
        ? ['Você acabou de reconstruir meu site dentro do meu site.', 'Cara, tá tudo bem com você?', 'Ok, hora de parar.']
        : ['You just rebuilt my website inside my website.', 'Dude, are you OK?', 'Ok, time to stop.'];
    const prompt = page.locator('#terminalInput');
    assert(await page.locator('#terminalHistory > .guest-startup:first-child').isVisible());
    assert.deepEqual(await page.evaluate(() => window.events), ['restore', 'ready', 'whoami', 'guitar']);
    assert.deepEqual(await page.locator('.terminal-command-text').allTextContents(), ['whoami', 'guitar']);
    assert(await page.locator('#whoamiOutput h1').isVisible());
    assert(await page.locator('#solo-title').isVisible());
    assert.equal(await page.locator('.guest-progress').count(), 0);
    assert.doesNotMatch(await page.locator('.guest-startup').innerText(), /NixOS (ready|pronto)| MB/);
    const assets = await manifest;
    const boot = page.locator('.guest-startup pre');
    assert.match(assets.bootLog, /systemd\[1\]: Hostname set to <ahimsa-website>/);
    assert((await boot.textContent()).includes(assets.bootLog));
    assert.match(await page.locator('.rebuild-start').innerText(), pt ? /ou clique aqui/ : /or click here/);
    const fetched = file => requests.includes(`/rebuild/${file.hash}.bin`);
    assert(fetched(assets.kernel) && fetched(assets.snapshot));
    assert(assets.chunks.slice(0, assets.prefetch).some(file => !fetched(file)));
    assert.equal(await page.locator('.build-panel').count(), 0);
    assert(await prompt.isEnabled());
    const startup = [assets.kernel, assets.snapshot, assets.index, ...assets.chunks]
        .filter(fetched).reduce((sum, file) => sum + file.bytes, 0);
    console.log('NixOS ready after', (Date.now() - initial) / 1000, 's,', startup, 'bytes');
    async function enter(line) {
        await prompt.fill(line);
        await prompt.press('Enter');
        await page.waitForFunction(() => !document.querySelector('#terminalInput').readOnly);
        return prompt.evaluate(input => input.form.previousElementSibling?.textContent);
    }
    assert.equal(await page.locator('#terminalForm .terminal-prompt').textContent(), 'brenoslivio@ahimsa-website:~$');
    assert.match(await enter('whoami'), /Breno Livio Silva de Almeida/);
    assert.equal(await page.locator('.terminal-output').count(), 2);
    assert.equal(await page.locator('h1').count(), 1);
    await enter('ls');
    assert.equal(await page.locator('.ls-output a').count(), 4);
    assert.match(await page.locator('.ls-output a[download]').getAttribute('href'), /cv\.pdf\?v=[a-f0-9]+$/);
    await enter('guitar');
    assert.equal(await page.locator('#solo video').count(), 1);
    await page.locator('#solo video').evaluate(video => video.pause());
    assert.match(await enter('funfact'), /2010/);
    const buildCommand = 'nix build .#website';
    assert.match(await page.locator('.guest-login').textContent(), /NixOS .*ahimsa-website/);
    assert.deepEqual(await page.locator('.rebuild-start strong').allTextContents(),
        [buildCommand, pt ? 'clique aqui' : 'click here']);
    const help = await enter('help');
    assert.match(help.split('\n')[1], /^\s*fastfetch\s/);
    assert(help.includes(buildCommand) && help.includes('top') && !help.includes('  rebuild '));
    const system = await enter('fastfetch');
    assert.match(system, /brenoslivio@ahimsa-website/);
    assert.match(system, /NixOS .*aarch64/);
    assert.match(system, /Kernel: Linux/);
    assert((await page.locator('.fetch-output pre').textContent()).trim());
    const joke = page.locator('.terminal-command + .terminal-message + .terminal-message:has(+ .fetch-output)');
    assert.match(await joke.textContent(), /WebAssembly/);
    assert.equal(await joke.evaluate(node => node.previousElementSibling.textContent),
        pt ? 'Você está num site, cara.' : 'Dude, you are on a website.');
    await enter('fastfetch');
    assert.equal(await joke.count(), 1);
    assert.equal(await page.locator('.terminal-command + .fetch-output').count(), 1);
    assert.deepEqual((await page.evaluate(() => window.events)).slice(4),
        ['whoami', 'ls', 'guitar', 'funfact', 'help', 'fastfetch', 'fastfetch']);
    await prompt.fill('fas');
    assert.equal(await page.locator('.terminal-suggestion').textContent(), 'tfetch');
    await prompt.press('ArrowRight');
    assert.equal(await prompt.inputValue(), 'fastfetch');
    await prompt.press('ArrowLeft');
    assert.equal(await page.locator('.terminal-cursor').textContent(), 'h');
    await prompt.press('Control+c');
    assert.equal(await prompt.inputValue(), '');
    await prompt.fill('cd w');
    await prompt.press('Tab');
    assert.equal(await prompt.inputValue(), 'cd works/');
    await prompt.press('Enter');
    assert.equal(await page.locator('#terminalForm .terminal-path').textContent(), '~/works');
    assert.equal(await enter('pwd'), '/home/brenoslivio/works');
    assert.match(await enter('ls'), /publications\.html/);
    await enter('cd ..');
    assert.equal(await enter('pwd'), '/home/brenoslivio');
    assert.equal(await enter('hostname'), 'ahimsa-website');
    assert.match(await enter('free -h'), /Mem:/);
    assert.match(await enter('cat flake.nix'), /nixosConfigurations.ahimsa-website/);
    assert.match(await enter('history'), /cd works\//);
    await enter('top');
    const monitor = page.locator('.system-monitor pre');
    await monitor.filter({ hasText: 'systemd' }).waitFor();
    const sample = await monitor.textContent();
    assert.match(sample, /%CPU/);
    await page.waitForFunction(first => document.querySelector('.system-monitor pre').textContent !== first, sample);
    await page.keyboard.press('m');
    assert.equal(await page.locator('.system-monitor [aria-pressed="true"]').innerText(), '[m] MEM');
    await page.keyboard.press('q');
    assert(await prompt.isVisible() && await monitor.count() === 0);
    const events = await page.evaluate(() => window.events);
    assert(events.filter(event => event === 'top').length >= 2);
    assert.match(await enter('fastfecth'), /"fastfetch"/);
    for (const line of ['ls -a', 'whoami; ls', 'ls | cat', 'neofetch', 'bio', 'links',
        'rebuild', 'nix build .#website --impure', 'fastfetch --version', '/bin/sh', 'cat /etc/passwd']) {
        assert.match(await enter(line), /not found|não encontrado|no such directory|diretório inexistente/);
    }
    assert.deepEqual(await page.evaluate(() => window.events), events);
    await enter('clear');
    assert.equal(await page.locator('#terminalHistory > *').count(), 1);
    assert.equal(requests.filter(p => p === '/rebuild/manifest.json').length, 1);
    let startedOnce = false;
    async function run(context, index) {
        const started = Date.now();
        const input = context.locator('#terminalInput');
        if (index === 1) {
            await context.locator('.rebuild-start').click();
        } else {
            await input.fill('nix b');
            await input.press('Tab');
            assert.equal(await input.inputValue(), buildCommand);
            await input.press('Enter');
        }
        assert(await input.isDisabled());
        assert(await input.isHidden());
        const status = context.locator('.build-panel .build-status');
        await status.filter({ hasText: /✓|failed|Falha/ })
            .waitFor({ timeout: 180000 });
        const text = await status.innerText();
        const log = await context.locator('.build-panel pre').innerText();
        console.log((Date.now() - started) / 1000, 's', text, log);
        assert.equal(await status.getByRole('status').innerText(), success);
        if (context === page && !startedOnce) {
            assert.deepEqual(await page.evaluate(() => window.events), [...events, 'build', 'verify']);
            startedOnce = true;
        }
        assert(log.includes(assets.bootLog));
        assert.match(log, /^ahimsa-website \| NixOS \S+ \| systemd \(PID 1\)$/m);
        assert.match(log, /^Linux .* aarch64$/m);
        assert.match(log, /^nix build \.#website$/m);
        assert.match(log, /^Nix NAR hash: sha256-[A-Za-z0-9+/]{43}=$/m);
        assert(await input.isEnabled());
        assert(await input.isVisible());
        for (const target of ['cv', 'cv-short', 'media-coverage', 'breno.science']) {
            assert(log.split('\n').some(line => line.includes('building ') && line.includes('-' + target + '.drv')));
        }
        assert.equal(await context.locator('.build-panel .terminal-message').innerText(), messages[index]);
        const frame = context.frameLocator('.build-panel .terminal-message + iframe');
        await frame.locator('#terminalInput').waitFor();
        if (index === 2) {
            await frame.locator('.rebuild-start').waitFor({ state: 'hidden' });
            assert(await frame.locator('.rebuild-start').isDisabled());
        } else {
            await frame.locator('.rebuild-start').waitFor();
        }
        return frame;
    }
    const child = await run(page, 0);
    if (process.env.RECURSIVE) {
        await child.locator('body').evaluate(() => location.reload());
        await page.waitForFunction(() => document.querySelector('.build-panel iframe')
            .contentWindow.performance.getEntriesByType('navigation')[0]?.type === 'reload');
        const grandchild = await run(child, 1);
        await run(grandchild, 2);
        for (const context of [grandchild, child]) {
            await context.locator('.build-status button').click();
            await context.locator('.build-panel').waitFor({ state: 'detached' });
            assert(await context.locator('.rebuild-start').isHidden());
        }
    }
    const toggle = child.locator('.nav-toggle');
    if (await toggle.isVisible()) await toggle.click();
    await child.locator('header a[href$="/works/"]').first().click();
    await child.locator('main').waitFor();
    await page.waitForFunction(() => new URL(document.querySelector('.build-panel iframe')
        .contentWindow.location.href).pathname.endsWith('/works/'));
    const path = await child.locator('body').evaluate(() => location.pathname);
    assert.match(path, /^\/js\/rebuilt\/[^/]+\/(pt-br\/)?works\/$/);
    assert.equal(page.url(), origin.href);
    await page.locator('.build-status button').click();
    await page.locator('.build-panel').waitFor({ state: 'detached' });
    if (process.env.RECURSIVE) {
        assert(await page.locator('.rebuild-start').isHidden());
        await prompt.fill(buildCommand);
        await prompt.press('Enter');
        assert.equal(await page.locator('.terminal-message').last().innerText(), messages[2]);
        assert(await prompt.isEnabled());
        await page.reload();
        await page.locator('.rebuild-start').waitFor();
        assert(await page.locator('.rebuild-start').isEnabled());
        await run(page, 0);
        await page.locator('.build-status button').click();
    } else {
        await page.locator('.rebuild-start').waitFor();
    }
    console.log('Navigation and cleanup passed.');
} finally {
    await browser.close();
}
