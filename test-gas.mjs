import {loadGasSource} from './load-gas-source.mjs';
import vm from 'node:vm';import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const props=new Map(),tables=new Map(),files=new Map(),sent=[];let locks=0,readCalls=0,lockCalls=0,mailQuota=100,mailFailure=false,lockFailure=false,cellsRead=0,textFinders=0,lockServiceCalls=0,adminEditor=true;const cache=new Map();
class Sheet{constructor(){this.rows=[]}getLastRow(){return this.rows.length}setFrozenRows(){}getRange(r,c,n,m){return {getValues:()=>{readCalls++;cellsRead+=n*m;return Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>this.rows[r-1+i]?.[c-1+j]??''));},createTextFinder:value=>{textFinders++;return {matchEntireCell(){return this},matchCase(){return this},useRegularExpression(){return this},findAll:()=>Array.from({length:n},(_,i)=>r+i).filter(row=>String(this.rows[row-1]?.[c-1]??'')===value).map(row=>({getRow:()=>row}))}},setValues:values=>{for(let i=0;i<n;i++){this.rows[r-1+i]??=[];for(let j=0;j<m;j++)this.rows[r-1+i][c-1+j]=values[i][j]}}}}appendRow(r){this.rows.push(r)}deleteRow(r){this.rows.splice(r-1,1)}}
const ss={getId:()=> 'mock-sheet',getUrl:()=> 'https://example.test/sheet',getSheetByName:n=>tables.get(n),getSheets:()=>[...tables.values()],insertSheet:n=>{let s=new Sheet;s.getName=()=>n;tables.set(n,s);return s}};
let driveSharing="PRIVATE";
const mock={console,CacheService:{getScriptCache:()=>({get:k=>cache.get(k)||null,remove:k=>cache.delete(k),getAll:keys=>Object.fromEntries(keys.map(k=>[k,cache.get(k)||null])),put:(k,v)=>cache.set(k,String(v))})},ContentService:{MimeType:{JSON:"JSON"},createTextOutput:s=>({getContent:()=>s,setMimeType(){return this}})},PropertiesService:{getScriptProperties:()=>({getProperties:()=>Object.fromEntries(props),getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,String(v))})},Session:{getActiveUser:()=>({getEmail:()=>adminEditor?'edmiit.ind@gmail.com':'student@example.test'})},LockService:{getScriptLock:()=>{lockServiceCalls++;return {tryLock:()=>{lockCalls++;if(lockFailure)return false;locks++;return true},waitLock:()=>{locks++;lockCalls++},hasLock:()=>locks>0,releaseLock:()=>{locks--}}}},SpreadsheetApp:{openById:()=>ss,create:()=>ss,flush:()=>{}},Utilities:{getUuid:()=>crypto.randomUUID(),computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()],base64EncodeWebSafe:b=>Buffer.from(b).toString('base64url'),base64Decode:b=>[...Buffer.from(b,'base64')],base64Encode:b=>Buffer.from(b).toString('base64'),newBlob:(b,m,n)=>({getBytes:()=>b,m,n})},DriveApp:{Access:{PRIVATE:'PRIVATE'},createFolder:()=>({getId:()=> 'folder'}),getFolderById:()=>({getSharingAccess:()=>driveSharing,createFile:b=>{let id=crypto.randomUUID();files.set(id,b);return {getId:()=>id}}}),getFileById:id=>({getBlob:()=>files.get(id),setTrashed:()=>files.delete(id)})},MailApp:{getRemainingDailyQuota:()=>mailQuota,sendEmail:m=>{assert.equal(locks,0,'Mail dispatch must never hold the shared lock');if(mailFailure)throw Error('Simulated MailApp failure');sent.push(m)}}};
const ctx=vm.createContext(mock);vm.runInContext(loadGasSource(),ctx);ctx.setupEdmiit_();ctx.setupEdmiit_();assert.equal(tables.size,23);for(const [name,n] of Object.entries({Sessions:5,Applications:5,Plans:5,Fees:6,Intake:22,Documents:9}))tables.get(name).rows[0].splice(n);tables.delete('FeeReceipts');ctx.setupEdmiit_();assert.equal(tables.size,23);assert.equal(tables.get('Applications').rows[0].at(-1),'history');assert.equal(tables.get('Fees').rows[0].at(-1),'scholarship_minor');
const call=(p,m='GET',d={},t='')=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({protocol:16,path:p,method:m,data:d,token:t})}}).getContent());assert.equal(JSON.parse(ctx.doGet({}).getContent()).protocol,16);assert.equal(JSON.parse(ctx.doPost({postData:{contents:'bad'}}).getContent()).ok,false);assert.equal(call('/api/health').data.ok,true);assert.equal(call('/api/health').data.accountModes,18);const missing=tables.get('Tasks');tables.delete('Tasks');assert.equal(JSON.parse(ctx.doGet({}).getContent()).ok,false);tables.set('Tasks',missing);const ok=(r)=>{assert.equal(r.ok,true,JSON.stringify(r));return r.data};const no=(r)=>assert.equal(r.ok,false,JSON.stringify(r));
const begin=(e,p)=>ok(call('/api/otp/start','POST',{email:e,purpose:p}));const verify=(e,p,c,code)=>call('/api/otp/verify','POST',{email:e,purpose:p,challenge:c,code});function auth(e,p){const c=begin(e,p),code=sent.at(-1).body.match(/\b\d{6}\b/)[0];const token=ok(verify(e,p,c.challenge,code)).token;no(verify(e,p,c.challenge,code));return token;}
no(call('/api/admin'));no(call('/api/otp/start','POST',{email:'evil@example.test',purpose:'admin'}));no(call('/api/otp/start','POST',{email:'edmiit.ind@gmail.com',purpose:'student'}));
const a=auth('edmiit.ind@gmail.com','admin'),s=auth('student@example.test','student'),s2=auth('second@example.test','student'),e=auth('lead@example.test','enquiry');
no(call('/api/admin','GET',{},s));no(call('/api/student','GET',{},s));no(call('/api/student/request','POST',{country:'University of East Anglia (UEA)',programme:'MSc'},s));no(call('/api/intake/admin?uid=1','GET',{},s));
const details={first_name:'Test',middle_name:'',last_name:'Student',passport_number:'',passport_status:'Not yet available',date_of_birth:'2000-01-01',email:'student@example.test',mobile_number:'1234567890',nationality:'Indian',destination:'United Kingdom',study_level:'Postgraduate',last_qualification:'Degree',last_qualification_stream:'Computing',specialization:'Computing',target_programme:'MSc Computing',target_intake:'September',university_id:'1',consent:'yes'};
no(call('/api/intake/save','POST',{...details,destination:'Australia'},s));no(call('/api/intake/save','POST',{...details,email:'spoof@example.test'},s));no(call('/api/intake/save','POST',{...details,passport_status:'Available',passport_number:'P1234567'},s));ok(call('/api/intake/save','POST',{...details,passport_status:'Available'},s));assert.equal(ok(call('/api/intake','GET',{},s)).intake.passport_number,'');ok(call('/api/intake/save','POST',{...details,email:'second@example.test',first_name:'Other'},s2));let uid=ok(call('/api/me','GET',{},s)).id;let uid2=ok(call('/api/me','GET',{},s2)).id;
ok(call('/api/student/request','POST',{country:'University of East Anglia (UEA)',programme:'MSc'},s));assert.equal(ok(call('/api/student','GET',{},s2)).requests.length,0);
const lead={name:'=1+1',email:'lead@example.test',mobile_number:'+91 9876543210',country:'Not decided',destination:'United Kingdom',level:'Postgraduate',consent:'yes',request_id:crypto.randomUUID()};
no(call('/api/leads','POST',{...lead,mobile_number:''}));no(call('/api/leads','POST',{...lead,mobile_number:'-------'}));no(call('/api/leads','POST',{...lead,consent:''}));no(call('/api/leads','POST',{...lead,website_trap:'spam'}));no(call('/api/leads','POST',{...lead,email:'spoof@example.test'},e));const sentBefore=sent.length;ok(call('/api/leads','POST',lead));ok(call('/api/leads','POST',lead));no(call('/api/leads','POST',{...lead,name:'different'}));assert.equal(ok(call('/api/admin','GET',{},a)).leads.length,1);assert.equal(ok(call('/api/admin','GET',{},a)).leads[0].mobile_number,lead.mobile_number);assert.equal(ok(call('/api/admin','GET',{},a)).leads[0].destination,'United Kingdom');no(call('/api/leads','POST',{...lead,destination:'Mars',request_id:crypto.randomUUID()}));no(call('/api/leads','POST',{...lead,country:'Florida Atlantic University',destination:'United Kingdom',request_id:crypto.randomUUID()}));assert.equal(tables.get('Enquiries').rows[1][1],'"=1+1"');
const loan={name:'Test',email:'loan@example.test',mobile_number:'+91 9876543211',country:'Not decided',amount:'Not decided',admission:'Exploring',consent:'yes',request_id:crypto.randomUUID()};ok(call('/api/loans','POST',loan));assert.equal(ok(call('/api/admin','GET',{},a)).loans[0].mobile_number,loan.mobile_number);assert(sent.slice(sentBefore).every(m=>m.to==='edmiit.ind@gmail.com'&&m.subject!=='EDMIIT verification code'));no(call('/api/admin','GET',{},e));no(call('/api/admin'));assert.equal(call('/api/health').data.publicEnquiries,19);
// Existing V18 verified submissions remain valid while frontend rollout completes.
ok(call('/api/leads','POST',{name:'Legacy',email:'lead@example.test',country:'Not decided',level:'Postgraduate',consent:'yes'},e));
// Additive migration preserves historical rows and appends the two fields.
for(const table of ['Enquiries','Loans'])for(const row of tables.get(table).rows)row.splice(table==='Enquiries'?-3:-2);ctx.setupEdmiit_();assert.equal(tables.get('Enquiries').rows[0].at(-3),'mobile_number');assert.equal(tables.get('Enquiries').rows[1][1],'"=1+1"');
ok(call('/api/admin/plan','POST',{uid,counsellor:'Test counsellor',next_step:'Profile',deadline:'2027-01-01'},a));ok(call('/api/admin/task','POST',{uid,title:'Read guidance',detail:'Test',deadline:'2027-01-01'},a));let task=ok(call('/api/student','GET',{},s)).tasks[0];no(call('/api/student/task','POST',{id:task.id},s2));ok(call('/api/student/task','POST',{id:task.id},s));ok(call('/api/admin/task-status','POST',{uid,id:task.id,status:'Completed'},a));ok(call('/api/admin/fee','POST',{uid,label:'Test',currency:'INR',amount:'100.50',status:'Due'},a));ok(call('/api/student/checklist','POST',{key:'profile',checked:true},s));assert.equal(ok(call('/api/student','GET',{},s)).checklist[0].status,'Ready for review');ok(call('/api/student/checklist','POST',{key:'profile',checked:false},s));assert.equal(ok(call('/api/student','GET',{},s)).checklist[0].status,'Not started');ok(call('/api/student/checklist','POST',{key:'profile',checked:true},s));ok(call('/api/admin/checklist','POST',{uid,key:'profile',status:'Reviewed',note:'Done'},a));no(call('/api/student/checklist','POST',{key:'profile',checked:false},s));assert.equal(ok(call('/api/student','GET',{},s)).checklist[0].status,'Reviewed');ok(call('/api/intake/draft','POST',{kind:'lor',values:{name:'Test',date:'2026-12-15',body:'Fictional'}},s));ok(call('/api/intake/message','POST',{body:'Test question'},s));ok(call('/api/intake/message','POST',{uid,body:'Test reply'},a));assert.equal(ok(call('/api/intake','GET',{},s)).messages.length,2);assert.equal(ok(call('/api/intake','GET',{},s2)).messages.length,0);
const file={kind:'passport',consent:'yes',content:Buffer.from('%PDF-1.4 mock').toString('base64')};no(call('/api/intake/upload','POST',file,s));props.set('V14_UPLOADS_ENABLED','YES');ok(call('/api/intake/upload','POST',file,s));no(call('/api/intake/file?kind=passport&uid='+uid,'GET',{},s2));assert.equal(ok(call('/api/intake/file?kind=passport','GET',{},s)).content,file.content);const adminFile=ok(call('/api/intake/file?kind=passport&uid='+uid,'GET',{},a));assert.equal(adminFile.content,file.content);assert.equal(adminFile.name,'EDMIIT-'+uid+'-passport.pdf');no(call('/api/intake/file?kind=passport&uid='+uid,'GET',{},e));ok(call('/api/intake/review','POST',{uid,kind:'passport',status:'Reviewed',note:'Test'},a));assert.equal(ok(call('/api/intake/admin?uid='+uid,'GET',{},a)).documents[0].status,'Reviewed');const immutablePassport=JSON.stringify(ok(call('/api/intake','GET',{},s)).documents[0]),beforeFiles=files.size;const changedFile={...file,content:Buffer.from('%PDF-1.4 changed').toString('base64')};assert.equal(call('/api/intake/upload','POST',changedFile,s).code,'DOCUMENT_LOCKED');assert.equal(call('/api/intake/upload','POST',file,s).code,'DOCUMENT_LOCKED');assert.equal(call('/api/intake/delete','POST',{kind:'passport'},s).code,'DOCUMENT_LOCKED');no(call('/api/intake/upload','POST',changedFile,a));no(call('/api/intake/delete','POST',{kind:'passport'},a));assert.equal(files.size,beforeFiles);assert.equal(JSON.stringify(ok(call('/api/intake','GET',{},s)).documents[0]),immutablePassport);assert.equal(ok(call('/api/intake/file?kind=passport&uid='+uid,'GET',{},a)).content,file.content);lockFailure=true;assert.equal(call('/api/intake/upload','POST',{...file,kind:'inter'},s2).code,'BUSY');lockFailure=false;assert.equal(files.size,beforeFiles);assert(!ok(call('/api/intake','GET',{},s2)).documents.some(d=>d.kind==='inter'));console.log('PASS: V44 duplicate upload, legacy deletion, original bytes, review metadata and admin download protected');
const expired=begin('expired@example.test','student'),expiredCode=sent.at(-1).body.match(/\b\d{6}\b/)[0];const expiryRow=tables.get('OTP').rows.find(r=>Number(r[0])===expired.challenge);expiryRow[4]='0';no(verify('expired@example.test','student',expired.challenge,expiredCode));
const bad=begin('attempts@example.test','student'),real=sent.at(-1).body.match(/\b\d{6}\b/)[0],wrong=real==='000000'?'111111':'000000';for(let i=0;i<5;i++)no(verify('attempts@example.test','student',bad.challenge,wrong));no(verify('attempts@example.test','student',bad.challenge,real));no(call('/api/otp/start','POST',{email:'attempts@example.test',purpose:'student'}));ok(call('/api/logout','POST',{},s));no(call('/api/me','GET',{},s));assert.equal(locks,0);
// Distinct OTP account intents.
function ageOtp(email){for(const r of tables.get('OTP').rows.slice(1))if(JSON.parse(r[1])===email)r[7]='0';}
function complete(email,purpose){const c=begin(email,purpose),code=sent.at(-1).body.match(/\b\d{6}\b/)[0];return verify(email,purpose,c.challenge,code);}
const countBefore=tables.get('Users').getLastRow();const newEmail='new-v18@example.test';
no(call('/api/otp/start','POST',{email:newEmail,purpose:'student-login'}));assert.equal(tables.get('Users').getLastRow(),countBefore);
ageOtp(newEmail);const created=ok(complete(newEmail,'student-register')).token;assert.equal(ok(call('/api/me','GET',{},created)).role,'student');assert.equal(tables.get('Users').getLastRow(),countBefore+1);
ageOtp(newEmail);no(call('/api/otp/start','POST',{email:newEmail,purpose:'student-register'}));assert.equal(tables.get('Users').getLastRow(),countBefore+1);
ageOtp(newEmail);const loggedIn=ok(complete(newEmail,'student-login')).token;assert.equal(ok(call('/api/me','GET',{},created)).id,ok(call('/api/me','GET',{},loggedIn)).id);
no(call('/api/otp/start','POST',{email:'edmiit.ind@gmail.com',purpose:'student-register'}));no(call('/api/otp/start','POST',{email:'edmiit.ind@gmail.com',purpose:'student-login'}));no(call('/api/admin','GET',{},created));assert.equal(locks,0);
console.log('PASS: verified account creation, existing-account sign in, duplicate rejection and admin separation');
console.log('PASS: simulated Sheets setup, OTP mail/replay/attempt controls, admin allowlist, onboarding, enquiry, loan, tasks, fees, drafts, messages, private files and isolation');

