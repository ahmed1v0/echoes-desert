import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { newSurvival } from '../src/survival.js';
import { newBirds } from '../src/survival-hunt.js';
import { makeAnimal } from '../src/survival-camp.js';
import { newWildlife } from '../src/survival-expedition.js';
import { survivalBackupKey, survivalKey } from '../src/survival-save.js';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const screenshots = process.env.ECHOES_SURVIVAL_SCREENSHOTS;
let browser;

function errorsFrom(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

async function walkUntil(page, keys, prompt) {
  for (const key of keys) await page.keyboard.down(key);
  try {
    await page.locator('#prompt').filter({ hasText: prompt }).waitFor();
  } finally {
    for (const key of keys) await page.keyboard.up(key);
  }
}

async function seedRun(page, state, x, z, birds = newBirds()) {
  const save = { version: 1, state, pose: { x, z, yaw: 0, facing: Math.PI }, birds, wildlife: newWildlife() };
  await page.addInitScript(({ key, save }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
  }, { key: survivalKey, save });
}

async function openSurvival(page, address, language = 'en') {
  await page.goto(`${address}?lang=${language}`);
  await launch(page);
}

async function launch(page) {
  await page.locator('#playSurvival').click();
  await page.locator('#survivalStatus').waitFor();
}

async function snapshot(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)), survivalKey);
}

async function capture(page, name) {
  if (screenshots) await page.screenshot({ path: join(screenshots, name + '.png'), animations: 'disabled' });
}

