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
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/');await page.locator('#coverageRows').waitFor({state:'visible'});await page.locator('#viewStudy').click();
  const openList=async()=>{if(width===390&&await page.locator('#studyListToggle').getAttribute('aria-expanded')==='false'){await page.locator('#studyListToggle').click();assert.equal(await page.locator('#studyListToggle').getAttribute('aria-expanded'),'true')}};
  await openList();
  const group=y=>page.locator('#questions details[data-year="'+y+'"]');
  const open=y=>group(y).evaluate(el=>el.open);
  const pick=(y,n)=>group(y).locator('.qbtn').filter({hasText:new RegExp('^'+n+'$')});
  assert.equal(await page.locator('#questions details').count(),10);
  assert.equal(await page.locator('#questions details[open]').count(),1);
  assert.equal(await open(2025),true);assert.equal(await pick(2024,1).isVisible(),false);
  await group(2024).locator('summary').click();assert.equal(await open(2024),true);
  assert.equal(await pick(2024,1).isVisible(),true);assert.equal(await open(2025),true);
  await group(2024).locator('summary').click();assert.equal(await open(2024),false);
  await pick(2025,25).click();
  await page.locator(width===390?'#mobileStudyNext':'#next').click();
  assert.equal(await open(2024),true);
  assert.match(await page.locator('#currentTitle').innerText(),/2024年度 午前Ⅱ・問1$/);
  await openList();await group(2025).locator('summary').click();assert.equal(await open(2025),false);
  await page.locator(width===390?'#mobileStudyNext':'#next').click();assert.equal(await open(2025),false);assert.equal(await open(2024),true);
  await page.locator('#filter').selectOption('unseen');assert.equal(await page.locator('#questions .qbtn').count(),250);
  assert.match(await group(2024).locator('summary').innerText(),/25問/);
  await page.locator('#am2StudyScope').selectOption('year');assert.equal(await page.locator('#questions details').count(),1);assert.equal(await open(2024),true);
  await page.locator('#filter').selectOption('review');assert.equal(await page.locator('#questions details').count(),0);
  assert.match(await page.locator('#am2FilterInfo').innerText(),/該当問題なし/);
  await page.locator('#filter').selectOption('all');await page.locator('#am2StudyScope').selectOption('all');
  await page.locator('#year').selectOption('2023');assert.equal(await open(2023),true);
  await page.locator('#year').selectOption('2025');
  await page.locator('#courses .course').filter({hasText:'午前Ⅰ'}).click();assert.equal(await page.locator('#questions details').count(),0);
  assert.deepEqual(errors,[]);console.log('YEAR_LIST_COLLAPSE_PASS width='+width);await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
