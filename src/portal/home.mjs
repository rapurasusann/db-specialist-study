import {saveQualification} from '../core/qualification-selection.mjs';
import {listQualifications} from '../core/registry.mjs';
const cards=document.getElementById('qualificationCards');
const dashboards={'db-specialist':'../index.html?studyAction=progress','toeic-lr':'./toeic.html'};
for(const q of listQualifications()){
 if(!q.published||!dashboards[q.qualificationId])continue;
 const a=document.createElement('a');a.href=dashboards[q.qualificationId];a.className='qualificationCard';
 const icon=document.createElement('span');icon.className='qualificationIcon';icon.setAttribute('aria-hidden','true');icon.textContent=q.qualificationId==='toeic-lr'?'A':'▤';
 const name=document.createElement('span');name.textContent=q.label;a.append(icon,name);a.addEventListener('click',()=>{try{saveQualification(localStorage,q.qualificationId);}catch{}});cards.append(a);
 if(q.qualificationId==='toeic-lr')document.getElementById('toeicTrademarkNotice').hidden=false;
}