// V20: account hints, mail template, full course catalogue and validation.
assert.equal(call('/api/health').data.studentWorkspace,20);
const hintExisting=ok(call('/api/account/check','POST',{email:newEmail,purpose:'student-register'}));assert.equal(hintExisting.available,false);assert(hintExisting.message.includes('already registered'));assert.deepEqual(Object.keys(hintExisting).sort(),['available','message']);assert.equal(ok(call('/api/account/check','POST',{email:'fresh@example.test',purpose:'student-register'})).available,true);assert.equal(ok(call('/api/account/check','POST',{email:newEmail,purpose:'student-login'})).available,true);assert.equal(ok(call('/api/account/check','POST',{email:'fresh@example.test',purpose:'student-login'})).available,false);const countMail=sent.length;no(call('/api/otp/start','POST',{email:newEmail,purpose:'student-register'}));assert.equal(sent.length,countMail);assert(sent.filter(m=>m.subject==='EDMIIT verification code').every(m=>m.htmlBody.includes('EDMIIT')&&m.inlineImages===undefined&&/\b\d{6}\b/.test(m.body)&&m.body.includes('5 minutes')));
const clientCatalog=vm.runInNewContext(fs.readFileSync('static/education-catalog.js','utf8')+'\nJSON.stringify(EDUCATION_CATALOG)');assert.equal(clientCatalog,vm.runInContext('JSON.stringify(EDUCATION_CATALOG)',ctx));const catalog=JSON.parse(clientCatalog);assert.equal(Object.keys(catalog).length,4);
const ed20={...details,email:'second@example.test',education_catalog:20};for(const [level,courses] of Object.entries(catalog)){const course=Object.keys(courses)[0],specialization=courses[course][0];ok(call('/api/intake/save','POST',{...ed20,last_qualification:level,last_qualification_stream:course,specialization},s2));const d=ok(call('/api/intake','GET',{},s2)).intake;assert.equal(d.last_qualification,level);assert.equal(d.last_qualification_stream,course);assert.equal(d.specialization,specialization);}
no(call('/api/intake/save','POST',{...ed20,last_qualification:'Diploma',last_qualification_stream:'MBBS (Medicine)',specialization:'Medicine and Surgery'},s2));ok(call('/api/intake/save','POST',{...ed20,last_qualification:'Diploma',last_qualification_stream:'Unique course',specialization:'Unique branch',education_custom_course:true,education_custom_specialization:true},s2));assert.equal(ok(call('/api/intake','GET',{},s2)).intake.last_qualification_stream,'Unique course');
console.log('PASS: V20 dependent academic catalogue parity, all four levels, custom entry, account hints, early OTP denial, lightweight OTP mail, checkbox persistence and admin download');

let limited=false;for(let i=0;i<15;i++){const x=call('/api/account/check','POST',{email:'limit-test@example.test',purpose:'student-register'});if(!x.ok){assert(x.error.includes('Too many account checks'));limited=true;break;}}assert(limited);console.log('PASS: account check throttling fixture');

// V21: authenticated bootstrap and scoped reads must not lock or reread Sheets tables.
assert.equal(call('/api/health').data.performanceRelease,56);assert.equal(call('/api/health').data.universityCount,132);no(call('/api/workspace/bootstrap'));
let boot=ok(call('/api/workspace/bootstrap','GET',{},created));assert.equal(boot.workspace,null);assert.equal(boot.user.email,newEmail);
readCalls=0;lockCalls=0;boot=ok(call('/api/workspace/bootstrap','GET',{},s2));assert(boot.intake.onboarding_completed_at);assert(boot.workspace);assert.equal(boot.user.email,'second@example.test');assert.equal(lockCalls,0);const bootstrapReads=readCalls;assert(bootstrapReads<=14); // retained Documents table now contributes one read
readCalls=0;const overview=ok(call('/api/admin?scope=overview','GET',{},a));assert(overview.students.length>=3);assert(overview.leads.length>0);assert.equal(overview.requests.length,0);assert.equal(lockCalls,0);const adminReads=readCalls;assert(adminReads<=3);
readCalls=0;const all=ok(call('/api/admin','GET',{},a));assert(all.students.length>=3);assert(readCalls<=14);assert.equal(lockCalls,0);no(call('/api/admin?scope=overview','GET',{},s2));
let usa=ok(call('/api/intake/save','POST',{...ed20,destination:'United States',university_id:'113',last_qualification:'Diploma',last_qualification_stream:'Unique course',specialization:'Unique branch',education_custom_course:true,education_custom_specialization:true},s2));assert(usa.ok);assert.equal(ok(call('/api/workspace/bootstrap','GET',{},s2)).intake.target_university,'Florida Atlantic University');
console.log(`PASS: bootstrap ${bootstrapReads} table reads, admin overview ${adminReads} table reads, no read locks, 132 institutions; US onboarding validated`);

