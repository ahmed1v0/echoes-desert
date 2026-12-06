import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium, firefox } from 'playwright-core';
import { createServer, preview } from 'vite';
import mission from '../data/mission.json' with { type: 'json' };
import { raceGates } from '../src/race.js';
import { petraGateways } from '../src/petra-gateway.js';

const browserOptions = {
  args: process.env.ECHOES_HARDWARE === '1' ? ['--enable-gpu', '--use-gl=angle', '--use-angle=d3d11'] :
    ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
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

async function openSettings(page) {
  await page.locator('#settingsBtn').focus();
  await page.keyboard.press('Enter');
  await page.locator('#settings').waitFor();
  await page.waitForFunction(() => document.pointerLockElement === null);
}

async function assertPanelFits(page, selector) {
  const fits = await page.locator(selector).evaluate(panel => {
    const box = panel.getBoundingClientRect();
    return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight &&
      panel.scrollWidth <= panel.clientWidth + 1;
  });
  assert.ok(fits, `${selector} fits the viewport without horizontal clipping`);
}

async function verifySettingsPersistence(page, width) {
  await openSettings(page);
  await assertPanelFits(page, '#settings');
  assert.equal(await page.locator('#settings').evaluate(node => getComputedStyle(node).direction), 'rtl');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'mouseSensitivity');
  await page.keyboard.press('End');
  assert.equal(await page.locator('#mouseSensitivity').inputValue(), '200');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'sprintMode');
  await page.keyboard.press('End');
  assert.equal(await page.locator('#sprintMode').inputValue(), 'toggle');
  assert.equal(await page.locator('#sprintHint').textContent(), 'اضغط لتبديل الركض');
  await screenshot(page, `settings-${width}`);
  await page.keyboard.press('Escape');
  await page.locator('#settings').waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement.id), 'settingsBtn');
  assert.equal(await page.evaluate(() => document.pointerLockElement), null);
  assert.match(await page.locator('#progress').textContent(), /0/);

  await page.reload();
  await page.locator('#play').click();
  await page.locator('#game').waitFor();
  assert.equal(await page.locator('#progress').textContent(), '');
  await openSettings(page);
  assert.equal(await page.locator('#mouseSensitivity').inputValue(), '200');
  assert.equal(await page.locator('#sprintMode').inputValue(), 'toggle');
  await page.locator('#resetControls').click();
  assert.equal(await page.locator('#mouseSensitivity').inputValue(), '100');
  assert.equal(await page.locator('#sprintMode').inputValue(), 'hold');
  assert.equal(await page.locator('#sprintHint').textContent(), 'اضغط مطولًا للركض');
  if (width === 1366) {
    await page.evaluate(() => localStorage.setItem('echoes-desert.controls.v1',
      JSON.stringify({ mouseSensitivity: 999, sprintMode: 'invalid' })));
    await page.reload();
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    await openSettings(page);
    assert.equal(await page.locator('#mouseSensitivity').inputValue(), '100', 'invalid sensitivity falls back');
    assert.equal(await page.locator('#sprintMode').inputValue(), 'hold', 'invalid sprint mode falls back');
  }
}

async function verifyStorageFallback(browser, address) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = collectErrors(page);
  try {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Storage blocked', 'SecurityError'); }
      });
    });
    await page.goto(address);
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    await openSettings(page);
    assert.equal(await page.locator('#mouseSensitivity').inputValue(), '100');
    assert.equal(await page.locator('#sprintMode').inputValue(), 'hold');
    await page.keyboard.press('Home');
    assert.equal(await page.locator('#mouseSensitivity').inputValue(), '50');
    assert.match(await page.locator('#settingsStatus').textContent(), /هذه الجلسة فقط/);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function verifyEnglishSettings(browser, address) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  const errors = collectErrors(page);
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(address);
    await page.locator('#launchSettings').click();
    await page.locator('#language').selectOption('en');
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    assert.equal(await page.locator('#settingsTitle').textContent(), 'Settings');
    assert.equal(await page.locator('#settings').evaluate(panel => getComputedStyle(panel).animationName), 'none');
    await assertPanelFits(page, '#settings');
    await page.setViewportSize({ width: 850, height: 500 });
    const settingsActionsReachable = await page.locator('#settings').evaluate(panel => {
      const bounds = panel.getBoundingClientRect();
      const actions = panel.querySelector('.settings-actions').getBoundingClientRect();
      const fields = panel.querySelector('.settings-fields');
      return actions.bottom <= bounds.bottom && actions.top >= fields.getBoundingClientRect().bottom;
    });
    assert.ok(settingsActionsReachable, 'settings actions stay visible below the scrollable fields');
    await page.setViewportSize({ width: 1024, height: 640 });
    for (const [id, value] of [['master', '0'], ['music', '0'], ['effects', '100']]) {
      await page.locator(`#${id}`).press(value === '0' ? 'Home' : 'End');
      assert.equal(await page.locator(`#${id}`).inputValue(), value);
    }
    await page.locator('#muted').check();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'launchSettings');
    await page.reload();
    await page.getByRole('heading', { name: 'Echoes of the Desert' }).waitFor();
    await page.locator('#launchSettings').click();
    assert.equal(await page.locator('#master').inputValue(), '0');
    assert.equal(await page.locator('#music').inputValue(), '0');
    assert.equal(await page.locator('#effects').inputValue(), '100');
    assert.ok(await page.locator('#muted').isChecked());
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Creative' }).click();
    await page.getByText('Speak to the guide', { exact: true }).waitFor();
    await page.keyboard.press('KeyF');
    await page.getByText('Guide · to your right', { exact: true }).waitFor();
    await page.keyboard.press('KeyP');
    await page.getByRole('heading', { name: 'Pause' }).waitFor();
    await assertPanelFits(page, '#pause');
    assert.ok(await page.locator('#bearing').isHidden());
    await page.setViewportSize({ width: 1024, height: 576 });
    await page.waitForFunction(() => {
      const canvas = document.querySelector('canvas');
      return Math.abs(canvas.height / canvas.width - 576 / 1024) < .002;
    });
    await assertPanelFits(page, '#pause');
    await page.keyboard.press('Escape');
    await page.locator('#pause').waitFor({ state: 'hidden' });
    await page.keyboard.down('KeyD');
    await page.keyboard.down('KeyW');
    await page.getByText('Press E to speak to the guide').waitFor();
    await page.keyboard.up('KeyD');
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyE');
    await page.getByRole('heading', { name: 'The Road to the Lookout' }).waitFor();
    await assertPanelFits(page, '#dialog');
    assert.equal(await page.locator('#dialog .clue-content').evaluate(content => content.scrollTop), 0);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'clue-content');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'close');
    assert.equal(await page.locator('#routeProgress [data-step="next"]').count(), 1);
    assert.ok(await page.locator('#controls').isHidden());
    await screenshot(page, 'english-clues');
    await page.keyboard.press('KeyQ');
    await page.keyboard.press('KeyJ');
    await page.getByRole('heading', { name: 'Echoes journal' }).waitFor();
    await assertPanelFits(page, '#journal');
    assert.deepEqual(errors, []);
    console.log('English launch, settings, saved audio, goals and guide dialogue passed at 1024×640.');
  } finally {
    await page.close();
  }
}

