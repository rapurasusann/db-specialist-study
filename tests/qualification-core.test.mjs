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
test('registry permits published qualifications and blocks unknown qualifications/actions',async()=>{
 assert.equal(listQualifications().length,2); assert.equal(getQualification('toeic-lr').published,true);
 assert.equal(canStart('toeic-lr','start'),false); assert.equal(canStart('unknown','start'),false);
 assert.equal(canStart('db-specialist','resume'),true); assert.equal(canStart('db-specialist','https://evil.example'),false);
 assert.ok(await loadQualification('toeic-lr')); for(const action of ['vocabulary','grammar','part5','challenge'])assert.equal(canStart('toeic-lr',action),true); assert.equal(typeof (await loadQualification('db-specialist')).readDbHistory,'function');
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
import {deriveState,validateResume,buildStates,summarize,candidates,recommendationCandidates,getLearningActions,getDbOverview} from '../src/qualifications/db/learning.mjs';
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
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
 assert.equal(empty.summary[0].total,30);assert.equal(empty.summary[1].total,224);assert.equal(empty.summary[2].total,70);
 assert.equal(empty.actions[0].action,'start');assert.equal(empty.actions[0].sessionSize,10);
 const vals={'db-study-progress-v1':JSON.stringify({'2025:am2:15':{attempts:1,correct:false,level:'review'}})};
 const o=getDbOverview(storage(vals));assert.equal(o.actions[0].action,'review');assert.equal(o.actions[0].count,1);assert.equal(o.actions[1].count,323);
 assert.equal(getDbOverview(storage({'db-study-progress-v1':'broken'})).status,'unavailable');
 const rows=buildStates(readDbSnapshot(storage(vals))).rows;
 assert.equal(candidates(rows,'challenge').length,224);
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

import {exportBackup,planRestore,restoreBackup,rawRetreat,PORTAL_KEY,RESUME_MAP} from '../src/core/history/backup.mjs';
const memory=initial=>{const data=new Map(Object.entries(initial));return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),data};};
test('backup excludes credentials and preserves other qualifications',()=>{
 const m=memory({'db-study-progress-v1':'{"2025:am2:1":{"attempts":1,"unknown":2}}','db-study-learning-assistance-v1':'off','db-study-cloud-session-v1':'secret','qualification-study:toeic-lr:progress:v1':'{"version":1,"events":[]}',[PORTAL_KEY]:'{"lastQualificationId":"db-specialist"}'});
 const b=exportBackup(m,'all');
 assert.equal(b.qualifications['db-specialist']['db-study-learning-assistance-v1'],'off');
 assert.equal(JSON.stringify(b).includes('secret'),false);
 assert.equal(Object.hasOwn(exportBackup(m,'qualification'),'portal'),false);
 const target=memory({'qualification-study:toeic-lr:progress:v1':'untouched'});
 assert.equal(restoreBackup(target,b).status,'ok');
 assert.equal(target.getItem('db-study-learning-assistance-v1'),'off');
 assert.equal(target.getItem('qualification-study:toeic-lr:progress:v1'),'{"version":1,"events":[]}');
 assert.equal(JSON.parse(target.getItem('db-study-progress-v1'))['2025:am2:1'].unknown,2);
});
test('legacy restore affects only progress and years; rejects invalid data before writing',()=>{
 const m=memory({'db-study-terms-v1':'{"nf-1":{"attempts":2}}','db-study-cloud-user':'private'});
 const b={format:'db-study-backup-v1',progress:{'2025:am2:2':{correct:true}},years:{}};
 assert.equal(restoreBackup(m,b).status,'ok');
 assert.equal(m.getItem('db-study-terms-v1'),'{"nf-1":{"attempts":2}}');
 assert.equal(m.getItem('db-study-cloud-user'),'private');
 const before=[...m.data];
 assert.throws(()=>restoreBackup(m,{...b,years:{2025:{year:2025,courses:[]}}}));
 assert.throws(()=>planRestore({format:'qualification-study-backup-v1',scope:'all',qualifications:{'db-specialist':{'db-study-cloud-user':'x'}}}));
 assert.deepEqual([...m.data],before);
});
test('restore rolls back partial writes and recovery handles absent keys',()=>{
 const m=memory({'db-study-progress-v1':'{}'});
 const b={format:'db-study-backup-v1',progress:{x:{attempts:1}},years:{}};
 const retreat=rawRetreat(m,b),original=m.setItem;
 let failed=false;m.setItem=(k,v)=>{if(k==='db-study-years-v1'&&!failed){failed=true;throw Error('quota');}original(k,v);};
 assert.equal(restoreBackup(m,b).status,'rolled-back');
 assert.equal(m.getItem('db-study-progress-v1'),'{}');assert.equal(m.getItem('db-study-years-v1'),null);
 assert.equal(restoreBackup(m,b).status,'ok');
 assert.equal(restoreBackup(m,retreat).status,'ok');
 assert.equal(m.getItem('db-study-years-v1'),null);
});
test('per-material positions remain independent',()=>{
 const p={qualification:'db-specialist',kind:'past',year:2025,courseId:'am2',number:15,scope:'all',filter:'all'};
 const t={qualification:'db-specialist',kind:'term',id:'nf-1',filter:'all'};
 const m=memory({[RESUME_MAP]:JSON.stringify({am2:p,term:t})});
 const b=exportBackup(m);
 assert.deepEqual(b.qualifications['db-specialist'][RESUME_MAP],{am2:p,term:t});
 assert.throws(()=>planRestore({...b,qualifications:{'db-specialist':{[RESUME_MAP]:{am1:p}}}}));
});