// V22: direct OTP path, request idempotency, delivery uncertainty, lock isolation and verification recovery.
assert.equal(call('/api/health').data.authRelease,25);
let request_id=crypto.randomUUID(),email='retry-v22@example.test',purpose='student-register',sendCount=sent.length;
readCalls=0;lockCalls=0;
let reserved=ok(call('/api/otp/start','POST',{email,purpose,request_id}));
assert.equal(reserved.challenge,request_id);assert.equal(reserved.delivery,'sent');assert.equal(sent.length,sendCount+1);assert.equal(locks,0);assert.equal(lockCalls,1);assert(readCalls<=2);assert(!('mail' in reserved)&&!('code' in reserved));
const otpCode=sent.at(-1).body.match(/\b\d{6}\b/)[0];
let duplicate=ok(call('/api/otp/start','POST',{email,purpose,request_id}));assert.equal(duplicate.challenge,request_id);assert.equal(duplicate.delivery,'existing');assert.equal(duplicate.previousDelivery,'sent');assert.equal(sent.length,sendCount+1);
assert.equal(call('/api/otp/start','POST',{email:'cross@example.test',purpose,request_id}).code,'INVALID_REQUEST');
const resumed=ok(call('/api/otp/start','POST',{email,purpose,request_id:crypto.randomUUID()}));assert.equal(resumed.challenge,request_id);assert.equal(resumed.delivery,'existing');assert.equal(sent.length,sendCount+1);assert.equal(ok(call('/api/otp/start','POST',{email,purpose,request_id:crypto.randomUUID(),resend:true})).challenge,request_id);
const verify_request_id=crypto.randomUUID(),verifyData={email,purpose,challenge:request_id,code:otpCode,verify_request_id};
let vr=ok(call('/api/otp/verify','POST',verifyData)),sessionRows=tables.get('Sessions').getLastRow();
assert.equal(ok(call('/api/otp/verify','POST',verifyData)).token,vr.token);assert.equal(tables.get('Sessions').getLastRow(),sessionRows);
no(call('/api/otp/verify','POST',{...verifyData,verify_request_id:crypto.randomUUID()}));no(call('/api/otp/verify','POST',{...verifyData,email:'cross@example.test'}));
no(call('/api/otp/verify','POST',{...verifyData,code:otpCode==='000000'?'111111':'000000'}));
assert.equal(ok(call('/api/me','GET',{},vr.token)).email,email);
ok(call('/api/logout','POST',{},vr.token));no(call('/api/otp/verify','POST',verifyData));
mailFailure=true;request_id=crypto.randomUUID();const uncertain=ok(call('/api/otp/start','POST',{email:'mail-failed@example.test',purpose,request_id}));assert.equal(uncertain.challenge,request_id);assert.equal(uncertain.delivery,'unconfirmed');assert.equal(locks,0);mailFailure=false;
mailQuota=0;const unavailable=ok(call('/api/otp/start','POST',{email:'mail-quota@example.test',purpose,request_id:crypto.randomUUID()}));assert.equal(unavailable.delivery,'unavailable');mailQuota=100;
lockFailure=true;assert.equal(call('/api/otp/start','POST',{email:'lock@example.test',purpose,request_id:crypto.randomUUID()}).code,'BUSY');assert.equal(locks,0);lockFailure=false;
let badCodeEmail='wrong-v22@example.test';const challenge=ok(call('/api/otp/start','POST',{email:badCodeEmail,purpose,request_id:crypto.randomUUID()})).challenge;
const validCode=sent.at(-1).body.match(/\b\d{6}\b/)[0],invalidCode=validCode==='000000'?'999999':'000000';
assert.equal(call('/api/otp/verify','POST',{email:badCodeEmail,purpose,challenge,code:invalidCode,verify_request_id:crypto.randomUUID()}).code,'INCORRECT_CODE');
assert.equal(call('/api/otp/start','POST',{email:'notfound-v22@example.test',purpose:'student-login',request_id:crypto.randomUUID()}).code,'NO_ACCOUNT');
lockCalls=0;ok(call('/api/account/check','POST',{email:'lookup-v22@example.test',purpose:'student-register'}));assert.equal(lockCalls,0);
console.log('PASS: V22 challenge reservation, mail outside lock, two table reads, duplicate/unknown delivery recovery, retry-safe verification, quota and busy states, invalid-code and lookup isolation');


// V25: exact method/role registry, independently runnable private checks and cheap liveness.
const registry=vm.runInContext('routeRegistry_()',ctx);
assert.equal(Object.keys(registry).length,68);
assert.equal(call('/api/health').data.moduleRelease,56);
const beforePingRead=readCalls,beforeLockService=lockServiceCalls,beforePingMail=sent.length;
const ping=JSON.parse(ctx.doGet({parameter:{ping:'1'}}).getContent());
assert.equal(ping.mode,'ping');assert.equal(ping.ok,true);assert.equal(ping.moduleRelease,56);assert.equal(ping.documentPolicy,'one-time-per-type-v1');
assert.equal(call('/api/ping').data.mode,'ping');
assert.equal(readCalls,beforePingRead);assert.equal(lockServiceCalls,beforeLockService);assert.equal(sent.length,beforePingMail);
assert.equal(call('/api/health').data.mode,'deep');
const beforeChecks=sent.length;
for (const name of ['checkRouting','checkDatabase','checkOTP','checkSessions','checkEmail','checkDocuments','checkChecklist','checkBackendHealth']) {
 assert.equal(ctx[name]().ok,true,name+' must pass');
}
assert.equal(sent.length,beforeChecks);
adminEditor=false;assert.throws(()=>ctx.checkEmail(),/administrator/);assert.throws(()=>ctx.checkDatabase(),/administrator/);assert.throws(()=>ctx.setupEdmiit(),/admin/);adminEditor=true;
no(call('/api/admin/status','POST',{id:1,status:'Closed'},s2));
no(call('/api/student/checklist','GET',{},s2));
no(call('/api/otp/start?x=1','POST',{email:'test@example.test',purpose:'student-register'}));
no(call('/api/unknown','POST',{},a));
console.log('PASS: 68 exact routes, role/method isolation, 8 read-only editor checks, admin-only execution, zero-Sheets ping');

const userTable=tables.get('Users'),sessionTable=tables.get('Sessions'),otpTable=tables.get('OTP');
const encode=(keys,values)=>keys.map(k=>JSON.stringify(values[k]??''));
const schema=vm.runInContext('SCHEMA',ctx);
for(let i=0;i<600;i++){
  userTable.appendRow(encode(schema.Users,{id:100000+i,email:'fixture'+i+'@example.test',role:'student',name:'Synthetic'}));
  sessionTable.appendRow(encode(schema.Sessions,{id:'synthetic-session-'+i,uid:100000+i,role:'student',email:'fixture'+i+'@example.test',expires:0}));
  otpTable.appendRow(encode(schema.OTP,{id:'expired-'+i,email:'fixture'+i+'@example.test',purpose:'student-register',created_at:0,expires:0,attempts:0,used:true,digest:'expired'}));
}
cellsRead=0;textFinders=0;lockServiceCalls=0;
assert.equal(ok(call('/api/me','GET',{},s2)).email,'second@example.test');
assert.equal(textFinders,2);assert.equal(cellsRead,schema.Users.length+schema.Sessions.length);
assert.equal(lockServiceCalls,0);
const fullCells=(userTable.getLastRow()-1)*schema.Users.length+(sessionTable.getLastRow()-1)*schema.Sessions.length;
console.log('PASS: large-table session+user lookup transferred '+cellsRead+' row cells instead of '+fullCells+'; two exact searches, no locks or persistent auth cache');
let largeChallenge=ok(call('/api/otp/start','POST',{email:'large-v25@example.test',purpose:'student-register',request_id:crypto.randomUUID()}));
let largeCode=sent.at(-1).body.match(/\b\d{6}\b/)[0];textFinders=0;
const largeSession=ok(call('/api/otp/verify','POST',{email:'large-v25@example.test',purpose:'student-register',challenge:largeChallenge.challenge,code:largeCode,verify_request_id:crypto.randomUUID()}));
assert(textFinders>=2);assert.equal(ok(call('/api/me','GET',{},largeSession.token)).email,'large-v25@example.test');
no(call('/api/otp/verify','POST',{email:'cross@example.test',purpose:'student-register',challenge:largeChallenge.challenge,code:largeCode,verify_request_id:crypto.randomUUID()}));
console.log('PASS: large OTP and Users table authentication and cross-inbox denial');

// V25: recover a delivered OTP even if the start response and original request ID were lost.
const recoveryEmail='lost-response-v25@example.test', recoveryPurpose='student-register';
const original=ok(call('/api/otp/start','POST',{email:recoveryEmail,purpose:recoveryPurpose,request_id:crypto.randomUUID()}));
const delivered=sent.at(-1);assert.equal(delivered.to,recoveryEmail);assert.equal(delivered.inlineImages,undefined);assert(delivered.htmlBody.includes('EDMIIT'));assert.equal(delivered.name,'EDMIIT');assert.equal(delivered.replyTo,'edmiit.ind@gmail.com');
const recoveryCode=delivered.body.match(/\b\d{6}\b/)[0], fallback={email:recoveryEmail,purpose:recoveryPurpose,challenge:crypto.randomUUID(),verify_request_id:crypto.randomUUID(),recover_from_inbox:true,code:recoveryCode};
no(call('/api/otp/verify','POST',{...fallback,recover_from_inbox:false}));
no(call('/api/otp/verify','POST',{...fallback,email:'wrong-inbox-v25@example.test'}));
no(call('/api/otp/verify','POST',{...fallback,purpose:'student-login'}));
no(call('/api/otp/verify','POST',{...fallback,challenge:largeChallenge.challenge}));
const recovered=ok(call('/api/otp/verify','POST',fallback));assert.equal(ok(call('/api/otp/verify','POST',fallback)).token,recovered.token);no(call('/api/otp/verify','POST',{...fallback,verify_request_id:crypto.randomUUID()}));
const retryInbox='resend-v25@example.test';mailFailure=true;const failedStart=ok(call('/api/otp/start','POST',{email:retryInbox,purpose:recoveryPurpose,request_id:crypto.randomUUID()}));assert.equal(failedStart.deliveryCode,'MAIL_UNCONFIRMED');mailFailure=false;
const oldSent=sent.length;assert.equal(ok(call('/api/otp/start','POST',{email:retryInbox,purpose:recoveryPurpose,request_id:crypto.randomUUID()})).challenge,failedStart.challenge);assert.equal(sent.length,oldSent);
ageOtp(retryInbox);const resendResult=ok(call('/api/otp/start','POST',{email:retryInbox,purpose:recoveryPurpose,request_id:crypto.randomUUID(),resend:true}));assert.notEqual(resendResult.challenge,failedStart.challenge);assert.equal(resendResult.delivery,'sent');assert.equal(sent.length,oldSent+1);
const newCode=sent.at(-1).body.match(/\b\d{6}\b/)[0];no(call('/api/otp/verify','POST',{email:retryInbox,purpose:recoveryPurpose,challenge:failedStart.challenge,code:newCode,verify_request_id:crypto.randomUUID(),recover_from_inbox:true}));
const badRecovery={email:retryInbox,purpose:recoveryPurpose,challenge:crypto.randomUUID(),code:newCode==='111111'?'222222':'111111',recover_from_inbox:true};
for(let i=0;i<5;i++)no(call('/api/otp/verify','POST',{...badRecovery,challenge:crypto.randomUUID(),verify_request_id:crypto.randomUUID()}));
no(call('/api/otp/verify','POST',{...badRecovery,code:newCode,verify_request_id:crypto.randomUUID()}));
const countMailV25=sent.length;assert.equal(ctx.sendAdminMailTest().ok,true);assert.equal(sent.length,countMailV25+1);assert.equal(sent.at(-1).to,'edmiit.ind@gmail.com');adminEditor=false;assert.throws(()=>ctx.sendAdminMailTest(),/administrator/);adminEditor=true;
console.log('PASS: V25 missing-reference OTP recovery, bounded attempts, inbox/purpose isolation, duplicate suppression, manual resend following mail failure, small OTP mail, editor-only mail test');

