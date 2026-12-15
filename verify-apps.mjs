import {readFileSync} from 'node:fs';
const {appsScriptUrl}=JSON.parse(readFileSync(new URL('./deployment.json',import.meta.url),'utf8'));
const endpoint=process.env.EDMIIT_APPS_SCRIPT_URL||appsScriptUrl;
if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint))throw Error('Invalid Apps Script /exec URL');
try{const r=await fetch(endpoint,{redirect:'follow',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(d.ok!==true||d.protocol!==1||d.service!=='EDMIIT V13 persistence')throw Error('Unexpected service response. Deploy the supplied Code.gs as a new version.');console.log('PASS: live EDMIIT V13 Apps Script health endpoint. This does not verify signed writes or storage setup.');}catch(e){console.error('FAIL: Apps Script health check:',e.message);process.exitCode=1;}
