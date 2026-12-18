import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const server=createServer(async(req,res)=>{try{const p=resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '')||'index.html');if(!p.startsWith(root+sep))throw Error('outside root');const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p))}catch{res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [1440,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const seed={'2025:am2:5':{level:'review'},'2024:am2:7':{level:'review'},'2022:am2:15':{level:'review'},'2025:am2:4':{level:'learning'},'2024:am2:8':{level:'mastered'},'2025:pm1:1':{level:'mastered'}};
  const events=Object.entries({'2025:am2:5':[false],'2024:am2:7':[true],'2022:am2:15':[false],'2025:am2:4':[true,true],'2024:am2:8':Array(7).fill(true)}).flatMap(([questionId,answers])=>answers.map((correct,i)=>({id:questionId+':'+i,presentationId:questionId+':'+i,questionId,correct,answerSeen:false,at:i+1})));
  await ctx.addInitScript(({seed,events})=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('db-study-progress-v1',JSON.stringify(seed));localStorage.setItem('db-study-mastery-v1',JSON.stringify({version:1,events}));sessionStorage.setItem('seeded','1')}},{seed,events});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/');await page.locator('#coverageRows').waitFor({state:'visible'});await page.locator('#viewStudy').click();
  const openList=async()=>{if(width===390&&await page.locator('#studyListToggle').getAttribute('aria-expanded')==='false'){await page.locator('#studyListToggle').click();assert.equal(await page.locator('#studyListToggle').getAttribute('aria-expanded'),'true')}};
  await openList();
  const scope=page.locator('#am2StudyScope'),filter=page.locator('#filter'),list=page.locator('#questions .qbtn');
  const next=page.locator(width===390?'#mobileStudyNext':'#next'),prev=page.locator(width===390?'#mobileStudyPrev':'#previous');
  const verify=async(y,n)=>{assert.equal(await page.locator('#year').inputValue(),String(y));assert.match(await page.locator('#currentTitle').innerText(),new RegExp(y+'年度 午前Ⅱ・問'+n+'$'))};
  assert.equal(await scope.inputValue(),'all');assert.equal(await list.count(),250);
  await filter.selectOption('review');assert.equal(await list.count(),3);await verify(2025,5);
  assert.equal(await prev.isDisabled(),true);await next.click();await verify(2024,7);await next.click();await verify(2022,15);assert.equal(await next.isDisabled(),true);await prev.click();await verify(2024,7);
  await scope.selectOption('year');assert.equal(await list.count(),1);assert.equal(await next.isDisabled(),true);assert.equal(await prev.isDisabled(),true);
  await filter.selectOption('learning');assert.equal(await list.count(),0);assert.match(await page.locator('#am2FilterInfo').innerText(),/該当問題なし/);assert.equal(await next.isDisabled(),true);
  await scope.selectOption('all');assert.equal(await list.count(),1);await verify(2025,4);
  await filter.selectOption('mastered');assert.equal(await list.count(),1);await verify(2024,8);
  await filter.selectOption('unseen');assert.equal(await list.count(),245);
  await filter.selectOption('available');assert.equal(await list.count(),250);
  await filter.selectOption('review');await scope.selectOption('year');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('db-study-am2-filter-v1')));assert.deepEqual(saved,{scope:'year',filter:'review'});
  await page.reload();await page.locator('#coverageRows').waitFor({state:'visible'});await page.locator('#viewStudy').click();await openList();assert.equal(await scope.inputValue(),'year');assert.equal(await filter.inputValue(),'review');assert.equal(await list.count(),1);
  await scope.selectOption('all');const group2024=page.locator('#questions details[data-year="2024"]');if(!await group2024.evaluate(e=>e.open))await group2024.locator('summary').click();assert.equal(await group2024.evaluate(e=>e.open),true);await page.locator('#questions .qbtn[data-year="2024"]').filter({hasText:/^7$/}).click();await verify(2024,7);
  const correct=await page.evaluate(()=>course().answers[6]);
  if(width===390){await page.locator('[data-mobile-choice="'+correct+'"]').click();await page.locator('#mobileStudyGrade').click()}else{await page.locator('#choices input[value="'+correct+'"]').check();await page.locator('#grade').click()}
  await verify(2024,7);assert.equal(await list.count(),2);assert.match(await page.locator('#am2FilterInfo').innerText(),/条件外/);await next.click();await verify(2022,15);
  const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('db-study-progress-v1')));assert.equal(history['2024:am2:7'].correct,true);assert.deepEqual(history['2025:pm1:1'],seed['2025:pm1:1']);
  await openList();await page.locator('#year').selectOption('2025');await page.locator('#courses .course').filter({hasText:'午前Ⅰ'}).click();assert.equal(await scope.isVisible(),false);assert.equal(await list.count(),30);
  await page.locator('#courses .course').filter({hasText:'午前Ⅱ'}).click();assert.equal(await filter.inputValue(),'review');assert.equal(await list.count(),2);
  assert.deepEqual(errors,[]);console.log('ALL_YEAR_FILTER_PASS width='+width);await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
