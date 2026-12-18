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
