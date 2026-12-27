// Read-only: verifies the *configured* Apps Script release and its public/private boundary.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {appsScriptUrl:endpoint}=JSON.parse(fs.readFileSync(new URL('./deployment.json',import.meta.url)));
async function probe(path){
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path,method:'GET',data:{},token:''}),redirect:'follow',signal:AbortSignal.timeout(45000),cache:'no-store'});
 if(!r.ok)throw Error(path+' HTTP '+r.status);
 return r.json();
}
try{
 const h=await probe('/api/health');assert(h.ok===true&&h.data.internshipRelease===56&&h.data.internshipsReady===true,'V56 internship backend not ready');
 const c=await probe('/api/internships/catalogue');assert(c.ok===true&&Array.isArray(c.data.sectors)&&c.data.sectors.length>0&&!('roles' in c.data),'Public catalogue should expose only sectors');
 const jobs=await probe('/api/internships/jobs');assert(jobs.ok===true&&Array.isArray(jobs.data),'Published jobs endpoint failed');
 assert(jobs.data.every(p=>/^j[0-9a-f]{32}$/.test(p.id)&&typeof p.title==='string'&&typeof p.description==='string'&&!('roleId' in p)&&!('candidate' in p)),'Unexpected public job fields');
 for(const path of ['/api/internships/admin/templates','/api/internships/admin/jobs','/api/internships/admin/applications','/api/internships/me','/api/internships/applications']){
  const r=await probe(path);assert(r.ok===false&&/sign in required|session expired|access denied/i.test(r.error||''),path+' did not enforce authentication');
 }
 console.log('PASS: V56 internship readiness, sector catalogue, published listings, candidate and administrator authentication boundaries. No production writes or emails sent.');
}catch(e){console.error('BLOCKED: Internship API: '+e.message);process.exitCode=1}
