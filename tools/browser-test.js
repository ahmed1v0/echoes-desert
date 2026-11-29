import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer, preview } from 'vite';
import mission from '../data/mission.json' with { type: 'json' };

const browserOptions = {
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  ...(process.env.ECHOES_BROWSER
    ? { executablePath: process.env.ECHOES_BROWSER }
    : { channel: 'msedge' })
};
const screenshotDirectory = process.env.ECHOES_SCREENSHOTS;
const serverOptions = { host: '127.0.0.1', port: 0 };
const desktopSizes = [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }];

function url(server) {
  return `http://127.0.0.1:${server.address().port}/`;
}

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

async function screenshot(page, name) {
  if (screenshotDirectory) {
    await page.screenshot({ path: join(screenshotDirectory, `${name}.png`), animations: 'disabled' });
  }
}

async function captureDesktopViews(page, name) {
  if (!screenshotDirectory) return;
  const initialSize = page.viewportSize();
  for (const size of desktopSizes) {
    await page.setViewportSize(size);
    await screenshot(page, `${name}-${size.width}`);
  }
  await page.setViewportSize(initialSize);
}

async function productionSmoke(browser) {
  const server = await preview({ preview: serverOptions, logLevel: 'silent' });
  try {
    for (const size of desktopSizes) {
      const page = await browser.newPage({ viewport: size });
      const errors = collectErrors(page);
      const textures = [];
      page.on('response', response => {
        if (/\.(dds|png)$/.test(response.url())) textures.push(response.url());
      });
      if (size.width === 1920) {
        await page.addInitScript(() => {
          const { getExtension } = WebGL2RenderingContext.prototype;
          WebGL2RenderingContext.prototype.getExtension = function (name) {
            return name.endsWith('WEBGL_compressed_texture_s3tc') ? null : getExtension.call(this, name);
          };
        });
      }
      await page.goto(url(server.httpServer));
      await page.locator('#viewport canvas').waitFor();
      assert.equal(await page.getByRole('button').count(), 1, 'single launch button');
      await screenshot(page, `opening-${size.width}`);
      await page.locator('#play').click();
      await page.locator('#game').waitFor();
      const compressed = await page.locator('canvas').evaluate(canvas =>
        Boolean(canvas.getContext('webgl2').getExtension('WEBGL_compressed_texture_s3tc')));
      const format = compressed ? '.dds' : '.png';
      assert.equal(textures.filter(texture => texture.endsWith(format)).length, 3);
      await page.keyboard.down('KeyD');
      await page.keyboard.down('KeyW');
      await page.waitForFunction(() => document.querySelector('#prompt').textContent.includes('E'));
      await page.keyboard.up('KeyD');
      await page.keyboard.up('KeyW');
      await page.keyboard.press('KeyE');
      await page.getByRole('heading', { name: 'الطريق إلى المطل' }).waitFor();
      assert.equal(await page.locator('#dialog').evaluate(node => getComputedStyle(node).direction), 'rtl');
      await page.keyboard.press('KeyQ');
      await page.locator('#dialog').waitFor({ state: 'hidden' });
      await page.keyboard.press('KeyQ');
      await page.locator('#dialog').waitFor();
      assert.equal(await page.locator('#clueBtn').getAttribute('aria-expanded'), 'true');
      await screenshot(page, `clues-${size.width}`);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(`Production WebGL and Arabic UI passed at ${size.width}×${size.height} with ${format} textures.`);
    }
  } finally {
    await server.close();
  }
}

