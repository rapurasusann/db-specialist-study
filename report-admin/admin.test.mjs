import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handle} from './admin.mjs';
import {authenticate} from './auth.mjs';
const origin='https://admin.example.test';
const ids=[1,2,3].map(n=>'a0000000-0000-4000-8000-00000000000'+n);
function fixture(){
 const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../report-worker/schema.sql',import.meta.url),'utf8'));
 for(let i=0;i<3;i++)sql.prepare("INSERT INTO reports(report_id,request_id,payload_hash,qualification_id,material_id,question_id,category,detail,received_at) VALUES(?,?,?,'db-specialist','am2',?,'explanation',?,?)").run(ids[i],ids[i],'hash',i===2?'2025:am2:2':'2025:am2:1','original '+i,new Date().toISOString());
 const DB={prepare(q){return {bind(...args){return {first:async()=>sql.prepare(q).get(...args),all:async()=>({results:sql.prepare(q).all(...args)}),runSync:()=>sql.prepare(q).run(...args)}}}},async batch(commands){sql.exec('BEGIN');try{for(const c of commands)c.runSync();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}}};
 const env={DB,ADMIN_ORIGIN:origin};
 const send=(path,body,opts={})=>handle(new Request(origin+path,body?{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body),...opts}:opts),env,{auth:async()=> 'admin'});
 const action=(action,extra={})=>({report_id:ids[0],expected_status:'new',expected_group:null,action,memo:'test',...extra});
 return {sql,env,send,action};
}
test('all assets and data require authorization; origin and CSRF checked',async()=>{
 const {env,send,action}=fixture();
 for(const path of ['/','/admin.js','/admin.css','/api/reports','/api/detail?id='+ids[0]])assert.equal((await handle(new Request(origin+path),env,{auth:async()=>null})).status,403);
 assert.equal((await handle(new Request('https://preview.example.test/'),env,{auth:async()=> 'admin'})).status,403);
 assert.equal((await send('/api/action',action('status',{status:'fixed'}),{headers:{Origin:'https://evil.test','Content-Type':'application/json'}})).status,403);
 assert.equal((await send('/')).status,200);
 assert.equal((await send('/')).headers.get('Cache-Control'),'no-store');
});
test('list counts, filters, detail and candidate separation',async()=>{
 const {send}=fixture();
 const a=await (await send('/api/reports?sort=count')).json();assert.equal(a.reports.length,3);assert.equal(a.reports[0].question_count,2);assert.equal(a.reports[0].group_count,1);
 const d=await (await send('/api/detail?id='+ids[0])).json();assert.equal(d.report.detail,'original 0');assert.equal(d.candidates.length,1);assert.equal(d.candidates[0].report_id,ids[1]);
 assert.equal((await (await send('/api/reports?status=fixed')).json()).reports.length,0);
});
test('group, status, split and audit preserve originals; stale or unrelated updates rejected',async()=>{
 const {sql,send,action}=fixture();
 assert.equal((await send('/api/action',action('group',{target_id:ids[2]}))).status,400);
 assert.equal((await send('/api/action',action('group',{target_id:ids[1]}))).status,200);
 const g=sql.prepare('SELECT group_id FROM reports WHERE report_id=?').get(ids[0]).group_id;
 assert.ok(g);assert.equal(sql.prepare('SELECT count(*) n FROM reports WHERE group_id=?').get(g).n,2);
 assert.equal((await send('/api/action',action('status',{status:'fixed'}))).status,409);
 assert.equal((await send('/api/action',action('status',{status:'fixed',expected_group:g}))).status,200);
 assert.equal((await send('/api/action',action('split',{expected_status:'fixed',expected_group:g}))).status,200);
 assert.equal(sql.prepare('SELECT group_id FROM reports WHERE report_id=?').get(ids[0]).group_id,null);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports').get().n,3);
 assert.equal(sql.prepare('SELECT detail FROM reports WHERE report_id=?').get(ids[0]).detail,'original 0');
 assert.equal(sql.prepare('SELECT count(*) n FROM report_actions').get().n,4);
});
test('real JWT signature, issuer, audience, expiry and allowed subject',async()=>{
 const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk=await crypto.subtle.exportKey('jwk',keys.publicKey);jwk.kid='test';
 const issuer='https://team.cloudflareaccess.com',env={ACCESS_ISSUER:issuer,ACCESS_AUD:'app',ADMIN_SUBJECTS:'["allowed"]'};
 const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const now=Math.floor(Date.now()/1000);
 const make=async overrides=>{const data=enc({alg:'RS256',kid:'test'})+'.'+enc({iss:issuer,aud:['app'],sub:'allowed',iat:now,exp:now+300,...overrides});const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,new TextEncoder().encode(data));return data+'.'+Buffer.from(sig).toString('base64url');};
 const check=token=>authenticate(new Request(origin,{headers:{'Cf-Access-Jwt-Assertion':token}}),env,async()=>new Response(JSON.stringify({keys:[jwk]})));
 const token=await make({});assert.equal(await check(token),'allowed');
 for(const v of [{sub:'other'},{aud:['wrong']},{iss:'https://wrong.cloudflareaccess.com'},{exp:now-1}])assert.equal(await check(await make(v)),null);
 const [h,p,s]=token.split('.');assert.equal(await check(h+'.'+p+'.'+(s[0]==='A'?'B':'A')+s.slice(1)),null);
});

