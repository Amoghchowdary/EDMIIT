/* V21 transport: no credentials or personal records in persistent browser storage. */
const workspaceCache=new Map(),workspaceInflight=new Map();let workspaceEpoch=0,workspacePending=0;
function clearWorkspaceCache(){workspaceCache.clear();workspaceInflight.clear();workspaceEpoch++;}
function workspaceHas(path){const c=workspaceCache.get(path);return !!(c&&c.token===portalToken&&c.until>Date.now());}
function workspaceRemember(path,data){workspaceCache.set(path,{token:portalToken,data,until:Date.now()+(path.startsWith('/api/admin')?15000:120000)});}
function workspaceBusy(delta){workspacePending=Math.max(0,workspacePending+delta);let el=document.querySelector('#edmiit-network-status');if(!el){el=document.createElement('div');el.id='edmiit-network-status';el.className='edmiit-network-status';el.setAttribute('role','status');el.setAttribute('aria-live','polite');el.innerHTML='<span class="edmiit-spinner" aria-hidden="true"></span><span>Connecting securely…</span>';document.body.append(el);}el.hidden=!workspacePending;}
function workspaceLoading(label='Loading your workspace…'){return `<section class="edmiit-loading" role="status" aria-live="polite" aria-busy="true"><span class="edmiit-spinner" aria-hidden="true"></span><h3>${esc(label)}</h3><p>Retrieving your latest information from EDMIIT.</p><div class="edmiit-skeleton"></div><div class="edmiit-skeleton short"></div></section>`;}
function workspaceError(c,err,retry){c.innerHTML=`<section class="panel edmiit-error" role="alert"><h3>We couldn't load this section.</h3><p>${esc(err.message||err)}</p><button class="btn navy" type="button" data-workspace-retry>${/session expired|sign in required|access denied/i.test(err.message||'')?'Sign in again':'Try again'}</button><p class="otp-info">Need help? <a href="mailto:edmiit.ind@gmail.com">Contact EDMIIT support</a>.</p></section>`;c.querySelector('[data-workspace-retry]').onclick=/session expired|sign in required|access denied/i.test(err.message||'')?()=>auth(portalView==='operations'):retry;}
async function api(path,method='GET',data={},token=portalToken){
 const read=method==='GET'&&token&&(/^(?:\/api\/(?:student|intake|admin|me))$/.test(path)||path.startsWith('/api/admin?scope='));
 if(read){const c=workspaceCache.get(path);if(c&&c.token===token&&c.until>Date.now())return c.data;const existing=workspaceInflight.get(path);if(existing&&existing.token===token)return existing.promise;}
 if(method!=='GET'&&!['/api/student/messages/read','/api/student/activity'].includes(path))clearWorkspaceCache();const epoch=workspaceEpoch;
 const quiet=read||path==='/api/student/activity'||path==='/api/student/notifications'||path==='/api/student/messages/read'||path==='/api/intake/ocr';const work=(async()=>{if(!quiet)workspaceBusy(1);const deadline=authDeadline(path.includes('/ocr')?120000:path.includes('/file')||path.includes('/upload')||path.includes('/attachment')||path.includes('/photo')||path==='/api/intake/message'?120000:15000);try{let response;try{response=await fetch(portalEndpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path,method,data:data||{},token:token||''}),signal:deadline.signal});}catch(_){throw Error(method==='GET'?'Connection is taking longer than expected. Please retry.':'Unable to confirm the result. Your request may have been saved; check the workspace or contact EDMIIT before repeating it.');}if(!response.ok)throw Error('EDMIIT service unavailable (HTTP '+response.status+').');let r;try{r=await response.json()}catch(_){throw Error('EDMIIT API returned an invalid response. Contact support.');}if(!r||r.ok!==true){const error=Error(r?.error||'Request failed');error.code=r?.code||'REQUEST_FAILED';throw error;}if(read&&epoch===workspaceEpoch&&token===portalToken)workspaceRemember(path,r.data);return r.data;}finally{deadline.cancel();if(!quiet)workspaceBusy(-1);}})();
 if(read)workspaceInflight.set(path,{token,promise:work});try{return await work;}finally{if(read&&workspaceInflight.get(path)?.promise===work)workspaceInflight.delete(path);if(method!=='GET'&&!['/api/student/messages/read','/api/student/activity'].includes(path))clearWorkspaceCache();}
}
/* V24 authentication: one direct request, explicit stages, request-scoped retry identities. */
// Safari/older mobile browsers may lack randomUUID or AbortSignal.timeout.
function authUuid(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
function authDeadline(ms){
 if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')return {signal:AbortSignal.timeout(ms),cancel:()=>{}};
 if(typeof AbortController==='undefined')return {signal:undefined,cancel:()=>{}};
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);return {signal:controller.signal,cancel:()=>clearTimeout(timer)};
}
async function authRequest(path,data){
 const deadline=authDeadline(path.endsWith('/start')?25000:20000);
 try{
  const response=await fetch(portalEndpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path,method:'POST',data,token:''}),signal:deadline.signal});
  if(!response.ok)throw Error('Network');const result=await response.json();
  if(result?.ok!==true){const error=Error('Authentication request failed');error.code=result?.code||'REQUEST_FAILED';throw error;}
  return result.data;
 }catch(error){if(error.code)throw error;const err=Error('Connection not confirmed');err.code='CONNECTION';throw err;}finally{deadline.cancel();}
}
function otpForm(host,purpose,done){
 const admin=purpose==='admin',register=purpose==='student-register';
 host.innerHTML=`<form class="auth22-form" novalidate>
 <div class="auth22-progress" aria-label="Verification progress"><span data-step="email" aria-current="step"><b>1</b> Email address</span><i></i><span data-step="code"><b>2</b> Verification</span></div>
 <div data-email-view><label class="auth22-label" for="auth-email">Email address</label><input id="auth-email" type="email" name="email" autocomplete="email" placeholder="you@example.com" required maxlength="150" ${admin?'value="edmiit.ind@gmail.com" readonly':''}></div>
 <div data-code-view hidden><h2>Check your inbox</h2><div class="auth22-recipient"><span data-recipient></span>${admin?'':'<button type="button" data-change>Change email</button>'}</div>
 <label class="auth22-label" for="auth-code">Verification code</label><input id="auth-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-describedby="auth-code-help" disabled>
 <p class="auth22-help" id="auth-code-help">Enter or paste the six-digit code. Check Spam or Promotions if needed.</p></div>
 <div class="auth22-message" data-auth-message role="status" aria-live="polite" aria-atomic="true" hidden><span class="auth22-message-icon" aria-hidden="true"></span><div><strong data-message-title></strong><p data-message-body></p><a data-alternate hidden></a></div></div>
 <button class="auth22-primary" type="submit"><span data-button-label>Send verification code</span><span class="auth22-arrow" aria-hidden="true">→</span></button>
 <button class="auth24-existing" type="button" data-existing-code>I already have a code</button>
 <div class="auth22-resend" data-code-actions hidden><span data-resend-clock></span><button type="button" data-resend disabled>Resend code</button><button type="button" data-retry hidden>Retry request</button></div>
 <p class="auth22-security"><span aria-hidden="true">◈</span> Your code is valid for 5 minutes. Never share it.</p>
 </form>`;
 const q=s=>host.querySelector(s),f=q('form'),emailInput=f.elements.email,codeInput=f.elements.code,btn=q('button[type=submit]'),btnLabel=q('[data-button-label]'),notice=q('[data-auth-message]'),alternate=q('[data-alternate]'),resend=q('[data-resend]'),retry=q('[data-retry]'),clock=q('[data-resend-clock]'),existing=q('[data-existing-code]');
 let phase='email',email='',challenge=null,requestId=null,verifyId=null,verifyCode='',sending=false,verifying=false,closed=false,version=0,resendAt=0,expiresAt=0,canRetry=false,interval=null,verificationStarted=false,wasResend=false;
 const alive=v=>!closed&&host.contains(f)&&(v===undefined||v===version);
 const clear=()=>{notice.hidden=true;alternate.hidden=true;notice.removeAttribute('data-tone');};
 const tell=(tone,title,body,link)=>{notice.hidden=false;notice.dataset.tone=tone;notice.setAttribute('role',tone==='error'?'alert':'status');q('[data-message-title]').textContent=title;q('[data-message-body]').textContent=body;alternate.hidden=!link;if(link){alternate.textContent=link.label;alternate.href=link.href;}};
 const alt=(isRegister)=>{const id=new URLSearchParams(location.search).get('university'),suffix=id&&/^\d+$/.test(id)?'?university='+encodeURIComponent(id):'';return {label:isRegister?'Create account →':'Sign in →',href:new URL(isRegister?'student/register/':'student/sign-in/',portalSite).pathname+suffix};};
 function update(){
  if(!alive()){clearInterval(interval);return;}
  const onCode=phase==='code';q('[data-email-view]').hidden=onCode;q('[data-code-view]').hidden=!onCode;q('[data-code-actions]').hidden=!onCode;
  q('[data-step=email]').removeAttribute('aria-current');q('[data-step=code]').removeAttribute('aria-current');q('[data-step='+phase+']').setAttribute('aria-current','step');
  emailInput.disabled=onCode;codeInput.disabled=!onCode||verifying;q('[data-recipient]').textContent=email;
  const remaining=Math.max(0,Math.ceil((resendAt-Date.now())/1000));
  existing.hidden=onCode;existing.disabled=sending;
  btn.disabled=onCode?(verifying||codeInput.value.length!==6):sending;
  btnLabel.textContent=onCode?(verifying?'Verifying…':'Verify and continue'):(sending?'Sending…':'Send verification code');btn.setAttribute('aria-busy',String(verifying||(!onCode&&sending)));
  clock.textContent=remaining?'Resend in '+remaining+'s':(expiresAt&&Date.now()>expiresAt?'Code validity ended':'Didn’t receive a code?');
  resend.disabled=sending||verifying||remaining>0;retry.hidden=!canRetry||sending||verifying;const change=q('[data-change]');if(change)change.disabled=verifying;
 }
 function resetEmail(){version++;phase='email';challenge=null;requestId=null;verifyId=null;verifyCode='';sending=false;verifying=false;canRetry=false;verificationStarted=false;codeInput.value='';emailInput.value=email;clear();update();emailInput.focus();}
 q('[data-change]')?.addEventListener('click',resetEmail);
 function startError(error){
  switch(error.code){
   case 'NO_ACCOUNT':resetEmail();tell('error','No account found','Create a student account using this email.',alt(true));return;
   case 'ACCOUNT_EXISTS':resetEmail();tell('error','Account already exists','Sign in using your registered email.',alt(false));return;
   case 'ACCOUNT_MODE':resetEmail();tell('error','Use the correct sign-in','This email cannot be used for this account type.');return;
   case 'RATE_LIMIT':case 'QUOTA':case 'COOLDOWN':resendAt=Math.max(resendAt,Date.now()+60000);tell('error','Please wait before requesting another code','If you received a code, enter it here. Otherwise wait to resend, or contact EDMIIT support.');return;
   case 'BUSY':case 'CONNECTION':case 'REQUEST_FAILED':canRetry=true;tell('error','Oops, something went wrong.','We couldn’t confirm sending. If your code arrives, enter it here. Retry the request if needed.');return;
   default:canRetry=true;tell('error','Oops, something went wrong.','If your code arrives, enter it here; otherwise retry the request or resend.');
  }
 }
 function readEmail(){email=emailInput.value.trim().toLowerCase();emailInput.value=email;if(!email||!emailInput.validity.valid){tell('error','Enter a valid email address','Check your email and try again.');emailInput.focus();return false;}return true;}
 function openExisting(){
  if(!alive()||sending||verifying||!readEmail())return;
  try{challenge=authUuid();}catch(_){tell('error','Use a secure browser','Open the EDMIIT website over HTTPS and try again.');return;}
  phase='code';requestId=null;verifyId=null;verifyCode='';resendAt=0;expiresAt=0;canRetry=false;codeInput.value='';
  tell('info','Enter your verification code','Use the latest six-digit code sent to this email.');update();codeInput.focus();
 }
 existing.onclick=openExisting;
 async function send(reuse=false,resendIntent=false){
  if(sending||verifying||!alive())return;
  if(!reuse){
   try{requestId=authUuid();}catch(_){tell('error','Use a secure browser','Open the EDMIIT website over HTTPS and try again.');return;}
   // Do not discard a code already typed; response loss must never close the verification step.
   challenge=requestId;verifyId=null;verifyCode='';if(resendIntent)codeInput.value='';wasResend=resendIntent;resendAt=Date.now()+60000;expiresAt=Date.now()+300000;
  }
  const current=++version;phase='code';sending=true;canRetry=false;verificationStarted=false;tell('pending','Sending your code…','You can enter the code as soon as it arrives.');update();codeInput.focus();
  try{
   const result=await authRequest('/api/otp/start',{email,purpose,request_id:requestId,resend:wasResend});if(!alive(current))return;
   if(!result||result.challenge===undefined)throw Error('Missing challenge');
   challenge=result.challenge;if(Number.isFinite(result.resendAt))resendAt=result.resendAt;if(Number.isFinite(result.expiresAt))expiresAt=result.expiresAt;
   if(verificationStarted)return;
   if(result.sendLimit){resendAt=Math.max(resendAt,Date.now()+60000);tell('info','Use your existing code','A new email cannot be sent yet. Enter your latest code, or wait before resending.');}
   else if(result.delivery==='sent')tell('success','Verification code sent','Enter the six-digit code shown in your email.');
   else if(result.delivery==='existing'&&result.previousDelivery==='unavailable')tell('error','Email service is temporarily unavailable','If a code arrived, enter it here. Otherwise resend when available or contact EDMIIT support.');
   else if(result.delivery==='existing')tell('info','Use your existing code','If a code has arrived, enter it here. If not, resend when available.');
   else if(result.delivery==='unavailable')tell('error','Email service is temporarily unavailable','If you received a code, enter it here. Otherwise resend when available or contact EDMIIT support.');
   else tell('info','Check your inbox','Delivery could not be confirmed. If your code arrives, enter it here. Otherwise resend when available.');
  }catch(error){if(alive(current)&&!verificationStarted)startError(error);}finally{if(alive(current)){sending=false;update();}}
 }
 resend.onclick=()=>{if(!resend.disabled)send(false,true)};retry.onclick=()=>send(true);
 // Auto-start only for returning students with a stable, syntactically complete email. Registration and admin retain explicit confirmation.
 let autoTimer,lastAutoEmail='';
 emailInput.addEventListener('input',()=>{update();clearTimeout(autoTimer);if(purpose!=='student-login'||phase!=='email'||sending)return;const candidate=emailInput.value.trim().toLowerCase();if(!emailInput.validity.valid||!/^\S+@[^\s@]+\.[a-z]{2,}$/i.test(candidate)||candidate===lastAutoEmail)return;autoTimer=setTimeout(()=>{if(alive()&&phase==='email'&&!sending&&emailInput.value.trim().toLowerCase()===candidate&&readEmail()){lastAutoEmail=candidate;send();}},1800);});
 codeInput.addEventListener('input',()=>{codeInput.value=codeInput.value.replace(/\D/g,'').slice(0,6);if(codeInput.value!==verifyCode)verifyId=null;update()});
 codeInput.addEventListener('paste',event=>{const text=event.clipboardData?.getData('text')||'';const digits=text.replace(/\D/g,'');if(digits.length===6){event.preventDefault();codeInput.value=digits;codeInput.dispatchEvent(new Event('input',{bubbles:true}));}});
 f.onsubmit=async event=>{
  event.preventDefault();clearTimeout(autoTimer);if(!alive()||verifying)return;
  if(phase==='email'){if(sending||!readEmail())return;await send();return;}
  if(!/^\d{6}$/.test(codeInput.value))return;
  const current=version;verifying=true;verificationStarted=true;verifyCode=codeInput.value;try{verifyId=verifyId||authUuid();}catch(_){verifying=false;tell('error','Oops, something went wrong.','Please use a secure browser and try again.');update();return;}
  tell('pending','Verifying your code…','We’re securely signing you in.');update();
  try{const result=await authRequest('/api/otp/verify',{email,purpose,challenge,code:verifyCode,verify_request_id:verifyId,recover_from_inbox:true});if(!alive(current))return;if(!result||typeof result.token!=='string'||result.token.length<40)throw Error('Missing session');
   closed=true;clearInterval(interval);clearWorkspaceCache();portalToken=result.token;codeInput.value='';await done(email);
  }catch(error){if(!alive(current))return;
   if(error.code==='INCORRECT_CODE'){verifyId=null;codeInput.value='';tell('error','Incorrect verification code','Check the latest email and enter its six-digit code.');}
   else if(error.code==='EXPIRED'){verifyId=null;codeInput.value='';tell('error','This code is no longer valid','Request a new code when the resend button becomes available.');}
   else if(error.code==='NO_ACCOUNT'||error.code==='ACCOUNT_EXISTS'||error.code==='ACCOUNT_MODE'){startError(error);}
   else {tell('error','Oops, something went wrong.','Your verification could not be confirmed. Please try Verify and continue again.');}
  }finally{if(alive(current)){verifying=false;update();codeInput.focus();}}
 };
 interval=setInterval(update,1000);update();
}
function auth(admin=false,register=portalView==='register'){
 portalToken='';clearWorkspaceCache();const id=new URLSearchParams(location.search).get('university'),suffix=id&&/^\d+$/.test(id)?'?university='+encodeURIComponent(id):'';
 const studentUrl=new URL('student/',portalSite).pathname,registerUrl=new URL('student/register/',portalSite).pathname,signInUrl=new URL('student/sign-in/',portalSite).pathname,chooser=!admin&&portalView==='student';
 const heading=admin?'Administrator sign in':chooser?'Your next chapter starts here.':register?'Create your account':'Welcome back.';
 app.innerHTML=`<main class="auth22"><aside class="auth22-brand"><a href="${new URL(portalSite).pathname}" class="auth22-logo">${logo}</a><div class="auth22-brand-copy"><span>Make your global dreams happen.</span><h2>Beyond borders.<br>Closer to your<br>future.</h2><p>${admin?'EDMIIT private operations. Authorized access only.':'Your applications, documents and expert guidance — all in one place.'}</p></div><div class="auth25-motion">${admin?loginMotion():academicMarkup()}</div><div class="auth22-brand-foot">EDMIIT · International education</div></aside>
 <section class="auth22-main"><div class="auth22-top"><a href="${new URL(portalSite).pathname}">← Back to website</a><a href="mailto:edmiit.ind@gmail.com">Need help?</a></div><div class="auth22-panel"><a class="auth22-mobile-logo" href="${new URL(portalSite).pathname}">${logo}</a><h1>${heading}</h1><p class="auth22-intro">${admin?'Verify your authorized EDMIIT email.':chooser?'Sign in to your student portal, or create an account to get started.':register?'Get started with your email address.':'Sign in to your student portal with your registered email.'}</p>
 ${chooser?`<div class="auth22-choice"><a class="auth22-primary" href="${signInUrl+suffix}">Sign in <span>→</span></a><a class="auth22-secondary" href="${registerUrl+suffix}">Create account <span>→</span></a></div>`:`${admin?'':`<nav class="auth22-tabs" aria-label="Account options"><a href="${signInUrl+suffix}" ${register?'':'aria-current="page"'}>Sign in</a><a href="${registerUrl+suffix}" ${register?'aria-current="page"':''}>Create account</a></nav>`}<div id="otp-root"></div>`}
 <div class="auth22-footer"><a href="${new URL('privacy/',portalSite).pathname}">Privacy information</a><span>Secure email verification</span></div></div></section></main>`;
 bindAcademic();if(!chooser)otpForm($('#otp-root'),admin?'admin':register?'student-register':'student-login',()=>portal(admin));
}
// Direct public enquiry with idempotency. Student/admin OTP unchanged.
function bindPublicEnquiries(){for(const [selector,endpoint] of [['#lead','/api/leads'],['[data-loan-form=public]','/api/loans']]){const f=document.querySelector(selector);if(!f)throw Error('Missing public form '+selector);const btn=f.querySelector('button.btn'),msg=f.querySelector('.msg');let pendingId='',pendingBody='',busy=false;const trap=document.createElement('div');trap.hidden=true;trap.innerHTML='<label>Leave empty<input name="website_trap" tabindex="-1" autocomplete="off"></label>';f.append(trap);btn.textContent='Submit enquiry';f.onsubmit=async e=>{e.preventDefault();if(busy)return;const d=Object.fromEntries(new FormData(f)),body=JSON.stringify(d);if(body!==pendingBody||!pendingId){pendingId=crypto.randomUUID();pendingBody=body;}d.request_id=pendingId;busy=true;btn.disabled=true;btn.textContent='Submitting…';msg.textContent='';try{await api(endpoint,'POST',d,'');f.reset();pendingId='';pendingBody='';msg.textContent='Thank you. Your enquiry has been received by EDMIIT.';}catch(err){msg.textContent=err.message;}finally{busy=false;btn.disabled=false;btn.textContent='Submit enquiry';}};}}
// Downloads use an authenticated RPC, not an exposed Drive URL or bearer token in a link.
document.addEventListener('click',async e=>{const a=e.target.closest('[data-private-file]');if(!a)return;e.preventDefault();if(a.getAttribute('aria-busy')==='true')return;a.setAttribute('aria-busy','true');const old=a.textContent;a.textContent='Downloading…';try{const r=await api(a.dataset.privateFile);const bytes=Uint8Array.from(atob(r.content),c=>c.charCodeAt(0));const u=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));const x=document.createElement('a');x.href=u;x.download=r.name;x.target='_self';x.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(err){alert(err.message)}finally{a.removeAttribute('aria-busy');a.textContent=old}});
