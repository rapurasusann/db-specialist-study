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
   assert.equal(await dialog.getAttribute('aria-labelledby'),'qs-report-title');
   assert.equal(await dialog.locator('.qs-report-target').isVisible(),true);
   assert.equal(await dialog.locator('select').isVisible(),true);
   assert.equal(await dialog.locator('.qs-report-status').getAttribute('data-state'),'unavailable');
   assert.equal(await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1}),true);
   const privacy=dialog.getByRole('link',{name:'プライバシー通知（別タブ）'});
   assert.equal(await privacy.getAttribute('href'),new URL('privacy.html',root).href);
   assert.equal(await privacy.getAttribute('target'),'_blank');
   assert.equal(await dialog.getByRole('button',{name:'送信'}).isDisabled(),true);
   await dialog.locator('textarea').fill('試験入力');
   await dialog.getByRole('button',{name:'閉じる'}).click();
   await button.click();
   assert.equal(await dialog.locator('textarea').inputValue(),'試験入力');
   await dialog.getByRole('button',{name:'閉じる'}).click();
  };
  await check('#currentTitle');
  if(width===390)await page.locator('#studyListToggle').click();
  await page.locator('#courses button').filter({hasText:'午前Ⅱ'}).click();
  await page.locator('#am2StudyScope').selectOption('all');
  await page.locator('#filter').selectOption('all');
  assert.equal(await page.locator('#questions details[data-year]').count(),10);
  assert.equal(await page.locator('#questions .qbtn').count(),250);
  assert.equal(await page.locator('#questions [aria-current=true]').count(),1);
  assert.equal(await page.locator('#questions .am2YearProgress .progress').count(),10);
  await page.locator('#am2StudyScope').selectOption('year');
  assert.equal(await page.locator('#questions .qbtn').count(),25);
  await page.locator('#am2StudyScope').selectOption('all');
  if(width===390&&await page.locator('#studyListToggle').getAttribute('aria-expanded')==='true')await page.locator('#studyListToggle').click();
  const choices=page.locator('#questionText .optionText[data-choice]');
  await choices.first().waitFor({state:'visible'});
  await choices.first().click();
  assert.equal(await choices.first().getAttribute('aria-pressed'),'true');
  await choices.first().press('Enter');
  assert.equal(await choices.first().getAttribute('aria-pressed'),'false');
  const radio=page.locator('#choices input').first();
  if(width===1440){
   await radio.check();
   assert.equal(await page.locator('#choices input:checked').count(),1);
   await page.locator('#grade').click();
   assert.match(await page.locator('#gradeResult').innerText(),/正解|不正解/);
   await page.locator('#reveal').click();
   assert.equal(await page.locator('#solution').isVisible(),true);
   await page.locator('#reveal').click();
   assert.equal(await page.locator('#solution').isHidden(),true);
   assert.equal(await page.locator('#study .levels').isHidden(),true);
   assert.match(await page.locator('#automaticMastery').innerText(),/習熟度：\d+\.\d%/);
   assert.equal(await page.locator('#study .answer>.bottom').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),true);
  }
  await page.locator('#viewTerms').click();
  await check('#termPrompt');
  assert.match(await page.locator('#termMetrics').innerText(),/70問/);
  assert.equal(await page.locator('#termChoices .termChoice').count(),4);
  const termRecords=()=>page.evaluate(()=>localStorage.getItem('db-study-terms-v1'));
  const before=await termRecords();
  await page.locator('#termReveal').click();
  assert.equal(await page.locator('#termFeedback').isVisible(),true);
  assert.equal(await termRecords(),before);
  await page.locator('#termReset').click();
  assert.equal(await page.locator('#termFeedback').isHidden(),true);
  await page.locator('#termChoices .termChoice button').first().click();
  assert.match(await page.locator('#termFeedback').innerText(),/正解|不正解/);
  assert.notEqual(await termRecords(),before);
  assert.equal(await page.locator('#termItems [aria-current=true]').count(),1);
  if(width===1440){
   const b=await page.locator('#termPractice .termPracticeQuestion').boundingBox();
   console.log('UX-STU-06 HEIGHT '+JSON.stringify(b));
   assert.ok(b.height>=900*.60);
   assert.ok(b.y+b.height<=901);
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('#viewQuiz25').click();
  await check('#quiz25Title');
  assert.equal(await page.locator('#quiz25Jump button').count(),25);
  assert.equal(await page.locator('#quiz25Jump [aria-current=true]').textContent(),'1');
  assert.equal(await page.locator('.quiz25Meter').getAttribute('aria-valuenow'),'0');
  if(width===1440){
   const b=await page.locator('#quiz25Screen .questionpane').boundingBox();
   console.log('UX-STU-05 HEIGHT '+JSON.stringify(b));
   assert.ok(b.height>=900*.72);
   assert.ok(b.y+b.height<=901);
   assert.ok(await page.locator('#quiz25Next').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1));
  }
  const next=width===390?'#quiz25MobileNext':'#quiz25Next';
  await page.locator(next).click();
  assert.equal(await page.locator('#quiz25Jump [aria-current=true]').textContent(),'2');
  assert.equal(await page.locator('.quiz25Meter').getAttribute('aria-valuenow'),'0');
  if(width===1440){
   await page.locator('#quiz25Jump button').last().click();
   await page.locator('#quiz25Next').click();
   assert.match(await page.locator('#quiz25Score').innerText(),/0%/);
   assert.match(await page.locator('#quiz25ResultDetail').innerText(),/未回答 25問/);
   await page.locator('#quiz25Retry').click();
   assert.equal(await page.locator('#quiz25Jump button').count(),25);
  }
  await page.locator('#viewDashboard').click();
  await page.locator('#coverageRows .coverage-card').first().waitFor({state:'visible'});
  const coverage=page.locator('#coverageRows .coverage-card');
  assert.equal(await coverage.count(),2);
  assert.match(await coverage.nth(0).innerText(),/午前Ⅱ\s*全250問/);
  assert.match(await coverage.nth(1).innerText(),/用語理解\s*全70問/);
  for(const card of await coverage.all()){
   assert.equal(await card.locator('[role=progressbar]').count(),2);
   for(const bar of await card.locator('[role=progressbar]').all()){
    const value=Number(await bar.getAttribute('aria-valuenow'));
    assert.ok(value>=0&&value<=100);
   }
   assert.equal(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('#randomStart').click();
  await page.locator('#randomSession').waitFor({state:'visible'});
  const term=await page.locator('#termPractice').isVisible();
  await check(term?'#termPrompt':'#currentTitle');
  await page.goto(root+'privacy.html');
  await page.getByRole('heading',{name:'プライバシー通知',exact:true}).waitFor();
  assert.match(await page.locator('main').innerText(),/問題報告（任意）/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);
  console.log('PASS learning report '+width);
  await page.close();
 }
 // Automatic mastery: independent grading, aliases, reveal and persistence.
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(root+'index.html?studyAction=past');
  await page.locator('#automaticMastery').waitFor({state:'visible'});
  const open=async(y,n)=>{await page.evaluate(({y,n})=>{year=y;courseId='am2';number=n;showAnswer=false;renderStudy();},{y,n});};
  const grade=async(correct)=>{await page.evaluate(correct=>{const a=course().answers[number-1];sessionSelected=correct?a:['ア','イ','ウ','エ'].find(x=>x!==a);gradeCurrentAnswer(true);},correct);};
  const score=async(v)=>assert.match(await page.locator('#automaticMastery').innerText(),new RegExp('習熟度：'+v.replace('.','\\.')+'%'));
  await open(2025,2);await score('0.0');await grade(true);await score('30.0');
  await grade(false);await grade(true);await score('30.0');
  await open(2023,3);await score('30.0');await grade(true);await score('51.0');
  await open(2025,2);await page.evaluate(()=>document.getElementById('reveal').click());await grade(true);await score('51.0');
  await page.reload();await page.locator('#viewStudy').click();await open(2025,2);await score('51.0');await grade(false);await score('25.5');
  assert.equal(await page.locator('#study .levels').isHidden(),true);
  assert.deepEqual(errors,[]);console.log('PASS automatic mastery '+width);await page.close();
 }
 // Measure the real scrollable question pane, excluding its sticky toolbar.
 for(const height of [768,900,1080]){
  const page=await browser.newPage({viewport:{width:1440,height}});
  await page.goto(root+'index.html?studyAction=past');
  await page.locator('#currentTitle + .qs-report-button').waitFor({state:'visible'});
  await page.locator('#study .questionpane').waitFor({state:'visible'});
  await page.evaluate(()=>document.fonts.ready);
  const m=await page.evaluate(()=>{const p=document.querySelector('#study .questionpane');const bar=p.querySelector('.pdfbar');const b=p.getBoundingClientRect();return {viewport:innerHeight,pane:b.height,content:b.height-bar.getBoundingClientRect().height,bottom:b.bottom,overflow:document.documentElement.scrollWidth>innerWidth};});
  console.log('UX-STU-01 HEIGHT '+JSON.stringify(m));
  assert.equal(m.overflow,false);
  assert.ok(m.bottom<=height+1,'question pane exceeds viewport');
  assert.ok(m.pane/height>=0.80,'question pane below 80%: '+JSON.stringify(m));
  await page.close();
 }
 // Intermediate and narrow viewport checks: all learning modes remain reachable.
 for(const [width,height] of [[1280,720],[1024,600],[768,1024],[320,640]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(root+'index.html?studyAction=past');
  await page.locator('#currentTitle + .qs-report-button').waitFor({state:'visible'});
  for(const [nav,pane] of [['#viewStudy','#study .questionpane'],['#viewTerms','#termPractice .termPracticeQuestion'],['#viewQuiz25','#quiz25Screen .questionpane']]){
   await page.locator(nav).click();
   await page.locator(pane).waitFor({state:'visible'});
   const bounds=await page.locator(pane).boundingBox();
   assert.ok(bounds.width>0&&bounds.height>0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,nav+' horizontal overflow '+width);
   if(width>=921){assert.ok(bounds.y+bounds.height<=height+1,nav+' pane outside viewport');assert.ok(bounds.height>=height*.45,nav+' pane too short');}
   console.log('UX-STU-08 '+width+'x'+height+' '+nav+' '+JSON.stringify(bounds));
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}
