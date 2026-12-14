/* UI-02: device-local last displayed learning position, separate from scores. */
(function(){
 const $=id=>document.getElementById(id),key='db-study-resume-v1',qualification='db-specialist';
 const labels={all:'すべての問題',available:'直接表示可能',unseen:'未学習のみ',review:'要復習のみ',learning:'学習中のみ',mastered:'習得済みのみ'};
 let last=null;
 try{last=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 const card=document.createElement('div');card.id='studyResume';card.hidden=true;card.className='separate';
 const title=document.createElement('h2');title.textContent='前回の学習の続き';
 const detail=document.createElement('p');detail.id='studyResumeDetail';
 const button=document.createElement('button');button.type='button';button.id='resumeStudy';button.className='primary';button.textContent='続きから学習する';
 card.append(title,detail,button);$('dashboard').prepend(card);
 function valid(p){
  if(!p||p.qualification!==qualification||!labels[p.filter])return false;
  if(p.kind==='term')return !!window.DBStudyValidateTermPosition?.(p);
  if(p.kind!=='past'||!['am1','am2'].includes(p.courseId)||!Number.isInteger(p.year)||!Number.isInteger(p.number))return false;
  const c=activeCourses(p.year).find(c=>c.id===p.courseId);
  return !!c&&p.number>=1&&p.number<=c.count&&['all','year'].includes(p.scope);
 }
 function refresh(){
  card.hidden=!valid(last);if(card.hidden)return;
  const p=last;
  detail.textContent=(p.kind==='term'?'単語理解 '+p.label:p.year+'年度 '+activeCourses(p.year).find(c=>c.id===p.courseId).name+' 問'+p.number+' ／ '+(p.courseId==='am2'&&p.scope==='all'?'全年度':'選択年度'))+' ／ '+labels[p.filter];
 }
 function store(p){last={...p,qualification,updatedAt:new Date().toISOString()};try{localStorage.setItem(key,JSON.stringify(last))}catch{}refresh()}
 function capture(){
  if(mode!=='study'||$('study').classList.contains('hide')||!['am1','am2'].includes(courseId))return;
  store({kind:'past',year,courseId,number,scope:courseId==='am2'?$('am2StudyScope').value:'year',filter:$('filter').value});
 }
 window.DBStudyRememberTerm=p=>store({kind:'term',...p});
 const old=renderStudy;renderStudy=function(){const result=old.apply(this,arguments);capture();return result};
 $('filter').addEventListener('change',capture);$('am2StudyScope').addEventListener('change',capture);
 button.addEventListener('click',()=>{
  const p=last;if(!valid(p)){refresh();return}
  if(p.kind==='term'){window.DBStudyResumeTerm(p);return}
  year=p.year;courseId=p.courseId;number=p.number;showAnswer=false;$('year').value=String(year);
  window.DBStudyRestorePastFilter(p.scope,p.filter,p.courseId);
  $('viewStudy').click();
 });
 document.addEventListener('DOMContentLoaded',refresh,{once:true});refresh();
})();
