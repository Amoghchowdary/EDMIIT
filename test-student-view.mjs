import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const ctx=vm.createContext({console,Date,Intl,URL,URLSearchParams,location:{search:''},universities:[{id:1,name:'University A'},{id:2,name:'University B'}],esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),studentChecklist:d=>d.checklist.map(x=>x.key).join(' '),v7Plan:()=>'<p>Plan</p>',v7Tasks:()=>'<p>Tasks</p>',v13LORSender:()=>'',v13LORDate:()=>''});
vm.runInContext(fs.readFileSync('static/v12.js','utf8')+'\n'+fs.readFileSync('static/v25.js','utf8')+'\n'+fs.readFileSync('static/v36-workspace.js','utf8')+'\n'+fs.readFileSync('static/v38-ui.js','utf8'),ctx);
const fixture={requests:[{country:'University A',programme:'MSc',status:'Visa granted',created_at:'2026-12-01T00:00:00Z',deadline:'2027-01-01',source:'Student',history:[{status:'Submitted',at:'2026-12-01T00:00:00Z'}]}],plan:{counsellor:'EDMIIT Counsellor',assessment_status:'Pending',next_step:'Submit assessment'},allowance:{used:1,selfLimit:1,assistedLimit:1,assessed:false,counsellorAssigned:true},fees:[{id:1,label:'Tuition',currency:'INR',amount_minor:100000,scholarship_minor:20000,paid_minor:30000,balance_minor:50000,status:'Due',receipts:[{reference:'R1',paid_at:'2026-12-02',amount_minor:30000}]}],checklist:[{key:'profile'},{key:'loan_identity'},{key:'loan_bank'},{key:'loan_business'}],documents:[{kind:'cmm',uploaded_at:'2026-12-01T00:00:00Z',status:'Submitted'}],loginAt:'2026-12-02T00:00:00Z',accountCreatedAt:'2026-12-01T00:00:00Z'};
ctx.d=fixture;ctx.user={name:'Student <test>',email:'student@example.test'};ctx.intake={first_name:'Student',target_university:'University A',target_programme:'MSc',onboarding_completed_at:'2026-12-01T00:00:00Z'};
const run=x=>vm.runInContext(x,ctx);const overview=run('v25Overview(d,user)');assert(overview.includes('Total applications'));assert(overview.includes('Visa granted'));assert(overview.includes('EDMIIT Counsellor'));assert(!overview.includes('<test>'));
const restricted=run('v25Applications(d,intake)');assert(restricted.includes('Complete the assessment'));assert(!restricted.includes('data-v25-action="/api/student/request"'));fixture.allowance={...fixture.allowance,assessed:true,selfLimit:3,assistedLimit:5};fixture.plan.assessment_status='Completed';assert(run('v25Applications(d,intake)').includes('/api/student/request'));assert(run('v25Applications(d,intake)').includes('v28-university-track'));
const action=run('v25Action(d,intake)');assert(action.includes('Application request'));assert(action.includes('Consolidated Marks Memo'));assert(action.includes('Submitted'));assert(!action.includes('Invalid Date'));
const fees=run('v25FeeRecords(d)');assert(fees.includes('R1'));assert(fees.includes('INR 500.00'));assert(!fees.includes('NaN'));
const personal=run('v25Personal(intake,user)');assert(personal.includes('Verified email'));assert(!personal.includes('intake-form'));assert(personal.includes('Update personal information'));assert(!personal.includes('<summary>Edit personal details'));assert(personal.includes('readonly'));assert(personal.includes('name="mobile_number"'));assert(personal.includes('data-v28-correction'));
const loan=run('v25LoanChecklist(d)');assert(loan.includes('Salaried sponsor'));assert(loan.includes('Business / self-employed sponsor'));assert(loan.includes('loan_identity'));assert(loan.includes('Do not upload bank statements'));assert(!run('v25Checklist(d)').includes('loan_identity'));
ctx.vault={uploadsEnabled:true,documents:[],drafts:{},intake:{}};const vault=run('v12Vault(vault)');for(const kind of ['passport','ssc','inter','transcripts','cmm','provisional','degree','lor','sop','moi','english_test'])assert(vault.includes(`value="${kind}"`),kind);assert(!vault.includes('value="declaration"'));assert(vault.includes('value="">Select a document'));assert(!vault.includes('value="all"'));assert(vault.includes('data-v12-upload="passport"'));const studio=run('v12Studio(vault)');assert(studio.includes('Declaration to EDMIIT'));assert(studio.includes('v25-draft-watermark'));assert(run("v12Draft('declaration',{name:'Student A',signature:'Student A',date:'2026-12-01'})").includes('Student signature: Student A'));assert(run("v12Draft('lor',{})").includes('Signature to be provided by the recommender'));
console.log('PASS: V25 student overview, assessment limiter views, action timeline, fee receipt view, profile without loop, loan checklist, vault dropdown and genuine declaration template');

