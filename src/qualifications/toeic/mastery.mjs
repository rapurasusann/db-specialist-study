import {validProgress} from './history.mjs';
import {questionKey} from '../../core/question-ref.mjs';

export const MASTERY_CAP=99.9;
export function nextMastery(score,correct){
 if(!Number.isFinite(score)||score<0||score>MASTERY_CAP||typeof correct!=='boolean')throw new TypeError('Invalid mastery input');
 return correct?Math.min(MASTERY_CAP,score+0.3*(100-score)):score*0.5;
}
export function displayMastery(score){
 if(!Number.isFinite(score)||score<0||score>MASTERY_CAP)throw new TypeError('Invalid score');
 return Math.min(MASTERY_CAP,Math.round(score*10)/10);
}
export function buildMastery(progress){
 if(!validProgress(progress))throw new TypeError('Invalid progress');
 const states=new Map();
 // Append order is authoritative, including equal or adjusted device timestamps.
 for(const event of progress.events){
  const key=questionKey(event.questionRef);
  const old=states.get(key);
  states.set(key,{score:nextMastery(old?.score??0,event.correct),attempts:(old?.attempts??0)+1,lastCorrect:event.correct,lastAnsweredAt:event.at,materialVersion:event.materialVersion});
 }
 return states;
}
export function masteryLevel(state){
 if(!state)return 'unanswered';
 return state.score<50?'weak':state.score>=90?'mastered':'learning';
}

export function summarizeMastery(progress,materials){
 const available=['ok','missing'].includes(progress.status);
 const states=available?buildMastery(progress.value??{version:1,events:[]}):new Map();
 const prefixes={vocabulary:'v',grammar:'g',part5:'p5'};
 return materials.map(({materialId,label,total})=>{
  let answered=0,sum=0,mastered=0;
  for(let i=1;i<=total;i++){
   const state=states.get(questionKey({qualificationId:'toeic-lr',materialId,questionId:prefixes[materialId]+'-'+String(i).padStart(4,'0')}));
   if(state){answered++;sum+=state.score;if(state.score>=90)mastered++;}
  }
  return {materialId,label,total,answered:available?answered:null,mastered:available?mastered:null,coverage:available&&total?Math.round(answered/total*1000)/10:null,retention:available&&total?displayMastery(Math.min(MASTERY_CAP,sum/total)):null};
 });
}

export function priorityWeight(state,{importantRevision=false}={}){
 const score=state?.score??0;
 if(!Number.isFinite(score)||score<0||score>MASTERY_CAP)throw new TypeError('Invalid score');
 return importantRevision?125:(1+99*(1-score/100)**2)*(state?1:1.25);
}
export function selectPriority(refs,states,count,{exclude=new Set(),random=Math.random,revisedKeys=new Set()}={}){
 if(!Number.isSafeInteger(count)||count<0)throw new TypeError('Invalid count');
 const unique=new Map();
 for(const ref of refs){
  if(ref.qualificationId!=='toeic-lr')throw new TypeError('Foreign qualification');
  const key=questionKey(ref);
  if(!exclude.has(key)&&!unique.has(key))unique.set(key,{ref,weight:priorityWeight(states.get(key),{importantRevision:revisedKeys.has(key)})});
 }
 const pool=[...unique.values()],selected=[];
 while(pool.length&&selected.length<count){
  const r=random();
  if(!Number.isFinite(r)||r<0||r>=1)throw new TypeError('Invalid random value');
  let ticket=r*pool.reduce((sum,item)=>sum+item.weight,0);
  let index=pool.findIndex(item=>(ticket-=item.weight)<0);
  if(index<0)index=pool.length-1;
  selected.push(pool.splice(index,1)[0].ref);
 }
 return selected;
}

export const REVIEW_INTERVAL_MS=7*24*60*60*1000;
export function reviewReason(state,{now=Date.now(),importantRevision=false}={}){
 if(!Number.isFinite(now))throw new TypeError('Invalid review time');
 if(!state)return 'unanswered';
 if(importantRevision)return 'revision';
 if(state.score<50)return 'weak';
 if(state.score<90)return 'learning';
 const last=Date.parse(state.lastAnsweredAt);
 return Number.isFinite(last)&&now-last>=REVIEW_INTERVAL_MS?'retention-check':null;
}
export function reviewCandidates(refs,states,{now=Date.now(),revisedKeys=new Set(),limit=20}={}){
 if(!Number.isSafeInteger(limit)||limit<0)throw new TypeError('Invalid limit');
 const rank={revision:-1,weak:0,unanswered:1,learning:2,'retention-check':3};
 const seen=new Set(),items=[];
 for(const ref of refs){
  if(ref.qualificationId!=='toeic-lr')throw new TypeError('Foreign qualification');
  const key=questionKey(ref);
  if(seen.has(key))continue;
  seen.add(key);
  const state=states.get(key),reason=reviewReason(state,{now,importantRevision:revisedKeys.has(key)});
  if(reason)items.push({ref,reason,score:state?.score??0});
 }
 return items.sort((a,b)=>rank[a.reason]-rank[b.reason]||a.score-b.score).slice(0,limit);
}
