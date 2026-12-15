import fs from 'node:fs';
const c=JSON.parse(fs.readFileSync(new URL('./deployment.json',import.meta.url)));
const expected=j=>j?.ok===true&&j.service==='EDMIIT V16 JSON OTP Sheets'&&j.protocol===16&&j.accountModes===18&&j.publicEnquiries===19&&j.studentWorkspace===20&&j.performanceRelease===21&&j.universityCount===132;
async function read(response,label){
 const type=response.headers.get('content-type')||''; const body=await response.text();
 if(!response.ok)throw Error(`${label}: HTTP ${response.status}. Check deployment URL and access.`);
 if(/^[\s\ufeff]*</.test(body)||type.includes('text/html'))throw Error(`${label}: Google returned HTML, not JSON. Confirm Execute as Me, Who has access Anyone (including anonymous users), and redeploy the V21 backend as a new Web app version.`);
 let j;try{j=JSON.parse(body)}catch{throw Error(`${label}: invalid JSON response`)}return j;
}
try{
 const opts={redirect:'follow',signal:AbortSignal.timeout(30000)};
 const get=await read(await fetch(c.appsScriptUrl+'?health=1',opts),'GET health');
 if(!expected(get))throw Error(`GET health: ${get?.protocol===16?'V21 student workspace capability missing or storage unavailable; update Code.gs and redeploy':'Wrong deployed protocol; install V21 Code.gs and Directory.gs, then redeploy'}.`);
 const post=await read(await fetch(c.appsScriptUrl,{...opts,method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path:'/api/health',method:'GET',data:{},token:''})}),'POST health');
 if(!post.ok||!expected(post.data))throw Error('POST JSON health failed.');
 console.log('PASS: live V21 student workspace, public enquiries and account modes, V16 protocol GET and POST health. Browser CORS and actual OTP delivery still require acceptance.');
}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