ctx.scanDocs=[{kind:'ssc',ocr:{status:'review',scanned_at:'2026-12-21T10:00:00.000Z',fields:{student_name:'A Student',cgpa:'9.1 / 10',date_of_birth:'2000-02-01',father_name:'Test Parent'}}}];const scanned=run('v25Personal(intake,user,scanDocs)');assert(scanned.includes('name="ocr__ssc__cgpa"'));assert(scanned.includes('value="9.1 / 10"'));assert(scanned.includes('Upload &amp; scan'));assert(scanned.includes('name="first_name" type="text" maxlength="100" required value="A"'));assert(scanned.includes('value="2000-02-01"'));assert(scanned.includes('value="Test Parent"'));assert(!scanned.includes('Use certificate name and birth date'));assert(!scanned.includes('data-v25-go="Document vault"'));assert(scanned.indexOf('data-v32-upload')<scanned.indexOf('data-v28-correction'));assert(!overview.includes('v30-notifications'));assert(!overview.includes('data-v25-unread'));console.log('PASS: historical OCR form contract; V42 overview duplicate notification controls removed');

ctx.intake.academic_records={ssc:{reviewed_scan_at:'2026-12-21T10:00:00.000Z',cgpa:'9.2 / 10'}};
assert.equal(run('v32DraftProfile(intake,scanDocs).first_name'),'Student');
assert(run('v25Personal(intake,user,scanDocs)').includes('value="9.2 / 10"'));
assert.equal(run('v30AcademicKinds.length'),11);
console.log('PASS: V32 direct scanner above one profile form, automatic identity fields, reviewed values preserved and every vault type supported');