async function verifyEchoAudio(browser, address) {
  const page = await browser.newPage({ viewport: { width: 850, height: 500 } });
  const errors = collectErrors(page);
  const requests = [];
  page.on('request', request => {
    if (/\/memory_[^/]+\.wav$/.test(request.url())) requests.push(request.url());
  });
  try {
    await page.addInitScript(() => {
      localStorage.setItem('echoes-desert.profile', JSON.stringify({
        version: 1, locale: 'en', echoes: ['camp-thread', 'arch-shadow', 'ridge-stones']
      }));
      window.echoVoices = [];
      const voices = new WeakMap();
      const { start, stop } = AudioBufferSourceNode.prototype;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const duration = this.buffer?.duration;
        if (duration >= 5 && duration < 7) {
          const voice = { duration, stopped: false };
          voices.set(this, voice);
          window.echoVoices.push(voice);
        }
        return start.apply(this, args);
      };
      AudioBufferSourceNode.prototype.stop = function (...args) {
        const voice = voices.get(this);
        if (voice) voice.stopped = true;
        return stop.apply(this, args);
      };
    });
    await page.route('**/memory_ridge_stones-*.wav', route =>
      route.fulfill({ contentType: 'audio/wav', body: 'Invalid audio for the first attempt.' }), { times: 1 });
    await page.goto(address);
    await page.getByRole('button', { name: 'Creative' }).click();
    await page.locator('#game').waitFor();
    await page.keyboard.press('KeyJ');
    await page.getByRole('heading', { name: 'Echoes journal' }).waitFor();
    assert.deepEqual(requests, [], 'Echo clips load only when played');
    await assertPanelFits(page, '#journal');
    const journal = await page.locator('#journalContent').evaluate(content => ({
      scrollable: content.scrollHeight > content.clientHeight,
      titleBottom: document.getElementById('journalTitle').getBoundingClientRect().bottom,
      listTop: content.getBoundingClientRect().top,
      listBottom: content.getBoundingClientRect().bottom,
      closeTop: document.getElementById('closeJournal').getBoundingClientRect().top
    }));
    assert.ok(journal.scrollable && journal.titleBottom < journal.listTop && journal.closeTop > journal.listBottom,
      'the compact journal scrolls between its visible title and close button');

    const camp = page.getByRole('button', { name: 'Listen to Echo A Thread by the Camp', exact: true });
    const arch = page.getByRole('button', { name: 'Listen to Echo The Arch’s Shadow', exact: true });
    const ridge = page.getByRole('button', { name: 'Listen to Echo Stones on the Ridge', exact: true });
    const expectVoice = (duration, count, stopped = false) => page.waitForFunction(({ duration, count, stopped }) => {
      const played = window.echoVoices.filter(voice => Math.abs(voice.duration - duration) < .004);
      return played.length >= count && (!stopped || played[count - 1].stopped);
    }, { duration, count, stopped });

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.ok(await camp.evaluate(button => button === document.activeElement));
    await page.keyboard.press('Enter');
    await expectVoice(5.2, 1);
    await page.getByRole('button', { name: 'Stop listening A Thread by the Camp' }).waitFor();
    await screenshot(page, 'echo-journal-en-compact');
    await camp.waitFor();

    await arch.click();
    await expectVoice(5.6, 1);
    await camp.click();
    await expectVoice(5.2, 2);
    await expectVoice(5.6, 1, true);
    assert.equal(requests.filter(request => request.includes('memory_camp_thread-')).length, 1);
    await page.getByRole('button', { name: 'Stop listening A Thread by the Camp' }).click();
    await expectVoice(5.2, 2, true);

    await ridge.click();
    await page.getByText('The Echo audio could not play. You can try again.').waitFor();
    await ridge.click();
    await expectVoice(6.2, 1);
    await page.keyboard.press('Escape');
    await page.locator('#journal').waitFor({ state: 'hidden' });
    await expectVoice(6.2, 1, true);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'journalBtn');

    await page.keyboard.press('KeyJ');
    await ridge.click();
    await expectVoice(6.2, 2);
    await page.evaluate(() => dispatchEvent(new Event('blur')));
    await expectVoice(6.2, 2, true);
    await ridge.waitFor();
    assert.deepEqual(errors, []);
    console.log('Echo audio loads on demand, plays and replays from the keyboard, handles a bad clip and stops on close or blur.');
  } finally {
    await page.close();
  }
}

async function verifyMiniGames(browser, address) {
  const page = await browser.newPage({ viewport: { width: 850, height: 500 } });
  const errors = collectErrors(page);
  const challengeRequests = [];
  page.on('request', request => {
    if (/\/challenge-panel-[^/]+\.js$/.test(request.url())) challengeRequests.push(request.url());
  });
  try {
    await page.addInitScript(() => {
      if (!localStorage.getItem('echoes-desert.profile')) {
        localStorage.setItem('echoes-desert.profile', JSON.stringify({
          version: 1, locale: 'en', echoes: ['camp-thread', 'ridge-stones']
        }));
      }
    });
    const openGameJournal = async () => {
      await page.getByRole('button', { name: 'Creative' }).click();
      await page.getByText('Speak to the guide', { exact: true }).waitFor();
      await page.keyboard.press('KeyJ');
      await page.locator('#journal').waitFor();
    };
    await page.goto(address);
    await openGameJournal();
    assert.deepEqual(challengeRequests, [], 'mini-game code loads when requested');
    await page.getByRole('button', { name: 'Play Camp Weave' }).press('Enter');
    await page.getByRole('heading', { name: 'Camp Weave', exact: true }).waitFor();
    assert.equal(challengeRequests.length, 1);
    await assertPanelFits(page, '#challenge');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'challengeTitle');
    await screenshot(page, 'mini-game-camp-weave');

    const chooseMark = mark => page.locator(`#challengeBoard button[data-mark="${mark}"]`).press('Enter');
    for (let round = 1; round <= 3; round++) {
      await page.getByText(`Row ${round} / 3`, { exact: true }).waitFor();
      const pattern = await page.locator('#weavePattern [data-mark]').evaluateAll(tiles => tiles.map(tile => tile.dataset.mark));
      assert.equal(pattern.length, round + 2);
      await page.getByRole('button', { name: 'Hide pattern' }).press('Enter');
      assert.equal(await page.locator('#weavePattern [data-mark]').count(), 0);
      if (round === 1) {
        await chooseMark(pattern[0] === 'sun' ? 'stone' : 'sun');
        await page.getByText('That mark does not match. Try the row from the start.').waitFor();
      }
      for (const mark of pattern) await chooseMark(mark);
    }
    await page.getByText('You wove all three rows.').waitFor();
    await page.keyboard.press('Escape');
    const weaveReplay = page.getByRole('button', { name: 'Replay Camp Weave' });
    assert.ok(await weaveReplay.evaluate(button => button === document.activeElement));

    await page.getByRole('button', { name: 'Play Ridge Cairn' }).click();
    await page.getByRole('heading', { name: 'Ridge Cairn', exact: true }).waitFor();
    await assertPanelFits(page, '#challenge');
    const choosePile = index => page.locator(`#challengeBoard [data-pile="${index}"]`).click();
    await choosePile(0);
    await choosePile(2);
    await choosePile(0);
    await choosePile(2);
    await page.getByText('That stone needs a wider base.').waitFor();
    await page.getByText('Moves 1', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Start over' }).click();
    await page.getByText('Moves 0', { exact: true }).waitFor();
    for (const [from, to] of [[0, 2], [0, 1], [2, 1], [0, 2], [1, 0], [1, 2], [0, 2]]) {
      await choosePile(from);
      await choosePile(to);
    }
    await page.getByText('Your cairn is standing on the ridge.').waitFor();
    await page.getByText('Moves 7', { exact: true }).waitFor();
    await screenshot(page, 'mini-game-ridge-cairn');
    await page.getByRole('button', { name: 'Back to journal' }).click();

    await page.reload();
    await openGameJournal();
    await weaveReplay.waitFor();
    await page.getByRole('button', { name: 'Replay Ridge Cairn' }).waitFor();
    await page.keyboard.press('KeyJ');
    await openSettings(page);
    page.once('dialog', dialog => dialog.accept());
    await Promise.all([page.waitForEvent('load'), page.locator('#resetProgress').click()]);
    await openGameJournal();
    assert.equal(await page.locator('#echoEntries [aria-controls="challenge"]').count(), 0);
    const completedChallenges = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('echoes-desert.profile')).completedChallenges);
    assert.deepEqual(completedChallenges, []);
    assert.deepEqual(errors, []);
    console.log('Camp Weave and Ridge Cairn can be solved, replayed, and reset without advancing the main route.');
  } finally {
    await page.close();
  }
}