test('recommendation cards and sessions share disjoint candidate sets',()=>{
 const row=(id,flags)=>({questionRef:{materialId:'am2',questionId:id},seen:true,mastered:false,wrong:false,due:false,...flags});
 const rows=[row('revised',{mastered:true,revisionDue:true,due:true}),row('wrong',{wrong:true,due:true}),row('new',{seen:false}),row('learning',{due:true}),row('due',{mastered:true,due:true})];
 assert.deepEqual(recommendationCandidates(rows,'review').map(x=>x.questionRef.questionId),['revised','wrong']);
 assert.deepEqual(recommendationCandidates(rows,'unseen').map(x=>x.questionRef.questionId),['new']);
 assert.deepEqual(recommendationCandidates(rows,'learning').map(x=>x.questionRef.questionId),['learning']);
 assert.deepEqual(recommendationCandidates(rows,'due').map(x=>x.questionRef.questionId),['due']);
 for(const action of getLearningActions(rows))assert.equal(action.count,recommendationCandidates(rows,action.action).length);
 assert.match(getLearningActions(rows)[0].reason,/重要改訂/);
});

import {PROGRESS_KEY} from '../src/qualifications/toeic/history.mjs';
import {RESUME_KEY} from '../src/qualifications/toeic/resume.mjs';
const ref={qualificationId:'toeic-lr',materialId:'vocabulary',questionId:'v-0001'};
const event={id:'e1',presentationId:'p1',questionRef:ref,materialVersion:'1',at:'2026-12-18T00:00:00Z',correct:true,answerSeen:false};
const position={questionRef:ref,mode:'normal',filter:'all',at:event.at};
const toeicData={[PROGRESS_KEY]:JSON.stringify({version:1,events:[event]}),[RESUME_KEY]:JSON.stringify({version:1,last:position,byMaterial:{vocabulary:position}})};
test('TOEIC round trip and qualification scope preserve unrelated data',()=>{
 const source=memory({...toeicData,'db-study-progress-v1':'{}',[PORTAL_KEY]:'{"lastQualificationId":"toeic-lr"}'});
 const single=exportBackup(source,'qualification','toeic-lr');
 assert.deepEqual(Object.keys(single.qualifications),['toeic-lr']);assert.equal(single.portal,undefined);
 const target=memory({'db-study-progress-v1':'{"x":{"correct":true}}'});
 assert.equal(restoreBackup(target,single).status,'ok');
 for(const [k,v] of Object.entries(toeicData))assert.equal(target.getItem(k),v);
 assert.equal(target.getItem('db-study-progress-v1'),'{"x":{"correct":true}}');
 const all=exportBackup(source);assert.equal(restoreBackup(target,all).status,'ok');
 assert.equal(target.getItem(PORTAL_KEY),'{"lastQualificationId":"toeic-lr"}');
});
test('old backup preserves TOEIC; invalid and cross-qualified keys rejected before write',()=>{
 const m=memory(toeicData);
 assert.equal(restoreBackup(m,{format:'db-study-backup-v1',progress:{},years:{}}).status,'ok');
 assert.equal(restoreBackup(m,{format:'qualification-study-backup-v1',scope:'all',qualifications:{'db-specialist':{'db-study-progress-v1':{}}}}).status,'ok');
 for(const [k,v] of Object.entries(toeicData))assert.equal(m.getItem(k),v);
 const before=[...m.data];
 for(const qualifications of [{'db-specialist':{[PROGRESS_KEY]:{version:1,events:[]}}},{'toeic-lr':{[PROGRESS_KEY]:{version:1,events:[event,event]}}},{'toeic-lr':{[RESUME_KEY]:{}}},{'unknown':{}}])assert.throws(()=>restoreBackup(m,{format:'qualification-study-backup-v1',scope:'all',qualifications}));
 assert.deepEqual([...m.data],before);
});
test('TOEIC partial write rollback and recovery',()=>{
 const m=memory({[PROGRESS_KEY]:'{"version":1,"events":[]}'});
 const backup=exportBackup(memory(toeicData),'qualification','toeic-lr');
 const retreat=rawRetreat(m,backup),original=m.setItem;let fail=true;
 m.setItem=(k,v)=>{if(k===RESUME_KEY&&fail){fail=false;throw Error('quota');}original(k,v);};
 assert.equal(restoreBackup(m,backup).status,'rolled-back');assert.equal(m.getItem(RESUME_KEY),null);
 assert.equal(m.getItem(PROGRESS_KEY),'{"version":1,"events":[]}');
 assert.equal(restoreBackup(m,backup).status,'ok');assert.equal(restoreBackup(m,retreat).status,'ok');assert.equal(m.getItem(RESUME_KEY),null);
});