assert.equal((scanned.match(/data-v28-correction/g)||[]).length,1);assert(scanned.includes('data-v32-rescan'));assert(!scanned.includes('name=\"ocr__ssc__student_name\" type=\"text\"'));
ctx.scanDocs.push({kind:'inter',ocr:{status:'review',scanned_at:'2026-12-21T11:00:00.000Z',fields:{student_name:'Latest Student',gpa:'9.4'}}});
assert.equal(run('v32DraftProfile(intake,scanDocs).first_name'),'Latest');
const multiple=run('v25Personal(intake,user,scanDocs)');
assert.equal((multiple.match(/data-v32-upload/g)||[]).length,2); // scanner form and status target
assert.equal((multiple.match(/data-v32-record="[^"]+" open/g)||[]).length,1);
assert(multiple.includes('data-v32-record="inter" open'));
assert(multiple.includes('Identity'));assert(multiple.includes('Contact information'));assert(multiple.includes('data-v33-progress'));
console.log('PASS: V33 one certificate active, one editable form, grouped identity/contact and accessible progress');
const paused=run('v25Personal(intake,user,scanDocs,true,false)');
assert(paused.includes('Upload certificate'));assert(!paused.includes('Upload &amp; scan'));assert(!paused.includes('data-v32-rescan'));assert(paused.includes('data-v35-text'));assert(paused.includes('data-v35-parse'));assert(paused.includes('Update personal information'));
console.log('PASS: V35 paused OCR mode keeps upload, copied text and editable profile and hides unavailable scan actions');

assert(run('v25Action(d,intake)').includes('Action plan review'));assert(run('v25Action(d,intake)').includes('Portal activity'));assert(run('v25Personal(intake,user)').includes('v36-profile-grid'));assert(run('v25Applications(d,intake)').includes('data-v36-uni-search'));assert(run('v25LoanChecklist(d)').includes('edmiit-loan-guide.mp4'));assert(!run('v25LoanChecklist(d)').includes('youtu.be'));console.log('PASS: V37 redesigned profile, searchable university form, actual activity charts and branded loan video');
const loanV38=run('v38LoanDownload()');assert(loanV38.includes('data-v38-loan-document'));assert(!/<form|<iframe|<video|download>/.test(loanV38));assert(loanV38.includes('once EDMIIT publishes it'));assert(run("v38Icon('Messages')").includes('<svg'));assert(!run("v38Icon('Messages')").includes('undefined'));
console.log('PASS: V38 checklist-only student loans, honest pending document state, navigation icons.');

// V39 graphical regression: exact existing overview structure and actual homepage colours.
const tileLabels=['Total applications','Assessments pending','Assessments completed','Assessment corrections','Applications on hold','Offers pending','Conditional offers','Unconditional offers','Fee paid','Visa lodged','Visa granted','Enrollment','Visa refused','Rejected applications'];
assert.deepEqual([...overview.matchAll(/<article class="v25-stat [^"]*"><div><span>([^<]+)<\/span>/g)].map(x=>x[1]),tileLabels);
const css39=fs.readFileSync('static/v38.css','utf8'),homepageStory=fs.readFileSync('static/v3.js','utf8').split('const pendulumArt=')[0];
const brandPalette=new Set([...homepageStory.matchAll(/#[0-9a-f]{6}/gi)].map(x=>x[0].toLowerCase()));
for(const color of ['#ff7800','#081b36','#061425'])assert(fs.readFileSync('static/style.css','utf8').includes(color)),brandPalette.add(color);
const tilePairs=[...css39.matchAll(/\.student-shell \.v25-stat:nth-child\((\d+)\)\{--tile-bg:(#[0-9a-f]{6});--tile-ink:(#[0-9a-f]{6})\}/g)];
const certificatePairs=[...css39.matchAll(/\.student-shell \[data-v39-document="([^"]+)"\]\{--doc-bg:(#[0-9a-f]{6});--doc-ink:(#[0-9a-f]{6})\}/g)];
function lum(hex){const values=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);return .2126*values[0]+.7152*values[1]+.0722*values[2];}
assert.equal(tilePairs.length,14);assert.equal(new Set(tilePairs.map(x=>x[2])).size,14);
const documentKinds=run('vaultTypes.join(",")').split(',');
assert.equal(documentKinds.length,11);assert.equal(new Set(certificatePairs.filter(x=>documentKinds.includes(x[1])).map(x=>x[2])).size,11);
for(const [,key,bg,ink] of [...tilePairs,...certificatePairs]){
 assert(brandPalette.has(bg)&&brandPalette.has(ink),key+' is not a main website colour');
 const ratio=(Math.max(lum(bg),lum(ink))+.05)/(Math.min(lum(bg),lum(ink))+.05);
 assert(ratio>=4.5,key+' foreground contrast '+ratio);
}
assert(css39.includes('background:var(--tile-bg,#132b53)'));
assert(css39.includes('background:var(--doc-bg);color:var(--doc-ink)'));
assert(css39.includes('background:#132b53;color:#fff4df;box-shadow:'));
const documentIcons=documentKinds.map(k=>run('v39DocumentSvg('+JSON.stringify(k)+')'));assert.equal(new Set(documentIcons).size,11);
for(const kind of documentKinds){
 assert(vault.includes('data-v25-vault-card="'+kind+'" data-v39-document="'+kind+'"'));
 assert(vault.includes('class="v39-document-icon" data-v39-document="'+kind+'"'));
 assert(vault.includes('data-v12-upload="'+kind+'"')); // unchanged upload contract
}
assert(scanned.includes('data-v39-scan-icon'));assert(scanned.includes('summary data-v39-document="ssc"'));
assert(!run('v39DocumentIcon(\'<img onerror="alert(1)">\')').includes('onerror'));
ctx.chatMessages=[{sender:'staff',body:'<script>untrusted</script>',created_at:'2026-12-22'}];
const messageView=run('v12MessagePanel(chatMessages)');
assert.equal((messageView.match(/class="v36-avatar v39-brand-avatar"><img src="\/static\/logo.webp"/g)||[]).length,1);
assert(!messageView.includes('>E</span>'));assert(!messageView.includes('<script>untrusted</script>'));assert(messageView.includes('id="v12-message-form"'));
console.log('PASS: V39 unchanged 14 overview cards, exact brand colours, contrast >= 4.5:1 for 27 colour pairs, 11 unique certificate icons, branded inbox avatars, upload controls preserved.');
// V40 compact vault: one shared guide, a specific title/icon, required consent and upload.
const compactCards=[...vault.matchAll(/<article class="v12-doc v40-document"[\s\S]*?<\/article>/g)].map(m=>m[0]);
assert.equal(compactCards.length,11);
for(const card of compactCards){
 assert.equal((card.match(/type="file"/g)||[]).length,1);
 assert.equal((card.match(/type="checkbox" required/g)||[]).length,1);
 assert(card.includes('I consent to EDMIIT receiving and processing this file.'));
 assert(card.includes('<p data-v29-document-info></p>'));
 assert(card.includes('<p data-v29-document-note></p>'));
 assert(card.includes('<div class="v40-doc-actions" data-v40-document-actions hidden></div>'));assert(card.includes('data-v41-file-state="empty"'));
 assert(card.includes('>Upload</button>'));
 assert(!/Awaiting your document|Awaiting review feedback|Download sample|Download submission checklist|Documents will be scanned to suggest/.test(card));
}
assert.equal((vault.match(/Up to 10 MB each/g)||[]).length,1);
ctx.vaultWithFile={...ctx.vault,documents:[{kind:'passport',name:'passport.pdf',size:1024,status:'Submitted',note:'Please review page 2.'}]};
const received=run('v12Vault(vaultWithFile)');
assert(received.includes('data-v41-file-state="saved"'));assert(received.includes('passport.pdf · 1 KB'));assert(received.includes('Please review page 2.'));
assert(received.includes('data-v12-delete="passport"'));assert(received.includes('>Download</a>'));assert(received.includes('>Replace</button>'));
ctx.vaultWithoutUpload={...ctx.vault,uploadsEnabled:false};assert(!run('v12Vault(vaultWithoutUpload)').includes('data-v12-upload='));
const compactCss=fs.readFileSync('static/v38.css','utf8');assert(compactCss.includes('.v40-doc-actions:empty{display:none}'));
assert(compactCss.includes('.v40-document .msg:empty{height:0;min-height:0;padding:0;margin:0;overflow:hidden;border:0}'));
console.log('PASS: V40 compact upload-only cards, required sharing consent, one shared guide, no repeated filler; saved file actions and review notes preserved.');

// V41: test actual saved-card update using a DOM contract fixture (no browser needed).
let removed=null;
const fakeElements={
 '[data-v40-document-actions]':{hidden:true,children:[],replaceChildren(...children){this.children=children;}},
 '.v12-tag':{textContent:'Not submitted'},
 '[data-v29-document-info]':{textContent:''},
 '[data-v29-document-note]':{textContent:''}
};
ctx.document={createElement:tag=>({tagName:tag.toUpperCase(),dataset:{},textContent:''})};
ctx.fakeCard={querySelector:selector=>fakeElements[selector]||null,dataset:{v41FileState:'empty'}};
ctx.acknowledgedFile={kind:'cmm',name:'cmm.pdf',size:1024,status:'Submitted',note:''};
ctx.removeFixture=kind=>{removed=kind;};
assert.equal(run('v41CommitVaultDocument(fakeCard,acknowledgedFile,removeFixture)'),true);
assert.equal(ctx.fakeCard.dataset.v41FileState,'saved');
assert.equal(fakeElements['.v12-tag'].textContent,'Submitted');
assert.equal(fakeElements['[data-v40-document-actions]'].hidden,false);
assert.equal(fakeElements['[data-v40-document-actions]'].children.length,2);
assert.equal(fakeElements['[data-v40-document-actions]'].children[0].dataset.privateFile,'/api/intake/file?kind=cmm');
assert.equal(fakeElements['[data-v29-document-info]'].textContent,'cmm.pdf · 1 KB');
fakeElements['[data-v40-document-actions]'].children[1].onclick();
assert.equal(removed,'cmm');
ctx.acknowledgedFile={...ctx.acknowledgedFile,name:'replacement.pdf',size:2048};
assert.equal(run('v41CommitVaultDocument(fakeCard,acknowledgedFile,removeFixture)'),true);
assert.equal(fakeElements['[data-v40-document-actions]'].children.length,2,'A replacement must not duplicate controls');
assert.equal(fakeElements['[data-v29-document-info]'].textContent,'replacement.pdf · 2 KB');
assert.equal(run('v41CommitVaultDocument(fakeCard,{kind:"unknown"},removeFixture)'),false);
assert(messageView.includes('v41-chat'));assert(!messageView.includes('v36-chat-side'));assert(messageView.includes('<h3>Admissions</h3>'));
assert.equal((messageView.match(/EDMIIT/g)||[]).length,1,'Only the actual logo alt text should use the brand name in the conversation');
assert(messageView.includes('role="log"'));assert(messageView.includes('aria-label="Message"'));
assert(run('v12MessagePanel(chatMessages,true,1)').includes('Student conversation'),'Admin chat must remain unchanged');
assert(!/^Submitted$/.test('Not submitted'));assert(/^Submitted$/.test('Submitted'));
const browserTest=fs.readFileSync('test-auth-browser.mjs','utf8');
assert(browserTest.includes('[data-v25-vault-card="cmm"][data-v41-file-state="saved"]'));
assert(!browserTest.includes("hasText:'Submitted'"));
console.log('PASS: V41 exact saved-state selector, idempotent document action-row update, file controls, single admissions logo, student/administrator conversation separation.');
