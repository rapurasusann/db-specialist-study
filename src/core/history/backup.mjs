import {isRecord} from './read.mjs';
import {PROGRESS_KEY,validProgress} from '../../qualifications/toeic/history.mjs';
import {RESUME_KEY,validResume} from '../../qualifications/toeic/resume.mjs';
import {MASTERY_KEY,validMasteryLedger} from '../../qualifications/db/mastery-storage.mjs';
export const PORTAL_KEY='qualification-study-portal-v1';
export const RESUME_MAP='qualification-study:db-specialist:resume-by-material:v1';
const DB='db-specialist',TOEIC='toeic-lr';
const recordMap=x=>isRecord(x)&&Object.values(x).every(isRecord);
const filters=['all','available','unseen','review','learning','mastered'];
const pos=x=>isRecord(x)&&x.qualification===DB&&filters.includes(x.filter)&&((x.kind==='term'&&typeof x.id==='string'&&x.id.length>0&&x.filter!=='available'&&(x.groupId==null||typeof x.groupId==='string'))||(x.kind==='past'&&['am1','am2'].includes(x.courseId)&&Number.isInteger(x.year)&&x.year>=2000&&x.year<=2100&&Number.isInteger(x.number)&&x.number>=1&&x.number<=100&&['all','year'].includes(x.scope)));
const years=x=>isRecord(x)&&Object.entries(x).every(([k,v])=>isRecord(v)&&Number.isInteger(v.year)&&String(v.year)===k&&v.year>=2000&&v.year<=2100&&v.year!==2025&&Array.isArray(v.courses)&&v.courses.length>0&&v.courses.every(c=>isRecord(c)&&['am1','am2','pm1','pm2'].includes(c.id)&&['choice','written'].includes(c.type)&&Number.isInteger(c.count)&&c.count>=1&&c.count<=100&&[c.questionUrl,c.answerUrl,...(c.commentUrl?[c.commentUrl]:[])].every(u=>typeof u==='string'&&u.startsWith('https://'))&&(c.type!=='choice'||(Array.isArray(c.answers)&&c.answers.length===c.count&&c.answers.every(a=>['ア','イ','ウ','エ'].includes(a))))));
const specs=Object.freeze({
 [MASTERY_KEY]:validMasteryLedger,
 'db-study-progress-v1':recordMap,'db-study-years-v1':years,'db-study-terms-v1':recordMap,
 'db-study-resume-v1':pos,'db-study-am2-filter-v1':x=>isRecord(x)&&['all','year'].includes(x.scope)&&filters.includes(x.filter),
 'db-study-learning-assistance-v1':x=>['on','off'].includes(x),
 'db-study-step-up-v1':recordMap,
 [RESUME_MAP]:x=>isRecord(x)&&Object.entries(x).every(([k,v])=>['am1','am2','term'].includes(k)&&pos(v)&&k===(v.kind==='term'?'term':v.courseId))
});
const toeicSpecs=Object.freeze({[PROGRESS_KEY]:validProgress,[RESUME_KEY]:validResume});
const qualificationSpecs=Object.freeze({[DB]:specs,[TOEIC]:toeicSpecs});
const allSpecs=Object.freeze({...specs,...toeicSpecs});
const portalValid=x=>isRecord(x)&&[DB,TOEIC].includes(x.lastQualificationId);
function decode(key,raw){
 if(typeof raw!=='string')throw Error('保存値が不正です: '+key);
 const value=key==='db-study-learning-assistance-v1'?raw:JSON.parse(raw);
 const validator=key===PORTAL_KEY?portalValid:Object.hasOwn(allSpecs,key)?allSpecs[key]:null;
 if(!validator||!validator(value))throw Error('保存形式が不正です: '+key);
 return value;
}
function encode(key,value){const raw=key==='db-study-learning-assistance-v1'?value:JSON.stringify(value);decode(key,raw);return raw;}
export function exportBackup(storage,scope='all',qualificationId=DB){
 if(!['all','qualification'].includes(scope))throw Error('範囲が不正です');
 if(!Object.hasOwn(qualificationSpecs,qualificationId))throw Error('未対応の資格です');
 const qualifications={};
 for(const id of scope==='all'?[DB,TOEIC]:[qualificationId]){
  const values={};for(const key of Object.keys(qualificationSpecs[id])){const raw=storage.getItem(key);if(raw!==null)values[key]=decode(key,raw);}
  if(id===DB||scope==='qualification'||Object.keys(values).length)qualifications[id]=values;
 }
 const result={format:'qualification-study-backup-v1',exportedAt:new Date().toISOString(),scope,qualifications};
 if(scope==='all'){const raw=storage.getItem(PORTAL_KEY);if(raw!==null)result.portal=decode(PORTAL_KEY,raw);}
 return result;
}
export function planRestore(input){
 if(!isRecord(input))throw Error('形式が不正です');
 const writes=new Map();
 if(input.format==='qualification-study-local-recovery-v1'){
  if(!isRecord(input.values))throw Error('退避形式が不正です');
  for(const [key,raw] of Object.entries(input.values)){if((key!==PORTAL_KEY&&!Object.hasOwn(allSpecs,key))||(raw!==null&&typeof raw!=='string'))throw Error('退避対象が不正です');if(raw!==null)decode(key,raw);writes.set(key,raw);}
 }else if(input.format==='db-study-backup-v1'){
  writes.set('db-study-progress-v1',encode('db-study-progress-v1',input.progress));
  writes.set('db-study-years-v1',encode('db-study-years-v1',input.years??{}));
 }else if(input.format==='qualification-study-backup-v1'){
  if(!['all','qualification'].includes(input.scope)||!isRecord(input.qualifications)||Object.keys(input.qualifications).length===0||(input.scope==='qualification'&&Object.keys(input.qualifications).length!==1))throw Error('未対応の資格または範囲です');
  for(const [id,values] of Object.entries(input.qualifications)){
   if(!Object.hasOwn(qualificationSpecs,id)||!isRecord(values))throw Error('未対応の資格です');
   for(const [key,value] of Object.entries(values)){
    if(!Object.hasOwn(qualificationSpecs[id],key))throw Error('未対応の保存キーです');
    writes.set(key,encode(key,value));
   }
  }
  if(Object.hasOwn(input,'portal')){if(input.scope!=='all')throw Error('資格別バックアップに共通設定は含めません');writes.set(PORTAL_KEY,encode(PORTAL_KEY,input.portal));}
 }else throw Error('未対応のバックアップ形式です');
 if(!writes.size)throw Error('復元対象がありません');
 return writes;
}
export function restoreBackup(storage,input){
 const writes=planRestore(input),before=new Map();
 for(const key of writes.keys())before.set(key,storage.getItem(key));
 const changed=[];
 try{
  for(const [key,raw] of writes){changed.push(key);if(raw===null)storage.removeItem(key);else storage.setItem(key,raw);if(storage.getItem(key)!==raw)throw Error('保存確認失敗');}
  return {status:'ok',count:writes.size};
 }catch{
  let restored=true;
  for(const key of changed.reverse()){try{const raw=before.get(key);if(raw===null)storage.removeItem(key);else storage.setItem(key,raw);if(storage.getItem(key)!==raw)restored=false;}catch{restored=false;}}
  return {status:restored?'rolled-back':'rollback-failed'};
 }
}
export function rawRetreat(storage,input){const writes=planRestore(input);return {format:'qualification-study-local-recovery-v1',values:Object.fromEntries([...writes.keys()].map(k=>[k,storage.getItem(k)]))};}