// V25: application cap, staff assessment, assisted application cap and record ownership.
ageOtp('student@example.test');const v25s=auth('student@example.test','student-login');
const uniNames=vm.runInContext('universityNames_()',ctx).filter(x=>x!=='University of East Anglia (UEA)');
const apply=(country,token=v25s)=>call('/api/student/request','POST',{country,programme:'MSc Test'},token);
assert.equal(ok(call('/api/student','GET',{},v25s)).allowance.selfLimit,1);no(apply(uniNames[0]));no(apply('University of East Anglia (UEA)'));
no(call('/api/admin/application-create','POST',{uid,country:uniNames[0],programme:'MSc'},a));no(call('/api/admin/assessment','POST',{uid,status:'Completed'},a));
const assessment={goals:'Study computing and software systems',readiness:'Ready',funding:'Scholarship',language:'Preparing',confirm:'yes'};
no(call('/api/student/assessment','POST',{...assessment,confirm:''},v25s));ok(call('/api/student/assessment','POST',assessment,v25s));no(apply(uniNames[0]));no(call('/api/admin/assessment','POST',{uid,status:'Completed'},v25s));ok(call('/api/admin/assessment','POST',{uid,status:'Correction required'},a));no(call('/api/admin/assessment','POST',{uid,status:'Completed'},a));ok(call('/api/student/assessment','POST',assessment,v25s));ok(call('/api/admin/assessment','POST',{uid,status:'Completed'},a));
assert.equal(ok(call('/api/student','GET',{},v25s)).allowance.selfLimit,3);ok(apply(uniNames[0]));ok(apply(uniNames[1]));no(apply(uniNames[2]));
no(call('/api/admin/application-create','POST',{uid,country:uniNames[2],programme:'MSc'},v25s));ok(call('/api/admin/application-create','POST',{uid,country:uniNames[2],programme:'MSc'},a));ok(call('/api/admin/application-create','POST',{uid,country:uniNames[3],programme:'MSc'},a));no(call('/api/admin/application-create','POST',{uid,country:uniNames[4],programme:'MSc'},a));
let student25=ok(call('/api/student','GET',{},v25s));assert.equal(student25.requests.length,5);assert.equal(student25.allowance.assistedLimit,5);assert(student25.loginAt);assert.equal(ok(call('/api/student','GET',{},s2)).allowance.used,0);
const app25=student25.requests.at(-1);ok(call('/api/admin/application','POST',{id:app25.id,status:'Conditional offer',deadline:'2027-02-01',follow_up_date:'2027-01-01',follow_up_note:'Check offer'},a));no(call('/api/admin/application','POST',{id:app25.id,status:'Enrolled'},s2));ok(call('/api/admin/application','POST',{id:app25.id,status:'Enrolled'},a));const app25Closed=ok(call('/api/student','GET',{},v25s)).requests.find(r=>r.id===app25.id);assert(app25Closed.closed_at&&app25Closed.created_at);assert.equal(app25Closed.deadline,'2027-02-01');assert.equal(app25Closed.history.at(-1).status,'Enrolled');no(apply(uniNames[4]));
// Fee and receipt amounts stay integer minor units, currency-separated, and staff-only.
no(call('/api/admin/fee','POST',{uid,label:'Invalid scholarship',currency:'INR',amount:'100',scholarship:'101',status:'Due'},a));ok(call('/api/admin/fee','POST',{uid,label:'Tuition V25',currency:'INR',amount:'1000',scholarship:'200',status:'Due'},a));const f25=ok(call('/api/student','GET',{},v25s)).fees.find(r=>r.label==='Tuition V25');assert.equal(f25.balance_minor,80000);
const receipt25={uid,id:f25.id,reference:'R-25-1',amount:'300',paid_at:'2026-01-01'};no(call('/api/admin/fee-receipt','POST',receipt25,v25s));no(call('/api/admin/fee-receipt','POST',{...receipt25,uid:uid2},a));ok(call('/api/admin/fee-receipt','POST',receipt25,a));no(call('/api/admin/fee-receipt','POST',receipt25,a));no(call('/api/admin/fee-receipt','POST',{...receipt25,reference:'R-25-2',amount:'501'},a));let fee25=ok(call('/api/student','GET',{},v25s)).fees.find(r=>r.id===f25.id);assert.equal(fee25.paid_minor,30000);assert.equal(fee25.balance_minor,50000);assert.equal(fee25.receipts.length,1);ok(call('/api/admin/fee-receipt','POST',{...receipt25,reference:'R-25-2',amount:'500'},a));fee25=ok(call('/api/student','GET',{},v25s)).fees.find(r=>r.id===f25.id);assert.equal(fee25.status,'Paid');assert.equal(fee25.balance_minor,0);assert(!ok(call('/api/student','GET',{},s2)).fees.some(r=>r.id===fee25.id));
// Notifications are scoped to the student; marking a viewed message never marks a later one.
const beforeMessage=ok(call('/api/student/notifications','GET',{},v25s)).unread;ok(call('/api/intake/message','POST',{uid,body:'V25 private notification'},a));assert.equal(ok(call('/api/student/notifications','GET',{},v25s)).unread,beforeMessage+1);const lastSeen=ok(call('/api/intake','GET',{},v25s)).messages.at(-1).id;ok(call('/api/intake/message','POST',{uid,body:'Later message'},a));const marked=ok(call('/api/student/messages/read','POST',{through_id:lastSeen},v25s));assert.equal(marked.unread,1);assert.equal(ok(call('/api/student/notifications','GET',{},v25s)).unread,1);assert.equal(ok(call('/api/student/notifications','GET',{},s2)).unread,0);
props.set('V14_UPLOADS_ENABLED','YES');for(const kind of ['transcripts','cmm','provisional','english_test'])ok(call('/api/intake/upload','POST',{kind,consent:'yes',content:Buffer.from('%PDF-1.4 mock').toString('base64')},v25s));assert(ok(call('/api/intake','GET',{},v25s)).documents.some(x=>x.kind==='cmm'));no(call('/api/intake/file?kind=cmm','GET',{},s2));ok(call('/api/intake/draft','POST',{kind:'declaration',values:{name:'Student Test',body:'Genuine information',date:'2026-01-01',signature:'Student Test'}},v25s));assert.equal(ok(call('/api/intake','GET',{},v25s)).drafts.declaration.signature,'Student Test');
assert.equal(ctx.upgradeV25().ok,true);adminEditor=false;assert.throws(()=>ctx.upgradeV25(),/administrator/);adminEditor=true;
console.log('PASS: V25 1/3/5 server limits, assessment correction and approval, counselor-only application creation, status history, closure dates, scholarship and receipt accounting, message isolation/read markers, expanded vault and declaration');

// The readiness check includes application cap, without exposing addresses or sending mail.
for(let i=0;i<60;i++)otpTable.appendRow(encode(schema.OTP,{id:'limit-probe-'+i,created_at:Date.now(),used:true,expires:0,attempts:0,digest:'test'}));
const capped=ctx.checkOTP();assert.equal(capped.ok,false);assert(capped.reservedLast24h>=60);assert.equal(capped.applicationDailyLimit,60);assert.equal(capped.sendsEmail,false);
console.log('PASS: editor OTP check detects exhausted application daily reservation cap');
// Remove only synthetic quota probes so subsequent integration tests can authenticate.
for(let i=otpTable.rows.length-1;i>=1;i--)if(String(JSON.parse(otpTable.rows[i][0])).startsWith('limit-probe-'))otpTable.rows.splice(i,1);

// V28 student-owned corrections, admin correction access, and staff inbox routing.
const correction={first_name:'Corrected',middle_name:'',last_name:'Student',mobile_number:'1234567890',nationality:'Indian',date_of_birth:'2000-01-01',passport_status:'Not yet available'};
no(call('/api/intake/corrections','POST',{...correction,mobile_number:'bad'},v25s));
const corrected=ok(call('/api/intake/corrections','POST',{...correction,uid:uid2},v25s));assert.equal(corrected.name,'Corrected Student');assert.equal(ok(call('/api/me','GET',{},v25s)).name,'Corrected Student');
const staffCorrection=ok(call('/api/intake/corrections','POST',{...correction,uid,first_name:'Staff corrected'},a));assert.equal(staffCorrection.name,'Staff corrected Student');
ok(call('/api/intake/message','POST',{body:'V28 directly to EDMIIT'},v25s));const inbox=ok(call('/api/admin?scope=messages','GET',{},a));assert.equal(inbox.students.find(x=>x.id===uid).latest.sender,'student');assert(ok(call('/api/intake/admin?uid='+uid,'GET',{},a)).messages.some(m=>m.body==='V28 directly to EDMIIT'));no(call('/api/admin?scope=messages','GET',{},v25s));
assert.equal(ok(call('/api/workspace/bootstrap','GET',{},v25s)).detail.documents.length,ok(call('/api/intake','GET',{},v25s)).documents.length);
assert.equal(ctx.upgradeV28().ok,true);adminEditor=false;assert.throws(()=>ctx.enableDocumentUploadsV28(),/administrator/);adminEditor=true;
console.log('PASS: V28 profile corrections, student-owned routing, admin inbox and preloaded document data');

// V29 upload readiness must reflect the flag and restricted Drive folder.
props.set('V14_UPLOADS_ENABLED','NO');assert.equal(call('/api/health').data.uploadsReady,false);no(call('/api/intake/upload','POST',file,v25s));driveSharing='ANYONE_WITH_LINK';assert.throws(()=>ctx.upgradeV29(),/restricted/);assert.equal(props.get('V14_UPLOADS_ENABLED'),'NO');
driveSharing='PRIVATE';assert.equal(ctx.upgradeV29().uploadsReady,true);assert.equal(call('/api/health').data.uploadsReady,true);const uploaded=ok(call('/api/intake/upload','POST',{...file,kind:'passport'},s2));assert.equal(uploaded.document.status,'Submitted');assert.equal(uploaded.document.kind,'passport');assert(!('file_id' in uploaded.document));assert.equal(ok(call('/api/intake/file?kind=passport','GET',{},v25s)).content,file.content);driveSharing='ANYONE_WITH_LINK';assert.equal(call('/api/health').data.uploadsReady,false);no(call('/api/intake/upload','POST',{...file,kind:'degree'},v25s));driveSharing='PRIVATE';adminEditor=false;assert.throws(()=>ctx.upgradeV29(),/administrator/);adminEditor=true;
console.log('PASS: V29 upload activation, restricted storage guard, readiness gate, metadata and saved file retrieval');

