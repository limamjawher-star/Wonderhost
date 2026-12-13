import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer, request } from 'node:http';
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
// A real transport interruption also reaches service-worker fetches; page-only
// offline emulation does not reliably affect the worker in every Chromium release.
let offline = false;
let failedRequests = 0;
const proxy = createServer((req, res) => {
  if (offline) { failedRequests++; req.socket.destroy(); return; }
  const upstream = request(base + req.url, { method: req.method, headers: { ...req.headers, host: '127.0.0.1:3000' } }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.pipe(res);
  });
  upstream.on('error', () => res.destroy());
  req.pipe(upstream);
});
await new Promise(resolve => proxy.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + proxy.address().port;
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(origin);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const cachePaths = await page.evaluate(async () => {
    const cache = await caches.open('wonderhost-offline-v1');
    return (await cache.keys()).map(request => new URL(request.url).pathname);
  });
  assert.deepEqual(cachePaths, ['/offline.html']);
  await page.goto(origin + '/account');
  await page.locator('html[data-wh-ready=true]').waitFor();
  const afterPrivate = await page.evaluate(async () => (await (await caches.open('wonderhost-offline-v1')).keys()).map(r => new URL(r.url).pathname));
  assert.deepEqual(afterPrivate, ['/offline.html']);
  offline = true;
  const fallbackResponse = await page.goto(origin + '/search?offline-verification=1');
  assert.ok(fallbackResponse.fromServiceWorker(), 'Offline navigation must be handled by the worker');
  await page.getByRole('heading', { name: "You're offline" }).waitFor();
  assert.ok(failedRequests > 0, 'Transport outage must be exercised');
  offline = false;
  await page.goto(origin + '/');
  await page.locator('html[data-wh-ready=true]').waitFor();
  console.log('PASS: install manifest, PNG icons, offline fallback, no private-page caching, reconnect and indexing safeguards');
} finally {
  await browser.close();
  await new Promise(resolve => { proxy.close(resolve); proxy.closeAllConnections(); });
}
