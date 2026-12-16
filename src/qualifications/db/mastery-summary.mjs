import {aggregateMastery} from './mastery-engine.mjs';
import {masteryQuestionId} from './mastery-identity.mjs';
export function masteryState(events,id,now=Date.now()){
 const m=aggregateMastery(events,id),seen=m.attempts>0,canonical=masteryQuestionId(id);
 const valid=events.filter(e=>e.answerSeen===false&&masteryQuestionId(e.questionId)===canonical);
 const last=valid.length?Math.max(...valid.map(e=>e.at)):0;
 return {...m,seen,mastered:seen&&m.score>=90,wrong:seen&&m.score<50,due:seen&&(!last||now-last>=604800000),state:!seen?'unseen':m.score<50?'review':m.score>=90?'mastered':'learning'};
}
export function summarizeMastery(ids,events){
 const unique=[...new Set(ids.map(masteryQuestionId))],rows=unique.map(id=>masteryState(events,id)),total=rows.length,seen=rows.filter(x=>x.seen).length,mastered=rows.filter(x=>x.mastered).length;
 return {total,seen,mastered,coverage:total?Math.round(seen/total*1000)/10:0,retention:total?Math.round(rows.reduce((sum,x)=>sum+x.score,0)/total*10)/10:0};
}