// V30: OCR conversion fixture and ownership, persistent editable values, no global lock during conversion.
let conversions=0,removed=0;
ctx.Drive={About:{get:()=>({kind:'drive#about'})},Files:{create:()=>{assert.equal(locks,0);conversions++;return {id:'temporary-doc'}},remove:()=>{removed++;}}};
ctx.DocumentApp={openById:()=>({getBody:()=>({getText:()=> 'Name of Candidate: A Test Student\nDate of Birth: 01/02/2000\nCGPA: 8.75 / 10\nPercentage: 82.5%\nYear of Passing: 2024\nBoard: State Board\nRoll Number: AB1234'})})};
assert.equal(ctx.upgradeV30().ocrReady,true);
props.set("EDMIIT_OCR_V35_PROBE",ctx.ocrProbeKey_());
const resultOCR=ok(call('/api/intake/upload','POST',{...file,kind:'ssc'},v25s));
no(call('/api/intake/ocr','POST',{kind:'ssc'},s2));
const detected=ok(call('/api/intake/ocr','POST',{kind:'ssc'},v25s)).ocr;
assert.equal(detected.fields.student_name,'A Test Student');assert.equal(detected.fields.date_of_birth,'2000-02-01');assert.equal(detected.fields.cgpa,'8.75 / 10');
assert.equal(detected.fields.percentage,'82.5%');assert.equal(detected.fields.year,'2024');assert.equal(removed,1);
assert.equal(ok(call('/api/intake/ocr','POST',{kind:'ssc'},v25s)).ocr.status,'review');assert.equal(conversions,1);
const current=ok(call('/api/intake','GET',{},v25s));assert.equal(current.documents.find(d=>d.kind==='ssc').ocr.fields.cgpa,'8.75 / 10');
const patch={...current.intake,academic_records:{ssc:{cgpa:'8.80 / 10',student_name:'Correct Name'}}};
ok(call('/api/intake/corrections','POST',patch,v25s));assert.equal(ok(call('/api/intake','GET',{},v25s)).intake.academic_records.ssc.cgpa,'8.80 / 10');
assert.equal(call('/api/intake/upload','POST',{...file,kind:'ssc'},v25s).code,'DOCUMENT_LOCKED');assert.equal(ok(call('/api/intake','GET',{},v25s)).documents.find(d=>d.kind==='ssc').ocr.fields.cgpa,'8.75 / 10');
assert.equal(locks,0);console.log('PASS: V30 OCR parser, private ownership, deduplicated scans, temporary cleanup, editable academic persistence and immutable original');

const sscText="Name of Candidate: A Test Student\nFather's Name: Test Father\nMother's Name: Test Mother\nDate of Birth: 01 February 2000\nSchool Name: Example School\nBoard: Example Board\nHall Ticket No: AB1234\nCertificate No: SSC12345\nYear of Passing: 2024\nGPA: 9.2 / 10\nEnglish 95 A1";
const ssc=ctx.parseAcademicText_(sscText,'ssc');
assert.equal(ssc.student_name,'A Test Student');assert.equal(ssc.father_name,'Test Father');assert.equal(ssc.mother_name,'Test Mother');assert.equal(ssc.date_of_birth,'2000-02-01');assert.equal(ssc.institution,'Example School');assert.equal(ssc.certificate_number,'SSC12345');assert.equal(ssc.gpa,'9.2 / 10');assert.equal(ssc.subject_results,'English 95 A1');
const pass=ctx.parseAcademicText_('Surname: TEST\nGiven Names: SAMPLE STUDENT\nPassport No: A1234567\nNationality: Indian\nDate of Birth: 01/02/2000','passport');
assert.equal(pass.first_name,'SAMPLE');assert.equal(pass.last_name,'TEST');assert.equal(pass.passport_number,'A1234567');
assert.equal(ctx.parseAcademicText_('Name: Recommender Name','lor').student_name,undefined);
for(const kind of ['passport','inter','transcripts','cmm','provisional','degree','lor','sop','moi','english_test']){if(!ok(call('/api/intake','GET',{},v25s)).documents.some(d=>d.kind===kind))ok(call('/api/intake/upload','POST',{...file,kind},v25s));assert.equal(ok(call('/api/intake/ocr','POST',{kind},v25s)).ocr.parser_version,42);}
assert.equal(locks,0);console.log('PASS: V37 SSC details, passport fields, safe recommendation name handling and all 11 supported upload scans');
const splitOCR='BOARD OF SECONDARY EDUCATION\nCandidate Name\n\nSAMPLE TEST STUDENT\nFather Name: SAMPLE PARENT\nDate of Birth: 12-06-2004\nHall Ticket No: 1234567890\nGPA: 9.2\nEnglish 95 A1';
const split=ctx.parseAcademicText_(splitOCR,'ssc');
assert.equal(split.student_name,'SAMPLE TEST STUDENT');assert.equal(split.date_of_birth,'2004-06-12');assert.equal(split.gpa,'9.2');assert.equal(split.board,'BOARD OF SECONDARY EDUCATION');
const sentence=ctx.parseAcademicText_('This is to certify that SAMPLE STUDENT son of SAMPLE PARENT has passed the Secondary School Certificate examination.','ssc');
assert.equal(sentence.student_name,'SAMPLE STUDENT');assert.equal(sentence.father_name,'SAMPLE PARENT');
ctx.Utilities.sleep=()=>{};
ctx.Drive.Files.export=()=>({getDataAsString:()=>splitOCR});
ctx.DocumentApp.openById=()=>{throw Error('not ready')};
assert.equal(ctx.convertAcademicBlob_({},'ssc','folder').fields.gpa,'9.2');
ctx.Drive.Files.export=()=>{throw Error('export failed')};let delayed=0;
ctx.DocumentApp.openById=()=>{if(++delayed<2)throw Error('not ready');return {getBody:()=>({getText:()=>splitOCR})}};
assert.equal(ctx.convertAcademicBlob_({},'ssc','folder').status,'review');
ctx.DocumentApp.openById=()=>({getBody:()=>({getText:()=>''})});
assert.equal(ctx.convertAcademicBlob_({},'ssc','folder').reason,'text_unavailable');
ctx.DocumentApp.openById=()=>({getBody:()=>({getText:()=>'UNMATCHED TEXT'})});
assert.equal(ctx.convertAcademicBlob_({},'ssc','folder').reason,'fields_unmatched');
ctx.Drive.Files.export=()=>({getDataAsString:()=>splitOCR});
assert.equal(ctx.checkOCRV37().ok,true);assert.equal(call('/api/health').data.ocrProbePassed,true);
adminEditor=false;assert.throws(()=>ctx.checkOCRV37(),/administrator/);adminEditor=true;
ctx.Drive.Files.create=()=>{throw Error('conversion unavailable')};
assert.equal(ctx.convertAcademicBlob_({},'ssc','folder').reason,'conversion_failed');
assert.equal(ctx.checkOCRV37().ok,false);assert.equal(call('/api/health').data.ocrProbePassed,false);
console.log('PASS: V37 multiline SSC, sentence format, export fallback, delayed document availability, distinct failure stages, and editor probe gate');

const actualLocal=ctx.parseAcademicText_(fs.readFileSync('qa/ocr-sample.txt','utf8'),'ssc');
assert.equal(actualLocal.student_name,'SAMPLE TEST STUDENT');assert.equal(actualLocal.date_of_birth,'2004-06-12');assert.equal(actualLocal.gpa,'9.2');
console.log('PASS: actual local Tesseract output from fictional certificate parses key fields');