async function verifyAssetRetry(browser, address) {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const failedResponse = Promise.withResolvers();
  let terrainRequests = 0;
  try {
    await page.route('**/terrain-*.glb', async route => {
      if (++terrainRequests === 1) {
        await failedResponse.promise;
        await route.fulfill({ status: 503 });
      } else {
        await route.continue();
      }
    });
    await page.goto(address);
    await page.locator('#play').click();
    assert.ok(await page.locator('#play').isDisabled());
    failedResponse.resolve();
    await page.waitForFunction(() => !document.querySelector('#play').disabled &&
      document.querySelector('#load').textContent.includes('للمحاولة مجددًا'));
    assert.ok(await page.locator('#launch').isVisible());
    assert.equal(await page.locator('canvas').count(), 0);
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    assert.equal(terrainRequests, 2, 'opening and play share the first load attempt');
    assert.equal(await page.locator('canvas').count(), 1);
    assert.deepEqual(errors, []);
    console.log('Production terrain failure left Play available and recovered on retry with one canvas.');
  } finally {
    failedResponse.resolve();
    await page.close();
  }
}

async function verifyCampLaunch(browser, address) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = collectErrors(page);
  try {
    await page.goto(address);
    assert.deepEqual(await page.locator('#launch [data-mode]').evaluateAll(buttons => buttons.map(button => button.dataset.mode)),
      ['survival', 'creative']);
    await startCreativeCamp(page, campModule => assert.ok(campModule.ok()));
    await page.getByText('تحدّث إلى راعي المخيّم', { exact: true }).waitFor();
    await page.keyboard.press('KeyQ');
    await page.getByRole('heading', { name: 'المخيّم · اليوم 1' }).waitFor();
    await assertPanelFits(page, '#camp');
    assert.deepEqual(errors, []);
    console.log('The production build offers two modes, and Creative opens Camp Life with its Arabic chores panel.');
  } finally {
    await page.close();
  }
}

async function startCreativeCamp(page, verifyModule) {
  await page.locator('#play').click();
  await page.locator('#game').waitFor();
  await page.keyboard.press('KeyP');
  if (verifyModule) {
    const [response] = await Promise.all([
      page.waitForResponse(response => /\/camp-world-[^/]+\.js$/.test(response.url())),
      page.locator('#pauseCampActivity').click()
    ]);
    verifyModule(response);
  } else await page.locator('#pauseCampActivity').click();
  await page.locator('#campBtn').waitFor();
}

async function verifyMobileControls(browser, address) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true
  });
  const errors = collectErrors(page);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const center = async (selector, id) => {
    const box = await page.locator(selector).boundingBox();
    return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2), id };
  };
  const sprint = page.locator('#touchSprint');
  try {
    await page.goto(new URL('?lang=en', address).href);
    const guide = page.getByRole('dialog', { name: 'Controls' });
    assert.ok(await guide.isHidden());
    await page.locator('#launchControls').tap();
    await guide.getByText(/Use the arrows to move and drag the scene/).waitFor();
    assert.ok(await guide.locator('.keyboard-help').isHidden());
    await guide.getByRole('button', { name: 'Close' }).tap();
    await guide.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Creative' }).tap();
    await page.locator('#touchControls').waitFor();
    assert.ok(await page.locator('#look').isHidden());
    await page.waitForFunction(() => document.querySelector('canvas').getBoundingClientRect().height === 844);
    await screenshot(page, 'mobile-portrait');

    await touch('touchStart', [await center('#touchSprint', 1)]);
    await page.waitForFunction(() => document.querySelector('#touchSprint').getAttribute('aria-pressed') === 'true');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.locator('#touchControls').waitFor();
    await page.waitForFunction(() => document.querySelector('#touchSprint').getAttribute('aria-pressed') === 'false');
    assert.equal(await sprint.getAttribute('aria-pressed'), 'false');
    await touch('touchCancel');

    await page.locator('#bearingBtn').tap();
    const initialBearing = await page.locator('#bearing').textContent();
    const swipe = async (from, to) => {
      await touch('touchStart', [{ x: from, y: 175, id: 1 }]);
      await touch('touchMove', [{ x: to, y: 175, id: 1 }]);
      await touch('touchEnd');
    };
    await swipe(400, 790);
    await page.waitForFunction(before => document.querySelector('#bearing').textContent !== before, initialBearing);
    await swipe(790, 400);
    await page.waitForFunction(before => document.querySelector('#bearing').textContent === before, initialBearing);

    await touch('touchStart', [await center('[data-key="KeyW"]', 2), await center('[data-key="KeyD"]', 3)]);
    await page.getByText('Tap Interact to speak to the guide', { exact: true }).waitFor();
    await touch('touchEnd');
    await page.getByRole('button', { name: 'Interact', exact: true }).tap();
    await page.getByRole('heading', { name: 'The Road to the Lookout' }).waitFor();
    assert.ok(await page.locator('#touchControls').isHidden());

    await page.locator('#close').tap();
    await page.setViewportSize({ width: 740, height: 270 });
    await page.locator('#routeProgress').waitFor();
    await page.locator('#prompt').waitFor();
    for (const direction of ['ltr', 'rtl']) {
      if (direction === 'rtl') {
        await page.locator('#pauseBtn').tap();
        await page.locator('#pauseSettings').tap();
        await page.locator('#language').selectOption('ar');
        await page.locator('#closeSettings').tap();
        await page.locator('#resume').tap();
        await page.locator('#prompt').waitFor();
      }
      assert.equal(await page.locator('html').getAttribute('dir'), direction);
      const summary = await page.locator('.objective-summary').boundingBox();
      const menu = await page.locator('#pauseBtn').boundingBox();
      const movement = await page.locator('.touch-pad').boundingBox();
      const actions = await page.locator('.touch-actions').boundingBox();
      const prompt = await page.locator('#prompt').boundingBox();
      assert.ok(summary.height < 75, 'the route overview stays compact in a short landscape viewport');
      assert.ok(Math.max(summary.y + summary.height, menu.y + menu.height) < movement.y);
      assert.ok(movement.x + movement.width < prompt.x);
      assert.ok(prompt.y + prompt.height < actions.y);
      await screenshot(page, `mobile-hud-${direction}`);
    }
    await page.setViewportSize({ width: 320, height: 640 });
    await page.locator('#prompt').waitFor();
    const portraitPrompt = await page.locator('#prompt').boundingBox();
    const portraitPad = await page.locator('.touch-pad').boundingBox();
    const portraitActions = await page.locator('.touch-actions').boundingBox();
    assert.ok(portraitPrompt.y + portraitPrompt.height < Math.min(portraitPad.y, portraitActions.y));
    assert.ok(portraitPad.x + portraitPad.width <= portraitActions.x);
    assert.ok(portraitActions.x + portraitActions.width <= 320);
    await screenshot(page, 'mobile-portrait-rtl');
    await page.locator('#pauseBtn').tap();
    await page.locator('#pauseJournal').tap();
    await page.locator('#journalTitle').waitFor();
    await page.setViewportSize({ width: 844, height: 390 });
    await assertPanelFits(page, '#journal');
    await page.locator('#closeJournal').tap();
    await page.locator('#pause').waitFor();
    await page.locator('#resume').tap();
    await page.locator('#touchControls').waitFor();
    assert.deepEqual(errors, []);
    console.log('Mobile portrait launch, rotation, held-input reset, touch controls, and bilingual HUD passed.');
  } finally {
    await page.close();
  }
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
      const guide = page.locator('#controls');
      assert.ok(await guide.isHidden());
      await page.locator('#launchControls').click();
      await guide.locator('kbd', { hasText: 'W A S D' }).waitFor();
      await page.keyboard.press('Escape');
      await guide.waitFor({ state: 'hidden' });
      assert.ok(await page.locator('#launchControls').evaluate(button => button === document.activeElement));
      await screenshot(page, `opening-${size.width}`);
      await page.locator('#play').click();
      await page.locator('#game').waitFor();
      assert.ok(await guide.isHidden());
      await page.keyboard.press('KeyP');
      await page.locator('#pauseControls').click();
      await guide.waitFor();
      await page.locator('#closeControls').click();
      await page.locator('#pause').waitFor();
      assert.ok(await page.locator('#pauseControls').evaluate(button => button === document.activeElement));
      await page.locator('#resume').click();
      await screenshot(page, `trailhead-${size.width}`);
      const compressed = await page.locator('canvas').evaluate(canvas =>
        Boolean(canvas.getContext('webgl2').getExtension('WEBGL_compressed_texture_s3tc')));
      const format = compressed ? '.dds' : '.png';
      assert.equal(textures.filter(texture => texture.endsWith(format)).length, 3);
      await page.keyboard.down('KeyD');
      await page.keyboard.down('KeyW');
      await page.waitForFunction(() => document.querySelector('#prompt').textContent.includes('E'));
      await page.keyboard.up('KeyD');
      await page.keyboard.up('KeyW');
      await screenshot(page, `guide-${size.width}`);
      await page.keyboard.press('KeyE');
      await page.getByRole('heading', { name: 'الطريق إلى المطل' }).waitFor();
      await assertPanelFits(page, '#dialog');
      assert.equal(await page.locator('#dialog').evaluate(node => getComputedStyle(node).direction), 'rtl');
      await page.keyboard.press('KeyQ');
      await page.locator('#dialog').waitFor({ state: 'hidden' });
      await page.keyboard.press('KeyQ');
      await page.locator('#dialog').waitFor();
      assert.equal(await page.locator('#clueBtn').getAttribute('aria-expanded'), 'true');
      await screenshot(page, `clues-${size.width}`);
      await page.keyboard.press('KeyQ');
      await verifySettingsPersistence(page, size.width);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(`Production WebGL and Arabic UI passed at ${size.width}×${size.height} with ${format} textures.`);
    }
    await verifyStorageFallback(browser, url(server.httpServer));
    console.log('Control preferences persist on reload, reset to defaults, and work for the session with storage blocked.');
    await verifyEnglishSettings(browser, url(server.httpServer));
    await verifyEchoAudio(browser, url(server.httpServer));
    await verifyMiniGames(browser, url(server.httpServer));
    await verifyCampLaunch(browser, url(server.httpServer));
    if (browser.browserType().name() === 'chromium') await verifyMobileControls(browser, url(server.httpServer));
    await verifyAssetRetry(browser, url(server.httpServer));
  } finally {
    await server.close();
  }
}

