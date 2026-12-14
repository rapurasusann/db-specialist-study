import {questionRef} from './question-ref.mjs';
export const REPORTER_KEY='qs-report-anonymous-id-v1';
export const CATEGORIES=Object.freeze({question:'問題文',choices:'選択肢',answer:'正答',explanation:'解説',media:'図・音声',display:'表示',operation:'操作',other:'その他'});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let temporary;
export function anonymousId(storage,random=()=>crypto.randomUUID()){
 try{const old=storage.getItem(REPORTER_KEY);if(uuid.test(old||''))return {id:old,persistent:true};const id=temporary||random();if(!uuid.test(id))throw Error('id');temporary=id;storage.setItem(REPORTER_KEY,id);return {id,persistent:storage.getItem(REPORTER_KEY)===id};}catch{temporary ||= random();return {id:temporary,persistent:false};}
}
export function reportPayload(ref,version,category,detail,reporter,request,token){
 const question=questionRef(ref.qualificationId,ref.materialId,ref.questionId);
 if(typeof version!=='string'||version.length>128||!Object.hasOwn(CATEGORIES,category)||typeof detail!=='string'||!detail.trim()||detail.length>2000||!uuid.test(reporter)||!uuid.test(request)||typeof token!=='string'||!token||token.length>2048)throw Error('invalid report');
 return {questionRef:question,material_version:version,category,detail:detail.trim(),reporter_id:reporter,request_id:request,token};
}
export async function sendReport(endpoint,payload,fetcher=fetch){
 const url=new URL(endpoint);
 if(url.protocol!=='https:'||url.pathname!=='/api/reports'||url.username||url.password||url.search||url.hash)throw Error('受付先未設定');
 const res=await fetcher(url.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(![200,201].includes(res.status))throw Error('受付できません（HTTP '+res.status+'）。入力内容を保持しています。');
 const data=await res.json();if(!uuid.test(data.report_id||''))throw Error('受付結果を確認できません。');
 return data.report_id;
}
