/** Supplemental checks only. Do not touch the unfiltered Chromium release report. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { firefox, webkit, type BrowserType } from '@playwright/test';
import { preview } from 'vite';
import { completeSiteDigest } from './build-identity';

const baseURL = 'http://127.0.0.1:4176/';
const releaseContentSha256 = completeSiteDigest('dist');
const server = await preview({ preview: { host: '127.0.0.1', port: 4176, strictPort: true } });

async function smoke(engine: BrowserType) {
  const browser = await engine.launch();
  const checks: string[] = [];
  const pageErrors: string[] = [];
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(10_000);
    page.on('pageerror', error => pageErrors.push(error.message));
    async function visit(hash: string, selector: string) {
      await page.goto(baseURL + hash, { waitUntil: 'domcontentloaded' });
      await page.locator(selector).first().waitFor();
    }
    const checkWidth = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await visit('', '.hotspot:visible');
    assert.equal(await page.locator('.hotspot:visible').count(), 6);
    await checkWidth();
    const webglFallback = await page.locator('.webgl-message').isVisible();
    checks.push('Home, six visible labels and no horizontal overflow');

    await visit('#codex', '#codex-search');
    await page.locator('#codex-search').fill('白垩纪 海洋 捕食');
    await page.locator('[data-codex-id="mosasaurus"]').waitFor();
    assert.equal(await page.locator('.codex-card').count(), 1);
    await checkWidth();
    checks.push('Combined search finds Mosasaurus only');

    await visit('#species/mosasaurus', '#mark-read');
    assert.ok(await page.locator('#mark-read').isDisabled());
    await page.keyboard.press('Escape');
    await page.waitForURL('**/#codex');
    checks.push('Shared card is read-only and closes to catalog');

    await visit('#inquiry/sea-and-family', '.inquiry-question h2');
    assert.match(await page.locator('.inquiry-question h2').innerText(), /沧龙/);
    checks.push('Shared inquiry opens its initial question');

    await visit('#lab', '#comparison-prediction');
    await page.locator('#comparison-prediction').selectOption('higher');
    await page.locator('#run-comparison').click();
    await page.locator('#repeat-comparison').click();
    await page.locator('.repeat-table summary').click();
    assert.equal(await page.locator('.repeat-table tbody tr').count(), 10);
    await checkWidth();
    checks.push('10 paired rows and no horizontal overflow');
    assert.deepEqual(pageErrors, []);
    return { engine: engine.name(), version: browser.version(), checks, pageErrors, webglFallback, passed: true };
  } finally {
    await browser.close();
  }
}

try {
  const runs = [await smoke(firefox), await smoke(webkit)];
  assert.equal(completeSiteDigest('dist'), releaseContentSha256);
  const report = {
    checkedAt: new Date().toISOString(), releaseContentSha256, platform: process.platform,
    scope: 'Supplemental headless Playwright checks at 390x844. Reduced motion, service workers blocked. No physical devices, Safari app, offline, AR or FPS tests.',
    runs,
  };
  mkdirSync('evidence/tmp', { recursive: true });
  writeFileSync('evidence/tmp/browser-smoke.json', JSON.stringify(report, null, 2) + '\n');
  console.log(report);
} finally {
  await new Promise<void>(resolve => server.httpServer.close(() => resolve()));
}
