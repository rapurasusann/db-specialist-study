import test from 'node:test';
import assert from 'node:assert/strict';
import {nextMastery,displayMastery,buildMastery,masteryLevel,summarizeMastery,priorityWeight,selectPriority} from '../src/qualifications/toeic/mastery.mjs';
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
