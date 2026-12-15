import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handle} from './admin.mjs';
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
 for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(origin);
 await page.locator('#reports article').first().waitFor();
 assert.equal(await page.locator('#stat-total').textContent(),'2');
 assert.equal(await page.locator('#stats .stat-card').count(),6);
 assert.equal(await page.locator('#reports article').count(),2);
 await page.locator('#search').fill('原文 0');
 await page.locator('#searchApply').click();
 await page.waitForFunction(()=>document.querySelectorAll('#reports article').length===1);
 await page.locator('#searchClear').click();
 await page.waitForFunction(()=>document.querySelectorAll('#reports article').length===2);
 await page.locator('#sort').selectOption('effective');
 await page.locator('#reports article button').first().click();
 await page.locator('#detail').waitFor({state:'visible'});
 assert.equal(await page.locator('#detailPlaceholder').isHidden(),true);
 assert.equal(await page.locator('#changeStatus').isDisabled(),true);
 const initialStatus=await page.locator('#newStatus').inputValue();
 await page.locator('#newStatus').selectOption(initialStatus==='new'?'reviewing':'new');
 assert.equal(await page.locator('#changeStatus').isEnabled(),true);
 await page.locator('#newStatus').selectOption(initialStatus);
 assert.equal(await page.locator('#changeStatus').isDisabled(),true);
 const layout=await page.locator('.report-workspace').evaluate(e=>getComputedStyle(e).display);
 assert.equal(layout,width===1440?'grid':'block');
 if(width===1440){
 await page.getByRole('button',{name:'この報告と関連付ける'}).click();
 await page.waitForFunction(()=>document.querySelector('#groupInfo').textContent.includes('重複 1件'));
 await page.locator('#memo').fill('fixture revision');
 await page.locator('#revisionVersion').fill('v2');
 await page.locator('#revisionCommit').fill('b'.repeat(40));
 await page.locator('#linkRevision').click();
 await page.waitForFunction(()=>document.querySelector('#revisions').textContent.includes('v2'));
 await page.locator('#newStatus').selectOption('fixed');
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
 await page.locator('[data-view=reports]').click();
 const downloadPromise=page.waitForEvent('download');
 await page.locator('#export').click();
 const download=await downloadPromise;assert.equal(download.suggestedFilename(),'report-admin-export.json');
 }else{
 assert.match(await page.locator('#groupInfo').textContent(),/有効 1件/);
 assert.equal(await page.locator('#backToReports').isVisible(),true);
 await page.locator('#backToReports').click();
 assert.equal(await page.locator('#reportsView').isVisible(),true);
 assert.equal(await page.locator('#reports article button').first().evaluate(e=>e.getBoundingClientRect().height>=44),true);
 await page.locator('[data-view=retention]').click();
 assert.equal(await page.locator('#retention').isVisible(),true);
 await page.locator('[data-view=reports]').click();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('PASS browser '+width);
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));sql.close();}
