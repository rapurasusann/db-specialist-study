import test from 'node:test';import assert from 'node:assert/strict';import {summarizeMastery,masteryState} from '../src/qualifications/db/mastery-summary.mjs';
const events=[{id:'a',presentationId:'a',questionId:'2025:am2:2',at:1,correct:true,answerSeen:false}];
test('alias counted once and unanswered included in average',()=>assert.deepEqual(summarizeMastery(['2025:am2:2','2023:am2:3','2025:am2:4'],events),{total:2,seen:1,mastered:0,coverage:50,retention:15}));
test('vocabulary independent and automatic state',()=>{assert.equal(masteryState(events,'term:nf-1').state,'unseen');assert.equal(masteryState(events,'2023:am2:3').state,'review');});
