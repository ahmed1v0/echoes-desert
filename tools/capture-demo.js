import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';

const output = resolve(process.argv[2] ?? 'site/media');
const captureBuild = resolve('.asset-tools/capture-build');
const size = { width: 1280, height: 720 };
await mkdir(output, { recursive: true });
await build({
  logLevel: 'warn',
  build: { outDir: captureBuild, emptyOutDir: true },
  plugins: [{
    name: 'compose-gameplay-shots',
    transform(source, id) {
      if (!id.replaceAll('\\', '/').endsWith('/src/main.js')) return;
      return source + `
        window.composeGameplayShot = ([x, z, yaw]) => {
          const { player, controller, camera } = engine;
          const current = Math.atan2(camera.position.x - player.position.x, camera.position.z - player.position.z);
          controller.stop();
          player.position.set(x, groundHeight(x, z), z);
          player.rotation.y = yaw + Math.PI;
          controller.look((current - yaw) / .0022, 0);
          controller.positionCamera(2);
        };
      `;
    }
  }]
});
const server = await preview({
  logLevel: 'silent', build: { outDir: captureBuild }, preview: { host: '127.0.0.1', port: 0 }
});
let browser;

function timestamp(ms) {
  return new Date(Math.max(0, Math.round(ms))).toISOString().slice(11, 23);
}

try {
  browser = await chromium.launch({ channel: 'msedge',
    args: ['--enable-gpu', '--use-gl=angle', '--use-angle=d3d11', '--force_high_performance_gpu'] });
  const page = await browser.newPage({ viewport: size });
  const address = `http://127.0.0.1:${server.httpServer.address().port}/`;
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const play = async () => {
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
  };
  const pose = async value => {
    await page.evaluate(value => window.composeGameplayShot(value), value);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const pressFor = async (key, ms) => {
    await page.keyboard.down(key);
    try { await page.waitForTimeout(ms); }
    finally { await page.keyboard.up(key); }
  };
  await page.goto(address);
  await play();
  const stills = [
    ['valley', [-5.5, -82.5, 1.79]], ['arch', [12, -17, -.69]], ['ridge', [-3.8, -45, .48]]
  ];
  for (const [name, value] of stills) {
    await pose(value);
    await page.screenshot({ path: join(output, `${name}.jpg`), type: 'jpeg', quality: 90,
      style: '#game { visibility: hidden; }' });
  }

  await page.reload();
  await page.locator('canvas').waitFor();
  const track = [];
  await page.screencast.start({ path: join(output, 'chapter-one.webm'), size });
  const firstFrame = performance.now();
  const caption = (ar, en) => track.push({ ar, en, start: performance.now() - firstFrame });
  try {
    caption('أصداء الصحراء · الفصل الأول', 'Echoes of the Desert · Chapter One');
    await page.waitForTimeout(2700);
    await play();
    await pose([1.3, 21, 0]);
    await page.getByText('اضغط E للتحدّث إلى الدليل').waitFor({ timeout: 5000 });
    await page.keyboard.press('KeyE');
    await page.locator('#dialog').waitFor();
    caption('اتبع وصف الدليل في الوادي', 'Follow the guide’s clues into the valley');
    await page.waitForTimeout(4050);
    await page.keyboard.press('KeyQ');
    await pose([.3, 4.5, .08]);
    caption('الصخرتان المتجاورتان', 'The twin pillars');
    await pressFor('KeyW', 1250);
    await pressFor('ArrowLeft', 580);
    await page.waitForTimeout(2750);
    await pose([18, -24, -.68]);
    caption('القوس الحجري', 'The sandstone arch');
    await pressFor('KeyW', 950);
    await pressFor('ArrowRight', 520);
    await page.waitForTimeout(3150);
    await pose([24, -33.1, .12]);
    await page.keyboard.press('KeyE');
    await page.locator('#journal').waitFor();
    caption('ذكريات قصيرة في سجلّ الأصداء', 'Find short memories for the Echoes journal');
    await page.waitForTimeout(4600);
    await page.keyboard.press('KeyJ');
    await pose([-6.4, -47.2, .18]);
    caption('من الصخرة المشقوقة يبدأ الصعود', 'The trail climbs beyond the split rock');
    await pressFor('KeyW', 1050);
    await pose([1.7, -72.3, .30]);
    await pressFor('KeyW', 1600);
    await page.waitForTimeout(1800);
    await pose([2.2, -83.4, 1.74]);
    caption('تأمّل الوادي عند المطلّ', 'See the valley from the lookout');
    await pressFor('KeyW', 2300);
    await page.locator('#ending').waitFor();
    await page.waitForTimeout(4200);
  } finally {
    await page.screencast.stop();
  }
  const end = performance.now() - firstFrame;
  for (const language of ['ar', 'en']) {
    const cues = track.map((cue, index) => `${timestamp(cue.start)} --> ${timestamp(track[index + 1]?.start ?? end)}\n${cue[language]}`);
    await writeFile(join(output, `chapter-one.${language}.vtt`), `WEBVTT\n\n${cues.join('\n\n')}\n`);
  }
  assert.deepEqual(errors, []);
  console.log(`Captured three gameplay stills and a ${(end / 1000).toFixed(1)}s trailer with Arabic and English captions.`);
} finally {
  await browser?.close();
  await server.close();
}
