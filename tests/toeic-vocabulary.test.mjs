import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateVocabulary,createSession,vocabularyRef} from '../src/qualifications/toeic/vocabulary.mjs';
const data=JSON.parse(readFileSync(new URL('../data/qualifications/toeic/vocabulary.json',import.meta.url),'utf8'));
const mutate=f=>{const clone=structuredClone(data);f(clone);return validateVocabulary(clone);};
test('all current records and stable IDs',()=>{assert.equal(data.questions.length,500);assert.deepEqual([0,1,2,3].map(i=>data.questions.filter(q=>q.options[i].optionId===q.correctOptionId).length),[125,125,125,125]);assert.deepEqual(data.questions.map(q=>q.questionId),Array.from({length:500},(_,i)=>'v-'+String(i+1).padStart(4,'0')));assert.deepEqual(validateVocabulary(data),[]);assert.equal(data.published,false);assert.deepEqual(vocabularyRef(data.questions[0]),{qualificationId:'toeic-lr',materialId:'vocabulary',questionId:'v-0001'});});
test('duplicate identity, word, example rejected',()=>{assert.ok(mutate(x=>x.questions.push(x.questions[0])).length>=3);});
test('missing and duplicate options rejected',()=>{assert.ok(mutate(x=>x.questions[0].options.pop()).length);assert.ok(mutate(x=>x.questions[0].options[1].text=x.questions[0].options[0].text).length);});
test('misaligned answer and explanation rejected',()=>{assert.ok(mutate(x=>x.questions[0].correctOptionId='bogus').length);assert.ok(mutate(x=>x.questions[0].explanation.correct='').length);});
test('answer once, retry independently',()=>{const s=createSession(data.questions);assert.equal(s.grade(),null);assert.ok(s.select(s.current.correctOptionId));assert.equal(s.grade(),true);assert.equal(s.grade(),null);assert.equal(s.select('o2'),false);s.retry();assert.equal(s.grade(),null);s.select(s.current.options.find(o=>o.optionId!==s.current.correctOptionId).optionId);assert.equal(s.grade(),false);});
test('reveal does not grade; ungraded navigation and filtering',()=>{const s=createSession(data.questions);assert.ok(s.reveal());assert.equal(s.grade(),null);assert.equal(s.select(s.current.correctOptionId),false);assert.ok(s.move(1));assert.equal(s.revealed,false);assert.equal(s.selected,null);assert.equal(s.move(-1),false);s.filter('finance');assert.equal(s.count,52);assert.equal(s.current.category,'finance');s.filter('missing');assert.equal(s.current,null);assert.equal(s.grade(),null);});
test('review coverage and distractor explanation correspondence',()=>{
 const reviewed=readFileSync(new URL('../docs/TOEIC_VOCABULARY_REVIEW.csv',import.meta.url),'utf8').trim().split(/\r?\n/);
 assert.equal(reviewed.shift(),'questionId,headword,difficulty,reviewStatus,changedFields');
 assert.equal(reviewed.length,data.questions.length);
 for(const [i,q] of data.questions.entries()){
  const [id,word,difficulty,status,fields]=reviewed[i].split(',');
  assert.deepEqual([id,word,difficulty,status],[q.questionId,q.headword,q.difficulty,'AI_REVIEWED']);
  assert.ok(fields);
  for(const o of q.options.filter(o=>o.optionId!==q.correctOptionId)){
   assert.ok(data.questions.some(candidate=>candidate.partOfSpeech===q.partOfSpeech&&candidate.meaning===o.text&&q.explanation.incorrect[o.optionId]===`「${candidate.meaning}」は ${candidate.headword} の意味です。${q.explanation.correct}`),q.questionId+' '+o.optionId);
  }
 }
});

test('answer positions do not follow short repeating patterns',()=>{
 const positions=data.questions.map(q=>q.options.findIndex(o=>o.optionId===q.correctOptionId));
 for(let lag=1;lag<=8;lag++){
  const match=positions.slice(lag).filter((x,i)=>x===positions[i]).length/(positions.length-lag);
  assert.ok(match>=0.12&&match<=0.40,'predictable answer placement at lag '+lag+': '+match);
 }
});
