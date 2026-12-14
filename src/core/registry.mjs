const dbActions = Object.freeze(['start','resume','review','unseen','learning','due','challenge','past','term','progress']);
const descriptors = Object.freeze([
  Object.freeze({qualificationId:'db-specialist',label:'データベーススペシャリスト',published:true,entry:'index.html',actions:dbActions}),
  Object.freeze({qualificationId:'toeic-lr',label:'TOEIC Listening & Reading',published:false,entry:null,actions:Object.freeze([])})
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
    const url = new URL(getQualification(id).entry,root);
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return null;
    url.searchParams.set('studyAction',action);
    return url.href;
  } catch { return null; }
}
export async function loadQualification(id) {
  if (id==='db-specialist' && getQualification(id).published) return import('../qualifications/db/adapter.mjs');
  return null;
}
