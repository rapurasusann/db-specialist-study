export * from './history.mjs';
export * from './learning.mjs';
import {getDbOverview,validateResume} from './learning.mjs';
import {RESUME_MAP} from '../../core/history/backup.mjs';
import {readStored} from '../../core/history/read.mjs';
export const methods=Object.freeze([
 Object.freeze({action:'past',label:'過去問学習'}),
 Object.freeze({action:'challenge',label:'25問チャレンジ'}),
 Object.freeze({action:'term',label:'単語理解'}),
 Object.freeze({action:'progress',label:'学習状況'})
]);
const labels={am1:'午前Ⅰ',am2:'午前Ⅱ',term:'単語理解'};
export function getOverview(storage,now=Date.now()){
 const overview=getDbOverview(storage,now);
 const map=readStored(storage,RESUME_MAP);
 const materialResumes=[];
 if(map.status==='ok'){
  const years=readStored(storage,'db-study-years-v1');
  for(const material of ['am1','am2','term']){
   const p=validateResume(map.value[material],years.value);
   if(!p||p.questionRef.materialId!==material||overview.resume?.questionRef.materialId===material)continue;
   materialResumes.push({...p,action:'resume',params:{resumeMaterial:material}});
  }
 }
 return {...overview,resume:overview.resume?{...overview.resume,action:'resume'}:null,materialResumes,summary:(overview.summary??[]).map(s=>({...s,label:labels[s.materialId]})),actions:overview.actions??[]};
}
