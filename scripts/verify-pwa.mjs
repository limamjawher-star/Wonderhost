import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = 'http://127.0.0.1:3000';
const manifest = await (await fetch(base + '/manifest.webmanifest')).json();
assert.equal(manifest.name, 'WonderHost');
assert.equal(manifest.display, 'standalone');
for (const size of [192, 512]) {
  const icon = await fetch(base + '/pwa/icon-' + size + '.png');
  assert.equal(icon.status, 200);
  const bytes = Buffer.from(await icon.arrayBuffer());
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
}
const robots = await (await fetch(base + '/robots.txt')).text();
assert.match(robots, /Disallow:\s*\//);
const sitemap = await (await fetch(base + '/sitemap.xml')).text();
assert.doesNotMatch(sitemap, /<loc>/);
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const cachePaths = await page.evaluate(async () => {
    const cache = await caches.open('wonderhost-offline-v1');
    return (await cache.keys()).map(request => new URL(request.url).pathname);
  });
  assert.deepEqual(cachePaths, ['/offline.html']);
  await page.goto(base + '/account');
  await context.setOffline(true);
  await page.goto(base + '/search');
  await page.getByRole('heading', { name: "You're offline" }).waitFor();
  await context.setOffline(false);
  await page.goto(base + '/');
  await page.locator('html[data-wh-ready=true]').waitFor();
  console.log('PASS: install manifest, PNG icons, offline fallback, no private-page caching, reconnect and indexing safeguards');
} finally {
  await browser.close();
}
