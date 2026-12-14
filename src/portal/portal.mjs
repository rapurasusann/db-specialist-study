import {listQualifications,loadQualification,resolveAction} from '../core/registry.mjs';
const $=id=>document.getElementById(id), root=new URL('../../',import.meta.url), id='db-specialist';
const select=$('qualification');
for(const q of listQualifications()){const option=document.createElement('option');option.value=q.qualificationId;option.textContent=q.label+(q.published?'':'（準備中）');option.disabled=!q.published;select.append(option);}
select.value=id;
const link=(action,label)=>{const a=document.createElement('a');a.href=resolveAction(id,action,root);a.textContent=label;return a};
for(const [action,label] of [['past','過去問学習'],['challenge','25問チャレンジ'],['term','単語理解'],['progress','学習状況']])$('methods').append(link(action,label));
async function refresh(){
 $('recommendations').replaceChildren();$('summary').replaceChildren();$('resume').hidden=true;$('notice').textContent='';
 try{
  const adapter=await loadQualification(id);
  const overview=adapter.getDbOverview({getItem:k=>window.localStorage.getItem(k)});
  if(overview.resume){$('resume').hidden=false;$('resumeDetail').textContent=overview.resume.label;$('resumeLink').href=resolveAction(id,'resume',root);}
  else if(overview.resumeStatus!=='missing')$('notice').textContent='前回の学習位置を復元できません。学習方法を選んでください。';
  if(overview.status!=='ok'){$('notice').textContent='学習履歴を読み取れません。自由選択は利用できます。';return;}
  for(const a of overview.actions)$('recommendations').append(link(a.action,a.label+' — '+a.count+'問中 '+a.sessionSize+'問（'+a.reason+'）'));
  for(const s of overview.summary){const p=document.createElement('p');p.textContent=(s.materialId==='am2'?'午前Ⅱ':'単語理解')+'：'+s.total+'問／網羅率 '+(s.coverage??'—')+'%／定着率 '+(s.retention??'—')+'%';$('summary').append(p);}
 }catch{$('notice').textContent='学習情報を取得できません。再読み込みするか既存画面を利用してください。';}
}
window.addEventListener('pageshow',refresh);
