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
  await page.goto(root+'portal/toeic.html');
  await page.locator('#summary p').last().waitFor();
  assert.match(await page.locator('#summary').innerText(),/500問/);
  assert.match(await page.locator('#summary').innerText(),/150問/);
  await reach('#methods a');await noOverflow('dashboard');await shot('dashboard');
  for(const [file,label] of [['index.html','vocabulary'],['grammar.html','grammar'],['part5.html','part5']]){
   await page.goto(root+'qualifications/toeic/'+file);
   await page.locator('#study').waitFor({state:'visible'});
   for(const selector of ['#word','#options .option','#next','#prev','#grade','#word + .qs-report-button'])await reach(selector);
   assert.ok(await page.locator('#questions button').evaluateAll(buttons=>buttons.length>0&&buttons.every(button=>{
    const score=button.querySelector('small');if(!score)return false;
    const b=button.getBoundingClientRect(),s=score.getBoundingClientRect();
    return s.top>=b.top&&s.bottom<=b.bottom+0.5&&s.left>=b.left&&s.right<=b.right+0.5;
   })),width+' '+label+' mastery label overflows question button');
   await noOverflow(label);await shot(label);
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
  await noOverflow('challenge');await shot('challenge');
  await page.locator('#finish').click();
  assert.equal(await page.locator('#resultList > details').count(),30);
  assert.equal(await page.locator('#unansweredCount').textContent(),'30');
  await page.locator('#resultList > details > summary').first().click();
  await reach('#resultList > details .qs-report-button');await reach('#retryMissed');
  await noOverflow('results');await shot('result');
  assert.deepEqual(errors,[]);
  console.log('PASS final TOEIC display '+width+'x'+height+' dashboard/3 materials/challenge/results/report');
  await context.close();
 }
}finally{await browser.close();}
