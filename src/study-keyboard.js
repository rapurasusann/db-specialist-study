/* UI-08: use existing controls, preserve native keyboard behavior. */
(function(){
 const byId=id=>document.getElementById(id);
 const visible=e=>!!e&&e.getClientRects().length>0&&!e.closest('[hidden],.hide');
 const ready=e=>visible(e)&&!e.disabled&&e.getAttribute('aria-disabled')!=='true';
 const letters='アイウエ';
 const common='1〜4：ア〜エを選択　Enter：判定　← →：問題移動　Esc：用語解説を閉じる';
 function context(){
  if(visible(byId('quiz25Screen'))&&visible(byId('quiz25Work')))return {root:'quiz25Choices',grade:'quiz25Submit',prev:'quiz25Back',next:'quiz25Next',hint:common};
  if(visible(byId('termPractice')))return {root:'termChoices',prev:'termPrev',next:'termNext',term:true,hint:'1〜4：ア〜エを選択・即時判定　← →：問題移動　Esc：用語解説を閉じる'};
  if(visible(byId('study'))&&visible(byId('morning')))return {root:'choices',grade:'grade',prev:'previous',next:'next',hint:common};
  return null;
 }
 const hint=document.createElement('p');hint.id='studyKeyboardHint';hint.className='muted';hint.style.cssText='margin:4px 0 0;font-size:.75rem';hint.hidden=true;
 byId('studyMenu').append(hint);
 function refresh(){const c=context();const value=c?.hint||'';if(hint.textContent!==value)hint.textContent=value;const hidden=!c||matchMedia('(max-width:920px)').matches;if(hint.hidden!==hidden)hint.hidden=hidden}
 new MutationObserver(refresh).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});window.addEventListener('resize',refresh);refresh();
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  if(e.key==='Escape')return; // glossary already handles Escape
  const target=e.target instanceof Element?e.target:null;
  if(target?.closest('textarea,select,[contenteditable]:not([contenteditable=false]),input:not([type=radio]):not([type=checkbox]),[role=textbox],dialog,[role=dialog]'))return;
  if(e.key==='Enter'&&target?.closest('button,a,input,summary,[role=button],[role=switch]')&&!target.matches('input[type=radio]'))return;
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&target?.closest('input[type=radio],input[type=checkbox],summary,[role=slider]'))return;
  const c=context();if(!c)return;
  let action;
  if(/^[1-4]$/.test(e.key)){
   const root=byId(c.root),letter=letters[Number(e.key)-1];
   action=c.term?[...root.querySelectorAll('.termChoice>button')].find(b=>b.textContent===letter):[...root.querySelectorAll('input[type=radio]')].find(b=>b.value===letter);
  }else if(e.key==='Enter'&&c.grade){
   if(!byId(c.root)?.querySelector('input:checked'))return;
   action=byId(c.grade);
  }else if(e.key==='ArrowLeft')action=byId(c.prev);
  else if(e.key==='ArrowRight')action=byId(c.next);
  if(!ready(action))return;
  e.preventDefault();action.click();
 });
})();
