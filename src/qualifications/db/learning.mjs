import {readMasteryLedger} from './mastery-storage.mjs';
import {legacyMasteryEvents} from './mastery-migration.mjs';
import {masteryState} from './mastery-summary.mjs';
import {masteryQuestionId} from './mastery-identity.mjs';
import {needsRevisionReview} from './revision-learning.mjs';
import {catalog,builtInYears} from './catalog.mjs';
import {dbQuestionRef,readDbSnapshot} from './history.mjs';
const filters=['all','available','unseen','review','learning','mastered'];
const DAY=86400000;
const bad=r=>r.status!=='ok'&&r.status!=='missing';
const own=(o,k)=>Object.hasOwn(o,k)?o[k]:undefined;
export function deriveState(material,record={},now=Date.now()){
 const am=material==='am2';
 const seen=am?(Number(record.attempts)>0||['review','learning','mastered'].includes(record.level)):Number(record.attempts)>0;
 const mastered=seen&&(am?(record.level==='mastered'||(record.correct===true&&Number(record.streak)>=2&&record.level!=='review')):(record.correct===true&&Number(record.streak)>=2));
 const wrong=seen&&(am?(record.level==='review'||(record.level!=='mastered'&&record.correct===false)):record.correct===false);
 const stamp=Date.parse(record.updatedAt||'');
 return {seen,mastered,wrong,due:seen&&(!Number.isFinite(stamp)||now-stamp>=7*DAY)};
}
export function validateResume(p,extraYears={}){
 if(!p||p.qualification!=='db-specialist'||!filters.includes(p.filter))return null;
 if(p.kind==='term'){
  const q=catalog.terms.find(q=>q.id===p.id);
  if(!q||p.filter==='available'||(p.groupId&&!catalog.groups.some(g=>g.id===p.groupId&&g.ids.includes(p.id))))return null;
  return {...p,questionRef:dbQuestionRef('term',q.id),label:q.label};
 }
 if(p.kind!=='past'||!['am1','am2'].includes(p.courseId)||!Number.isInteger(p.year)||!Number.isInteger(p.number)||!['all','year'].includes(p.scope))return null;
 const count=own(builtInYears,p.year)?.[p.courseId]??own(extraYears,p.year)?.courses?.find?.(c=>c?.id===p.courseId)?.count;
 if(!Number.isInteger(count)||count<1||count>100||p.number<1||p.number>count)return null;
 return {...p,questionRef:dbQuestionRef(p.courseId,p.year+':'+p.courseId+':'+p.number),label:p.year+'年度 '+(p.courseId==='am1'?'午前Ⅰ':'午前Ⅱ')+' 問'+p.number};
}
export function buildStates(snapshot,now=Date.now(),events=legacyMasteryEvents(snapshot.past.value,snapshot.term.value)){
 if(bad(snapshot.past)||bad(snapshot.term))return {status:'unavailable',reason:'履歴を読み取れません'};
 const rows=[],unique=new Map();
 for(const y of Object.keys(builtInYears))for(const material of ['am1','am2'])for(let n=1;n<=(builtInYears[y][material]||0);n++){
  const id=y+':'+material+':'+n,key=masteryQuestionId(id),revisionDue=needsRevisionReview(material,id,own(snapshot.past.value??{},id));
  if(unique.has(key)){unique.get(key).revisionDue ||= revisionDue;continue;}
  const row={questionRef:dbQuestionRef(material,id),...masteryState(events,id,now),revisionDue};unique.set(key,row);rows.push(row);
 }
 for(const q of catalog.terms)rows.push({questionRef:dbQuestionRef('term',q.id),...masteryState(events,'term:'+q.id,now),revisionDue:needsRevisionReview('term',q.id,own(snapshot.term.value??{},q.id))});
 return {status:'ok',rows};
}
export function summarize(rows){
 return ['am1','am2','term'].map(materialId=>{
  const xs=rows.filter(x=>x.questionRef.materialId===materialId),total=xs.length,seen=xs.filter(x=>x.seen).length,mastered=xs.filter(x=>x.mastered).length;
  return {materialId,total,seen,mastered,coverage:total?Math.round(seen/total*1000)/10:null,retention:total?Math.round(xs.reduce((sum,x)=>sum+x.score,0)/total*10)/10:null};
 });
}
export function candidates(rows,action){
 const predicates={start:x=>!x.seen,review:x=>x.wrong||x.revisionDue,unseen:x=>!x.seen,learning:x=>x.seen&&!x.mastered&&!x.wrong,due:x=>x.due,challenge:x=>x.questionRef.materialId==='am2'};
 return Object.hasOwn(predicates,action)?rows.filter(predicates[action]):[];
}
export function recommendationCandidates(rows,action){
 const used=new Set();
 for(const id of ['review','unseen','learning','due']){
  const xs=candidates(rows,id).filter(x=>!used.has(questionKeyForRecommendation(x)));
  if(id===action)return xs;
  for(const x of xs)used.add(questionKeyForRecommendation(x));
 }
 return candidates(rows,action);
}
const questionKeyForRecommendation=x=>x.questionRef.questionId+'|'+x.questionRef.materialId;
export function getLearningActions(rows){
 if(!rows.length)return [];
 const action=(id,label,reason,xs,limit)=>({action:id,label,reason,count:xs.length,sessionSize:Math.min(limit,xs.length)});
 if(rows.every(x=>!x.seen))return [action('start','初回学習を開始','まだ学習履歴がありません',rows,10)];
 const result=[];
 for(const [id,label,reason] of [['review','苦手問題の復習','不正解・要復習'],['unseen','未学習問題に挑戦','未学習'],['learning','習得に向けた再学習','学習中'],['due','定着確認','7日以上経過・日時不明']]){
  const xs=recommendationCandidates(rows,id);
  if(xs.length){result.push(action(id,label,id==='review'&&xs.some(x=>x.revisionDue)?'不正解・要復習・重要改訂':reason,xs,20));}
  if(result.length===2)break;
 }
 if(!result.length){const xs=candidates(rows,'challenge');if(xs.length)result.push(action('challenge','総合チャレンジ','習得済みの知識を確認',xs,25));}
 return result;
}
export function getDbOverview(storage,now=Date.now()){
 const snapshot=readDbSnapshot(storage),ledger=readMasteryLedger(storage);
 const state=bad(ledger)?{status:'unavailable',reason:'習熟度履歴を読み取れません'}:buildStates(snapshot,now,ledger.value?.events);
 const resume=snapshot.resume.status==='ok'?validateResume(snapshot.resume.value,snapshot.years.value):null;
 if(state.status!=='ok')return {...state,resume, resumeStatus:snapshot.resume.status};
 return {status:'ok',resume,resumeStatus:snapshot.resume.status,summary:summarize(state.rows),actions:getLearningActions(state.rows)};
}
