import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const target = process.argv[2];
if (!target) throw new Error('Provide an assembled demo directory or an HTTPS demo URL.');
const remote = target.startsWith('https://');
const directory = remote ? null : resolve(target);
const server = remote ? null : await preview({
  configFile: false, root: dirname(directory), build: { outDir: basename(directory) },
  preview: { host: '127.0.0.1', port: 0 }, logLevel: 'silent'
});
const root = new URL(remote ? target : `http://127.0.0.1:${server.httpServer.address().port}/`);
const screenshots = process.env.ECHOES_SCREENSHOTS;
let browser;
try {
  browser = await chromium.launch({ channel: 'msedge',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) failures.push(response.url()); });
  const load = await page.goto(root.href);
  assert.equal(load.status(), 200);
  await page.getByRole('heading', { name: 'أصداء الصحراء', exact: true }).waitFor();
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  const versionResponse = await page.request.get(new URL('version.json', root).href);
  const { version, commit } = await versionResponse.json();
  assert.match(commit, /^[0-9a-f]{40}$/);
  await page.getByText(`v${version}`, { exact: true }).waitFor();
  await page.waitForFunction(() => {
    const trailer = document.querySelector('video');
    return trailer.readyState >= 1 && trailer.duration >= 30 && trailer.duration <= 45;
  });
  assert.equal(await page.locator('video track').count(), 2);
  const trailer = await page.request.get(new URL('media/chapter-one.webm', root).href,
    { headers: { Range: 'bytes=0-511' } });
  assert.ok(trailer.ok());
  assert.match(trailer.headers()['content-type'], /video\/webm|application\/octet-stream/);
  for (const language of ['ar', 'en']) {
    const captions = await page.request.get(new URL(`media/chapter-one.${language}.vtt`, root).href);
    assert.match(await captions.text(), /^WEBVTT/);
  }
  for (const name of ['arch.jpg', 'ridge.jpg', 'valley.jpg']) {
    assert.ok((await page.request.get(new URL(`media/${name}`, root).href)).ok());
  }
  if (screenshots) {
    await mkdir(screenshots, { recursive: true });
    await page.screenshot({ path: join(screenshots, 'landing-ar.png'), fullPage: true });
  }
  await page.getByRole('button', { name: 'English' }).click();
  assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
  await page.getByRole('heading', { name: 'Echoes of the Desert', exact: true }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (screenshots) await page.screenshot({ path: join(screenshots, 'landing-en-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1366, height: 768 });
  const [terrain] = await Promise.all([
    page.waitForResponse(response => /\/terrain-[^/]+\.glb$/.test(response.url())),
    page.getByRole('link', { name: 'Play now', exact: true }).first().click()
  ]);
  assert.ok(terrain.ok());
  assert.match(terrain.headers()['content-type'], /model\/gltf-binary|application\/octet-stream|binary\/octet-stream/);
  await page.locator('#play').waitFor();
  assert.deepEqual(await page.locator('#launch [data-mode]').evaluateAll(buttons => buttons.map(button => button.dataset.mode)),
    ['survival', 'creative']);
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.equal(new URL(page.url()).pathname, new URL('play/', root).pathname);
  await page.locator('#play').click();
  await page.getByText('Speak to the guide', { exact: true }).waitFor();
  await page.keyboard.down('KeyD');
  await page.keyboard.down('KeyW');
  await page.getByText('Press E to speak to the guide').waitFor();
  await page.keyboard.up('KeyD');
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyE');
  await page.getByRole('heading', { name: 'The Road to the Lookout' }).waitFor();
  await page.reload();
  await page.getByRole('button', { name: 'Creative' }).waitFor();
  const notices = await page.request.get(new URL('play/THIRD_PARTY_NOTICES.txt', root).href);
  assert.match(await notices.text(), /MIT License/);
  assert.deepEqual(failures, []);

  const unsupported = await browser.newPage();
  await unsupported.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args);
    };
  });
  await unsupported.goto(new URL('play/?lang=en', root).href);
  await unsupported.waitForFunction(() => document.querySelector('#load')?.textContent.includes('WebGL 2'));
  console.log(JSON.stringify({ version, commit, https: remote, htmlCache: load.headers()['cache-control'],
    modelCache: terrain.headers()['cache-control'], mediaStatus: trailer.status() }));
  console.log('Landing, trailer, captions, direct game URL, resize, reload, guide and WebGL fallback passed.');
} finally {
  await browser?.close();
  await server?.close();
}
