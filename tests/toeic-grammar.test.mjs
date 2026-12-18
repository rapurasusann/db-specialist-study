import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {categories,validateGrammar,grammarRef,createSession} from '../src/qualifications/toeic/grammar.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const data=JSON.parse(read('../data/qualifications/toeic/grammar.json'));
const mutate=f=>{const clone=structuredClone(data);f(clone);return validateGrammar(clone);};
test('100 fixed IDs, ten categories, balanced display positions and valid material',()=>{
 assert.equal(data.questions.length,100);
 assert.deepEqual(data.questions.map(q=>q.questionId),Array.from({length:100},(_,i)=>'g-'+String(i+1).padStart(4,'0')));
 for(const category of Object.keys(categories))assert.equal(data.questions.filter(q=>q.category===category).length,10);
 assert.deepEqual([0,1,2,3].map(i=>data.questions.filter(q=>q.options[i].optionId===q.correctOptionId).length),[25,25,25,25]);
 assert.deepEqual(validateGrammar(data),[]);
 assert.equal(data.published,false);
 assert.deepEqual(grammarRef(data.questions[0]),{qualificationId:'toeic-lr',materialId:'grammar',questionId:'g-0001'});
});
test('invalid schema, IDs, categories, duplicates and blanks rejected',()=>{
 for(const f of [x=>x.materialId='vocabulary',x=>x.questions[0].questionId='v-0001',x=>x.questions[0].category='unknown',x=>x.questions.push(x.questions[0]),x=>x.questions[0].prompt='no blank',x=>x.questions[0].prompt='___ ___',x=>x.questions[0].rights='unknown'])assert.ok(mutate(f).length);
});
test('invalid options, answer, completed sentence, translation and explanations rejected',()=>{
 for(const f of [x=>x.questions[0].options.pop(),x=>x.questions[0].options[1].text=x.questions[0].options[0].text,x=>x.questions[0].correctOptionId='bad',x=>x.questions[0].explanation.completedSentence='bad',x=>x.questions[0].explanation.translation='',x=>x.questions[0].explanation.correct='',x=>x.questions[0].explanation.incorrect={}])assert.ok(mutate(f).length);
});
test('grading, reveal, retry, ungraded navigation and filtering',()=>{
 const s=createSession(data.questions);
 assert.equal(s.grade(),null);assert.equal(s.position,0);
 assert.ok(s.select(s.current.correctOptionId));assert.equal(s.grade(),true);assert.equal(s.grade(),null);
 assert.equal(s.select(s.current.options[1].optionId),false);
 s.retry();s.select(s.current.options.find(o=>o.optionId!==s.current.correctOptionId).optionId);assert.equal(s.grade(),false);
 assert.ok(s.move(99));assert.equal(s.current.questionId,'g-0100');
 assert.ok(s.reveal());assert.equal(s.grade(),null);assert.equal(s.select(s.current.correctOptionId),false);
 s.filter('tense');assert.equal(s.count,10);assert.equal(s.current.questionId,'g-0021');assert.equal(s.revealed,false);assert.ok(s.move(1));s.filter('missing');assert.equal(s.current,null);
});
test('review record covers every question and no duplicate vocabulary examples',()=>{
 const rows=read('../docs/TOEIC_GRAMMAR_REVIEW.csv').trim().split(/\r?\n/);assert.equal(rows.shift(),'questionId,category,difficulty,reviewStatus');
 assert.deepEqual(rows,data.questions.map(q=>[q.questionId,q.category,q.difficulty,'AI_REVIEWED'].join(',')));
 const vocab=JSON.parse(read('../data/qualifications/toeic/vocabulary.json'));
 const examples=new Set(vocab.questions.map(q=>q.example.toLowerCase()));
 assert.ok(data.questions.every(q=>!examples.has(q.explanation.completedSentence.toLowerCase())));
});

test('answer positions do not follow short repeating patterns',()=>{
 const positions=data.questions.map(q=>q.options.findIndex(o=>o.optionId===q.correctOptionId));
 for(let lag=1;lag<=8;lag++){
  const match=positions.slice(lag).filter((x,i)=>x===positions[i]).length/(positions.length-lag);
  assert.ok(match>=0.12&&match<=0.40,'predictable answer placement at lag '+lag+': '+match);
 }
});
