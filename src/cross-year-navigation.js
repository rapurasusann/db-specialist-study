/* UI-01/03: continuous AM2 navigation and shared list/filter predicate. */
(function(){
 const $=id=>document.getElementById(id);
 const originalNavigate=navigate,originalQuestions=renderQuestions;
 const filter=$('filter'), key='db-study-am2-filter-v1';
 const scopeLabel=document.createElement('label');scopeLabel.className='muted';scopeLabel.htmlFor='am2StudyScope';scopeLabel.textContent='学習対象';
 const scope=document.createElement('select');scope.id='am2StudyScope';scope.style.cssText='width:100%;margin:5px 0 10px';
 for(const [v,t] of [['all','全年度'],['year','選択中の年度のみ']]){const o=document.createElement('option');o.value=v;o.textContent=t;scope.append(o)}
 const filterLabel=document.querySelector('label[for="filter"]');filterLabel.before(scopeLabel,scope);
 const info=document.createElement('p');info.id='am2FilterInfo';info.className='muted';info.setAttribute('role','status');$('questions').before(info);
 const valid=['all','available','review','unseen','learning','mastered'];
 let am2Filter='all';
 try{const saved=JSON.parse(localStorage.getItem(key)||'{}');if(['all','year'].includes(saved.scope))scope.value=saved.scope;if(valid.includes(saved.filter))am2Filter=saved.filter}catch{}
 filter.value=am2Filter;
 function saveSettings(){try{localStorage.setItem(key,JSON.stringify({scope:scope.value,filter:am2Filter}))}catch{}}
 function pool(){
  const ys=scope.value==='year'?[year]:Object.keys(years).map(Number).sort((a,b)=>b-a);
  return ys.flatMap(y=>{const c=activeCourses(y).find(c=>c.id==='am2');return c?Array.from({length:c.count},(_,i)=>({y,n:i+1})):[]});
 }
 function matches(q){
  const f=filter.value,id=q.y+':am2:'+q.n;
  if(f==='all')return true;
  if(f==='available')return !!(years[q.y].questions?.['am2:'+q.n]||transcribed[id])?.options;
  return (window.DBStudyMasteryState?.(id)??status(progress[id]||{}))===f;
 }
 window.DBStudyAM2FilteredItems=()=>pool().filter(matches);
 function target(delta){
  const all=pool(),start=all.findIndex(q=>q.y===year&&q.n===number);
  if(start<0)return null;
  for(let i=start+delta;i>=0&&i<all.length;i+=delta)if(matches(all[i]))return all[i];
  return null;
 }
 function go(q){year=q.y;number=q.n;$('year').value=String(year);showAnswer=false;renderStudy();renderMetrics()}
 window.DBStudyCanNavigate=delta=>courseId==='am2'?!!target(delta):delta<0?number>1:number<course().count;
 function refresh(){for(const [id,d] of [['previous',-1],['next',1]])$(id).disabled=courseId==='am2'&&!target(d)}
 let lastCourse=courseId;
 const expandedYears=new Map();let lastListYear=null;
 window.DBStudyRestorePastFilter=(savedScope,savedFilter,savedCourse)=>{if(savedCourse==='am2'){scope.value=savedScope;am2Filter=savedFilter;saveSettings()}filter.value=savedFilter;lastCourse=savedCourse};
 renderQuestions=function(){
  const am=courseId==='am2';scope.hidden=scopeLabel.hidden=info.hidden=!am;
  if(lastCourse!==courseId){if(am)filter.value=am2Filter;else filter.value='all';lastCourse=courseId}
  const root=$('questions');
  if(!am){root.style.display='';return originalQuestions.apply(this,arguments)}
  const all=pool(),items=all.filter(matches);root.replaceChildren();root.style.display='block';
  info.textContent='該当 '+items.length+' / '+all.length+'問'+(items.some(q=>q.y===year&&q.n===number)?'':items.length?'（表示中の問題は条件外）':'（該当問題なし）');
  if(lastListYear!==year){expandedYears.set(year,true);lastListYear=year}
  if(!items.length){root.textContent='該当問題なし';return}
  for(const y of [...new Set(items.map(q=>q.y))]){
   const group=document.createElement('details');group.dataset.year=String(y);group.className='am2YearGroup';group.style.margin='8px 0';group.dataset.currentYear=String(y===year);group.open=scope.value==='year'||(expandedYears.get(y)??y===year);
   const heading=document.createElement('summary');heading.textContent=y+'年度（'+items.filter(q=>q.y===y).length+'問）'+(y===year?'・表示中':'');heading.style.cssText='cursor:pointer;font-weight:600;min-height:24px';group.append(heading);
   heading.addEventListener('click',()=>{expandedYears.set(y,!group.open)});
   const grid=document.createElement('div');grid.className='qgrid';group.append(grid);root.append(group);
   for(const q of items.filter(q=>q.y===y)){
    const st=(window.DBStudyMasteryState?.(y+':am2:'+q.n)??status(progress[y+':am2:'+q.n]||{})),b=document.createElement('button');
    b.className='qbtn '+st+(y===year&&q.n===number?' current':'');b.textContent=q.n;b.title=y+'年度 問'+q.n+'：'+st;b.dataset.year=String(y);if(y===year&&q.n===number)b.setAttribute('aria-current','true');b.onclick=()=>go(q);grid.append(b);
   }
  }
 };
 navigate=function(delta){
  if(courseId!=='am2')return originalNavigate(delta);
  const q=target(delta);if(!q)return;gradeCurrentAnswer();go(q);
 };
 const originalAnswer=renderAnswer;
 renderAnswer=function(){originalAnswer.apply(this,arguments);refresh()};
 function changed(){
  if(courseId!=='am2'){originalQuestions();return}
  am2Filter=filter.value;saveSettings();
  const items=pool().filter(matches);
  if(items.length&&!items.some(q=>q.y===year&&q.n===number)){gradeCurrentAnswer();go(items[0])}
  else {renderQuestions();refresh();window.dispatchEvent(new Event('resize'))}
 }
 filter.onchange=changed;scope.addEventListener('change',changed);
})();
