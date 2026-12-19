import {questionKey} from '../../core/question-ref.mjs';
import {readStored,isRecord} from '../../core/history/read.mjs';

export const PROGRESS_KEY='qualification-study:toeic-lr:progress:v1';
const patterns={vocabulary:/^v-\d{4}$/,grammar:/^g-\d{4}$/,part5:/^p5-\d{4}$/};
const nonempty=v=>typeof v==='string'&&v.trim().length>0&&v.length<=256;
export function validEvent(e){
 if(!isRecord(e)||!nonempty(e.id)||!nonempty(e.presentationId)||!nonempty(e.materialVersion)||typeof e.correct!=='boolean'||e.answerSeen!==false||typeof e.at!=='string'||!Number.isFinite(Date.parse(e.at)))return false;
 const r=e.questionRef;
 if(!isRecord(r)||r.qualificationId!=='toeic-lr'||!Object.hasOwn(patterns,r.materialId)||!patterns[r.materialId].test(r.questionId)||typeof r.questionId!=='string')return false;
 try{questionKey(r);return true;}catch{return false;}
}
export function validProgress(v){
 if(!isRecord(v)||v.version!==1||!Array.isArray(v.events))return false;
 const ids=new Set(), presentations=new Set();
 for(const e of v.events){
  if(!validEvent(e)||ids.has(e.id)||presentations.has(e.presentationId))return false;
  ids.add(e.id);presentations.add(e.presentationId);
 }
 return true;
}
export function readProgress(storage){
 return readStored(storage,PROGRESS_KEY,validProgress);
}
export function appendAnswer(storage,event){
 if(!validEvent(event))return {status:'invalid-event'};
 const current=readProgress(storage);
 if(current.status!=='ok'&&current.status!=='missing')return current;
 const events=current.status==='ok'?current.value.events:[];
 const duplicate=events.find(e=>e.id===event.id||e.presentationId===event.presentationId);
 if(duplicate)return {status:duplicate.id===event.id&&duplicate.presentationId===event.presentationId&&questionKey(duplicate.questionRef)===questionKey(event.questionRef)&&duplicate.correct===event.correct&&duplicate.materialVersion===event.materialVersion&&duplicate.at===event.at?'duplicate':'conflict'};
 const clean={id:event.id,presentationId:event.presentationId,questionRef:{qualificationId:event.questionRef.qualificationId,materialId:event.questionRef.materialId,questionId:event.questionRef.questionId},materialVersion:event.materialVersion,at:event.at,correct:event.correct,answerSeen:false};
 try{storage.setItem(PROGRESS_KEY,JSON.stringify({version:1,events:[...events,clean]}));return {status:'saved'};}
 catch{return {status:'write-failed'};}
}
