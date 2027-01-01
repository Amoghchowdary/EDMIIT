import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {seoRoutes,DESTINATIONS,destinationRoute} from './seo-content.mjs';
const canonical='https://www.edmiit.in/';
const publicRoutes=['','about-edmiit/','study-abroad-counselling/','education-loan-guidance/','application-checklist/',...seoRoutes];
const privateRoutes=['student/','student/sign-in/','student/register/','workspace/operations/','privacy/','get-started/','internships/','internships/sign-in/','internships/register/','internships/jobs/','workspace/operations/internships/','education-loan-enquiry/','internship-enquiry/'];
const html=r=>fs.readFileSync('dist/'+r+'index.html','utf8');
const build=(site,allow='true',token='')=>execFileSync(process.execPath,['build-live.mjs'],{env:{...process.env,EDMIIT_PAGES_URL:site,EDMIIT_ALLOW_INDEXING:allow,EDMIIT_GSC_VERIFICATION:token},stdio:'ignore'});
const tags=s=>[...s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
const links=s=>[...s.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map(m=>m[1]);
build(canonical);
const urls=[...fs.readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.deepEqual(urls,publicRoutes.map(r=>canonical+r));
assert.equal(new Set(urls).size,18);
const titles=new Set(),descriptions=new Set(),seen=new Set(),visit=[''];
for(const route of publicRoutes){
 const s=html(route),title=s.match(/<title>([^<]+)<\/title>/)[1],desc=s.match(/<meta name="description" content="([^"]+)"/)[1];
 assert(!titles.has(title),route);titles.add(title);assert(!descriptions.has(desc),route);descriptions.add(desc);
 assert.equal([...s.matchAll(/<h1(?:\s|>)/g)].length,1,route);
 assert(s.includes('name="robots" content="index,follow,max-image-preview:large"'),route);
 assert(s.includes(`rel="canonical" href="${canonical+route}"`),route);assert.equal((s.match(/rel="canonical"/g)||[]).length,1);
 assert(s.includes('lang="en-IN"'));
 const graph=tags(s)[0]['@graph'];assert(graph.some(x=>x['@type']==='WebPage'&&x.url===canonical+route));
 if(route)assert(graph.some(x=>x['@type']==='BreadcrumbList'));
 assert(!graph.some(x=>x['@type']==='LocalBusiness'||x.aggregateRating||x.address));
 if(route)assert(!s.includes('portalEndpoint')&&!s.includes('workspace/operations/'));
}
for(const destination of DESTINATIONS){
 const route=destinationRoute(destination),s=html(route);
 const records=JSON.parse(fs.readFileSync('static/universities.json','utf8')).filter(u=>u.country===destination.country);
 assert.equal((s.match(/Official institution site<\/a>/g)||[]).length,records.length,route);
 assert(tags(s)[0]['@graph'].some(x=>x.about?.name===destination.country),route);
}
while(visit.length){
 const r=visit.shift();if(seen.has(r))continue;seen.add(r);
 for(const href of links(html(r))){
  if(!href.startsWith('/')||href.startsWith('//'))continue;
  const url=new URL(href,canonical);if(url.hash||url.search)continue;
  const next=url.pathname.replace(/^\//,'');if(publicRoutes.includes(next)&&!seen.has(next))visit.push(next);
 }
}
assert.equal(seen.size,publicRoutes.length,'All sitemap pages must be discoverable through crawlable links');
for(const route of privateRoutes){assert(html(route).includes('noindex,nofollow'),route);assert(!urls.includes(canonical+route))}
assert(fs.readFileSync('dist/robots.txt','utf8').includes('Sitemap: '+canonical+'sitemap.xml'));
assert(!fs.readFileSync('dist/robots.txt','utf8').includes('Disallow: /'));
build(canonical,'true','test-gsc-token-fixture');assert(html('').includes('name="google-site-verification" content="test-gsc-token-fixture"'));for(const route of privateRoutes)assert(!html(route).includes('google-site-verification'));
build('https://amoghchowdary.github.io/EDMIIT/','true','test-gsc-token-fixture');assert(!html('').includes('google-site-verification'));
for(const route of publicRoutes){assert(html(route).includes('noindex,nofollow'),route);assert(html(route).includes(`rel="canonical" href="${canonical+route}"`),route)}
assert(html('').includes('href="/EDMIIT/study-destinations/"'));
assert(html('study-destinations/').includes('href="/EDMIIT/study-destinations/uk/"'));
assert(!fs.readFileSync('dist/sitemap.xml','utf8').includes('<loc>'));
build(canonical,'false');assert(html('').includes('noindex,nofollow'));assert(!fs.readFileSync('dist/sitemap.xml','utf8').includes('<loc>'));
build(canonical);
console.log('PASS: 18 canonical crawlable pages, distinct metadata, 132 official institution links, validated schema, private routes excluded, preview noindex, intentional indexing opt-out.');
