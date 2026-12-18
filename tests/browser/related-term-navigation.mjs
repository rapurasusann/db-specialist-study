import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const server=createServer(async(req,res)=>{try{const p=resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '')||'index.html');if(!p.startsWith(root+sep))throw Error('outside root');const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p))}catch{res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;const errors=[];
try{
 browser=await chromium.launch({headless:true});
 for(const width of [1440,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  const verify=async()=>{await page.locator('#termPractice').waitFor({state:'visible'});assert.equal(await page.locator('#dashboard').isVisible(),false);assert.equal(await page.locator('#study').isVisible(),false);assert.equal(await page.locator('#viewDashboard').evaluate(e=>e.classList.contains('primary')),false);assert.equal(await page.locator('#viewTerms').evaluate(e=>e.classList.contains('primary')),true)};
  await page.goto(origin+'/?term=con-immediate');await verify();assert.match(await page.locator('#termPrompt').innerText(),/IMMEDIATE/);
  await page.goto(origin+'/?termGroup=deferred-constraints');await verify();assert.equal(await page.locator('#termItems button').count(),6);
  for(const term of ['IMMEDIATE','DEFERRED','DEFERRABLE','INITIALLY IMMEDIATE','INITIALLY DEFERRED','SET CONSTRAINTS']){assert.ok((await page.locator('#termPrompt').innerText()).startsWith(term+'の'));if(term!=='SET CONSTRAINTS')await page.locator('#termNext').click()}
  assert.equal(await page.locator('#termNext').isDisabled(),true);
  await page.reload();await verify();assert.match(await page.locator('#termPosition').innerText(),/1 \/ 6/);
  await page.getByRole('button',{name:'通常の単語学習へ',exact:true}).click();assert.equal(new URL(page.url()).searchParams.has('termGroup'),false);
  await page.locator('#viewDashboard').click();assert.equal(await page.locator('#termPractice').isVisible(),false);assert.equal(await page.locator('#dashboard').isVisible(),true);
  const openList=async()=>{if(width===390&&await page.locator('#studyListToggle').getAttribute('aria-expanded')==='false'){await page.locator('#studyListToggle').click();assert.equal(await page.locator('#studyListToggle').getAttribute('aria-expanded'),'true')}};
  await page.locator('#viewStudy').click();await openList();await page.locator('#year').selectOption('2025');await page.locator('#courses .course').filter({hasText:'午前Ⅱ'}).click();await page.locator('#questions .qbtn[data-year="2025"]').filter({hasText:/^8$/}).click();
  const links=page.locator('#relatedTermStudyLinks a');await links.first().waitFor();assert.equal(await links.count(),2);
  const popupPromise=page.waitForEvent('popup');await links.filter({hasText:'制約の遅延検査'}).click();const popup=await popupPromise;await popup.waitForLoadState('domcontentloaded');await popup.locator('#termPractice').waitFor({state:'visible'});assert.equal(await popup.locator('#dashboard').isVisible(),false);assert.equal(await popup.locator('#termItems button').count(),6);
  await popup.close();
  // Deterministically select Q8 in the real challenge without modifying production code.
  await page.evaluate(async()=>{
   const {eligibleQuestions}=await import('/src/am2-25-challenge-engine.mjs?v=20261125q1');
   const {itemIdentity}=await import('/src/qualifications/db/mastery-sampling.mjs');
   const groups=new Map();
   for(const q of eligibleQuestions(years,transcribed)){const id=itemIdentity(q);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(q)}
   const target='2025:am2:8',entries=[...groups.values()];
   const group=entries.findIndex(items=>items.some(q=>q.id===target));
   if(group<0)throw Error('Q8 absent from eligible pool');
   const index=entries[group].findIndex(q=>q.id===target),choose=(index+0.5)/entries[group].length;
   // The current sampler consumes two draws per identity: representative, then priority.
   const original=Math.random;let n=0;
   Math.random=()=>{const i=n++;if(i===2*entries.length){Math.random=original;return original()}return i===2*group?choose:i===2*group+1?0.999999:0.5};
  });
  await page.locator('#viewQuiz25').click();
  const target=page.locator('#quiz25Jump button[title="2025年度・問8"]');
  await target.waitFor({state:'visible'});await target.click();
  const challengeLinks=page.locator('#quiz25RelatedTerms a');await challengeLinks.first().waitFor();
  assert.equal(await challengeLinks.count(),2);
  const challengePopupPromise=page.waitForEvent('popup');
  await challengeLinks.filter({hasText:'制約の遅延検査'}).click();
  const challengePopup=await challengePopupPromise;
  challengePopup.on('pageerror',e=>errors.push(e.message));
  await challengePopup.waitForLoadState('domcontentloaded');
  await challengePopup.locator('#termPractice').waitFor({state:'visible'});
  assert.equal(await challengePopup.locator('#dashboard').isVisible(),false);
  assert.equal(await challengePopup.locator('#quiz25Screen').isVisible(),false);
  assert.equal(await challengePopup.locator('#termItems button').count(),6);
  assert.equal(await page.locator('#quiz25Screen').isVisible(),true);
  console.log('RELATED_TERM_CHALLENGE_PASS width='+width);
  await ctx.close();console.log('RELATED_TERM_BROWSER_PASS width='+width);
 }
 assert.deepEqual(errors,[]);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
