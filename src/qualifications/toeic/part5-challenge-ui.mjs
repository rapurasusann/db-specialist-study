import {initMobileStudyPanel} from './mobile-study-panel.mjs';
import {attachReportControl} from './report-ui.mjs';
import {masterySnapshot,masteryText,questionWeight} from './learning-ui.mjs';
import {recordAnswer,showSaveWarning} from './history-ui.mjs';
import {validatePart5} from './part5.mjs';
import {createChallenge} from './part5-challenge.mjs';
const $=id=>document.getElementById(id);
const text=(id,value)=>{$(id).textContent=value;};
const node=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el;};
initMobileStudyPanel();
try{
 const response=await fetch(new URL('../../../data/qualifications/toeic/part5.json',import.meta.url));
 if(!response.ok)throw Error('教材取得失敗');
 const data=await response.json();
 if(validatePart5(data).length||!data.questions.length)throw Error('教材形式不正');
 const snapshot=()=>masterySnapshot({getItem:key=>globalThis.localStorage.getItem(key)});
 let weights=snapshot();
 const session=createChallenge(data.questions,{weight:q=>questionWeight(weights,'part5',q.questionId)});
 function updateProgress(){
  text('count',session.answeredCount+' / '+session.count+' 問回答済み');
  const rows=session.list();const buttons=$('questions').querySelectorAll('button');
  buttons.forEach((b,i)=>{const item=rows[i];b.dataset.answered=String(item.answered);b.setAttribute('aria-label','第'+(i+1)+'問 '+(item.answered?'回答済み':'未回答'));b.setAttribute('aria-current',i===session.position?'true':'false');});
  $('clear').disabled=!session.selected;
 }
 function render(){
  $('challenge').hidden=false;$('results').hidden=true;
  const q=session.current;
  text('weightStatus',weights.available?'苦手・未学習を優先して出題します。':'履歴を読み取れないため均等抽選です。');
  text('position',(session.position+1)+' / '+session.count);
  text('mastery','習熟度：'+masteryText(snapshot(),'part5',q.questionId));
  text('word','第'+(session.position+1)+'問');text('example',q.prompt);
  attachReportControl($('word'),'part5',q);
  text('overlap',session.overlap?('教材数の都合により前回の問題を'+session.overlap+'問含みます。'):(session.count<30?'収録数に合わせ'+session.count+'問で出題しています。':''));
  const nav=$('questions');nav.replaceChildren();
  session.list().forEach((item,i)=>{const b=node('button',String(i+1));b.type='button';b.dataset.questionId=item.questionId;b.addEventListener('click',()=>{if(session.move(i))render();});nav.append(b);});
  const field=$('options');field.replaceChildren(node('legend','空欄に入る最も適切な語句'));
  for(const o of q.options){
   const label=document.createElement('label');label.className='option';
   const input=document.createElement('input');input.type='radio';input.name='answer';input.value=o.optionId;input.checked=o.optionId===session.selected;
   input.addEventListener('change',()=>{if(session.select(o.optionId))updateProgress();});
   label.append(input,node('span',o.text));field.append(label);
  }
  $('prev').disabled=session.position<=0;$('next').disabled=session.position>=session.count-1;updateProgress();
 }
 function showResult(r){
  $('challenge').hidden=true;$('results').hidden=false;
  text('rate',r.rate.toFixed(1)+'%');text('correctCount',r.correct+' / '+r.total);text('incorrectCount',String(r.incorrect));text('unansweredCount',String(r.unanswered));
  const allCorrect=r.correct===r.total;
  $('retryMissed').hidden=allCorrect;$('newRound').hidden=!allCorrect;
  text('resultMessage',allCorrect?'全問正解です。新しい問題に挑戦できます。':'誤答・未回答の問題だけを再出題できます。');
  const list=$('resultList');list.replaceChildren();
  const names={correct:'正解',incorrect:'誤答',unanswered:'未回答'};
  const state=snapshot();
  for(const [i,item] of r.items.entries()){
   const q=item.question,detail=document.createElement('details');detail.dataset.questionId=q.questionId;detail.dataset.status=item.status;
   const summary=node('summary','第'+(i+1)+'問 ・ '+names[item.status]);summary.className='result-'+item.status;
   const selected=q.options.find(o=>o.optionId===item.selected)?.text??'未回答';
   const correct=q.options.find(o=>o.optionId===q.correctOptionId).text;
   const prompt=node('p',q.prompt);prompt.lang='en';
   const completed=node('p',q.explanation.completedSentence);completed.lang='en';
   const wrong=document.createElement('ul');wrong.append(...q.options.filter(o=>o.optionId!==q.correctOptionId).map(o=>node('li',o.text+'：'+q.explanation.incorrect[o.optionId])));
   detail.append(summary,node('p','習熟度：'+masteryText(state,'part5',q.questionId)),prompt,node('p','回答：'+selected),node('p','正答：'+correct),completed,node('p',q.explanation.translation),node('p',q.explanation.correct),wrong);attachReportControl(prompt,'part5',q);list.append(detail);
  }
  $('results').scrollIntoView({block:'start'});
 }
 $('prev').addEventListener('click',()=>{if(session.move(session.position-1))render();});
 $('next').addEventListener('click',()=>{if(session.move(session.position+1))render();});
 $('clear').addEventListener('click',()=>{if(session.clear()){for(const input of $('options').querySelectorAll('input'))input.checked=false;updateProgress();}});
 $('finish').addEventListener('click',()=>{const r=session.finish();if(r){let failed=false;for(const item of r.items){if(item.status==='unanswered')continue;const saved=recordAnswer('part5',item.question,item.status==='correct');if(saved.status!=='saved'&&saved.status!=='duplicate')failed=true;}showResult(r);if(failed)showSaveWarning($('results'),true);}});
 $('retryMissed').addEventListener('click',()=>{if(session.retryMissed()){render();$('challenge').scrollIntoView({block:'start'});}});
 $('newRound').addEventListener('click',()=>{weights=snapshot();if(session.newRound()){render();$('challenge').scrollIntoView({block:'start'});}});
 $('loadStatus').hidden=true;render();
}catch{$('loadStatus').textContent='教材を読み込めませんでした。ページを再読み込みしてください。';}
