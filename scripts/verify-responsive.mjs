// Exercise each breakpoint without reloading the same page six times.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const base = 'http://127.0.0.1:3000';
  const paths = ['/', '/search', '/stays/kroumirie-stone-lodge-ain-draham', '/account', '/host/onboarding',
    '/host/dashboard', '/admin', '/journal', '/select', '/favorites', '/host', '/auth/signin',
    '/about', '/help', '/contact', '/safety', '/status', '/legal/privacy', '/account/trips', '/hosts/nadia-ben-salem'];
  for (const lang of ['en', 'ar']) {
    if (lang === 'ar') {
      await page.getByRole('button', { name: 'Language selector' }).click();
      await page.getByRole('menuitem', { name: /العربية/ }).click();
      await page.locator('html[dir=rtl]').waitFor();
    }
    for (const path of paths) {
      const response = await page.goto(base + path, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, path);
      await page.locator('html[data-wh-ready=true][lang=' + lang + ']').waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      for (const width of [320, 390, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: width < 768 ? 740 : 900 });
        const overflow = await page.evaluate(async () => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          return document.documentElement.scrollWidth - innerWidth;
        });
        if (overflow > 1) errors.push(lang + ' ' + path + ' at ' + width + 'px overflows by ' + overflow + 'px');
      }
    }
    console.log(lang, paths.length, 'routes at six widths');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
