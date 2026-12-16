import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleMastery,itemIdentity} from '../src/qualifications/db/mastery-sampling.mjs';
const pool=[{id:'2025:am2:2'},{id:'2023:am2:3'},{id:'2025:am2:4'},{id:'nf-1',group:'term'}];
const events=Array.from({length:20},(_,i)=>({id:'e'+i,presentationId:'p'+i,questionId:'2025:am2:4',at:i,correct:true,answerSeen:false}));
test('canonical duplicates never appear together',()=>{const result=sampleMastery(pool,[],25,{random:()=>0.5});assert.equal(result.length,3);assert.equal(new Set(result.map(itemIdentity)).size,3)});
test('unanswered beats high mastery for equal random draw',()=>{assert.notEqual(sampleMastery(pool,events,1,{random:()=>0.5})[0].id,'2025:am2:4')});
test('high mastery remains eligible and avoidance uses aliases',()=>{assert.equal(sampleMastery(pool,events,3,{random:()=>0.5}).length,3);assert.ok(sampleMastery(pool,events,2,{avoid:['2025:am2:2'],random:()=>0.5}).every(q=>itemIdentity(q)!=='2023:am2:3'))});
