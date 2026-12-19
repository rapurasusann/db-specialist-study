// In-memory challenge; persistence and mastery weights are wired in later R2 stages.
export function weightedSample(questions,size,{random=Math.random,weight=()=>1,exclude=[]}={}){
 if(!Number.isSafeInteger(size)||size<0)throw new RangeError('size');
 const unique=[...new Map(questions.map(q=>[q.questionId,q])).values()];
 const excluded=new Set(exclude);
 const preferred=unique.filter(q=>!excluded.has(q.questionId));
 const backup=unique.filter(q=>excluded.has(q.questionId));
 const result=[];
 function pick(pool){
  const weights=pool.map(q=>{const w=Number(weight(q));return Number.isFinite(w)&&w>0?w:1;});
  const max=Math.max(...weights);
  const normalized=weights.map(w=>w/max),sum=normalized.reduce((a,b)=>a+b,0);
  const r=Number(random());let cursor=(Number.isFinite(r)?Math.min(Math.max(r,0),1-Number.EPSILON):0)*sum;
  let i=0;while(i<pool.length-1&&cursor>=normalized[i])cursor-=normalized[i++];
  return pool.splice(i,1)[0];
 }
 while(result.length<size&&(preferred.length||backup.length))result.push(pick(preferred.length?preferred:backup));
 return result;
}
export function createChallenge(questions,{size=30,random=Math.random,weight=()=>1}={}){
 if(!Number.isSafeInteger(size)||size<=0)throw new RangeError('size');
 let cohort=[],rows=[],answers=new Map(),position=0,result=null,overlap=0;
 const reset=next=>{rows=next.slice();answers=new Map();position=0;result=null;};
 function nextCohort(){
  const previous=new Set(cohort.map(q=>q.questionId));
  cohort=weightedSample(questions,size,{random,weight,exclude:[...previous]});
  overlap=cohort.filter(q=>previous.has(q.questionId)).length;
  reset(cohort);
 }
 nextCohort();
 return {
  get current(){return rows[position]??null;},
  get count(){return rows.length;},
  get position(){return position;},
  get answeredCount(){return answers.size;},
  get overlap(){return overlap;},
  get selected(){return answers.get(rows[position]?.questionId)??null;},
  get ended(){return result!==null;},
  list(){return rows.map(q=>({questionId:q.questionId,answered:answers.has(q.questionId)}));},
  move(index){if(result||!Number.isInteger(index)||index<0||index>=rows.length||index===position)return false;position=index;return true;},
  select(optionId){const q=rows[position];if(result||!q?.options.some(o=>o.optionId===optionId))return false;answers.set(q.questionId,optionId);return true;},
  clear(){if(result)return false;return answers.delete(rows[position]?.questionId);},
  finish(){
   if(result||!rows.length)return null;
   const items=rows.map(q=>{const selected=answers.get(q.questionId)??null;return {question:q,selected,status:selected===null?'unanswered':selected===q.correctOptionId?'correct':'incorrect'};});
   const correct=items.filter(x=>x.status==='correct').length,unanswered=items.filter(x=>x.status==='unanswered').length;
   result={total:rows.length,correct,unanswered,incorrect:rows.length-correct-unanswered,rate:correct/rows.length*100,items};
   return structuredClone(result);
  },
  getResult(){return result?structuredClone(result):null;},
  retryMissed(){if(!result||result.correct===result.total)return false;reset(result.items.filter(x=>x.status!=='correct').map(x=>x.question));return true;},
  newRound(){if(!result||result.correct!==result.total)return false;nextCohort();return true;}
 };
}
