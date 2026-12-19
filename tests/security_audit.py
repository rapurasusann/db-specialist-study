"""Bounded, non-disclosing static audit of reachable git blobs and TOEIC entry points.
Not a replacement for provider secret scanning or independent penetration testing."""
import collections
import json
import pathlib
import re
import subprocess
import sys
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parents[1]
MAX_BLOB = 8 * 1024 * 1024
RULES = {
    "github-token": rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b",
    "private-key": rb"-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----\s+[A-Za-z0-9+/=]{16,}",
    "aws-access-key": rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "stripe-secret": rb"\b(?:sk_live_|rk_live_)[A-Za-z0-9]{20,}\b",
    "supabase-secret": rb"\bsb_secret_[A-Za-z0-9_-]{20,}\b",
    "google-oauth": rb"\bGOCSPX-[A-Za-z0-9_-]{20,}\b",
    "slack-token": rb"\bxox[baprs]-[0-9A-Za-z-]{20,}\b",
    "openai-key": rb"\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}\b",
    "credential-url": rb"\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis(?:s)?)://[^/\s:@]{1,100}:[^/\s@]{6,256}@[^/\s]+",
}
ASSIGN = re.compile(rb"""(?i)\b(?:REPORT_ID_SECRET|TURNSTILE_SECRET|CLOUDFLARE_API_TOKEN|SUPABASE_SERVICE_ROLE_KEY|GITHUB_TOKEN|OPENAI_API_KEY)\b["']?\s*[:=]\s*["']?([A-Za-z0-9_-]{32,})""")
JWT = re.compile(rb"\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}\b")
FIXTURE = {b"test-secret-not-production-32-characters", b"fixture-secret-not-production-32-characters"}
# Reviewed exact historical blobs only. A matching blob in the current index is still rejected.
HISTORICAL_FIXTURES = {
    b"27d7a4b81e3b919e7094b5c3b4a04627c856173e": {"private-key"},
    b"73ecf350b97e1957b4264c2eb00cf56cc51efc8c": {"private-key"},
    b"41773c5ab5d9bde99c595dfef96eae28aec4ccf1": {"credential-url"},
}
def findings(data):
    hits = set(k for k,p in RULES.items() if re.search(p,data))
    for m in ASSIGN.finditer(data):
        if m.group(1) not in FIXTURE:
            hits.add("secret-assignment")
    for m in JWT.finditer(data):
        try:
            import base64
            raw=m.group().split(b".")[1]
            payload=json.loads(base64.urlsafe_b64decode(raw+b"="*((-len(raw))%4)))
            # Public Supabase anon tokens are not privileged credentials.
            if payload.get("role") == "anon":
                continue
            if isinstance(payload,dict):
                hits.add("non-anon-jwt")
        except (ValueError,TypeError,AttributeError):
            hits.add("jwt-unclassified")
    return hits

def git(*args):
    return subprocess.check_output(["git",*args],cwd=ROOT)

def self_test():
    assert "github-token" in findings(b"gh"+b"p_"+b"a"*36)
    assert "private-key" in findings(b"-----BEGIN "+b"PRIVATE KEY-----\n"+b"a"*40)
    assert "aws-access-key" in findings(b"AK"+b"IA"+b"A"*16)
    assert "secret-assignment" in findings(b"TURNSTILE_SECRET='"+b"z"*40+b"'")
    assert not findings(b"REPORT_ID_SECRET:'fixture-secret-not-production-32-characters'")
    assert not findings(b"sitekey=0x4AAAAAAGu4pCX2HbWaacE5")
    assert not findings(b"TURNSTILE_SECRET: env.TURNSTILE_SECRET")

