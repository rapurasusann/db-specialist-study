import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root='http://127.0.0.1:8766/';
const materials=Object.fromEntries(await Promise.all(['vocabulary','grammar','part5'].map(async id=>[id,JSON.parse(await readFile(new URL('../data/qualifications/toeic/'+id+'.json',import.meta.url),'utf8')).questions])));
const key='qualification-study:toeic-lr:progress:v1',resumeKey='qualification-study:toeic-lr:resume:v1';
const browser=await chromium.launch({headless:true});
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.route('**/src/core/registry.mjs',async route=>{
   const response=await route.fetch(),source=await response.text();
   assert.ok(source.includes("published:false,entry:'qualifications/toeic/index.html'"));
   await route.fulfill({response,body:source.replace("published:false,entry:'qualifications/toeic/index.html'","published:true,entry:'qualifications/toeic/index.html'")});
  });
  await context.addInitScript(()=>{Math.random=()=>Number(sessionStorage.getItem('r20706-random')??'0');});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const base=root+'qualifications/toeic/';
  const progress=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)??'{"events":[]}').events,key);
  const resume=()=>page.evaluate(k=>localStorage.getItem(k),resumeKey);
  const selected=()=>page.locator('#questions button[aria-current=true]').getAttribute('data-question-id');
  const ids=()=>page.locator('#questions button').evaluateAll(bs=>bs.map(b=>b.dataset.questionId));
  const score=async expected=>assert.equal(await page.locator('#mastery').textContent(),'習熟度：'+expected);
  const answer=async(q,correct=true)=>page.locator('input[value='+ (correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId).optionId)+']').check();
  const grade=async(q,correct=true)=>{await answer(q,correct);await page.locator('#grade').click();};
  const noOverflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const q=materials.part5[0];
  await page.goto(base+'part5.html');await page.locator('#study').waitFor({state:'visible'});
  await page.evaluate(()=>localStorage.setItem('db-study-progress-v1','{}'));
  assert.equal(await selected(),q.questionId);await score('0%（未学習）');
  await page.locator('#reveal').click();assert.equal((await progress()).length,0);
  await page.locator('#retry').click();await grade(q);await score('30%（苦手）');
  assert.equal((await progress()).length,1);
  const normalResume=await resume();
  // With one 30%-mastery problem first, a ticket at 0.004 bypasses its lower
  // weight; equal weights would pick the first problem (0.004 < 1/150).
  await page.evaluate(()=>sessionStorage.setItem('r20706-random','0.004'));
  await page.goto(base+'part5-challenge.html');await page.locator('#challenge').waitFor({state:'visible'});
  assert.equal((await ids())[0],materials.part5[1].questionId);assert.equal((await progress()).length,1);
  await page.evaluate(()=>sessionStorage.setItem('r20706-random','0'));
  await page.reload();await page.locator('#challenge').waitFor({state:'visible'});
  assert.equal(await selected(),q.questionId);await score('30%（苦手）');
  assert.equal(new Set(await ids()).size,30);
  await answer(q);assert.equal((await progress()).length,1);
  await page.locator('#finish').click();assert.equal(await page.locator('#unansweredCount').textContent(),'29');
  assert.equal(await page.locator('#resultList details').first().locator('p').first().textContent(),'習熟度：51%（学習中）');
  const events=await progress();assert.equal(events.length,2);
  assert.deepEqual(events[1].questionRef,events[0].questionRef);
  assert.notEqual(events[0].presentationId,events[1].presentationId);
  assert.equal(await resume(),normalResume);
  await page.getByRole('link',{name:'通常学習',exact:true}).click();
  await page.locator('#study').waitFor({state:'visible'});assert.equal(await selected(),q.questionId);await score('51%（学習中）');
  await grade(q,false);await score('25.5%（苦手）');
  assert.equal((await progress()).length,3);await noOverflow();
  // Different materials cannot inherit a Part 5 score.
  for(const [url,id] of [['index.html','vocabulary'],['grammar.html','grammar']]){
   await page.goto(base+url);await page.locator('#study').waitFor({state:'visible'});
   await score('0%（未学習）');await grade(materials[id][0]);await score('30%（苦手）');
  }
  await page.goto(root+'portal/');await page.locator('.qualificationCard').filter({hasText:'TOEIC'}).click();
  await page.locator('#summary p').last().waitFor();
  const summary=await page.locator('#summary').innerText();
  assert.match(summary,/Part 5：150問／網羅率 0\.7%／定着率 0\.2%/);
  assert.match(summary,/英単語・熟語：500問／網羅率 0\.2%／定着率 0\.1%/);
  assert.match(summary,/英文法：100問／網羅率 1%／定着率 0\.3%/);
  const beforeReview=await resume();
  const link=page.locator('#recommendations a').filter({hasText:'Part 5：復習'});
  assert.match(await link.innerText(),/150問中 20問/);await link.click();
  await page.locator('#study').waitFor({state:'visible'});
  assert.equal(await page.locator('#masteryFilter').inputValue(),'review');
  const cohort=await ids();assert.equal(cohort.length,20);assert.equal(new Set(cohort).size,20);assert.equal(cohort[0],q.questionId);
  await score('25.5%（苦手）');
  await grade(q,false);await score('12.8%（苦手）');assert.deepEqual(await ids(),cohort);assert.equal(await resume(),beforeReview);
  await noOverflow();
  const ledger=await progress();assert.equal(ledger.length,6);
  assert.equal(new Set(ledger.map(e=>e.presentationId)).size,6);
  assert.equal(ledger.filter(e=>e.questionRef.materialId==='part5').length,4);
  // Reload must not duplicate grades, and DB records must remain untouched.
  await page.goto(root+'portal/');await page.locator('.qualificationCard').filter({hasText:'データベーススペシャリスト'}).click();
  await page.locator('#coverageRows').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('db-study-progress-v1')),'{}');
  assert.deepEqual(await progress(),ledger);
  assert.deepEqual(errors,[]);await context.close();
  console.log('PASS TOEIC R2-07 cross-mode mastery and recommendation '+width);
 }
}finally{await browser.close();}
