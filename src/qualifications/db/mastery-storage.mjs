// MASTERY-04: local ledger, with a one-time legacy snapshot.
import {readStored,readRecordMap,isRecord} from '../../core/history/read.mjs';
import {legacyMasteryEvents,mergeMasteryEvents} from './mastery-migration.mjs';
export const MASTERY_KEY='db-study-mastery-v1';
export function validMasteryLedger(value){
 return isRecord(value)&&value.version===1&&Array.isArray(value.events)&&value.events.every(e=>isRecord(e)&&typeof e.id==='string'&&!!e.id&&typeof e.questionId==='string'&&!!e.questionId.trim()&&typeof e.presentationId==='string'&&!!e.presentationId&&Number.isFinite(e.at)&&typeof e.correct==='boolean'&&typeof e.answerSeen==='boolean')&&new Set(value.events.map(e=>e.id)).size===value.events.length;
}
export function readMasteryLedger(storage){return readStored(storage,MASTERY_KEY,validMasteryLedger);}
function write(storage,value){
 if(!validMasteryLedger(value))return {status:'invalid'};
 try{const raw=JSON.stringify(value);storage.setItem(MASTERY_KEY,raw);if(storage.getItem(MASTERY_KEY)!==raw)return {status:'unavailable'};return {status:'ok',value};}catch{return {status:'unavailable'};}
}
export function initializeMasteryLedger(storage){
 const current=readMasteryLedger(storage);
 if(current.status!=='missing')return current;
 const past=readRecordMap(storage,'db-study-progress-v1'),term=readRecordMap(storage,'db-study-terms-v1');
 if([past,term].some(r=>r.status==='invalid'))return {status:'invalid'};
 if([past,term].some(r=>r.status==='unavailable'))return {status:'unavailable'};
 return write(storage,{version:1,events:legacyMasteryEvents(past.value,term.value)});
}
export function appendMasteryEvent(storage,event){
 const current=initializeMasteryLedger(storage);
 if(current.status!=='ok')return current;
 if(!validMasteryLedger({version:1,events:[event]}))return {status:'invalid'};
 return write(storage,{version:1,events:mergeMasteryEvents(current.value.events,[event])});
}