test('group status, merge, stale revision, independent new receipt',async()=>{
 const {sql,send,action}=fixture();
 assert.equal((await send('/api/action',action('group',{target_id:ids[1]}))).status,200);
 const g=sql.prepare('SELECT * FROM issue_groups').get();
 const change={action:'group_status',group_id:g.group_id,expected_revision:g.revision,status:'fixed',memo:'verified'};
 assert.equal((await send('/api/action',change)).status,200);
 assert.equal((await send('/api/action',change)).status,409);
 assert.equal(sql.prepare("SELECT count(*) n FROM reports WHERE group_id=? AND status='fixed'").get(g.group_id).n,2);
 const target=crypto.randomUUID(),fresh=crypto.randomUUID();
 sql.prepare("INSERT INTO issue_groups(group_id,qualification_id,material_id,question_id,category,title,status,created_at,updated_at) VALUES(?,'db-specialist','am2','2025:am2:1','explanation','test','new','now','now')").run(target);
 sql.prepare("INSERT INTO reports(report_id,request_id,payload_hash,qualification_id,material_id,question_id,category,detail,received_at,group_id) VALUES(?,?,?,'db-specialist','am2','2025:am2:1','explanation','new original','now',?)").run(fresh,fresh,'hash',target);
 const merge={action:'merge_groups',group_id:g.group_id,expected_revision:g.revision+1,target_group:target,target_revision:0,memo:'confirmed'};
 assert.equal((await send('/api/action',merge)).status,200);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports WHERE group_id=?').get(target).n,3);
 assert.equal(sql.prepare('SELECT status FROM reports WHERE report_id=?').get(fresh).status,'new');
 assert.equal(sql.prepare('SELECT status FROM issue_groups WHERE group_id=?').get(target).status,'new');
 assert.equal((await send('/api/action',merge)).status,409);
});
test('private revision link, validation, audit, export and totals',async()=>{
 const {sql,send,action,env}=fixture();
 const b=action('link_revision',{version:'v1.1',commit:'a'.repeat(40)});
 assert.equal((await send('/api/action',{...b,commit:'bad'})).status,400);
 assert.equal((await send('/api/action',b)).status,200);
 assert.equal((await send('/api/action',b)).status,409);
 assert.equal(sql.prepare('SELECT count(*) n FROM report_actions').get().n,1);
 const d=await (await send('/api/detail?id='+ids[0])).json();
 assert.equal(d.revisions[0].material_version,'v1.1');
 assert.equal(d.report.status,'new');
 const e=await (await send('/api/export')).json();
 assert.equal(e.revisions.length,1);assert.equal(e.reports.length,3);assert.equal(e.reports[0].payload_hash,'hash');
 const stats=await (await send('/api/stats')).json();assert.equal(stats.total,3);assert.equal(stats.unread,3);
 for(const path of ['/api/export','/api/stats'])assert.equal((await handle(new Request(origin+path),env,{auth:async()=>null})).status,403);
});

