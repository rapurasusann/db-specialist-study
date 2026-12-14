import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const root=process.env.TEST_ROOT||'http://127.0.0.1:8766/';
try {
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(root+'portal/');
  await page.locator('#recommendations a').first().waitFor();
  assert.match(await page.locator('#summary').innerText(),/250問/);
  assert.match(await page.locator('#summary').innerText(),/70問/);
  assert.equal(await page.locator('#qualification option[value="toeic-lr"]').isDisabled(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('#recommendations a').first().click();
  await page.locator('#randomSession').waitFor({state:'visible'});
  assert.match(await page.locator('#randomPosition').innerText(),/1 \/ 10/);
  assert.equal(new URL(page.url()).searchParams.has('studyAction'),false);
  await page.locator('#randomStop').click();
  await page.locator('header a[href="portal/"]').click();
  await page.locator('#resumeLink').waitFor({state:'visible'});
  await page.locator('#resumeLink').click();
  await page.waitForURL(url=>!url.searchParams.has('studyAction')&&!url.pathname.endsWith('/portal/'));
  await page.goto(root+'index.html?term=nf-1&studyAction=challenge');
  await page.locator('#termPractice').waitFor({state:'visible'});
  assert.equal(await page.locator('#termPractice').isVisible(),true);
  await page.goto(root+'index.html?studyAction=bad');
  await page.getByText('指定された学習を開始できません。学習方法を選んでください。',{exact:true}).waitFor();
  await page.goto(root+'portal/');
  await page.evaluate(()=>localStorage.setItem('db-study-progress-v1','broken'));
  await page.reload();
  await page.getByText('学習履歴を読み取れません。自由選択は利用できます。',{exact:true}).waitFor();
  assert.equal(await page.locator('#recommendations a').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS portal '+width);
  await context.close();
 }
} finally {await browser.close();}
