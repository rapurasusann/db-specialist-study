import {ensureStudyPanelOpen} from './helpers/toeic-study-panel.mjs';
import {checkReport} from './toeic-report-browser-helper.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
const server=createServer(async(req,res)=>{
 try{
  const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!p.startsWith(root))throw Error();
  const type={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'}[path.extname(p)];
  if(!type)throw Error();
  const data=await readFile(p);res.writeHead(200,{'Content-Type':type});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const external=[];await page.route('https://**/*',route=>{external.push(route.request().url());return route.abort();});

  await page.goto('http://127.0.0.1:'+server.address().port+'/qualifications/toeic/index.html');
  await page.getByRole('link',{name:'英文法',exact:true}).click();
  await page.locator('#study').waitFor({state:'visible'});
  assert.equal(await page.locator('#questions button').count(),100);
  assert.equal(await page.locator('#word').textContent(),'第1問');
  assert.equal(await page.locator('#details').isVisible(),false);
  const report=page.locator('#word + .qs-report-button');
  const currentId=()=>page.locator('#questions button[aria-current=true]').getAttribute('data-question-id');
  await checkReport(page,report,await currentId(),'英文法',{draft:true});
  await page.locator('#next').click();
  await checkReport(page,report,await currentId(),'英文法',{empty:true});
  await page.locator('#prev').click();
  assert.equal(await page.locator('#grade').isDisabled(),true);
  await page.getByRole('radio',{name:'politely',exact:true}).check();
  await page.locator('#grade').click();
  assert.equal(await page.locator('#feedback').textContent(),'正解です。');
  assert.match(await page.locator('#meaning').textContent(),/politely/);
  assert.equal(await page.locator('#wrongReasons li').count(),3);
  assert.equal(await page.locator('#grade').isDisabled(),true);
  await page.locator('#retry').click();
  assert.equal(await page.locator('#details').isVisible(),false);
  await page.getByRole('radio',{name:'polite',exact:true}).check();
  await page.locator('#grade').click();
  assert.equal(await page.locator('#feedback').textContent(),'不正解です。');
  assert.match(await page.locator('#mastery').textContent(),/15%（苦手）/);
  await page.locator('#next').click();
  assert.equal(await page.locator('#word').textContent(),'第2問');
  await page.locator('#reveal').click();
  assert.match(await page.locator('#feedback').textContent(),/評価対象外/);
  await ensureStudyPanelOpen(page);await page.locator('#questions button').last().click();
  assert.equal(await page.locator('#word').textContent(),'第100問');
  assert.equal(await page.locator('#next').isDisabled(),true);
  await ensureStudyPanelOpen(page);await page.locator('#category').selectOption('tense');
  assert.equal(await page.locator('#questions button').count(),10);
  assert.match(await page.locator('#example').textContent(),/every morning/);
  await page.locator('#next').click();
  assert.match(await page.locator('#example').textContent(),/yesterday/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const history=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qualification-study:toeic-lr:progress:v1')).events);
  const events=await history();assert.equal(events.length,2);
  assert.ok(events.every(e=>e.questionRef.qualificationId==='toeic-lr'&&e.questionRef.materialId==='grammar'&&e.answerSeen===false));
  assert.equal(new Set(events.map(e=>e.presentationId)).size,events.length);
  assert.equal(events.filter(e=>!e.correct).length,1);
  assert.equal(await page.evaluate(()=>localStorage.length),2);
  const before=await page.locator('#position').textContent();const filter=await page.locator('#category').inputValue();
  await page.reload();await page.locator('#study').waitFor({state:'visible'});
  assert.equal(await page.locator('#position').textContent(),before);assert.equal(await page.locator('#category').inputValue(),filter);
  assert.deepEqual(await history(),events);
  await ensureStudyPanelOpen(page);await page.locator('#category').selectOption('all');
  await ensureStudyPanelOpen(page);await page.locator('#masteryFilter').selectOption('weak');assert.equal(await page.locator('#questions button').count(),1);
  await ensureStudyPanelOpen(page);await page.locator('#masteryFilter').selectOption('unanswered');assert.equal(await page.locator('#questions button').count(),99);
  await page.getByRole('link',{name:'英単語・熟語',exact:true}).click();
  await page.locator('#study').waitFor({state:'visible'});
  assert.equal(await page.locator('#questions button').count(),500);
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  await page.close();console.log('PASS grammar browser '+width);
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