try {
  browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    ...(process.env.ECHOES_BROWSER ? { executablePath: process.env.ECHOES_BROWSER } : { channel: 'msedge' })
  });
  const address = `http://127.0.0.1:${server.httpServer.address().port}/`;
  const page = await browser.newPage({ viewport: { width: 960, height: 650 } });
  const errors = errorsFrom(page);
  await openSurvival(page, address);
  assert.equal(await page.locator('#survivalRegion').textContent(), 'Rocky valley');
  assert.match(await page.locator('#survivalWeather').textContent(), /Day 1.*Clear/);
  assert.equal(await page.locator('#survivalNeeds meter').count(), 5);
  await capture(page, 'survival-trailhead-en');
  for (const item of ['Wood', 'Fiber']) {
    await walkUntil(page, ['KeyW'], `Gather ${item}`);
    await page.keyboard.press('KeyE');
    await page.locator('#message').filter({ hasText: 'Added to your pack' }).waitFor();
  }
  await page.keyboard.press('KeyQ');
  await page.locator('#survivalCraft').click();
  await page.getByRole('button', { name: 'Craft Waterskin' }).click();
  await page.locator('#survivalInventory').click();
  await page.locator('#survivalContent strong').filter({ hasText: 'Waterskin' }).waitFor();
  await page.keyboard.press('KeyQ');
  await walkUntil(page, ['KeyA'], 'Hearth');
  await page.keyboard.press('KeyE');
  await page.getByRole('button', { name: 'Light fire Hearth' }).click();
  await page.getByText('Fire burning').waitFor();
  await page.keyboard.press('KeyQ');
  await walkUntil(page, ['KeyD'], 'Gather Stone');
  await page.keyboard.press('KeyE');
  await page.keyboard.press('KeyQ');
  await page.locator('#survivalBuild').click();
  await page.getByRole('button', { name: 'Build Campfire' }).click();
  await page.locator('#construction').waitFor();
  await page.keyboard.press('KeyR');
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction(() => !document.querySelector('#placeBuild').disabled);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await page.keyboard.press('KeyE');
  await page.locator('#message').filter({ hasText: 'Structure built' }).waitFor();
  await page.locator('#construction').waitFor({ state: 'hidden' });
  const built = await snapshot(page);
  assert.equal(built.state.buildings[0].type, 'fire');
  assert.equal(built.state.inventory.waterskin, 1);
  await page.keyboard.press('KeyP');
  await page.locator('#survivalSave').filter({ hasText: 'Progress saves' }).waitFor();
  await Promise.all([page.waitForEvent('load'), page.locator('#returnToTitle').click()]);
  await launch(page);
  await page.keyboard.press('KeyQ');
  await page.locator('#survivalContent strong').filter({ hasText: 'Waterskin' }).waitFor();
  assert.equal((await snapshot(page)).state.buildings[0].angle, Math.PI / 4);
  await page.evaluate(key => localStorage.setItem(key, '{broken'), survivalKey);
  // Open a separate context with the saved backup so the current page cannot autosave over the test corruption.
  const backup = await page.evaluate(key => localStorage.getItem(key), survivalBackupKey);
  const recovery = await browser.newPage({ viewport: { width: 880, height: 620 } });
  const recoveryErrors = errorsFrom(recovery);
  await recovery.addInitScript(({ key, backupKey, backup }) => {
    localStorage.setItem(key, '{broken');
    localStorage.setItem(backupKey, backup);
  }, { key: survivalKey, backupKey: survivalBackupKey, backup });
  await openSurvival(recovery, address);
  await recovery.locator('#message').filter({ hasText: 'previous survival save was recovered' }).waitFor();
  assert.deepEqual(recoveryErrors, []);
  await recovery.close();
  assert.deepEqual(errors, []);
  console.log('Production gathering, crafting, hearth, rotating placement, save reload and corrupt-save recovery passed.');
  await page.close();

  const tradePage = await browser.newPage({ viewport: { width: 880, height: 620 } });
  const tradeErrors = errorsFrom(tradePage);
  const provisions = newSurvival();
  provisions.inventory.herbs = 3;
  await seedRun(tradePage, provisions, 0, 22);
  await openSurvival(tradePage, address);
  await walkUntil(tradePage, ['KeyD', 'KeyW'], 'Caravan traveler');
  await tradePage.keyboard.press('KeyE');
  await tradePage.getByText('The old runoff channel', { exact: false }).waitFor();
  await tradePage.getByRole('button', { name: /Exchange Dates ×4/ }).click();
  assert.equal((await snapshot(tradePage)).state.inventory.dates, 5);
  assert.deepEqual(tradeErrors, []);
  await tradePage.close();
  console.log('The live caravan traveler completed an exchange and offered an exploration rumor.');

  const hunting = await browser.newPage({ viewport: { width: 880, height: 620 } });
  const huntErrors = errorsFrom(hunting);
  const hunter = newSurvival();
  Object.assign(hunter.inventory, { sling: 1, wood: 4, stone: 4 });
  const birds = newBirds();
  birds[0].changedAt = hunter.time;
  await seedRun(hunting, hunter, 7, 18.5, birds);
  await openSurvival(hunting, address);
  await hunting.keyboard.press('KeyX');
  await hunting.locator('#prompt').filter({ hasText: 'Hunt Sandgrouse' }).waitFor();
  await hunting.keyboard.press('KeyE');
  await hunting.locator('#message').filter({ hasText: 'Bird down' }).waitFor();
  await walkUntil(hunting, ['KeyW'], 'Collect bird');
  await hunting.keyboard.press('KeyE');
  assert.equal((await snapshot(hunting)).state.inventory.game, 1);
  await hunting.keyboard.press('KeyX');
  await walkUntil(hunting, ['KeyA'], 'Hearth');
  await hunting.keyboard.press('KeyE');
  await hunting.getByRole('button', { name: 'Light fire Hearth' }).click();
  await hunting.getByRole('button', { name: 'Dress bird Unprepared bird' }).click();
  await hunting.getByRole('button', { name: 'Cooking Grilled bird' }).click();
  await hunting.keyboard.press('KeyQ');
  await hunting.locator('#prompt').filter({ hasText: 'Meal ready' }).waitFor();
  await hunting.keyboard.press('KeyE');
  await hunting.getByRole('button', { name: 'Collect Grilled bird' }).click();
  await hunting.locator('#survivalInventory').click();
  await capture(hunting, 'survival-grilled-bird-en');
  await hunting.getByRole('button', { name: 'Use Grilled bird' }).click();
  assert.equal((await snapshot(hunting)).state.meals, 1);
  assert.ok(!(await snapshot(hunting)).state.inventory.grilled);
  assert.deepEqual(huntErrors, []);
  await hunting.close();
  console.log('Stalking, harvesting, dressing, cooking and eating a bird passed in the production game.');

  const herding = await browser.newPage({ viewport: { width: 880, height: 620 } });
  const herdErrors = errorsFrom(herding);
  const herder = newSurvival();
  herder.buildings.push({ id: 'camp-1', type: 'pen', x: 23, z: 31.5, angle: 0 });
  const goat = makeAnimal(5, 'goat', 20, 37);
  Object.assign(goat, { mode: 'following', fedUntil: herder.time + 100, wateredUntil: herder.time + 100 });
  herder.livestock.push(goat);
  herder.nextAnimal = 6;
  await seedRun(herding, herder, 23, 34.5);
  await openSurvival(herding, address);
  await herding.locator('#prompt').filter({ hasText: 'Livestock pen' }).waitFor();
  await herding.keyboard.press('KeyE');
  await herding.getByRole('button', { name: 'Bring followers inside Livestock pen' }).click();
  await herding.getByRole('button', { name: 'Herd Goat' }).click();
  await herding.getByRole('button', { name: 'Collect produce Goat' }).click();
  assert.equal((await snapshot(herding)).state.inventory.milk, 1);
  await herding.reload();
  await launch(herding);
  assert.equal((await snapshot(herding)).state.livestock[0].pen, 'camp-1');
  assert.deepEqual(herdErrors, []);
  await herding.close();
  console.log('Herding through a pen gate, collecting milk and reloading the herd passed.');

  const mobile = await browser.newPage({ viewport: { width: 390, height: 690 }, hasTouch: true, isMobile: true });
  const mobileErrors = errorsFrom(mobile);
  const explorer = newSurvival();
  explorer.time = 248;
  await seedRun(mobile, explorer, 20, -34);
  await openSurvival(mobile, address, 'ar');
  await mobile.locator('#survivalWeather').filter({ hasText: 'عاصفة رمليّة' }).waitFor();
  await mobile.locator('#touchControls').waitFor();
  await capture(mobile, 'survival-storm-ar-portrait');
  await mobile.locator('#survivalBtn').tap();
  await mobile.locator('#survivalJournal').tap();
  assert.equal(await mobile.locator('#survivalJournal').getAttribute('aria-pressed'), 'true');
  await mobile.locator('#survivalContent strong').filter({ hasText: 'واحة السقّائين' }).waitFor();
  const fits = await mobile.locator('#survivalPanel').evaluate(panel =>
    panel.scrollWidth <= panel.clientWidth + 1 && panel.getBoundingClientRect().width < innerWidth);
  assert.ok(fits, 'the Arabic field kit fits a portrait touch viewport');
  const closeFits = await mobile.locator('#closeSurvival').evaluate(button => button.getBoundingClientRect().bottom <= innerHeight);
  assert.ok(closeFits, 'the close button stays on screen while the journal scrolls');
  await capture(mobile, 'survival-journal-ar-portrait');
  assert.deepEqual(mobileErrors, []);
  await mobile.close();
  console.log('Portrait touch, Arabic journal, oasis discovery and sandstorm passed.');
} finally {
  await browser?.close();
  await server.close();
}
