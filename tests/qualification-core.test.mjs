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

import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {catalog,builtInYears} from '../src/qualifications/db/catalog.mjs';
import {deriveState,validateResume,buildStates,summarize,candidates,getLearningActions,getDbOverview} from '../src/qualifications/db/learning.mjs';
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('catalog matches actual built-in question sources and term/group IDs',async()=>{
 const html=source('index.html'), start=html.indexOf('const initial='), end=html.indexOf('const AFTERNOON_LEARNING_ENABLED',start);
 assert.ok(start>=0&&end>start);
 const initEnd=html.indexOf('\n};',start)+3;
 const transStart=html.indexOf('const transcribed = {',initEnd),transEnd=html.indexOf('\n};',transStart)+3;
 assert.ok(initEnd>start&&transEnd>transStart);
 const ctx=vm.createContext({ROOT:'https://example.test/'});
 vm.runInContext(html.slice(start,initEnd)+'\n'+html.slice(transStart,transEnd),ctx);
 vm.runInContext(source('src/am2-2025-questions.js'),ctx);
 vm.runInContext(source('src/am2-2025-original-completion.js'),ctx);
 const initial=vm.runInContext('initial',ctx), transcribed=vm.runInContext('transcribed',ctx);
 assert.equal(initial.courses.find(c=>c.id==='am1').count,builtInYears[2025].am1);
 assert.equal(initial.courses.find(c=>c.id==='am2').count,builtInYears[2025].am2);
 for(let n=1;n<=builtInYears[2025].am2;n++)assert.ok(transcribed['2025:am2:'+n]?.options);
 for(let y=2016;y<=2024;y++){
  const src=source(y===2024?'src/am2-archive-2024.js':'src/am2-archive-'+y+'-data.js');
  const marker=y===2024?'const entry=':'const archive'+y+'Data=';
  const start=src.indexOf(marker)+marker.length;
  const end=y===2024?src.indexOf(';\nconst entries=',start):src.lastIndexOf(';');
  const entry=JSON.parse(src.slice(start,end));
  const count=entry.courses.find(c=>c.id==='am2').count;
  assert.equal(count,builtInYears[y].am2);
  for(let n=1;n<=count;n++)assert.ok(entry.questions['am2:'+n]?.options);
 }
 const load=async path=>import('data:text/javascript;base64,'+Buffer.from(source(path)).toString('base64'));
 const {termQuestions}=await load('src/term-understanding-questions.js');
 const {termGroups}=await load('src/term-learning-groups.js');
 assert.deepEqual(catalog.terms,termQuestions.map(q=>({id:q.id,label:q.term})));
 assert.deepEqual(catalog.groups,termGroups.map(g=>({id:g.id,ids:g.ids})));
 assert.equal(catalog.terms.length,70);
});
test('DB states preserve legacy assessment and due rules',()=>{
 const now=Date.parse('2026-12-14T00:00:00Z');
 assert.deepEqual(deriveState('am2',{level:'mastered',correct:false},now),{seen:true,mastered:true,wrong:false,due:true});
 assert.equal(deriveState('am2',{attempts:2,correct:true,streak:2,level:'review'},now).mastered,false);
 assert.equal(deriveState('term',{attempts:2,correct:true,streak:2,updatedAt:'2026-12-07T00:00:00Z'},now).due,true);
 assert.equal(deriveState('term',{attempts:2,correct:true,streak:2,updatedAt:'2026-12-08T00:00:00Z'},now).due,false);
});
test('overview and recommendations use actual catalog counts and distinguish corrupt history',()=>{
 const empty=getDbOverview(storage({}));
 assert.equal(empty.summary[0].total,250);assert.equal(empty.summary[1].total,70);
 assert.equal(empty.actions[0].action,'start');assert.equal(empty.actions[0].sessionSize,10);
 const vals={'db-study-progress-v1':JSON.stringify({'2025:am2:15':{attempts:1,correct:false,level:'review'}})};
 const o=getDbOverview(storage(vals));assert.equal(o.actions[0].action,'review');assert.equal(o.actions[0].count,1);assert.equal(o.actions[1].count,319);
 assert.equal(getDbOverview(storage({'db-study-progress-v1':'broken'})).status,'unavailable');
 const rows=buildStates(readDbSnapshot(storage(vals))).rows;
 assert.equal(candidates(rows,'challenge').length,250);
 assert.equal(getLearningActions(rows.map(x=>({...x,seen:true,mastered:true,wrong:false,due:false})))[0].action,'challenge');
 assert.equal(getLearningActions([]).length,0);
 assert.equal(summarize([])[0].coverage,null);
});
test('resume validates past ranges, term groups and stopped materials',()=>{
 const p={qualification:'db-specialist',kind:'past',year:2025,courseId:'am1',number:30,scope:'year',filter:'all'};
 assert.equal(validateResume(p).questionRef.questionId,'2025:am1:30');
 assert.equal(validateResume({...p,number:31}),null);
 assert.equal(validateResume({...p,courseId:'pm1'}),null);
 assert.equal(validateResume({...p,year:2024}),null);
 const t={qualification:'db-specialist',kind:'term',id:'nf-1',groupId:'normalization',filter:'all'};
 assert.equal(validateResume(t).questionRef.questionId,'nf-1');
 assert.equal(validateResume({...t,groupId:'isolation'}),null);
});
