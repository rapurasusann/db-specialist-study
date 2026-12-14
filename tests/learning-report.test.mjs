import test from 'node:test';
import assert from 'node:assert/strict';
import {reportableRefs,isReportable} from '../src/qualifications/db/reportable.mjs';
import {questionRef,questionKey} from '../src/core/question-ref.mjs';
import {createRevisionIndex} from '../src/core/revisions.mjs';
import {learnedVersion,needsRevisionReview} from '../src/qualifications/db/revision-learning.mjs';
import {anonymousId,reportPayload,sendReport} from '../src/core/report-client.mjs';
import {weightedSample} from '../src/am2-25-challenge-engine.mjs';
import {validate} from '../report-worker/intake.mjs';
const ref=questionRef('db-specialist','am2','2025:am2:1');
const id='12345678-1234-4234-8234-123456789abc';
const request='12345678-1234-4234-8234-123456789abd';
test('350 unique canonical public questions',()=>{
 assert.equal(reportableRefs.length,350);
 assert.equal(new Set(reportableRefs.map(questionKey)).size,350);
 assert.equal(isReportable(ref),true);
 assert.equal(isReportable(questionRef('db-specialist','pm1','2025:pm1:1')),false);
});
test('anonymous identity persists and storage failure does not block learning',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.deepEqual(anonymousId(storage,()=>id),{id,persistent:true});
 assert.equal(anonymousId(storage,()=>request).id,id);
 assert.equal(anonymousId({getItem(){throw Error()}},()=>id).persistent,false);
});
test('report payload matches intake and invalid submissions fail',()=>{
 const p=reportPayload(ref,'v1','answer',' test ',id,request,'token');
 assert.equal(validate(p).detail,'test');
 assert.throws(()=>reportPayload(ref,'v1','bad','x',id,request,'token'));
 assert.throws(()=>reportPayload(ref,'v1','answer',' ',id,request,'token'));
});
test('transport rejects missing or insecure endpoints and handles errors',async()=>{
 const p=reportPayload(ref,'v1','answer','x',id,request,'token');
 await assert.rejects(sendReport('http://example.org/api/reports',p,()=>assert.fail()));
 await assert.rejects(sendReport('https://example.org/api/reports',p,async()=>({status:503})));
 assert.equal(await sendReport('https://example.org/api/reports',p,async(url,opts)=>{
  assert.equal(opts.credentials,'omit');assert.deepEqual(JSON.parse(opts.body),p);
  return {status:201,json:async()=>({report_id:id})};
 }),id);
});
test('revision baseline, public fields, minor and important revision, legacy records',()=>{
 const minor={questionRef:ref,version:'v2',date:'2026-12-14',category:'question',summary:'表記調整',important:false,privateId:'private'};
 const major={...minor,version:'v3',important:true,summary:'内容調整'};
 const baseline=createRevisionIndex(), small=createRevisionIndex([minor]), index=createRevisionIndex([major,minor]);
 assert.equal(baseline.version(ref),'v1');assert.deepEqual(baseline.history(ref),[]);
 assert.equal(needsRevisionReview('am2',ref.questionId,{},small),false);
 assert.equal(needsRevisionReview('am2',ref.questionId,{},index),true);
 assert.equal(needsRevisionReview('am2',ref.questionId,{learnedVersion:'v3'},index),false);
 assert.equal(learnedVersion('am2',ref.questionId,index),'v3');
 assert.equal(Object.hasOwn(index.history(ref)[0],'privateId'),false);
 assert.throws(()=>createRevisionIndex([minor,minor]));
});
test('challenge gives revised mastered question priority without mutating progress',()=>{
 const pool=[{id:'a'},{id:'b'}],progress={a:{level:'mastered'},b:{level:'review'}};
 assert.equal(weightedSample(pool,progress,1,[],()=>0.5,q=>q.id==='a')[0].id,'a');
 assert.equal(progress.a.level,'mastered');
});

import {createTurnstileVerifier} from '../src/core/turnstile-verifier.mjs';
test('Turnstile fresh challenge per submission and cleanup on success or error',async()=>{
 const options=[],removed=[];let cleaned=0;
 const container={replaceChildren(){cleaned++;}};
 const win={turnstile:{render(el,opt){assert.equal(el,container);options.push(opt);queueMicrotask(()=>options.length===2?opt['error-callback']():opt.callback('token-'+options.length));return 'w'+options.length;},remove(id){removed.push(id);}}};
 const verify=createTurnstileVerifier('public-test-key',{win,timeout:1000});
 assert.equal(await verify(container),'token-1');
 await assert.rejects(verify(container));
 assert.equal(await verify(container),'token-3');
 assert.deepEqual(removed,['w1','w2','w3']);assert.equal(cleaned,3);
 assert.ok(options.every(o=>o.action==='report'&&o.sitekey==='public-test-key'));
});
