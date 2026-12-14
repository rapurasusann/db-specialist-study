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
  const target={past:'viewStudy',term:'viewTerms',challenge:'viewQuiz25',progress:'viewDashboard',resume:'resumeStudy'}[action];
  if(target){const el=$(target);if(!el||el.disabled||(action==='resume'&&$('studyResume').hidden)){fail();return;}el.click();}
  else {
   const s=readDbSnapshot({getItem:k=>window.localStorage.getItem(k)});
   if([s.past,s.term].some(x=>!['ok','missing'].includes(x.status))||!window.DBStudyStartRecommendation?.(action)){fail();return;}
  }
 }catch{fail();}
 finally{url.searchParams.delete('studyAction');history.replaceState(history.state,'',url.href);}
}
if(document.readyState==='complete')run();else window.addEventListener('load',run,{once:true});
