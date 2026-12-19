import {ensureStudyPanelOpen,closeStudyPanel} from './helpers/toeic-study-panel.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const root='http://127.0.0.1:8766/';
const output='test-artifacts/r2-final-display';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height] of [[1440,900],[1024,768],[768,1024],[390,844],[320,640]]){
  const context=await browser.newContext({viewport:{width,height}});
  await context.route('https://**/*',route=>route.abort());
  await context.route('**/src/core/registry.mjs',async route=>{
   const response=await route.fetch(),source=await response.text();
   assert.ok(source.includes("published:false,entry:'qualifications/toeic/index.html'"));
   await route.fulfill({response,body:source.replace("published:false,entry:'qualifications/toeic/index.html'","published:true,entry:'qualifications/toeic/index.html'")});
  });
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const noOverflow=async label=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+label+' horizontal overflow');
  const reach=async selector=>{
   const target=page.locator(selector).first();
   await target.waitFor({state:'visible'});
   await target.scrollIntoViewIfNeeded();
   assert.ok(await target.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom>0&&r.top<innerHeight;}),width+' '+selector+' unreachable');
  };
  const shot=async label=>{
   if(![1440,390].includes(width))return;
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:output+'/'+width+'-'+label+'.png',animations:'disabled'});
  };
  const notice=async label=>{
   const footer=page.locator('footer#toeicTrademarkNotice');
   assert.equal(await footer.count(),1);
   await reach('footer#toeicTrademarkNotice');
   assert.match(await footer.innerText(),/TOEIC® はETSの登録商標/);
   assert.match(await footer.innerText(),/ETSの承認・後援を受けておらず/);
   assert.match(await footer.locator('[lang=en]').innerText(),/not endorsed or approved by ETS/);
   assert.ok(await footer.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=14));
   await noOverflow(label+' trademark');
  };
  await page.goto(root+'portal/');
  assert.equal(await page.locator('.qualificationCard').count(),2);
  const card=page.locator('.qualificationCard').filter({hasText:'TOEIC®'});
  assert.equal(await card.count(),1);
  assert.match(await card.innerText(),/TOEIC® Listening & Reading Test 対策/);
  assert.ok(await card.locator('span').last().evaluate(e=>{const t=e.firstChild;const i=t.textContent.lastIndexOf('対策');if(i<0)return false;const a=document.createRange(),b=document.createRange();a.setStart(t,i);a.setEnd(t,i+1);b.setStart(t,i+1);b.setEnd(t,i+2);return Math.abs(a.getBoundingClientRect().top-b.getBoundingClientRect().top)<0.5;}),width+' split Japanese qualification label');
  await notice('portal');await shot('portal');
  await page.goto(root+'portal/toeic.html');
  await page.locator('#summary p').last().waitFor();
  assert.match(await page.locator('#summary').innerText(),/500問/);
  assert.match(await page.locator('#summary').innerText(),/150問/);
  await reach('#methods a');await notice('dashboard');await shot('dashboard');
  for(const [file,label] of [['index.html','vocabulary'],['grammar.html','grammar'],['part5.html','part5']]){
   await page.goto(root+'qualifications/toeic/'+file);
   await page.locator('#study').waitFor({state:'visible'});
   for(const selector of ['#word','#options .option','#next','#prev','#grade','#word + .qs-report-button'])await reach(selector);
   await ensureStudyPanelOpen(page);
   assert.ok(await page.locator('#questions button').evaluateAll(buttons=>buttons.length>0&&buttons.every(button=>{
    const score=button.querySelector('small');if(!score)return false;
    const b=button.getBoundingClientRect(),s=score.getBoundingClientRect();
    return s.top>=b.top&&s.bottom<=b.bottom+0.5&&s.left>=b.left&&s.right<=b.right+0.5;
   })),width+' '+label+' mastery label overflows question button');
   assert.match(await page.title(),/クオスタディ \| TOEIC® テスト対策/);
   assert.match(await page.locator('header').innerText(),/TOEIC® テスト対策/);
   await closeStudyPanel(page);
   await notice(label);await shot(label);
   if(label==='part5'){
    await page.locator('#word + .qs-report-button').click();
    const dialog=page.locator('dialog[open]');
    await dialog.waitFor();
    assert.ok(await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1}),width+' dialog overflow');
    assert.ok(await dialog.getByRole('button',{name:'送信'}).isDisabled());
    await shot('report');
    await dialog.getByRole('button',{name:'閉じる'}).click();
   }
  }
  await page.goto(root+'qualifications/toeic/part5-challenge.html');
  await page.locator('#challenge').waitFor({state:'visible'});
  for(const selector of ['#word','#options .option','#next','#finish'])await reach(selector);
  assert.match(await page.title(),/クオスタディ \| TOEIC® テスト対策/);
  assert.match(await page.locator('header').innerText(),/TOEIC® テスト対策/);
  await notice('challenge');await shot('challenge');
  await page.locator('#finish').click();
  assert.equal(await page.locator('#resultList > details').count(),30);
  assert.equal(await page.locator('#unansweredCount').textContent(),'30');
  await page.locator('#resultList > details > summary').first().click();
  await reach('#resultList > details .qs-report-button');await reach('#retryMissed');
  await notice('results');await shot('result');
  if([1440,390].includes(width)){await reach('footer#toeicTrademarkNotice');await page.screenshot({path:output+'/'+width+'-trademark-footer.png',animations:'disabled'});}
  assert.deepEqual(errors,[]);
  console.log('PASS final TOEIC display '+width+'x'+height+' portal/dashboard/3 materials/challenge/results/report/trademark');
  await context.close();
 }
}finally{await browser.close();}
