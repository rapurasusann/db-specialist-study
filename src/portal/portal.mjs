import {saveQualification} from '../core/qualification-selection.mjs';
import {loadQualification,resolveAction,getQualification} from '../core/registry.mjs';
const $=id=>document.getElementById(id),root=new URL('../../',import.meta.url);
const storage={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v)};
const id=document.body.dataset.qualification;
const available=!!getQualification(id)?.published;
let generation=0;
function route(action,params){const href=resolveAction(id,action,root);if(!href)return null;const u=new URL(href);for(const [k,v] of Object.entries(params??{}))if((id==='db-specialist'&&k==='resumeMaterial'&&['am1','am2','term'].includes(v))||(id==='toeic-lr'&&k==='studyMode'&&['initial','review','priority'].includes(v)))u.searchParams.set(k,v);return u.href;}
function link(action,label,params){const href=route(action,params);if(!href)return null;const a=document.createElement('a');a.href=href;a.textContent=label;return a;}
function append(target,action,label,params){const a=link(action,label,params);if(a)target.append(a);return a;}
async function refresh(){
 if(!available)return;
 const ticket=++generation;
 $('methods').replaceChildren();$('resume').querySelectorAll('[data-material-resume]').forEach(e=>e.remove());$('recommendations').replaceChildren();$('summary').replaceChildren();$('resume').hidden=true;$('resumeLink').hidden=true;$('resumeDetail').textContent='';$('notice').textContent='';
 try{
  const adapter=await loadQualification(id);
  if(ticket!==generation)return;
  if(!adapter)throw Error('Unavailable qualification');
  for(const m of adapter.methods)append($('methods'),m.action,m.label);
  const overview=adapter.getOverview(storage);
  if(overview.resume){const href=route(overview.resume.action,overview.resume.params);if(href){$('resume').hidden=false;$('resumeLink').hidden=false;$('resumeDetail').textContent=overview.resume.label;$('resumeLink').href=href;}}
  else if(overview.resumeStatus!=='missing')$('notice').textContent='前回の学習位置を復元できません。学習方法を選んでください。';
  for(const p of overview.materialResumes??[]){if(p.questionRef.materialId===overview.resume?.questionRef.materialId)continue;const a=append($('resume'),p.action,p.label+' の続き',p.params);if(a){a.dataset.materialResume='true';$('resume').hidden=false;}}
  if(overview.status!=='ok'){$('notice').textContent='学習履歴を読み取れません。自由選択は利用できます。';return;}
  for(const a of overview.actions)append($('recommendations'),a.action,a.label+' — '+a.count+'問中 '+a.sessionSize+'問（'+a.reason+'）',a.params);
  for(const s of overview.summary){const p=document.createElement('p');p.textContent=s.label+'：'+s.total+'問／網羅率 '+(s.coverage??'—')+'%／定着率 '+(s.retention??'—')+'%';$('summary').append(p);}
 }catch{if(ticket===generation)$('notice').textContent='学習情報を取得できません。再読み込みするか既存画面を利用してください。';}
}
if(available){
 const saved=saveQualification(storage,id);
 window.addEventListener('pageshow',refresh);
 window.addEventListener('qualification-restored',refresh);
 refresh().then(()=>{if(saved.status!=='saved')$('notice').textContent+=' 資格選択を保存できませんでした。';});
}else{
 document.querySelector('main').hidden=true;
 const p=document.createElement('p');p.textContent='この資格はまだ公開されていません。';
 const a=document.createElement('a');a.href='./';a.textContent='資格学習ホームへ戻る';
 const footer=document.getElementById('toeicTrademarkNotice');
 document.body.insertBefore(p,footer);document.body.insertBefore(a,footer);
}
