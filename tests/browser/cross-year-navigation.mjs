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
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/');
  await page.locator('#coverageRows').waitFor({state:'visible'});
  await page.locator('#viewStudy').click();
  await page.locator('#year').selectOption('2025');
  await page.locator('#courses .course').filter({hasText:'午前Ⅱ'}).click();
  const prev=page.locator(width===390?'#mobileStudyPrev':'#previous'),next=page.locator(width===390?'#mobileStudyNext':'#next');
  const select=async n=>{const y=await page.locator('#year').inputValue();const am=await page.locator('#am2StudyScope').isVisible();await page.locator(am?'#questions .qbtn[data-year="'+y+'"]':'#questions .qbtn').filter({hasText:new RegExp('^'+n+'
  const verify=async(y,n)=>{
   assert.equal(await page.locator('#year').inputValue(),String(y));
   assert.match(await page.locator('#currentTitle').innerText(),new RegExp(y+'年度 午前Ⅱ・問'+n+'$'));
   if(width===390)assert.match(await page.locator('#mobileStudyQuestion').innerText(),new RegExp(y+'年度 午前Ⅱ 問'+n+'$'));
  };
  await verify(2025,1);assert.equal(await prev.isDisabled(),true);
  await select(25);assert.equal(await next.isEnabled(),true);
  const correct=await page.evaluate(()=>course().answers[24]);
  if(width===390)await page.locator('[data-mobile-choice="'+correct+'"]').click();
  else await page.locator('#choices input[value="'+correct+'"]').check();
  await next.click();await verify(2024,1);
  const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('db-study-progress-v1')));
  assert.equal(history['2025:am2:25'].correct,true);assert.equal(history['2025:am2:25'].attempts,1);
  assert.equal(history['2024:am2:1'],undefined);
  await prev.click();await verify(2025,25);
  await next.click();await verify(2024,1);
  await next.click();await verify(2024,2);
  await page.locator('#filter').selectOption('available');
  for(let y=2024;y>=2017;y--){
   await page.locator('#year').selectOption(String(y));await select(25);
   await next.click();await verify(y-1,1);
   await prev.click();await verify(y,25);
  }
  await page.locator('#year').selectOption('2016');await select(25);
  await verify(2016,25);assert.equal(await next.isDisabled(),true);
  await prev.click();await verify(2016,24);
  await page.locator('#year').selectOption('2025');
  await page.locator('#filter').selectOption('all');
  await page.locator('#courses .course').filter({hasText:'午前Ⅰ'}).click();
  await select(30);
  if(width===390)assert.equal(await next.isDisabled(),true);else await next.click();
  assert.match(await page.locator('#currentTitle').innerText(),/2025年度 午前Ⅰ・問30$/);
  assert.equal(await page.locator('#viewStepUp').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('CROSS_YEAR_NAVIGATION_PASS width='+width);
  await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
)}).click()};
  const verify=async(y,n)=>{
   assert.equal(await page.locator('#year').inputValue(),String(y));
   assert.match(await page.locator('#currentTitle').innerText(),new RegExp(y+'年度 午前Ⅱ・問'+n+'$'));
   if(width===390)assert.match(await page.locator('#mobileStudyQuestion').innerText(),new RegExp(y+'年度 午前Ⅱ 問'+n+'$'));
  };
  await verify(2025,1);assert.equal(await prev.isDisabled(),true);
  await select(25);assert.equal(await next.isEnabled(),true);
  const correct=await page.evaluate(()=>course().answers[24]);
  if(width===390)await page.locator('[data-mobile-choice="'+correct+'"]').click();
  else await page.locator('#choices input[value="'+correct+'"]').check();
  await next.click();await verify(2024,1);
  const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('db-study-progress-v1')));
  assert.equal(history['2025:am2:25'].correct,true);assert.equal(history['2025:am2:25'].attempts,1);
  assert.equal(history['2024:am2:1'],undefined);
  await prev.click();await verify(2025,25);
  await next.click();await verify(2024,1);
  await next.click();await verify(2024,2);
  await page.locator('#filter').selectOption('available');
  for(let y=2024;y>=2017;y--){
   await page.locator('#year').selectOption(String(y));await select(25);
   await next.click();await verify(y-1,1);
   await prev.click();await verify(y,25);
  }
  await page.locator('#year').selectOption('2016');await select(25);
  await verify(2016,25);assert.equal(await next.isDisabled(),true);
  await prev.click();await verify(2016,24);
  await page.locator('#year').selectOption('2025');
  await page.locator('#filter').selectOption('all');
  await page.locator('#courses .course').filter({hasText:'午前Ⅰ'}).click();
  await select(30);
  if(width===390)assert.equal(await next.isDisabled(),true);else await next.click();
  assert.match(await page.locator('#currentTitle').innerText(),/2025年度 午前Ⅰ・問30$/);
  assert.equal(await page.locator('#viewStepUp').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('CROSS_YEAR_NAVIGATION_PASS width='+width);
  await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