def history_audit():
    # Every reachable history object from fetched local refs; scan each blob once.
    objs={}
    for line in git("rev-list","--objects","--all").splitlines():
        oid,_,name=line.partition(b" ")
        if re.fullmatch(rb"[0-9a-f]{40,64}",oid):
            objs[oid]=name
    raw=subprocess.check_output(["git","cat-file","--batch-check"],cwd=ROOT,input=b"\n".join(objs)+b"\n")
    blobs=[]
    for line in raw.splitlines():
        oid,kind,size=line.split()
        if kind==b"blob":
            blobs.append((oid,int(size)))
    counts=collections.Counter()
    flagged=[]
    current=set(git("ls-files","-z").split(b"\0"))
    current_oids={row.split(b" ",2)[1] for row in git("ls-files","-s","-z").split(b"\0") if row}
    proc=subprocess.Popen(["git","cat-file","--batch"],cwd=ROOT,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
    try:
        for oid,size in blobs:
            if size>MAX_BLOB:
                counts["oversize"]+=1
                continue
            proc.stdin.write(oid+b"\n");proc.stdin.flush()
            header=proc.stdout.readline().split()
            if len(header)!=3 or header[1]!=b"blob" or int(header[2])!=size:
                raise RuntimeError("unexpected git object header")
            data=proc.stdout.read(size)
            if len(data)!=size or proc.stdout.read(1)!=b"\n":
                raise RuntimeError("incomplete object")
            if b"\0" in data:
                counts["binary"]+=1
                continue
            counts["text"]+=1
            hits=findings(data)
            if hits and oid not in current_oids and hits==HISTORICAL_FIXTURES.get(oid):
                counts["reviewed_historical_fixture"]+=1
                continue
            if hits:
                # Never emit a matched value, line, or potentially sensitive filename.
                flagged.append((oid.decode(),sorted(hits)))
        proc.stdin.close()
        if proc.wait()!=0:
            raise RuntimeError("git object read failed")
    finally:
        if proc.poll() is None:
            proc.kill()
            proc.wait()
    local_names=re.compile(rb"(^|/)(?:\.env(?:\..+)?|\.dev\.vars(?:\..+)?|report-admin-export\.json|qualification-study-(?:recovery|all|qualification)\.json)$|(?:\.pem|\.key|\.p12|\.pfx|\.sqlite[3]?|\.db)$",re.I)
    tracked_local=sum(1 for p in current if local_names.search(p))
    print("HISTORY_SCAN",json.dumps({"reachable_blobs":len(blobs),"text":counts["text"],"binary_skipped":counts["binary"],"oversize_skipped":counts["oversize"],"flagged":len(flagged),"reviewed_historical_fixtures":counts["reviewed_historical_fixture"],"tracked_sensitive_names":tracked_local},sort_keys=True))
    for oid,hits in flagged:
        name=objs[oid.encode()]
        # Only standard source paths; never print arbitrary names or matched text.
        safe_name=name.decode("ascii") if re.fullmatch(rb"[A-Za-z0-9_./-]{1,180}",name) and not findings(name) else "(withheld)"
        introductions=git("log","--all","--find-object="+oid,"--format=%H","--no-patch").splitlines()
        print("REVIEW_OBJECT",oid,",".join(hits),"path",safe_name,"commits",",".join(x.decode() for x in introductions[:5]))
    if tracked_local:
        print("REVIEW_TRACKED_LOCAL_FILE_NAMES",tracked_local)
    if flagged or tracked_local:
        raise SystemExit("REVIEW_REQUIRED (no matching values displayed)")

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.csp=[]
        self.unsafe=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="meta" and a.get("http-equiv","").lower()=="content-security-policy":
            self.csp.append(a.get("content",""))
        if tag=="script" and (not a.get("src") or not a["src"].startswith(("../","./"))):
            self.unsafe+=1
        if any(k.lower().startswith("on") for k,v in attrs):
            self.unsafe+=1
        if any((v or "").strip().lower().startswith("javascript:") for k,v in attrs if k in ("href","src","action")):
            self.unsafe+=1

def static_audit():
    base={"default-src":["'none'"],"base-uri":["'none'"],"object-src":["'none'"],"form-action":["'none'"],"style-src":["'self'"]}
    entries=[*(ROOT/"qualifications/toeic").glob("*.html"), ROOT/"portal/toeic.html"]
    assert len(entries)==5, 'unexpected number of TOEIC entry pages'
    for path in entries:
        parser=PageParser();parser.feed(path.read_text())
        assert len(parser.csp)==1 and not parser.unsafe, "entry HTML boundary: "+path.name
        csp={}
        for directive in parser.csp[0].split(";"):
            words=directive.split()
            if words:
                assert words[0] not in csp
                csp[words[0]]=words[1:]
        expected={**base,"script-src":["'self'"],"connect-src":["'self'"]}
        if path.parent.name=="toeic":
            expected["script-src"].append("https://challenges.cloudflare.com")
            expected["connect-src"].append("https://certification-study-report.certification-study.workers.dev")
            expected["frame-src"]=["https://challenges.cloudflare.com"]
        assert csp==expected,"CSP changed: "+path.name
    modules=[*(ROOT/"src/qualifications/toeic").glob("*.mjs"),ROOT/"src/core/report-dialog.mjs",ROOT/"src/core/revision-history-ui.mjs",ROOT/"src/portal/portal.mjs"]
    for module in modules:
        assert not re.search(r"\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\s*\(|new\s+Function\s*\()",module.read_text()),"unsafe DOM/eval sink: "+module.name
    for module in modules:
        assert not re.search(r"\b(?:from|import)\s*['\"](?:https?:|[A-Za-z@][^./])",module.read_text()), "unexpected runtime module dependency: "+module.name
    package_files=[p for p in git("ls-files","-z").split(b"\0") if p.rsplit(b"/",1)[-1] in (b"package.json",b"package-lock.json",b"pnpm-lock.yaml",b"yarn.lock")]
    print("STATIC_BOUNDARY_PASS",len(entries),"pages",len(modules),"modules","tracked_node_manifests_or_locks",len(package_files))
if __name__=="__main__":
    self_test()
    static_audit()
    history_audit()
