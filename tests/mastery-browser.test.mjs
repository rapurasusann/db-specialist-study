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
  await grade(false);await grade(true);await score('30.0');
  await open(2023,3);await score('30.0');await grade(true);await score('51.0');
  await open(2025,2);await page.evaluate(()=>document.getElementById('reveal').click());await grade(true);await score('51.0');
  await page.reload();await page.locator('#viewStudy').click();await open(2025,2);await score('51.0');await grade(false);await score('25.5');
  assert.equal(await page.locator('#study .levels').isHidden(),true);
  assert.deepEqual(errors,[]);console.log('PASS automatic mastery '+width);await page.close();
 }
}finally{await browser.close();}