test('effective count per confirmed issue and material version; split and merge recompute; no pseudonym exposure',async()=>{
 const {sql,send,action}=fixture();
 const hash='a'.repeat(64);
 sql.prepare('UPDATE reports SET reporter_hash=?,material_version=? WHERE report_id IN (?,?)').run(hash,'v1',ids[0],ids[1]);
 assert.equal((await send('/api/action',action('group',{target_id:ids[1]}))).status,200);
 const g=sql.prepare('SELECT * FROM issue_groups').get();
 const detail=async()=>await (await send('/api/detail?id='+ids[0])).json();
 let d=await detail();assert.equal(d.groupCount,2);assert.equal(d.effectiveCount,1);assert.equal(d.unknownCount,0);
 const extra=[crypto.randomUUID(),crypto.randomUUID(),crypto.randomUUID()];
 const insert=sql.prepare("INSERT INTO reports(report_id,request_id,payload_hash,qualification_id,material_id,question_id,material_version,category,detail,received_at,group_id,reporter_hash) VALUES(?,?,?,'db-specialist','am2','2025:am2:1',?,'explanation','original','now',?,?)");
 insert.run(extra[0],extra[0],'hash','v2',g.group_id,hash);
 insert.run(extra[1],extra[1],'hash','v1',g.group_id,'b'.repeat(64));
 insert.run(extra[2],extra[2],'hash','v1',g.group_id,null);
 d=await detail();assert.equal(d.groupCount,5);assert.equal(d.effectiveCount,4);assert.equal(d.unknownCount,1);
 const list=await (await send('/api/reports?sort=effective')).json();
 assert.equal(list.reports[0].effective_count,4);assert.equal(list.reports[0].question_unique,3);
 const exp=await (await send('/api/export')).json();
 for(const v of [d,list,exp]){assert.equal(JSON.stringify(v).includes(hash),false);assert.equal(JSON.stringify(v).includes('reporter_hash'),false);}
 assert.equal((await send('/api/action',action('split',{expected_group:g.group_id}))).status,200);
 const remaining=await (await send('/api/detail?id='+ids[1])).json();assert.equal(remaining.groupCount,4);assert.equal(remaining.effectiveCount,4);
 assert.equal((await send('/api/action',action('group',{target_id:ids[1]}))).status,200);
 assert.equal((await detail()).effectiveCount,4);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports').get().n,6);
});

test('retention preview excludes unresolved and recent reports; explicit guarded purge',async()=>{
 const {sql,send,action}=fixture();
 assert.equal((await send('/api/action',action('status',{status:'fixed'}))).status,200);
 sql.prepare('UPDATE report_actions SET created_at=? WHERE report_id=?').run('2020-01-01T00:00:00.000Z',ids[0]);
 assert.equal((await send('/api/action',action('status',{report_id:ids[1],status:'fixed'}))).status,200);
 const d=await (await send('/api/retention')).json();assert.deepEqual(d.reports.map(r=>r.report_id),[ids[0]]);
 const b={action:'purge_expired',report_ids:[ids[0]],confirm:'DELETE_EXPIRED'};
 assert.equal((await send('/api/action',{...b,confirm:''})).status,400);
 assert.equal((await send('/api/action',{...b,report_ids:[ids[0],ids[1]]})).status,409);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports').get().n,3);
 assert.equal((await send('/api/action',b)).status,200);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports').get().n,2);
 assert.equal(sql.prepare('SELECT count(*) n FROM report_actions WHERE report_id=?').get(ids[0]).n,0);
 assert.equal((await send('/api/action',b)).status,409);
});

