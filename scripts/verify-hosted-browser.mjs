import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base='https://wonderhost.netlify.app';
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport,locale:'en-US'});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const go=async(path)=>{const r=await page.goto(base+path,{waitUntil:'domcontentloaded'});assert.equal(r.status(),200);await page.locator('html[data-wh-ready=true]').waitFor({timeout:25000});};
  await go('/');
  await page.getByRole('heading',{level:1}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Homepage horizontal overflow');
  const images=await page.locator('main img').count();assert.ok(images>0,'Homepage missing imagery');
  await go('/search?destination=Djerba');
  await page.waitForFunction(()=>!document.querySelector('main [role=status]')||document.querySelectorAll('main article').length>0,{timeout:30000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Search horizontal overflow');
  const api=await page.request.get(base+'/api/discovery/search?destination=Djerba');
  assert.equal(api.status(),200);const data=await api.json();assert.ok(Array.isArray(data.items));assert.ok(data.items.every(p=>p.country==='Tunisia'&&p.status==='published'&&!p.isDemo));
  const health=await page.request.get(base+'/api/health');assert.equal(health.status(),200);assert.equal((await health.json()).pilotRequestOnly,true,'Hosted request-only policy not verified');
  await go('/legal/privacy');await page.getByRole('heading',{name:'Privacy notice — connected pilot'}).waitFor();
  await go('/legal/terms');await page.getByRole('heading',{name:'Terms — connected pilot'}).waitFor();
  await go('/status');await page.getByText('Connected · database reachable',{exact:true}).waitFor();
  await go('/auth/signin');await page.getByRole('heading',{level:1}).waitFor();
  await page.goto(base+'/host/dashboard',{waitUntil:'domcontentloaded'});assert.ok(new URL(page.url()).pathname==='/auth/signin','Host workspace not protected');
  await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});assert.ok(new URL(page.url()).pathname==='/auth/signin','Admin workspace not protected');
  assert.deepEqual(errors,[],'Uncaught browser errors');await ctx.close();
  console.log('PASS: read-only hosted smoke '+viewport.width+'x'+viewport.height);
 }
}finally{await browser.close();}