// V37 end-to-end contract tests for explicit conversion and genuine second engine.
{
const makeResponse=(code,payload)=>({getResponseCode:()=>code,getContentText:()=>typeof payload==='string'?payload:JSON.stringify(payload)});
const imgBytes=[...fs.readFileSync('qa/ocr-sample.png')],pdfBytes=[...fs.readFileSync('qa/ocr-sample.pdf')];
const makeBlob=(bytes,mime)=>({getBytes:()=>bytes,getContentType:()=>mime});
const oldNewBlob=ctx.Utilities.newBlob;
ctx.Utilities.newBlob=(bytes,mime,name)=>({getBytes:()=>typeof bytes==='string'?[...Buffer.from(bytes,'utf8')]:bytes,getContentType:()=>mime,m:mime,n:name});
ctx.ScriptApp={getOAuthToken:()=>'fixture-token'};
let created=0,deleted=[],calls34=[];
ctx.Drive.Files.create=()=>({id:'empty-v3',mimeType:'application/vnd.google-apps.document'});
ctx.Drive.Files.remove=id=>deleted.push(id);
ctx.Drive.Files.export=()=>({getDataAsString:()=>''});
ctx.DocumentApp.openById=()=>({getBody:()=>({getText:()=>''})});
ctx.UrlFetchApp={fetch:(url,opts)=>{
  assert.equal(locks,0);assert.equal(opts.headers.Authorization,'Bearer fixture-token');assert.equal(opts.followRedirects,false);
  calls34.push(url);
  if(url.includes('/upload/drive/v2/files')){
    assert(url.includes('convert=true&ocr=true'));assert.equal(opts.method,'post');
    const body=Buffer.from(opts.payload);assert(body.includes(Buffer.from(imgBytes)));assert(body.includes('application/vnd.google-apps.document'));assert(body.includes('image/png'));assert(body.includes('EDMIIT temporary OCR.png'));created++;
    return makeResponse(200,{id:'explicit-doc',mimeType:'application/vnd.google-apps.document'});
  }
  if(url.includes('empty-v3/export'))return makeResponse(200,'');
  if(url.includes('explicit-doc/export'))return makeResponse(200,splitOCR);
  throw Error('Unexpected endpoint');
}};
const explicit=ctx.convertAcademicBlob_(makeBlob(imgBytes,'image/png'),'ssc','folder');
assert.equal(explicit.fields.student_name,'SAMPLE TEST STUDENT');assert.equal(explicit.engine,'drive-explicit');assert.equal(created,1);assert.deepEqual(deleted,['empty-v3','explicit-doc']);
assert(calls34.some(x=>x.includes('/export?mimeType=text%2Fplain')));
ctx.UrlFetchApp.fetch=(url)=>url.includes('/upload/')?makeResponse(403,{}):makeResponse(200,'');
const fail=ctx.convertAcademicBlob_(makeBlob(imgBytes,'image/png'),'ssc','folder');
assert.equal(fail.reason,'http_403');assert.equal(fail.attempts[0].reason,'text_unavailable');assert.equal(fail.attempts[1].reason,'http_403');

props.set('EDMIIT_V34_VISION_PROJECT','edmiit-test-project');
assert.equal(call('/api/health').data.ocrProbePassed,false);
let visionCalls=0,failVision=false;
ctx.UrlFetchApp.fetch=(url,opts)=>{
  assert.equal(locks,0);assert.equal(opts.headers['x-goog-user-project'],'edmiit-test-project');assert.equal(opts.headers.Authorization,'Bearer fixture-token');
  assert.equal(opts.contentType,'application/json');assert.equal(opts.method,'post');assert(url.startsWith('https://vision.googleapis.com/v1/'));visionCalls++;
  const req=JSON.parse(opts.payload).requests[0];assert.equal(req.features[0].type,'DOCUMENT_TEXT_DETECTION');
  if(failVision)return makeResponse(403,{error:{message:'not exposed'}});
  if(url.endsWith('files:annotate')){assert.equal(req.inputConfig.mimeType,'application/pdf');assert.deepEqual(Buffer.from(req.inputConfig.content,'base64'),Buffer.from(pdfBytes));return makeResponse(200,{responses:[{totalPages:7,responses:[{fullTextAnnotation:{text:splitOCR}}]}]});}
  assert(url.endsWith('images:annotate'));assert.deepEqual(Buffer.from(req.image.content,'base64'),Buffer.from(imgBytes));return makeResponse(200,{responses:[{fullTextAnnotation:{text:splitOCR}}]});
};
const imResult=ctx.convertAcademicBlob_(makeBlob(imgBytes,'image/png'),'ssc','folder');assert.equal(imResult.engine,'cloud-vision');assert.equal(imResult.fields.gpa,'9.2');
const pdfResult=ctx.convertAcademicBlob_(makeBlob(pdfBytes,'application/pdf'),'ssc','folder');assert.equal(pdfResult.partial,true);assert.equal(pdfResult.totalPages,7);assert.equal(pdfResult.pagesProcessed,1);
assert.equal(ctx.checkOCRV37().ok,true);assert.equal(call('/api/health').data.ocrProbePassed,true);
props.set('EDMIIT_V34_VISION_PROJECT','different-project');assert.equal(call('/api/health').data.ocrProbePassed,false);props.set('EDMIIT_V34_VISION_PROJECT','edmiit-test-project');
failVision=true;const vf=ctx.convertAcademicBlob_(makeBlob(imgBytes,'image/png'),'ssc','folder');assert.equal(vf.reason,'vision_http_403');assert.equal(vf.fields.student_name,undefined);assert(!JSON.stringify(vf).includes('not exposed'));
props.set('EDMIIT_V34_VISION_DAILY_UNITS','1');const beforeVision=visionCalls;assert.equal(ctx.convertAcademicBlob_(makeBlob(imgBytes,'image/png'),'ssc','folder').reason,'vision_daily_limit');assert.equal(visionCalls,beforeVision);
props.delete('EDMIIT_V34_VISION_PROJECT');assert.equal(call('/api/health').data.ocrProbePassed,false);
ctx.Utilities.newBlob=oldNewBlob;
console.log('PASS: V37 explicit Drive v2 OCR multipart bytes, REST export recovery, cleanup, safe stage diagnostics, Vision PNG/PDF request and response, partial pages, quota, live proof invalidation');
}
const rasterText=ctx.parseAcademicText_(fs.readFileSync('qa/ocr-sample-pdf.txt','utf8'),'ssc');
assert.equal(rasterText.student_name,'SAMPLE TEST STUDENT');assert.equal(rasterText.date_of_birth,'2004-06-12');assert.equal(rasterText.gpa,'9.2');
console.log('PASS: local OCR text from genuine raster PDF fixture parses identity, DOB and GPA');
{
  // Optional OCR must never prevent secure uploads or copying certificate text.
  ctx.pauseOCRV37();assert.equal(call('/api/health').data.ocrEnabled,false);
  const before=ok(call('/api/intake','GET',{},v25s));assert.equal(before.ocrEnabled,false);
  assert.equal(call('/api/intake/upload','POST',{...file,kind:'ssc'},v25s).code,'DOCUMENT_LOCKED');
  const paused=ok(call('/api/intake/ocr','POST',{kind:'ssc'},v25s)).ocr;assert.equal(paused.reason,'ocr_not_enabled');
  const copied=ok(call('/api/intake/ocr','POST',{kind:'ssc',sourceText:splitOCR},v25s)).ocr;
  assert.equal(copied.engine,'user-text');assert.equal(copied.fields.gpa,'9.2');assert(!JSON.stringify(copied).includes('Hall Ticket No:'));
  assert.equal(ok(call('/api/intake','GET',{},v25s)).documents.find(d=>d.kind==='ssc').ocr.engine,'user-text');
  assert.equal(ok(call('/api/intake/ocr','POST',{kind:'ssc',sourceText:'unmatched text'},v25s)).ocr.status,'manual');
  assert.equal(ok(call('/api/intake','GET',{},v25s)).documents.find(d=>d.kind==='ssc').ocr.fields.gpa,'9.2');
  no(call('/api/intake/ocr','POST',{kind:'ssc',sourceText:'x'.repeat(200001)},v25s));
  no(call('/api/intake/ocr','POST',{kind:'ssc',sourceText:splitOCR},s2));
  assert.equal(call('/api/health').data.ocrEnabled,false);
  ctx.UrlFetchApp.fetch=()=>{throw Error('Permission required: script.external_request')};
  const diag=ctx.checkOCRAccessV37();assert.equal(diag.reason,'authorization_required');assert.equal(diag.driveHttp,0);
  adminEditor=false;assert.throws(()=>ctx.pauseOCRV37(),/administrator/);assert.throws(()=>ctx.checkOCRAccessV37(),/administrator/);adminEditor=true;
  console.log('PASS: V37 pauses unverified OCR, secure upload and manual copied-text extraction remain operational, ownership and authorization diagnostics');
}

const activity = ok(call('/api/student','GET',{},v25s)).activity;assert.equal(activity.length,30);
assert(activity.every(d=>['visits','uploads','messages','actions','signins'].every(k=>Number.isInteger(d[k])&&d[k]>=0)));
assert.equal(ok(call('/api/student/activity','POST',{section:'Action plan'},v25s)).ok,true);
assert.equal(ok(call('/api/student/activity','POST',{section:'Action plan'},v25s)).ok,true);
const activityAfter=ok(call('/api/student','GET',{},v25s)).activity;
assert.equal(activityAfter.reduce((s,x)=>s+x.visits,0),activity.reduce((s,x)=>s+x.visits,0)+1);
assert.equal(call('/api/student/activity','POST',{section:'Injected'},v25s).ok,false);
console.log('PASS: V37 real daily activity, deduplicated section views and invalid category rejection');

const localParsed=ok(call('/api/intake/ocr','POST',{kind:'ssc',sourceText:splitOCR,source:'local-ocr',pagesProcessed:1,totalPages:1},v25s)).ocr;
assert.equal(localParsed.engine,'local-ocr');assert.equal(localParsed.fields.gpa,'9.2');assert.equal(localParsed.partial,false);
console.log('PASS: device OCR text recognized while cloud OCR is paused, with source and page metadata');

for(const name of ['ocr-browser-wasm.txt','ocr-browser-wasm-pdf.txt']){const r=ctx.parseAcademicText_(fs.readFileSync('qa/'+name,'utf8'),'ssc');assert.equal(r.student_name,'SAMPLE TEST STUDENT');assert.equal(r.date_of_birth,'2004-06-12');assert.equal(r.gpa,'9.2');}
console.log('PASS: packaged WASM image and raster PDF output parsed into profile fields');

// Long OCR text: fields beyond the previous 20,000-character cap are recognized.
const longText='Additional course documentation.\n'.repeat(900)+splitOCR;
const longResult=ok(call('/api/intake/ocr','POST',{kind:'ssc',sourceText:longText,source:'local-ocr',pagesProcessed:16,totalPages:23},v25s)).ocr;
assert.equal(longResult.fields.gpa,'9.2');assert.equal(longResult.pagesProcessed,16);assert.equal(longResult.partial,true);
console.log('PASS: extended certificate text and accurate partial-page metadata');

{
 const sheet=tables.get('Enquiries'),previous=sheet.rows.map(row=>row.slice(0,9));sheet.rows=previous.map(row=>row.slice());ctx.setupEdmiit_();assert.equal(sheet.rows[0][9],'destination');assert.deepEqual(sheet.rows[1].slice(0,9),previous[1]);assert.equal(call('/api/health').data.ok,true);
}
{
 // Exact 10 MiB API envelope boundary using fictional bytes with PDF header.
 const content=Buffer.alloc(10*1024*1024,32);content.write('%PDF-1.4',0);
 const doc=ok(call('/api/intake/upload','POST',{kind:'moi',consent:'yes',content:content.toString('base64')},s2)).document;assert.equal(doc.size,10*1024*1024);
 no(call('/api/intake/upload','POST',{kind:'degree',consent:'yes',content:Buffer.concat([content,Buffer.from(' ')]).toString('base64')},s2));
 assert.equal(ok(call('/api/intake','GET',{},s2)).documents.find(x=>x.kind==='moi').size,10*1024*1024);
 assert.equal(call('/api/intake/delete','POST',{kind:'moi'},s2).code,'DOCUMENT_LOCKED');
}
console.log('PASS: 10 MB upload boundary (exact limit accepted, one byte over rejected) and V36-to-V37 schema upgrade');

const multi=ctx.parseAcademicText_(fs.readFileSync('qa/ocr-multipage-text.txt','utf8'),'degree');assert.equal(multi.student_name,'SAMPLE TEST STUDENT');assert.equal(multi.gpa,'9.2');assert.equal(multi.certificate_number,'TEST-0007');console.log('PASS: actual PDF.js seven-page extraction feeds structured academic parser');

