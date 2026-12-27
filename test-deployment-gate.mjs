import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const base={ok:true,service:'EDMIIT V16 JSON OTP Sheets',protocol:16,accountModes:18,publicEnquiries:19,studentWorkspace:20,performanceRelease:56,authRelease:25,moduleRelease:56,journeyRelease:46,adminOperationsRelease:47,internshipRelease:56,internshipsReady:true,documentPolicy:'one-time-per-type-v1',universityCount:132,uploadsReady:true,ocrReady:true,ocrEnabled:false,ocrProbePassed:false};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'edmiit-v47-gate-')),config=path.join(tmp,'deployment.json');
const old='https://script.google.com/macros/s/fixture-old/exec',next='https://script.google.com/macros/s/fixture-new/exec';
fs.copyFileSync('verify-live.mjs',path.join(tmp,'verify-live.mjs'));
fs.writeFileSync(config,JSON.stringify({appsScriptUrl:old,siteUrl:'https://www.edmiit.in/'}));
function run(patch={},strict=false,{getPatch={},postPatch={},args=[],expectedURL=old}={}){
 const get={...base,...patch,...getPatch,mode:'ping'},post={...base,...patch,...postPatch,mode:'deep'};
 const mock=`let i=0;globalThis.fetch=async(input,options)=>{const url=new URL(input);if(url.origin+url.pathname!==${JSON.stringify(expectedURL)})throw Error('Unexpected endpoint');if(++i===1){if(url.searchParams.get('ping')!=='1')throw Error('Missing ping');return new Response(JSON.stringify(${JSON.stringify(get)}),{status:200,headers:{'content-type':'application/json'}});}const request=JSON.parse(options.body);if(options.method!=='POST'||request.path!=='/api/health'||request.protocol!==16||request.token!=='')throw Error('Unsafe/missing deep probe');return new Response(JSON.stringify({ok:true,data:${JSON.stringify(post)}}),{status:200,headers:{'content-type':'application/json'}});};`;
 return spawnSync(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(mock),path.join(tmp,'verify-live.mjs'),...(strict?['--require-ocr']:[]),...args],{encoding:'utf8'});
}
try{
 const paused=run();assert.equal(paused.status,0,paused.stderr);assert.match(paused.stderr,/optional Google cloud OCR paused/i);assert.match(paused.stdout,/performanceRelease=56, moduleRelease=56/);
 assert.equal(run({},true).status,1);
 const enabled=run({ocrEnabled:true,ocrProbePassed:true},true);assert.equal(enabled.status,0,enabled.stderr);
 assert.equal(run({ocrEnabled:true,ocrProbePassed:false}).status,1);
 assert.equal(run({uploadsReady:false}).status,1);
 assert.equal(run({internshipsReady:false}).status,1);
 assert.equal(run({internshipRelease:undefined}).status,1);
 assert.equal(run({performanceRelease:34}).status,1);
 const stale=run({performanceRelease:42,moduleRelease:42,documentPolicy:undefined});assert.equal(stale.status,1);assert.match(stale.stderr,/serving release 42, module 42/);assert.match(stale.stderr,/New version/);
 assert.equal(run({performanceRelease:44,moduleRelease:44}).status,1);
 assert.equal(run({performanceRelease:45,moduleRelease:45}).status,1);
 assert.equal(run({journeyRelease:undefined}).status,1);
 assert.equal(run({adminOperationsRelease:undefined}).status,1);
 assert.equal(run({performanceRelease:46,moduleRelease:46}).status,1);
 assert.equal(run({moduleRelease:42}).status,1);
 assert.equal(run({documentPolicy:'replaceable'}).status,1);
 assert.equal(run({documentPolicy:undefined}).status,1);
 assert.equal(run({ocrEnabled:undefined}).status,1);
 assert.equal(run({},false,{postPatch:{moduleRelease:44}}).status,1);
 assert.equal(run({},false,{postPatch:{documentPolicy:undefined}}).status,1);
 const before=fs.readFileSync(config,'utf8');
 const invalid=run({},false,{args:['--url','https://script.google.com/macros/s/fixture-new/dev','--write-config']});assert.equal(invalid.status,1);assert.match(invalid.stderr,/production URL/);assert.equal(fs.readFileSync(config,'utf8'),before);
 const oldEndpoint=run({moduleRelease:42},false,{args:['--url',next,'--write-config'],expectedURL:next});assert.equal(oldEndpoint.status,1);assert.equal(fs.readFileSync(config,'utf8'),before);
 const deepFailure=run({},false,{postPatch:{uploadsReady:false},args:['--url',next,'--write-config'],expectedURL:next});assert.equal(deepFailure.status,1);assert.equal(fs.readFileSync(config,'utf8'),before);
 const checked=run({},false,{args:['--url',next],expectedURL:next});assert.equal(checked.status,0,checked.stderr);assert.equal(fs.readFileSync(config,'utf8'),before);
 const updated=run({},false,{args:['--url',next,'--write-config'],expectedURL:next});assert.equal(updated.status,0,updated.stderr);assert.equal(JSON.parse(fs.readFileSync(config,'utf8')).appsScriptUrl,next);assert.match(updated.stdout,/saved to deployment.json/);
 assert.equal(run({},false,{expectedURL:next}).status,0);
 console.log('PASS: V47 live preflight requires both exact releases and policy, rejects V42/V44/stale POST, private storage failures, invalid /dev URLs; persists only a verified changed /exec URL; optional OCR remains independent.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
