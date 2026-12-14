import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({headless:true});
const context = await browser.newContext({viewport:{width:1440,height:900},locale:'en-US'});
const page = await context.newPage();
page.setDefaultTimeout(20000);
const base='http://127.0.0.1:3000';
const go=async(path,p=page)=>{await p.goto(base+path,{waitUntil:'domcontentloaded'});await p.locator('html[data-wh-ready=true]').waitFor();};
const signIn=async(name,destination)=>{await go('/auth/signin');await page.getByRole('button',{name:new RegExp(name+'.*Enter')}).click();await page.waitForURL('**'+destination);};
const next=()=>page.getByRole('button',{name:'Next',exact:true}).click();
const title='Certification Garden Villa';
const guestMessage='Certification guest inquiry about the garden';
const hostMessage='Certification host reply about the garden';
const review='Certification review: the home was peaceful and comfortable.';
try {
 await signIn('Nadia Ben Salem','/host/dashboard');
 await go('/host/onboarding');
 await page.getByRole('heading',{name:'Type',exact:true}).waitFor();
 await next();
 await page.getByRole('heading',{name:'Location',exact:true}).waitFor();
 assert.equal(await page.getByLabel('Country',{exact:true}).inputValue(),'Tunisia');
 assert.equal(await page.getByLabel('Property local timezone').inputValue(),'Africa/Tunis');
 assert.equal(await page.getByLabel('Country',{exact:true}).getAttribute('readonly'),'');
 assert.equal(await page.getByLabel('Property local timezone').getAttribute('readonly'),'');
 await next();
 await page.getByPlaceholder('Pine Crest Stone Villa').fill(title);
 await page.reload();
 await page.locator('html[data-wh-ready=true]').waitFor();
 await page.getByPlaceholder('Pine Crest Stone Villa').waitFor();
 assert.equal(await page.getByPlaceholder('Pine Crest Stone Villa').inputValue(),title);
 await next(); // capacity
 await next(); // amenities
 await next(); // photos
 await page.getByRole('heading',{name:'Photos',exact:true}).waitFor();
 await page.locator('input[type=file]').setInputFiles({name:'certification.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWZkAAAAASUVORK5CYII=','base64')});
 await page.getByAltText('Listing preview 2').waitFor();
 await next();
 await page.getByPlaceholder('Describe the architecture, natural light, surroundings, and quiet comforts...').fill('A quiet private garden home with a spacious terrace and comfortable rooms.');
 await next(); // pricing
 await next(); // availability
 await page.getByLabel('Instant booking confirmation').uncheck();
 const day=new Date(Date.now()+100*86400000).toISOString().slice(0,10);
 await page.locator('input[type=date]').fill(day);
 await page.getByRole('button',{name:'Block date',exact:true}).click();
 await next(); // house rules
 await next(); // review
 await page.getByRole('checkbox').check();
 await page.getByRole('button',{name:'Submit for review',exact:true}).click();
 await page.getByRole('heading',{name:'Submitted for review'}).waitFor();
 await signIn('Platform Moderator','/admin');
 await page.getByRole('navigation',{name:'Admin sections'}).getByRole('button',{name:/^Listing approvals/}).click();
 const approval=page.locator('div.border.rounded-2xl').filter({has:page.getByRole('heading',{name:title})}).filter({has:page.getByRole('button',{name:'Approve',exact:true})}).last();
 await approval.getByRole('button',{name:'Approve',exact:true}).click();
 await go('/search?destination=Ain%20Draham');
 // Newest ordering ensures the newly approved listing is in the first page.
 await page.getByRole('combobox',{name:'Sort by'}).selectOption('newest');
 await page.getByText(title,{exact:true}).first().waitFor();
 console.log('PASS: eleven-step onboarding, locked Tunisia location, draft refresh, real PNG upload and admin publication');
 await signIn('Amira Haddad','/account');
 await go('/stays/kroumirie-stone-lodge-ain-draham');
 await page.getByRole('button',{name:'Message host'}).click();
 await page.getByRole('dialog',{name:/Message/}).locator('textarea').fill(guestMessage);
 await page.getByRole('button',{name:'Send message',exact:true}).click();
 await signIn('Nadia Ben Salem','/host/dashboard');
 await page.getByRole('navigation',{name:'Host dashboard sections'}).getByRole('button',{name:/^Guests & messages/}).click();
 const thread=page.locator('div.border.rounded-2xl').filter({hasText:guestMessage}).filter({has:page.getByRole('button',{name:'Reply',exact:true})}).last();
 await thread.getByPlaceholder('Reply as host...').fill(hostMessage);
 await thread.getByRole('button',{name:'Reply',exact:true}).click();
 await thread.getByText(hostMessage,{exact:false}).waitFor();
 await signIn('Amira Haddad','/account');
 await page.getByRole('button',{name:/^Messages/}).click();
 await page.getByRole('button',{name:/Kroumirie Stone Lodge/}).click();
 await page.getByText(hostMessage,{exact:true}).waitFor();
 console.log('PASS: guest inquiry, host reply and traveler inbox persistence');
 await go('/account/trips');
 await page.getByRole('button',{name:/Past trips/}).click();
 const completed=page.locator('div.border.rounded-2xl').filter({has:page.getByRole('link',{name:'Oak Ridge A-Frame',exact:true})}).filter({has:page.getByRole('button',{name:'Write a review',exact:true})}).last();
 await completed.getByRole('button',{name:'Write a review',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Write a review'});
 await dialog.getByPlaceholder('Tunis, Tunisia').fill('Tunis, Tunisia');
 await dialog.getByPlaceholder('Share what stood out about this property...').fill(review);
 await dialog.getByRole('button',{name:'Publish review',exact:true}).click();
 await page.locator('div.border.rounded-2xl').filter({has:page.getByRole('link',{name:'Oak Ridge A-Frame',exact:true})}).getByText('Review submitted',{exact:true}).first().waitFor();
 await go('/stays/oak-ridge-a-frame-ain-draham');
 await page.getByText(review,{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Publish review',exact:true}).count(),0);
 console.log('PASS: completed-stay review and duplicate prevention');
 const second=await context.newPage();
 await go('/favorites',second);
 await go('/stays/kroumirie-stone-lodge-ain-draham');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await second.getByText('Kroumirie Stone Lodge',{exact:true}).first().waitFor();
 await page.getByRole('button',{name:'Saved',exact:true}).click();
 await second.getByText('0 stays',{exact:false}).first().waitFor();
 console.log('PASS: sequential same-origin cross-tab favorite synchronization');
} finally {await browser.close();}
