import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handle} from './admin.mjs';
import {handle as intake} from '../report-worker/intake.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../report-worker/schema.sql',import.meta.url),'utf8'));
const ids=[1,2].map(n=>'a0000000-0000-4000-8000-00000000000'+n);
for(const [i,id] of ids.entries())sql.prepare("INSERT INTO reports(report_id,request_id,payload_hash,qualification_id,material_id,question_id,material_version,category,detail,received_at,reporter_hash) VALUES(?,?,?,'db-specialist','am2','2025:am2:15','v1','explanation',?,?,?)").run(id,id,'hash','原文 '+i,'2026-01-01T00:00:00.000Z','a'.repeat(64));
const DB={prepare(q){return {bind(...args){return {first:async()=>sql.prepare(q).get(...args),all:async()=>({results:sql.prepare(q).all(...args)}),runSync:()=>sql.prepare(q).run(...args)}}}},async batch(commands){sql.exec('BEGIN');try{for(const c of commands)c.runSync();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}}};
let origin;
const server=createServer(async(req,res)=>{try{
 const chunks=[];for await(const chunk of req)chunks.push(chunk);
 const result=await handle(new Request(origin+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})}),{DB,ADMIN_ORIGIN:origin},{auth:async()=> 'fixture-admin'});
 res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));
}catch(e){res.writeHead(500);res.end(String(e));}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [1440,1024,768,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(origin);
 await page.locator('#reports tr[data-report-id]').first().waitFor();
 assert.equal(await page.locator('#stat-total').textContent(),'2');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await page.locator('.report-table-wrap').evaluate(e=>e.scrollWidth>=e.clientWidth),true);
 assert.equal(await page.locator('#stats .stat-card').count(),6);
 assert.equal(await page.locator('#reports tr[data-report-id]').count(),2);
 assert.equal(await page.locator('.report-table th').count(),4);
 assert.equal(await page.locator('#reports .report-status').count(),2);
 assert.match(await page.locator('#reports').textContent(),/データベーススペシャリスト \/ 午前Ⅱ/);
 assert.match(await page.locator('#reports time').first().textContent(),/2026\/01\/01 09:00:00 JST/);
 assert.equal(await page.locator('#reports time').first().getAttribute('datetime'),'2026-01-01T00:00:00.000Z');
 await page.locator('#search').fill('原文 0');
 await page.locator('#searchApply').click();
 await page.waitForFunction(()=>document.querySelectorAll('#reports tr[data-report-id]').length===1);
 assert.match(await page.locator('#activeFilters').textContent(),/原文 0/);
 assert.match(await page.locator('#resultCount').textContent(),/1件/);
 await page.locator('#searchClear').click();
 await page.waitForFunction(()=>document.querySelectorAll('#reports tr[data-report-id]').length===2);
 await page.locator('#status').selectOption('dismissed');
 await page.waitForFunction(()=>document.querySelector('#resultCount').textContent.includes('0件'));
 await page.locator('#resetFilters').click();
 await page.waitForFunction(()=>document.querySelectorAll('#reports tr[data-report-id]').length===2);
 assert.equal(await page.locator('#activeFilters').textContent(),'絞り込みなし');
 await page.locator('#sort').selectOption('effective');
 await page.locator('#reports tr[data-report-id] button').first().click();
 await page.locator('#detail').waitFor({state:'visible'});
 assert.equal(await page.locator('#reports tr.selected').count(),1);
 assert.equal(await page.locator('#reports button[aria-pressed=true]').count(),1);
 assert.equal(await page.locator('#detailPlaceholder').isHidden(),true);
 assert.match(await page.locator('#original').textContent(),/2026\/01\/01 09:00:00 JST/);
 assert.equal(await page.locator('#changeStatus').isDisabled(),true);
 const initialStatus=await page.locator('#newStatus').inputValue();
 await page.locator('#newStatus').selectOption(initialStatus==='new'?'reviewing':'new');
 assert.equal(await page.locator('#changeStatus').isEnabled(),true);
 await page.locator('#newStatus').selectOption(initialStatus);
 assert.equal(await page.locator('#changeStatus').isDisabled(),true);
 const layout=await page.locator('.report-workspace').evaluate(e=>getComputedStyle(e).display);
 assert.equal(layout,width===1440?'grid':'block');
 assert.equal(await page.locator('#panel-report').isVisible(),true);
 assert.equal(await page.locator('#panel-group').isHidden(),true);
 await page.locator('[data-detail-tab=group]').click();
 assert.equal(await page.locator('#panel-group').isVisible(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('[data-detail-tab=revision]').click();
 assert.equal(await page.locator('#revisionCommit').evaluate(e=>e.getBoundingClientRect().right<=innerWidth),true);
 await page.locator('[data-detail-tab=group]').click();
 if(width===1440){
 await page.getByRole('button',{name:'この報告と関連付ける'}).click();
 await page.waitForFunction(()=>document.querySelector('#groupInfo').textContent.includes('重複 1件'));
 await page.locator('#memo').fill('fixture revision');
 await page.locator('[data-detail-tab=revision]').click();
 assert.equal(await page.locator('#memo').inputValue(),'fixture revision');
 await page.locator('#revisionVersion').fill('v2');
 await page.locator('#revisionCommit').fill('b'.repeat(40));
 await page.locator('#linkRevision').click();
 await page.waitForFunction(()=>document.querySelector('#revisions').textContent.includes('v2'));
 assert.match(await page.locator('#revisions').textContent(),/JST/);
 await page.locator('#newStatus').selectOption('fixed');
 await page.locator('[data-detail-tab=group]').click();
 await page.locator('#groupStatus').click();
 await page.waitForFunction(()=>document.querySelector('#stat-fixed').textContent==='2');
 await page.locator('[data-view=retention]').click();
 assert.equal(await page.locator('#reportsView').isHidden(),true);
 await page.locator('#retentionPreview').click();
 await page.waitForFunction(()=>document.querySelector('#retentionMessage').textContent.includes('単独候補 0件'));
 await page.locator('[data-view=overview]').click();
 assert.equal(await page.locator('#dashboard').isVisible(),true);
 assert.equal(await page.locator('#retention').isHidden(),true);
 await page.locator('[data-view=revision]').click();
 assert.equal(await page.locator('#revisionGuide').isVisible(),true);
 assert.equal(await page.locator('#panel-revision').isVisible(),true);
 await page.locator('[data-view=reports]').click();
 const downloadPromise=page.waitForEvent('download');
 await page.locator('#export').click();
 const download=await downloadPromise;assert.equal(download.suggestedFilename(),'report-admin-export.json');
 }else{
 assert.match(await page.locator('#groupInfo').textContent(),/有効 1件/);
 assert.equal(await page.locator('#backToReports').isVisible(),true);
 await page.locator('#backToReports').click();
 assert.equal(await page.locator('#reportsView').isVisible(),true);
 assert.equal(await page.locator('#reports tr[data-report-id] button').first().evaluate(e=>e.getBoundingClientRect().height>=44),true);
 await page.locator('[data-view=retention]').click();
 assert.equal(await page.locator('#retention').isVisible(),true);
 await page.locator('[data-view=reports]').click();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('PASS browser '+width);
 }

 // R2: serve candidate learning pages at a fully intercepted HTTPS origin.
 // No real GitHub Pages, Cloudflare, D1, or other external request is permitted.
 sql.exec(execFileSync(process.execPath,[fileURLToPath(new URL('../report-worker/generate-allowlist.mjs',import.meta.url)),'--toeic-candidate'],{encoding:'utf8'}));
 const root=fileURLToPath(new URL('../',import.meta.url)),learning='https://rapurasusann.github.io',receipt='https://certification-study-report.certification-study.workers.dev';
 const intakeEnv={DB:{prepare(q){return {bind(...args){return {first:async()=>sql.prepare(q).get(...args),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})}}}}},LEARNING_ORIGIN:learning,TURNSTILE_SECRET:'fixture',TURNSTILE_HOSTNAME:'rapurasusann.github.io',REPORT_ID_SECRET:'fixture-secret-not-production-32-characters',REPORT_LIMITER:{limit:async()=>({success:true})}};
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  let published=false;
  const blocked=[],externalPosts=[],errors=[];
  await context.addInitScript(()=>{Math.random=()=>0;});
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   try{
    if(url.origin===origin)return route.continue();
    if(url.origin===learning){
     if(url.pathname==='/favicon.ico')return route.fulfill({status:404,body:''});
     const file=path.resolve(root,'.'+url.pathname);
     if(!file.startsWith(root)||req.method()!=='GET')throw Error('invalid fixture path');
     const type={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(file)];
     if(!type)throw Error('unexpected asset');
     let body=readFileSync(file,'utf8');
     if(url.pathname==='/data/qualifications/toeic/vocabulary.json'){
      const fixture=JSON.parse(body);fixture.questions[0].example+=' <img src=x onerror="window.__r2Xss=1">';body=JSON.stringify(fixture);
     }
     if(!published&&url.pathname==='/src/core/registry.mjs'){
      assert.ok(body.includes("published:true,entry:'qualifications/toeic/index.html'"));
      body=body.replace("published:true,entry:'qualifications/toeic/index.html'","published:false,entry:'qualifications/toeic/index.html'");
     }
     return route.fulfill({status:200,contentType:type+'; charset=utf-8',body});
    }
    if(url.origin==='https://challenges.cloudflare.com'&&url.pathname==='/turnstile/v0/api.js')return route.fulfill({contentType:'text/javascript',body:"window.turnstile={render(c,o){queueMicrotask(()=>o.callback('fixture-token'));return 1;},remove(){}};"});
    if(url.origin===receipt&&url.pathname==='/api/reports'){
     const method=req.method(),headers={...req.headers(),'CF-Connecting-IP':'192.0.2.1'};
     if(method==='POST')externalPosts.push(JSON.parse(req.postData()));
     const result=await intake(new Request(url.href,{method,headers,...(method==='POST'?{body:req.postData()}:{})}),intakeEnv,{verifyToken:async t=>t==='fixture-token'});
     return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())});
    }
    blocked.push(url.href);return route.abort();
   }catch(e){blocked.push(url.href+' '+e.message);return route.abort();}
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  const base=learning+'/qualifications/toeic/';
  const button=page.locator('#word + .qs-report-button'),dialog=page.locator('dialog[open]');
  await page.goto(base+'index.html');await button.waitFor({state:'visible'});
  assert.ok((await page.locator('#example').innerText()).includes('<img src=x onerror='));
  assert.equal(await page.locator('#example img').count(),0);
  assert.equal(await page.evaluate(()=>window.__r2Xss),undefined);
  await button.click();
  assert.equal(await dialog.getByRole('button',{name:'送信'}).isDisabled(),true);
  await dialog.getByRole('button',{name:'閉じる'}).click();assert.equal(externalPosts.length,0);
  published=true;await page.reload();await button.waitFor({state:'visible'});
  const report=async(control,material,id)=>{
   await control.click();await dialog.waitFor({state:'visible'});
   assert.equal(await dialog.getByRole('button',{name:'送信'}).isEnabled(),true);
   await dialog.locator('select').selectOption('explanation');
   await dialog.locator('textarea').fill('隔離試験 '+material+' '+width+(material==='part5'?' <img src=x onerror="window.__r2Xss=1">':''));
   await dialog.getByRole('button',{name:'送信'}).click();
   await dialog.locator('.qs-report-status[data-state=success]').waitFor();
   const last=externalPosts.at(-1);
   assert.deepEqual(last.questionRef,{qualificationId:'toeic-lr',materialId:material,questionId:id});
   assert.equal(last.material_version,'v1');
   await dialog.getByRole('button',{name:'閉じる'}).click();
  };
  const currentId=()=>page.locator('#questions button[aria-current=true]').getAttribute('data-question-id');
  await report(button,'vocabulary',await currentId());
  await page.goto(base+'grammar.html');await button.waitFor({state:'visible'});await report(button,'grammar',await currentId());
  await page.goto(base+'part5.html');await button.waitFor({state:'visible'});await report(button,'part5',await currentId());
  const normalId=await currentId();
  await page.goto(base+'part5-challenge.html');await button.waitFor({state:'visible'});
  assert.equal(await currentId(),normalId);
  await page.locator('#finish').click();
  const item=page.locator('#resultList > details[data-question-id="'+normalId+'"]');
  await item.locator(':scope > summary').click();
  await report(item.locator('.qs-report-button'),'part5',normalId);
  assert.equal(externalPosts.length,4);assert.equal(new Set(externalPosts.map(p=>p.reporter_id)).size,1);
  assert.equal(new Set(externalPosts.map(p=>p.request_id)).size,4);
  await page.goto(origin);await page.locator('#reports tr[data-report-id]').first().waitFor();
  await page.locator('#qualification').selectOption('toeic-lr');
  const count=width===1440?4:8;
  await page.waitForFunction(n=>document.querySelectorAll('#reports tr[data-report-id]').length===n,count);
  const list=await page.locator('#reports').innerText();
  for(const label of ['TOEIC L&R / 英単語・熟語','TOEIC L&R / 英文法','TOEIC L&R / Part 5'])assert.ok(list.includes(label),label);
  assert.doesNotMatch(list,/データベーススペシャリスト/);
  await page.locator('#search').fill('隔離試験 part5 '+width);await page.locator('#searchApply').click();
  await page.waitForFunction(()=>document.querySelectorAll('#reports tr[data-report-id]').length===2);
  await page.locator('#reports tr[data-report-id] button').first().click();await page.locator('#detail').waitFor({state:'visible'});
  assert.match(await page.locator('#original').innerText(),/TOEIC L&R \/ Part 5/);
  assert.match(await page.locator('#original').innerText(),/隔離試験 part5/);
  assert.ok((await page.locator('#original').innerText()).includes('<img src=x onerror='));
  assert.equal(await page.locator('#original img').count(),0);
  assert.equal(await page.evaluate(()=>window.__r2Xss),undefined);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(blocked,[]);assert.deepEqual(errors,[]);
  await context.close();console.log('PASS R2 TOEIC report end-to-end '+width);
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));sql.close();}
