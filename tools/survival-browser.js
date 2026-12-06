import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    ...(process.env.ECHOES_BROWSER ? { executablePath: process.env.ECHOES_BROWSER } : { channel: 'msedge' })
  });
  const address = `http://127.0.0.1:${server.httpServer.address().port}/`;
  const page = await browser.newPage({ viewport: { width: 960, height: 650 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${address}?lang=en`);
  await page.getByRole('button', { name: 'Desert Survival' }).click();
  await page.locator('#survivalStatus').waitFor();
  assert.equal(await page.locator('#survivalRegion').textContent(), 'Rocky valley');
  assert.match(await page.locator('#survivalWeather').textContent(), /Day 1.*Clear/);
  assert.equal(await page.locator('#survivalNeeds meter').count(), 5);
  for (const item of ['Wood', 'Fiber']) {
    await page.keyboard.down('KeyW');
    try {
      await page.locator('#prompt').filter({ hasText: `Gather ${item}` }).waitFor();
    } finally {
      await page.keyboard.up('KeyW');
    }
    await page.keyboard.press('KeyE');
    await page.locator('#message').filter({ hasText: 'Added to your pack' }).waitFor();
  }
  await page.keyboard.press('KeyQ');
  await page.locator('#survivalCraft').click();
  await page.getByRole('button', { name: 'Craft Waterskin' }).click();
  await page.locator('#survivalInventory').click();
  await page.locator('#survivalContent strong').filter({ hasText: 'Waterskin' }).waitFor();
  await page.keyboard.press('KeyQ');
  await page.keyboard.down('KeyA');
  try {
    await page.locator('#prompt').filter({ hasText: 'Hearth' }).waitFor();
  } finally {
    await page.keyboard.up('KeyA');
  }
  await page.keyboard.press('KeyE');
  await page.getByRole('button', { name: 'Light fire Hearth' }).click();
  await page.getByText('Fire burning').waitFor();
  await page.keyboard.press('KeyQ');
  await page.keyboard.down('KeyD');
  try {
    await page.locator('#prompt').filter({ hasText: 'Gather Stone' }).waitFor();
  } finally {
    await page.keyboard.up('KeyD');
  }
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
  assert.deepEqual(errors, []);
  console.log('Production survival launch, live gathering, waterskin crafting, hearth and campfire placement passed.');
  await page.reload();
  await page.getByRole('button', { name: 'Desert Survival' }).click();
  await page.locator('#survivalStatus').waitFor();
  await page.keyboard.down('KeyD');
  await page.keyboard.down('KeyW');
  try {
    await page.locator('#prompt').filter({ hasText: 'Caravan traveler' }).waitFor();
  } finally {
    await page.keyboard.up('KeyD');
    await page.keyboard.up('KeyW');
  }
  await page.keyboard.press('KeyE');
  await page.getByRole('button', { name: 'Barter', exact: true }).waitFor();
  await page.getByText('The old runoff channel', { exact: false }).waitFor();
  assert.deepEqual(errors, []);
  console.log('The live caravan traveler opens a barter panel with goods, livestock, and an exploration rumor.');
} finally {
  await browser?.close();
  await server.close();
}
