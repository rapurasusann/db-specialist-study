import test from 'node:test';
import assert from 'node:assert/strict';
import {legacyMasteryEvents,mergeMasteryEvents} from '../src/qualifications/db/mastery-migration.mjs';
import {aggregateMastery} from '../src/qualifications/db/mastery-engine.mjs';
test('manual evaluation only does not become mastery',()=>{assert.deepEqual(legacyMasteryEvents({'2025:am2:1':{level:'mastered'}}),[])});
test('last result only, original untouched',()=>{const p={'2025:am2:2':{attempts:20,streak:10,correct:true,level:'mastered'}};const original=JSON.stringify(p);const e=legacyMasteryEvents(p);assert.equal(e.length,1);assert.equal(aggregateMastery(e,'2025:am2:2').score,30);assert.equal(JSON.stringify(p),original);assert.equal(e[0].timestampKnown,false)});
test('known duplicates share results and migration is idempotent',()=>{const p={'2023:am2:3':{attempts:2,correct:true,updatedAt:'2026-01-01T00:00:00Z'},'2025:am2:2':{attempts:1,correct:false,updatedAt:'2026-02-01T00:00:00Z'}};const e=legacyMasteryEvents(p);const m=mergeMasteryEvents(e,legacyMasteryEvents(p));assert.equal(m.length,2);assert.equal(aggregateMastery(m,'2025:am2:2').score,15)});
test('am1 and terms included, afternoon and malformed records excluded',()=>{const e=legacyMasteryEvents({'2025:am1:30':{attempts:1,correct:true},'2025:pm1:1':{attempts:1,correct:true},'2025:am2:1':{attempts:0,correct:true},'2025:am2:2':{attempts:1,correct:'true'}},{'nf-1':{attempts:2,correct:false}});assert.deepEqual(e.map(x=>x.questionId),['2025:am1:30','term:nf-1'])});
test('later migration cannot overwrite existing evidence',()=>{const e=legacyMasteryEvents({'2025:am2:2':{attempts:1,correct:true}});const later=legacyMasteryEvents({'2025:am2:2':{attempts:2,correct:false}});assert.deepEqual(mergeMasteryEvents(e,later),e)});
