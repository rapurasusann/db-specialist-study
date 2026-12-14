import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const root=process.env.TEST_ROOT||'http://127.0.0.1:8766/';
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(root+'index.html?studyAction=past');
  const check=async(anchor)=>{
   const button=page.locator(anchor+' + .qs-report-button');
   await button.waitFor({state:'visible'});
   const history=page.locator(anchor+' + .qs-report-button + details');
   await history.locator('summary').click();
   assert.match(await history.innerText(),/初期版/);
   await button.click();
   const dialog=page.locator('dialog[open]');
   await dialog.waitFor();
   assert.equal(await dialog.getByRole('button',{name:'送信'}).isDisabled(),true);
   await dialog.locator('textarea').fill('試験入力');
   await dialog.getByRole('button',{name:'閉じる'}).click();
   await button.click();
   assert.equal(await dialog.locator('textarea').inputValue(),'試験入力');
   await dialog.getByRole('button',{name:'閉じる'}).click();
  };
  await check('#currentTitle');
  await page.locator('#viewTerms').click();
  await check('#termPrompt');
  await page.locator('#viewQuiz25').click();
  await check('#quiz25Title');
  await page.locator('#viewDashboard').click();
  await page.locator('#randomStart').click();
  await page.locator('#randomSession').waitFor({state:'visible'});
  const term=await page.locator('#termPractice').isVisible();
  await check(term?'#termPrompt':'#currentTitle');
  assert.deepEqual(errors,[]);
  console.log('PASS learning report '+width);
  await page.close();
 }
}finally{await browser.close();}
