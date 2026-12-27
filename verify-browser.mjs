// Live browser CORS check from the exact production origin. No student data or OTP is sent.
import fs from 'node:fs';
import {chromium} from 'playwright';
const c=JSON.parse(fs.readFileSync(new URL('./deployment.json',import.meta.url)));
let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage();
 const probe=new URL('__edmiit_health_probe__',c.siteUrl).href;
 // Only intercept this empty local probe document. All requests to Google are real.
 await page.route(probe,r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>EDMIIT API probe</title>'}));
 await page.goto(probe,{waitUntil:'domcontentloaded',timeout:30000});
 const result=await page.evaluate(async ({endpoint})=>{
   if(location.origin!=='https://www.edmiit.in')throw Error('Unexpected test origin');
   const response=await fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path:'/api/ping',method:'GET',data:{},token:''}),signal:AbortSignal.timeout(45000)});
   if(!response.ok)throw Error('HTTP '+response.status);return response.json();
 },{endpoint:c.appsScriptUrl});
 if(result?.ok!==true||result.data?.ok!==true||result.data?.mode!=='ping'||result.data?.protocol!==16||result.data?.accountModes!==18||result.data?.publicEnquiries!==19||result.data?.studentWorkspace!==20||result.data?.performanceRelease!==56||result.data?.authRelease!==25||result.data?.moduleRelease!==56||result.data?.internshipRelease!==56||result.data?.adminOperationsRelease!==47||result.data?.journeyRelease!==46||result.data?.documentPolicy!=="one-time-per-type-v1"||result.data?.universityCount!==132||result.data?.service!=='EDMIIT V16 JSON OTP Sheets')throw Error('Incorrect V56 workspace browser response');
 const internship=await page.evaluate(async ({endpoint})=>{const out=[];for(const path of ['/api/internships/catalogue','/api/internships/jobs']){const r=await fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({protocol:16,path,method:'GET',data:{},token:''}),signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('HTTP '+r.status);out.push(await r.json());}return out;},{endpoint:c.appsScriptUrl});
 if(internship[0]?.ok!==true||!Array.isArray(internship[0].data?.sectors)||internship[1]?.ok!==true||!Array.isArray(internship[1].data))throw Error('Internship API browser response invalid');
 console.log('PASS: real Chromium cross-origin POST from production origin, including public internship catalogue and jobs.');
}catch(e){console.error('BLOCKED: live browser CORS/API test: '+e.message);process.exitCode=1;}finally{if(browser)await browser.close()}
