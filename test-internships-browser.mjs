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
const dist=path.resolve('dist'),mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.png':'image/png','.css':'text/css','.webp':'image/webp','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(dist,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));if(!f.startsWith(dist+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
let browser;try{browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});}catch(e){server.close();fixture.kill();throw e;}
const errors=[];
try{
 const config=JSON.parse(fs.readFileSync('deployment.json'));
 const context=await browser.newContext();
 await context.route(config.appsScriptUrl+'*',async route=>{
  const req=JSON.parse(route.request().postData()||'{}');
  const r=await rpc(req);
  return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(r)});
 });
 async function page(){const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));return p;}
 async function login(p,email,path){
  await p.goto(origin+path);await p.locator('#auth-email').waitFor();
  if(await p.locator('#auth-email').isEditable())await p.locator('#auth-email').fill(email);
  await p.getByRole('button',{name:'Send verification code'}).click();
  await p.getByText('Verification code sent',{exact:true}).waitFor();
  const code=(await rpc({getCode:email})).code;
  assert(/^\d{6}$/.test(code));
  await p.locator('#auth-code').fill(code);
  const verify=p.locator('form.auth22-form button[type=submit]');
  if(await verify.isVisible()&&await verify.isEnabled())await verify.click();
 }
 const admin=await page();await login(admin,'edmiit.ind@gmail.com','/workspace/operations/');
 await admin.locator('#v56-internships').click();await admin.locator('[data-tab="Job posts"]').click();
 const post=admin.locator('#job-form');
 // The create button is invoked if the editor is initially closed.
 await admin.locator('#job-new').waitFor();
 if(!await post.isVisible())await admin.locator('#job-new').click();
 await post.waitFor();
 const sector=await post.locator('[name=sector] option').nth(1).getAttribute('value');await post.locator('[name=sector]').selectOption(sector);
 const role=await post.locator('[name=roleId] option').nth(1).getAttribute('value');await post.locator('[name=roleId]').selectOption(role);
 await post.locator('[name=title]').fill('Fictional browser internship');
 await post.locator('[name=description]').fill('Supervised testing experience for the integration test.');
 await post.locator('[name=responsibilities]').fill('Document test results.');
 await post.locator('[name=eligibility]').fill('Current students');
 await post.locator('[name=location]').fill('India');await post.locator('[name=mode]').selectOption('Remote');
 await post.locator('[name=duration]').fill('8 weeks');await post.locator('[name=compensation]').fill('Test only');
 await post.locator('[name=confirmed]').check();
 await post.locator('[data-job-state="Published"]').click();
 const list=admin.locator('#job-list');await list.getByText('Fictional browser internship',{exact:true}).waitFor();
 const href=await list.getByRole('link',{name:'View & share'}).getAttribute('href');assert(href.includes('/internships/jobs/?job=j'));
 const publicPage=await page();await publicPage.goto(origin+href);await publicPage.getByRole('heading',{name:'Fictional browser internship',exact:true}).waitFor();
 assert(await publicPage.locator('a[href^="https://wa.me/"]').count());
 const candidate=await page();await login(candidate,'candidate-browser@example.test','/internships/register/');
 const profile=candidate.locator('#profile-form');await profile.waitFor();
 for(const [name,value] of Object.entries({name:'Browser Candidate',phone:'+91 9999999988',city:'Test City',institution:'Test College',specialization:'Computing',graduationYear:'2027',skills:'Testing and documentation',availability:'2027-01-01'}))await profile.locator('[name='+name+']').fill(value);
 await profile.locator('[name=education]').selectOption('Undergraduate');await profile.locator('[name=mode]').selectOption('Any');
 await profile.locator('button[type=submit]').click();
 await profile.waitFor({state:'detached'});
 await candidate.locator('[data-tab="Explore roles"]').click();await candidate.locator('[data-job-open]').first().click();
 const apply=candidate.locator('#apply-form');await apply.waitFor();await apply.locator('[name=motivation]').fill('I would like to gain supervised practical experience.');await apply.locator('[name=availability]').fill('2027-01-01');await apply.locator('[name=consent]').check();await apply.locator('button[type=submit]').click();
 await candidate.locator('.app-card > summary .role-status').filter({hasText:/^Submitted$/}).waitFor();
 await admin.locator('[data-tab="Applications"]').click();await admin.locator('.app-card').getByText('Fictional browser internship',{exact:true}).click();
 const update=admin.locator('form.admin-update');await update.locator('[name=status]').selectOption('Under review');await update.locator('[name=note]').fill('Integration test review');await update.locator('button[type=submit]').click();
 await admin.locator('.app-card > summary .role-status').filter({hasText:/^Under review$/}).waitFor();
 await candidate.locator('[data-tab="My applications"]').click();await candidate.locator('.app-card > summary .role-status').filter({hasText:/^Under review$/}).waitFor();
 await admin.locator('#back-operations').click();await admin.locator('#v56-internships').waitFor();
 assert.deepEqual(errors,[],'Unexpected JavaScript errors');
 console.log('PASS: Chromium candidate OTP, admin publication, public share, candidate profile, application and admin status propagation; return to student operations.');
}finally{await browser.close();server.close();fixture.kill()}
