import {chromium} from "playwright";
import assert from "node:assert/strict";
const root=process.env.TEST_ROOT||"http://127.0.0.1:8766/";
const browser=await chromium.launch({headless:true});
try{
 for(const width of [320,390,640]){
  for(const file of ["index.html","grammar.html","part5.html","part5-challenge.html"]){
   const context=await browser.newContext({viewport:{width,height:844}});
   await context.route("https://**/*",route=>route.abort());
   const page=await context.newPage(),errors=[];
   page.on("pageerror",error=>errors.push(error.message));
   await page.goto(new URL("qualifications/toeic/"+file,root).href);
   const toggle=page.locator(".mobile-study-toggle"),panel=page.locator("#studyQuestionPanel"),word=page.locator("#word");
   await toggle.waitFor({state:"visible"});
   assert.equal(await panel.isVisible(),false);
   assert.equal(await toggle.getAttribute("aria-expanded"),"false");
   const answer=page.locator("#options input").first();
   await answer.check();
   await toggle.click();
   assert.equal(await panel.isVisible(),true);
   assert.equal(await toggle.getAttribute("aria-expanded"),"true");
   await toggle.click();
   assert.equal(await panel.isVisible(),false);
   assert.equal(await answer.isChecked(),true);
   await toggle.click();
   await panel.locator("#questions button").nth(1).click();
   assert.equal(await panel.isVisible(),false);
   assert.equal(await panel.locator("[aria-current=true]").getAttribute("data-question-id"),await panel.locator("#questions button").nth(1).getAttribute("data-question-id"));
   await page.locator("#prev").click();
   await page.waitForFunction(()=>document.activeElement?.id==="word");
   assert.ok(await word.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.top<innerHeight;}));
   await page.locator("#next").click();
   await page.waitForFunction(()=>document.activeElement?.id==="word");
   assert.ok(await page.locator(".pager button").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=44)));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.setViewportSize({width:1440,height:900});
   await panel.waitFor({state:"visible"});
   assert.equal(await toggle.isVisible(),false);
   await page.setViewportSize({width,height:844});
   await toggle.waitFor({state:"visible"});
   assert.equal(await panel.isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log("PASS mobile study "+width+" "+file);
   await context.close();
  }
 }
}finally{await browser.close();}
