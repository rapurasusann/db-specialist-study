import test from 'node:test';
import assert from 'node:assert/strict';
import {nextMastery,displayMastery,buildMastery,masteryLevel,summarizeMastery,priorityWeight,selectPriority,reviewReason,reviewCandidates,REVIEW_INTERVAL_MS} from '../src/qualifications/toeic/mastery.mjs';
import {questionKey} from '../src/core/question-ref.mjs';
const ref=(materialId='vocabulary',questionId='v-0001')=>({qualificationId:'toeic-lr',materialId,questionId});
const event=(id,correct,questionRef=ref())=>({id,presentationId:'p'+id,questionRef,correct,answerSeen:false,materialVersion:'v1',at:'2026-12-18T00:00:00Z'});
test('correct adds remaining 30 percent, incorrect halves',()=>{
 assert.equal(nextMastery(0,true),30);assert.equal(nextMastery(30,true),51);assert.equal(nextMastery(51,false),25.5);assert.equal(nextMastery(0,false),0);
});
test('cap and display never reach 100',()=>{
 let score=0;for(let i=0;i<1000;i++)score=nextMastery(score,true);
 assert.equal(score,99.9);assert.equal(displayMastery(score),99.9);assert.throws(()=>nextMastery(NaN,true));assert.throws(()=>nextMastery(100,true));
});
test('history folds by qualification and material identity in append order',()=>{
 const grammar=ref('grammar','g-0001');const states=buildMastery({version:1,events:[event('1',true),event('2',true,grammar),event('3',false),event('4',true)]});
 assert.equal(states.size,2);assert.equal(states.get(questionKey(ref())).score,40.5);assert.equal(states.get(questionKey(ref())).attempts,3);assert.equal(states.get(questionKey(grammar)).score,30);
});
test('invalid, duplicate, revealed and foreign history rejected',()=>{
 const e=event('1',true);
 for(const events of [[e,e],[{...e,answerSeen:true}],[{...e,questionRef:{...e.questionRef,qualificationId:'db'}}]])assert.throws(()=>buildMastery({version:1,events}));
 assert.equal(buildMastery({version:1,events:[]}).size,0);
});
test('classification distinguishes unanswered and zero score',()=>{
 assert.equal(masteryLevel(undefined),'unanswered');assert.equal(masteryLevel({score:0}),'weak');assert.equal(masteryLevel({score:49.9}),'weak');assert.equal(masteryLevel({score:50}),'learning');assert.equal(masteryLevel({score:90}),'mastered');
});

test('summary includes unanswered units and excludes out-of-catalog IDs',()=>{
 const materials=[{materialId:'vocabulary',label:'Vocabulary',total:2},{materialId:'grammar',label:'Grammar',total:1}];
 const progress={status:'ok',value:{version:1,events:[event('1',true),event('2',true,ref('vocabulary','v-9999'))]}};
 const [v,g]=summarizeMastery(progress,materials);
 assert.equal(v.answered,1);assert.equal(v.coverage,50);assert.equal(v.retention,15);assert.equal(g.retention,0);
 assert.equal(summarizeMastery({status:'invalid'},materials)[0].retention,null);
 assert.equal(summarizeMastery({status:'missing'},materials)[0].coverage,0);
});

test('priority weights favor unanswered and weak while mastered remain eligible',()=>{
 assert.equal(priorityWeight(undefined),125);assert.equal(priorityWeight({score:0}),100);
 assert.ok(priorityWeight({score:30})>priorityWeight({score:90}));
 assert.ok(priorityWeight({score:99.9})>0);
});
test('weighted selection is unique, respects exclusions and shortage',()=>{
 const a=ref(),b=ref('vocabulary','v-0002'),c=ref('vocabulary','v-0003');
 const states=new Map([[questionKey(a),{score:99.9}]]);
 assert.deepEqual(selectPriority([a,b,b,c],states,30,{exclude:new Set([questionKey(c)]),random:()=>0.5}),[b,a]);
 assert.deepEqual(selectPriority([a],states,0),[]);
 assert.throws(()=>selectPriority([a],states,1,{random:()=>1}));
});

test('review reasons distinguish weak, new, learning, revision and seven-day retention',()=>{
 const lastAnsweredAt='2026-12-01T00:00:00Z',last=Date.parse(lastAnsweredAt);
 assert.equal(reviewReason(undefined,{now:last}),'unanswered');
 assert.equal(reviewReason({score:49,lastAnsweredAt},{now:last}),'weak');
 assert.equal(reviewReason({score:50,lastAnsweredAt},{now:last}),'learning');
 assert.equal(reviewReason({score:90,lastAnsweredAt},{now:last+REVIEW_INTERVAL_MS-1}),null);
 assert.equal(reviewReason({score:90,lastAnsweredAt},{now:last+REVIEW_INTERVAL_MS}),'retention-check');
 assert.equal(reviewReason({score:99,lastAnsweredAt},{now:last,importantRevision:true}),'revision');
});
test('review candidates are ordered, unique, limited and omit recently mastered',()=>{
 const refs=Array.from({length:5},(_,i)=>ref('vocabulary','v-'+String(i+1).padStart(4,'0')));
 const lastAnsweredAt='2026-12-01T00:00:00Z',now=Date.parse(lastAnsweredAt)+REVIEW_INTERVAL_MS;
 const states=new Map([[questionKey(refs[0]),{score:90,lastAnsweredAt}],[questionKey(refs[1]),{score:30,lastAnsweredAt}],[questionKey(refs[3]),{score:60,lastAnsweredAt}],[questionKey(refs[4]),{score:99,lastAnsweredAt:new Date(now).toISOString()}]]);
 assert.deepEqual(reviewCandidates([...refs,refs[1]],states,{now}).map(x=>x.reason),['weak','unanswered','learning','retention-check']);
 assert.equal(reviewCandidates(refs,states,{now,limit:2}).length,2);
});

