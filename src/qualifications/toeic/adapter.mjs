import {readProgress} from './history.mjs';
import {summarizeMastery} from './mastery.mjs';
import {readResume} from './resume.mjs';
export const methods=Object.freeze([
 Object.freeze({action:'vocabulary',label:'英単語・熟語',materialId:'vocabulary',total:500}),
 Object.freeze({action:'grammar',label:'英文法',materialId:'grammar',total:100}),
 Object.freeze({action:'part5',label:'Part 5',materialId:'part5',total:150}),
 Object.freeze({action:'challenge',label:'30問チャレンジ'})
]);
export function getOverview(storage){
 const progress=readProgress(storage),resume=readResume(storage);
 const summary=summarizeMastery(progress,methods.filter(m=>m.materialId));
 const describe=p=>p?{...p,action:p.questionRef.materialId,label:methods.find(m=>m.materialId===p.questionRef.materialId).label+'：'+p.questionRef.questionId}:null;
 return {status:progress.status==='missing'?'ok':progress.status,resumeStatus:resume.status,resume:describe(resume.value?.last),materialResumes:Object.values(resume.value?.byMaterial??{}).map(describe),summary,actions:[]};
}