// V42 migration, canonical profile persistence and private media contracts.
{
 const intakeSheet=tables.get('Intake'),messagesSheet=tables.get('Messages');
 intakeSheet.rows=intakeSheet.rows.map(r=>r.slice(0,23));messagesSheet.rows=messagesSheet.rows.map(r=>r.slice(0,5));
 const beforeIntake=JSON.stringify(intakeSheet.rows.slice(1)),beforeMessages=JSON.stringify(messagesSheet.rows.slice(1));
 const upgrade=ctx.upgradeV47();assert.equal(upgrade.ok,true);assert.equal(upgrade.moduleRelease,56);assert.equal(upgrade.performanceRelease,56);assert.equal(upgrade.documentPolicy,"one-time-per-type-v1");assert.equal(upgrade.readyToDeploy,true);assert.equal(upgrade.schemaChanged,true);assert.equal(ctx.upgradeV47().schemaChanged,false);assert.equal(JSON.stringify(intakeSheet.rows.slice(1)),beforeIntake);assert.equal(JSON.stringify(messagesSheet.rows.slice(1)),beforeMessages);
 assert.equal(intakeSheet.rows[0].at(-1),'profile_photo');assert.equal(messagesSheet.rows[0].at(-1),'client_request_id');
 const old=ok(call('/api/intake','GET',{},v25s)).intake;
 const profile={profile_degree:{highest:'Bachelor’s degree',gap:'2',years:'6',type:'BTech',specialisation:'Civil engineering',scheme:'CGPA',grades:'6.75',graduation_year:'2026',backlogs:'No',backlog_count:'2',accreditation:'A+',university:'Fictional University'},profile_ssc:{grades:'9.8',scheme:'CGPA',graduation_year:'2018'},profile_inter:{stream:'Science',board:'Andhra Pradesh Board',grades:'8.69'},profile_test:{exam:'IELTS',score:'7.5'},profile_work:{organisation:'Fictional Organisation',joining:'2023-01-01',exit:'2024-03-01',experience_years:'1',experience_months:'2',designation:'Engineer'}};
 const saved=ok(call('/api/intake/corrections','POST',{...old,academic_records:profile},v25s)).intake;
 assert.equal(saved.academic_records.profile_degree.grades,'6.75');assert.equal(saved.academic_records.profile_degree.backlog_count,'');assert.equal(saved.academic_records.profile_work.experience_months,'2');assert(saved.academic_records.ssc);
 no(call('/api/intake/corrections','POST',{...old,academic_records:{profile_work:{joining:'2024-01-01',exit:'2023-01-01'}}},v25s));
 no(call('/api/intake/corrections','POST',{...old,academic_records:{profile_degree:{unknown:'x'}}},v25s));
 const recognized=ctx.parseAcademicText_('Name of Candidate: Fictional Student\nDegree: BTech\nBranch: Civil Engineering\nGraduation Year: 2026\nCGPA: 6.75\nUniversity: Fictional University\nNAAC Grade: A+','degree');
 assert.equal(recognized.specialisation,'Civil Engineering');assert.equal(recognized.accreditation,'A+');assert.equal(recognized.year,'2026');assert.equal(recognized.cgpa,'6.75');
 const png=fs.readFileSync('qa/ocr-sample.png').toString('base64');
 const photo=ok(call('/api/intake/photo','POST',{content:png,consent:'yes'},v25s));assert.equal(photo.profile_photo,true);
 assert.equal(ok(call('/api/intake/photo','GET',{},v25s)).content,png);
 assert.equal(ok(call('/api/workspace/bootstrap','GET',{},v25s)).intake.profile_photo,true);
 assert.equal(ok(call('/api/intake','GET',{},v25s)).intake.profile_photo,true);
 no(call('/api/intake/photo','GET',{},s2));no(call('/api/intake/photo','POST',{content:png},v25s));no(call('/api/intake/photo','POST',{content:Buffer.from('%PDF-1.4 photo').toString('base64'),consent:'yes'},v25s));
 const attachment={name:'admissions.pdf',content:Buffer.from('%PDF-1.4 attachment fixture').toString('base64')},request_id=crypto.randomUUID();
 no(call('/api/intake/message','POST',{body:'',attachment,request_id},v25s));
 ok(call('/api/intake/message','POST',{body:'',attachment,request_id,consent:'yes'},v25s));
 ok(call('/api/intake/message','POST',{body:'',attachment,request_id,consent:'yes'},v25s));
 const messages=ok(call('/api/intake','GET',{},v25s)).messages.filter(m=>m.attachment?.name==='admissions.pdf');assert.equal(messages.length,1);assert(!messages[0].attachment.file_id);
 const id=messages[0].id;
 assert.equal(ok(call('/api/intake/attachment?id='+id,'GET',{},v25s)).content,attachment.content);
 assert.equal(ok(call('/api/intake/attachment?id='+id+'&uid='+uid,'GET',{},a)).content,attachment.content);
 no(call('/api/intake/attachment?id='+id+'&uid='+uid,'GET',{},s2));no(call('/api/intake/attachment?id='+id));
 const adminMessages=ok(call('/api/intake/admin?uid='+uid,'GET',{},a)).messages;assert(adminMessages.some(m=>m.id===id&&m.attachment.name==='admissions.pdf'));
 ok(call('/api/intake/photo','POST',{remove:true},v25s));no(call('/api/intake/photo','GET',{},v25s));assert.equal(ok(call('/api/intake','GET',{},v25s)).intake.profile_photo,false);
 assert.equal(locks,0);
 console.log('PASS: V42 non-destructive schema migration, canonical academic/work fields, better OCR extraction, private profile image upload/remove, idempotent student messages and attachment ownership/admin download.');
}

{const prior=JSON.stringify([...tables.entries()].map(([k,v])=>[k,v.rows]));const before=JSON.stringify([...files.keys()].sort());assert.equal(ctx.upgradeV47().schemaChanged,false);assert.equal(JSON.stringify([...tables.entries()].map(([k,v])=>[k,v.rows])),prior);assert.equal(JSON.stringify([...files.keys()].sort()),before);adminEditor=false;assert.throws(()=>ctx.upgradeV47(),/administrator/);adminEditor=true;const original=props.get('V14_SHEET_ID');props.delete('V14_SHEET_ID');assert.throws(()=>ctx.upgradeV47(),/Existing production storage is missing/);assert.equal(props.has('V14_SHEET_ID'),false);props.set('V14_SHEET_ID',original);console.log('PASS: V45 repeated editor upgrade does not rewrite existing records or files, refuses missing original storage and unauthorized callers.');}

{
 const workspace=ok(call('/api/student','GET',{},v25s));
 assert.equal(workspace.journey.length,18);
 assert.equal(workspace.journey[0].key,'login');assert.equal(workspace.journey[0].status,'Completed');assert(workspace.journey[0].at);
 assert.equal(workspace.journey[1].key,'personal');assert.equal(workspace.journey[1].status,'Completed');
 assert.equal(workspace.journey.at(-1).key,'enrollment');
 assert.equal(workspace.journey.find(x=>x.key==='flight').at,'');
 const milestone={uid,journey_stage:'cas_document',journey_status:'Completed',journey_note:'Fictional CAS confirmation'};
 no(call('/api/admin/plan','POST',milestone,v25s));
 no(call('/api/admin/plan','POST',{...milestone,journey_stage:'login'},a));
 no(call('/api/admin/plan','POST',{...milestone,journey_stage:'deposit',journey_status:'Not applicable'},a));
 ok(call('/api/admin/plan','POST',milestone,a));
 const after=ok(call('/api/student','GET',{},v25s));
 const cas=after.journey.find(x=>x.key==='cas_document');assert.equal(cas.status,'Completed');assert(cas.at);assert.equal(cas.source,'Counsellor update');assert.equal(after.plan.counsellor,workspace.plan.counsellor);const adminStudent=ok(call('/api/admin?scope=plans','GET',{},a)).students.find(x=>x.id===uid);assert.equal(adminStudent.journey[0].at,workspace.journey[0].at);assert.equal(adminStudent.journey.find(x=>x.key==='cas_document').at,cas.at);
 ok(call('/api/admin/plan','POST',milestone,a));assert.equal(ok(call('/api/student','GET',{},v25s)).journey.find(x=>x.key==='cas_document').at,cas.at);
 ok(call('/api/admin/plan','POST',{...milestone,journey_stage:'interviews',journey_status:'Not applicable'},a));
 assert.equal(ok(call('/api/student','GET',{},v25s)).journey.find(x=>x.key==='interviews').status,'Not applicable');
 const original=ok(call('/api/intake','GET',{},v25s)).intake;
 const passport={...original,passport_status:'Available',passport_number:'T1234567',academic_records:{profile_passport:{surname:'Fixture',given_names:'Test',date_of_birth:'2000-01-01',place_of_issue:'Example City',date_of_issue:'2020-01-01',date_of_expiry:'2030-01-01'}}};
 const saved=ok(call('/api/intake/corrections','POST',passport,v25s)).intake;
 assert.equal(saved.academic_records.profile_passport.place_of_issue,'Example City');assert.equal(saved.passport_number,'T1234567');
 no(call('/api/intake/corrections','POST',{...passport,academic_records:{profile_passport:{...passport.academic_records.profile_passport,date_of_expiry:'2019-01-01'}}},v25s));
 const parsed=ctx.parseAcademicText_('Surname: TEST\nGiven Names: SAMPLE STUDENT\nPassport No: A1234567\nDate of Birth: 01/02/2000\nPlace of Issue: HYDERABAD\nDate of Issue: 01/02/2020\nDate of Expiry: 01/02/2030','passport');
 assert.equal(parsed.passport_given_names,'SAMPLE STUDENT');assert.equal(parsed.passport_place_of_issue,'HYDERABAD');assert.equal(parsed.passport_date_of_expiry,'2030-02-01');
 const plans=tables.get('Plans');plans.rows=plans.rows.map(r=>r.slice(0,9));const old=JSON.stringify(plans.rows.slice(1));assert.equal(ctx.upgradeV47().schemaChanged,true);assert.equal(plans.rows[0].at(-1),'journey');assert.equal(JSON.stringify(plans.rows.slice(1)),old);
 console.log('PASS: V46 milestone timestamps, admin-only changes, optional steps, idempotency, passport persistence/date validation/OCR, migration preserves old plan rows.');
}

