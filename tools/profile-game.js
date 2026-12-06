import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { cpus, release, totalmem } from 'node:os';
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';

const mode = process.env.ECHOES_GPU_MODE === 'low' ? 'low' : 'high';
const retentionMinutes = Number(process.env.ECHOES_PROFILE_MINUTES ?? 0);
const width = mode === 'low' ? 1366 : 1920;
const viewport = { width, height: mode === 'low' ? 768 : 1080 };
const output = resolve('.asset-tools', `game-profile-${mode}`);
await mkdir(output, { recursive: true });
await build({
  logLevel: 'warn',
  build: { outDir: join(output, 'dist'), emptyOutDir: true },
  plugins: [{
    name: 'game-profile-probes',
    transform(source, id) {
      const path = id.replaceAll('\\', '/');
      if (path.endsWith('/src/controller.js')) {
        const query = 'ray.intersectObjects(cameraMeshes, false, hits);';
        assert.ok(source.includes(query), 'Camera ray query missing from the profiling build');
        return source.replace(query, `
          const sample = window.cameraQuerySample;
          if (sample) {
            const start = performance.now();
            ${query}
            sample.elapsed += performance.now() - start;
            sample.count++;
          } else {
            ${query}
          }
        `);
      }
      if (!path.endsWith('/src/main.js')) return;
      return source + `
        window.setProfilePose = ([x, z, yaw]) => {
          const { player, controller, camera } = engine;
          const current = Math.atan2(camera.position.x - player.position.x, camera.position.z - player.position.z);
          controller.stop();
          player.position.set(x, groundHeight(x, z), z);
          player.rotation.y = yaw + Math.PI;
          controller.look((current - yaw) / .0022, 0);
          controller.positionCamera(2);
        };
        window.readProfileMetrics = () => {
          const { renderer } = engine;
          const gl = renderer.getContext();
          const extension = gl.getExtension('WEBGL_debug_renderer_info');
          return {
            adapter: gl.getParameter(extension?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
            width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
            calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
            geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
            heapBytes: performance.memory?.usedJSHeapSize
          };
        };
      `;
    }
  }]
});

const server = await preview({
  logLevel: 'silent', build: { outDir: join(output, 'dist') }, preview: { host: '127.0.0.1', port: 0 }
});
let browser;
try {
  browser = await chromium.launch({
    channel: 'msedge',
    args: ['--enable-gpu', '--use-gl=angle', '--use-angle=d3d11',
      mode === 'low' ? '--force_low_power_gpu' : '--force_high_performance_gpu']
  });
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const address = `http://127.0.0.1:${server.httpServer.address().port}/`;
  const start = performance.now();
  await page.goto(address);
  await page.locator('canvas').waitFor();
  const firstRenderMs = Math.round(performance.now() - start);
  await page.locator('#play').click();
  await page.locator('#game').waitFor();
  console.log(JSON.stringify({ browser: browser.version(), cpu: cpus()[0]?.model, os: release(),
    ramGiB: (totalmem() / 1024 ** 3).toFixed(1), viewport, firstRenderMs,
    firstPlayableMs: Math.round(performance.now() - start) }));

  const scenes = [
    ['Pillars', [1, 8, .08]], ['Split rock', [-3.8, -45, .48]], ['Lookout', [-5.5, -82.5, 1.79]]
  ];
  for (const [name, pose] of scenes) {
    await page.evaluate(pose => window.setProfilePose(pose), pose);
    await page.waitForTimeout(2800);
    const sampling = page.evaluate(async () => {
      const intervals = [];
      const first = await new Promise(resolve => requestAnimationFrame(resolve));
      let previous = first;
      while (previous - first < 5500) {
        const next = await new Promise(resolve => requestAnimationFrame(resolve));
        intervals.push(next - previous);
        previous = next;
      }
      return intervals;
    });
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1500);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(750);
    await page.keyboard.up('ArrowLeft');
    const frames = await sampling;
    const elapsed = frames.reduce((sum, time) => sum + time, 0);
    const ordered = frames.toSorted((a, b) => a - b);
    const slowFrames = ordered.slice(-Math.max(1, Math.ceil(ordered.length * .01)));
    console.log(JSON.stringify({ name, ...await page.evaluate(() => window.readProfileMetrics()),
      averageFps: +(frames.length * 1000 / elapsed).toFixed(1),
      lowestOnePercentFps: +(slowFrames.length * 1000 / slowFrames.reduce((sum, time) => sum + time, 0)).toFixed(1),
      longestFrameMs: ordered.at(-1) }));
  }

  const idleQuery = await page.evaluate(async pose => {
    window.setProfilePose(pose);
    const sample = { count: 0, elapsed: 0 };
    const first = await new Promise(resolve => requestAnimationFrame(resolve));
    window.cameraQuerySample = sample;
    let frames = 0;
    let current = first;
    while (current - first < 1500) {
      current = await new Promise(resolve => requestAnimationFrame(resolve));
      frames++;
    }
    delete window.cameraQuerySample;
    return { frames, queries: sample.count, queryMs: +sample.elapsed.toFixed(2) };
  }, scenes.at(-1)[1]);
  console.log(JSON.stringify({ name: 'Idle lookout camera', ...idleQuery }));

  if (retentionMinutes > 0) {
    const cdp = await page.context().newCDPSession(page);
    const sample = async minute => {
      await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize } = await cdp.send('Runtime.getHeapUsage');
      return { minute, usedSize, ...await page.evaluate(() => window.readProfileMetrics()) };
    };
    console.log(JSON.stringify(await sample(0)));
    for (let minute = 1; minute <= retentionMinutes; minute++) {
      await page.waitForTimeout(60000);
      console.log(JSON.stringify(await sample(minute)));
    }
    await page.reload();
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    await page.waitForTimeout(1200);
    console.log(JSON.stringify(await sample('after reload')));
    assert.equal(await page.locator('canvas').count(), 1);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
