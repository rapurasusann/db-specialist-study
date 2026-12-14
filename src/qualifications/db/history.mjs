import {questionRef} from '../../core/question-ref.mjs';
import {isRecord,readStored,readRecordMap} from '../../core/history/read.mjs';
const keys=Object.freeze({past:'db-study-progress-v1',term:'db-study-terms-v1',years:'db-study-years-v1',resume:'db-study-resume-v1'});
export function dbQuestionRef(materialId,questionId) {
  if (materialId==='am1' || materialId==='am2') {
    const match=/^([0-9]{4}):(am1|am2):([1-9][0-9]*)$/.exec(questionId);
    if (!match || match[2]!==materialId || !Number.isSafeInteger(Number(match[3]))) throw new TypeError('Invalid DB past question');
  } else if (materialId!=='term') throw new TypeError('Unsupported DB material');
  return questionRef('db-specialist',materialId,questionId);
}
export function readDbHistory(storage,ref) {
  if (ref?.qualificationId!=='db-specialist') return {status:'unsupported'};
  let normalized;
  try { normalized=dbQuestionRef(ref.materialId,ref.questionId); }
  catch { return {status:'unsupported'}; }
  const result=readRecordMap(storage,normalized.materialId==='term'?keys.term:keys.past);
  if (result.status!=='ok') return result;
  if (!Object.hasOwn(result.value,normalized.questionId)) return {status:'missing'};
  return {status:'ok',value:{...result.value[normalized.questionId]}};
}
export function readDbSnapshot(storage) {
  return {
    past:readRecordMap(storage,keys.past),
    term:readRecordMap(storage,keys.term),
    years:readStored(storage,keys.years),
    resume:readStored(storage,keys.resume,isRecord)
  };
}
