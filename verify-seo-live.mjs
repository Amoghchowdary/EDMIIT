import assert from 'node:assert/strict';
import fs from 'node:fs';
import {seoRoutes} from './seo-content.mjs';
const c=JSON.parse(fs.readFileSync(new URL('./deployment.json',import.meta.url)));
const root=c.siteUrl;
const paths=['','about-edmiit/','study-abroad-counselling/','education-loan-guidance/','application-checklist/',...seoRoutes];
const request=async r=>{
 const url=new URL(r,root);
 const response=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error(r+' HTTP '+response.status);
 return {body:await response.text(),response,url};
};
try{
 const manifest=JSON.parse((await request('release.json')).body);
 assert.equal(manifest.release,38,'V38 is not live yet');
 assert.equal(manifest.moduleRelease,37,'Existing V37 backend compatibility');
 const sitemap=(await request('sitemap.xml')).body;
 const actual=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.deepEqual(actual,paths.map(p=>new URL(p,root).href));
 assert((await request('robots.txt')).body.includes('Sitemap: '+root+'sitemap.xml'));
 for(const p of paths){
  const {body,response,url}=await request(p);
  assert.equal(response.url,url.href,p+' canonical response');
  assert(!/noindex/i.test(response.headers.get('x-robots-tag')||''),p+' HTTP noindex');
  assert(body.includes('name="robots" content="index,follow,max-image-preview:large"'),p+' meta robots');
  assert(body.includes(`rel="canonical" href="${url.href}"`),p+' canonical');
  console.log('PASS:',url.href);
 }
 for(const p of ['student/','student/sign-in/','student/register/']){
  assert((await request(p)).body.includes('noindex,nofollow'),p+' private noindex');
 }
 console.log('PASS: V38 public crawlability and sitemap. This does not establish Google indexing.');
}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