async function walk(page, x, z, finishOnEnding = false) {
  const stopPanel = finishOnEnding === true ? '#ending' : finishOnEnding;
  await page.evaluate(async ({ x, z, stopPanel }) => {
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
        if (stopPanel && !document.querySelector(stopPanel).hidden) break;
        if (Math.hypot(x - point[0], z - point[2]) < .58) break;
        if (performance.now() - start > 30000) throw new Error(`Unable to walk to ${x}, ${z}. At ${point}.`);
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
    } finally {
      clearInterval(timer);
      for (const key of keys) send('keyup', key);
    }
    await new Promise(resolve => setTimeout(resolve, 240));
  }, { x, z, stopPanel });
}

async function traverse(page, points) {
  for (const point of points) await walk(page, ...point);
}

async function verifyPetra(browser, address) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = collectErrors(page);
  try {
    await page.goto(`${address}?lang=en`);
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    await page.keyboard.press('KeyP');
    assert.equal(await page.locator('#pause').getByRole('button', { name: /map|Petra/i }).count(), 0);
    await page.keyboard.press('Escape');
    await traverse(page, [[0, 11], [-7.5, 5], [-8.2, -12], [-8.8, -31], [petraGateways.valley.position[0], -44.9]]);
    await page.locator('#prompt').filter({ hasText: 'Enter the hidden passage' }).waitFor();
    const before = await page.evaluate(() => window.readGameTestState().player);
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => document.querySelector('#nextLandmark').textContent === 'Petra');
    await walk(page, 1, 12);
    await page.keyboard.press('KeyE');
    await page.locator('#beginSurvey').click();
    await walk(page, -2.1, 4);
    await page.keyboard.press('KeyE');
    await walk(page, -2, -12);
    await page.keyboard.press('KeyE');
    await walk(page, .9, -14);
    await walk(page, 0, -24);
    await walk(page, 0, -30, '#expedition');
    assert.match(await page.locator('#expeditionTitle').textContent(), /Treasury/);
    await screenshot(page, 'petra-discovery');
    await page.locator('#closeExpedition').click();
    await walk(page, 7.8, -29);
    await page.keyboard.press('KeyE');
    assert.match(await page.locator('#progress').textContent(), /3 \/ 3/);
    await walk(page, 10, -30.4);
    await page.keyboard.press('KeyE');
    await page.locator('[data-dial="stone"]').click();
    assert.match(await page.locator('#expeditionStatus').textContent(), /Try the sequence/);
    for (const mark of ['water', 'stone', 'sun']) await page.locator(`[data-dial="${mark}"]`).click();
    await page.locator('#closeExpedition').click();
    await walk(page, 14.3, -34.8);
    await page.keyboard.press('KeyE');
    assert.equal(await page.locator('#objective').textContent(), 'Survey complete');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('echoes-desert.profile')).surveyComplete), true);
    const metrics = await page.evaluate(() => {
      const { calls, triangles } = window.readGameTestState();
      return { calls, triangles };
    });
    assert.ok(metrics.calls < 150 && metrics.triangles < 80000, JSON.stringify(metrics));
    console.log(`Petra survey completed in Edge. Survey court drew ${metrics.calls} calls and ${metrics.triangles} triangles.`);
    await traverse(page, [[8, -29], [0, -24], [0, -12], [0, 7], [0, 16.3]]);
    await page.locator('#prompt').filter({ hasText: 'back to Wadi Rum' }).waitFor();
    await page.keyboard.press('KeyE');
    const returned = await page.evaluate(() => window.readGameTestState().player);
    assert.ok(Math.hypot(...returned.map((value, index) => value - before[index])) < .15);
    await page.locator('#prompt').filter({ hasText: 'Enter the hidden passage' }).waitFor();
    await page.keyboard.press('KeyE');
    await walk(page, 1, 12);
    await page.keyboard.press('KeyE');
    assert.equal(await page.locator('#beginSurvey').textContent(), 'Survey again');
    await page.locator('#beginSurvey').click();
    assert.match(await page.locator('#progress').textContent(), /0 \/ 3/);
    await page.keyboard.press('KeyP');
    await page.locator('#pauseProfile').click();
    assert.match(await page.locator('#profileStats').textContent(), /115 XP · 40 coins/);
    assert.equal(await page.locator('#achievementList [data-earned="true"]').count(), 3);
    await page.locator('#outfitSelect').selectOption('survey');
    await page.reload();
    await page.locator('#launchProfile').click();
    assert.equal(await page.locator('#outfitSelect').inputValue(), 'survey');
    assert.deepEqual(errors, []);
    console.log('Creative entered and returned from Petra through the hidden passage, with the survey intact.');
  } finally {
    await page.close();
  }
}

async function verifyRace(browser, address) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = collectErrors(page);
  try {
    await page.goto(`${address}?lang=en`);
    await page.locator('#play').click();
    await page.keyboard.press('KeyP');
    await page.locator('#pauseRace').click();
    assert.match(await page.locator('#raceDescription').textContent(), /seven gates/);
    await page.locator('#raceAction').click();
    await page.waitForFunction(() => window.readGameTestState()?.mounted);
    await page.keyboard.press('KeyP');
    const before = await page.evaluate(() => window.readRaceClock());
    await page.waitForTimeout(450);
    assert.equal(await page.evaluate(() => window.readRaceClock()), before);
    await page.locator('#resume').click();
    await walk(page, ...raceGates[0]);
    assert.match(await page.locator('#progress').textContent(), /1 \/ 7/);
    await screenshot(page, 'wadi-rum-race');
    const metrics = await page.evaluate(() => {
      const { calls, triangles } = window.readGameTestState();
      return { calls, triangles };
    });
    await traverse(page, raceGates.slice(1, -1));
    await walk(page, ...raceGates.at(-1), '#racePanel');
    assert.equal(await page.locator('#raceTitle').textContent(), 'Course complete');
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem('echoes-desert.profile')).raceBestMs);
    assert.ok(best > 0 && best < 45000);
    await page.locator('#raceAction').click();
    await page.evaluate(() => window.expireTimedRide());
    await page.locator('#racePanel').waitFor();
    assert.equal(await page.locator('#raceTitle').textContent(), 'Time expired');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('echoes-desert.profile')).raceBestMs), best);
    await page.locator('#raceAction').click();
    await page.keyboard.press('KeyP');
    await page.locator('#pauseRace').click();
    assert.equal(await page.locator('#raceAction').textContent(), 'Abandon ride');
    await page.locator('#raceAction').click();
    await page.locator('#resume').click();
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => !window.readGameTestState()?.mounted);
    await page.keyboard.press('KeyP');
    await page.locator('#pauseProfile').click();
    assert.match(await page.locator('#profileStats').textContent(), /75 XP · 25 coins/);
    assert.match(await page.locator('#achievementList [data-earned="true"]').textContent(), /Desert Runner/);
    assert.deepEqual(errors, []);
    console.log(`Wadi Rum ride passed with a best of ${best} ms. The first gate view drew ${metrics.calls} calls and ${metrics.triangles} triangles.`);
  } finally {
    await page.close();
  }
}

