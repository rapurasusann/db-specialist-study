import {createReportDialog} from '../../core/report-dialog.mjs';
import {questionRef} from '../../core/question-ref.mjs';
import {isReportable} from './reportable.mjs';
import {revisions} from './revisions.mjs';

let reporter;
const controls=new WeakMap();
// No live endpoint or verification provider until the separate environment acceptance.
export function attachReportControl(anchor,material,id,label){
 if(!anchor)return;
 let control=controls.get(anchor);
 if(!control){
  control=document.createElement('button');control.type='button';control.textContent='問題を報告';control.className='qs-report-button';
  anchor.insertAdjacentElement('afterend',control);controls.set(anchor,control);
 }
 control.onclick=null;control.hidden=true;
 let ref;try{ref=questionRef('db-specialist',material,id);}catch{return;}
 if(!isReportable(ref))return;
 control.hidden=false;
 control.onclick=()=>{
  reporter ||= createReportDialog({storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)}});
  reporter.open(ref,revisions.version(ref),label);
 };
}