test('historical group retention blocks unresolved and stale selections, removes related history only',async()=>{
 const {sql,send,action}=fixture();
 assert.equal((await send('/api/action',action('group',{target_id:ids[1]}))).status,200);
 const g=sql.prepare('SELECT * FROM issue_groups').get();
 assert.equal((await send('/api/action',{action:'group_status',group_id:g.group_id,expected_revision:g.revision,status:'fixed',memo:'done'})).status,200);
 assert.equal((await send('/api/action',action('split',{expected_status:'fixed',expected_group:g.group_id}))).status,200);
 const old='2020-01-01T00:00:00.000Z';
 sql.prepare('UPDATE reports SET received_at=?').run(old);
 sql.prepare('UPDATE report_actions SET created_at=?').run(old);
 sql.prepare('UPDATE issue_groups SET updated_at=?').run(old);
 let d=await (await send('/api/retention')).json();assert.equal(d.groupUnits.length,1);assert.equal(d.groupUnits[0].report_count,2);
 const b={action:'purge_group_unit',unit:d.groupUnits[0],expected_count:2,confirm:'DELETE_GROUP_UNIT'};
 assert.equal((await send('/api/action',{...b,expected_count:1})).status,409);
 sql.prepare("UPDATE reports SET status='new' WHERE report_id=?").run(ids[0]);
 assert.equal((await send('/api/action',b)).status,409);
 sql.prepare("UPDATE reports SET status='fixed' WHERE report_id=?").run(ids[0]);
 assert.equal((await send('/api/action',b)).status,200);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports').get().n,1);
 assert.equal(sql.prepare('SELECT count(*) n FROM issue_groups').get().n,0);
 assert.equal(sql.prepare('SELECT count(*) n FROM report_actions WHERE report_id IS NOT NULL OR group_id IS NOT NULL').get().n,0);
 assert.equal(sql.prepare('SELECT report_id FROM reports').get().report_id,ids[2]);
});

import {handle as intake} from '../report-worker/intake.mjs';
import {reportPayload} from '../src/core/report-client.mjs';
import {execFileSync} from 'node:child_process';
test('R1 integrated intake to admin: retry, independent receipts, dedup, split and audit',async()=>{
 const {sql,env,send}=fixture();
 sql.exec('DELETE FROM reports;');
 sql.exec(execFileSync(process.execPath,[fileURLToPath(new URL('../report-worker/generate-allowlist.mjs',import.meta.url))],{encoding:'utf8'}));
 const publicOrigin='https://rapurasusann.github.io';
 const intakeEnv={...env,DB:{prepare(q){return {bind(...args){return {first:async()=>sql.prepare(q).get(...args),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})}}}}},LEARNING_ORIGIN:publicOrigin,TURNSTILE_SECRET:'fixture',TURNSTILE_HOSTNAME:'rapurasusann.github.io',REPORT_ID_SECRET:'fixture-secret-not-production-32-characters',REPORT_LIMITER:{limit:async()=>({success:true})}};
 const ref={qualificationId:'db-specialist',materialId:'am2',questionId:'2025:am2:1'};
 const reporter=crypto.randomUUID();
 const payload=(person=reporter)=>reportPayload(ref,'v1','other','fixture report',person,crypto.randomUUID(),'fixture-token');
 const submit=b=>intake(new Request('https://receipt.example.test/api/reports',{method:'POST',headers:{Origin:publicOrigin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify(b)}),intakeEnv,{verifyToken:async()=>true});
 const p=payload(),a=await submit(p);assert.equal(a.status,201);const first=(await a.json()).report_id;
 const retry=await submit(p);assert.equal(retry.status,200);assert.equal((await retry.json()).report_id,first);
 const b=await submit(payload());assert.equal(b.status,201);const second=(await b.json()).report_id;
 const third=await submit(payload(crypto.randomUUID()));assert.equal(third.status,201);
 assert.equal((await (await send('/api/stats')).json()).total,3);
 const action=(action,extra)=>send('/api/action',{report_id:first,expected_status:'new',expected_group:null,action,memo:'fixture',...extra});
 assert.equal((await action('group',{target_id:second})).status,200);
 const detail=async()=>await (await send('/api/detail?id='+first)).json();
 let d=await detail();assert.equal(d.groupCount,2);assert.equal(d.effectiveCount,1);
 const group=sql.prepare('SELECT * FROM issue_groups').get();
 assert.equal((await action('status',{expected_group:group.group_id,status:'reviewing'})).status,200);
 assert.equal((await action('split',{expected_status:'reviewing',expected_group:group.group_id})).status,200);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports').get().n,3);
 assert.deepEqual(sql.prepare('SELECT action,COUNT(*) n FROM report_actions GROUP BY action ORDER BY action').all().map(x=>[x.action,x.n]),[['group',1],['group_target_guard',1],['split',1],['status',1]]);
 assert.equal((await detail()).report.detail,'fixture report');
 sql.close();
});

