import {renderRevisionHistory} from '../../core/revision-history-ui.mjs';
import {createReportDialog} from '../../core/report-dialog.mjs';
import {createTurnstileVerifier} from '../../core/turnstile-verifier.mjs';
import {getQualification} from '../../core/registry.mjs';
import {questionRef} from '../../core/question-ref.mjs';
import {revisions} from './revisions.mjs';

const labels=Object.freeze({vocabulary:'英単語・熟語',grammar:'英文法',part5:'Part 5'});
const controls=new WeakMap();
let reporter;
// Candidate pages allow inspecting the UI, but do not enable intake until published.
const live=globalThis.location?.origin==='https://rapurasusann.github.io'&&getQualification('toeic-lr')?.published===true;
const endpoint=live?'https://certification-study-report.certification-study.workers.dev/api/reports':undefined;
const verify=live?createTurnstileVerifier('0x4AAAAAAGu4pCX2HbWaacE5'):undefined;
export function attachReportControl(anchor,material,q){
 if(!anchor)return;
 let pair=controls.get(anchor);
 let control=pair?.control,history=pair?.history;
 if(!control){
  control=document.createElement('button');control.type='button';control.textContent='問題を報告';control.className='qs-report-button';
  history=document.createElement('details');history.className='qs-revision-history';
  anchor.insertAdjacentElement('afterend',control);control.insertAdjacentElement('afterend',history);pair={control,history};controls.set(anchor,pair);
 }
 control.onclick=null;control.hidden=true;history.hidden=true;
 const oldKey=pair.key;pair.key=undefined;
 if(!q||!Object.hasOwn(labels,material))return;
 let ref;try{ref=questionRef('toeic-lr',material,q.questionId);}catch{return;}
 const version=revisions.version(ref);
 if(q.version!==version)return;
 control.hidden=false;history.hidden=false;
 pair.key=JSON.stringify([material,ref.questionId,version]);
 if(oldKey!==pair.key)history.open=false;
 renderRevisionHistory(history,ref,revisions);
 control.onclick=()=>{
  reporter ||= createReportDialog({endpoint,verify,privacyUrl:new URL('../../../privacy.html',import.meta.url).href,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)}});
  reporter.open(ref,version,labels[material]+' / '+ref.questionId+'：'+(q.headword??q.prompt));
 };
}
