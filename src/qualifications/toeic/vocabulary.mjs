import {questionRef} from '../../core/question-ref.mjs';
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const norm=v=>v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export const categories=Object.freeze({office:'オフィス',finance:'会計・支払い',hr:'人・役割',logistics:'物流',travel:'旅行・出張',operations:'業務',service:'顧客対応',descriptions:'状態・特徴',adverbs:'副詞',phrases:'熟語'});
export function validateVocabulary(data){
 const problems=[],ids=new Set(),words=new Set(),examples=new Set();
 if(data?.qualificationId!=='toeic-lr'||data?.materialId!=='vocabulary'||!nonempty(data?.version)||typeof data?.published!=='boolean'||!Array.isArray(data?.questions))return ['教材形式'];
 for(const q of data.questions){
  const id=q?.questionId??'?';
  const error=msg=>problems.push(id+': '+msg);
  if(!q||!/^v-\d{4}$/.test(id)){error('ID');continue;}
  if(ids.has(id))error('ID重複');ids.add(id);
  if(!['version','headword','partOfSpeech','meaning','example','exampleTranslation','prompt','revisionRef'].every(k=>nonempty(q[k]))){error('必須項目');continue;}
  if(!Object.hasOwn(categories,q.category)||!['基礎','標準','応用'].includes(q.difficulty))error('分類');
  if(q.rights!=='original')error('権利区分');
  const key=norm(q.headword)+'|'+norm(q.partOfSpeech);
  if(words.has(key))error('語彙重複');words.add(key);
  const example=norm(q.example);if(examples.has(example))error('例文重複');examples.add(example);
  if(!Array.isArray(q.options)||q.options.length!==4||!q.options.every(o=>nonempty(o?.optionId)&&nonempty(o?.text))){error('選択肢');continue;}
  const optionIds=q.options.map(o=>o.optionId);
  if(new Set(optionIds).size!==4||new Set(q.options.map(o=>norm(o.text))).size!==4)error('選択肢重複');
  const correct=q.options.filter(o=>o.optionId===q.correctOptionId);
  if(correct.length!==1||norm(correct[0].text)!==norm(q.meaning))error('正答');
  if(!nonempty(q.explanation?.correct)||!q.explanation?.incorrect||optionIds.filter(v=>v!==q.correctOptionId).some(v=>!nonempty(q.explanation.incorrect[v])))error('解説');
 }
 return problems;
}
export function vocabularyRef(q){return questionRef('toeic-lr','vocabulary',q.questionId);}
export {createSession} from './study-session.mjs';
