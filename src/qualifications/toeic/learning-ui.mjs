import {revisions} from './revisions.mjs';
import {questionKey} from '../../core/question-ref.mjs';
import {readProgress} from './history.mjs';
import {buildMastery,displayMastery,masteryLevel,priorityWeight,selectPriority,reviewCandidates} from './mastery.mjs';
export const modeLabels=Object.freeze({all:'すべて',unanswered:'未学習',weak:'苦手',learning:'学習中',mastered:'習得済み',initial:'初回学習（最大10問）',review:'復習（最大20問）',priority:'苦手優先（最大20問）'});
const labels={unanswered:'未学習',weak:'苦手',learning:'学習中',mastered:'習得済み'};
export const refFor=(materialId,questionId)=>({qualificationId:'toeic-lr',materialId,questionId});
export function masterySnapshot(storage){
 try{const progress=readProgress(storage);return ['ok','missing'].includes(progress.status)?{available:true,states:buildMastery(progress.value??{version:1,events:[]})}:{available:false,states:new Map()};}
 catch{return {available:false,states:new Map()};}
}
export function stateFor(snapshot,materialId,questionId){return snapshot.states.get(questionKey(refFor(materialId,questionId)));}
export function needsRevisionReview(snapshot,ref,index=revisions){
 const state=snapshot.states.get(questionKey(ref));
 return snapshot.available&&!!state&&index.needsReview(ref,state.materialVersion);
}
export function revisedKeysFor(refs,snapshot,index=revisions){
 return new Set(refs.filter(ref=>needsRevisionReview(snapshot,ref,index)).map(questionKey));
}
export function masteryText(snapshot,materialId,questionId,index=revisions){
 if(!snapshot.available)return '取得不可';
 const state=stateFor(snapshot,materialId,questionId);
 return state?displayMastery(state.score)+'%（'+labels[masteryLevel(state)]+'）'+(needsRevisionReview(snapshot,refFor(materialId,questionId),index)?' ・ 重要改訂：要復習':''):'0%（未学習）';
}
export function modeQuestions(questions,materialId,category,mode,snapshot,{random=Math.random,now=Date.now(),revisionIndex=revisions}={}){
 const rows=questions.filter(q=>category==='all'||q.category===category);
 if(mode==='all')return rows;
 if(!snapshot.available)return [];
 const refs=rows.map(q=>refFor(materialId,q.questionId));
 const revisedKeys=revisedKeysFor(refs,snapshot,revisionIndex);
 const byId=new Map(rows.map(q=>[q.questionId,q]));
 let selected;
 if(mode==='initial')selected=selectPriority(refs.filter(r=>!snapshot.states.has(questionKey(r))),snapshot.states,10,{random});
 else if(mode==='priority')selected=selectPriority(refs,snapshot.states,20,{random,revisedKeys});
 else if(mode==='review')selected=reviewCandidates(refs,snapshot.states,{now,revisedKeys,limit:20}).map(x=>x.ref);
 else return rows.filter(q=>masteryLevel(stateFor(snapshot,materialId,q.questionId))===mode);
 return selected.map(r=>byId.get(r.questionId));
}
export function questionWeight(snapshot,materialId,questionId,index=revisions){return snapshot.available?priorityWeight(stateFor(snapshot,materialId,questionId),{importantRevision:needsRevisionReview(snapshot,refFor(materialId,questionId),index)}):1;}
