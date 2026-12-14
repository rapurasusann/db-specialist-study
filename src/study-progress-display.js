/* UI-06: position is not learning achievement. Reuse coverage state. */
(function(){
 const $=id=>document.getElementById(id);
 const panel=document.createElement('div');panel.id='am2StudyProgress';panel.hidden=true;
 panel.style.cssText='margin:8px 0 12px;padding:10px;border:1px solid #dae4ee;border-radius:9px';
 panel.innerHTML='<div id="am2Position" class="muted"></div><div id="am2FilteredPosition" class="muted"></div><details id="am2ProgressDetails"><summary style="cursor:pointer;padding:5px 0;font-weight:600" id="am2ProgressSummary">学習進捗</summary><div id="am2ProgressRates"></div><div id="am2StateBar" style="display:flex;height:8px;border-radius:4px;overflow:hidden;margin:8px 0"></div><div id="am2StateCounts" class="muted"></div></details>';
 $('currentTitle').parentElement.after(panel);
 const percent=(n,total)=>total?Math.round(n/total*1000)/10:0;
 function refresh(){
  panel.hidden=courseId!=='am2';if(panel.hidden)return;
  const all=window.DBStudyAM2Coverage?.();if(!all)return;
  all.sort((a,b)=>b.y-a.y||a.n-b.n);
  const filtered=window.DBStudyAM2FilteredItems(),id=year+':am2:'+number;
  const pos=all.findIndex(q=>q.id===id),at=filtered.findIndex(q=>q.y===year&&q.n===number);
  $('am2Position').textContent='全年度の問題位置：'+(pos<0?'対象外':(pos+1)+' / '+all.length+'問');
  $('am2FilteredPosition').textContent='絞り込み内の位置：'+(at<0?'条件外（該当 '+filtered.length+'問）':(at+1)+' / '+filtered.length+'問');
  const total=all.length,seen=all.filter(q=>q.seen).length,mastered=all.filter(q=>q.mastered).length;
  $('am2ProgressSummary').textContent='学習進捗：網羅率 '+percent(seen,total)+'% ／ 定着率 '+percent(mastered,total)+'%';
  $('am2ProgressRates').textContent='学習済み '+seen+' / '+total+'問 ／ 習得済み '+mastered+' / '+total+'問';
  const counts=[total-seen,all.filter(q=>q.seen&&!q.mastered&&q.wrong).length,all.filter(q=>q.seen&&!q.mastered&&!q.wrong).length,mastered];
  const names=['未学習','要復習','学習中','習得済み'],colors=['#87919e','#dc6464','#eab54f','#26966e'];
  $('am2StateBar').replaceChildren();counts.forEach((n,i)=>{const part=document.createElement('span');part.style.cssText='width:'+percent(n,total)+'%;background:'+colors[i];part.title=names[i]+' '+n+'問';$('am2StateBar').append(part)});
  $('am2StateCounts').textContent=counts.map((n,i)=>names[i]+' '+n+'問（'+percent(n,total)+'%）').join(' ／ ');
  for(const group of document.querySelectorAll('#questions details[data-year]')){
   const ys=all.filter(q=>q.y===Number(group.dataset.year)),n=ys.filter(q=>q.seen).length;
   let line=group.querySelector('.am2YearProgress');
   if(!line){line=document.createElement('div');line.className='am2YearProgress muted';line.style.cssText='font-size:.82rem;margin:0 4px 6px';group.querySelector('summary').append(line)}
   line.textContent='学習済み '+n+' / '+ys.length+'問（'+percent(n,ys.length)+'%）';
  }
 }
 const old=renderQuestions;renderQuestions=function(){const result=old.apply(this,arguments);refresh();return result};
 document.addEventListener('DOMContentLoaded',refresh,{once:true});
})();
