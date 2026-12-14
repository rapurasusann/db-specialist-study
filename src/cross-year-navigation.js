/* UI-01: continuous AM2 navigation; stored question IDs remain unchanged. */
(function(){
 const $=id=>document.getElementById(id);
 const originalNavigate=navigate;
 function target(delta){
  const ys=Object.keys(years).map(Number).filter(y=>activeCourses(y).some(c=>c.id==='am2')).sort((a,b)=>b-a);
  const all=ys.flatMap(y=>Array.from({length:activeCourses(y).find(c=>c.id==='am2').count},(_,i)=>({y,n:i+1})));
  const start=all.findIndex(q=>q.y===year&&q.n===number);
  if(start<0)return null;
  for(let i=start+delta;i>=0&&i<all.length;i+=delta){
   const q=all[i];
   if($('filter').value!=='available'||(years[q.y].questions?.['am2:'+q.n]||transcribed[q.y+':am2:'+q.n])?.options)return q;
  }
  return null;
 }
 window.DBStudyCanNavigate=delta=>courseId==='am2'?!!target(delta):delta<0?number>1:number<course().count;
 function refresh(){
  for(const [id,d] of [['previous',-1],['next',1]])$(id).disabled=courseId==='am2'&&!target(d);
 }
 navigate=function(delta){
  if(courseId!=='am2')return originalNavigate(delta);
  const q=target(delta);if(!q)return;
  gradeCurrentAnswer();year=q.y;number=q.n;$('year').value=String(year);showAnswer=false;renderStudy();renderMetrics();
 };
 const originalAnswer=renderAnswer;
 renderAnswer=function(){originalAnswer.apply(this,arguments);refresh()};
 $('filter').addEventListener('change',refresh);
})();