test('report identity and local credentials never enter backup or restore plans',()=>{
 const p='qs-report-anonymous-id-v1',secret='fixture-reporter-id',m=memory({[p]:secret,'db-study-cloud-session-v1':'fixture local credential',[PROGRESS_KEY]:'{"version":1,"events":[]}'});
 const b=exportBackup(m,'all');
 assert.ok(!JSON.stringify(b).includes(secret));
 assert.ok(!JSON.stringify(b).includes(p));
 for(const input of [{format:'qualification-study-backup-v1',scope:'qualification',qualifications:{'toeic-lr':{[p]:secret}}},{format:'qualification-study-local-recovery-v1',values:{[p]:secret}}]){
  assert.throws(()=>planRestore(input));
  assert.throws(()=>restoreBackup(m,input));
  assert.equal(m.getItem(p),secret);
 }
});


test('unpublished TOEIC registry blocks valid actions and adapter loading',async()=>{
 const original=source('src/core/registry.mjs');
 const flag="published:true,entry:'qualifications/toeic/index.html'";
 assert.equal(original.split(flag).length,2);
 const isolated=original.replace(flag,"published:false,entry:'qualifications/toeic/index.html'");
 const registry=await import('data:text/javascript;base64,'+Buffer.from(isolated).toString('base64'));
 assert.equal(registry.getQualification('toeic-lr').published,false);
 for(const action of ['vocabulary','grammar','part5','challenge']){
  assert.equal(registry.canStart('toeic-lr',action),false);
  assert.equal(registry.resolveAction('toeic-lr',action,'https://example.test/study/'),null);
 }
 assert.equal(await registry.loadQualification('toeic-lr'),null);
});
test('published TOEIC actions resolve to registered routes',()=>{
 const root='https://example.test/study/';
 for(const [action,file] of Object.entries({vocabulary:'index.html',grammar:'grammar.html',part5:'part5.html',challenge:'part5-challenge.html'}))assert.equal(resolveAction('toeic-lr',action,root),root+'qualifications/toeic/'+file);
});
