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
  const ctx=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/');await page.locator('#coverageRows').waitFor({state:'visible'});
  const menu=page.locator('#studyMenu'),year=menu.locator('.studyMenuYear');
  const buttons=['viewDashboard','viewStudy','viewQuiz25','viewTerms'];
  for(const id of buttons){await page.locator('#'+id).waitFor({state:'visible'});assert.equal(await page.locator('#'+id).isEnabled(),true)}
  assert.equal(await page.locator('#viewDashboard').innerText(),'学習状況');
  assert.equal(await menu.locator('#viewStepUp').isVisible(),false);
  assert.equal(await menu.locator('#syncControls').isVisible(),false);
  assert.equal(await menu.locator('.muted.separate').count(),0);
  if(width===390){
   const boxes=await Promise.all(buttons.map(id=>page.locator('#'+id).boundingBox()));
   assert.ok(Math.abs(boxes[0].y-boxes[1].y)<2);assert.ok(Math.abs(boxes[2].y-boxes[3].y)<2);
   assert.ok(boxes[2].y>boxes[0].y);assert.ok(boxes.every(b=>b.x>=0&&b.x+b.width<=width+1));
  }
  for(const [id,target,showYear] of [['viewStudy','#study',true],['viewQuiz25','#quiz25Screen',false],['viewTerms','#termPractice',false],['viewDashboard','#dashboard',true],['viewStudy','#study',true]]){
   await page.locator('#'+id).click();await page.locator(target).waitFor({state:'visible'});
   assert.equal(await year.isVisible(),showYear,id+' year visibility');
   assert.equal(await page.locator('#'+id).evaluate(e=>e.classList.contains('primary')),true,id+' active state');
   assert.equal(await menu.locator('.studyMenuNav > button.primary:not([hidden])').count(),1);
   for(const other of ['#study','#quiz25Screen','#termPractice','#dashboard'].filter(x=>x!==target))assert.equal(await page.locator(other).isVisible(),false,id+' '+other);
  }
  if(width===1440){
   for(const sel of ['#studyQuestionList','#study .questionpane','#study .studyAnswerScroll'])assert.match(await page.locator(sel).evaluate(e=>getComputedStyle(e).overflowY),/auto|scroll/);
   assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).overflowY),'hidden');
  }else assert.equal(await page.locator('#mobileStudyControls').isVisible(),true);
  assert.deepEqual(errors,[]);console.log('STUDY_MENU_PASS width='+width);await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
