/* UI-06: retain annual list progress; user removed the main progress panel. */
(function(){
 const percent=(n,total)=>total?Math.round(n/total*1000)/10:0;
 function refresh(){
  if(courseId!=='am2')return;
  const all=window.DBStudyAM2Coverage?.();if(!all)return;
  for(const group of document.querySelectorAll('#questions details[data-year]')){
   const ys=all.filter(q=>q.y===Number(group.dataset.year)),n=ys.filter(q=>q.seen).length;
   let line=group.querySelector('.am2YearProgress');
   if(!line){line=document.createElement('div');line.className='am2YearProgress muted';group.querySelector('summary').append(line)}
   const p=percent(n,ys.length);line.textContent='学習済み '+n+' / '+ys.length+'問（'+p+'%）';
   const bar=document.createElement('div');bar.className='progress';bar.setAttribute('aria-hidden','true');const fill=document.createElement('div');fill.style.width=p+'%';bar.append(fill);line.append(bar);
  }
 }
 function clearFallback(){const topic=document.getElementById('topic');if(topic?.textContent==='原本の開始ページに自動移動')topic.textContent=''}
 const oldStudy=renderStudy;renderStudy=function(){const result=oldStudy.apply(this,arguments);clearFallback();return result};
 clearFallback();
 const old=renderQuestions;renderQuestions=function(){const result=old.apply(this,arguments);refresh();return result};
 document.addEventListener('DOMContentLoaded',refresh,{once:true});
})();
