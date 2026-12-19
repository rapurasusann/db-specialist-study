import {isRecord,readStored} from '../../core/history/read.mjs';
export const RESUME_KEY='qualification-study:toeic-lr:resume:v1';
const patterns={vocabulary:/^v-\d{4}$/,grammar:/^g-\d{4}$/,part5:/^p5-\d{4}$/};
export function validPosition(p){
 const r=p?.questionRef;
 return isRecord(p)&&isRecord(r)&&r.qualificationId==='toeic-lr'&&Object.hasOwn(patterns,r.materialId)&&typeof r.questionId==='string'&&patterns[r.materialId].test(r.questionId)&&p.mode==='normal'&&typeof p.filter==='string'&&/^[a-z][a-z0-9-]{0,79}$/.test(p.filter)&&typeof p.at==='string'&&Number.isFinite(Date.parse(p.at));
}
export function validResume(v){
 return isRecord(v)&&v.version===1&&isRecord(v.byMaterial)&&validPosition(v.last)&&Object.entries(v.byMaterial).every(([k,p])=>validPosition(p)&&p.questionRef.materialId===k)&&Object.hasOwn(v.byMaterial,v.last.questionRef.materialId)&&JSON.stringify(v.byMaterial[v.last.questionRef.materialId])===JSON.stringify(v.last);
}
export const readResume=storage=>readStored(storage,RESUME_KEY,validResume);
export function savePosition(storage,p){
 if(!validPosition(p))return {status:'invalid-position'};
 const current=readResume(storage);
 if(!['ok','missing'].includes(current.status))return current;
 const byMaterial={...(current.value?.byMaterial??{}),[p.questionRef.materialId]:p};
 try{storage.setItem(RESUME_KEY,JSON.stringify({version:1,last:p,byMaterial}));return {status:'saved'};}catch{return {status:'write-failed'};}
}
export function restorePosition(session,position,categories){
 if(!validPosition(position)||!(position.filter==='all'||Object.hasOwn(categories,position.filter)))return false;
 const rows=session.list();
 const target=rows.find(q=>q.questionId===position.questionRef.questionId&&(position.filter==='all'||q.category===position.filter));
 if(!target)return false;
 session.filter(position.filter);
 const index=session.list().findIndex(q=>q.questionId===target.questionId);
 if(index>0)session.move(index);
 return true;
}
