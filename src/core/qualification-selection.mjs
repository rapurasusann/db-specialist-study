import {getQualification,listQualifications} from './registry.mjs';
import {readStored} from './history/read.mjs';
import {PORTAL_KEY} from './history/backup.mjs';
export function selectableQualifications(){return listQualifications().filter(q=>q.published);}
export function restoreQualification(storage){
 const stored=readStored(storage,PORTAL_KEY);
 const id=stored.value?.lastQualificationId;
 return getQualification(id)?.published?id:selectableQualifications()[0]?.qualificationId??null;
}
export function saveQualification(storage,id){
 if(!getQualification(id)?.published)return {status:'not-published'};
 const stored=readStored(storage,PORTAL_KEY);
 if(!['missing','ok'].includes(stored.status))return stored;
 try{storage.setItem(PORTAL_KEY,JSON.stringify({...stored.value,lastQualificationId:id}));return {status:'saved'};}catch{return {status:'write-failed'};}
}
