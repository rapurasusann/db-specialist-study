import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const server=createServer(async(req,res)=>{try{const p=resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '')||'index.html');if(!p.startsWith(root+sep))throw Error('outside root');const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p))}catch{res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [1440,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const seed={'2025:am2:1':{level:'mastered',attempts:2,correct:true},'2025:am2:2':{level:'review',attempts:1,correct:false},'2024:am2:8':{level:'learning',attempts:1,correct:true},'2024:am2:9':{level:'learning',attempts:2,correct:true,streak:2}};
  await ctx.addInitScript(seed=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('db-study-progress-v1',JSON.stringify(seed));sessionStorage.setItem('seeded','1')}},seed);
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/');await page.locator('#coverageRows').waitFor({state:'visible'});
  const dashboard=await page.locator('#coverageRows > div').first().innerText();
  assert.match(dashboard,/1\.6%/);assert.match(dashboard,/0\.8%/);
  await page.locator('#viewStudy').click();
  const text=id=>page.locator('#'+id).innerText();
  assert.match(await text('am2Position'),/1 \/ 250問/);
  assert.match(await text('am2ProgressSummary'),/網羅率 1\.6%.*定着率 0\.8%/);
  await page.locator('#am2ProgressSummary').click();
  assert.match(await text('am2ProgressRates'),/学習済み 4 \/ 250問.*習得済み 2 \/ 250問/);
  assert.match(await text('am2StateCounts'),/未学習 246問.*要復習 1問.*学習中 1問.*習得済み 2問/);
  assert.match(await page.locator('details[data-year="2025"] .am2YearProgress').innerText(),/2 \/ 25問/);
  await page.locator('#year').selectOption('2024');
  await page.locator('#questions .qbtn[data-year="2024"]').filter({hasText:/^8$/}).click();
  assert.match(await text('am2Position'),/33 \/ 250問/);
  await page.locator('#am2StudyScope').selectOption('year');
  assert.match(await text('am2FilteredPosition'),/8 \/ 25問/);
  await page.locator('#filter').selectOption('review');
  assert.match(await text('am2FilteredPosition'),/条件外（該当 0問）/);
  await page.locator('#am2StudyScope').selectOption('all');
  assert.match(await text('am2Position'),/2 \/ 250問/);
  assert.match(await text('am2FilteredPosition'),/1 \/ 1問/);
  await page.locator('#filter').selectOption('all');
  await page.locator('#questions .qbtn[data-year="2025"]').filter({hasText:/^3$/}).click();
  const correct=await page.evaluate(()=>course().answers[2]);
  if(width===390){await page.locator('[data-mobile-choice="'+correct+'"]').click();await page.locator('#mobileStudyGrade').click()}else{await page.locator('#choices input[value="'+correct+'"]').check();await page.locator('#grade').click()}
  assert.match(await text('am2ProgressSummary'),/網羅率 2%.*定着率 0\.8%/);
  assert.match(await text('am2ProgressRates'),/学習済み 5 \/ 250問/);
  assert.match(await page.locator('details[data-year="2025"] .am2YearProgress').innerText(),/3 \/ 25問/);
  await page.locator('#courses .course').filter({hasText:'午前Ⅰ'}).click();assert.equal(await page.locator('#am2StudyProgress').isVisible(),false);
  await page.locator('#viewTerms').click();assert.equal(await page.locator('#termPractice').count(),1);
  assert.deepEqual(errors,[]);console.log('STUDY_PROGRESS_PASS width='+width);await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
