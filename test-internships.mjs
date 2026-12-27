// Verify the actual static Pages output for both hosting bases.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync('dist/'+p,'utf8');
for(const site of ['https://amoghchowdary.github.io/EDMIIT/','https://www.edmiit.in/']){
 execFileSync(process.execPath,['build-live.mjs'],{env:{...process.env,EDMIIT_PAGES_URL:site}});
 const base=new URL(site).pathname;
 const routes=['','get-started/','internships/','internships/sign-in/','internships/register/','internships/jobs/','internships/explore/','explore-internships/','workspace/operations/','workspace/operations/internships/','education-loan-enquiry/','internship-enquiry/'];
 for(const route of routes){
  const html=read(route+'index.html');
  for(const [_,href] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
   if(!href.startsWith(base)||href.startsWith('//')||href===base)continue;
   const target=href.slice(base.length).split(/[?#]/)[0];
   if(!target||!(/\.(?:js|css|webp|png|html)$/.test(target)||target.endsWith('/')))continue;
   const file=target.endsWith('/')?target+'index.html':target;
   assert(fs.existsSync('dist/'+file),route+' missing '+file);
   if(file.endsWith('.js'))new vm.Script(read(file));
  }
  if(route)assert(html.includes('noindex'),route+' indexing protection');
 }
 const home=read('index.html'),chooser=read('get-started/index.html'),candidate=read('internships/index.html'),ops=read('workspace/operations/index.html'),bundle=read('static/internship-workspace.js'),transport=read('static/internship-rpc.js');
 assert(home.includes('href="#internship-pathways"'));
 assert(home.includes('href="'+base+'get-started/">Get Started'));
 assert(chooser.includes('href="'+base+'internships/"')&&chooser.includes('href="'+base+'student/"'));
 assert(!candidate.includes('v47-admin.js')&&!home.includes('internship-workspace.js'));
 assert(ops.includes('internship-workspace.js?v=56')&&read('static/v47-admin.js').includes('openEdmiitInternshipAdmin'));
 assert(bundle.includes('candidate-register')&&bundle.includes('candidate-login')&&bundle.includes('jobRevision')&&bundle.includes('admin/templates'));
 assert(bundle.includes("'/api/internships/'")&&!bundle.includes('companyNames'));
 assert(transport.includes('protocol:16')&&transport.includes('text/plain'));
 assert(!read('sitemap.xml').includes('/workspace/')&&!read('sitemap.xml').includes('/internships/'));
 const release=JSON.parse(read('release.json'));assert.equal(release.internshipRelease,56);
 assert(!fs.existsSync('dist/apps-script')&&!fs.existsSync('dist/internships/candidate/catalogue.json'));
 console.log('PASS: V56 internship links, scripts, chooser, job sharing, admin mount, private routes and static production transport: '+site);
}
