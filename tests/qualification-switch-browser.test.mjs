import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.route('**/src/core/registry.mjs',async route=>{
   const response=await route.fetch();const original=await response.text();
   assert.ok(original.includes("published:false,entry:'qualifications/toeic/index.html'"));
   await route.fulfill({response,body:original.replace("published:false,entry:'qualifications/toeic/index.html'","published:true,entry:'qualifications/toeic/index.html'")});
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8766/portal/');
  await page.locator('#methods a').first().waitFor();
  await page.evaluate(()=>localStorage.setItem('db-study-progress-v1','{}'));
  await page.locator('#qualification').selectOption('toeic-lr');
  await page.locator('#methods a').filter({hasText:'30問チャレンジ'}).waitFor();
  assert.match(await page.locator('#summary').innerText(),/500問/);
  await page.reload();await page.locator('#methods a').filter({hasText:'30問チャレンジ'}).waitFor();
  assert.equal(await page.locator('#qualification').inputValue(),'toeic-lr');
  await page.locator('#methods a').filter({hasText:'英単語・熟語'}).click();
  await page.locator('#study').waitFor({state:'visible'});
  await page.goto('http://127.0.0.1:8766/portal/');
  await page.locator('#resumeLink').waitFor({state:'visible'});
  const resume=await page.evaluate(()=>localStorage.getItem('qualification-study:toeic-lr:resume:v1'));
  assert.ok(resume);
  await page.locator('#qualification').selectOption('db-specialist');
  await page.locator('#methods a').filter({hasText:'25問チャレンジ'}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('db-study-progress-v1')),'{}');
  assert.equal(await page.evaluate(()=>localStorage.getItem('qualification-study:toeic-lr:resume:v1')),resume);
  assert.deepEqual(errors,[]);await context.close();
 }
}finally{await browser.close();}
