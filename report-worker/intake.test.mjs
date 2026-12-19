import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {handle} from './intake.mjs';
const origin='https://rapurasusann.github.io';
const body={questionRef:{qualificationId:'db-specialist',materialId:'am2',questionId:'2025:am2:15'},material_version:'v1',category:'explanation',detail:'解説の確認をお願いします。',request_id:'a0000000-0000-4000-8000-000000000001',reporter_id:'b0000000-0000-4000-8000-000000000001',token:'test-only'};
function fixture(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 sql.exec(execFileSync(process.execPath,[fileURLToPath(new URL('./generate-allowlist.mjs',import.meta.url))],{encoding:'utf8'}));
 const DB={prepare(query){return {bind(...args){return {first:async()=>sql.prepare(query).get(...args),run:async()=>({meta:{changes:Number(sql.prepare(query).run(...args).changes)}})}}}}};
 const env={DB,LEARNING_ORIGIN:origin,REPORT_ID_SECRET:'test-secret-not-production-32-characters',TURNSTILE_SECRET:'test-only',TURNSTILE_HOSTNAME:'rapurasusann.github.io',REPORT_LIMITER:{limit:async()=>({success:true})}};
 const send=(b=body,options={},verifyToken=async()=>true)=>handle(new Request('https://example.test/api/reports',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify(b),...options}),env,{verifyToken});
 return {sql,env,send};
}
test('allowlist contains 350 public questions, no stopped or imported material',()=>{
 const {sql}=fixture();assert.equal(sql.prepare('SELECT count(*) n FROM reportable_questions WHERE accepting=1').get().n,350);
 assert.equal(sql.prepare("SELECT count(*) n FROM reportable_questions WHERE material_id LIKE 'pm%'").get().n,0);
 assert.equal(sql.prepare("SELECT count(*) n FROM reportable_questions WHERE accepting=1 AND material_version='v1'").get().n,350);
});
test('receipt, retry, conflict, independent receipts, default status',async()=>{
 const {sql,send}=fixture();
 const a=await send();assert.equal(a.status,201);const receipt=await a.json();
 const b=await send();assert.equal(b.status,200);assert.deepEqual(await b.json(),receipt);
 assert.equal((await send({...body,detail:'変更'})).status,409);
 assert.equal((await send({...body,request_id:'a0000000-0000-4000-8000-000000000002'})).status,201);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports WHERE status=? AND group_id IS NULL').get('new').n,2);
});
test('invalid ID, version, fields, body, origin and token do not save',async()=>{
 const {sql,send}=fixture();
 for(const b of [{...body,questionRef:{...body.questionRef,questionId:'2026:am2:1'}},{...body,material_version:'unknown'},{...body,detail:''},{...body,category:'unknown'},{...body,request_id:'bad'}])assert.equal((await send(b)).status,400);
 assert.equal((await send(body,{headers:{Origin:'https://evil.test','Content-Type':'application/json'}})).status,403);
 assert.equal((await send(body,{},async()=>false)).status,403);
 assert.equal((await send({...body,detail:'a'.repeat(17000)})).status,413);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports').get().n,0);
});
test('rate limit and service failure fail closed; read and preflight',async()=>{
 const {env,send}=fixture();env.REPORT_LIMITER={limit:async()=>({success:false})};
 assert.equal((await send()).status,429);
 env.REPORT_LIMITER=null;assert.equal((await send()).status,503);
 const request=method=>new Request('https://example.test/api/reports',{method,headers:{Origin:origin,'Access-Control-Request-Method':'POST'}});
 assert.equal((await handle(request('GET'),env)).status,405);
 const p=await handle(request('OPTIONS'),env);assert.equal(p.status,204);assert.equal(p.headers.get('Access-Control-Allow-Origin'),origin);
});

test('anonymous ID pseudonym, stable retries, secret and validation',async()=>{
 const {sql,env,send}=fixture();
 assert.equal((await send()).status,201);
 const a=sql.prepare('SELECT reporter_hash FROM reports').get().reporter_hash;
 assert.match(a,/^[0-9a-f]{64}$/);assert.notEqual(a,body.reporter_id);
 assert.equal((await send({...body,reporter_id:crypto.randomUUID()})).status,409);
 assert.equal((await send({...body,request_id:crypto.randomUUID()})).status,201);
 assert.equal(sql.prepare('SELECT count(DISTINCT reporter_hash) n FROM reports').get().n,1);
 assert.equal((await send({...body,request_id:crypto.randomUUID(),reporter_id:crypto.randomUUID()})).status,201);
 assert.equal(sql.prepare('SELECT count(DISTINCT reporter_hash) n FROM reports').get().n,2);
 assert.equal((await send({...body,reporter_id:'bad'})).status,400);
 env.REPORT_ID_SECRET='';assert.equal((await send()).status,503);
});

const generate=(...args)=>execFileSync(process.execPath,[fileURLToPath(new URL('./generate-allowlist.mjs',import.meta.url)),...args],{encoding:'utf8'});
test('TOEIC candidate is explicit, versioned and scoped; DB rows and reports unchanged',async()=>{
 const {sql,send}=fixture();
 const toeic=(materialId,questionId,version='v1')=>({...body,request_id:crypto.randomUUID(),questionRef:{qualificationId:'toeic-lr',materialId,questionId},material_version:version});
 assert.equal((await send(toeic('vocabulary','v-0001'))).status,400);
 assert.equal((await send(body)).status,201);
 const dbBefore=sql.prepare("SELECT * FROM reportable_questions WHERE qualification_id='db-specialist' ORDER BY material_id,question_id,material_version").all();
 sql.exec("INSERT INTO reportable_questions VALUES('toeic-lr','vocabulary','v-0001','v0',1)");
 sql.exec(generate('--toeic-candidate'));
 assert.deepEqual(sql.prepare("SELECT material_id,count(*) n FROM reportable_questions WHERE qualification_id='toeic-lr' AND accepting=1 AND material_version='v1' GROUP BY material_id ORDER BY material_id").all().map(x=>[x.material_id,x.n]),[['grammar',100],['part5',150],['vocabulary',500]]);
 assert.equal(sql.prepare("SELECT accepting FROM reportable_questions WHERE qualification_id='toeic-lr' AND material_version='v0'").get().accepting,0);
 assert.deepEqual(sql.prepare("SELECT * FROM reportable_questions WHERE qualification_id='db-specialist' ORDER BY material_id,question_id,material_version").all(),dbBefore);
 assert.equal(sql.prepare("SELECT count(*) n FROM reports").get().n,1);
 for(const [material,id] of [['vocabulary','v-0001'],['grammar','g-0100'],['part5','p5-0150']]){
  const request=toeic(material,id);
  assert.equal((await send(request)).status,201);
  assert.equal((await send(request)).status,200);
 }
 for(const b of [toeic('vocabulary','v-0501'),toeic('grammar','v-0001'),toeic('part5','p5-0001','v2'),toeic('vocabulary','v-0001','v0')])assert.equal((await send(b)).status,400);
 sql.exec(generate()); // Refreshing DB must not deactivate TOEIC.
 assert.equal(sql.prepare("SELECT count(*) n FROM reportable_questions WHERE qualification_id='toeic-lr' AND accepting=1").get().n,750);
 assert.equal(sql.prepare("SELECT count(*) n FROM reportable_questions WHERE accepting=1").get().n,1100);
 assert.equal(sql.prepare('SELECT count(*) n FROM reports').get().n,4);
 assert.throws(()=>generate('--unknown'));
});
