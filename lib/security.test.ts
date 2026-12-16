import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeInternalRedirectPath } from './env';
import { isTrustedMutationOrigin, isUuid } from './request-validation';
import { isListingPhoto } from './schemas';
import { safeCsv } from './host-report';

test('return paths keep valid trip filters and reject ambiguous redirects', () => {
  for (const path of ['/\t/other.test','/\\other.test','/a/..//other.test','/foo\u007f']) {
    assert.equal(isSafeInternalRedirectPath(path), '/account');
  }
  assert.equal(isSafeInternalRedirectPath('/search?adults=2'), '/search?adults=2');
});
test('listing identifiers have exact UUID grouping', () => {
  assert.equal(isUuid('00000000-0000-4000-8000-000000000001'), true);
  assert.equal(isUuid('-'.repeat(36)), false);
});
test('mutations check the configured public origin behind a reverse proxy', () => {
  const site = new URL('https://example.test');
  const check = (origin?: string) => isTrustedMutationOrigin(new Request('http://localhost/api', {
    headers: origin ? {origin} : {},
  }), site);
  assert.ok(check(site.origin));
  assert.ok(!check() && !check('null') && !check('https://example.test.other.test'));
});
test('listing media rejects executable and credential-bearing URLs', () => {
  for (const src of ['javascript:void(0)', 'data:text/html,example','https://joe:pass@example.test/img']) {
    assert.equal(isListingPhoto(src), false);
  }
});
test('CSV escapes formulas while preserving numeric values', () => {
  assert.equal(safeCsv([[' =2+2',-3]]), '"\' =2+2","-3"\r\n');
});
