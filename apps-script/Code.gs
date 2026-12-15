/** EDMIIT V13 cloud persistence service. Call only from the signed Node gateway. */
const ED_TABLES = ['users','sessions','leads','requests','checklist','fees','student_profiles','student_plans','student_tasks','loan_enquiries','intake_records','intake_documents','document_drafts','student_messages','__meta'];
const ED_LIMIT = 24000000, ED_MAX_ROWS=3000, ED_LEASE=180000;
function setupEdmiit() {
  const p=PropertiesService.getScriptProperties(), secret=p.getProperty('EDMIIT_BRIDGE_SECRET');
  if(!secret || !/^[a-f0-9]{64}$/i.test(secret)) throw new Error('Set EDMIIT_BRIDGE_SECRET (64 hex characters) in Script Properties first.');
  const existing=p.getProperty('EDMIIT_SHEET_ID'), folder=p.getProperty('EDMIIT_FOLDER_ID');
  if(existing && folder) return {spreadsheetId:existing,folderId:folder};
  if(existing || folder) throw new Error('Incomplete setup; inspect script properties before retrying.');
  const ss=SpreadsheetApp.create('EDMIIT V13 — encrypted records');
  const sh=ss.getSheets()[0];sh.setName('About');sh.getRange(1,1,4,2).setValues([['EDMIIT','V13 encrypted persistence'],['Purpose','Encrypted operational records; use the portal to review data.'],['Security','Keep this sheet and Drive folder private.'],['Schema','1']]);
  const f=DriveApp.createFolder('EDMIIT V13 — private encrypted documents');
  DriveApp.getFileById(ss.getId()).setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);
  f.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);
  p.setProperties({EDMIIT_SHEET_ID:ss.getId(),EDMIIT_FOLDER_ID:f.getId(),EDMIIT_STATE:JSON.stringify({revision:0,sheet:'',folder:'',previous:null}),EDMIIT_LEASE:''});
  return {spreadsheetId:ss.getId(),folderId:f.getId()};
}
function doGet(){return edJson_({ok:true,service:'EDMIIT V13 persistence',protocol:1});}
function edJson_(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
function edHex_(b){return b.map(x=>('0'+((x+256)%256).toString(16)).slice(-2)).join('');}
function edEqual_(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function edError_(code){throw new Error(code);}
function doPost(e){
  let lock=null;
  try{
    const raw=e&&e.postData&&e.postData.contents;
    if(typeof raw!=='string'||raw.length>ED_LIMIT+1000000)edError_('BAD_REQUEST');
    const w=JSON.parse(raw),p=PropertiesService.getScriptProperties(),secret=p.getProperty('EDMIIT_BRIDGE_SECRET');
    if(!secret||!Number.isSafeInteger(w.ts)||Math.abs(Date.now()-w.ts)>120000||!/^[a-f0-9]{32}$/.test(w.nonce||'')||typeof w.payload!=='string'||typeof w.sig!=='string')edError_('UNAUTHORIZED');
    const expected=edHex_(Utilities.computeHmacSha256Signature(w.ts+'.'+w.nonce+'.'+w.payload,secret,Utilities.Charset.UTF_8));
    if(!edEqual_(expected,w.sig))edError_('UNAUTHORIZED');
    const q=JSON.parse(w.payload);if(!/^[a-f0-9]{32}$/.test(q.owner||''))edError_('BAD_REQUEST');
    lock=LockService.getScriptLock();if(!lock.tryLock(20000))edError_('BUSY');
    const cache=CacheService.getScriptCache();if(cache.get('n:'+w.nonce))edError_('REPLAY');cache.put('n:'+w.nonce,'1',240);
    const sid=p.getProperty('EDMIIT_SHEET_ID'), fid=p.getProperty('EDMIIT_FOLDER_ID');if(!sid||!fid)edError_('NOT_CONFIGURED');
    const state=JSON.parse(p.getProperty('EDMIIT_STATE')||'null');if(!state)edError_('NOT_CONFIGURED');
    const lease=JSON.parse(p.getProperty('EDMIIT_LEASE')||'null'),now=Date.now();
    if(q.action==='acquire'){
      if(lease&&lease.expires>now&&lease.owner!==q.owner)edError_('LEASE_HELD');
    }else if(!lease||lease.owner!==q.owner||lease.expires<=now)edError_('LEASE_LOST');
    if(q.action==='release'){p.deleteProperty('EDMIIT_LEASE');return edJson_({ok:true});}
    const ss=SpreadsheetApp.openById(sid),root=DriveApp.getFolderById(fid);
    let out={ok:true,revision:state.revision};
    if(q.action==='acquire'){out.rows=edRead_(ss,state);}
    else if(q.action==='renew'){}
    else if(q.action==='commit'){
      if(q.revision!==state.revision)edError_('REVISION_CONFLICT');
      const next=edWrite_(ss,root,state,q.rows);
      p.setProperty('EDMIIT_STATE',JSON.stringify(next));
      // Commit pointer first. Cleanup older generations is best effort.
      if(state.previous)try{edCleanup_(ss,state.previous);}catch(ignore){}
      out.revision=next.revision;
    }else edError_('BAD_ACTION');
    // Calculate after I/O, not before it.
    out.expires=Date.now()+ED_LEASE;p.setProperty('EDMIIT_LEASE',JSON.stringify({owner:q.owner,expires:out.expires}));
    return edJson_(out);
  }catch(err){const code=String(err.message||'');return edJson_({ok:false,error:/^(BAD_REQUEST|UNAUTHORIZED|REPLAY|BUSY|NOT_CONFIGURED|LEASE_HELD|LEASE_LOST|REVISION_CONFLICT|BAD_ACTION|STATE_TOO_LARGE|INVALID_STATE)$/.test(code)?code:'STORAGE_FAILURE'});}
  finally{if(lock)try{lock.releaseLock();}catch(ignore){}}
}
function edRead_(ss,state){
  if(!state.revision)return [];
  const sh=ss.getSheetByName(state.sheet);if(!sh)edError_('INVALID_STATE');
  const n=sh.getLastRow()-1;if(n<1||n>ED_MAX_ROWS)edError_('INVALID_STATE');
  const rows=sh.getRange(2,1,n,4).getValues();let size=0;
  return rows.map(([table,key,encrypted,driveId])=>{const value=driveId?DriveApp.getFileById(String(driveId)).getBlob().getDataAsString('UTF-8'):String(encrypted);size+=value.length;if(size>ED_LIMIT)edError_('STATE_TOO_LARGE');return {table:String(table),key:String(key),value};});
}
function edWrite_(ss,root,state,rows){
  if(!Array.isArray(rows)||rows.length<1||rows.length>ED_MAX_ROWS)edError_('STATE_TOO_LARGE');
  let total=0;const seen=new Set();
  rows.forEach(r=>{if(!r||!ED_TABLES.includes(r.table)||typeof r.key!=='string'||!/^[a-f0-9]{64}$/.test(r.key)||typeof r.value!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(r.value)||r.value.length%4||seen.has(r.table+':'+r.key))edError_('INVALID_STATE');seen.add(r.table+':'+r.key);total+=r.value.length;});
  if(total>ED_LIMIT)edError_('STATE_TOO_LARGE');
  const revision=state.revision+1,suffix=Utilities.getUuid().replace(/-/g,'').slice(0,10),name='r'+revision+'_'+suffix;
  let sh=null,folder=null;
  try{
    sh=ss.insertSheet(name);folder=root.createFolder(name);const values=[['table','record_key','encrypted_value','private_drive_file_id']];
    rows.forEach(r=>{let value=r.value,id='';if(r.table==='intake_documents'||value.length>40000){id=folder.createFile(r.key+'.enc',value,MimeType.PLAIN_TEXT).getId();value='';}values.push([r.table,r.key,value,id]);});
    if(sh.getMaxRows()<values.length)sh.insertRowsAfter(sh.getMaxRows(),values.length-sh.getMaxRows());
    // Prefix text columns with plain-text number format; ciphertext cannot be evaluated as formula.
    const range=sh.getRange(1,1,values.length,4);range.setNumberFormat('@');range.setValues(values);sh.setFrozenRows(1);SpreadsheetApp.flush();
    return {revision,sheet:name,folder:folder.getId(),previous:state.revision?{sheet:state.sheet,folder:state.folder,revision:state.revision}:null};
  }catch(e){if(sh)try{ss.deleteSheet(sh);}catch(ignore){}if(folder)try{folder.setTrashed(true);}catch(ignore){}throw e;}
}
function edCleanup_(ss,old){const sh=ss.getSheetByName(old.sheet);if(sh)ss.deleteSheet(sh);if(old.folder)DriveApp.getFolderById(old.folder).setTrashed(true);}