// V47: new endpoints are staff-only, pagination and drilldown totals share predicates.
{
 const ops=(d,t=a)=>call('/api/admin/operations','GET',d,t);
 no(ops({scope:'overview'},s2));no(ops({scope:'overview'},''));no(ops({scope:'invalid'}));no(ops({scope:'students',page:0,limit:99}));no(ops({scope:'students',period:'day',anchor:'2026-02-31'}));no(ops({scope:'students',status:'invalid'}));
 const initial=ok(ops({scope:'detail',uid}));assert.equal(initial.student.id,uid);assert.equal(initial.detail.intake.academic_records.profile_passport.place_of_issue,'Example City');assert(initial.detail.documents.length);assert(initial.workspace.plan);no(ops({scope:'detail',uid},s2));
 const assign={uid,student_id:'EDM-2027-001'};no(call('/api/admin/student-id','POST',assign,s2));no(call('/api/admin/student-id','POST',{...assign,student_id:'=BAD'},a));ok(call('/api/admin/student-id','POST',assign,a));ok(call('/api/admin/student-id','POST',assign,a));no(call('/api/admin/student-id','POST',{uid:uid2,student_id:'edm-2027-001'},a));
 const students=ok(ops({scope:'students',q:'edm-2027-001'}));assert.equal(students.total,1);assert.equal(students.rows[0].id,uid);assert.equal(students.rows[0].student_id,'EDM-2027-001');assert(!('academic_records' in students.rows[0]));
 assert(ok(ops({scope:'students',q:'student@example.test'})).rows.some(x=>x.id===uid));
 const uni=initial.applications[0].country;assert(ok(ops({scope:'students',university:uni,q:'edm-2027-001'})).rows.some(x=>x.id===uid));
 assert(ok(ops({scope:'applications',university:uni,q:'edm-2027-001'})).rows.every(x=>x.country===uni&&x.uid===uid));
 const date=ctx.ops47Day_(initial.student.created_at);assert(ok(ops({scope:'students',q:'edm-2027-001',period:'day',anchor:date})).total===1);
 assert.equal(ok(ops({scope:'students',q:'edm-2027-001',period:'day',anchor:'2000-01-01'})).total,0);
 const doc=initial.detail.documents[0],day=ctx.ops47Day_(doc.uploaded_at);
 const docs=ok(ops({scope:'documents',q:'edm-2027-001',kind:doc.kind,period:'day',anchor:day}));assert.equal(docs.total,1);assert(!('file_id' in docs.rows[0]));assert(!('ocr' in docs.rows[0]));assert.equal(docs.rows[0].uid,uid);
 assert.equal(ok(ops({scope:'documents',q:'edm-2027-001',kind:doc.kind,period:'day',anchor:'2000-01-01'})).total,0);
 assert.equal(ctx.ops47Day_('2026-12-31T18:29:59Z'),'2026-12-31');assert.equal(ctx.ops47Day_('2026-12-31T18:30:00Z'),'2027-01-01');
 assert.deepEqual(Array.from(ctx.ops47Period_('quarter','2026-12-25')),['2026-10-01','2027-01-01']);
 assert.deepEqual(Array.from(ctx.ops47Period_('month','2026-12-25')),['2026-12-01','2027-01-01']);
 assert.deepEqual(Array.from(ctx.ops47Period_('year','2026-12-25')),['2026-01-01','2027-01-01']);
 const lead=ok(ops({scope:'enquiries'})).rows[0],leadDay=ctx.ops47Day_(lead.created_at);
 for(const period of ['day','month','quarter','year'])assert(ok(ops({scope:'enquiries',period,anchor:leadDay})).rows.some(x=>x.id===lead.id));
 const staff={name:'Fixture Counsellor',email:'counsellor@example.test',mobile:'+91 9876543210'};
 no(call('/api/admin/counsellor','POST',staff,s2));const id=ok(call('/api/admin/counsellor','POST',staff,a)).id;
 assert.equal(ok(call('/api/admin/counsellor','POST',staff,a)).id,id);no(call('/api/admin/counsellor','POST',{...staff,name:'Duplicate'},a));
 no(call('/api/admin/allocation','POST',{uid,counsellor_id:id},s2));no(call('/api/admin/allocation','POST',{uid,counsellor_id:999999999},a));
 const before=ok(call('/api/student','GET',{},v25s)).plan;ok(call('/api/admin/allocation','POST',{uid,counsellor_id:id},a));
 const after=ok(call('/api/student','GET',{},v25s)).plan;assert.equal(after.counsellor,staff.name);assert.equal(after.next_step,before.next_step);assert.deepEqual(after.journey,before.journey);
 assert.equal(ok(ops({scope:'detail',uid})).student.counsellor_id,id);assert.equal(ok(ops({scope:'counsellors',status:'active',q:staff.email})).rows[0].allocated,1);
 no(call('/api/admin/plan','POST',{uid,counsellor:'Wrong',next_step:'Other',deadline:''},a));ok(call('/api/admin/counsellor','POST',{id,active:false},a));no(call('/api/admin/allocation','POST',{uid:uid2,counsellor_id:id},a));assert.equal(ok(ops({scope:'detail',uid})).student.counsellor,staff.name);
 ok(call('/api/admin/counsellor','POST',{id,active:true},a));ok(call('/api/admin/allocation','POST',{uid,counsellor_id:''},a));assert.equal(ok(call('/api/student','GET',{},v25s)).plan.counsellor,'');
 assert(!('student_id' in ok(call('/api/me','GET',{},v25s))));
 const overview=ok(ops({scope:'overview'}));assert(overview.metrics.length>=25);for(const m of overview.metrics){const view=ok(ops({scope:m.scope,status:m.status,limit:3}));assert.equal(view.total,m.count,m.label);assert(view.rows.length<=3,m.label);}
 const activity=ok(ops({scope:'activity',q:'Student ID assigned'}));assert(activity.rows.length&&activity.rows.every(x=>x.at&&x.record.includes('Student ID assigned')));
 const items=ok(ops({scope:'students',limit:2})),next=ok(ops({scope:'students',limit:2,page:2}));assert(items.total>2&&items.rows.length===2&&next.page===2);assert(!next.rows.some(x=>items.rows.some(y=>y.id===x.id)));
 const originalTables=JSON.stringify([...tables.entries()].filter(([k])=>!['StudentOps','Counsellors'].includes(k)).map(([k,v])=>[k,v.rows]));
 tables.delete('StudentOps');tables.delete('Counsellors');assert.equal(ctx.upgradeV47().schemaChanged,true);assert.equal(tables.get('StudentOps').rows[0].at(-1),'updated_at');assert.equal(tables.get('Counsellors').rows[0].at(-1),'updated_at');assert.equal(JSON.stringify([...tables.entries()].filter(([k])=>!['StudentOps','Counsellors'].includes(k)).map(([k,v])=>[k,v.rows])),originalTables);
 assert.equal(ctx.upgradeV47().schemaChanged,false);
 console.log('PASS: V47 all dashboard drilldowns reconcile, IST period boundaries, per-student/university/document filters, pagination, unique IDs, admin-only routes, counsellor allocation, preserved student plan, audit timestamps, additive migration.');
}

// V56 candidate + administrator + public website integration using the actual single-file backend.
{
 const newSheets=['InternshipProfiles','InternshipPosts','InternshipApplications','InternshipEnquiries'];
 const beforeMigration=JSON.stringify([...tables.entries()].filter(([k])=>!newSheets.includes(k)).map(([k,v])=>[k,v.rows]));
 for(const name of newSheets)tables.delete(name);
 assert.equal(ctx.checkInternshipsV56().ok,false);
 assert.equal(ctx.upgradeV56().schemaChanged,true);
 assert.equal(JSON.stringify([...tables.entries()].filter(([k])=>!newSheets.includes(k)).map(([k,v])=>[k,v.rows])),beforeMigration);
 const p='/api/internships/',admin=(path,method='GET',data={})=>call(p+'admin/'+path,method,data,a);
 assert.equal(ctx.checkInternshipsV56().ok,true);
 assert.equal(call('/api/health').data.internshipsReady,true);
 const legacyId=ok(call('/api/me','GET',{},created)).id;
 ageOtp(newEmail);
 const candidate=ok(complete(newEmail,'candidate-register')).token;
 const uid=ok(call(p+'me','GET',{},candidate)).id;
 assert.notEqual(uid,legacyId);
 assert.equal(ok(call('/api/me','GET',{},created)).role,'student');
 no(call('/api/workspace/bootstrap','GET',{},candidate));no(call('/api/admin','GET',{},candidate));no(call(p+'me','GET',{},created));no(call(p+'admin/templates','GET',{},candidate));no(call(p+'admin/jobs'));
 const cat=ok(admin('templates'));assert(cat.roles.length>90);assert.deepEqual(Object.keys(ok(call(p+'catalogue'))),['sectors']);
 const tpl=cat.roles.find(r=>r.id!=='custom'),id='j'+crypto.randomUUID().replaceAll('-','');
 const fields={id,expectedRevision:0,roleId:tpl.id,sector:tpl.sector,title:'Fictional QA internship',description:'Training and supervised practice',responsibilities:'Test and document results',eligibility:'Current students',location:'India',mode:'Remote',duration:'8 weeks',compensation:'As agreed',deadline:'',status:'Draft'};
 assert.equal(ok(admin('jobs','POST',fields)).revision,1);assert.equal(ok(call(p+'jobs')).length,0);no(call(p+'job?id='+id));
 no(admin('jobs','POST',{...fields,expectedRevision:1,status:'Published'}));
 const pub=ok(admin('jobs','POST',{...fields,expectedRevision:1,status:'Published',confirmed:true}));assert.equal(pub.revision,2);
 assert.equal(ok(call(p+'jobs'))[0].id,id);const detail=ok(call(p+'job?id='+id));assert.equal(detail.title,fields.title);assert(!('roleId' in detail));
 no(admin('jobs','POST',{...fields,expectedRevision:1,status:'Published',confirmed:true}));
 const profile={name:'Fictional Candidate',phone:'+91 9999999999',city:'Test City',education:'Undergraduate',institution:'Test Institution',specialization:'Computing',graduationYear:'2027',availability:'2027-01-01',mode:'Any',skills:'Testing and documentation',experience:''};
 const req={jobId:id,jobRevision:2,motivation:'I want supervised experience and practice.',availability:'2027-01-01',consent:true};
 no(call(p+'applications','POST',req,candidate));assert.equal(ok(call(p+'profile','POST',profile,candidate)).profile.name,profile.name);
 const first=ok(call(p+'applications','POST',req,candidate));assert.equal(first.duplicate,false);const application=first.application;
 const again=ok(call(p+'applications','POST',req,candidate));assert.equal(again.duplicate,true);assert.equal(again.application.id,application.id);
 const all=ok(admin('applications'));assert.equal(all[0].candidate.id,uid);assert.equal(all[0].candidate.profile.name,profile.name);
 no(call(p+'admin/status','POST',{id:application.id,expectedStatus:'Submitted',status:'Under review'},candidate));
 const changed=ok(admin('status','POST',{id:application.id,expectedStatus:'Submitted',status:'Under review',note:'In review'}));assert.equal(changed.status,'Under review');
 assert.equal(ok(call(p+'bootstrap','GET',{},candidate)).applications[0].status,'Under review');
 no(admin('status','POST',{id:application.id,expectedStatus:'Submitted',status:'Shortlisted'}));
 ageOtp('other-candidate@example.test');const other=ok(complete('other-candidate@example.test','candidate-register')).token;
 assert.equal(ok(call(p+'applications','GET',{},other)).length,0);no(call(p+'withdraw','POST',{id:application.id},other));
 const second='j'+crypto.randomUUID().replaceAll('-','');ok(admin('jobs','POST',{...fields,id:second,status:'Published',confirmed:true}));
 assert.equal(ok(call(p+'jobs')).length,2);
 ok(admin('jobs','POST',{...fields,expectedRevision:2,status:'Published',confirmed:true,title:'Updated fictional title'}));
 assert.equal(ok(call(p+'job?id='+id)).title,'Updated fictional title');no(call(p+'applications','POST',req,other));
 ok(admin('jobs','POST',{...fields,expectedRevision:3,status:'Closed'}));no(call(p+'job?id='+id));assert.equal(ok(call(p+'jobs')).length,1);no(call(p+'applications','POST',{...req,jobRevision:4},other));
 assert.equal(ok(call(p+'applications','GET',{},candidate))[0].jobTitle,fields.title);
 const lead={requestId:crypto.randomUUID(),name:'Fictional enquiry',email:'int-enquiry@example.test',phone:'+91 9999999998',education:'Undergraduate',industry:'Any',message:'Internship guidance requested.',consent:true};
 no(call(p+'enquiry','POST',{...lead,consent:false}));ok(call(p+'enquiry','POST',lead));assert.equal(ok(call(p+'enquiry','POST',lead)).duplicate,true);
 const leads=ok(admin('enquiries'));assert.equal(leads.length,1);ok(admin('enquiry-status','POST',{id:leads[0].id,expectedStatus:'New',status:'Contacted'}));assert.equal(ok(admin('enquiries'))[0].status,'Contacted');
 const boot=ok(admin('bootstrap'));assert(boot.candidates.some(c=>c.id===uid));assert.equal(boot.jobs.length,1);
 assert.equal(ctx.upgradeV56().schemaChanged,false);
 console.log('PASS: V56 shared OTP and distinct identities, admin-only role templates, draft/public/edit/close propagation, revision guard, profile, duplicate-safe candidate applications, cross-user isolation, status history, enquiry idempotency, additive readiness.');
}
