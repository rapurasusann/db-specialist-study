import test from 'node:test';
import assert from 'node:assert/strict';
import {nextMastery,masteryWeight,aggregateMastery} from '../src/qualifications/db/mastery-engine.mjs';
import {masteryQuestionId} from '../src/qualifications/db/mastery-identity.mjs';
test('first correct is 30, second 51, wrong halves',()=>{assert.equal(nextMastery(0,true),30);assert.equal(nextMastery(30,true),51);assert.equal(nextMastery(51,false),25.5)});
test('repeated correct never rounds to full mastery',()=>{let s=0;for(let i=0;i<100;i++)s=nextMastery(s,true);assert.equal(s,99.9);assert.ok(s.toFixed(1)!=='100.0')});
test('lower mastery receives greater weight',()=>{assert.equal(masteryWeight(0),100);assert.ok(masteryWeight(30)>masteryWeight(90));assert.equal(masteryWeight(100),1)});
test('alias events combine; repeated and revealed attempts excluded',()=>{const a='2023:am2:3',b='2025:am2:2';assert.equal(masteryQuestionId(a),masteryQuestionId(b));const e=(id,questionId,presentationId,at,correct,answerSeen=false)=>({id,questionId,presentationId,at,correct,answerSeen});const events=[e('1',a,'p1',1,true),e('2',b,'p1',2,true),e('3',b,'p2',3,true,true),e('4',b,'p3',4,true),e('5',a,'p4',5,false)];const r=aggregateMastery(events,b);assert.equal(r.score,25.5);assert.equal(r.attempts,3);assert.equal(r.correctCount,2);assert.deepEqual(r,aggregateMastery(events,a));});
test('unseen stays zero; invalid scores rejected',()=>{assert.equal(aggregateMastery([],'2025:am1:1').score,0);assert.throws(()=>nextMastery(NaN,true));assert.throws(()=>masteryWeight(-1));});
