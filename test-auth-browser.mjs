/* Offline end-to-end browser test: actual compiled Pages application + Apps Script Sheets simulator. */
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
execFileSync(process.execPath,['build-live.mjs'],{stdio:'ignore'});
const fixture=spawn(process.execPath,['browser-gas-fixture.mjs'],{stdio:['pipe','pipe','inherit']});
const waiting=[];const lines=readline.createInterface({input:fixture.stdout});
lines.on('line',line=>{try{const parsed=JSON.parse(line);waiting.shift()?.resolve(parsed)}catch{}});
const rpc=x=>new Promise((resolve,reject)=>{waiting.push({resolve,reject});fixture.stdin.write(JSON.stringify(x)+'\n')});
const dist=path.resolve('dist'),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(dist,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));if(!f.startsWith(dist+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
let browser;try{browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});}catch(e){server.close();fixture.kill();throw e;}
const errors=[],calls=[];let loseStart=true,loseVerify=true;
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://script.google.com/**',async route=>{
  const x=route.request().postDataJSON();calls.push(x);const result=await rpc(x);
  if(x.path==='/api/otp/start'&&loseStart){loseStart=false;await new Promise(r=>setTimeout(r,350));return route.abort('failed');}
  if(x.path==='/api/otp/verify'&&result.ok&&loseVerify){loseVerify=false;return route.abort('failed');}
  return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(result)});
 });
 const open=async route=>{await page.goto(origin+route);await page.locator('.auth22-panel h1').waitFor();};
 const checkWidth=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Unexpected horizontal overflow');
 await open('/student/');assert(await page.getByRole('link',{name:'Sign in'}).isVisible());await checkWidth();
 await open('/student/register/');await checkWidth();await page.locator('#auth-email').fill('browser-v25@example.test');
 const button=page.getByRole('button',{name:'Send verification code'});
 await button.click();await page.locator('#auth-code').waitFor({state:'visible'});
 // Rapid repeat submits and right-click do not send multiple requests or disable ordinary context menus.
 await page.locator('form.auth22-form').evaluate(form=>{form.dispatchEvent(new SubmitEvent('submit',{cancelable:true,bubbles:true}));form.dispatchEvent(new SubmitEvent('submit',{cancelable:true,bubbles:true}));});
 assert(await page.locator('#auth-code').isVisible());await page.getByText('Oops, something went wrong.',{exact:true}).waitFor();
 assert.equal(calls.filter(c=>c.path==='/api/otp/start').length,1);
 assert.equal(calls.filter(c=>c.path==='/api/account/check').length,0);
 assert.equal(await page.locator('#auth-code').evaluate(el=>el.dispatchEvent(new MouseEvent('contextmenu',{cancelable:true,bubbles:true}))),true);
 const code=(await rpc({getCode:'browser-v25@example.test'})).code;assert(/^\d{6}$/.test(code));
 await page.getByRole('button',{name:'Retry request'}).click();await page.getByText('Use your existing code',{exact:false}).waitFor();
 const starts=calls.filter(c=>c.path==='/api/otp/start');assert.equal(starts.length,2);assert.equal(starts[0].data.request_id,starts[1].data.request_id);assert.equal((await rpc({getCode:'browser-v25@example.test'})).code,code);
 assert(await page.getByRole('button',{name:'Resend code'}).isDisabled());
 await page.locator('#auth-code').fill(code==='123456'?'654321':'123456');await page.getByRole('button',{name:'Verify and continue'}).click();await page.getByText('Incorrect verification code',{exact:true}).waitFor();
 // Paste OTP, deliberately lose the successful RPC response, then retry the exact verification identity.
 await page.locator('#auth-code').evaluate((el,c)=>{const dt=new DataTransfer();dt.setData('text/plain',c.slice(0,3)+' '+c.slice(3));el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));},code);
 assert.equal(await page.locator('#auth-code').inputValue(),code);
 await page.getByRole('button',{name:'Verify and continue'}).click();await page.getByText('Oops, something went wrong.',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Verify and continue'}).click();await page.waitForFunction(()=>!document.querySelector('.auth22')&&document.body.innerText.toLowerCase().includes('profile'),null,{timeout:15000});
 const verifies=calls.filter(c=>c.path==='/api/otp/verify');assert.equal(verifies.at(-1).data.verify_request_id,verifies.at(-2).data.verify_request_id);assert.notEqual(verifies[0].data.verify_request_id,verifies.at(-1).data.verify_request_id);
 assert(calls.some(c=>c.path==='/api/workspace/bootstrap'));
 // Complete the simulated student's onboarding using the same authenticated test token; verify the actual browser workspace.
 const token=await page.evaluate(()=>portalToken);const profile={first_name:'Browser',middle_name:'',last_name:'Fixture',passport_number:'',passport_status:'Not yet available',date_of_birth:'2000-01-01',email:'browser-v25@example.test',mobile_number:'1234567890',nationality:'Indian',destination:'United Kingdom',study_level:'Postgraduate',last_qualification:'Degree',last_qualification_stream:'Computing',specialization:'Computing',target_programme:'MSc Computing',target_intake:'September',university_id:'1',consent:'yes'};
 await rpc({enableUploads:true});const saved=await rpc({protocol:16,path:'/api/intake/save',method:'POST',data:profile,token});assert.equal(saved.ok,true,JSON.stringify(saved));await page.evaluate(()=>{clearWorkspaceCache();portal(false)});await page.locator('.v25-stat-grid').waitFor();assert.equal(await page.locator('.student-shell .topbar button').count(),0);assert(await page.locator('.v27-welcome').isVisible());assert.equal(await page.locator('.v25-stat').count(),14);await page.locator('[data-tab="Personal details"]').click();await page.getByText('Keep your information up to date.',{exact:true}).waitFor();await page.locator('[data-v28-correction] input[name=mobile_number]').waitFor();await page.locator('[data-v28-correction] input[name=mobile_number]').fill('9876543210');await page.getByRole('button',{name:'Update personal information'}).click();await page.getByText('Personal information updated.',{exact:true}).waitFor();assert.equal(await page.locator('[data-v28-correction] input[name=mobile_number]').inputValue(),'9876543210');assert.equal(await page.locator('#intake-form').count(),0);await page.locator('[data-tab="Applications"]').click();await page.getByText('Application assessment',{exact:true}).waitFor();await page.locator('.v28-university-track').waitFor();assert.equal(await page.locator('[data-v28-name]').count(),132);await page.locator('[data-tab="Education loans"]').click();await page.locator('#v25-loan-filter').waitFor();await page.locator('#v25-loan-filter').selectOption('Salaried sponsor');await page.getByText('Salaried sponsor evidence',{exact:false}).waitFor();await page.locator('[data-tab="Document vault"]').click();await page.locator('#v25-vault-type').waitFor();assert.equal(await page.locator('#v25-vault-type').inputValue(),'all');await page.locator('#v25-vault-type').selectOption('cmm');assert(await page.locator('[data-v25-vault-card="cmm"]').isVisible());const upload=page.locator('[data-v12-upload="cmm"]');await upload.locator('input[type=file]').setInputFiles({name:'marks.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 browser fixture')});await upload.locator('input[type=checkbox]').check();await upload.getByRole('button',{name:'Upload',exact:true}).click();await page.locator('[data-v25-vault-card="cmm"] .v12-tag').filter({hasText:'Submitted'}).waitFor();await upload.getByText('Saved. Detected details are ready in Personal details.',{exact:true}).waitFor();await page.locator('[data-tab="Personal details"]').click();await page.locator('[name=ocr__cmm__cgpa]').waitFor();assert.equal(await page.locator('[name=ocr__cmm__cgpa]').inputValue(),'8.75 / 10');await page.locator('[name=ocr__cmm__cgpa]').fill('8.80 / 10');await page.getByRole('button',{name:'Update personal information'}).click();await page.getByText('Personal information updated.',{exact:true}).waitFor();await page.locator('[data-tab="Overview"]').click();await page.locator('.v30-notifications summary').click();await page.locator('.v30-notification-panel').waitFor();assert.equal(await page.locator('[data-tab="Checklist & takeaways"]').count(),0);await page.locator('[data-tab="Document studio"]').click();await page.locator('#studio-kind').waitFor();assert.equal(await page.locator('#studio-kind').inputValue(),'declaration');await page.locator('[data-tab="Messages"]').click();await page.getByText('Messages with EDMIIT',{exact:true}).waitFor();await page.locator('#v12-message-form textarea').fill('Browser conversation to EDMIIT');await page.getByRole('button',{name:'Send message',exact:true}).click();await page.getByText('Browser conversation to EDMIIT',{exact:true}).waitFor();await checkWidth();
 // Incorrect intent returns an actionable mode-switch, without leaking backend exceptions.
 await open('/student/sign-in/');await page.locator('#auth-email').fill('missing-v25@example.test');await page.getByRole('button',{name:'Send verification code'}).click();await page.getByText('No account found',{exact:true}).waitFor();assert(await page.locator('[data-alternate]').isVisible());assert(await page.locator('#auth-email').isVisible());
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:width===390?844:900});await open('/student/sign-in/');await checkWidth();assert(await page.locator('#auth-email').isVisible());assert(await page.getByRole('button',{name:'Send verification code'}).isVisible());if(process.env.AUTH_SCREENSHOTS){fs.mkdirSync(process.env.AUTH_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.AUTH_SCREENSHOTS,'signin-'+width+'.png'),fullPage:true});}}
 await page.setViewportSize({width:390,height:844});await open('/student/register/');await page.locator('#auth-email').fill('mobile-v25@example.test');await page.getByRole('button',{name:'Send verification code'}).click();await page.getByText('Verification code sent',{exact:true}).waitFor();await checkWidth();
 if(process.env.AUTH_SCREENSHOTS)await page.screenshot({path:path.join(process.env.AUTH_SCREENSHOTS,'code-mobile.png'),fullPage:true});
 // Refresh after a successful send. Verification can continue without another start request.
 const mobileCode=(await rpc({getCode:'mobile-v25@example.test'})).code;const beforeRecovery=calls.filter(c=>c.path==='/api/otp/start').length;
 await page.reload();await page.locator('#auth-email').fill('mobile-v25@example.test');await page.getByRole('button',{name:'I already have a code'}).click();await page.locator('#auth-code').waitFor({state:'visible'});assert.equal(calls.filter(c=>c.path==='/api/otp/start').length,beforeRecovery);
 await page.locator('#auth-code').fill(mobileCode);await page.getByRole('button',{name:'Verify and continue'}).click();await page.waitForFunction(()=>!document.querySelector('.auth22')&&document.body.innerText.toLowerCase().includes('profile'),null,{timeout:15000});
 assert.equal(calls.filter(c=>c.path==='/api/otp/verify').at(-1).data.recover_from_inbox,true);
 // Existing-account sign-in remains functional, including fallback UUID and timeout support.
 await page.addInitScript(()=>{Object.defineProperty(Crypto.prototype,'randomUUID',{value:undefined,configurable:true});Object.defineProperty(AbortSignal,'timeout',{value:undefined,configurable:true});});
 await open('/student/sign-in/');await page.locator('#auth-email').fill('mobile-v25@example.test');await page.getByRole('button',{name:'Send verification code'}).click();await page.getByText('Please wait before requesting another code',{exact:true}).waitFor();assert(await page.locator('#auth-code').isVisible());
 await open('/workspace/operations/');assert.equal(await page.locator('#auth-email').inputValue(),'edmiit.ind@gmail.com');assert(await page.locator('#auth-email').getAttribute('readonly')!==null);await checkWidth();assert.deepEqual(errors,[]);
 console.log('PASS: V25 Chromium: refresh recovery, fallback browser APIs, persistent code input under cooldown, immediate code screen, double-click suppression, lost send/verify responses, same-id retry, paste, incorrect code, onboarding, missing-account action, admin allowlist field, 320/390/768/1440px, normal right-click; no page errors.');
}finally{await browser.close();server.close();fixture.kill();}
