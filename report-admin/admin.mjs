import {authenticate} from './auth.mjs';
import {HTML,JS,CSS} from './ui.mjs';
const statuses=['new','reviewing','fixed','dismissed'];
const categories=['question','choices','answer','explanation','media','display','operation','other'];
const id=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/i.test(v);
const refEqual=(a,b)=>['qualification_id','material_id','question_id','category'].every(k=>a[k]===b[k]);
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const reply=(status,value)=>new Response(JSON.stringify(value),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
const asset=(body,type)=>new Response(body,{headers:{...headers,'Content-Type':type+'; charset=utf-8'}});
const stmt=(db,q,...args)=>db.prepare(q).bind(...args);
async function body(req){
 const reader=req.body?.getReader();if(!reader)throw Error('body');
 let size=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16384){await reader.cancel();throw Error('size');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
export async function handle(req,env,{auth=authenticate}={}){
 const url=new URL(req.url),path=url.pathname;
 if(!env.ADMIN_ORIGIN||url.origin!==env.ADMIN_ORIGIN)return reply(403,{error:'origin'});
 const admin=await auth(req,env);if(!admin)return reply(403,{error:'forbidden'});
 const db=env.DB;
 try{
  if(req.method==='GET'){
   if(path==='/')return asset(HTML,'text/html');
   if(path==='/admin.js')return asset(JS,'text/javascript');
   if(path==='/admin.css')return asset(CSS,'text/css');
   if(path==='/api/reports'){
    const p=url.searchParams,where=[],args=[];
    for(const [key,col,allowed] of [['qualification','qualification_id',null],['status','status',statuses],['category','category',categories]]){
     const v=p.get(key);if(v){if(v.length>80||(allowed&&!allowed.includes(v)))return reply(400,{error:'filter'});where.push('r.'+col+'=?');args.push(v);}
    }
    const keyword=(p.get('q')||'').trim();
    if(keyword.length>100)return reply(400,{error:'search_length'});
    if(keyword){const columns=['detail','question_id','material_id','qualification_id','report_id'];where.push('('+columns.map(col=>'instr(lower(r.'+col+'),lower(?))>0').join(' OR ')+')');args.push(...columns.map(()=>keyword));}
    const page=Number(p.get('page')||1);if(!Number.isInteger(page)||page<1||page>10000)return reply(400,{error:'page'});
    const order=p.get('sort')==='effective'?'effective_count DESC, r.received_at DESC, r.report_id':p.get('sort')==='count'?'question_count DESC, r.received_at DESC, r.report_id':'r.received_at DESC, r.report_id';
    const result=await stmt(db,"SELECT r.report_id,r.qualification_id,r.material_id,r.question_id,r.material_version,r.category,r.detail,r.received_at,r.status,r.group_id, (SELECT count(*) FROM reports q WHERE q.qualification_id=r.qualification_id AND q.material_id=r.material_id AND q.question_id=r.question_id) AS question_count, (SELECT count(DISTINCT CASE WHEN q.reporter_hash IS NULL THEN 'receipt:'||q.report_id ELSE 'reporter:'||q.reporter_hash END) FROM reports q WHERE q.qualification_id=r.qualification_id AND q.material_id=r.material_id AND q.question_id=r.question_id) AS question_unique, CASE WHEN r.group_id IS NULL THEN 1 ELSE (SELECT count(*) FROM reports g WHERE g.group_id=r.group_id) END AS group_count, CASE WHEN r.group_id IS NULL THEN 1 ELSE (SELECT count(DISTINCT json_array(g.material_version,CASE WHEN g.reporter_hash IS NULL THEN 'receipt:'||g.report_id ELSE 'reporter:'||g.reporter_hash END)) FROM reports g WHERE g.group_id=r.group_id) END AS effective_count FROM reports r "+(where.length?'WHERE '+where.join(' AND '):'')+' ORDER BY '+order+' LIMIT 51 OFFSET ?',...args,(page-1)*50).all();
    return reply(200,{reports:result.results.slice(0,50),hasMore:result.results.length>50,page});
   }
   if(path==='/api/retention'){
    const cutoff=new Date();cutoff.setUTCFullYear(cutoff.getUTCFullYear()-1);
    const eligible=await stmt(db,retentionSQL+' LIMIT 101',cutoff.toISOString()).all();
    const groups=await stmt(db,groupRetentionSQL+' LIMIT 51',cutoff.toISOString(),cutoff.toISOString(),cutoff.toISOString()).all();
    return reply(200,{cutoff:cutoff.toISOString(),reports:eligible.results.slice(0,100),hasMore:eligible.results.length>100,groupUnits:groups.results.slice(0,50),hasMoreGroups:groups.results.length>50});
   }
   if(path==='/api/stats'){
    const totals=await stmt(db,"SELECT count(*) AS total, coalesce(sum(status='new'),0) AS unread, coalesce(sum(status='reviewing'),0) AS reviewing, coalesce(sum(status='fixed'),0) AS fixed, coalesce(sum(status='dismissed'),0) AS dismissed, count(DISTINCT group_id) AS groups FROM reports").first();
    return reply(200,totals);
   }
   if(path==='/api/export'){
    const result=await stmt(db,'SELECT report_id,request_id,payload_hash,qualification_id,material_id,question_id,material_version,category,detail,received_at,status,group_id FROM reports ORDER BY received_at,report_id LIMIT 10001').all();
    if(result.results.length>10000)return reply(413,{error:'export_limit'});
    const groups=await stmt(db,'SELECT * FROM issue_groups LIMIT 10001').all();
    const actions=await stmt(db,'SELECT * FROM report_actions LIMIT 20001').all();
    if(groups.results.length>10000||actions.results.length>20000)return reply(413,{error:'export_limit'});
    const revisions=await stmt(db,'SELECT * FROM report_revision_links LIMIT 20001').all();
    if(revisions.results.length>20000)return reply(413,{error:'export_limit'});
    return reply(200,{format:'report-admin-export-v1',exported_at:new Date().toISOString(),reports:result.results,groups:groups.results,actions:actions.results,revisions:revisions.results});
   }
   if(path==='/api/detail'){
    const reportId=url.searchParams.get('id');if(!id(reportId))return reply(400,{error:'id'});
    const report=await stmt(db,'SELECT report_id,qualification_id,material_id,question_id,material_version,category,detail,received_at,status,group_id FROM reports WHERE report_id=?',reportId).first();if(!report)return reply(404,{error:'missing'});
    const group=report.group_id?await stmt(db,'SELECT * FROM issue_groups WHERE group_id=?',report.group_id).first():null;
    const matches=await stmt(db,'SELECT r.report_id,r.group_id,r.status,r.detail,r.received_at,(SELECT revision FROM issue_groups g WHERE g.group_id=r.group_id) AS group_revision,(SELECT count(*) FROM reports x WHERE x.group_id=r.group_id) AS group_count FROM reports r WHERE qualification_id=? AND material_id=? AND question_id=? AND category=? AND report_id<>? ORDER BY received_at DESC LIMIT 100',report.qualification_id,report.material_id,report.question_id,report.category,reportId).all();
    const history=await stmt(db,'SELECT * FROM report_actions WHERE report_id=? OR (group_id IS NOT NULL AND group_id=?) ORDER BY created_at DESC LIMIT 100',reportId,report.group_id).all();
    const revisions=await stmt(db,'SELECT * FROM report_revision_links WHERE report_id=? ORDER BY created_at DESC LIMIT 100',reportId).all();
    const groupCount=group?(await stmt(db,'SELECT count(*) AS n FROM reports WHERE group_id=?',group.group_id).first()).n:0;
    const effectiveCount=group?(await stmt(db,"SELECT count(DISTINCT json_array(material_version,CASE WHEN reporter_hash IS NULL THEN 'receipt:'||report_id ELSE 'reporter:'||reporter_hash END)) AS n FROM reports WHERE group_id=?",group.group_id).first()).n:1;
    const unknownCount=group?(await stmt(db,'SELECT count(*) AS n FROM reports WHERE group_id=? AND reporter_hash IS NULL',group.group_id).first()).n:(await stmt(db,'SELECT reporter_hash IS NULL AS n FROM reports WHERE report_id=?',reportId).first()).n;
    return reply(200,{report,group,groupCount,effectiveCount,unknownCount,candidates:matches.results,history:history.results,revisions:revisions.results});
   }
   return reply(404,{error:'not_found'});
  }
  if(req.method!=='POST'||path!=='/api/action')return reply(405,{error:'method'});
  if(req.headers.get('Origin')!==env.ADMIN_ORIGIN||!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''))return reply(403,{error:'csrf'});
  let b;try{b=await body(req);}catch{return reply(400,{error:'body'});}
  if(b?.action==='purge_group_unit')return await purgeGroupUnit(db,b,admin);
  if(b?.action==='purge_expired')return await purgeExpired(db,b,admin);
  if(b?.action==='link_revision')return await linkRevision(db,b,admin);
  if(b&&['group_status','merge_groups'].includes(b.action))return await groupAction(db,b,admin);
  if(!b||!id(b.report_id)||!['status','group','split'].includes(b.action)||typeof b.memo!=='string'||b.memo.length>1000)return reply(400,{error:'validation'});
  const old=await stmt(db,'SELECT * FROM reports WHERE report_id=?',b.report_id).first();if(!old)return reply(404,{error:'missing'});
  if(b.expected_status!==old.status||b.expected_group!==old.group_id)return reply(409,{error:'conflict'});
  const now=new Date().toISOString(),aid=crypto.randomUUID(),commands=[];
  // The audit insert has a NOT NULL guard: a stale comparison aborts the whole D1 batch.
  const guard='EXISTS(SELECT 1 FROM reports WHERE report_id=? AND status=? AND group_id IS ?)';
  const guardArgs=[old.report_id,old.status,old.group_id];
  let next={status:old.status,group_id:old.group_id};
  if(b.action==='status'){
   if(!statuses.includes(b.status))return reply(400,{error:'status'});
   next.status=b.status;
  }else if(b.action==='split'){
   if(!old.group_id)return reply(400,{error:'group'});next.group_id=null;
  }else{
   if(old.group_id)return reply(409,{error:'split_first'});
   if(!id(b.target_id)||b.target_id===old.report_id)return reply(400,{error:'target'});
   const target=await stmt(db,'SELECT * FROM reports WHERE report_id=?',b.target_id).first();
   if(!target||!refEqual(old,target))return reply(400,{error:'different_question'});
   const gid=target.group_id||crypto.randomUUID();
   next.group_id=gid;
   commands.push(stmt(db,"INSERT INTO report_actions(action_id,report_id,group_id,action,before_json,after_json,memo,admin_id,created_at) VALUES(?,?,?,'group_target_guard',?,?,?,CASE WHEN EXISTS(SELECT 1 FROM reports WHERE report_id=? AND group_id IS ? AND status=?) THEN ? ELSE NULL END,?)",crypto.randomUUID(),target.report_id,gid,JSON.stringify({group_id:target.group_id}),JSON.stringify({group_id:gid}),b.memo,target.report_id,target.group_id,target.status,admin,now));
   if(!target.group_id){
    commands.push(stmt(db,"INSERT INTO issue_groups(group_id,qualification_id,material_id,question_id,category,title,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'new',?,?)",gid,old.qualification_id,old.material_id,old.question_id,old.category,old.question_id,now,now));
    commands.push(stmt(db,'UPDATE reports SET group_id=? WHERE report_id=?',gid,target.report_id));
   }
  }
  commands.unshift(stmt(db,'INSERT INTO report_actions(action_id,report_id,group_id,action,before_json,after_json,memo,admin_id,created_at) VALUES(?,?,?,?,?,?,?,CASE WHEN '+guard+' THEN ? ELSE NULL END,?)',aid,old.report_id,next.group_id??old.group_id,b.action,JSON.stringify({status:old.status,group_id:old.group_id}),JSON.stringify(next),b.memo,...guardArgs,admin,now));
  commands.push(stmt(db,'UPDATE reports SET status=?,group_id=? WHERE report_id=?',next.status,next.group_id,old.report_id));
  for(const gid of new Set([old.group_id,next.group_id].filter(Boolean)))commands.push(stmt(db,"UPDATE issue_groups SET revision=revision+1,updated_at=?,status=CASE WHEN EXISTS(SELECT 1 FROM reports WHERE group_id=? AND status='new') THEN 'new' WHEN EXISTS(SELECT 1 FROM reports WHERE group_id=? AND status='reviewing') THEN 'reviewing' WHEN EXISTS(SELECT 1 FROM reports WHERE group_id=? AND status='fixed') THEN 'fixed' ELSE 'dismissed' END WHERE group_id=?",now,gid,gid,gid,gid));
  try{await db.batch(commands);}catch{return reply(409,{error:'conflict_or_write_failed'});}
  return reply(200,{ok:true});
 }catch{return reply(503,{error:'unavailable'});}
}


// Require explicit closure history. Last audit timestamp is deliberately conservative:
// subsequent review, grouping or linking extends retention; unresolved reports are excluded.
const retentionSQL="SELECT r.report_id,r.status,max(a.created_at) AS last_activity FROM reports r JOIN report_actions a ON a.report_id=r.report_id OR (a.report_id IS NULL AND a.group_id=r.group_id) WHERE r.group_id IS NULL AND r.status IN ('fixed','dismissed') AND NOT EXISTS(SELECT 1 FROM report_actions ga WHERE ga.report_id=r.report_id AND ga.group_id IS NOT NULL) GROUP BY r.report_id,r.status HAVING max(a.created_at)<=? AND sum(CASE WHEN a.report_id=r.report_id AND a.action IN ('status','group_status') AND CASE WHEN json_valid(a.after_json) THEN json_extract(a.after_json,'$.status') ELSE NULL END=r.status THEN 1 ELSE 0 END)>0 ORDER BY last_activity,r.report_id";
async function purgeExpired(db,b,admin){
 if(!Array.isArray(b.report_ids)||b.report_ids.length<1||b.report_ids.length>100||!b.report_ids.every(id)||new Set(b.report_ids).size!==b.report_ids.length||b.confirm!=='DELETE_EXPIRED')return reply(400,{error:'validation'});
 const cutoff=new Date();cutoff.setUTCFullYear(cutoff.getUTCFullYear()-1);
 const rows=(await stmt(db,retentionSQL+' LIMIT 101',cutoff.toISOString()).all()).results;
 if(!b.report_ids.every(i=>rows.some(r=>r.report_id===i)))return reply(409,{error:'retention_conflict'});
 const now=new Date().toISOString(),commands=[];
 // Guard the batch against any eligibility change before deletion.
 for(const i of b.report_ids){
  const r=await stmt(db,'SELECT group_id FROM reports WHERE report_id=?',i).first();
  if(!r)return reply(409,{error:'retention_conflict'});
  // Do not remove shared group audit evidence while other members remain.
  // Group-level notes can contain original content; grouped records are deferred
  // to the separate whole-group retention procedure rather than partially erased.
  if(r.group_id)return reply(409,{error:'group_retention_required'});
  commands.push(stmt(db,"INSERT INTO report_actions(action_id,action,after_json,admin_id,created_at) VALUES(?,'retention_purge',?,CASE WHEN EXISTS(SELECT 1 FROM ("+retentionSQL+") eligible JOIN reports rr ON rr.report_id=eligible.report_id WHERE eligible.report_id=? AND rr.group_id IS NULL) THEN ? ELSE NULL END,?)",crypto.randomUUID(),JSON.stringify({count:1}),cutoff.toISOString(),i,admin,now));
  commands.push(stmt(db,'DELETE FROM report_revision_links WHERE report_id=?',i));
  commands.push(stmt(db,'DELETE FROM report_actions WHERE report_id=?',i));
  commands.push(stmt(db,'DELETE FROM reports WHERE report_id=?',i));
 }
 try{await db.batch(commands);}catch{return reply(409,{error:'conflict_or_write_failed'});}
 return reply(200,{ok:true,count:b.report_ids.length});
}


/* All historical group links are constrained to the same question/category.
 * Use that complete unit, including separated reports and empty groups, to avoid
 * deleting shared audit notes while a related report is unresolved.
 */
const groupRetentionSQL=`
SELECT r.qualification_id,r.material_id,r.question_id,r.category,count(*) AS report_count
FROM reports r
GROUP BY r.qualification_id,r.material_id,r.question_id,r.category
HAVING sum(CASE WHEN r.group_id IS NOT NULL OR EXISTS(SELECT 1 FROM report_actions a WHERE a.report_id=r.report_id AND a.group_id IS NOT NULL) THEN 1 ELSE 0 END)>0
AND sum(CASE WHEN r.status NOT IN ('fixed','dismissed') OR r.received_at>?
 OR NOT EXISTS(SELECT 1 FROM report_actions a WHERE a.report_id=r.report_id AND a.action IN ('status','group_status') AND CASE WHEN json_valid(a.after_json) THEN json_extract(a.after_json,'$.status') ELSE NULL END=r.status)
 OR EXISTS(SELECT 1 FROM report_actions a WHERE a.report_id=r.report_id AND a.created_at>?)
 THEN 1 ELSE 0 END)=0
AND NOT EXISTS(SELECT 1 FROM issue_groups g WHERE g.qualification_id=r.qualification_id AND g.material_id=r.material_id AND g.question_id=r.question_id AND g.category=r.category AND (g.status NOT IN ('fixed','dismissed') OR g.updated_at>?))
ORDER BY r.qualification_id,r.material_id,r.question_id,r.category`;
async function purgeGroupUnit(db,b,admin){
 const keys=['qualification_id','material_id','question_id','category'];
 if(!b.unit||!keys.every(k=>typeof b.unit[k]==='string'&&b.unit[k].length>0&&b.unit[k].length<=256)||!categories.includes(b.unit.category)||!Number.isInteger(b.expected_count)||b.expected_count<1||b.confirm!=='DELETE_GROUP_UNIT')return reply(400,{error:'validation'});
 const args=keys.map(k=>b.unit[k]),where=keys.map(k=>k+'=?').join(' AND ');
 const cutoff=new Date();cutoff.setUTCFullYear(cutoff.getUTCFullYear()-1);
 const time=cutoff.toISOString(),now=new Date().toISOString();
 const guard="EXISTS(SELECT 1 FROM ("+groupRetentionSQL+") eligible WHERE "+where+" AND report_count=?)";
 const commands=[
 stmt(db,"INSERT INTO report_actions(action_id,action,after_json,admin_id,created_at) VALUES(?,'retention_purge_group',?,CASE WHEN "+guard+" THEN ? ELSE NULL END,?)",crypto.randomUUID(),JSON.stringify({count:b.expected_count}),time,time,time,...args,b.expected_count,admin,now),
 stmt(db,"DELETE FROM report_revision_links WHERE report_id IN (SELECT report_id FROM reports WHERE "+where+")",...args),
 stmt(db,"DELETE FROM report_actions WHERE report_id IN (SELECT report_id FROM reports WHERE "+where+") OR group_id IN (SELECT group_id FROM issue_groups WHERE "+where+")",...args,...args),
 stmt(db,"DELETE FROM reports WHERE "+where,...args),
 stmt(db,"DELETE FROM issue_groups WHERE "+where,...args)
 ];
 try{await db.batch(commands);}catch{return reply(409,{error:'retention_conflict'});}
 return reply(200,{ok:true,count:b.expected_count});
}

async function linkRevision(db,b,admin){
 if(!id(b.report_id)||typeof b.version!=='string'||!/^v?[0-9][0-9A-Za-z.\-]{0,63}$/.test(b.version)||typeof b.commit!=='string'||!/^[0-9a-f]{40}$/.test(b.commit)||typeof b.memo!=='string'||!b.memo.trim()||b.memo.length>1000)return reply(400,{error:'validation'});
 const old=await stmt(db,'SELECT * FROM reports WHERE report_id=?',b.report_id).first();
 if(!old)return reply(404,{error:'missing'});
 if(b.expected_status!==old.status||b.expected_group!==old.group_id)return reply(409,{error:'conflict'});
 const now=new Date().toISOString(),link=crypto.randomUUID();
 const actions=[
  stmt(db,"INSERT INTO report_actions(action_id,report_id,group_id,action,after_json,memo,admin_id,created_at) VALUES(?,?,?,'link_revision',?,?,CASE WHEN EXISTS(SELECT 1 FROM reports WHERE report_id=? AND status=? AND group_id IS ?) THEN ? ELSE NULL END,?)",crypto.randomUUID(),old.report_id,old.group_id,JSON.stringify({version:b.version,commit:b.commit}),b.memo,old.report_id,old.status,old.group_id,admin,now),
  stmt(db,'INSERT INTO report_revision_links(link_id,report_id,material_version,commit_sha,reason,admin_id,created_at) VALUES(?,?,?,?,?,?,?)',link,old.report_id,b.version,b.commit,b.memo,admin,now)
 ];
 try{await db.batch(actions);}catch{return reply(409,{error:'conflict_or_write_failed'});}
 return reply(200,{ok:true});
}
async function groupAction(db,b,admin){
 if(!id(b.group_id)||!Number.isInteger(b.expected_revision)||typeof b.memo!=='string'||b.memo.length>1000)return reply(400,{error:'validation'});
 const g=await stmt(db,'SELECT * FROM issue_groups WHERE group_id=?',b.group_id).first();
 if(!g)return reply(404,{error:'missing'});
 if(g.revision!==b.expected_revision)return reply(409,{error:'conflict'});
 const now=new Date().toISOString(),commands=[];
 const guard=(group,revision)=>stmt(db,"INSERT INTO report_actions(action_id,group_id,action,before_json,after_json,memo,admin_id,created_at) VALUES(?,?,?,?,?,?,CASE WHEN EXISTS(SELECT 1 FROM issue_groups WHERE group_id=? AND revision=?) THEN ? ELSE NULL END,?)",crypto.randomUUID(),group,b.action,JSON.stringify({revision}),JSON.stringify({status:b.status??null,target_group:b.target_group??null}),b.memo,group,revision,admin,now);
 commands.push(guard(g.group_id,g.revision));
 if(b.action==='group_status'){
  if(!statuses.includes(b.status))return reply(400,{error:'status'});
  commands.push(stmt(db,"INSERT INTO report_actions(action_id,report_id,group_id,action,before_json,after_json,memo,admin_id,created_at) SELECT lower(hex(randomblob(16))),report_id,group_id,'group_status',json_object('status',status),json_object('status',?),?,?,? FROM reports WHERE group_id=?",b.status,b.memo,admin,now,g.group_id));
  commands.push(stmt(db,'UPDATE reports SET status=? WHERE group_id=?',b.status,g.group_id));
  commands.push(stmt(db,'UPDATE issue_groups SET status=?,revision=revision+1,updated_at=? WHERE group_id=?',b.status,now,g.group_id));
 }else{
  if(!id(b.target_group)||b.target_group===g.group_id||!Number.isInteger(b.target_revision))return reply(400,{error:'target'});
  const target=await stmt(db,'SELECT * FROM issue_groups WHERE group_id=?',b.target_group).first();
  if(!target||!refEqual(g,target))return reply(400,{error:'different_question'});
  if(target.revision!==b.target_revision)return reply(409,{error:'conflict'});
  commands.push(guard(target.group_id,target.revision));
  commands.push(stmt(db,"INSERT INTO report_actions(action_id,report_id,group_id,action,before_json,after_json,memo,admin_id,created_at) SELECT lower(hex(randomblob(16))),report_id,group_id,'merge_groups',json_object('group_id',group_id),json_object('group_id',?),?,?,? FROM reports WHERE group_id=?",target.group_id,b.memo,admin,now,g.group_id));
  commands.push(stmt(db,'UPDATE reports SET group_id=? WHERE group_id=?',target.group_id,g.group_id));
  commands.push(stmt(db,"UPDATE issue_groups SET revision=revision+1,updated_at=?,status='dismissed' WHERE group_id=?",now,g.group_id));
  commands.push(stmt(db,"UPDATE issue_groups SET revision=revision+1,updated_at=?,status=CASE WHEN EXISTS(SELECT 1 FROM reports WHERE group_id=? AND status='new') THEN 'new' WHEN EXISTS(SELECT 1 FROM reports WHERE group_id=? AND status='reviewing') THEN 'reviewing' WHEN EXISTS(SELECT 1 FROM reports WHERE group_id=? AND status='fixed') THEN 'fixed' ELSE 'dismissed' END WHERE group_id=?",now,target.group_id,target.group_id,target.group_id,target.group_id));
 }
 try{await db.batch(commands);}catch{return reply(409,{error:'conflict_or_write_failed'});}
 return reply(200,{ok:true});
}

export default {fetch:(req,env)=>handle(req,env)};
