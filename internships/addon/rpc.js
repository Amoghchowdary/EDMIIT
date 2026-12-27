/* V56: same Apps Script protocol and CORS-simple text/plain as student portal. */
window.edmiitI56Rpc=async function(path,method='GET',data={},token=''){
 const control=typeof AbortController==='function'?new AbortController():null,timer=setTimeout(()=>control?.abort(),35000);
 try{
  let response;try{response=await fetch(window.EDMIIT_I56.endpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path,method,data,token}),signal:control?.signal});}catch(_){const e=Error(method==='GET'?'Connection unavailable. Please retry.':'Unable to confirm this change. Reload the workspace before repeating it.');e.code='CONNECTION';throw e}
  if(!response.ok)throw Error('EDMIIT service unavailable (HTTP '+response.status+').');
  let result;try{result=await response.json()}catch(_){throw Error('EDMIIT returned an invalid response. Please contact support.')}
  if(result?.ok!==true){const e=Error(result?.error||'Request failed.');e.code=result?.code||'REQUEST_FAILED';e.status=/sign in required|session expired|access denied/i.test(e.message)?401:e.code==='CONFLICT'?409:400;throw e}
  return result.data;
 }finally{clearTimeout(timer)}
};
window.edmiitI56Uuid=function(){if(typeof crypto.randomUUID==='function')return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const s=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20)};
