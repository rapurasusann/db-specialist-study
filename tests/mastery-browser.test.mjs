import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const root=process.env.TEST_ROOT||'http://127.0.0.1:8766/';
try{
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
  assert.equal(await page.locator('#coursebars .barline').filter({hasText:'午前Ⅱ'}).locator('strong').textContent(),'1.2%');
  assert.equal(await page.locator('#coursebars .barline').filter({hasText:'午前Ⅰ'}).locator('strong').textContent(),'0.0%');
  assert.equal(await page.locator('#mastery').textContent(),'0.5%');
  assert.match(await page.locator('#mastery').evaluate(e=>e.previousElementSibling.textContent),/自動判定/);
  assert.doesNotMatch(await page.locator('#dashboard').textContent(),/自分で理解度を評価|未学習0／要復習25/);
  await grade(false);await grade(true);await score('30.0');
  await open(2023,3);await score('30.0');await grade(true);await score('51.0');
  await open(2025,2);await page.evaluate(()=>document.getElementById('reveal').click());await grade(true);await score('51.0');
  await page.reload();await page.locator('#viewStudy').click();await open(2025,2);await score('51.0');await grade(false);await score('25.5');
  assert.equal(await page.locator('#study .levels').isHidden(),true);
  // Real challenge grading shares the corresponding normal-study question.
  await page.locator('#viewQuiz25').click();
  await page.locator('#quiz25History').waitFor({state:'visible'});
  const source=await page.locator('#quiz25Source').innerText();
  const match=source.match(/IPA (\d{4})年度 データベーススペシャリスト試験 午前Ⅱ 問(\d+)/);
  assert.ok(match,source);
  const y=Number(match[1]),n=Number(match[2]),id=y+':am2:'+n;
  const info=await page.evaluate(async id=>{const {masteryFor}=await import('./src/qualifications/db/mastery-session.mjs');return masteryFor(localStorage,id)},id);
  const correct=await page.evaluate(({y,n})=>years[y].courses.find(c=>c.id==='am2').answers[n-1],{y,n});
  // Use the existing input controls in both viewports; mobile controls delegate to them.
  await page.evaluate(correct=>{document.querySelector('#quiz25Choices input[value="'+correct+'"]').click();document.getElementById('quiz25Submit').click();},correct);
  const expected=Math.min(99.9,info.score+(100-info.score)*.3).toFixed(1);
  assert.ok((await page.locator('#quiz25History').innerText()).includes(expected+'%'));
  await page.locator('#viewStudy').click();await open(y,n);await score(expected);
  // Vocabulary uses an independent namespace; reveal alone never creates a record.
  await page.evaluate(()=>window.DBStudyOpenTerm('nf-1'));
  await page.locator('#termMastery').waitFor({state:'visible'});
  assert.match(await page.locator('#termMastery').innerText(),/0\.0%/);
  await page.locator('#termReveal').click();assert.match(await page.locator('#termMastery').innerText(),/0\.0%/);
  await page.locator('#termReset').click();
  const answer=await page.evaluate(async()=>{const {termQuestions}=await import('./src/term-understanding-questions.js?v=20261125reading1');return termQuestions.find(q=>q.id==='nf-1').answer;});
  await page.locator('#termChoices .termChoice button').nth(answer).click();
  assert.match(await page.locator('#termMastery').innerText(),/30\.0%/);
  await page.locator('#viewStudy').click();await open(y,n);await score(expected);
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('db-study-mastery-v1')));
  await page.reload();await page.locator('#viewStudy').click();await open(y,n);await score(expected);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('db-study-mastery-v1'))),before);
  assert.deepEqual(errors,[]);console.log('PASS automatic mastery '+width);await page.close();
 }
}finally{await browser.close();}