import {masterySnapshot,masteryText,modeQuestions,questionWeight} from '../src/qualifications/toeic/learning-ui.mjs';
import {getOverview} from '../src/qualifications/toeic/adapter.mjs';
import {PROGRESS_KEY} from '../src/qualifications/toeic/history.mjs';
test('screen filters, recommendation cohorts and challenge weights use same history',()=>{
 const rows=Array.from({length:30},(_,i)=>({questionId:'v-'+String(i+1).padStart(4,'0'),category:i<15?'office':'finance'}));
 const storage={getItem:k=>k===PROGRESS_KEY?JSON.stringify({version:1,events:[event('1',true),event('2',false,ref('vocabulary','v-0002'))]}):null};
 const snapshot=masterySnapshot(storage);
 assert.equal(masteryText(snapshot,'vocabulary','v-0001'),'30%（苦手）');
 assert.equal(masteryText(snapshot,'vocabulary','v-0002'),'0%（苦手）');
 assert.equal(masteryText(snapshot,'vocabulary','v-0003'),'0%（未学習）');
 assert.deepEqual(modeQuestions(rows,'vocabulary','office','weak',snapshot),rows.slice(0,2));
 const initial=modeQuestions(rows,'vocabulary','office','initial',snapshot,{random:()=>0});
 assert.deepEqual(initial,rows.slice(2,12));
 const review=modeQuestions(rows,'vocabulary','all','review',snapshot);
 assert.equal(review.length,20);assert.deepEqual(review.slice(0,2),[rows[1],rows[0]]);
 assert.ok(questionWeight(snapshot,'vocabulary','v-0003')>questionWeight(snapshot,'vocabulary','v-0001'));
 const overview=getOverview(storage);assert.equal(overview.actions[0].params.studyMode,'review');assert.equal(overview.actions[0].sessionSize,20);assert.equal(overview.actions[1].params.studyMode,'initial');assert.equal(overview.actions[1].sessionSize,10);
 const invalid=masterySnapshot({getItem:()=>'{'});assert.equal(invalid.available,false);assert.equal(questionWeight(invalid,'vocabulary','v-0001'),1);assert.deepEqual(modeQuestions(rows,'vocabulary','all','review',invalid),[]);assert.deepEqual(modeQuestions(rows,'vocabulary','all','all',invalid),rows);
});

import {createRevisionIndex} from '../src/core/revisions.mjs';
import {revisedKeysFor} from '../src/qualifications/toeic/learning-ui.mjs';
test('important revisions prioritize learned questions without resetting history',()=>{
 const a=ref(),b=ref('vocabulary','v-0002'),c=ref('vocabulary','v-0003'),g=ref('grammar','g-0001');
 const revision=(questionRef,version,important)=>({questionRef,version,date:'2026-12-18',category:'explanation',summary:'Fixture only',important});
 const index=createRevisionIndex([revision(a,'v2',true),revision(b,'v2',false),revision(c,'v2',true),revision(g,'v2',true)]);
 const events=[...Array.from({length:8},(_,i)=>event('a'+i,true,a)),...Array.from({length:8},(_,i)=>event('b'+i,true,b)),event('g',true,g)];
 const storage={getItem:k=>k===PROGRESS_KEY?JSON.stringify({version:1,events}):null};
 const snapshot=masterySnapshot(storage),score=snapshot.states.get(questionKey(a)).score,rows=[a,b,c].map(r=>({questionId:r.questionId,category:'office',version:'v2'}));
 const now=Date.parse(events[0].at);
 assert.ok(score>=90);assert.deepEqual([...revisedKeysFor([a,b,c],snapshot,index)],[questionKey(a)]);
 assert.match(masteryText(snapshot,'vocabulary',a.questionId,index),/重要改訂：要復習/);
 assert.doesNotMatch(masteryText(snapshot,'vocabulary',b.questionId,index),/要復習/);
 assert.doesNotMatch(masteryText(snapshot,'vocabulary',c.questionId,index),/要復習/);
 assert.deepEqual(modeQuestions(rows,'vocabulary','all','review',snapshot,{now,revisionIndex:index}).map(q=>q.questionId),[a.questionId,c.questionId]);
 assert.equal(questionWeight(snapshot,'vocabulary',a.questionId,index),125);
 assert.match(getOverview(storage,{revisionIndex:index}).actions[0].reason,/重要改訂 1問/);
 assert.equal(snapshot.states.get(questionKey(a)).score,score);
 assert.deepEqual(reviewCandidates([b,a],new Map([[questionKey(a),{score:99}],[questionKey(b),{score:0}]]),{revisedKeys:new Set([questionKey(a)]),now,limit:1})[0].ref,a);
 events.push({...event('after',true,a),materialVersion:'v2'});
 const refreshed=masterySnapshot(storage);
 assert.equal(revisedKeysFor([a],refreshed,index).size,0);
 assert.ok(refreshed.states.get(questionKey(a)).score>score);
 assert.doesNotMatch(masteryText(refreshed,'vocabulary',a.questionId,index),/要復習/);
 assert.ok(!modeQuestions(rows,'vocabulary','all','review',refreshed,{now,revisionIndex:index}).some(q=>q.questionId===a.questionId));
});
