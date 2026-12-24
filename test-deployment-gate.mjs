import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const base={ok:true,service:'EDMIIT V16 JSON OTP Sheets',protocol:16,accountModes:18,publicEnquiries:19,studentWorkspace:20,performanceRelease:42,authRelease:25,moduleRelease:42,universityCount:132,uploadsReady:true,ocrReady:true,ocrEnabled:false,ocrProbePassed:false};
function run(patch={},strict=false){
 const data={...base,...patch};
 const mock=`let i=0;globalThis.fetch=async()=>new Response(JSON.stringify(++i===1?{...${JSON.stringify(data)},mode:'ping'}:{ok:true,data:{...${JSON.stringify(data)},mode:'deep'}}),{status:200,headers:{'content-type':'application/json'}});`;
 return spawnSync(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(mock),'verify-live.mjs',...(strict?['--require-ocr']:[])],{encoding:'utf8'});
}
const paused=run();assert.equal(paused.status,0,paused.stderr);assert.match(paused.stderr,/optional Google cloud OCR paused/i);
assert.equal(run({},true).status,1);
const enabled=run({ocrEnabled:true,ocrProbePassed:true},true);assert.equal(enabled.status,0,enabled.stderr);
assert.equal(run({ocrEnabled:true,ocrProbePassed:false}).status,1);
assert.equal(run({uploadsReady:false}).status,1);
assert.equal(run({performanceRelease:34}).status,1);
assert.equal(run({ocrEnabled:undefined}).status,1);
console.log('PASS: V42 core deployment succeeds with OCR paused; strict OCR verification fails until proof; wrong version, storage failure, malformed readiness and inconsistent flags remain blocked.');
