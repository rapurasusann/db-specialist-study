import {renderRevisionHistory} from '../../core/revision-history-ui.mjs';
import {createReportDialog} from '../../core/report-dialog.mjs';
import {questionRef} from '../../core/question-ref.mjs';
import {isReportable} from './reportable.mjs';
import {revisions} from './revisions.mjs';

let reporter;
const controls=new WeakMap();
// No live endpoint or verification provider until the separate environment acceptance.
export function attachReportControl(anchor,material,id,label){
 if(!anchor)return;
 let pair=controls.get(anchor);
 let control=pair?.control, history=pair?.history;
 if(!control){
  control=document.createElement('button');control.type='button';control.textContent='問題を報告';control.className='qs-report-button';
  history=document.createElement('details');history.className='qs-revision-history';
  anchor.insertAdjacentElement('afterend',control);control.insertAdjacentElement('afterend',history);controls.set(anchor,{control,history});
 }
 control.onclick=null;control.hidden=true;history.hidden=true;history.replaceChildren();history.open=false;
 let ref;try{ref=questionRef('db-specialist',material,id);}catch{return;}
 if(!isReportable(ref))return;
 control.hidden=false;history.hidden=false;renderRevisionHistory(history,ref,revisions);
 control.onclick=()=>{
  reporter ||= createReportDialog({storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)}});
  reporter.open(ref,revisions.version(ref),label);
 };
}
