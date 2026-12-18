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
function am1Matches(n){const f=$('filter').value,id=year+':am1:'+n;if(f==='all')return true;if(f==='available')return !!(years[year].questions?.['am1:'+n]||transcribed[id])?.options;return window.DBStudyMasteryState(id)===f;}
function am1Questions(){
 const root=$('questions');root.style.display='';root.replaceChildren();
 for(let n=1;n<=course().count;n++){if(!am1Matches(n))continue;const st=window.DBStudyMasteryState(year+':am1:'+n)||'unseen',b=document.createElement('button');b.className='qbtn '+st+(n===number?' current':'');b.textContent=n;b.title='問'+n+'：'+st;if(n===number)b.setAttribute('aria-current','true');b.onclick=()=>{gradeCurrentAnswer();number=n;showAnswer=false;renderStudy()};root.append(b);}
 if(!root.children.length)root.textContent='該当問題なし';
}
renderQuestions=function(){if(courseId!=='am1')return baseQuestions.apply(this,arguments);baseQuestions.apply(this,arguments);am1Questions();};
const filterHandler=$('filter').onchange;
$('filter').onchange=function(e){if(courseId==='am1'){renderQuestions();renderAnswer();return;}return filterHandler?.call(this,e);};
const baseNavigate=navigate,baseCanNavigate=window.DBStudyCanNavigate;
function am1Target(delta){for(let n=number+delta;n>=1&&n<=course().count;n+=delta)if(am1Matches(n))return n;return null;}
navigate=function(delta){if(courseId!=='am1')return baseNavigate(delta);const n=am1Target(delta);if(n===null)return;gradeCurrentAnswer();number=n;showAnswer=false;renderStudy();};
window.DBStudyCanNavigate=delta=>courseId==='am1'?am1Target(delta)!==null:baseCanNavigate(delta);
const baseMetrics=renderMetrics;
renderMetrics=function(){const result=baseMetrics.apply(this,arguments);const r=storageCall(readMasteryLedger);
 const courses=activeCourses(year),bars=Array.from($('coursebars').children);
 if(r.status!=='ok'){
  for(const id of ['studied','mastered','mastery','accuracy'])$(id).textContent='—';
  for(const row of bars){row.querySelector('.progress > div').style.width='0%';row.querySelector('strong').textContent='—';}
  return result;
 }
 const byCourse=courses.map(c=>['am1','am2'].includes(c.id)?Array.from({length:c.count},(_,i)=>masteryState(r.value.events,year+':'+c.id+':'+(i+1))):null);
 const rows=byCourse.flatMap(xs=>xs||[]);
 if(!rows.length)return result;
 byCourse.forEach((xs,i)=>{if(!xs?.length||!bars[i])return;const average=xs.reduce((sum,x)=>sum+x.score,0)/xs.length;bars[i].querySelector('.progress > div').style.width=average+'%';bars[i].querySelector('strong').textContent=average.toFixed(1)+'%';});
 const seen=rows.filter(x=>x.seen).length,attempts=rows.reduce((a,x)=>a+x.attempts,0);
 $('studied').textContent=seen+' / '+rows.length;$('mastered').textContent=String(rows.filter(x=>x.mastered).length);$('mastery').textContent=(rows.reduce((a,x)=>a+x.score,0)/rows.length).toFixed(1)+'%';$('accuracy').textContent=attempts?(100*rows.reduce((a,x)=>a+x.correctCount,0)/attempts).toFixed(1)+'%':'—';return result;
};
renderMetrics();
