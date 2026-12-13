import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
const files = execFileSync('git', ['ls-files', '-z']).toString().split('\0').filter(Boolean);
const removedAssets = ["src/assets/images/hero_mediterranean_villa_1797162607008.jpg","src/assets/images/stay_alpine_chalet_1797162606865.jpg","src/assets/images/stay_beachfront_pavilion_1797162607398.jpg","src/assets/images/stay_city_apartment_1797162607805.jpg","src/assets/images/stay_riad_courtyard_1797162607623.jpg","src/assets/images/stay_stone_cabin_1797162608352.jpg"];
const removedNames = removedAssets.map(p => p.split('/').pop());
const code = files.filter(p => /\.(tsx?|jsx?|mjs|css)$/.test(p) && p !== 'scripts/verify-repository.mjs');
for (const path of code) {
  const s = readFileSync(path, 'utf8');
  assert.ok(!removedNames.some(name => s.includes(name)), 'Reference to removed duplicate asset: ' + path);
  assert.ok(!/['"](?:@google\/genai|firebase-tools)(?:\/[^'"]*)?['"]/.test(s), 'Reference to removed dependency: ' + path);
}
for (const path of removedAssets) assert.ok(!existsSync(path), 'Duplicate remains: ' + path);
const lock = JSON.parse(readFileSync('bun.lock','utf8').replace(/,\s*([}\]])/g,'$1'));
console.log('Repository locked packages:', Object.keys(lock.packages).length);
console.log('Tracked source files:', code.length);
console.log('Tracked public asset bytes:', files.filter(p => p.startsWith('public/')).reduce((n,p)=>n+statSync(p).size,0));
console.log('PASS: dependency and asset references checked across tracked source');

assert.ok(!code.some(p=>readFileSync(p,'utf8').includes('next/font/'+'google')), 'Remote Google font compilation is prohibited');
for (const p of files.filter(p=>p.startsWith('app/fonts/') && p.endsWith('.woff2'))) assert.equal(readFileSync(p).subarray(0,4).toString(),'wOF2', 'Invalid WOFF2: '+p);
assert.equal(files.filter(p=>p.startsWith('app/fonts/') && p.endsWith('.woff2')).length,11);
assert.ok(files.includes('app/fonts/cormorant-garamond-LICENSE.txt') && files.includes('app/fonts/manrope-LICENSE.txt'));
console.log('PASS: self-hosted variable font assets and licenses present; no remote font compilation');
