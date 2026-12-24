import fs from 'node:fs';
const c=JSON.parse(fs.readFileSync(new URL('./deployment.json',import.meta.url)));
const expected=j=>j?.ok===true&&j.service==='EDMIIT V16 JSON OTP Sheets'&&j.protocol===16&&j.accountModes===18&&j.publicEnquiries===19&&j.studentWorkspace===20&&j.performanceRelease===42&&j.authRelease===25&&j.moduleRelease===42&&j.universityCount===132;
async function read(response,label){
 const type=response.headers.get('content-type')||''; const body=await response.text();
 if(!response.ok)throw Error(`${label}: HTTP ${response.status}. Check deployment URL and access.`);
 if(/^[\s\ufeff]*</.test(body)||type.includes('text/html'))throw Error(`${label}: Google returned HTML, not JSON. Confirm Execute as Me, Who has access Anyone (including anonymous users), and redeploy the V42 backend as a new Web app version.`);
 let j;try{j=JSON.parse(body)}catch{throw Error(`${label}: invalid JSON response`)}return j;
}
try{
 const opts={redirect:'follow'};
 const get=await read(await fetch(c.appsScriptUrl+'?ping=1',{...opts,signal:AbortSignal.timeout(45000)}),'GET ping');
 if(!expected(get)||get.mode!=='ping')throw Error(`GET ping: deployed release ${get?.performanceRelease??'unknown'}, module ${get?.moduleRelease??'unknown'}, storage configured: ${get?.ok===true}. Expected release/module 42 with configured storage. Install V42 Code.gs + manifest, run upgradeV42, then edit the existing Web app deployment to New version.`);
 const post=await read(await fetch(c.appsScriptUrl,{...opts,signal:AbortSignal.timeout(90000),method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path:'/api/health',method:'GET',data:{},token:''})}),'POST health');
 if(!post.ok||!expected(post.data)||post.data.mode!=='deep')throw Error('POST JSON health failed.');
 if(post.data.uploadsReady!==true)throw Error('Document uploads are not ready. Run upgradeV42 and enableDocumentUploadsV29 if necessary in the existing Apps Script editor, confirm uploadsReady:true, then redeploy.');
 if(typeof post.data.ocrEnabled!=='boolean')throw Error('Independent OCR capability flag missing. Redeploy the V42 backend.');
 const ocr=post.data.ocrReady===true&&post.data.ocrProbePassed===true&&post.data.ocrEnabled===true;
 if(post.data.ocrEnabled&&!ocr)throw Error('Inconsistent OCR readiness; pause OCR and repair the backend.');
 if(!ocr){if(process.argv.includes('--require-ocr'))throw Error('OCR not enabled. Run authorizeOCRV37 and checkOCRV37; both fictional certificates must pass.');console.warn('NOTICE: optional Google cloud OCR paused. V42 includes self-hosted device OCR; the browser fixture test must pass before pushing.');}
 else console.log('PASS: automatic OCR live proof, engine '+post.data.ocrEngine);
 console.log('PASS: live V42 student workspace and V25 authentication, public enquiries and account modes, V16 protocol GET liveness and POST deep readiness. Browser CORS and actual OTP delivery still require acceptance.');
}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
