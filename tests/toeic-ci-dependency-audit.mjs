import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const tracked=git('ls-files','-z').split('\0').filter(Boolean);
const root=git('rev-parse','--show-toplevel');
const workflows=['toeic-r2-final-acceptance.yml','toeic-vocabulary.yml','toeic-r2-06-acceptance.yml','qualification-portal.yml','report-admin.yml','report-intake.yml','toeic-security-audit.yml','toeic-r2-dependency-audit.yml'];
const specs=new Set(),actions=new Set();
for(const name of workflows){
 const text=readFileSync(join(root,'.github/workflows',name),'utf8');
 for(const line of text.split('\n')){
  const a=line.match(/^\s*(?:- )?uses:\s*([a-zA-Z0-9_.\/-]+@[a-zA-Z0-9_.\/-]+)/);
  if(a)actions.add(a[1]);
  if(/\bnpm\s+(?:install|i|ci|exec)\b|\bnpx\b/.test(line)){
   const m=line.match(/^\s*- run: npm install --no-save (?:--package-lock=false )?(playwright(?:@\d+\.\d+\.\d+)?)\s*$/);
   if(m){specs.add(m[1]);continue;}
   assert.match(line,/^\s*- run: npx playwright install --with-deps chromium\s*$/,name+' contains unreviewed dependency command');
  }
 }
}
const manifests=tracked.filter(p=>/(?:^|\/)(?:package\.json|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml)$/.test(p));
console.log('CANDIDATE_SHA='+git('rev-parse','HEAD'));
console.log('TRACKED_NODE_MANIFESTS='+JSON.stringify(manifests));
assert.equal(manifests.length,0,'Tracked Node manifests require separate audit');
console.log('R2_WORKFLOWS='+workflows.length);
console.log('R2_ACTION_REFS='+JSON.stringify([...actions].sort()));
console.log('R2_NPM_SPECS='+JSON.stringify([...specs].sort()));
assert.ok(specs.has('playwright@1.57.0')&&specs.has('playwright'),'Expected fixed and floating CI versions');
const temp=mkdtempSync(join(tmpdir(),'r2-npm-audit-'));
const npm=(cwd,args)=>spawnSync('npm',args,{cwd,encoding:'utf8',timeout:90000,maxBuffer:5*1024*1024,env:{...process.env,npm_config_ignore_scripts:'true',npm_config_registry:'https://registry.npmjs.org/',npm_config_fetch_retries:'0'}});
let bad=0;
try{
 for(const spec of [...specs].sort()){
  const folder=mkdtempSync(join(temp,'graph-'));
  writeFileSync(join(folder,'package.json'),JSON.stringify({name:'r2-ci-audit',version:'1.0.0',private:true}));
  const install=npm(folder,['install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund','--save-exact',spec]);
  assert.equal(install.status,0,'Dependency resolution failed: '+spec+' status='+install.status);
  const lock=JSON.parse(readFileSync(join(folder,'package-lock.json'),'utf8'));
  const graph=Object.entries(lock.packages).filter(([path])=>path).map(([path,p])=>({path,version:p.version,optional:!!p.optional}));
  assert.ok(graph.length>0&&graph.some(x=>x.path==='node_modules/playwright'));
  const report=npm(folder,['audit','--json','--audit-level=high']);
  let audit;try{audit=JSON.parse(report.stdout);}catch{throw Error('Audit report is not valid JSON: '+spec);}
  assert.ok(!audit.error&&audit.metadata?.vulnerabilities,'Audit service unavailable or returned invalid result: '+spec);
  const v=audit.metadata.vulnerabilities;
  for(const key of ['info','low','moderate','high','critical','total'])assert.ok(Number.isInteger(v[key])&&v[key]>=0,'Invalid severity count: '+key);
  assert.equal(v.total,v.info+v.low+v.moderate+v.high+v.critical);
  if(v.high+v.critical>0){assert.equal(report.status,1,'Expected audit severity failure');bad++;}
  else assert.equal(report.status,0,'Audit failed unexpectedly: '+spec);
  console.log('NPM_AUDIT_RESULT='+JSON.stringify({spec,graph,vulnerabilities:v,advisories:Object.entries(audit.vulnerabilities??{}).map(([name,entry])=>({name,severity:entry.severity,via:entry.via.map(v=>typeof v==='string'?v:{source:v.source,severity:v.severity,url:v.url,range:v.range})}))}));
 }
}finally{rmSync(temp,{recursive:true,force:true});}
assert.equal(bad,0,'High or critical npm advisories require a release decision');
console.log('R2_NPM_DEPENDENCY_AUDIT=PASS');
