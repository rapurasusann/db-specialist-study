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
  await page.goto('http://127.0.0.1:'+server.address().port+'/qualifications/toeic/index.html');
  await page.locator('#study').waitFor({state:'visible'});
  assert.equal(await page.locator('#questions button').count(),500);
  assert.equal(await page.locator('#word').textContent(),'agenda');
  assert.equal(await page.locator('#details').isVisible(),false);
  assert.equal(await page.locator('#grade').isDisabled(),true);
  await page.locator('input[value=o1]').check();await page.locator('#grade').click();
  assert.equal(await page.locator('#feedback').textContent(),'正解です。');
  assert.match(await page.locator('#mastery').textContent(),/30%（苦手）/);
  assert.equal(await page.locator('#details').isVisible(),true);
  assert.equal(await page.locator('#grade').isDisabled(),true);
  await page.locator('#retry').click();assert.equal(await page.locator('#details').isVisible(),false);
  await page.locator('#next').click();assert.equal(await page.locator('#word').textContent(),'minutes');
  await page.locator('#reveal').click();assert.match(await page.locator('#feedback').textContent(),/評価対象外/);
  await page.locator('#questions button').last().click();
  assert.equal(await page.locator('#word').textContent(),"in stock");
  await page.locator('#category').selectOption('finance');
  assert.equal(await page.locator('#questions button').count(),52);
  assert.equal(await page.locator('#word').textContent(),'invoice');
  await page.locator('input[value=o2]').check();await page.locator('#grade').click();
  assert.equal(await page.locator('#feedback').textContent(),'不正解です。');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const history=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qualification-study:toeic-lr:progress:v1')).events);
  const events=await history();assert.equal(events.length,2);
  assert.ok(events.every(e=>e.questionRef.qualificationId==='toeic-lr'&&e.questionRef.materialId==='vocabulary'&&e.answerSeen===false));
  assert.equal(new Set(events.map(e=>e.presentationId)).size,events.length);
  assert.equal(events.filter(e=>!e.correct).length,1);
  assert.equal(await page.evaluate(()=>localStorage.length),2);
  const before=await page.locator('#position').textContent();const filter=await page.locator('#category').inputValue();
  await page.reload();await page.locator('#study').waitFor({state:'visible'});
  assert.equal(await page.locator('#position').textContent(),before);assert.equal(await page.locator('#category').inputValue(),filter);
  assert.deepEqual(await history(),events);
  await page.locator('#category').selectOption('all');
  await page.locator('#masteryFilter').selectOption('weak');
  assert.equal(await page.locator('#questions button').count(),2);
  assert.equal(await page.locator('#questions button').first().getAttribute('data-question-id'),'v-0001');
  await page.locator('#masteryFilter').selectOption('initial');
  assert.equal(await page.locator('#questions button').count(),10);
  const ids=await page.locator('#questions button').evaluateAll(bs=>bs.map(b=>b.dataset.questionId));
  assert.equal(new Set(ids).size,10);assert.ok(!ids.includes('v-0001'));
  await page.locator('#masteryFilter').selectOption('review');
  assert.equal(await page.locator('#questions button').count(),20);
  assert.equal(await page.locator('#questions button').first().getAttribute('data-question-id'),events.find(e=>!e.correct).questionRef.questionId);
  await page.locator('#masteryFilter').selectOption('mastered');assert.equal(await page.locator('#questions button').count(),0);assert.equal(await page.locator('#grade').isDisabled(),true);
  await page.locator('#masteryFilter').selectOption('all');
  await page.evaluate(()=>localStorage.setItem('qualification-study:toeic-lr:progress:v1','{'));
  await page.locator('#category').selectOption('all');await page.locator('input[value=o1]').check();await page.locator('#grade').click();
  assert.equal(await page.locator('[data-history-warning]').isVisible(),true);
  assert.match(await page.locator('#mastery').textContent(),/取得不可/);
  assert.equal(await page.locator('#feedback').textContent(),'正解です。');
  assert.equal(await page.evaluate(()=>localStorage.getItem('qualification-study:toeic-lr:progress:v1')),'{');
  assert.deepEqual(errors,[]);
  await page.close();console.log('PASS vocabulary browser '+width);
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
