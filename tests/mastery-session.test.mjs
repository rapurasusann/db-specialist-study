import test from 'node:test';
import assert from 'node:assert/strict';
import {recordIndependentAnswer,masteryFor} from '../src/qualifications/db/mastery-session.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
test('past modes share aliases but vocabulary remains independent',()=>{const s=memory();recordIndependentAnswer(s,'2025:am2:2','normal',true);recordIndependentAnswer(s,'2023:am2:3','challenge',true);assert.equal(masteryFor(s,'2025:am2:2').score,51);assert.equal(masteryFor(s,'term:nf-1').score,0);recordIndependentAnswer(s,'term:nf-1','term',true);assert.equal(masteryFor(s,'term:nf-1').score,30);assert.equal(masteryFor(s,'2023:am2:3').score,51)});
test('revealed answers and repeat submission do not add mastery',()=>{const s=memory();recordIndependentAnswer(s,'2025:am2:2','a',true,true);recordIndependentAnswer(s,'2025:am2:2','b',true);recordIndependentAnswer(s,'2025:am2:2','b',true);assert.equal(masteryFor(s,'2025:am2:2').score,30);assert.equal(masteryFor(s,'2025:am2:2').attempts,1)});
