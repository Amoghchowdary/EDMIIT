// V56 preflight. Read only. A manually supplied production URL is saved only
// after both live probes confirm the exact release and immutable-document policy.
import fs from 'node:fs';
const configPath=new URL('./deployment.json',import.meta.url);
const release=56,policy='one-time-per-type-v1';
function endpoint(value){
 const url=new URL(String(value||'').trim());
 if(url.origin!=='https://script.google.com'||!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)||url.search||url.hash||url.username||url.password)throw Error('Use the Web app production URL https://script.google.com/macros/s/.../exec (not /dev, the editor URL, or a redirected URL).');
 return url.href;
}
function matches(j){return j?.ok===true&&j.service==='EDMIIT V16 JSON OTP Sheets'&&j.protocol===16&&j.accountModes===18&&j.publicEnquiries===19&&j.studentWorkspace===20&&j.performanceRelease===release&&j.authRelease===25&&j.moduleRelease===release&&j.journeyRelease===46&&j.adminOperationsRelease===47&&j.internshipRelease===56&&j.documentPolicy===policy&&j.universityCount===132;}
async function read(response,label){
 const type=response.headers.get('content-type')||'',body=await response.text();
 if(!response.ok)throw Error(`${label}: HTTP ${response.status}. Check the existing Web app deployment URL and its access settings.`);
 if(/^[\s\ufeff]*</.test(body)||type.includes('text/html'))throw Error(`${label}: Google returned HTML, not JSON. Confirm the correct existing Apps Script project, Execute as Me, Who has access Anyone, and Deploy > Manage deployments > Edit > New version.`);
 try{return JSON.parse(body);}catch{throw Error(`${label}: invalid JSON response`);}
}
function mismatch(label,j){
 const r=j?.performanceRelease??'unknown',m=j?.moduleRelease??'unknown';
 if(r!==release||m!==release)return Error(`${label}: live GET/POST is serving release ${r}, module ${m}; expected 56/56. Saving Code.gs or running upgradeV56 alone does not update the public /exec version. In the EXISTING project, save V56 Code.gs, run upgradeV56, then Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy. Copy that deployment's /exec URL and rerun this check.`);
 if(j?.journeyRelease!==46||j?.adminOperationsRelease!==47||j?.internshipRelease!==56)return Error(label+': V56 internships, V47 admin operations or V46 journey capability missing. Redeploy the complete V56 Code.gs.');
 if(j?.documentPolicy!==policy)return Error(`${label}: module 56 does not advertise the V56 one-time document policy. Install the complete V56 Code.gs and redeploy.`);
 return Error(`${label}: V56 compatibility/readiness check failed (storage configured: ${j?.ok===true}). Run upgradeV56 and checkBackendHealth in the existing script editor.`);
}
try{
 const c=JSON.parse(fs.readFileSync(configPath,'utf8'));
 const args=process.argv.slice(2);let supplied='',writeConfig=false,strict=false;
 for(let i=0;i<args.length;i++){
  if(args[i]==='--url'&&args[i+1])supplied=args[++i];
  else if(args[i]==='--write-config')writeConfig=true;
  else if(args[i]==='--require-ocr')strict=true;
  else throw Error('Unknown or incomplete argument: '+args[i]);
 }
 if(writeConfig&&!supplied)throw Error('--write-config requires an explicit verified --url.');
 const url=endpoint(supplied||c.appsScriptUrl),ping=new URL(url);ping.searchParams.set('ping','1');ping.searchParams.set('edmiit_verify',String(Date.now()));
 const opts={redirect:'follow',cache:'no-store'};
 const get=await read(await fetch(ping,{...opts,signal:AbortSignal.timeout(45000)}),'GET ping');
 console.log(`GET ping: live performanceRelease=${get?.performanceRelease??'unknown'}, moduleRelease=${get?.moduleRelease??'unknown'}, documentPolicy=${get?.documentPolicy??'not advertised'}`);
 if(!matches(get)||get.mode!=='ping')throw mismatch('GET ping',get);
 const post=await read(await fetch(url,{...opts,signal:AbortSignal.timeout(90000),method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path:'/api/health',method:'GET',data:{},token:''})}),'POST health');
 if(post?.ok!==true||!matches(post.data)||post.data.mode!=='deep')throw mismatch('POST deep health',post?.data);
 if(post.data.internshipsReady!==true)throw Error('Internship tables are not ready. Run upgradeV56 and checkInternshipsV56.');
 if(post.data.uploadsReady!==true)throw Error('V56 is live but private document storage/uploads are not ready. In the existing editor run checkDocuments and confirm enabled, restricted storage. Enable uploads only when appropriate, using enableDocumentUploadsV29, and recheck.');
 if(typeof post.data.ocrEnabled!=='boolean')throw Error('Independent OCR capability flag missing. Redeploy the complete V56 backend.');
 const ocr=post.data.ocrReady===true&&post.data.ocrProbePassed===true&&post.data.ocrEnabled===true;
 if(post.data.ocrEnabled&&!ocr)throw Error('Inconsistent optional cloud OCR readiness; pause OCR and repair the backend.');
 if(!ocr){if(strict)throw Error('OCR not enabled. Run authorizeOCRV37 and checkOCRV37; both fictional certificates must pass.');console.warn('NOTICE: optional Google cloud OCR paused. V56 retains self-hosted device OCR; browser fixture acceptance is still required.');}
 else console.log('PASS: optional cloud OCR live proof, engine '+post.data.ocrEngine);
 if(writeConfig&&c.appsScriptUrl!==url){
  const temp=new URL('./deployment.json.v56-tmp-'+process.pid,import.meta.url);try{fs.writeFileSync(temp,JSON.stringify({...c,appsScriptUrl:url},null,2)+'\n',{flag:'wx'});fs.renameSync(temp,configPath);}finally{if(fs.existsSync(temp))fs.rmSync(temp);}
  console.log('PASS: verified V56 /exec URL saved to deployment.json.');
 }
 console.log('PASS: V56 GET ping and POST deep readiness, private uploads, one-time document policy, V25 authentication and V16 protocol. Actual login, OCR and document acceptance still require browser/live verification.');
}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
