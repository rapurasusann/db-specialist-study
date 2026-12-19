import {questionRef} from '../../core/question-ref.mjs';
export {createSession} from './study-session.mjs';
export const categories=Object.freeze({vocabulary:'語彙',grammar:'文法',usage:'語法・熟語'});
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const norm=v=>v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export function validatePart5(data){
 const problems=[],ids=new Set(),prompts=new Set();
 if(data?.qualificationId!=='toeic-lr'||data?.materialId!=='part5'||!nonempty(data?.version)||typeof data?.published!=='boolean'||!Array.isArray(data?.questions))return ['教材形式'];
 for(const q of data.questions){
  const id=q?.questionId??'?';const error=msg=>problems.push(id+': '+msg);
  if(!q||!/^p5-\d{4}$/.test(id)){error('ID');continue;}
  if(ids.has(id))error('ID重複');ids.add(id);
  if(!['version','prompt','revisionRef'].every(k=>nonempty(q[k]))){error('必須項目');continue;}
  if((q.prompt.match(/___/g)||[]).length!==1)error('空欄数');
  const prompt=norm(q.prompt);if(prompts.has(prompt))error('問題重複');prompts.add(prompt);
  if(!Object.hasOwn(categories,q.category)||!['基礎','標準','応用'].includes(q.difficulty))error('分類');
  if(q.rights!=='original')error('権利区分');
  if(!Array.isArray(q.options)||q.options.length!==4||!q.options.every(o=>/^o[1-4]$/.test(o?.optionId)&&nonempty(o?.text))){error('選択肢');continue;}
  const optionIds=q.options.map(o=>o.optionId);
  if(new Set(optionIds).size!==4||new Set(q.options.map(o=>norm(o.text))).size!==4)error('選択肢重複');
  const correct=q.options.filter(o=>o.optionId===q.correctOptionId),e=q.explanation;
  if(correct.length!==1||!nonempty(e?.completedSentence)||e.completedSentence!==q.prompt.replace('___',correct[0]?.text??''))error('正答・完成文');
  if(!nonempty(e?.translation)||!nonempty(e?.correct)||!e?.incorrect||Object.keys(e.incorrect).length!==3||optionIds.filter(v=>v!==q.correctOptionId).some(v=>!nonempty(e.incorrect[v])))error('解説');
 }
 return problems;
}
export function part5Ref(q){return questionRef('toeic-lr','part5',q.questionId);}
