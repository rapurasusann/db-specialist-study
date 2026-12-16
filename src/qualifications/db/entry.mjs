import {attachReportControl} from './report-ui.mjs';
import {RESUME_MAP} from '../../core/history/backup.mjs';
import {readStored} from '../../core/history/read.mjs';
import {canStart} from '../../core/registry.mjs';
import {readDbSnapshot} from './history.mjs';
const $=id=>document.getElementById(id);
function run(){
 const url=new URL(location.href),p=url.searchParams;
 if(p.has('term')||p.has('termGroup')||!p.has('studyAction'))return;
 const actions=p.getAll('studyAction'),action=actions[0];
 const fail=()=>{const note=document.createElement('p');note.setAttribute('role','status');note.textContent='指定された学習を開始できません。学習方法を選んでください。';$('dashboard').prepend(note);};
 try{
  if(actions.length!==1||!canStart('db-specialist',action)){fail();return;}
  if(p.has('resumeMaterial')){
   const values=p.getAll('resumeMaterial'),m=values[0];
   if(action!=='resume'||values.length!==1||!['am1','am2','term'].includes(m)){fail();return;}
   const map=readStored({getItem:k=>localStorage.getItem(k)},RESUME_MAP);
   const pos=map.value?.[m];
   if(map.status!=='ok'||!pos||(pos.kind==='term'?'term':pos.courseId)!==m||!window.DBStudyResumePosition?.(pos)){fail();return;}
   return;
  }
  const target={past:'viewStudy',term:'viewTerms',challenge:'viewQuiz25',progress:'viewDashboard',resume:'resumeStudy'}[action];
  if(target){const el=$(target);if(!el||el.disabled||(action==='resume'&&$('studyResume').hidden)){fail();return;}el.click();}
  else {
   const s=readDbSnapshot({getItem:k=>window.localStorage.getItem(k)});
   if([s.past,s.term].some(x=>!['ok','missing'].includes(x.status))||!window.DBStudyStartRecommendation?.(action)){fail();return;}
  }
 }catch{fail();}
 finally{url.searchParams.delete('studyAction');url.searchParams.delete('resumeMaterial');history.replaceState(history.state,'',url.href);}
}
if(document.readyState==='complete')run();else window.addEventListener('load',run,{once:true});

// Classic study state is shared with existing learning modules. Keep the CSP hashes unchanged.
function syncPastReport(){
 const title=$('currentTitle');
 attachReportControl(title,courseId,year+':'+courseId+':'+number,title?.textContent||'');
}
const priorRender=renderStudy;
renderStudy=function(){const result=priorRender.apply(this,arguments);syncPastReport();return result;};
syncPastReport();

// MASTERY-05: attach to the existing normal-study grading path, without changing inline CSP.
import {initializeMasteryLedger,appendMasteryEvent,readMasteryLedger} from './mastery-storage.mjs';
import {aggregateMastery} from './mastery-engine.mjs';
const masteryTarget=()=>['am1','am2'].includes(courseId)&&course().type==='choice';
const listingId=()=>year+':'+courseId+':'+number;
let presentation=null,graded=false,answerViewed=false;
function resetPresentation(){
 presentation=globalThis.crypto?.randomUUID?.()??(Date.now()+'-'+Math.random().toString(36).slice(2));
 graded=false;answerViewed=!!showAnswer;
}
function storageCall(fn){try{return fn(window.localStorage)}catch{return {status:'unavailable'}}}
let masteryError=false;
function refreshMastery(){
 const target=masteryTarget();
 const levels=document.querySelector('#study .levels');
 if(levels){levels.hidden=target;levels.style.display=target?'none':'';}
 let label=$('automaticMastery');
 if(!label&&levels){label=document.createElement('p');label.id='automaticMastery';label.setAttribute('aria-live','polite');levels.after(label);}
 if(!label)return;
 label.hidden=!target;
 if(!target)return;
 const ledger=storageCall(readMasteryLedger);
 if(masteryError||ledger.status!=='ok'){label.textContent='習熟度：保存できません。既存の解答記録は保持されます。';return;}
 const result=aggregateMastery(ledger.value.events,listingId());
 label.textContent='習熟度：'+result.score.toFixed(1)+'%（自動判定・有効解答 '+result.attempts+'回）';
}
const originalMasteryRender=renderStudy;
renderStudy=function(){resetPresentation();return originalMasteryRender.apply(this,arguments)};
const originalMasteryAnswer=renderAnswer;
renderAnswer=function(){const result=originalMasteryAnswer.apply(this,arguments);refreshMastery();return result;};
const originalMasteryPut=put;
put=function(update){
 if(masteryTarget()){
  if(update.seenAnswer===true)answerViewed=true;
  if(typeof update.correct==='boolean'&&Object.hasOwn(update,'attempts')&&!graded){
   graded=true;
   if(!presentation)resetPresentation();
   graded=true;
   const result=storageCall(s=>appendMasteryEvent(s,{id:'past:'+presentation,questionId:listingId(),presentationId:presentation,at:Date.now(),correct:update.correct,answerSeen:answerViewed}));
   masteryError=result.status!=='ok';
  }
  // Manual assessment is not accepted for morning study. Grading still updates legacy compatibility fields.
  if(Object.hasOwn(update,'level')&&typeof update.correct!=='boolean'){const {level,...rest}=update;if(!Object.keys(rest).length)return;update=rest;}
 }
 return originalMasteryPut.call(this,update);
};
for(const id of ['officialAnswer','answerLink'])$(id)?.addEventListener('click',()=>{if(masteryTarget())answerViewed=true;});
resetPresentation();
masteryError=storageCall(initializeMasteryLedger).status!=='ok';
refreshMastery();

import {masteryState} from './mastery-summary.mjs';
window.DBStudyMasteryState=id=>{const r=storageCall(readMasteryLedger);return r.status==='ok'?masteryState(r.value.events,id).state:undefined;};
const baseQuestions=renderQuestions;
renderQuestions=function(){const result=baseQuestions.apply(this,arguments);if(courseId==='am1'){for(const b of $('questions').querySelectorAll('.qbtn')){const id=year+':am1:'+Number(b.textContent),st=window.DBStudyMasteryState(id);if(!st)continue;for(const c of ['unseen','review','learning','mastered'])b.classList.toggle(c,c===st);}}return result;};
