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
