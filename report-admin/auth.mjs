const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const json=s=>JSON.parse(new TextDecoder().decode(decode(s)));
export async function authenticate(request,env,fetcher=fetch){
 try{
  const issuer=env.ACCESS_ISSUER,aud=env.ACCESS_AUD,allowed=JSON.parse(env.ADMIN_SUBJECTS||'[]');
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer||'')||!aud||!Array.isArray(allowed)||!allowed.length)return null;
  const token=request.headers.get('Cf-Access-Jwt-Assertion')||'';
  if(token.length>16384)return null;
  const parts=token.split('.');if(parts.length!==3)return null;
  const h=json(parts[0]),p=json(parts[1]),now=Math.floor(Date.now()/1000);
  if(h.alg!=='RS256'||typeof h.kid!=='string'||p.iss!==issuer||!Array.isArray(p.aud)||!p.aud.includes(aud)||!Number.isFinite(p.exp)||p.exp<=now||!Number.isFinite(p.iat)||p.iat>now+60||(p.nbf!==undefined&&(!Number.isFinite(p.nbf)||p.nbf>now))||typeof p.sub!=='string'||!allowed.includes(p.sub))return null;
  const response=await fetcher(issuer+'/cdn-cgi/access/certs',{signal:AbortSignal.timeout(5000)});
  if(!response.ok)return null;
  const key=(await response.json()).keys?.find(k=>k.kid===h.kid&&k.kty==='RSA');
  if(!key)return null;
  const publicKey=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',publicKey,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]))?p.sub:null;
 }catch{return null;}
}