async function walk(page, x, z) {
  await page.evaluate(async ({ x, z }) => {
    const keys = new Set();
    const send = (type, code) => document.dispatchEvent(new KeyboardEvent(type, { code }));
    const start = performance.now();
    const timer = setInterval(() => {
      const { player: point, camera } = window.readGameTestState();
      const dx = x - point[0];
      const dz = z - point[2];
      const yaw = Math.atan2(camera[0] - point[0], camera[2] - point[2]);
      const sideways = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const forward = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
      const next = new Set(['ShiftLeft']);
      if (Math.abs(sideways) > .25 && Math.abs(sideways) > Math.abs(forward) * .42) {
        next.add(sideways > 0 ? 'KeyD' : 'KeyA');
      }
      if (Math.abs(forward) > .25 && Math.abs(forward) > Math.abs(sideways) * .42) {
        next.add(forward > 0 ? 'KeyW' : 'KeyS');
      }
      for (const code of keys) {
        if (next.has(code)) continue;
        keys.delete(code);
        send('keyup', code);
      }
      for (const code of next) {
        if (keys.has(code)) continue;
        keys.add(code);
        send('keydown', code);
      }
    }, 32);
    try {
      while (true) {
        const point = window.readGameTestState().player;
        if (Math.hypot(x - point[0], z - point[2]) < .58) break;
        if (performance.now() - start > 30000) throw new Error(`Unable to walk to ${x}, ${z}. At ${point}.`);
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
    } finally {
      clearInterval(timer);
      for (const key of keys) send('keyup', key);
    }
    await new Promise(resolve => setTimeout(resolve, 240));
  }, { x, z });
}

async function traverse(page, points) {
  for (const point of points) await walk(page, ...point);
}

async function verifyCluePause(page) {
  await page.locator('#look').click();
  await page.waitForFunction(() => document.pointerLockElement === document.querySelector('canvas'));
  const approach = await page.evaluate(() => window.readGameTestState().player);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(start => window.readGameTestState().player[2] < start[2] - .25, approach);
  await page.keyboard.press('KeyQ');
  await page.locator('#dialog').waitFor();
  await page.waitForFunction(() => document.pointerLockElement === null);
  const stopped = await page.evaluate(() => window.readGameTestState());
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(240);
  const paused = await page.evaluate(() => window.readGameTestState());
  assert.deepEqual(paused.player, stopped.player, 'clues stop a held move and sprint');
  assert.deepEqual(paused.camera, stopped.camera, 'clues stop keyboard look');

  await page.keyboard.press('Escape');
  await page.locator('#dialog').waitFor({ state: 'hidden' });
  await page.locator('#look').waitFor();
  assert.equal(await page.evaluate(() => document.pointerLockElement), null);
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(240);
  assert.deepEqual(await page.evaluate(() => window.readGameTestState().player), stopped.player,
    'a key held across closing cannot restart movement');
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(start => window.readGameTestState().player[2] < start[2] - .25, stopped.player);
  await page.keyboard.up('KeyW');
  await page.locator('#look').click();
  await page.waitForFunction(() => document.pointerLockElement === document.querySelector('canvas'));
  await page.evaluate(() => document.exitPointerLock());
  await page.locator('#look').waitFor();
  console.log('Clues paused held input and camera movement. Keyboard movement and click-to-resume mouse look recovered.');
}

async function liveMission(browser) {
  const server = await createServer({
    logLevel: 'silent',
    cacheDir: 'node_modules/.vite-echoes-browser-test',
    server: { ...serverOptions, hmr: false },
    plugins: [{
      name: 'observe-browser-test-state',
      enforce: 'pre',
      transform(source, id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/main.js')) return;
        return source + `
          window.readGameTestState = () => engine && ({
            player: engine.player.position.toArray(),
            camera: engine.camera.position.toArray(),
            calls: engine.renderer.info.render.calls,
            triangles: engine.renderer.info.render.triangles
          });
        `;
      }
    }]
  });
  try {
    await server.listen();
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    const errors = collectErrors(page);
    await page.goto(url(server.httpServer));
    await page.locator('canvas').waitFor();
    await page.locator('#play').click();
    await page.locator('#game').waitFor();

    const progressIs = async count => {
      const progress = (await page.locator('#progress').textContent()).replace(/[\u2066\u2069]/g, '');
      assert.equal(progress, count === null ? '' : `المعالم: ${count} / 3`);
    };

    await walk(page, 0, 2);
    await progressIs(null);
    await walk(page, 1.6, 20);
    await page.keyboard.press('KeyE');
    await page.locator('#dialog').waitFor();
    assert.equal(await page.locator('#clues li').count(), 3);
    await page.keyboard.press('KeyQ');
    await progressIs(0);

    await walk(page, 0, 6.3);
    await verifyCluePause(page);
    await progressIs(0);

    // Pass to the east of the pillars and enter the arch and lookout zones early.
    await traverse(page, [[6.3, 11], [6.7, 5], [8, 2], [8, -15], [20, -23]]);
    await progressIs(0);
    assert.match(await page.locator('#message').textContent(), /لم يحن/);
    await traverse(page, [[16, -44], [6, -58], [5, -78], [2, -82], [-5.5, -82.5]]);
    await progressIs(0);
    assert.match(await page.locator('#message').textContent(), /لم يحن/);
    console.log('Early visits to the arch and lookout left progress unchanged.');

    await traverse(page, [[3, -81], [5, -51], [3, -15], [0, -7]]);
    await progressIs(1);
    assert.equal(await page.locator('#message').textContent(), mission.clues[0].success);
    await screenshot(page, 'pillars');
    await walk(page, -2.2, -6.7);
    await page.keyboard.down('KeyS');
    await page.waitForFunction(() => window.readGameTestState().player[2] > -5.8);
    await page.waitForTimeout(500);
    await page.keyboard.up('KeyS');
    const wall = await page.evaluate(() => window.readGameTestState());
    assert.ok(wall.player[2] < -4.8, 'player stays outside the pillar');
    assert.ok(Math.hypot(wall.camera[0] - wall.player[0], wall.camera[2] - wall.player[2]) < 4,
      'camera retracts when a pillar blocks the sight line');
    console.log('The pillar blocked movement and the camera pulled in.');
    await walk(page, -2.2, -7);
    await traverse(page, [[8, -10], [19, -23]]);
    await progressIs(2);
    assert.equal(await page.locator('#message').textContent(), mission.clues[1].success);
    await screenshot(page, 'arch');
    await traverse(page, [[17, -43], [7, -44], [-5, -48]]);
    await progressIs(3);
    assert.equal(await page.locator('#message').textContent(), mission.clues[2].success);
    assert.equal(await page.locator('#objective').textContent(), 'اصعد إلى المطلّ');
    await page.keyboard.press('KeyQ');
    await page.locator('#dialog').waitFor();
    assert.equal(await page.locator('#clues .done').count(), 3);
    await page.keyboard.press('KeyQ');
    await page.locator('#dialog').waitFor({ state: 'hidden' });
    await screenshot(page, 'split');
    await traverse(page, [[-1, -48], [-1, -58], [5, -72], [5, -79], [3, -82.5]]);
    await captureDesktopViews(page, 'lookout-bend');
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => {
      const { player, camera } = window.readGameTestState();
      const yaw = Math.atan2(camera[0] - player[0], camera[2] - player[2]);
      return yaw > 1.65 && yaw < 2.1;
    });
    await page.keyboard.up('ArrowLeft');
    await walk(page, -5.5, -82.5);
    assert.equal(await page.locator('#message').textContent(), 'أحسنت! لقد وجدت الطريق إلى المطل.');
    await progressIs(3);

    const before = await page.evaluate(() => window.readGameTestState());
    assert.ok(before.player[1] > 9, 'player is on the upper terrain');
    assert.ok(before.camera[1] > before.player[1], 'camera stays above the lookout surface');
    assert.ok(before.camera[0] - before.player[0] > 3, 'normal camera looks across the valley from the crest');
    await captureDesktopViews(page, 'lookout');
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(({ player, camera }) => {
      const current = window.readGameTestState().camera;
      return (current[0] - player[0]) * (camera[0] - player[0]) +
        (current[2] - player[2]) * (camera[2] - player[2]) < -14;
    }, before);
    await page.keyboard.up('ArrowLeft');
    const after = await page.evaluate(() => window.readGameTestState());
    assert.notDeepEqual(after.camera, before.camera);
    await page.keyboard.down('KeyW');
    await page.waitForFunction(point => {
      const current = window.readGameTestState().player;
      return Math.hypot(current[0] - point[0], current[2] - point[2]) > 1.2;
    }, after.player);
    const stopped = await page.evaluate(() => {
      window.dispatchEvent(new Event('blur'));
      return window.readGameTestState().player;
    });
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(220);
    await page.keyboard.up('KeyW');
    assert.deepEqual(await page.evaluate(() => window.readGameTestState().player), stopped);
    console.log(`Lookout scene recorded ${after.calls} draw calls and ${after.triangles} triangles.`);

    await page.reload();
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    await progressIs(null);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Live keyboard traverse passed guide gate, early visits, all landmarks, rock and camera collision, lookout, focus loss, free exploration, and reload.');
  } finally {
    await server.close();
  }
}

const browser = await chromium.launch(browserOptions);
try {
  await productionSmoke(browser);
  await liveMission(browser);
} finally {
  await browser.close();
}
