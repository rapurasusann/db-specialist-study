// Load only when a report is submitted, never on ordinary study startup.
export function createTurnstileVerifier(sitekey,{doc=globalThis.document,win=globalThis,timeout=120000}={}){
 let loading;
 function load(){
  if(win.turnstile?.render)return Promise.resolve(win.turnstile);
  if(!loading)loading=new Promise((resolve,reject)=>{
   const script=doc.createElement('script');
   script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
   const timer=setTimeout(()=>fail(),15000);
   function fail(){clearTimeout(timer);script.remove();reject(Error('verification unavailable'));}
   script.onerror=fail;script.onload=()=>{clearTimeout(timer);if(win.turnstile?.render)resolve(win.turnstile);else fail();};
   doc.head.append(script);
  }).catch(e=>{loading=undefined;throw e;});
  return loading;
 }
 return async container=>{
  const api=await load();let widget;
  try{return await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>finish(false),timeout);let settled=false;
   function finish(ok,token){if(settled)return;settled=true;clearTimeout(timer);ok&&token?resolve(token):reject(Error('verification failed'));}
   try{widget=api.render(container,{sitekey,action:'report',size:'flexible',callback:t=>finish(true,t),'error-callback':()=>finish(false),'expired-callback':()=>finish(false),'timeout-callback':()=>finish(false),retry:'never'});}catch{finish(false);}
  });}finally{if(widget!==undefined)try{api.remove(widget);}catch{}container.replaceChildren();}
 };
}
