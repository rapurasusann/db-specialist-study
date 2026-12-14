const categories=new Set(['question','choices','answer','explanation','media','display','operation','other']);
const MAX=16384;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
export function validate(body){
 if(!body||typeof body!=='object'||Array.isArray(body))return null;
 const {questionRef:r,material_version='',category,detail,request_id,reporter_id,token}=body;
 if(!r||!text(r.qualificationId,80)||!text(r.materialId,80)||!text(r.questionId,256)||typeof material_version!=='string'||material_version.length>128||!categories.has(category)||!text(detail,2000)||!detail.trim()||typeof request_id!=='string'||!UUID.test(request_id)||typeof reporter_id!=='string'||!UUID.test(reporter_id)||!text(token,2048))return null;
 return {qualification_id:r.qualificationId,material_id:r.materialId,question_id:r.questionId,material_version,category,detail:detail.trim(),request_id:request_id.toLowerCase(),reporter_id:reporter_id.toLowerCase(),token};
}
async function bounded(req){
 const reader=req.body?.getReader();if(!reader)throw Error('body');
 let size=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX){await reader.cancel();throw Error('size');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
async function verify(token,env){
 const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token}),signal:AbortSignal.timeout(5000)});
 if(!res.ok)throw Error('verification unavailable');
 const data=await res.json();return data.success===true&&data.hostname===env.TURNSTILE_HOSTNAME&&data.action==='report';
}
export async function handle(request,env,{verifyToken=verify}={}){
 const origin=request.headers.get('Origin'),allowed=env.LEARNING_ORIGIN;
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
 if(allowed&&origin===allowed)headers['Access-Control-Allow-Origin']=allowed;
 const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
 if(new URL(request.url).pathname!=='/api/reports')return reply(404,{error:'not_found'});
 if(!allowed||origin!==allowed)return reply(403,{error:'origin'});
 if(request.method==='OPTIONS'){
  if(request.headers.get('Access-Control-Request-Method')!=='POST')return reply(405,{error:'method'});
  return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'300'}});
 }
 if(request.method!=='POST')return reply(405,{error:'method'});
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,{error:'content_type'});
 if(Number(request.headers.get('Content-Length'))>MAX)return reply(413,{error:'size'});
 let data;try{data=validate(await bounded(request));}catch(e){return reply(e.message==='size'?413:400,{error:'body'});}
 if(!data)return reply(400,{error:'validation'});
 try{
  if(!env.DB||!env.TURNSTILE_SECRET||!env.TURNSTILE_HOSTNAME||!env.REPORT_LIMITER||typeof env.REPORT_ID_SECRET!=='string'||env.REPORT_ID_SECRET.length<32)return reply(503,{error:'unavailable'});
  const ip=request.headers.get('CF-Connecting-IP');
  if(!ip)return reply(503,{error:'unavailable'});
  const limit=await env.REPORT_LIMITER.limit({key:ip});
  if(!limit.success)return reply(429,{error:'rate_limit'});
  if(!await verifyToken(data.token,env))return reply(403,{error:'challenge'});
  const {qualification_id,material_id,question_id,material_version,category,detail,request_id}=data;
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.REPORT_ID_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const reporter_hash=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('report-v1:'+data.reporter_id))),b=>b.toString(16).padStart(2,'0')).join('');
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([qualification_id,material_id,question_id,material_version,category,detail,reporter_hash])));
  const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  const lookup=()=>env.DB.prepare('SELECT report_id,payload_hash FROM reports WHERE request_id=?').bind(request_id).first();
  const previous=await lookup();
  if(previous)return previous.payload_hash===hash?reply(200,{report_id:previous.report_id}):reply(409,{error:'request_conflict'});
  const report_id=crypto.randomUUID();
  const result=await env.DB.prepare("INSERT INTO reports(report_id,request_id,payload_hash,qualification_id,material_id,question_id,material_version,category,detail,received_at,reporter_hash) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM reportable_questions WHERE qualification_id=? AND material_id=? AND question_id=? AND material_version=? AND accepting=1) ON CONFLICT(request_id) DO NOTHING").bind(report_id,request_id,hash,qualification_id,material_id,question_id,material_version,category,detail,new Date().toISOString(),reporter_hash,qualification_id,material_id,question_id,material_version).run();
  if(result.meta.changes===1)return reply(201,{report_id});
  const existing=await lookup();
  return existing?(existing.payload_hash===hash?reply(200,{report_id:existing.report_id}):reply(409,{error:'request_conflict'})):reply(400,{error:'question_not_reportable'});
 }catch{return reply(503,{error:'unavailable'});}
}
export default {fetch:(request,env)=>handle(request,env)};
