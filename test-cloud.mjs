import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHmac,randomBytes,randomUUID} from 'node:crypto';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {createCloud,TABLES} from './cloud.mjs';
// In-memory Google service doubles: execute the actual Apps Script source, not a substitute router.
const props=new Map(),cache=new Map(),sheets=new Map(),files=new Map(),folders=new Map();
const secret=randomBytes(32).toString('hex'),dataKey=randomBytes(32).toString('hex');
props.set('EDMIIT_BRIDGE_SECRET',secret);
const prop={getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k),setProperties:o=>Object.entries(o).forEach(([k,v])=>props.set(k,v))};
function folder(){const id=randomUUID();const obj={getId:()=>id,setSharing(){},createFolder:()=>folder(),createFile(n,v){const id=randomUUID();files.set(id,{getId:()=>id,getBlob:()=>({getDataAsString:()=>v}),value:v,setSharing(){}});return files.get(id)},setTrashed(){}};folders.set(id,obj);return obj}
function sheet(name){let rows=[];return {getName:()=>name,setName:n=>{name=n},getLastRow:()=>rows.length,getMaxRows:()=>1000,insertRowsAfter(){},setFrozenRows(){},getRange(r,c,n,m){return {setNumberFormat(){},setValues(v){for(let i=0;i<v.length;i++)rows[r-1+i]=v[i].slice()},getValues(){return rows.slice(r-1,r-1+n).map(x=>x.slice(c-1,c-1+m))}}},get rows(){return rows}}}
function spreadsheet(){const id=randomUUID(),ss={tabs:[sheet('Sheet1')],getId:()=>id,getSheets(){return this.tabs},getSheetByName(n){return this.tabs.find(s=>s.getName()===n)},insertSheet(n){let s=sheet(n);this.tabs.push(s);return s},deleteSheet(s){this.tabs=this.tabs.filter(x=>x!==s)}};sheets.set(id,ss);files.set(id,{setSharing(){}});return ss}
const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>prop},CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},SpreadsheetApp:{create:spreadsheet,openById:k=>sheets.get(k),flush(){}},DriveApp:{createFolder:folder,getFolderById:k=>folders.get(k),getFileById:k=>files.get(k),Access:{PRIVATE:'private'},Permission:{NONE:'none'}},Utilities:{computeHmacSha256Signature:(s,k)=>Array.from(createHmac('sha256',k).update(s).digest()),getUuid:randomUUID,Charset:{UTF_8:'UTF-8'}},ContentService:{createTextOutput:s=>({value:s,setMimeType(){return this}}),MimeType:{JSON:'JSON'}},MimeType:{PLAIN_TEXT:'text/plain'}});
vm.runInContext(readFileSync('apps-script/Code.gs','utf8'),ctx);ctx.setupEdmiit();
const transport=async envelope=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(envelope)}}).value);
assert.equal((await transport({ts:Date.now(),nonce:'a'.repeat(32),payload:'{}',sig:'bad'})).error,'UNAUTHORIZED');
const open=()=>createCloud({secret,dataKey,transport});
let a=await open();await assert.rejects(open,/LEASE_HELD/); // rejected gateway cannot release owner's lease
function schema(c){const db=new DatabaseSync(c.dbPath);for(const t of TABLES)db.exec(`CREATE TABLE ${t}(id INTEGER PRIMARY KEY,body BLOB)`);return db}
let db=schema(a);const originalKey=randomBytes(32);writeFileSync(a.keyPath,originalKey);db.prepare('INSERT INTO users VALUES (?,?)').run(1,'private-test-student@example.test');const fake=Buffer.from('%PDF-1.4 test only');db.prepare('INSERT INTO intake_documents VALUES (?,?)').run(1,fake);await a.commit(db);assert.equal(a.revision,1);
const ss=sheets.get(props.get('EDMIIT_SHEET_ID'));assert(!JSON.stringify(ss.getSheets().map(x=>x.rows)).includes('private-test-student'));assert(!JSON.stringify([...files.values()].map(x=>x.value)).includes('PDF-1.4'));assert(ss.getSheets().some(s=>s.rows.some(r=>r[0]==='intake_documents'&&r[3])));
// Capture a request; verify response is sent only after committed revision.
const response={writeHead(s,h){this.status=s},end(b){this.body=b;assert.equal(a.revision,2)}};
await a.handle({url:'/api/demo',method:'POST'},response,db,async(req,res)=>{db.prepare('INSERT INTO leads VALUES (?,?)').run(1,'lead');res.writeHead(201,{});res.end('{"ok":true}')});assert.equal(response.status,201);
db.close();await a.close();a=await open();db=schema(a);a.restore(db);assert.equal(db.prepare('SELECT body FROM users').get().body,'private-test-student@example.test');assert.equal(db.prepare('SELECT body FROM leads').get().body,'lead');assert.deepEqual(Buffer.from(db.prepare('SELECT body FROM intake_documents').get().body),fake);assert.deepEqual(readFileSync(a.keyPath),originalKey);assert.equal(a.revision,2);
// Tamper with signed request: same body/signature but changed payload is rejected.
const ts=Date.now(),nonce=randomBytes(16).toString('hex'),payload=JSON.stringify({action:'acquire',owner:randomBytes(16).toString('hex')}),sig=createHmac('sha256',secret).update(`${ts}.${nonce}.${payload}`).digest('hex');assert.equal((await transport({ts,nonce,payload:payload+' ',sig})).error,'UNAUTHORIZED');
db.close();await a.close();console.log('PASS: real Apps Script source with service doubles; HMAC, private setup, exclusive lease, encrypted rows, Drive document placement, commit-before-response, restart and binary/key restoration.');

await assert.rejects(()=>createCloud({secret,dataKey:randomBytes(32).toString('hex'),transport}),/authenticate|auth|Unsupported state/i);
const failingTransport=async e=>JSON.parse(e.payload).action==='commit'?{ok:false,error:'STORAGE_FAILURE'}:transport(e);
a=await createCloud({secret,dataKey,transport:failingTransport});db=schema(a);a.restore(db);
const failure={writeHead(s,h){this.status=s},end(b){this.body=b}};await a.handle({url:'/api/demo',method:'POST'},failure,db,async(req,res)=>{db.prepare('INSERT INTO leads VALUES (?,?)').run(2,'uncommitted');res.writeHead(201,{});res.end('{"ok":true}')});assert.equal(failure.status,503);
const blocked={writeHead(s,h){this.status=s},end(b){this.body=b}};await a.handle({url:'/api/demo',method:'GET'},blocked,db,async()=>{throw Error('must not execute')});assert.equal(blocked.status,503);db.close();await a.close();
a=await open();db=schema(a);a.restore(db);assert.equal(db.prepare('SELECT count(*) AS n FROM leads').get().n,1);db.close();await a.close();console.log('PASS: wrong-key rejection, commit failure returns 503, subsequent API requests fail closed, last committed state preserved.');
