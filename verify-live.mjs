import fs from 'node:fs';
const c=JSON.parse(fs.readFileSync(new URL('./deployment.json',import.meta.url)));
const expected=j=>j?.ok===true&&j.service==='EDMIIT V16 JSON OTP Sheets'&&j.protocol===16&&j.accountModes===18&&j.publicEnquiries===19&&j.studentWorkspace===20&&j.performanceRelease===29&&j.authRelease===25&&j.moduleRelease===29&&j.universityCount===132;
async function read(response,label){
 const type=response.headers.get('content-type')||''; const body=await response.text();
 if(!response.ok)throw Error(`${label}: HTTP ${response.status}. Check deployment URL and access.`);
 if(/^[\s\ufeff]*</.test(body)||type.includes('text/html'))throw Error(`${label}: Google returned HTML, not JSON. Confirm Execute as Me, Who has access Anyone (including anonymous users), and redeploy the V25 backend as a new Web app version.`);
 let j;try{j=JSON.parse(body)}catch{throw Error(`${label}: invalid JSON response`)}return j;
}
try{
 const opts={redirect:'follow',signal:AbortSignal.timeout(30000)};
 const get=await read(await fetch(c.appsScriptUrl+'?ping=1',opts),'GET ping');
 if(!expected(get)||get.mode!=='ping')throw Error(`GET ping: ${get?.protocol===16?'V29 student workspace capability missing or storage unavailable; install the single V29 Code.gs and redeploy':'Wrong deployed protocol; install the single V29 Code.gs, then redeploy'}.`);
 const post=await read(await fetch(c.appsScriptUrl,{...opts,method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path:'/api/health',method:'GET',data:{},token:''})}),'POST health');
 if(!post.ok||!expected(post.data)||post.data.mode!=='deep')throw Error('POST JSON health failed.');
 if(post.data.uploadsReady!==true)throw Error('Document uploads are not ready. Run upgradeV29 or enableDocumentUploadsV29 in the existing Apps Script editor, confirm uploadsReady:true, then redeploy.');
 console.log('PASS: live V29 student workspace and V25 authentication, public enquiries and account modes, V16 protocol GET liveness and POST deep readiness. Browser CORS and actual OTP delivery still require acceptance.');
}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
