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
    for (const command of ['help', 'rebuild', 'nix build .#website']) {
        await prompt.fill(command);
        await prompt.press('Enter');
        const response = page.locator('.terminal-message').last();
        if (command === 'help') assert.doesNotMatch(await response.innerText(), /rebuild|nix build/);
        else assert.match(await response.innerText(), /not found|não encontrado/);
    }
    assert(!requests.some(p => p.includes('rebuild') || p.endsWith('.wasm')));
    async function run(context, index) {
        const started = Date.now();
        await context.locator('.rebuild-start').click();
        const input = context.locator('#terminalInput');
        assert(await input.isDisabled());
        assert(await input.isHidden());
        const status = context.locator('.build-status');
        await status.filter({ hasText: /✓|failed|Falha/ })
            .waitFor({ timeout: 180000 });
        const text = await status.innerText();
        const log = await context.locator('.build-panel pre').innerText();
        console.log((Date.now() - started) / 1000, 's', text, log);
        assert.equal(await status.getByRole('status').innerText(), success);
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
