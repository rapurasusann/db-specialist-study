import test from 'node:test';
import assert from 'node:assert/strict';
import {questionRef,questionKey} from '../src/core/question-ref.mjs';
import {listQualifications,getQualification,canStart,resolveAction,loadQualification} from '../src/core/registry.mjs';
import {readStored,readRecordMap} from '../src/core/history/read.mjs';
import {dbQuestionRef,readDbHistory,readDbSnapshot} from '../src/qualifications/db/history.mjs';
const storage = values => ({getItem:k=>Object.hasOwn(values,k)?values[k]:null});
test('structured identity separates qualifications and materials',()=>{
 const a=questionRef('db-specialist','am2','2025:am2:15');
 assert.notEqual(questionKey(a),questionKey(questionRef('toeic-lr','am2',a.questionId)));
 assert.notEqual(questionKey(a),questionKey(questionRef('db-specialist','term',a.questionId)));
 assert.deepEqual(JSON.parse(questionKey(a)),['db-specialist','am2','2025:am2:15']);
 assert.throws(()=>questionRef('','am2','x')); assert.throws(()=>questionRef('db-specialist','am2','\n'));
});
test('registry blocks unpublished and unknown qualifications/actions',async()=>{
 assert.equal(listQualifications().length,2); assert.equal(getQualification('toeic-lr').published,false);
 assert.equal(canStart('toeic-lr','start'),false); assert.equal(canStart('unknown','start'),false);
 assert.equal(canStart('db-specialist','resume'),true); assert.equal(canStart('db-specialist','https://evil.example'),false);
 assert.equal(await loadQualification('toeic-lr'),null); assert.equal(typeof (await loadQualification('db-specialist')).readDbHistory,'function');
});
test('route remains within registered site root',()=>{
 const root='https://example.github.io/db-specialist-study/';
 assert.equal(resolveAction('db-specialist','resume',root),root+'index.html?studyAction=resume');
 for(const id of ['toeic-lr','unknown']) assert.equal(resolveAction(id,'start',root),null);
 assert.equal(resolveAction('db-specialist','../evil',root),null);
 assert.equal(resolveAction('db-specialist','start','javascript:alert(1)'),null);
 assert.equal(resolveAction('db-specialist','start',root+'?x=1'),null);
});
test('storage distinguishes missing, invalid and inaccessible',()=>{
 assert.equal(readStored(storage({}),'x').status,'missing');
 for(const v of ['{','null','[]','1','"text"']) assert.equal(readStored(storage({x:v}),'x').status,'invalid');
 assert.equal(readStored({getItem(){throw Error('blocked')}},'x').status,'unavailable');
 assert.equal(readRecordMap(storage({x:'{"a":null}'}),'x').status,'invalid');
 assert.equal(readStored(storage({x:'{}'}),'x').status,'ok');
});
test('DB reads original key, preserves unknown attributes and never writes',()=>{
 const legacy={attempts:2,correct:true,extra:{a:1}};
 const values={'db-study-progress-v1':JSON.stringify({'2025:am2:15':legacy}),'db-study-terms-v1':JSON.stringify({'nf-1':{attempts:1,correct:false}})};
 const s=storage(values); s.setItem=()=>{throw Error('unexpected write')};
 const p=dbQuestionRef('am2','2025:am2:15');
 assert.deepEqual(readDbHistory(s,p),{status:'ok',value:legacy});
 assert.equal(readDbHistory(s,dbQuestionRef('am2','2025:am2:16')).status,'missing');
 assert.equal(readDbHistory(s,dbQuestionRef('term','nf-1')).value.correct,false);
 assert.equal(readDbHistory(s,questionRef('toeic-lr','am2','2025:am2:15')).status,'unsupported');
 assert.throws(()=>dbQuestionRef('am1','2025:am2:15')); assert.throws(()=>dbQuestionRef('pm1','2025:pm1:1'));
 assert.equal(readDbSnapshot(s).resume.status,'missing');
 assert.equal(readDbHistory(storage({'db-study-progress-v1':'broken'}),p).status,'invalid');
 assert.equal(readDbHistory(s,dbQuestionRef('term','toString')).status,'missing');
});
