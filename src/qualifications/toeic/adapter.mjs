import {revisions} from './revisions.mjs';
import {readProgress} from './history.mjs';
import {refFor,masterySnapshot,revisedKeysFor} from './learning-ui.mjs';
import {summarizeMastery,reviewCandidates} from './mastery.mjs';
import {readResume} from './resume.mjs';
export const methods=Object.freeze([
 Object.freeze({action:'vocabulary',label:'英単語・熟語',materialId:'vocabulary',total:500}),
 Object.freeze({action:'grammar',label:'英文法',materialId:'grammar',total:100}),
 Object.freeze({action:'part5',label:'Part 5',materialId:'part5',total:150}),
 Object.freeze({action:'challenge',label:'30問チャレンジ'})
]);
export function getOverview(storage,{revisionIndex=revisions}={}){
 const progress=readProgress(storage),resume=readResume(storage);
 const summary=summarizeMastery(progress,methods.filter(m=>m.materialId));
 const snapshot=masterySnapshot(storage),prefix={vocabulary:'v',grammar:'g',part5:'p5'};
 const actions=[];
 if(snapshot.available)for(const s of summary){
  const refs=Array.from({length:s.total},(_,i)=>refFor(s.materialId,prefix[s.materialId]+'-'+String(i+1).padStart(4,'0')));
  if(s.answered===0){actions.push({action:s.materialId,label:s.label+'：初回学習',count:s.total,sessionSize:Math.min(10,s.total),reason:'未学習から開始',params:{studyMode:'initial'}});continue;}
  const revisedKeys=revisedKeysFor(refs,snapshot,revisionIndex);
  const candidates=reviewCandidates(refs,snapshot.states,{limit:s.total,revisedKeys});
  if(candidates.length)actions.push({action:s.materialId,label:s.label+'：復習',count:candidates.length,sessionSize:Math.min(20,candidates.length),reason:revisedKeys.size?'重要改訂 '+revisedKeys.size+'問・苦手・未学習・定着確認':'苦手・未学習・定着確認',params:{studyMode:'review'}});
 }
 const describe=p=>p?{...p,action:p.questionRef.materialId,label:methods.find(m=>m.materialId===p.questionRef.materialId).label+'：'+p.questionRef.questionId}:null;
 return {status:progress.status==='missing'?'ok':progress.status,resumeStatus:resume.status,resume:describe(resume.value?.last),materialResumes:Object.values(resume.value?.byMaterial??{}).map(describe),summary,actions};
}
