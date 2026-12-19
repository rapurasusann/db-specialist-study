import {appendAnswer} from './history.mjs';
import {questionRef} from '../../core/question-ref.mjs';
export function recordAnswer(materialId,question,correct){
 try{
  const id=globalThis.crypto.randomUUID();
  return appendAnswer(globalThis.localStorage,{id,presentationId:id,questionRef:questionRef('toeic-lr',materialId,question.questionId),materialVersion:question.version,at:new Date().toISOString(),correct,answerSeen:false});
 }catch{return {status:'unavailable'};}
}
export function showSaveWarning(container,failed){
 let warning=container.querySelector('[data-history-warning]');
 if(!warning){warning=document.createElement('p');warning.dataset.historyWarning='';warning.setAttribute('role','alert');container.prepend(warning);}
 if(failed){warning.hidden=false;warning.textContent='回答履歴を保存できませんでした。採点結果は表示しますが、保存されていない回答があります。';}
}
