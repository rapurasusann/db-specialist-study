import {initializeMasteryLedger,appendMasteryEvent} from './mastery-storage.mjs';
import {aggregateMastery} from './mastery-engine.mjs';
export function newPresentation(){return globalThis.crypto?.randomUUID?.()??(Date.now()+'-'+Math.random().toString(36).slice(2));}
export function recordIndependentAnswer(storage,questionId,presentationId,correct,answerSeen=false){
 return appendMasteryEvent(storage,{id:'answer:'+presentationId,questionId,presentationId,at:Date.now(),correct,answerSeen});
}
export function masteryFor(storage,questionId){
 const r=initializeMasteryLedger(storage);
 return r.status==='ok'?{status:'ok',...aggregateMastery(r.value.events,questionId)}:r;
}
export function masteryLabel(r){return r.status==='ok'?'習熟度：'+r.score.toFixed(1)+'%（自動判定・有効解答 '+r.attempts+'回）':'習熟度：保存データを確認できません';}
