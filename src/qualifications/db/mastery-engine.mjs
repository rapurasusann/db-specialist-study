// MASTERY-03: deterministic scoring, independent of UI and storage.
import {masteryQuestionId} from './mastery-identity.mjs';
export function nextMastery(score,correct){
 if(!Number.isFinite(score)||score<0||score>100||typeof correct!=='boolean')throw new TypeError('Invalid mastery input');
 return correct?Math.min(99.9,score+(100-score)*0.3):score*0.5;
}
export function masteryWeight(score){
 if(!Number.isFinite(score)||score<0||score>100)throw new TypeError('Invalid score');
 return 1+99*(1-score/100)**2;
}
// Only the first independent answer per presentation is evidence.
// Events retain listing identity so future alias changes can regroup evidence.
export function aggregateMastery(events,questionId){
 const id=masteryQuestionId(questionId);
 const seen=new Set();let score=0,attempts=0,correctCount=0;
 const sorted=[...events].sort((a,b)=>a.at-b.at||String(a.id).localeCompare(String(b.id)));
 for(const e of sorted){
  if(!e||typeof e.questionId!=='string'||masteryQuestionId(e.questionId)!==id||typeof e.correct!=='boolean'||!Number.isFinite(e.at)||typeof e.id!=='string'||!e.id||typeof e.presentationId!=='string'||!e.presentationId)continue;
  const key=e.presentationId;
  if(seen.has(key))continue;
  seen.add(key);
  if(e.answerSeen!==false)continue;
  score=nextMastery(score,e.correct);attempts++;if(e.correct)correctCount++;
 }
 return {score,attempts,correctCount,weight:masteryWeight(score)};
}