async function mouseTurn(page, movementX) {
  const offset = await page.evaluate(() => {
    const { player, camera } = window.readGameTestState();
    return Math.atan2(camera[0] - player[0], camera[2] - player[2]);
  });
  await page.evaluate(dx => document.dispatchEvent(new MouseEvent('mousemove', { movementX: dx })), movementX);
  const result = await page.waitForFunction(before => {
    const { player, camera } = window.readGameTestState();
    const angle = Math.atan2(camera[0] - player[0], camera[2] - player[2]);
    return Math.abs(angle - before) > .01 ? [angle] : null;
  }, offset);
  const [angle] = await result.jsonValue();
  return Math.abs(angle - offset);
}

async function checkLandmarkOrbit(page, name, movementX) {
  await page.locator('#look').click();
  await page.waitForFunction(() => document.pointerLockElement === document.querySelector('canvas'));
  await mouseTurn(page, movementX);
  await page.waitForTimeout(240);
  await screenshot(page, name);
  await mouseTurn(page, -movementX);
  await page.evaluate(() => document.exitPointerLock());
  await page.locator('#look').waitFor();
}

async function sampleTravelSpeed(page, key) {
  await page.keyboard.down(key);
  try {
    return await page.evaluate(() => window.measureTravelSpeed());
  } finally {
    await page.keyboard.up(key);
    await page.waitForTimeout(220);
  }
}

async function verifyControlEffects(page) {
  await openSettings(page);
  await page.keyboard.press('Escape');
  await page.locator('#look').click();
  await page.waitForFunction(() => document.pointerLockElement === document.querySelector('canvas'));
  const normalTurn = await mouseTurn(page, 50);
  await mouseTurn(page, -50);
  await openSettings(page);
  await page.keyboard.press('End');
  await page.keyboard.press('Escape');
  await page.locator('#look').click();
  await page.waitForFunction(() => document.pointerLockElement === document.querySelector('canvas'));
  const fastTurn = await mouseTurn(page, 50);
  await mouseTurn(page, -50);
  assert.ok(Math.abs(fastTurn / normalTurn - 2) < .1, 'double sensitivity turns the camera twice as far');

  await page.keyboard.down('ShiftLeft');
  assert.ok(await sampleTravelSpeed(page, 'KeyW') > 5, 'holding Shift sprints');
  await page.keyboard.up('ShiftLeft');
  assert.ok(await sampleTravelSpeed(page, 'KeyS') < 4.8, 'releasing Shift returns to walking');

  await page.evaluate(() => {
    document.addEventListener('pointerlockchange', event => {
      event.stopImmediatePropagation();
      window.panelUnlockDeferred = true;
    }, { capture: true, once: true });
  });
  await openSettings(page);
  await page.waitForFunction(() => window.panelUnlockDeferred === true);
  await page.locator('#sprintMode').selectOption('toggle');
  await page.keyboard.press('Escape');
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('ShiftRight');
  await page.keyboard.up('ShiftRight');
  await page.keyboard.up('ShiftLeft');
  await page.evaluate(() => {
    document.addEventListener('keydown', function replayUnlock(event) {
      if (event.code !== 'KeyW') return;
      document.removeEventListener('keydown', replayUnlock);
      document.dispatchEvent(new Event('pointerlockchange'));
      delete window.panelUnlockDeferred;
    });
  });
  const toggledSpeed = await sampleTravelSpeed(page, 'KeyW');
  assert.ok(toggledSpeed > 5, `the delayed panel unlock preserves a fresh sprint (speed: ${toggledSpeed})`);
  await page.keyboard.press('ShiftRight');
  assert.ok(await sampleTravelSpeed(page, 'KeyS') < 4.8, 'a second fresh Shift press turns sprint off');

  await page.keyboard.press('ShiftLeft');
  await page.keyboard.down('KeyW');
  const beforePanel = await page.evaluate(() => window.readGameTestState().player);
  await page.waitForFunction(start => window.readGameTestState().player[2] < start[2] - .2, beforePanel);
  await openSettings(page);
  const paused = await page.evaluate(() => window.readGameTestState());
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(220);
  const afterPanel = await page.evaluate(() => window.readGameTestState());
  assert.deepEqual(afterPanel.player, paused.player, 'settings stop movement while a key is held');
  assert.deepEqual(afterPanel.camera, paused.camera, 'using slider arrows does not turn the camera');
  await page.keyboard.press('Escape');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(220);
  assert.deepEqual(await page.evaluate(() => window.readGameTestState().player), paused.player);
  await page.keyboard.up('KeyW');
  assert.ok(await sampleTravelSpeed(page, 'KeyW') < 4.8, 'opening settings clears the active sprint');
  await page.keyboard.press('ShiftLeft');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.ok(await sampleTravelSpeed(page, 'KeyS') < 4.8, 'focus loss clears the active sprint');

  await openSettings(page);
  await page.locator('#resetControls').click();
  await page.keyboard.press('Escape');
  console.log('Mouse sensitivity changes camera rotation. Both sprint modes and their reset conditions work.');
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

async function verifyLifecycle(browser, address) {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  const finishTerrain = Promise.withResolvers();
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      window.testRenderers = [];
      window.trackTestRenderer = renderer => {
        const calls = { starts: 0, stops: 0, disposals: 0 };
        window.testRenderers.push(calls);
        const { setAnimationLoop, dispose } = renderer;
        renderer.setAnimationLoop = loop => {
          if (loop) calls.starts++;
          else calls.stops++;
          setAnimationLoop.call(renderer, loop);
        };
        renderer.dispose = () => {
          calls.disposals++;
          dispose.call(renderer);
        };
      };
    });
    const errors = collectErrors(page);
    const renderers = () => page.evaluate(() => window.testRenderers);
    await page.goto(address);
    await page.locator('canvas').waitFor();
    await page.evaluate(() => window.failStartRender());
    await page.locator('#play').click();
    await page.waitForFunction(() => !document.querySelector('#play').disabled &&
      document.querySelector('#load').textContent.includes('للمحاولة مجددًا'));
    assert.ok(await page.locator('#launch').isVisible());
    assert.ok(await page.locator('#game').isHidden());
    assert.equal(await page.locator('canvas').count(), 0);
    assert.deepEqual(await renderers(), [{ starts: 0, stops: 1, disposals: 1 }]);
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    const reduced = await page.evaluate(() => window.readGameTestState());
    await page.waitForTimeout(220);
    const afterReduced = await page.evaluate(() => window.readGameTestState());
    assert.equal(afterReduced.greetingTime, 0);
    assert.equal(afterReduced.flagRevision, reduced.flagRevision, 'reduced motion leaves the flags still');
    await page.evaluate(() => {
      dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
      dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    assert.equal(await page.locator('canvas').count(), 1);
    assert.deepEqual((await renderers()).at(-1), { starts: 1, stops: 0, disposals: 0 });
    await page.evaluate(() => {
      dispatchEvent(new PageTransitionEvent('pagehide'));
      dispatchEvent(new PageTransitionEvent('pagehide'));
    });
    assert.equal(await page.locator('canvas').count(), 0);
    assert.deepEqual(await renderers(), [
      { starts: 0, stops: 1, disposals: 1 },
      { starts: 1, stops: 1, disposals: 1 }
    ]);

    await page.route('**/terrain.glb', async route => {
      await finishTerrain.promise;
      await route.continue();
    });
    await Promise.all([page.waitForRequest('**/terrain.glb'), page.reload()]);
    await page.locator('#play').click();
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide')));
    finishTerrain.resolve();
    await page.waitForFunction(() => window.testRenderers[0]?.disposals === 1);
    assert.equal(await page.locator('canvas').count(), 0);
    assert.ok(await page.locator('#game').isHidden());
    assert.deepEqual(await renderers(), [{ starts: 0, stops: 1, disposals: 1 }]);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /Test gameplay render failure/);
    console.log('Render failure recovered, cache restore kept one loop, and departure released active or pending renderers once.');
  } finally {
    finishTerrain.resolve();
    await page.close();
  }
}

