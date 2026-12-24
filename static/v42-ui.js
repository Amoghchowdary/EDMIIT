/* V42 | Student navigation, one canonical profile, and private conversation attachments. */
function v42Symbol(name){
 const paths={menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',clip:'<path d="m8 13 6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l9-9a2 2 0 0 1 3 3l-8 8"/>',camera:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="m8 6 2-3h4l2 3"/><circle cx="12" cy="13" r="3"/>',exit:'<path d="M10 4H4v16h6M9 12h12m-4-4 4 4-4 4"/>',home:'<path d="m3 11 9-8 9 8v10H3zM9 21v-8h6v8"/>'};
 return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.menu)+'</svg>';
}
function v42Topbar(user){return `<a href="/" class="v38-top-brand" aria-label="EDMIIT home">${logo}</a><strong class="v27-welcome">Welcome, ${esc(user.name)}</strong><div class="v42-header-actions"><details class="v30-notifications v42-bell"><summary aria-label="Notifications" title="Notifications">${v42Symbol('bell')}<span class="v42-header-label">Notifications</span><span class="v30-count" data-v30-bell-count hidden></span></summary><div class="v30-notification-panel"><strong>Notifications</strong><p data-v30-notification-text>You’re all caught up.</p><button class="btn outline" data-v25-go="Messages" type="button">Open messages</button></div></details><button class="v38-inbox" type="button" data-v25-go="Messages" aria-label="Open messages" title="Messages">${v38Icon('Messages')}<span class="v42-header-label">Messages</span><span class="v30-count" data-v25-unread hidden></span></button></div><span class="v26-sr" data-v26-announcement role="status" aria-live="polite"></span>`;}
function v42SideProfile(user){return `<div class="v42-sidebar-tools"><button type="button" data-v42-toggle aria-label="Collapse sidebar" aria-expanded="true" title="Toggle sidebar">${v42Symbol('menu')}</button><details class="v42-photo-menu"><summary title="Profile photo" aria-label="Profile photo"><span class="v42-avatar"><span data-v42-initials>${esc(String(user.name||'Student').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())}</span><img alt="Your profile photo" data-v42-photo hidden></span><span class="v42-camera">${v42Symbol('camera')}</span></summary><div class="v42-photo-panel"><strong>Profile photo</strong><label class="field">Choose JPG or PNG<input type="file" data-v42-photo-input accept="image/jpeg,image/png"></label><label class="v42-photo-consent"><input type="checkbox" data-v42-photo-consent> Save my photo privately to my account.</label><button type="button" class="btn" data-v42-photo-save>Save photo</button><button type="button" class="btn outline" data-v42-photo-remove>Remove photo</button><p role="status" data-v42-photo-status></p></div></details><span class="v42-side-name">${esc(user.name)}</span></div>`;}
function v42ReadBase64(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('Unable to open this file.'));reader.readAsDataURL(file);});}
function v42BindShell(shell,initial,user){
 const toggle=shell.querySelector('[data-v42-toggle]'),menu=shell.querySelector('.v42-photo-menu'),image=menu.querySelector('[data-v42-photo]'),initials=menu.querySelector('[data-v42-initials]'),input=menu.querySelector('[data-v42-photo-input]'),consent=menu.querySelector('[data-v42-photo-consent]'),save=menu.querySelector('[data-v42-photo-save]'),remove=menu.querySelector('[data-v42-photo-remove]'),status=menu.querySelector('[data-v42-photo-status]');
 const mq=matchMedia('(max-width: 900px)');let collapsed=mq.matches;
 const setCollapsed=value=>{collapsed=value;shell.classList.toggle('v42-collapsed',value);toggle.setAttribute('aria-expanded',String(!value));toggle.setAttribute('aria-label',value?'Expand sidebar':'Collapse sidebar');};
 setCollapsed(collapsed);toggle.onclick=()=>setCollapsed(!collapsed);
 mq.addEventListener?.('change',e=>setCollapsed(e.matches));
 shell.querySelectorAll('[data-tab]').forEach(b=>{b.title=b.dataset.tab;b.setAttribute('aria-label',b.dataset.tab);b.addEventListener('click',()=>{if(mq.matches)setCollapsed(true);});});
 const bell=shell.querySelector('.v42-bell');shell.addEventListener('click',e=>{if(e.target.closest('[data-v25-go]'))bell.open=false;});
 const imgSet=(content,mime)=>{if(!shell.isConnected)return;image.src='data:'+mime+';base64,'+content;image.hidden=false;initials.hidden=true;remove.disabled=false;};
 const empty=()=>{image.hidden=true;image.removeAttribute('src');initials.hidden=false;remove.disabled=true;};empty();
 let photoRevision=0;if(initial?.profile_photo)void api('/api/intake/photo').then(r=>{if(photoRevision===0)imgSet(r.content,r.mime);}).catch(()=>{if(shell.isConnected)status.textContent='Photo could not be loaded.';});
 let busy=false;
 save.onclick=async()=>{if(busy)return;const file=input.files[0];if(!file||!consent.checked||!['image/jpeg','image/png'].includes(file.type)||file.size>2*1024*1024){status.textContent='Choose a JPG or PNG up to 2 MB and confirm consent.';return;}busy=true;photoRevision++;save.disabled=remove.disabled=true;status.textContent='Saving photo…';try{const content=await v42ReadBase64(file);await api('/api/intake/photo','POST',{content,consent:'yes'});imgSet(content,file.type);input.value='';consent.checked=false;initial.profile_photo=true;status.textContent='Photo saved.';}catch(e){status.textContent=e.message;}finally{busy=false;save.disabled=false;remove.disabled=image.hidden;}};
 remove.onclick=async()=>{if(busy||!confirm('Remove your profile photo?'))return;busy=true;photoRevision++;save.disabled=remove.disabled=true;try{await api('/api/intake/photo','POST',{remove:true});empty();initial.profile_photo=false;status.textContent='Photo removed.';}catch(e){status.textContent=e.message;}finally{busy=false;save.disabled=false;remove.disabled=image.hidden;}};
}
// One visible set of academic fields. Legacy OCR records remain in storage for provenance.
const v42Groups={
 profile_degree:{title:'Degree',fields:[['highest','Highest education qualification',['Class 10','Class 12','Diploma','Bachelor’s degree','Master’s degree','Doctorate','Other']],['gap','Gap in studies (years)',Array.from({length:21},(_,i)=>String(i))],['years','Years of education',Array.from({length:25},(_,i)=>String(i+1))],['type','Degree type',['BTech','BE','BSc','BA','BCom','BBA','BCA','MBBS','BPharm','BArch','LLB','BDes','BEd','MTech','ME','MSc','MA','MCom','MBA','MCA','PhD','Other']],['specialisation','Degree specialisation','specialisation'],['scheme','Grading scheme',['CGPA','GPA','Percentage','Marks','Letter grade','Other']],['grades','Grades','grades'],['graduation_year','Graduation year','year'],['backlogs','Do you have backlogs?',['Yes','No']],['backlog_count','Number of backlogs',Array.from({length:31},(_,i)=>String(i))],['accreditation','NAAC accreditation',['A++','A+','A','B++','B+','B','C','Not accredited','Not known']],['university','University','text']]},
 profile_inter:{title:'Class 11 & 12',fields:[['stream','Stream',['Science','Commerce','Arts / Humanities','Vocational','Other']],['scheme','Grading scheme',['CGPA','GPA','Percentage','Marks','Letter grade','Other']],['grades','Grades','grades'],['board','Class 12 board','boards'],['english_grade','English grade','text'],['graduation_year','Graduation year','year']]},
 profile_ssc:{title:'Class 10',fields:[['scheme','Grading scheme',['CGPA','GPA','Percentage','Marks','Letter grade','Other']],['english_grade','English grade','text'],['grades','Total grade','grades'],['graduation_year','Graduation year','year']]},
 profile_test:{title:'Test information',fields:[['exam','Exam',['GRE','GMAT','TOEFL','IELTS','Duolingo','PTE','Other']],['score','Score','text']]},
 profile_work:{title:'Work information',fields:[['organisation','Organisation or company name','text'],['joining','Date of joining','date'],['exit','Date of exit','date'],['experience_years','Years of experience',Array.from({length:51},(_,i)=>String(i))],['experience_months','Months of experience',Array.from({length:12},(_,i)=>String(i))],['designation','Designation','text']]}
};
function v42OCRMap(kind,fields){
 const f=fields||{},groups={};
 if(kind==='passport'){
  const values={surname:f.passport_surname||f.last_name,given_names:f.passport_given_names||[f.first_name,f.middle_name].filter(Boolean).join(' '),date_of_birth:f.date_of_birth,place_of_issue:f.passport_place_of_issue,date_of_issue:f.passport_date_of_issue,date_of_expiry:f.passport_date_of_expiry};
  return {profile_passport:Object.fromEntries(Object.entries(values).filter(([,v])=>v))};
 }
 const group=kind==='ssc'?'profile_ssc':kind==='inter'?'profile_inter':['degree','transcripts','cmm','provisional'].includes(kind)?'profile_degree':kind==='english_test'?'profile_test':'';
 if(!group)return groups;
 const out={};groups[group]=out;
 const put=(key,value)=>{if(value!==undefined&&String(value).trim())out[key]=String(value).trim();};
 if(group==='profile_test'){const exam=String(f.test_name||'').match(/GRE|GMAT|TOEFL|IELTS|Duolingo|PTE/i);put('exam',exam?exam[0].toLowerCase()==='duolingo'?'Duolingo':exam[0].toUpperCase():f.test_name);put('score',f.test_score);return groups;}
 const scale=f.cgpa?['CGPA',f.cgpa]:f.gpa?['GPA',f.gpa]:f.percentage?['Percentage',f.percentage]:f.marks_obtained?['Marks',f.marks_obtained+(f.total_marks?' / '+f.total_marks:'')]:f.grade?['Letter grade',f.grade]:null;
 if(scale){put('scheme',scale[0]);put('grades',scale[1]);}
 put('graduation_year',f.year);
 if(group!=='profile_degree'){
  const english=f.english_grade||String(f.subject_results||'').match(/^English\s*[:|–-]?\s+([A-F][+0-9-]{0,3}|\d{1,3}(?:\.\d+)?)(?:\s|$)/im)?.[1];put('english_grade',english);
  if(group==='profile_inter'){put('board',f.board);put('stream',f.stream);}
 }else{
  put('university',f.institution||f.board);put('specialisation',f.specialisation);put('accreditation',f.accreditation);
  const q=String(f.qualification||'');
  const match=q.match(/\b(?:B\.?\s*Tech|B\.?\s*E\.?|B\.?\s*Sc|B\.?\s*Com|B\.?\s*A\.?|BBA|BCA|M\.?\s*Tech|M\.?\s*Sc|MBA|MCA|MBBS|PhD)\b/i);
  if(match){const aliases={btech:'BTech',be:'BE',bsc:'BSc',bcom:'BCom',ba:'BA',bba:'BBA',bca:'BCA',mtech:'MTech',msc:'MSc',mba:'MBA',mca:'MCA',mbbs:'MBBS',phd:'PhD'},t=aliases[match[0].replace(/[.\s]/g,'').toLowerCase()];put('type',t);put('highest',t==='PhD'?'Doctorate':t?.startsWith('M')&&t!=='MBBS'?'Master’s degree':'Bachelor’s degree');}
 }
 return groups;
}
function v42ProfileDraft(a,documents){
 const records={...(a.academic_records||{})},groups={},identity={...a};
 for(const kind of ['passport','ssc','inter','transcripts','cmm','provisional','degree','english_test'])for(const [group,values] of Object.entries(v42OCRMap(kind,records[kind])))groups[group]={...groups[group],...values};
 for(const group of [...Object.keys(v42Groups),'profile_passport'])groups[group]={...(groups[group]||{}),...(records[group]||{})};
 const priorQualification=String(a.last_qualification||'');
 if(!groups.profile_degree.highest&&/bachelor|undergrad/i.test(priorQualification))groups.profile_degree.highest='Bachelor’s degree';
 if(!groups.profile_degree.highest&&/master|postgrad/i.test(priorQualification))groups.profile_degree.highest='Master’s degree';
 if(groups.profile_degree.highest&&!groups.profile_degree.specialisation&&a.specialization)groups.profile_degree.specialisation=a.specialization;
 const pending=documents.filter(d=>d.ocr?.status==='review'&&d.ocr.scanned_at!==records[d.kind]?.reviewed_scan_at).sort((a,b)=>String(a.ocr.scanned_at||'').localeCompare(String(b.ocr.scanned_at||'')));
 for(const d of pending){Object.assign(identity,v32IdentityPatch(d.ocr.fields||{},d.kind));for(const [group,values] of Object.entries(v42OCRMap(d.kind,d.ocr.fields)))for(const [k,v] of Object.entries(values))if(!groups[group][k])groups[group][k]=v;records[d.kind]={...records[d.kind],...d.ocr.fields,reviewed_scan_at:d.ocr.scanned_at||''};}
 return {groups,records,identity};
}
function v42Options(values,current){const list=[...new Set([...values,...(current&&!values.includes(current)?[current]:[])])];return '<option value="">Select</option>'+list.map(x=>`<option value="${esc(x)}" ${String(x)===String(current)?'selected':''}>${esc(x)}</option>`).join('');}
function v42Field(group,[key,label,type],value=''){
 const name=group+'__'+key,v=esc(value||'');let control='';
 if(Array.isArray(type)||type==='year'){const options=type==='year'?Array.from({length:77},(_,i)=>String(new Date().getFullYear()+6-i)):type;control=`<select name="${name}">${v42Options(options,String(value||''))}</select>`;}
 else if(['specialisation','grades','boards'].includes(type)){control=`<input name="${name}" value="${v}" list="v42-list-${type}" maxlength="150" autocomplete="off">`;}
 else control=`<input name="${name}" value="${v}" type="${type==='date'?'date':'text'}" maxlength="150">`;
 return `<label class="field" ${key==='backlog_count'?'data-v42-backlog-count':''}>${esc(label)}${control}</label>`;
}
const v46PassportFields=[['surname','Surname','text'],['given_names','Given name(s)','text'],['date_of_birth','Date of birth','date'],['place_of_issue','Place of issue','text'],['date_of_issue','Date of issue','date'],['date_of_expiry','Date of expiry','date']];
function v46PassportPanel(d,draft){
 return `<div class="v46-passport"><div class="v46-passport-heading">${v39DocumentIcon('passport')}<h4>Passport details</h4></div><label class="field">Passport status<select name="passport_status">${v42Options(['Available','Not yet available'],d.passport_status||'Not yet available')}</select></label><div class="formgrid" data-v46-passport-fields>${v46PassportFields.map(f=>v42Field('profile_passport',f,draft.groups.profile_passport[f[0]])).join('')}<label class="field">Passport number<input name="passport_number" maxlength="20" value="${esc(d.passport_number||'')}" autocomplete="off"></label></div><small>Enter details exactly as printed on the passport.</small></div>`;
}
function v46SyncPassport(form){
 const available=form.elements.namedItem('passport_status')?.value==='Available',fields=form.querySelector('[data-v46-passport-fields]');if(!fields)return;
 fields.hidden=!available;fields.querySelectorAll('input').forEach(x=>x.disabled=!available);
}
function v42ProfileForm(a,user,documents,uid=null){
 const draft=v42ProfileDraft(a,documents),d=draft.identity;
 const fields=[['first_name','First name','text'],['middle_name','Middle name','text'],['last_name','Last name','text'],['date_of_birth','Date of birth','date'],['mobile_number','Mobile number','tel'],['nationality','Nationality','text']];
 const field=([k,l,t])=>`<label class="field">${l}<input name="${k}" type="${t}" maxlength="100" ${k==='middle_name'?'':'required'} value="${esc(d[k]||'')}"></label>`;
 const specialisations=['Civil engineering','Mechanical engineering','Computer science','Information technology','Electrical engineering','Electronics and communication','Data science','Business administration','Finance','Nursing','Pharmacy','Other'];
 const grades=['6.75','8.69','9.8',...Array.from({length:41},(_,i)=>String(i/4))];
 const boards=['Andhra Pradesh Board','Telangana Board','CBSE','ISC','State board','NIOS','Other'];
 const datalists=[['specialisation',specialisations],['grades',grades],['boards',boards]].map(([k,values])=>`<datalist id="v42-list-${k}">${[...new Set(values)].map(v=>`<option value="${esc(v)}"></option>`).join('')}</datalist>`).join('');
 return `<form data-v28-correction data-v42-profile ${uid?'data-uid="'+Number(uid)+'"':''}><div class="v42-profile-layout"><section class="v42-academic"><h3>Academic information</h3>${Object.entries(v42Groups).map(([group,definition])=>`<section class="panel v42-profile-section" data-v42-group="${group}"><h4>${definition.title}</h4><div class="formgrid">${definition.fields.map(f=>v42Field(group,f,draft.groups[group]?.[f[0]])).join('')}</div></section>`).join('')}</section><section class="panel v42-personal"><h3>Personal information</h3><div class="formgrid">${fields.map(field).join('')}<label class="field">Verified email<input readonly type="email" value="${esc(user.email||d.email||'')}"></label></div>${v46PassportPanel(d,draft)}</section></div>${datalists}<div class="v33-save v42-save"><button class="btn" type="submit">Update personal information</button><p class="msg" role="status"></p></div></form>`;
}
v25Personal=function(a,user,documents=[],uploadsEnabled=true,ocrEnabled=true){return v25Heading('Personal details','Keep your information up to date.')+v32Scanner(documents,uploadsEnabled,ocrEnabled)+v42ProfileForm(a,user,documents);};
function v42SetField(form,name,value){const field=form.elements.namedItem(name);if(!field||value===undefined||value===null)return false;if(field.tagName==='SELECT'&&!Array.from(field.options).some(o=>o.value===String(value)))field.add(new Option(String(value),String(value)));field.value=String(value);return true;}
function v42SyncBacklogs(form){const yes=form.elements.namedItem('profile_degree__backlogs')?.value==='Yes',label=form.querySelector('[data-v42-backlog-count]');if(label){label.hidden=!yes;const field=label.querySelector('select');field.disabled=!yes;if(!yes)field.value='';}}
function v42BindProfile(c,a,user,documents,ocrEnabled,done){
 const f=c.querySelector('[data-v42-profile]');if(!f)return;
 const state=v42ProfileDraft(a,documents),records=state.records;
 const save=f.querySelector('button[type=submit]'),msg=f.querySelector('.msg'),backlog=f.elements.namedItem('profile_degree__backlogs');backlog.onchange=()=>v42SyncBacklogs(f);v42SyncBacklogs(f);const passportStatus=f.elements.namedItem('passport_status');passportStatus.onchange=()=>v46SyncPassport(f);v46SyncPassport(f);
 const joining=f.elements.namedItem('profile_work__joining'),exit=f.elements.namedItem('profile_work__exit');
 const duration=()=>{if(!joining.value||!exit.value||exit.value<joining.value)return;const s=new Date(joining.value+'T00:00:00Z'),e=new Date(exit.value+'T00:00:00Z');let months=(e.getUTCFullYear()-s.getUTCFullYear())*12+e.getUTCMonth()-s.getUTCMonth()-(e.getUTCDate()<s.getUTCDate()?1:0);if(months>=0){v42SetField(f,'profile_work__experience_years',String(Math.floor(months/12)));v42SetField(f,'profile_work__experience_months',String(months%12));}};joining.onchange=exit.onchange=duration;
 f.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;save.disabled=true;msg.textContent='Saving…';try{const values=Object.fromEntries(new FormData(f));for(const group of [...Object.keys(v42Groups),'profile_passport']){records[group]={};for(const key of Object.keys(values)){if(!key.startsWith(group+'__'))continue;records[group][key.slice(group.length+2)]=values[key];delete values[key];}}values.academic_records=records;if(f.dataset.uid)values.uid=Number(f.dataset.uid);const r=await api('/api/intake/corrections','POST',values);await done(r);msg.textContent='Personal information updated.';}catch(e){msg.textContent=e.message;}finally{save.disabled=false;}};
 const upload=c.querySelector('[data-v32-upload]');if(!upload)return;
 const scan=upload.querySelector('button[type=submit]'),existing=c.querySelector('[data-v32-existing]'),rescan=c.querySelector('[data-v32-rescan]'),paste=c.querySelector('[data-v35-text]'),parse=c.querySelector('[data-v35-parse]'),progress=c.querySelector('[data-v33-progress]'),title=c.querySelector('[data-v33-title]'),status=c.querySelector('[data-v32-upload-status]'),icon=c.querySelector('[data-v39-scan-icon]');
 let busy=false;
 const feedback=(stage,heading,detail)=>{if(!f.isConnected)return;progress.hidden=false;progress.dataset.stage=stage;progress.setAttribute('aria-busy',String(['upload','prepare'].includes(stage)));title.textContent=heading;status.textContent=detail;};
 const syncIcon=()=>{const kind=upload.elements.kind.value||'ssc';icon.dataset.v39Document=kind;icon.innerHTML=v39DocumentSvg(kind);};
 const syncSaved=(kind)=>{if(!Array.from(existing.options).some(o=>o.value===kind))existing.add(new Option(docTypes[kind],kind));existing.value=kind;existing.closest('details').hidden=false;v44SyncScannerChoices(upload,documents);syncIcon();};
 upload.elements.kind.onchange=syncIcon;v44SyncScannerChoices(upload,documents);syncIcon();
 async function run(kind,file,text){
  if(busy)return;busy=true;scan.disabled=save.disabled=true;if(rescan)rescan.disabled=true;if(parse)parse.disabled=true;
  let saved=!file;
  const before=Object.fromEntries(new FormData(f));
  try{
   if(file){feedback('upload','Securing your certificate','Uploading your file securely.');const content=await v42ReadBase64(file);const r=await api('/api/intake/upload','POST',{kind,content,consent:'yes'});saved=true;documents=documents.filter(x=>x.kind!==kind).concat(r.document||{kind});if(!f.isConnected)return;upload.reset();syncSaved(kind);}
   const available=ocrEnabled||(typeof v36LocalAvailable==='function'&&v36LocalAvailable())||text!==undefined;
   if(!available){feedback('review','Certificate securely saved','Enter your details below, or use copied certificate text.');return;}
   feedback('prepare','Preparing your profile','Matching document text to your profile fields.');
   const r=text!==undefined?await api('/api/intake/ocr','POST',{kind,sourceText:text}):await v36PrepareDocument(kind,file,ocrEnabled,(page,total)=>feedback('prepare','Preparing your profile','Processing page '+page+' of '+total+' · File saved securely.'));
   if(!f.isConnected)return;
   if(r.ocr?.status!=='review'){feedback('retry','Certificate securely saved','No reliable fields were matched. Scan the saved certificate again or enter the details below.');return;}
   const fields=r.ocr.fields||{},identity=v32IdentityPatch(fields,kind);let count=0;
   const apply=(name,value)=>{const el=f.elements.namedItem(name);if(el&&el.value===String(before[name]??'')&&v42SetField(f,name,value))count++;};
   for(const [key,value] of Object.entries(identity))apply(key,value);
   for(const [group,values] of Object.entries(v42OCRMap(kind,fields)))for(const [key,value] of Object.entries(values))apply(group+'__'+key,value);
   records[kind]={...records[kind],...fields,reviewed_scan_at:r.ocr.scanned_at||''};
   v42SyncBacklogs(f);v46SyncPassport(f);if(paste)paste.value='';
   feedback('review',count?'Your details are ready to review':'Certificate securely saved',count+' profile '+(count===1?'field':'fields')+' matched. '+(r.ocr.partial?'Only '+r.ocr.pagesProcessed+' of '+r.ocr.totalPages+' pages were processed. ':'')+'Review the values below and save.');
  }catch(e){
   if(!saved&&file){
    // Reconcile a timeout, stale tab or duplicate submission without scanning
    // the browser-selected bytes as though they were the accepted original.
    try{const latest=await api('/api/intake');const accepted=latest.documents.find(x=>x.kind===kind);if(accepted){documents=latest.documents;if(f.isConnected){upload.reset();syncSaved(kind);feedback('review','Document already submitted','This submission is locked. Scan the saved certificate below or contact EDMIIT.');}return;}}catch(_){}
    if(e.code==='DOCUMENT_LOCKED'){documents=documents.concat({kind});if(f.isConnected){upload.reset();v44SyncScannerChoices(upload,documents);syncIcon();feedback('review','Document already submitted','This submission is locked. Reopen Personal details to view the saved certificate.');}return;}
   }
   feedback('retry',saved?'Certificate securely saved':'Upload not confirmed',saved?'Automatic preparation could not finish. Retry the saved file or edit the form.':'Check the saved documents and connection before retrying.');
  }finally{busy=false;save.disabled=false;scan.disabled=!upload.elements.kind.value;if(rescan)rescan.disabled=false;if(parse)parse.disabled=false;}
 }
 upload.onsubmit=e=>{e.preventDefault();const file=upload.elements.file.files[0],kind=upload.elements.kind.value;if(!file||file.size>10*1024*1024||!upload.querySelector('input[type=checkbox]').checked){feedback('retry','Choose a valid certificate','Select a PDF, JPG or PNG up to 10 MB and confirm consent.');return;}if(documents.some(d=>d.kind===kind)){feedback('review','Document already submitted','Scan the saved certificate below or contact EDMIIT.');return;}void run(kind,file);};
 if(rescan)rescan.onclick=()=>{if(existing.value)void run(existing.value,null);};
 if(parse)parse.onclick=()=>{const text=paste?.value.trim();if(existing.value&&text)void run(existing.value,null,text);else feedback('retry','Choose a certificate','Select a saved certificate and paste its text.');};
}
// Message attachments: the same private thread is visible to admissions and the student.
function v42AttachmentLink(m,staff,uid){if(!m.attachment)return '';return `<a class="v42-attachment" href="#" data-private-file="/api/intake/attachment?id=${Number(m.id)}${staff?'&amp;uid='+Number(uid):''}">${v42Symbol('clip')}<span>${esc(m.attachment.name)}</span></a>`;}
function v42MessageComposer(){return `<form id="v12-message-form"><textarea name="body" aria-label="Message" placeholder="Write a message…" maxlength="1000"></textarea><div class="v42-attachment-preview" hidden><span data-v42-attachment-name></span><button type="button" data-v42-attachment-clear aria-label="Remove attachment">×</button><label><input type="checkbox" data-v42-attachment-consent> Share this file privately with admissions.</label></div><div class="v36-composer"><small>PDF, JPG, PNG · up to 10 MB</small><div class="v42-compose-actions"><label class="v42-clip" title="Attach file">${v42Symbol('clip')}<span class="v26-sr">Attach file</span><input type="file" data-v42-attachment-input aria-label="Attach file" accept=".pdf,.jpg,.jpeg,.png"></label><button class="btn" type="submit">Send message</button></div></div><p class="msg" role="status"></p></form>`;}
const v42PreviousMessage=v12MessagePanel;
v12MessagePanel=function(messages,staff=false,uid){if(staff)return `<section class="panel"><h3>Student conversation</h3><div class="v12-message-list" role="log">${messages.map(m=>`<article class="v12-message"><small>${m.sender==='staff'?'You':'Student'} · ${esc(v25Date(m.created_at))}</small><p>${esc(m.body)}</p>${v42AttachmentLink(m,true,uid)}</article>`).join('')||'<p>No messages yet.</p>'}</div>${v42MessageComposer()}</section>`;
 return v42PreviousMessage(messages,staff,uid).replace(/<form id="v12-message-form">[\s\S]*?<\/form>/,v42MessageComposer()).replace(/<article class="v36-bubble [\s\S]*?<\/article>/g,(function(){let i=0;return html=>html.replace('</article>',v42AttachmentLink(messages[i++],false,uid)+'</article>');})());};
v12BindMessages=function(c,uid,refresh){
 const f=c.querySelector('#v12-message-form');if(!f)return;const button=f.querySelector('button[type=submit]'),input=f.querySelector('[data-v42-attachment-input]'),preview=f.querySelector('.v42-attachment-preview'),consent=f.querySelector('[data-v42-attachment-consent]'),msg=f.querySelector('.msg');let pending='',signature='',busy=false;
 const clear=()=>{input.value='';consent.checked=false;preview.hidden=true;};f.querySelector('[data-v42-attachment-clear]').onclick=()=>{if(!busy)clear();};
 input.onchange=()=>{const file=input.files[0];consent.checked=false;preview.hidden=!file;if(file)preview.querySelector('[data-v42-attachment-name]').textContent=file.name;};
 f.onsubmit=async e=>{e.preventDefault();if(busy)return;const body=f.elements.body.value.trim(),file=input.files[0];if(!body&&!file){msg.textContent='Write a message or attach a file.';return;}if(file&&(!consent.checked||file.size>10485760||!(/\.(pdf|jpe?g|png)$/i.test(file.name)))){msg.textContent='Choose a PDF, JPG or PNG up to 10 MB and confirm consent.';return;}busy=true;button.disabled=input.disabled=consent.disabled=true;msg.textContent='Sending…';try{const contents=file?await v42ReadBase64(file):'';const key=JSON.stringify([body,file?.name||'',contents]);if(key!==signature){signature=key;pending=typeof authUuid==='function'?authUuid():crypto.randomUUID();}const payload={body,request_id:pending,...(uid?{uid}:{}),...(file?{attachment:{name:file.name,content:contents},consent:'yes'}:{})};await api('/api/intake/message','POST',payload);f.reset();clear();pending=signature='';await refresh();if(f.isConnected)msg.textContent='Message sent.';}catch(e){msg.textContent=e.message;}finally{busy=false;button.disabled=input.disabled=consent.disabled=false;}};
 const list=c.querySelector('.v36-chat-list,.v12-message-list');if(list)list.scrollTop=list.scrollHeight;
};
