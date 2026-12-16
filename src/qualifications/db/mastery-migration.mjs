// MASTERY-04: conservative, read-only legacy conversion.
// One observed last result per listing, never fabricate historical attempts or dates.
// A stable ID makes re-reading identical snapshots idempotent.
export function legacyMasteryEvents(progress={},terms={}){
 const result=[];
 const add=(questionId,row)=>{
  if(!row||typeof row!=='object'||Array.isArray(row)||!Number.isSafeInteger(row.attempts)||row.attempts<1||typeof row.correct!=='boolean')return;
  const at=typeof row.updatedAt==='string'?Date.parse(row.updatedAt):NaN;
  // updatedAt is a record update timestamp, not necessarily an answer timestamp.
  // Missing date uses a deterministic baseline, not an invented current date.
  const id='legacy-v1:'+questionId;
  result.push({id,presentationId:id,questionId,at:Number.isFinite(at)?at:0,correct:row.correct,answerSeen:false,source:'legacy-last-result',timestampKnown:Number.isFinite(at)});
 };
 for(const [id,row] of Object.entries(progress||{})){
  if(/^2025:am1:(?:[1-9]|[12][0-9]|30)$/.test(id)||/^20(?:1[6-9]|2[0-5]):am2:(?:[1-9]|1[0-9]|2[0-5])$/.test(id))add(id,row);
 }
 for(const [id,row] of Object.entries(terms||{})){
  if(/^[a-zA-Z0-9_-]+$/.test(id))add('term:'+id,row);
 }
 return result;
}
// Merge new evidence without overwriting existing events. On migration, keep
// the first recorded snapshot for a listing, rather than counting it again.
export function mergeMasteryEvents(existing=[],incoming=[]){
 const byId=new Map();
 for(const e of [...existing,...incoming]){
  if(e&&typeof e.id==='string'&&e.id&&!byId.has(e.id))byId.set(e.id,e);
 }
 return [...byId.values()];
}
