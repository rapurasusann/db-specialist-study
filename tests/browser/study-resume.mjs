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
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const ready=async()=>{await page.locator('#coverageRows').waitFor({state:'visible'});await page.waitForFunction(()=>!document.getElementById('viewTerms').disabled)};
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('db-study-resume-v1')));
  const scores=()=>page.evaluate(()=>['db-study-progress-v1','db-study-terms-v1','db-study-step-up-v1'].map(k=>localStorage.getItem(k)));
  await page.goto(origin+'/');await ready();
  assert.equal(await page.locator('#studyResume').isVisible(),false);
  const initial=await scores();
  await page.locator('#viewStudy').click();
  await page.locator('#year').selectOption('2024');
  if(width===390){await page.locator('#studyListToggle').click();assert.equal(await page.locator('#am2StudyScope').isVisible(),true);}
  await page.locator('#am2StudyScope').selectOption('year');
  await page.locator('#filter').selectOption('unseen');
  await page.locator('#questions .qbtn[data-year="2024"]').filter({hasText:/^13$/}).click();
  let p=await saved();assert.equal(p.kind,'past');assert.equal(p.qualification,'db-specialist');assert.equal(p.year,2024);assert.equal(p.number,13);assert.equal(p.courseId,'am2');assert.equal(p.scope,'year');assert.equal(p.filter,'unseen');assert.ok(Number.isFinite(Date.parse(p.updatedAt)));
  await page.reload();await ready();assert.match(await page.locator('#studyResumeDetail').innerText(),/2024年度.*問13/);
  await page.locator('#resumeStudy').click();
  assert.match(await page.locator('#currentTitle').innerText(),/2024年度 午前Ⅱ・問13$/);
  assert.equal(await page.locator('#year').inputValue(),'2024');assert.equal(await page.locator('#am2StudyScope').inputValue(),'year');assert.equal(await page.locator('#filter').inputValue(),'unseen');
  await page.locator('#viewTerms').click();await page.locator('#termPractice').waitFor({state:'visible'});
  await page.locator('#termItems button').nth(1).click();
  await page.locator('#termFilter').selectOption('unseen');
  p=await saved();assert.equal(p.kind,'term');assert.ok(p.id);assert.equal(p.filter,'unseen');
  const term=p.id,prompt=await page.locator('#termPrompt').innerText();
  await page.reload();await ready();await page.locator('#resumeStudy').click();
  await page.locator('#termPractice').waitFor({state:'visible'});
  assert.equal((await saved()).id,term);assert.equal(await page.locator('#termPrompt').innerText(),prompt);assert.equal(await page.locator('#termFilter').inputValue(),'unseen');
  assert.deepEqual(await scores(),initial);
  await page.evaluate(()=>localStorage.setItem('db-study-resume-v1',JSON.stringify({qualification:'db-specialist',kind:'past',year:2025,courseId:'pm1',number:1,scope:'year',filter:'all'})));
  await page.reload();await ready();assert.equal(await page.locator('#studyResume').isVisible(),false);
  assert.deepEqual(errors,[]);console.log('STUDY_RESUME_PASS width='+width);await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