test('literal search across pages preserves counts and filters',async()=>{
 const {sql,send,env}=fixture();
 for(let i=0;i<55;i++){const id=crypto.randomUUID();sql.prepare("INSERT INTO reports(report_id,request_id,payload_hash,qualification_id,material_id,question_id,category,detail,received_at) VALUES(?,?,?,'db-specialist','am2','2025:am2:1','explanation',?,?)").run(id,id,'hash','other '+i,'2027-01-01T00:00:00Z');}
 const query=async(q,extra='')=>(await (await send('/api/reports?q='+encodeURIComponent(q)+extra)).json()).reports;
 let rows=await query('ORIGINAL 0');assert.equal(rows.length,1);assert.equal(rows[0].report_id,ids[0]);assert.equal(rows[0].question_count,57);
 assert.equal((await query('original','&status=fixed')).length,0);
 for(const q of ['%', '_', "' OR 1=1 --"])assert.equal((await query(q)).length,0);
 assert.equal((await query(ids[2])).length,1);
 assert.equal((await send('/api/reports?q='+ 'a'.repeat(101))).status,400);
 assert.equal((await handle(new Request(origin+'/api/reports?q=original'),env,{auth:async()=>null})).status,403);
});

import {sendReport} from '../src/core/report-client.mjs';
test('R2 integrated client, intake and admin: qualification isolation, version-aware dedup, revision audit',async()=>{
 const {sql,env,send}=fixture();
 const generate=(...args)=>execFileSync(process.execPath,[fileURLToPath(new URL('../report-worker/generate-allowlist.mjs',import.meta.url)),...args],{encoding:'utf8'});
 sql.exec(generate());sql.exec(generate('--toeic-candidate'));
 const publicOrigin='https://rapurasusann.github.io',endpoint='https://receipt.example.test/api/reports';
 const intakeEnv={...env,DB:{prepare(q){return {bind(...args){return {first:async()=>sql.prepare(q).get(...args),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})}}}}},LEARNING_ORIGIN:publicOrigin,TURNSTILE_SECRET:'fixture',TURNSTILE_HOSTNAME:'rapurasusann.github.io',REPORT_ID_SECRET:'fixture-secret-not-production-32-characters',REPORT_LIMITER:{limit:async()=>({success:true})}};
 const fetcher=(url,opts)=>intake(new Request(url,{...opts,headers:{...opts.headers,Origin:publicOrigin,'CF-Connecting-IP':'192.0.2.1'}}),intakeEnv,{verifyToken:async t=>t==='fixture-token'});
 const ref=(materialId,questionId)=>({qualificationId:'toeic-lr',materialId,questionId});
 const person=crypto.randomUUID(),v=ref('vocabulary','v-0001');
 const payload=(r=v,version='v1',reporter=person)=>reportPayload(r,version,'explanation','fixture original',reporter,crypto.randomUUID(),'fixture-token');
 const submit=p=>sendReport(endpoint,p,fetcher);
 const before=sql.prepare("SELECT * FROM reports WHERE qualification_id='db-specialist' ORDER BY report_id").all();
 const a=payload(),first=await submit(a);
 assert.equal(await submit(a),first);
 const second=await submit(payload()),third=await submit(payload(v,'v1',crypto.randomUUID()));
 const grammar=await submit(payload(ref('grammar','g-0001'))),part5=await submit(payload(ref('part5','p5-0001')));
 const list=async(qualification)=>(await (await send('/api/reports?qualification='+qualification)).json()).reports;
 assert.equal((await list('toeic-lr')).length,5);assert.equal((await list('db-specialist')).length,3);
 assert.deepEqual(new Set((await list('toeic-lr')).map(r=>r.material_id)),new Set(['vocabulary','grammar','part5']));
 const detail=async id=>(await (await send('/api/detail?id='+id)).json());
 const act=(report_id,action,extra={})=>send('/api/action',{report_id,action,expected_status:'new',expected_group:null,memo:'fixture only',...extra});
 assert.equal((await detail(first)).candidates.length,2);
 for(const target_id of [ids[0],grammar,part5])assert.equal((await act(first,'group',{target_id})).status,400);
 assert.equal((await act(first,'group',{target_id:second})).status,200);
 assert.equal((await act(third,'group',{target_id:first})).status,200);
 let x=await detail(first);assert.equal(x.groupCount,3);assert.equal(x.effectiveCount,2);
 // Mimic an explicitly approved future version in *this SQLite fixture only*.
 sql.prepare("UPDATE reportable_questions SET accepting=0 WHERE qualification_id='toeic-lr' AND material_id='vocabulary' AND question_id='v-0001'").run();
 sql.prepare("INSERT INTO reportable_questions VALUES('toeic-lr','vocabulary','v-0001','v2',1)").run();
 await assert.rejects(()=>submit(payload()),/HTTP 400/);
 assert.equal(await submit(a),first); // a verified retry does not become a new receipt.
 const fourth=await submit(payload(v,'v2'));
 assert.equal((await act(fourth,'group',{target_id:first})).status,200);
 x=await detail(first);assert.equal(x.groupCount,4);assert.equal(x.effectiveCount,3);
 assert.equal(x.report.material_version,'v1');assert.equal(x.report.detail,'fixture original');
 const versionLink={expected_group:x.group.group_id,version:'v2',commit:'b'.repeat(40)};
 assert.equal((await act(first,'link_revision',versionLink)).status,200);
 assert.equal((await act(first,'link_revision',versionLink)).status,409);
 x=await detail(first);assert.equal(x.revisions[0].material_version,'v2');
 assert.ok(x.history.some(a=>a.action==='link_revision'));
 assert.equal((await send('/api/action',{action:'group_status',group_id:x.group.group_id,expected_revision:x.group.revision,status:'fixed',memo:'fixture resolution'})).status,200);
 const after=await detail(first);assert.equal(after.report.status,'fixed');
 assert.equal((await detail(grammar)).report.status,'new');
 assert.deepEqual(sql.prepare("SELECT * FROM reports WHERE qualification_id='db-specialist' ORDER BY report_id").all(),before);
 const exp=await (await send('/api/export')).json();
 for(const data of [exp,await list('toeic-lr'),after]){
  assert.ok(!JSON.stringify(data).includes('reporter_hash'));assert.ok(!JSON.stringify(data).includes(person));
 }
 for(const path of ['/api/reports?qualification=toeic-lr','/api/detail?id='+first,'/api/export'])assert.equal((await handle(new Request(origin+path),env,{auth:async()=>null})).status,403);
 assert.equal((await handle(new Request(origin+'/api/action',{method:'POST',headers:{Origin:'https://other.example.test','Content-Type':'application/json'},body:'{}'}),env,{auth:async()=> 'admin'})).status,403);
 sql.close();
});
