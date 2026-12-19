import {chromium} from "playwright";
import assert from "node:assert/strict";
const root=process.env.TEST_ROOT||"http://127.0.0.1:8766/";
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height] of [[1440,900],[1024,768],[768,1024],[641,900]]){
  for(const file of ["index.html","grammar.html","part5.html","part5-challenge.html"]){
   const context=await browser.newContext({viewport:{width,height}});
   await context.route("https://**/*",route=>route.abort());
   const page=await context.newPage(),errors=[];
   page.on("pageerror",error=>errors.push(error.message));
   await page.goto(new URL("qualifications/toeic/"+file,root).href);
   await page.locator("#studyQuestionPanel").waitFor({state:"visible"});
   assert.equal(await page.locator(".mobile-study-toggle").isVisible(),false);
   await page.locator("#options .option").first().waitFor({state:"visible"});
   const metrics=await page.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    const prev=rect("prev"),next=rect("next");
    const buttons=[...document.querySelectorAll(".pager button,.question .actions button,#clear,#finish")].filter(b=>b.getClientRects().length);
    return {gap:next.left-prev.right,rowDifference:Math.abs(prev.top-next.top),buttonHeight:Math.min(...buttons.map(b=>b.getBoundingClientRect().height)),optionHeight:Math.min(...[...document.querySelectorAll("#options .option")].map(o=>o.getBoundingClientRect().height)),overflow:document.documentElement.scrollWidth>innerWidth+1,pagerBottom:Math.max(prev.bottom,next.bottom),viewport:innerHeight};
   });
   assert.ok(Math.abs(metrics.gap-8)<=1,JSON.stringify(metrics));
   assert.ok(metrics.rowDifference<=1,JSON.stringify(metrics));
   assert.ok(metrics.buttonHeight>=44,JSON.stringify(metrics));
   assert.ok(metrics.optionHeight>=48,JSON.stringify(metrics));
   assert.equal(metrics.overflow,false,JSON.stringify(metrics));
   const before=await page.locator("#position").textContent();
   await page.locator("#next").click();
   assert.notEqual(await page.locator("#position").textContent(),before);
   await page.locator("#prev").click();
   assert.equal(await page.locator("#position").textContent(),before);
   assert.deepEqual(errors,[]);
   console.log("PASS desktop study "+width+"x"+height+" "+file+" "+JSON.stringify(metrics));
   await context.close();
  }
 }
}finally{await browser.close();}
