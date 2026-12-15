import {createCipheriv,createDecipheriv,createHmac,randomBytes} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
export const TABLES=['users','sessions','leads','requests','checklist','fees','student_profiles','student_plans','student_tasks','loan_enquiries','intake_records','intake_documents','document_drafts','student_messages'];
const LIMIT=24000000,MAX_ROWS=3000;
const hex=n=>randomBytes(n).toString('hex');
const encode=v=>JSON.stringify(v,function(k,x){const raw=this[k];return raw instanceof Uint8Array?{$bytes:Buffer.from(raw).toString('base64')}:x});
const decode=s=>JSON.parse(s,(_,x)=>x&&typeof x==='object'&&Object.keys(x).length===1&&typeof x.$bytes==='string'?Buffer.from(x.$bytes,'base64'):x);
export async function createCloud({endpoint=process.env.EDMIIT_APPS_SCRIPT_URL||JSON.parse(readFileSync(new URL('./deployment.json',import.meta.url),'utf8')).appsScriptUrl,secret=process.env.EDMIIT_BRIDGE_SECRET,dataKey=process.env.EDMIIT_CLOUD_DATA_KEY,transport,now=()=>Date.now()}={}){
 if(!/^[a-f0-9]{64}$/i.test(secret||'')||!/^([a-f0-9]{64})$/i.test(dataKey||'')||secret===dataKey)throw Error('Configure two distinct 64-hex secrets in .env');
 if(!transport&&!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint||''))throw Error('Use the deployed Apps Script /exec URL');
 const key=Buffer.from(dataKey,'hex'),owner=hex(16),dir=mkdtempSync(path.join(tmpdir(),'edmiit-cloud-')),dbPath=path.join(dir,'working.sqlite3'),keyPath=path.join(dir,'intake.key');
 let revision=0,expires=0,failed=false,queue=Promise.resolve(),heartbeat;
 const rpc=async(action,extra={})=>{const payload=JSON.stringify({action,owner,...extra}),ts=now(),nonce=hex(16),sig=createHmac('sha256',secret).update(`${ts}.${nonce}.${payload}`).digest('hex');const envelope={ts,nonce,payload,sig};let result;
  if(transport)result=await transport(envelope);else{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(envelope),redirect:'follow',signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error('Cloud transport failed');result=await r.json();}
  if(!result||result.ok!==true)throw Error('Cloud rejected: '+(result?.error||'INVALID_RESPONSE'));if(Number.isSafeInteger(result.expires))expires=result.expires;return result;};
 const seal=(table,id,value)=>{const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);c.setAAD(Buffer.from(table+':'+id));const enc=Buffer.concat([c.update(encode(value),'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),enc]).toString('base64')};
 const open=r=>{const b=Buffer.from(r.value,'base64'),c=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));c.setAAD(Buffer.from(r.table+':'+r.key));c.setAuthTag(b.subarray(12,28));return decode(Buffer.concat([c.update(b.subarray(28)),c.final()]).toString('utf8'));};
 const recordKey=(table,index)=>createHmac('sha256',key).update(table+':'+index).digest('hex');
 let loaded;
 try{const r=await rpc('acquire');revision=r.revision;if(!Number.isSafeInteger(revision)||revision<0||!Array.isArray(r.rows))throw Error('Invalid cloud state');loaded=r.rows.map(row=>({table:row.table,row:open(row)}));const meta=loaded.filter(x=>x.table==='__meta');if(revision&&(meta.length!==1||!Buffer.isBuffer(meta[0].row.key)||meta[0].row.key.length!==32))throw Error('Missing cloud encryption metadata');if(revision)writeFileSync(keyPath,meta[0].row.key,{mode:0o600,flag:'wx'});}
 catch(e){try{await rpc('release')}catch{}rmSync(dir,{recursive:true,force:true});throw e;}
 function restore(db){if(!revision)return;db.exec('BEGIN');try{for(const t of [...TABLES].reverse())db.exec('DELETE FROM '+t);for(const t of TABLES){const columns=db.prepare('PRAGMA table_info('+t+')').all().map(x=>x.name);const stmt=db.prepare(`INSERT INTO ${t} (${columns.join(',')}) VALUES (${columns.map(()=>'?').join(',')})`);for(const item of loaded.filter(x=>x.table===t))stmt.run(...columns.map(c=>item.row[c]));}db.exec('COMMIT');loaded=[];}catch(e){db.exec('ROLLBACK');throw e;}}
 async function commit(db){const rows=[];let size=0;const add=(table,i,obj)=>{const id=recordKey(table,i),value=seal(table,id,obj);size+=value.length;rows.push({table,key:id,value});};for(const t of TABLES)db.prepare('SELECT * FROM '+t).all().forEach((r,i)=>add(t,i,r));add('__meta',0,{key:readFileSync(keyPath)});if(size>LIMIT||rows.length>MAX_ROWS)throw Error('Cloud pilot storage limit exceeded');const r=await rpc('commit',{revision,rows});if(r.revision!==revision+1)throw Error('Cloud revision mismatch');revision=r.revision;}
 async function lease(){if(failed||now()>=expires-5000)throw Error('Cloud lease expired; restart gateway');if(now()>expires-90000){const r=await rpc('renew');if(r.revision!==revision)throw Error('Cloud state changed');}}
 function handle(req,res,db,handler){if(!req.url.startsWith('/api/'))return handler(req,res);queue=queue.then(async()=>{try{await lease();const capture={headers:{},status:200,headersSent:false,body:undefined,setHeader(k,v){this.headers[k]=v},writeHead(s,h){this.status=s;Object.assign(this.headers,h);this.headersSent=true},end(b){this.body=b}};await handler(req,capture);if(req.method==='POST'&&capture.status>=200&&capture.status<300)await commit(db);res.writeHead(capture.status,capture.headers);res.end(capture.body);}catch(e){failed=true;console.error('EDMIIT cloud gateway unavailable; restart and verify last commit.');if(!res.headersSent)res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:'Cloud persistence unavailable. Restart the gateway before retrying.'}));}}).catch(()=>{failed=true;if(!res.headersSent)res.writeHead(503);res.end();});return queue;}
 heartbeat=setInterval(()=>{queue=queue.then(()=>lease()).catch(()=>{failed=true;});},30000);heartbeat.unref();
 async function close(){clearInterval(heartbeat);await queue;try{await rpc('release')}catch{}rmSync(dir,{recursive:true,force:true});}
 return {dbPath,keyPath,restore,commit,handle,close,get revision(){return revision}};
}
