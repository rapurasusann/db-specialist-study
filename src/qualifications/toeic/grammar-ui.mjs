import {initMobileStudyPanel} from './mobile-study-panel.mjs';
import {attachReportControl} from './report-ui.mjs';
import {masterySnapshot,masteryText,modeQuestions,modeLabels} from './learning-ui.mjs';
import {readResume,savePosition,restorePosition} from './resume.mjs';
import {recordAnswer,showSaveWarning} from './history-ui.mjs';
import {categories,validateGrammar,createSession} from './grammar.mjs';
const $=id=>document.getElementById(id);
const status=$('loadStatus'),study=$('study');
function text(id,value){$(id).textContent=value;}
function node(tag,value){const el=document.createElement(tag);el.textContent=value;return el;}
initMobileStudyPanel();
try{
 const response=await fetch(new URL('../../../data/qualifications/toeic/grammar.json',import.meta.url));
 if(!response.ok)throw Error('教材取得失敗');
 const data=await response.json(),errors=validateGrammar(data);
 if(errors.length||!data.questions.length)throw Error('教材形式不正');
 const session=createSession(data.questions),materialId='grammar';
 const snapshot=()=>masterySnapshot({getItem:key=>globalThis.localStorage.getItem(key)});
 const mode=$('masteryFilter');
 for(const [value,label] of Object.entries(modeLabels)){const o=node('option',label);o.value=value;mode.append(o);}
 const requested=new URL(location.href).searchParams.get('studyMode');
 if(['initial','review','priority'].includes(requested))mode.value=requested;
 function applyFilter(){
  if(mode.value==='all')session.filter($('category').value);
  else session.replaceRows(modeQuestions(data.questions,materialId,$('category').value,mode.value,snapshot()));
 }
 for(const [value,label] of [['all','すべて'],...Object.entries(categories).filter(([key])=>data.questions.some(q=>q.category===key))]){
  const o=node('option',label);o.value=value;$('category').append(o);
 }
 let resumeFailed=false;
 function resumeWarning(){
  let warning=study.querySelector('[data-resume-warning]');
  if(!warning){warning=node('p','学習位置を保存・復元できませんでした。');warning.dataset.resumeWarning='';warning.setAttribute('role','alert');study.prepend(warning);}
 }
 try{
  const stored=readResume(globalThis.localStorage);
  if(stored.status==='ok'){
   const p=stored.value.byMaterial['grammar'];
   if(p){if(restorePosition(session,p,categories))$('category').value=p.filter;else resumeFailed=true;}
  }else if(stored.status!=='missing')resumeFailed=true;
 }catch{resumeFailed=true;}
 if(resumeFailed)resumeWarning();
 if(mode.value!=='all'){$('category').value='all';applyFilter();}
 function render(){
  const q=session.current,state=snapshot();
  text('mastery',q?'習熟度：'+masteryText(state,materialId,q.questionId):'');
  text('masteryStatus',state.available?'': '学習履歴を読み取れません。すべての問題は利用できます。');
  if(q&&!resumeFailed&&mode.value==='all'){
   try{const result=savePosition(globalThis.localStorage,{questionRef:{qualificationId:'toeic-lr',materialId:'grammar',questionId:q.questionId},mode:'normal',filter:$('category').value,at:new Date().toISOString()});if(result.status!=='saved')resumeWarning();}
   catch{resumeWarning();}
  }
  text('count',session.count+'問');text('position',q?(session.position+1)+' / '+session.count+' ・ '+categories[q.category]+' ・ '+q.difficulty:'対象なし');
  $('questions').replaceChildren();session.list().forEach((item,i)=>{
   const b=node('button',(i+1)+'. '+categories[item.category]);b.type='button';b.dataset.questionId=item.questionId;b.append(node('small',masteryText(state,materialId,item.questionId)));b.setAttribute('aria-current',i===session.position?'true':'false');
   b.addEventListener('click',()=>{if(session.move(i))render();});$('questions').append(b);
  });
  text('word',q?'第'+(session.position+1)+'問':'対象なし');text('example',q?.prompt??'');text('prompt',q?'空欄に入る最も適切な語句を選んでください。':'');
  attachReportControl($('word'),materialId,q);
  const field=$('options');field.replaceChildren(node('legend','選択肢'));
  if(q)for(const option of q.options){
   const label=document.createElement('label');label.className='option';const input=document.createElement('input');input.type='radio';input.name='answer';input.value=option.optionId;input.checked=option.optionId===session.selected;input.disabled=session.graded||session.revealed;
   input.addEventListener('change',()=>{session.select(option.optionId);$('grade').disabled=!session.selected;});label.append(input,node('span',option.text));
   if(session.graded||session.revealed){if(option.optionId===q.correctOptionId)label.classList.add('correct');else if(option.optionId===session.selected)label.classList.add('incorrect');}
   field.append(label);
  }
  const shown=session.graded||session.revealed;
  $('grade').disabled=!q||!session.selected||shown;$('reveal').disabled=!q||shown;$('retry').hidden=!shown;
  $('prev').disabled=session.position<=0;$('next').disabled=session.position>=session.count-1;
  $('details').hidden=!shown;$('waiting').hidden=shown;text('feedback',session.graded?(session.selected===q.correctOptionId?'正解です。':'不正解です。'):session.revealed?'解説のみ表示（評価対象外）':'');
  if(shown){text('meaning',q.explanation.completedSentence);text('translation',q.explanation.translation);text('reason',q.explanation.correct);$('wrongReasons').replaceChildren(...q.options.filter(o=>o.optionId!==q.correctOptionId).map(o=>node('li',o.text+'：'+q.explanation.incorrect[o.optionId])));}
 }
 $('category').addEventListener('change',()=>{applyFilter();render();});
 mode.addEventListener('change',()=>{applyFilter();render();});
 $('prev').addEventListener('click',()=>{if(session.move(session.position-1))render();});$('next').addEventListener('click',()=>{if(session.move(session.position+1))render();});
 $('grade').addEventListener('click',()=>{const correct=session.grade();if(correct!==null){const saved=recordAnswer('grammar',session.current,correct);render();if(saved.status!=='saved'&&saved.status!=='duplicate')showSaveWarning(study,true);}});$('reveal').addEventListener('click',()=>{if(session.reveal())render();});$('retry').addEventListener('click',()=>{session.retry();render();});
 status.hidden=true;study.hidden=false;render();
}catch{status.textContent='教材を読み込めませんでした。ページを再読み込みしてください。';}
