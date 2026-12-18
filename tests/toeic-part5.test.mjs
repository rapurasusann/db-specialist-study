import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {categories,validatePart5,part5Ref,createSession} from '../src/qualifications/toeic/part5.mjs';
import {weightedSample,createChallenge} from '../src/qualifications/toeic/part5-challenge.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const data=JSON.parse(read('../data/qualifications/toeic/part5.json'));
const qs=data.questions;
const mutate=f=>{const clone=structuredClone(data);f(clone);return validatePart5(clone);};
const ids=rows=>rows.map(q=>q.questionId);
const unique=rows=>new Set(ids(rows)).size===rows.length;
test('150 fixed IDs, categories, answer positions, material validation',()=>{
 assert.equal(qs.length,150);assert.deepEqual(ids(qs),Array.from({length:150},(_,i)=>'p5-'+String(i+1).padStart(4,'0')));
 for(const c of Object.keys(categories))assert.equal(qs.filter(q=>q.category===c).length,50);
 assert.deepEqual([0,1,2,3].map(i=>qs.filter(q=>q.options[i].optionId===q.correctOptionId).length),[38,38,37,37]);
 assert.deepEqual(validatePart5(data),[]);assert.equal(data.published,false);
 assert.deepEqual(part5Ref(qs[0]),{qualificationId:'toeic-lr',materialId:'part5',questionId:'p5-0001'});
});
test('invalid IDs, duplicates, category, blank count, options, correct answer and explanations rejected',()=>{
 for(const f of [x=>x.materialId='grammar',x=>x.questions[0].questionId='g-0001',x=>x.questions.push(x.questions[0]),x=>x.questions[0].category='unknown',x=>x.questions[0].prompt='no blank',x=>x.questions[0].prompt='___ ___',x=>x.questions[0].options.pop(),x=>x.questions[0].options[1].text=x.questions[0].options[0].text,x=>x.questions[0].correctOptionId='bad',x=>x.questions[0].explanation.completedSentence='bad',x=>x.questions[0].explanation.incorrect={},x=>x.questions[0].rights='unknown'])assert.ok(mutate(f).length);
});
test('review coverage and no identical grammar problem or previous example',()=>{
 const rows=read('../docs/TOEIC_PART5_REVIEW.csv').trim().split(/\r?\n/);
 assert.equal(rows.shift(),'questionId,category,difficulty,reviewStatus');
 assert.deepEqual(rows,qs.map(q=>[q.questionId,q.category,q.difficulty,'AI_REVIEWED'].join(',')));
 const grammar=JSON.parse(read('../data/qualifications/toeic/grammar.json')).questions,vocab=JSON.parse(read('../data/qualifications/toeic/vocabulary.json')).questions;
 const norm=x=>x.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const prompts=new Set(grammar.map(q=>norm(q.prompt))),sentences=new Set([...grammar.map(q=>norm(q.explanation.completedSentence)),...vocab.map(q=>norm(q.example))]);
 assert.ok(qs.every(q=>!prompts.has(norm(q.prompt))&&!sentences.has(norm(q.explanation.completedSentence))));
});
test('normal study grade, reveal, filter, retry and navigation',()=>{
 const s=createSession(qs);assert.equal(s.grade(),null);
 s.select(s.current.correctOptionId);assert.equal(s.grade(),true);assert.equal(s.grade(),null);s.retry();assert.ok(s.reveal());assert.equal(s.grade(),null);
 assert.ok(s.move(149));assert.equal(s.current.questionId,'p5-0150');s.filter('grammar');assert.equal(s.count,50);assert.equal(s.current.questionId,'p5-0051');assert.equal(s.revealed,false);
});
test('weighted sampling unique, preferred previous exclusion, fallback, empty population',()=>{
 const a=weightedSample([...qs,qs[0]],30,{random:()=>0});
 assert.equal(a.length,30);assert.ok(unique(a));
 const b=weightedSample(qs,30,{random:()=>0,exclude:ids(a)});
 assert.equal(b.length,30);assert.ok(b.every(q=>!ids(a).includes(q.questionId)));
 const c=weightedSample(qs.slice(0,35),30,{random:()=>0,exclude:ids(a)});
 assert.equal(c.length,30);assert.ok(unique(c));assert.equal(c.filter(q=>ids(a).includes(q.questionId)).length,25);
 assert.equal(weightedSample(qs.slice(0,3),30).length,3);
 assert.deepEqual(weightedSample([],30),[]);
 const weighted=weightedSample(qs.slice(0,2),1,{random:()=>0.5,weight:q=>q===qs[0]?100:1});
 assert.equal(weighted[0],qs[0]);
 assert.equal(weightedSample(qs.slice(0,2),2,{random:()=>NaN,weight:()=>NaN}).length,2);
});
test('challenge preserves choices, navigation, clear, results and locks after finish',()=>{
 const s=createChallenge(qs,{random:()=>0});
 assert.equal(s.count,30);const first=s.current;
 assert.equal(s.select('bogus'),false);assert.equal(s.selected,null);
 assert.ok(s.select(first.correctOptionId));assert.ok(s.move(1));assert.equal(s.selected,null);
 assert.ok(s.move(0));assert.equal(s.selected,first.correctOptionId);assert.equal(s.answeredCount,1);
 assert.ok(s.clear());assert.equal(s.answeredCount,0);
 assert.ok(s.select(first.correctOptionId));s.move(1);
 s.select(s.current.options.find(o=>o.optionId!==s.current.correctOptionId).optionId);
 const r=s.finish();assert.equal(r.total,30);assert.equal(r.correct,1);assert.equal(r.incorrect,1);assert.equal(r.unanswered,28);assert.equal(r.rate,1/30*100);
 assert.equal(s.finish(),null);assert.equal(s.move(0),false);assert.equal(s.select('o1'),false);assert.equal(s.newRound(),false);
 assert.equal(s.getResult().items.length,30);
});
test('misses only, retry chains and next round excludes original full cohort',()=>{
 const s=createChallenge(qs,{random:()=>0});const original=s.list().map(q=>q.questionId);
 const first=s.current.questionId;s.select(s.current.correctOptionId);s.move(1);
 const r=s.finish();assert.equal(r.correct,1);assert.ok(s.retryMissed());assert.equal(s.count,29);assert.equal(s.answeredCount,0);assert.ok(s.list().every(q=>q.questionId!==first));
 for(let i=0;i<s.count;i++){s.move(i);s.select(s.current.correctOptionId);}
 assert.equal(s.finish().rate,100);assert.equal(s.retryMissed(),false);assert.ok(s.newRound());assert.equal(s.count,30);assert.equal(s.overlap,0);assert.ok(s.list().every(q=>!original.includes(q.questionId)));
});
test('all correct from initial attempt and small pool shortage',()=>{
 const s=createChallenge(qs.slice(0,3),{random:()=>0});assert.equal(s.count,3);
 for(let i=0;i<s.count;i++){s.move(i);s.select(s.current.correctOptionId);}
 assert.equal(s.finish().correct,3);assert.ok(s.newRound());assert.equal(s.overlap,3);assert.equal(s.count,3);
 const empty=createChallenge([]);assert.equal(empty.count,0);assert.equal(empty.finish(),null);assert.equal(empty.retryMissed(),false);
});

test('pre-release ambiguity corrections retain answer identity',()=>{
 const question=id=>qs.find(q=>q.questionId===id);
 const expected=[['p5-0044','o1','significantly',['slightly','marginally','minimally']],['p5-0110','o2','for',['on','with','at']],['p5-0124','o1','On',['By','At','For']]];
 for(const [id,correct,answer,distractors] of expected){
  const q=question(id);assert.equal(q.correctOptionId,correct);assert.equal(q.options.find(o=>o.optionId===correct).text,answer);
  assert.deepEqual(new Set(q.options.filter(o=>o.optionId!==correct).map(o=>o.text)),new Set(distractors));
 }
});
