/* Deterministic frontend state test; dependency-free DOM adapter, not a browser/layout test. */
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
class Element {
 constructor(){this.hidden=false;this.disabled=false;this.value='';this.validity={valid:true};this.textContent='';this.dataset={};this.attrs={};this.handlers={};}
 setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}focus(){this.focused=true}
 addEventListener(k,fn){this.handlers[k]=fn}dispatchEvent(e){this.handlers[e.type]?.(e)}
}
const form=new Element(),nodes=new Map();form.elements={email:new Element(),code:new Element()};nodes.set('form',form);
const host={contains:el=>el===form,querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s)},innerHTML:''};
const queue=[],calls=[],state={done:0};
const ctx=vm.createContext({console,crypto:{randomUUID:crypto.randomUUID},AbortSignal,URL,URLSearchParams,location:{search:'',pathname:'/student/register/'},portalSite:'https://www.edmiit.in/',portalEndpoint:'https://example.test/rpc',portalToken:'',document:{addEventListener(){}},setInterval:()=>1,clearInterval(){},setTimeout,clearTimeout,Event:class{constructor(type){this.type=type}},fetch:(_url,opts)=>new Promise((resolve,reject)=>{calls.push(JSON.parse(opts.body));queue.push({resolve,reject})}),host,state});
vm.runInContext(fs.readFileSync('portal-transport.js','utf8')+"\notpForm(host,'student-register',async()=>{state.done++});",ctx);
const submit=()=>form.onsubmit({preventDefault(){}}),q=x=>host.querySelector(x),reply=x=>queue.shift().resolve({ok:true,json:async()=>x}),reject=()=>queue.shift().reject(Error('network')),tick=()=>new Promise(resolve=>setImmediate(resolve));
assert(host.innerHTML.includes('autocomplete="one-time-code"'));assert(q('[data-code-view]').hidden);
form.elements.email.value='user@example.test';
const first=submit();assert(!q('[data-code-view]').hidden);assert(q('[data-email-view]').hidden);assert.equal(calls.length,1);assert.equal(calls[0].path,'/api/otp/start');await submit();assert.equal(calls.length,1);
reject();await first;assert(!q('[data-code-view]').hidden);assert(!q('[data-retry]').hidden);assert(q('[data-message-title]').textContent.includes('Oops'));
const retry=q('[data-retry]').onclick();assert.equal(calls.at(-1).data.request_id,calls[0].data.request_id);reply({ok:true,data:{challenge:calls[0].data.request_id,delivery:'unconfirmed'}});await retry;assert(q('[data-resend]').disabled);
form.elements.code.value='123456';form.elements.code.dispatchEvent({type:'input'});const wrong=submit();reply({ok:false,code:'INCORRECT_CODE'});await wrong;assert.equal(form.elements.code.value,'');assert.equal(q('[data-message-title]').textContent,'Incorrect verification code');
let prevented=false;form.elements.code.dispatchEvent({type:'paste',clipboardData:{getData:()=> '456 789'},preventDefault(){prevented=true}});assert(prevented);assert.equal(form.elements.code.value,'456789');
const verify=submit();assert.equal(calls.at(-1).path,'/api/otp/verify');const verifyId=calls.at(-1).data.verify_request_id;reject();await verify;assert(q('[data-message-title]').textContent.includes('Oops'));assert.equal(form.elements.code.value,'456789');
const recover=submit();assert.equal(calls.at(-1).data.verify_request_id,verifyId);reply({ok:true,data:{token:'t'.repeat(80)}});await recover;assert.equal(state.done,1);assert.equal(ctx.portalToken,'t'.repeat(80));assert.equal(form.elements.code.value,'');
console.log('PASS: V25 frontend state adapter — immediate code entry, no duplicate click, ambiguous send and verify recovery, cooldown, incorrect code, paste and authenticated transition.');

// Recreate the login state after navigation; older browser APIs deliberately unavailable.
function reopen(){nodes.clear();nodes.set('form',form);form.elements={email:new Element(),code:new Element()};vm.runInContext("otpForm(host,'student-register',async()=>{state.done++})",ctx);form.elements.email.value='user@example.test';}
ctx.crypto={getRandomValues:array=>crypto.webcrypto.getRandomValues(array)};ctx.AbortSignal={};ctx.AbortController=AbortController;ctx.setTimeout=setTimeout;ctx.clearTimeout=clearTimeout;
reopen();const before=calls.length;q('[data-existing-code]').onclick();assert(!q('[data-code-view]').hidden);assert.equal(calls.length,before);form.elements.code.value='987654';form.elements.code.dispatchEvent({type:'input'});
const afterReload=submit();assert.equal(calls.at(-1).data.recover_from_inbox,true);assert.match(calls.at(-1).data.challenge,/^[0-9a-f-]{36}$/);reply({ok:true,data:{token:'r'.repeat(80)}});await afterReload;assert.equal(state.done,2);
for(const errorCode of ['COOLDOWN','RATE_LIMIT','QUOTA','BUSY']){reopen();const request=submit();reply({ok:false,code:errorCode});await request;assert(!q('[data-code-view]').hidden,errorCode);assert(!form.elements.code.disabled);assert(q('[data-email-view]').hidden);}
reopen();const unavailableRequest=submit();reply({ok:true,data:{challenge:calls.at(-1).data.request_id,delivery:'unavailable',deliveryCode:'MAIL_QUOTA'}});await unavailableRequest;assert(!q('[data-code-view]').hidden);assert.equal(q('[data-message-title]').textContent,'Email service is temporarily unavailable');
console.log('PASS: V25 state recovery after reload, no new send, older browser UUID/timeout fallback, code entry remains open under cooldown, quota, rate-limit, busy and mail failures');

// Returning student auto-send after the stable email timer; registration remains explicit.
let autoJob;ctx.AbortSignal=AbortSignal;ctx.setTimeout=(fn,ms)=>{if(ms===1800)autoJob=fn;return 7};ctx.clearTimeout=()=>{autoJob=undefined};
nodes.clear();nodes.set('form',form);form.elements={email:new Element(),code:new Element()};vm.runInContext("otpForm(host,'student-login',async()=>{state.done++})",ctx);form.elements.email.value='valid@example.test';const beforeAuto=calls.length;form.elements.email.dispatchEvent({type:'input'});assert.equal(calls.length,beforeAuto);assert.equal(typeof autoJob,'function');autoJob();assert.equal(calls.length,beforeAuto+1);assert(!q('[data-code-view]').hidden);reply({ok:false,code:'NO_ACCOUNT'});await tick();assert(!q('[data-email-view]').hidden);assert.equal(q('[data-message-title]').textContent,'No account found');console.log('PASS: V25 debounced returning-student email submission, account gate recovery');
