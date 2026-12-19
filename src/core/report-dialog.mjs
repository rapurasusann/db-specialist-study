import {anonymousId,CATEGORIES,reportPayload,sendReport} from './report-client.mjs';

// Verification is supplied by the host only when real configuration is available.
export function createReportDialog({document:doc=globalThis.document,storage,endpoint,verify,privacyUrl=new URL('privacy.html',doc.baseURI).href,send=sendReport,random=()=>crypto.randomUUID()}={}){
 const dialog=doc.createElement('dialog');
 dialog.className='qs-report-dialog';
 const form=doc.createElement('form');
 const title=doc.createElement('h2');title.textContent='問題を報告';title.id='qs-report-title';dialog.setAttribute('aria-labelledby',title.id);
 const target=doc.createElement('p');target.className='qs-report-target';
 const category=doc.createElement('select');
 for(const [value,label] of Object.entries(CATEGORIES)){const option=doc.createElement('option');option.value=value;option.textContent=label;category.append(option);}
 const detail=doc.createElement('textarea');detail.required=true;detail.maxLength=2000;detail.rows=5;
 const label=(name,field)=>{const el=doc.createElement('label');el.append(doc.createTextNode(name+' '),field);return el;};
 const note=doc.createElement('p');note.className='qs-report-note';note.textContent='個人情報は入力しないでください。匿名利用者IDと問題・報告内容を送信します。';
 const privacy=doc.createElement('a');privacy.href=privacyUrl;privacy.target='_blank';privacy.rel='noopener noreferrer';privacy.textContent='プライバシー通知（別タブ）';note.append(doc.createTextNode(' '),privacy);
 const verification=doc.createElement('div');verification.className='qs-report-verification';
 const status=doc.createElement('p');status.className='qs-report-status';status.setAttribute('role','status');
 const submit=doc.createElement('button');submit.type='submit';submit.textContent='送信';
 const close=doc.createElement('button');close.type='button';close.textContent='閉じる';
 const actions=doc.createElement('div');actions.className='qs-report-actions';actions.append(close,submit);
 form.append(title,target,label('分類',category),label('詳細',detail),note,verification,status,actions);dialog.append(form);doc.body.append(dialog);
 let current,pending,busy=false,completed=false,reporter;
 const configured=()=>{try{const u=new URL(endpoint);return u.protocol==='https:'&&u.pathname==='/api/reports'&&!u.username&&!u.password&&!u.search&&!u.hash&&typeof verify==='function';}catch{return false;}};
 const refresh=()=>{submit.disabled=busy||completed||!configured();category.disabled=detail.disabled=close.disabled=busy;};
 close.addEventListener('click',()=>{if(!busy)dialog.close();});
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||completed||!current||!configured()||!detail.value.trim())return;
  busy=true;refresh();status.dataset.state='pending';status.textContent='送信中…';
  try{
   reporter ||= anonymousId(storage,random);
   const fingerprint=JSON.stringify([current.ref,current.version,category.value,detail.value.trim(),reporter.id]);
   if(!pending||pending.fingerprint!==fingerprint)pending={fingerprint,id:random()};
   const token=await verify(verification);
   const payload=reportPayload(current.ref,current.version,category.value,detail.value,reporter.id,pending.id,token);
   const id=await send(endpoint,payload);
   completed=true;status.dataset.state='success';status.textContent='受付完了：'+id;detail.value='';pending=undefined;
  }catch{status.dataset.state='error';status.textContent='報告を送信できませんでした。入力内容を保持しています。再度お試しください。';}
  finally{busy=false;refresh();}
 });
 return {dialog,open(ref,version,labelText){
  if(busy||dialog.open)return false;
  const same=current&&JSON.stringify([current.ref,current.version])===JSON.stringify([ref,version]);
  if(!same||completed){detail.value='';category.selectedIndex=0;pending=undefined;}
  current={ref,version};completed=false;target.textContent=labelText+'（'+version+'）';
  status.dataset.state=configured()?'idle':'unavailable';status.textContent=configured()?'':'現在、問題報告の受付は利用できません。';refresh();dialog.showModal();return true;
 }};
}
