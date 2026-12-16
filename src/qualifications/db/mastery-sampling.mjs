import {masteryQuestionId} from './mastery-identity.mjs';
import {aggregateMastery} from './mastery-engine.mjs';
export const itemIdentity=q=>masteryQuestionId(q.group==='term'?'term:'+q.id:q.id);
export function sampleMastery(pool,events,size,{avoid=[],random=Math.random,uniform=false,revisionDue=()=>false}={}){
 const groups=new Map();
 for(const q of pool){const id=itemIdentity(q);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(q);}
 const excluded=new Set(avoid.map(masteryQuestionId));
 const fresh=[...groups].filter(([id])=>!excluded.has(id));
 const candidates=fresh.length>=size?fresh:[...groups];
 return candidates.map(([id,items])=>{
  const q=items[Math.min(items.length-1,Math.max(0,Math.floor(random()*items.length)))];
  const m=aggregateMastery(events,id);
  const w=uniform?1:Math.max(m.weight*(m.attempts===0?1.25:1),items.some(revisionDue)?125:0);
  const u=Math.max(Number.MIN_VALUE,Math.min(1-Number.EPSILON,random()));
  return {q,key:-Math.log(u)/w};
 }).sort((a,b)=>a.key-b.key).slice(0,size).map(x=>x.q);
}
