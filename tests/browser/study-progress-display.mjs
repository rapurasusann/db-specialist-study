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
  await page.goto(origin+'/');await page.locator('#coverageRows').waitFor({state:'visible'});
  const card=page.locator('.coverage-card').filter({has:page.locator('.coverage-title').filter({hasText:'午前Ⅱ'})});
  const rate=async name=>Number(await card.getByRole('progressbar',{name:'午前Ⅱ '+name,exact:true}).getAttribute('aria-valuenow'));
  assert.match(await card.innerText(),/全224問/);
  assert.equal(await rate('網羅率'),0);assert.equal(await rate('学習定着率'),0);
  await page.locator('#viewStudy').click();
  assert.equal(await page.locator('#am2StudyProgress').count(),0);
  await page.evaluate(()=>{year=2025;courseId='am2';number=2;showAnswer=false;renderStudy();sessionSelected=course().answers[number-1];gradeCurrentAnswer(true)});
  await page.locator('#viewDashboard').click();
  assert.equal(await rate('網羅率'),Math.round(1000/224)/10);
  assert.equal(await rate('学習定着率'),Math.round(300/224)/10);
  assert.match(await card.innerText(),/学習済み 1問／習得済み 0問／未学習 223問/);
  await page.locator('#viewStudy').click();
  assert.match(await page.locator('details[data-year="2025"] .am2YearProgress').innerText(),/1 \/ \d+問/);
  await page.reload();await page.locator('#viewDashboard').click();
  assert.equal(await rate('網羅率'),Math.round(1000/224)/10);
  assert.equal(await rate('学習定着率'),Math.round(300/224)/10);
  assert.deepEqual(errors,[]);console.log('STUDY_PROGRESS_PASS width='+width);await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
