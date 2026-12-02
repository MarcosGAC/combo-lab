import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
await mkdir('.qa', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 1512, height: 1100 },
  deviceScaleFactor: 1,
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(process.env.TEST_BASE_URL || 'http://127.0.0.1:5173/', {
  waitUntil: 'domcontentloaded',
});
await page
  .getByRole('button', { name: 'Otimizar equipe', exact: true })
  .waitFor({ state: 'visible' });
await page.waitForFunction(() => !document.querySelector('.main-actions button')?.disabled);
await page.waitForTimeout(5000);
await page.screenshot({ path: '.qa/desktop.png', fullPage: true });
console.log(
  JSON.stringify(
    {
      title: await page.title(),
      errors,
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      images: await page.locator('img').evaluateAll((images) => ({
        total: images.length,
        broken: images.filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src),
      })),
      body: (await page.locator('body').innerText()).slice(0, 3000),
    },
    null,
    2,
  ),
);
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: '.qa/mobile.png', fullPage: true });
console.log(
  'Mobile overflow:',
  await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
);
await browser.close();