async function verifyCampDay(browser, address) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  const errors = collectErrors(page);
  try {
    await page.goto(new URL('?lang=en', address).href);
    await startCreativeCamp(page);
    await page.getByText('Speak to the campkeeper', { exact: true }).waitFor();
    await walk(page, 2.2, 20.5);
    await page.keyboard.press('KeyE');
    await page.getByRole('heading', { name: 'Camp · Day 1' }).waitFor();
    await assertPanelFits(page, '#camp');
    await screenshot(page, 'camp-life-chores');
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyF');
    await page.locator('#bearing').filter({ hasText: 'Provisions chest ·' }).waitFor();

    await walk(page, -4.4, 15.9);
    await page.getByText('Press E to take the waterskin').waitFor();
    await page.keyboard.press('KeyE');
    await page.getByText('Supplies 1 / 2').waitFor();
    await walk(page, 7.3, 24.5);
    await page.getByText('Press E to take the provisions chest').waitFor();
    await page.keyboard.press('KeyE');
    await page.getByText('Supplies 2 / 2').waitFor();

    await walk(page, 4.0, 12.4);
    await page.getByText('Press E to call the goat').waitFor();
    await screenshot(page, 'camp-life-goat');
    await page.keyboard.press('KeyE');
    await page.getByText('Walk with the goat to camp').waitFor();
    await walk(page, 5.5, 14.6);
    await page.waitForFunction(() => window.readCampGoat()[2] >= 14);
    await walk(page, 6.1, 17.6);
    await page.waitForFunction(() => window.readCampGoat()[2] >= 16.9);
    await walk(page, 6.1, 19.4);
    await page.getByText('The goat reached its trough').waitFor();
    await page.getByText('Press E to feed the goat').waitFor();
    await page.keyboard.press('KeyE');
    await page.getByText('Bring the supplies to the campkeeper', { exact: true }).waitFor();
    await walk(page, 3, 19.8);
    await page.keyboard.press('KeyE');
    await page.getByText('The supplies are back and the goat has been fed. Your morning chores are done.').waitFor();
    assert.equal(await page.locator('#campChecklist [class="done"]').count(), 3);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('echoes-desert.profile')));
    assert.equal(saved.campMornings, 1);
    assert.equal(saved.complete, false);

    await page.getByRole('button', { name: 'Start next morning' }).click();
    await page.getByText('Camp · Day 2', { exact: true }).waitFor();
    await page.getByText('Supplies 0 / 2').waitFor();
    await page.keyboard.press('KeyP');
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Return to title' }).click()]);
    await startCreativeCamp(page);
    await page.getByText('Camp · Day 2', { exact: true }).waitFor();
    await page.keyboard.press('KeyP');
    await page.getByRole('button', { name: 'Leave Camp Life' }).click();
    await page.getByText('Speak to the guide', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log('Camp Life passed a full morning: both supply finds, the goat walk, feeding, delivery and a saved next day.');
  } finally {
    await page.close();
  }
}

async function verifyHorseRide(browser, address) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  const errors = collectErrors(page);
  const readState = () => page.evaluate(() => window.readGameTestState());
  const nearHorse = async () => {
    await walk(page, 5.2, 23.3);
    await page.getByText('Press E to mount the horse', { exact: true }).waitFor();
  };
  try {
    await page.goto(new URL('?lang=en', address).href);
    await page.getByRole('button', { name: 'Creative', exact: true }).click();
    await page.getByText('Speak to the guide', { exact: true }).waitFor();
    await nearHorse();
    await page.keyboard.press('KeyE');
    await page.locator('#dismount').waitFor();
    const seated = await readState();
    assert.ok(seated.mounted);
    assert.ok(seated.player[1] > seated.horse[1] + .45, 'rider sits above the horse’s ground position');
    await screenshot(page, 'horse-mounted');

    await page.keyboard.down('KeyS');
    const ridingSpeed = await page.evaluate(() => window.measureTravelSpeed());
    assert.ok(ridingSpeed > 6.3, `riding speed ${ridingSpeed} exceeds running speed on foot`);
    const riding = await readState();
    assert.ok(riding.horse[2] > seated.horse[2] + 2, 'the horse travels across the valley');
    assert.equal(riding.player[0], riding.horse[0]);
    assert.equal(riding.player[2], riding.horse[2]);
    await page.keyboard.press('KeyP');
    await page.locator('#pause').waitFor();
    const paused = await readState();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.deepEqual((await readState()).horse, paused.horse, 'pause holds the horse still');
    await page.keyboard.up('KeyS');
    await page.keyboard.press('Escape');
    await page.locator('#dismount').waitFor();

    await page.keyboard.press('KeyE');
    await page.locator('#dismount').waitFor({ state: 'hidden' });
    const dismounted = await readState();
    assert.equal(dismounted.mounted, false);
    assert.ok(dismounted.grounded, 'a dismounted rider stands on the ground');
    assert.ok(Math.hypot(dismounted.player[0] - dismounted.horse[0], dismounted.player[2] - dismounted.horse[2]) > .7);
    await page.getByText('Press E to mount the horse', { exact: true }).waitFor();
    await page.keyboard.press('KeyE');
    await page.locator('#dismount').waitFor();
    assert.deepEqual((await readState()).horse, paused.horse, 'the parked horse can be mounted again');
    await page.keyboard.press('KeyE');
    await page.locator('#dismount').waitFor({ state: 'hidden' });
    await walk(page, 3, 20.7);
    await page.keyboard.press('KeyE');
    await page.locator('#dialog').waitFor();
    assert.deepEqual((await readState()).horse, paused.horse, 'the horse stays put when the player walks away');

    await page.reload();
    await startCreativeCamp(page);
    await page.getByText('Speak to the campkeeper', { exact: true }).waitFor();
    await nearHorse();
    await page.keyboard.press('KeyE');
    await page.locator('#dismount').waitFor();
    assert.ok((await readState()).mounted, 'Camp Life also allows riding');
    assert.deepEqual(errors, []);
    console.log('Horse riding passed in Creative and the Camp Life activity, including speed, pause, dismount, and remount.');
  } finally {
    await page.close();
  }
}

