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
 for(const [width,height] of [[1440,900],[1024,768],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.stack);console.error('PAGE_ERROR',e.stack)});
  await page.goto(origin+'/');try{await page.locator('#coverageRows').waitFor({state:'attached',timeout:10000});await page.locator('#viewDashboard').click();await page.locator('#coverageRows').waitFor({state:'visible',timeout:10000});}catch(e){console.error('INITIALIZATION',errors,await page.locator('body').innerText().then(s=>s.slice(0,1000)));throw e;}
  await page.locator('#viewStudy').click();
  assert.equal(await page.locator('#am2StudyProgress').count(),0);
  assert.ok(await page.locator('#currentTitle').isVisible());
  assert.ok(!(await page.locator('#topic').textContent()).includes('原本の開始ページに自動移動'));
  assert.ok(await page.locator('#questions .am2YearProgress').count()>0);
  const list=page.locator('#studyQuestionList'),question=page.locator('#study .questionpane'),answer=page.locator('#study .answer');
  const css=(loc,key)=>loc.evaluate((el,key)=>getComputedStyle(el)[key],key);
  if(width>920){
   const l=await list.boundingBox(),q=await question.boundingBox(),a=await answer.boundingBox(),gap=12;
   assert.ok(Math.abs(q.x-l.x-l.width-(14+(width>=1200?16:12)+1))<2,'left gutter');
   assert.ok(Math.abs(a.x-q.x-q.width-gap)<2,'right gutter');
   assert.equal(await css(page.locator('main'),'maxWidth'),'1320px');
   assert.ok(Math.abs(l.width-(width>=1200?270:220))<2,'list width');
   assert.ok(Math.abs(l.x-((width-Math.min(width,1320))/2+18))<2,'outer gutter');
   assert.equal(await css(list,'paddingLeft'),'16px');
   assert.equal(await css(page.locator('#study>div>section'),'borderTopWidth'),'1px');
   assert.ok(q.height>180&&a.height>180,'usable pane height');
   assert.ok(a.x+a.width<=width);
  }else{
   assert.equal(await list.isVisible(),false);
   await page.locator('#studyListToggle').click();assert.equal(await list.isVisible(),true);
   assert.equal(await css(list,'paddingLeft'),'12px');
   assert.equal(await page.locator('#mobileStudyControls').isVisible(),true);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await page.locator('#viewDashboard').click();
  assert.ok(await page.locator('#coverageRows').isVisible());
  assert.deepEqual(errors,[]);console.log('VISUAL_SPACING_PASS '+width+'x'+height);await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
