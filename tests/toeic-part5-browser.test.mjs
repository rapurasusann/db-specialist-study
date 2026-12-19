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


  const material=JSON.parse(await readFile(path.join(root,'data/qualifications/toeic/part5.json'),'utf8'));
  const byId=new Map(material.questions.map(q=>[q.questionId,q]));
  await page.goto('http://127.0.0.1:'+server.address().port+'/qualifications/toeic/index.html');
  await page.getByRole('link',{name:'Part 5演習',exact:true}).click();
  await page.locator('#study').waitFor({state:'visible'});
  assert.equal(await page.locator('#questions button').count(),150);
  assert.equal(await page.locator('#details').isVisible(),false);
  const report=page.locator('#word + .qs-report-button');
  const currentId=()=>page.locator('#questions button[aria-current=true]').getAttribute('data-question-id');
  await checkReport(page,report,await currentId(),'Part 5',{draft:true});
  await page.locator('#next').click();
  await checkReport(page,report,await currentId(),'Part 5',{empty:true});
  await page.locator('#prev').click();
  await page.locator('input[value='+material.questions[0].correctOptionId+']').check();
  await page.locator('#grade').click();
  assert.equal(await page.locator('#feedback').textContent(),'正解です。');
  assert.equal(await page.locator('#wrongReasons li').count(),3);
  await page.locator('#retry').click();assert.equal(await page.locator('#details').isVisible(),false);
  await page.locator('#next').click();await page.locator('#reveal').click();
  assert.match(await page.locator('#feedback').textContent(),/評価対象外/);
  await ensureStudyPanelOpen(page);await page.locator('#questions button').last().click();assert.equal(await page.locator('#word').textContent(),'第150問');
  await ensureStudyPanelOpen(page);await page.locator('#category').selectOption('grammar');assert.equal(await page.locator('#questions button').count(),50);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.getByRole('link',{name:'30問チャレンジ',exact:true}).click();
  await page.locator('#challenge').waitFor({state:'visible'});
  const getIds=()=>page.locator('#questions button').evaluateAll(bs=>bs.map(b=>b.dataset.questionId));
  const first=await getIds();assert.equal(first.length,30);assert.equal(new Set(first).size,30);
  assert.equal(await page.locator('#results').isVisible(),false);
  await checkReport(page,report,first[0],'Part 5',{draft:true});
  await page.locator('#next').click();
  await checkReport(page,report,first[1],'Part 5',{empty:true});
  await page.locator('#prev').click();
  assert.match(await page.locator('#weightStatus').textContent(),/優先/);
  await page.locator('input[value='+byId.get(first[0]).options.find(o=>o.optionId!==byId.get(first[0]).correctOptionId).optionId+']').check();
  await page.locator('#next').click();assert.equal(await page.locator('#word').textContent(),'第2問');
  await page.locator('input[value='+byId.get(first[1]).correctOptionId+']').check();
  await page.locator('#clear').click();assert.match(await page.locator('#count').textContent(),/^1 \/ 30/);
  await page.locator('#prev').click();assert.equal(await page.locator('input:checked').count(),1);
  await page.locator('#next').click();assert.equal(await page.locator('input:checked').count(),0);
  await page.locator('#next').click();
  for(let i=2;i<30;i++){
   await page.locator('input[value='+byId.get(first[i]).correctOptionId+']').check();
   if(i<29) await page.locator('#next').click();
  }
  assert.match(await page.locator('#count').textContent(),/^29 \/ 30/);
  await page.locator('#finish').click();
  const roundEvents=await page.evaluate(()=>JSON.parse(localStorage.getItem('qualification-study:toeic-lr:progress:v1')).events);
  assert.equal(roundEvents.length,30);assert.deepEqual(roundEvents.slice(1).map(e=>e.questionRef.questionId),first.filter((_,i)=>i!==1));
  assert.equal(await page.locator('#rate').textContent(),'93.3%');
  assert.equal(await page.locator('#resultList > details').first().locator('p').first().textContent(),'習熟度：'+(first[0]===material.questions[0].questionId?'15':'0')+'%（苦手）');
  assert.equal(await page.locator('#correctCount').textContent(),'28 / 30');
  assert.equal(await page.locator('#incorrectCount').textContent(),'1');
  assert.equal(await page.locator('#unansweredCount').textContent(),'1');
  assert.equal(await page.locator('#resultList > details').count(),30);
  assert.equal(await page.locator('#resultList > details[data-status=incorrect]').count(),1);
  assert.equal(await page.locator('#resultList > details[data-status=unanswered]').count(),1);
  await page.locator('#resultList > details[data-status=incorrect] > summary').click();
  assert.equal(await page.locator('#resultList > details[data-status=incorrect] > ul li').count(),3);
  await checkReport(page,page.locator('#resultList > details[data-status=incorrect] .qs-report-button'),first[0],'Part 5',{empty:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.locator('#retryMissed').click();
  const retry=await getIds();assert.deepEqual(retry,first.slice(0,2));assert.match(await page.locator('#count').textContent(),/^0 \/ 2/);
  for(let i=0;i<2;i++){
   await page.locator('input[value='+byId.get(retry[i]).correctOptionId+']').check();
   if(i===0)await page.locator('#next').click();
  }
  await page.locator('#finish').click();
  assert.equal(await page.locator('#rate').textContent(),'100.0%');
  await page.locator('#newRound').click();
  const next=await getIds();assert.equal(next.length,30);assert.equal(new Set(next).size,30);assert.ok(next.every(id=>!first.includes(id)));
  assert.equal(await page.locator('#results').isVisible(),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const history=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qualification-study:toeic-lr:progress:v1')).events);
  const events=await history();assert.equal(events.length,32);
  assert.ok(events.every(e=>e.questionRef.qualificationId==='toeic-lr'&&e.questionRef.materialId==='part5'&&e.answerSeen===false));
  assert.equal(new Set(events.map(e=>e.presentationId)).size,events.length);
  assert.equal(events.filter(e=>!e.correct).length,1);
  assert.equal(await page.evaluate(()=>localStorage.length),2);
  await page.reload();await page.locator('#challenge').waitFor({state:'visible'});
  assert.deepEqual(await history(),events);
  await page.getByRole('link',{name:'通常学習',exact:true}).click();
  await page.locator('#study').waitFor({state:'visible'});assert.equal(await page.locator('#questions button').count(),50);assert.equal(await page.locator('#category').inputValue(),'grammar');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  await page.close();console.log('PASS Part 5/challenge browser '+width);
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
