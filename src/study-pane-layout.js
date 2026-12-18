/* UI-09: preserve list scroll, reset only the new question panes. */
(function(){
 const study=document.getElementById('study');if(!study)return;
 const aside=study.querySelector('aside'),list=aside.querySelector('section');
 const question=study.querySelector('.questionpane'),answer=study.querySelector('.answer'),nav=answer.querySelector('.bottom');
 const scroll=document.createElement('div');scroll.className='studyAnswerScroll';
 for(const child of [...answer.childNodes])if(child!==nav)scroll.append(child);
 answer.insertBefore(scroll,nav);
 // Keep the existing navigation controls next to grading, before long explanations.
 scroll.insertBefore(nav,scroll.querySelector('#solution'));
 const toggle=document.createElement('button');toggle.type='button';toggle.id='studyListToggle';toggle.setAttribute('aria-controls','studyQuestionList');
 list.id='studyQuestionList';aside.prepend(toggle);
 function setList(open){aside.dataset.listCollapsed=String(!open);toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'問題一覧を閉じる ▲':'問題一覧を開く ▼'}
 setList(false);toggle.addEventListener('click',()=>setList(aside.dataset.listCollapsed==='true'));
 const mobile=()=>matchMedia('(max-width:920px)').matches;
 let previousId=null;
 const originalQuestions=renderQuestions;
 renderQuestions=function(){const top=list.scrollTop;const result=originalQuestions.apply(this,arguments);list.scrollTop=top;return result};
 const originalStudy=renderStudy;
 renderStudy=function(){
  const id=year+':'+courseId+':'+number,changed=id!==previousId;
  const result=originalStudy.apply(this,arguments);previousId=id;
  if(changed){question.scrollTop=0;scroll.scrollTop=0;answer.scrollTop=0}
  return result;
 };
 list.addEventListener('click',event=>{
  if(!event.target.closest('.qbtn'))return;
  if(mobile()){setList(false);document.getElementById('currentTitle').scrollIntoView({block:'start',behavior:'instant'})}
 });
})();
