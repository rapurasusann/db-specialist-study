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
  await page.locator('.qualificationCard').first().waitFor();
  assert.equal(await page.locator('.qualificationCard').count(),2);
  await page.evaluate(()=>localStorage.setItem('db-study-progress-v1','{}'));
  await page.locator('.qualificationCard').filter({hasText:'TOEIC'}).click();
  await page.locator('#methods a').filter({hasText:'30問チャレンジ'}).waitFor();
  assert.match(await page.locator('#summary').innerText(),/500問/);
  await page.locator('#recommendations a').filter({hasText:'英単語・熟語'}).click();
  await page.locator('#study').waitFor({state:'visible'});
  assert.equal(await page.locator('#masteryFilter').inputValue(),'initial');assert.equal(await page.locator('#questions button').count(),10);
  await page.goto('http://127.0.0.1:8766/portal/toeic.html');
  await page.reload();await page.locator('#methods a').filter({hasText:'30問チャレンジ'}).waitFor();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('qualification-study-portal-v1')).lastQualificationId),'toeic-lr');
  await page.locator('#methods a').filter({hasText:'英単語・熟語'}).click();
  await page.locator('#study').waitFor({state:'visible'});
  await page.goto('http://127.0.0.1:8766/portal/');
  await page.locator('.qualificationCard').filter({hasText:'TOEIC'}).click();
  await page.locator('#resumeLink').waitFor({state:'visible'});
  const resume=await page.evaluate(()=>localStorage.getItem('qualification-study:toeic-lr:resume:v1'));
  assert.ok(resume);
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#exportDb').click();
  const download=await downloadPromise;
  const stream=await download.createReadStream(),chunks=[];
  for await(const chunk of stream)chunks.push(chunk);
  const backup=JSON.parse(Buffer.concat(chunks).toString());
  assert.deepEqual(Object.keys(backup.qualifications),['toeic-lr']);
  assert.deepEqual(backup.qualifications['toeic-lr']['qualification-study:toeic-lr:resume:v1'],JSON.parse(resume));
  await page.evaluate(()=>localStorage.removeItem('qualification-study:toeic-lr:resume:v1'));
  await page.locator('#backupFile').setInputFiles({name:'toeic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await page.waitForFunction(()=>!document.getElementById('applyBackup').disabled);
  page.once('dialog',d=>d.accept());
  await page.locator('#applyBackup').click();
  await page.getByText('復元しました。',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('qualification-study:toeic-lr:resume:v1')),resume);
  await page.goto('http://127.0.0.1:8766/portal/');
  await page.locator('.qualificationCard').filter({hasText:'データベーススペシャリスト'}).click();
  await page.locator('#coverageRows').waitFor({state:'visible'});
  await page.locator('header a[href="portal/db-specialist.html"]').click();
  await page.locator('#methods a').filter({hasText:'25問チャレンジ'}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('db-study-progress-v1')),'{}');
  assert.equal(await page.evaluate(()=>localStorage.getItem('qualification-study:toeic-lr:resume:v1')),resume);
  assert.deepEqual(errors,[]);await context.close();
 }
}finally{await browser.close();}
