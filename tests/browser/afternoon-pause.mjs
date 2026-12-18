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
try {
 browser=await chromium.launch({headless:true});
 for(const width of [1440,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const seed={'db-study-progress-v1':{'2025:pm1:1':{level:'mastered',written:'preserve'},'2025:pm2:1':{level:'review'},'2025:am2:1':{level:'mastered',attempts:2,correct:true}},'db-study-step-up-v1':{'sample-paused-id':{status:'mastered'}},'db-study-terms-v1':{'con-immediate':{attempts:2,correct:true,streak:2}}};
  await ctx.addInitScript(seed=>{if(!sessionStorage.getItem('seeded')){for(const [k,v] of Object.entries(seed))localStorage.setItem(k,JSON.stringify(v));sessionStorage.setItem('seeded','1')}},seed);
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/');
  await page.locator('#coverageRows').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.getElementById('viewQuiz25').disabled&&!document.getElementById('viewTerms').disabled);
  assert.equal(await page.locator('#viewStepUp').isVisible(),false);
  assert.equal(await page.locator('#viewStepUp').isDisabled(),true);
  assert.equal(await page.locator('#stepUpPractice').count(),0);
  assert.equal(await page.evaluate(()=>window.DBStudyOpenStep('sample-paused-id')),false);
  assert.deepEqual(await page.locator('#randomGroups input').evaluateAll(xs=>xs.map(x=>x.value)),['am1','am2','term']);
  assert.equal(await page.locator('#coverageRows > div').count(),3);
  assert.match(await page.locator('#coverageRows').innerText(),/全224問/);
  assert.match(await page.locator('#coverageRows').innerText(),/全70問/);
  assert.doesNotMatch(await page.locator('#coursebars').innerText(),/午後/);
  await page.locator('#year').selectOption('2025');
  assert.match(await page.locator('#studied').innerText(),/1\s*\/\s*55/);
  const openList=async()=>{if(width===390&&await page.locator('#studyListToggle').getAttribute('aria-expanded')==='false'){await page.locator('#studyListToggle').click();assert.equal(await page.locator('#studyListToggle').getAttribute('aria-expanded'),'true')}};
  await page.locator('#viewStudy').click();await openList();
  assert.doesNotMatch(await page.locator('#courses').innerText(),/午後/);
  await page.locator('#courses .course').filter({hasText:'午前Ⅱ'}).click();
  await page.locator('#questions .qbtn[data-year="2025"]').filter({hasText:/^8$/}).click();
  assert.match(await page.locator('#currentTitle').innerText(),/午前Ⅱ/);
  assert.equal(await page.locator('#study').isVisible(),true);
  await page.locator('#viewTerms').click();
  await page.locator('#termPractice').waitFor({state:'visible'});
  assert.equal(await page.locator('#termItems button').count()>0,true);
  await page.locator('#viewQuiz25').click();
  await page.locator('#quiz25Screen').waitFor({state:'visible'});
  assert.equal(await page.locator('#quiz25Jump button').count(),25);
  await page.locator('#viewDashboard').click();
  await page.locator('#randomMode').selectOption('all');
  await page.locator('#randomCount').selectOption('10');
  await page.locator('#randomStart').click();
  for(let i=0;i<10;i++){
   assert.match(await page.locator('#randomTarget').innerText(),/午前Ⅰ|午前Ⅱ|用語：/);
   assert.equal(await page.locator('#stepUpPractice').count(),0);
   if(i<9)await page.locator('#randomNext').click();
  }
  await page.locator('#randomStop').click();
  await page.reload();
  await page.locator('#coverageRows').waitFor({state:'visible'});
  for(const [k,v] of Object.entries(seed))assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),v);
  assert.deepEqual(errors,[]);
  console.log('AFTERNOON_PAUSE_PASS width='+width);
  await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