async function liveMission(browser, suite) {
  const server = await createServer({
    logLevel: 'silent',
    cacheDir: `node_modules/.vite-echoes-${browser.browserType().name()}-${process.env.ECHOES_BROWSER ? 'external' : 'default'}`,
    server: { ...serverOptions, hmr: false },
    plugins: [{
      name: 'observe-browser-test-state',
      enforce: 'pre',
      transform(source, id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/main.js')) return;
        return source.replace('renderer = new THREE.WebGLRenderer({ antialias: true });',
          '$&\n    window.trackTestRenderer?.(renderer);') + `
          import { canStand as testCanStand } from './world.js';
          window.failStartRender = () => {
            engine.renderer.render = () => { throw new Error('Test gameplay render failure'); };
          };
          window.sampleWorldBounds = () => {
            const player = new THREE.Group();
            const controller = createController(new THREE.PerspectiveCamera(), {
              player, animations: engine.animations,
              canStand: (x, z) => testCanStand(x, z, []), groundHeight, cameraMeshes: []
            }, controlDefaults);
            const [left, right, back, front] = world.bounds;
            const midX = (left + right) / 2;
            const midZ = (back + front) / 2;
            return [
              [left + 1.5, midZ, 'KeyA', left, 'x', 1],
              [right - 1.5, midZ, 'KeyD', right, 'x', -1],
              [midX, back + 1.5, 'KeyW', back, 'z', 1],
              [midX, front - 1.5, 'KeyS', front, 'z', -1]
            ].map(([x, z, key, edge, axis, inward]) => {
              controller.stop();
              player.position.set(x, groundHeight(x, z), z);
              controller.setKey(key, true);
              for (let tick = 0; tick < 15; tick++) controller.step(.05);
              return {
                margin: (player.position[axis] - edge) * inward,
                grounded: player.position.y === groundHeight(player.position.x, player.position.z)
              };
            });
          };
          window.readGameTestState = () => engine && ({
            player: engine.player.position.toArray(),
            camera: engine.camera.position.toArray(),
            facing: engine.player.rotation.y,
            viewYaw: engine.controller.viewYaw(),
            horse: horse?.root.position.toArray(),
            mounted: engine.controller.isMounted(),
            grounded: engine.player.position.y === groundHeight(engine.player.position.x, engine.player.position.z),
            guideTime: engine.guide.time,
            greetingTime: engine.guideGreeting.time,
            armLift: engine.guide.getRoot().getObjectByName('arm_L').quaternion.x,
            flagRevision: engine.scene.getObjectByName('Echo flags').instanceMatrix.version,
            calls: engine.renderer.info.render.calls,
            triangles: engine.renderer.info.render.triangles
          });
          window.readCampGoat = () => campWorld?.goatPosition.toArray();
          window.readRaceClock = () => race?.elapsedMs;
          window.expireTimedRide = () => { race.elapsedMs = raceLimitMs - 20; };
          window.setWorldTestTime = (seconds) => { engine.worldTime = seconds; };
          window.readWorldTestNight = () => engine.sky.night.value;
          window.measureTravelSpeed = () => new Promise((resolve, reject) => {
            const { controller } = engine;
            const step = controller.step;
            let elapsed = 0;
            const timeout = setTimeout(() => {
              controller.step = step;
              reject(new Error('The controller did not advance for the speed sample.'));
            }, 8000);
            controller.step = dt => {
              const speed = step(dt);
              elapsed += dt;
              if (elapsed >= .6) {
                clearTimeout(timeout);
                controller.step = step;
                resolve(speed);
              }
              return speed;
            };
          });
          window.sampleCameraRecovery = () => {
            const camera = new THREE.PerspectiveCamera();
            const player = new THREE.Group();
            const focus = new THREE.Vector3(0, 1.42, 0);
            const obstacle = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 1), new THREE.MeshBasicMaterial());
            const controller = createController(camera, {
              player, animations: [new THREE.AnimationClip('Idle', 1, [])],
              cameraMeshes: [obstacle]
            }, controlDefaults);
            const measure = (x, z, dt) => {
              obstacle.position.set(x, 1.42, z);
              obstacle.updateMatrixWorld(true);
              controller.positionCamera(dt);
              return camera.position.distanceTo(focus);
            };
            const blocked = measure(0, 2.4, .016);
            const briefGap = measure(5, 2.4, .065);
            measure(0, 2.4, .016);
            const reopenedGap = measure(5, 2.4, .085);
            const recovering = measure(5, 2.4, .07);
            const recovered = measure(5, 2.4, 2);
            const retracted = measure(0, 1.55, .016);
            obstacle.geometry.dispose();
            obstacle.material.dispose();
            return { blocked, briefGap, reopenedGap, recovering, recovered, retracted };
          };
          window.sampleStaticCameraClearance = () => {
            const camera = new THREE.PerspectiveCamera();
            const player = new THREE.Group();
            const focus = new THREE.Vector3(0, 1.42, 0);
            const obstacle = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 1), new THREE.MeshBasicMaterial());
            obstacle.position.set(0, 1.42, 2.4);
            obstacle.updateMatrixWorld(true);
            let queries = 0;
            obstacle.raycast = (...args) => {
              queries++;
              THREE.Mesh.prototype.raycast.call(obstacle, ...args);
            };
            const controller = createController(camera, {
              player, animations: [new THREE.AnimationClip('Idle', 1, [])],
              cameraMeshes: [obstacle], staticCameraMeshes: true
            }, controlDefaults);
            controller.positionCamera(.016);
            const blocked = camera.position.distanceTo(focus);
            controller.positionCamera(.016);
            const idleQueries = queries;
            controller.look(700, 0);
            controller.positionCamera(.18);
            const recovering = camera.position.distanceTo(focus);
            controller.positionCamera(2);
            const recovered = camera.position.distanceTo(focus);
            const turnedQueries = queries;
            player.position.x = 1;
            controller.positionCamera(.016);
            const movedQueries = queries;
            controller.look(0, 25);
            controller.positionCamera(.016);
            const pitchedQueries = queries;
            obstacle.geometry.dispose();
            obstacle.material.dispose();
            return { blocked, recovering, recovered, idleQueries, turnedQueries, movedQueries, pitchedQueries };
          };
        `;
      }
    }]
  });
  try {
    await server.listen();
    if (suite === 'all' || suite === 'petra') await verifyPetra(browser, url(server.httpServer));
    if (suite === 'petra') return;
    if (suite === 'all' || suite === 'race') await verifyRace(browser, url(server.httpServer));
    if (suite === 'race') return;
    if (suite === 'all' || suite === 'camp') await verifyCampDay(browser, url(server.httpServer));
    if (suite === 'all' || suite === 'horse') await verifyHorseRide(browser, url(server.httpServer));
    if (suite === 'camp' || suite === 'horse') return;
    await verifyLifecycle(browser, url(server.httpServer));
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      window.cueDurations = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer) window.cueDurations.push(this.buffer.duration);
        return start.apply(this, args);
      };
    });
    const expectCue = seconds => page.waitForFunction(duration =>
      window.cueDurations.some(played => Math.abs(played - duration) < .004), seconds);
    await page.goto(url(server.httpServer));
    await page.locator('canvas').waitFor();
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    await page.waitForFunction(() => {
      const { greetingTime, flagRevision, armLift } = window.readGameTestState();
      return greetingTime > .12 && flagRevision > 2 && armLift < -.07;
    });

    const bounds = await page.evaluate(() => window.sampleWorldBounds());
    for (const { margin, grounded } of bounds) {
      assert.ok(margin > 0 && margin < .6, `controller stops near the world edge (margin=${margin})`);
      assert.ok(grounded, 'player remains on terrain at the world edge');
    }
    console.log('The controller remained on terrain and stopped at all four world edges.');

    const cameraRecovery = await page.evaluate(() => window.sampleCameraRecovery());
    assert.ok(cameraRecovery.blocked < 3, 'the camera moves in as soon as the obstacle blocks it');
    assert.equal(cameraRecovery.briefGap, cameraRecovery.blocked, 'a brief gap does not start recovery');
    assert.equal(cameraRecovery.reopenedGap, cameraRecovery.blocked, 'contact restarts the short recovery pause');
    assert.ok(cameraRecovery.recovering > cameraRecovery.blocked && cameraRecovery.recovering < 4,
      'after the pause, the camera starts moving out smoothly');
    assert.ok(Math.abs(cameraRecovery.recovered - 4.8) < .001, 'the camera returns to its usual distance');
    assert.ok(cameraRecovery.retracted < cameraRecovery.blocked - .5, 'a closer obstacle retracts the camera immediately');
    console.log('Camera recovery ignores brief gaps, eases back, and retracts immediately for a closer obstacle.');
    const staticClearance = await page.evaluate(() => window.sampleStaticCameraClearance());
    assert.equal(staticClearance.idleQueries, 1);
    assert.equal(staticClearance.turnedQueries, 2);
    assert.equal(staticClearance.movedQueries, 3);
    assert.equal(staticClearance.pitchedQueries, 4);
    assert.ok(staticClearance.blocked < 3 && staticClearance.recovering > staticClearance.blocked);
    assert.ok(Math.abs(staticClearance.recovered - 4.8) < .001);
    console.log('Stationary camera rays are reused, and movement, yaw and pitch refresh clearance.');
    const originalYaw = await page.evaluate(() => window.readGameTestState().viewYaw);
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(yaw => window.readGameTestState().viewYaw - yaw > .15, originalYaw);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.press('KeyC');
    await page.waitForFunction(() => {
      const { viewYaw, facing } = window.readGameTestState();
      return Math.abs(viewYaw - facing + Math.PI) < .001;
    });
    await page.evaluate(() => window.setWorldTestTime(240));
    await page.waitForFunction(() => window.readWorldTestNight() === 1);
    await page.evaluate(() => window.setWorldTestTime(0));
    await page.waitForFunction(() => window.readWorldTestNight() === 0);
    assert.deepEqual(errors, []);
    console.log('The active world switched between daylight and night and rendered both without shader errors.');

    const progressIs = async count => {
      const progress = (await page.locator('#progress').textContent()).replace(/[\u2066\u2069]/g, '');
      assert.equal(progress, count === null ? '' : `المعالم: ${count} / 3`);
    };

    await verifyControlEffects(page);
    if (suite === 'foundation') return;
    await page.keyboard.press('KeyP');
    await page.locator('#pause').waitFor();
    await expectCue(.13);
    const paused = await page.evaluate(() => window.readGameTestState());
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(220);
    assert.deepEqual(await page.evaluate(() => window.readGameTestState()), paused);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ArrowLeft');
    await page.locator('#pauseSettings').click();
    await page.locator('#settings').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#pause').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#pause').waitFor({ state: 'hidden' });
    await walk(page, 2, 27.4);
    await page.getByText('اضغط E لاكتشاف صدى').waitFor();
    await page.keyboard.press('KeyE');
    await page.locator('#journal').waitFor();
    await page.getByRole('heading', { name: 'خيط عند المخيّم' }).waitFor();
    await expectCue(1.07);
    assert.equal(await page.locator('#echoEntries article').count(), 1);
    await page.getByRole('button', { name: 'ابدأ نسيج المخيّم' }).waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'echo-audio-camp-thread');
    await page.keyboard.press('Enter');
    await expectCue(5.2);
    await page.keyboard.press('KeyJ');
    await page.locator('#journal').waitFor({ state: 'hidden' });
    await page.getByText('اضغط E لإعادة قراءة الصدى', { exact: true }).waitFor({ timeout: 3000 });
    await page.keyboard.press('KeyE');
    await page.getByRole('heading', { name: 'خيط عند المخيّم' }).waitFor();
    assert.equal(await page.locator('#echoEntries article').count(), 1);
    await page.keyboard.press('KeyJ');
    await page.locator('#journal').waitFor({ state: 'hidden' });
    await progressIs(null);
    await walk(page, 0, 2);
    await progressIs(null);
    await walk(page, 1.6, 20);
    await page.keyboard.press('KeyE');
    await page.locator('#dialog').waitFor();
    assert.equal(await page.locator('#clues li').count(), 3);
    await page.keyboard.press('KeyQ');
    await progressIs(0);
    await page.keyboard.press('KeyF');
    assert.match(await page.locator('#bearing').textContent(), /الصخرتان المتجاورتان/);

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
    await checkLandmarkOrbit(page, 'pillar-orbit', 315);
    console.log('The pillar blocked movement and the camera pulled in.');
    await walk(page, -2.2, -7);
    await traverse(page, [[8, -10], [19, -23]]);
    await progressIs(2);
    assert.equal(await page.locator('#message').textContent(), mission.clues[1].success);
    const discovery = await page.locator('#message').boundingBox();
    const actions = await page.locator('.hud-tools').boundingBox();
    const objective = await page.locator('.objective-card').boundingBox();
    assert.ok(discovery && actions && objective && discovery.y >= actions.y + actions.height &&
      discovery.x >= objective.x && discovery.x + discovery.width <= objective.x + objective.width,
      'the discovery notice fits below the HUD actions within the objective column');
    await screenshot(page, 'arch');
    await checkLandmarkOrbit(page, 'arch-orbit', 880);
    await traverse(page, [[20.5, -29.7], [23, -32.4]]);
    await page.keyboard.press('KeyE');
    await page.getByRole('heading', { name: 'ظلّ القوس' }).waitFor();
    await page.keyboard.press('KeyJ');
    await page.locator('#journal').waitFor({ state: 'hidden' });
    await progressIs(2);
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
    await walk(page, -5.5, -82.5, true);
    await page.locator('#ending').waitFor();
    await expectCue(2.38);
    await assertPanelFits(page, '#ending');
    assert.equal(await page.locator('#routeProgress [data-step="done"]').count(), 4);
    assert.equal(await page.locator('#message').textContent(), 'أحسنت! لقد وجدت الطريق إلى المطل.');
    await progressIs(3);
    await screenshot(page, 'chapter-ending');
    await page.locator('#continueExploring').click();
    await page.keyboard.press('KeyF');
    assert.ok(await page.locator('#bearing').isHidden());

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

    await traverse(page, [[-9.1, -80], [-12.3, -78.5]]);
    await page.keyboard.press('KeyE');
    const ridgeEcho = page.getByRole('heading', { name: 'حجارة على الحافّة' });
    await ridgeEcho.waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'echo-audio-ridge-stones');
    const ridgeVisible = await ridgeEcho.evaluate(heading => {
      const entry = heading.closest('article').getBoundingClientRect();
      const list = document.getElementById('journalContent').getBoundingClientRect();
      return entry.top >= list.top - 1 && entry.bottom <= list.bottom + 1;
    });
    assert.ok(ridgeVisible, 'interacting with the ridge Echo reveals the whole entry');
    await screenshot(page, 'echo-journal-ar-ridge');
    await page.getByRole('button', { name: 'ابدأ رصّ حجارة الحافّة' }).click();
    await page.getByRole('heading', { name: 'رصّ حجارة الحافّة', exact: true }).waitFor();
    await assertPanelFits(page, '#challenge');
    await screenshot(page, 'mini-game-ridge-cairn-ar');
    await page.keyboard.press('Escape');
    await page.locator('#journal').waitFor();

    await page.reload();
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    await progressIs(3);
    assert.equal(await page.locator('#objective').textContent(), 'اكتملت المهمة — استكشف الوادي');
    await page.keyboard.press('KeyJ');
    await page.locator('#journal').waitFor();
    await page.getByRole('heading', { name: 'خيط عند المخيّم' }).waitFor();
    assert.equal(await page.locator('#echoEntries article').count(), 3, 'all three optional memories persist');
    await page.keyboard.press('KeyJ');
    await openSettings(page);
    page.once('dialog', dialog => dialog.accept());
    await Promise.all([page.waitForEvent('load'), page.locator('#resetProgress').click()]);
    await page.locator('#play').click();
    await page.locator('#game').waitFor();
    await progressIs(null);
    await page.keyboard.press('KeyJ');
    await page.locator('#journal').waitFor();
    assert.equal(await page.locator('#echoEntries article').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Live keyboard traverse passed optional Echoes, pause, ordered landmarks, collision, lookout, free exploration, saved progress and restart.');
  } finally {
    await server.close();
  }
}

const suite = process.argv[2] ?? 'all';
assert.ok(['all', 'production', 'route', 'camp', 'horse', 'foundation', 'petra', 'race'].includes(suite),
  'Choose all, production, route, camp, horse, foundation, petra, or race');
const browser = process.env.ECHOES_BROWSER_ENGINE === 'firefox'
  ? await firefox.launch({ firefoxUserPrefs: { 'webgl.force-enabled': true } })
  : await chromium.launch(browserOptions);
try {
  console.log(`Testing ${browser.browserType().name()} ${browser.version()}.`);
  if (suite === 'all' || suite === 'production') await productionSmoke(browser);
  if (suite !== 'production') await liveMission(browser, suite);
} finally {
  await browser.close();
}
