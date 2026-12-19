export function initMobileStudyPanel(){
 const panel=document.querySelector("#study > aside, #challenge > aside");
 if(!panel)return;
 const mobile=matchMedia("(max-width: 640px)");
 const toggle=document.createElement("button");
 toggle.type="button";
 toggle.className="mobile-study-toggle";
 panel.id="studyQuestionPanel";
 toggle.setAttribute("aria-controls",panel.id);
 panel.before(toggle);
 function setOpen(open){
  panel.hidden=mobile.matches&&!open;
  toggle.hidden=!mobile.matches;
  toggle.setAttribute("aria-expanded",String(!panel.hidden));
  toggle.textContent=panel.hidden?"問題一覧・学習設定を開く":"問題一覧・学習設定を閉じる";
 }
 toggle.addEventListener("click",()=>setOpen(panel.hidden));
 panel.addEventListener("click",event=>{
  if(mobile.matches&&event.target.closest("#questions button")){
   queueMicrotask(()=>{
    if(mobile.matches){
     setOpen(false);
     focusQuestion();
    }
   });
  }
 },true);
 function focusQuestion(){
  const heading=document.getElementById("word");
  const section=heading?.closest("section");
  if(!heading||!section)return;
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
  section.scrollIntoView({block:"start",behavior:"instant"});
 }
 for(const id of ["prev","next"]){
  document.getElementById(id)?.addEventListener("click",()=>{
   if(mobile.matches)requestAnimationFrame(focusQuestion);
  });
 }
 mobile.addEventListener("change",()=>setOpen(false));
 setOpen(false);
}
