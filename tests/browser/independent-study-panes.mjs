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
  await page.locator('#viewStudy').click();
  const list=page.locator('#studyQuestionList'),question=page.locator('#study .questionpane'),answer=page.locator('#study .studyAnswerScroll');
  const top=loc=>loc.evaluate(el=>el.scrollTop);
  const scroll=(loc,n)=>loc.evaluate((el,n)=>{el.scrollTop=n},n);
  const group=y=>list.locator('details[data-year="'+y+'"]');
  const pick=(y,n)=>group(y).locator('.qbtn').filter({hasText:new RegExp('^'+n+'$')});
  if(width===1440){
   assert.equal(await list.isVisible(),true);
   for(const pane of [list,question,answer])assert.match(await pane.evaluate(el=>getComputedStyle(el).overflowY),/auto|scroll/);
   await group(2017).locator('summary').click();
   await pick(2017,1).scrollIntoViewIfNeeded();
   const listBefore=await top(list);assert.ok(listBefore>0);
   const bounds=await question.boundingBox(),bodyBefore=await page.evaluate(()=>scrollY);
   await pick(2017,1).click();assert.match(await page.locator('#currentTitle').innerText(),/2017年度 午前Ⅱ・問1$/);
   assert.equal(await top(list),listBefore);assert.equal(await top(question),0);assert.equal(await top(answer),0);
   assert.equal(await page.evaluate(()=>scrollY),bodyBefore);assert.ok(Math.abs((await question.boundingBox()).y-bounds.y)<2);
   await page.locator('#reveal').click();
   // A short real question need not overflow. Add a test-only long-content fixture.
   await question.evaluate(el=>{const fixture=document.createElement('div');fixture.dataset.testOverflow='true';fixture.style.height='1600px';el.append(fixture)});
   assert.ok(await question.evaluate(el=>el.scrollHeight>el.clientHeight),'question fixture must overflow');
   await scroll(question,1000);const qTop=await top(question);assert.ok(qTop>0);
   assert.equal(await top(list),listBefore);assert.equal(await top(answer),0);
   const header=page.locator('#study .questionpane .pdfbar'),bar=page.locator('#study .answer .bottom');
   assert.ok(Math.abs((await header.boundingBox()).y-(await question.boundingBox()).y)<3);
   const grade=await page.locator('#grade').boundingBox(),navBefore=await bar.boundingBox();
   assert.ok(navBefore.y-grade.y<220,'navigation must be close to grading');await scroll(answer,1000);
   const after=await bar.boundingBox(),pane=await answer.boundingBox();assert.ok(after.y>=pane.y-2&&after.y<pane.y+pane.height);assert.equal(await top(question),qTop);
   await question.locator('[data-test-overflow]').evaluate(el=>el.remove());
   await page.locator('#next').click();assert.match(await page.locator('#currentTitle').innerText(),/2017年度 午前Ⅱ・問2$/);
   assert.equal(await top(question),0);assert.equal(await top(answer),0);assert.equal(await top(list),listBefore);
   await page.locator('#choices input[value="ア"]').check();await page.locator('#grade').click();
   assert.equal(await page.locator('#choices input[value="ア"]').isChecked(),true);
  }else{
   const toggle=page.locator('#studyListToggle');assert.equal(await list.isVisible(),false);
   await toggle.click();assert.equal(await list.isVisible(),true);
   await group(2017).locator('summary').click();await pick(2017,1).click();
   assert.equal(await list.isVisible(),false);assert.match(await page.locator('#currentTitle').innerText(),/2017年度 午前Ⅱ・問1$/);
   assert.equal(await page.locator('#mobileStudyControls').isVisible(),true);
   await page.locator('[data-mobile-choice="ア"]').click();await page.locator('#mobileStudyGrade').click();
   await page.locator('#mobileStudyNext').click();assert.match(await page.locator('#currentTitle').innerText(),/2017年度 午前Ⅱ・問2$/);
   await toggle.click();assert.equal(await list.isVisible(),true);
  }
  await page.locator('#viewDashboard').click();assert.equal(await page.locator('#coverageRows').isVisible(),true);
  assert.notEqual(await page.locator('body').evaluate(el=>getComputedStyle(el).overflowY),'hidden');
  assert.deepEqual(errors,[]);console.log('INDEPENDENT_PANES_PASS width='+width);await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
