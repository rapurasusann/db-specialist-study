const dbActions = Object.freeze(['start','resume','review','unseen','learning','due','challenge','past','term','progress']);
const descriptors = Object.freeze([
  Object.freeze({qualificationId:'db-specialist',label:'データベーススペシャリスト',published:true,entry:'index.html',actions:dbActions}),
  Object.freeze({qualificationId:'toeic-lr',label:'TOEIC® Listening & Reading Test 対策',published:false,entry:'qualifications/toeic/index.html',actions:Object.freeze(['vocabulary','grammar','part5','challenge'])})
]);
export function listQualifications() { return descriptors.slice(); }
export function getQualification(id) { return descriptors.find(d=>d.qualificationId===id) ?? null; }
export function canStart(id,action) {
  const d=getQualification(id);
  return !!d?.published && d.actions.includes(action);
}
// Build a route under the registered site root, not an arbitrary caller-supplied target.
export function resolveAction(id,action,siteRoot) {
  if (!canStart(id,action)) return null;
  try {
    const root = new URL(siteRoot);
    if (!['http:','https:'].includes(root.protocol) || root.username || root.password || root.search || root.hash || !root.pathname.endsWith('/')) return null;
    const toeicRoutes={vocabulary:'index.html',grammar:'grammar.html',part5:'part5.html',challenge:'part5-challenge.html'};
    const url = new URL(id==='toeic-lr'?'qualifications/toeic/'+toeicRoutes[action]:getQualification(id).entry,root);
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return null;
    if(id==='db-specialist')url.searchParams.set('studyAction',action);
    return url.href;
  } catch { return null; }
}
export async function loadQualification(id) {
  if (id==='db-specialist' && getQualification(id).published) return import('../qualifications/db/adapter.mjs');
  if (id==='toeic-lr' && getQualification(id).published) return import('../qualifications/toeic/adapter.mjs');
  return null;
}
