import {questionKey} from './question-ref.mjs';
export const BASELINE_VERSION='v1';
export const revisionCategories=Object.freeze(['question','choices','answer','explanation','media','audio','source']);
export function createRevisionIndex(entries=[]){
 const index=new Map();
 for(const e of entries){
  const key=questionKey(e.questionRef);
  if(!/^v[1-9][0-9]*$/.test(e.version)||e.version===BASELINE_VERSION||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||!Number.isFinite(Date.parse(e.date))||!revisionCategories.includes(e.category)||typeof e.summary!=='string'||!e.summary.trim()||e.summary.length>500||typeof e.important!=='boolean')throw Error('invalid revision');
  const rows=index.get(key)||[];if(rows.some(x=>x.version===e.version))throw Error('duplicate revision version');
  rows.push(Object.freeze({version:e.version,date:e.date,category:e.category,summary:e.summary,important:e.important}));index.set(key,rows);
 }
 for(const rows of index.values())rows.sort((a,b)=>Number(a.version.slice(1))-Number(b.version.slice(1)));
 return {history:ref=>Object.freeze([...(index.get(questionKey(ref))||[])]),version:ref=>index.get(questionKey(ref))?.at(-1)?.version||BASELINE_VERSION,needsReview:(ref,learnedVersion)=>{const n=/^v[1-9][0-9]*$/.test(learnedVersion||'')?Number(learnedVersion.slice(1)):1;return (index.get(questionKey(ref))||[]).some(e=>e.important&&Number(e.version.slice(1))>n);}};
}
