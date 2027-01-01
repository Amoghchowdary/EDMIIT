import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {internshipLanding} from './internships/addon/landing-internships.mjs';
export function integrateInternships({base,siteUrl,gas,directory,canonical}){
 const read=f=>fs.readFileSync(f,'utf8'),write=(f,v)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v)};
 const edit=(f,fn)=>write('dist/'+f,fn(read('dist/'+f)));
 const once=(s,a,b)=>{if(!s.includes(a))throw Error('Missing V56 integration anchor: '+a.slice(0,90));return s.replace(a,b)};
 // Prefix same-site literals for both custom-domain and project Pages builds.
 const links=s=>base==='/'?s:s.replace(/(["'`])\/(?=(?:static\/|candidate-assets\/|v49-assets\/|internships\/|student\/|workspace\/operations\/|get-started\/|internship-enquiry\/|education-loan-enquiry\/|privacy\/|universities\/|explore-internships\/|#))/g,'$1'+base).replace(/href="\/"/g,'href="'+base+'"');
 const catalog=JSON.parse(read('internships/candidate/catalogue.json')),section=links(internshipLanding({sectors:catalog.sectors}));
 const nav='<a href="#internship-pathways">Explore internships</a>';
 const entry=s=>s.replace(/href="[^"]*\/student\/(?:register\/)?(\?university=\$\{u\.id\})?">(?:Get Started|Create your student account|Create account|Student portal ↗|Student login ↗|Student portal)<\/a>/g,(_,q)=>'href="'+base+'get-started/'+(q||'')+'">Get Started</a>');
 const header=s=>entry(once(s,'<a href="#education-loans">Education loans</a></nav>','<a href="#education-loans">Education loans</a>'+nav+'</nav>'));
 const footer=s=>entry(s.replace('<a href="'+base+'education-loan-guidance/">Education loan guidance</a>','<a href="'+base+'education-loan-guidance/">Education loan guidance</a><a href="'+base+'#internship-pathways">Explore internships</a><a href="'+base+'internship-guidance/">Internship guidance</a>').replace('<a href="'+base+'student/">Student sign in</a><a href="'+base+'student/register/">Create account</a>',''));
 const anchor='</form></section></main><dialog id="profile">';
 edit('static/vivo.js',header);edit('static/v8.js',footer);for(const f of ['static/v3.js','static/v6.js'])edit(f,entry);
 edit('static/app.js',s=>entry(once(s,anchor,'</form></section>'+section.replace(/[\\`]/g,'\\$&').replace(/\$\{/g,'\\${')+'</main><dialog id="profile">')));
 const scripts=(...names)=>names.map(f=>'<script defer src="'+base+'static/'+f+'?v=56"></script>').join('');
 const css=(...names)=>names.map(f=>'<link rel="stylesheet" href="'+base+'static/'+f+'?v=56">').join('');
 const config=scripts('internship-config.js','internship-rpc.js');
 edit('index.html',s=>once(once(once(footer(header(s)),anchor,'</form></section>'+section+'</main><dialog id="profile">'),'</head>',css('internship-home.css')+'</head>'),'</body>',config+scripts('internship-home.js')+'</body>'));
 // Only sectors are in public HTML. Role templates remain in Code.gs and admin RPC.
 write('dist/static/internship-config.js','window.EDMIIT_I56='+JSON.stringify({site:siteUrl,canonical,endpoint:gas,base,countries:[...new Set(directory.map(x=>x.country))].sort()})+';');
 const fileMap={'rpc.js':'internship-rpc.js','jobs-home.js':'internship-home.js','home.css':'internship-home.css','get-started.css':'get-started.css','get-started.js':'get-started.js','job-share.js':'job-share.js','job-posts.css':'job-posts.css','jobs-public.js':'jobs-public.js','enquiry.js':'internship-enquiry.js','enquiry.css':'internship-enquiry.css'};
 for(const [source,file] of Object.entries(fileMap))write('dist/static/'+file,links(read('internships/addon/'+source)));
 write('dist/static/internship-candidate.css',read('internships/candidate/style.css')+'\n'+read('internships/candidate/auth.css'));
 // Reuse V25 OTP state machine and direct protocol; no second auth implementation.
 const transport=read('portal-transport.js'),a=transport.indexOf('function authUuid()'),b=transport.indexOf('function auth(admin=',a);
 if(a<0||b<0)throw Error('Missing V25 OTP state machine');
 let otp=transport.slice(a,b).replaceAll('student-register','candidate-register').replaceAll('student-login','candidate-login').replace('Create a student account','Create a candidate account');
 const altStart=otp.indexOf(' const alt=(isRegister)=>'),altEnd=otp.indexOf('\n',altStart);
 otp=otp.slice(0,altStart)+" const alt=(isRegister)=>({label:isRegister?'Create account →':'Sign in →',href:new URL(isRegister?'internships/register/':'internships/sign-in/',portalSite).pathname+authSuffix()});"+otp.slice(altEnd);
 const share=read('internships/addon/job-share.js').replace(/bindJobShare\(\);\s*$/,'');
 let bundle=links(read('internships/candidate/app.js').replace('/* I56_MODULES */',()=>otp+'\n'+share+'\n'+read('internships/candidate/jobs-admin.js')));
 bundle+=`\nwindow.openEdmiitInternshipAdmin=async function(mount){if(!mount.token)throw Error('Sign in first.');const link=document.createElement('link');link.rel='stylesheet';link.href=${JSON.stringify(base+'static/internship-candidate.css?v=56')};await new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=()=>{link.remove();reject(Error('Could not load the internship styles.'))};document.head.append(link)});const toast=document.createElement('div');toast.id='toast';toast.setAttribute('role','status');document.body.append(toast);const oldTitle=document.title;try{return i56CandidateApp({...mount,admin:true,cleanup:()=>{link.remove();toast.remove();document.title=oldTitle}})}catch(e){link.remove();toast.remove();throw e}};
 if(document.body.dataset.i56==='candidate')i56CandidateApp({root:document.querySelector('#app'),admin:false});\n`;
 new vm.Script(bundle,{filename:'internship-workspace.js'});write('dist/static/internship-workspace.js',bundle);
 // The operations port always uses its original authenticated session; load
 // internship components only when that authorized admin selects its tab.
 edit('workspace/operations/index.html',s=>once(s,'</body>',config+scripts('internship-workspace.js')+'</body>'));
 const standalone=links(read('internships/candidate/index.html'))
  .replace(/<link rel="stylesheet" href="[^"]*candidate-assets\/style.css">/,'').replace(/<link rel="stylesheet" href="[^"]*candidate-assets\/auth.css">/,'')
  .replace(/<script defer src="[^"]*(?:candidate-assets\/jobs-admin.js|static\/job-share.js|candidate-assets\/app.js)"><\/script>/g,'')
  .replace('</head>',css('internship-candidate.css')+config+scripts('internship-workspace.js')+'</head>').replace('<body>','<body data-i56="candidate">');
 for(const folder of ['internships/','internships/sign-in/','internships/register/'])write('dist/'+folder+'index.html',standalone);
 write('dist/get-started/index.html',links(read('internships/addon/get-started.html')));
 const enquiry=links(read('internships/addon/enquiry.html')).replace(/<link rel="stylesheet" href="[^"]*candidate-assets\/style.css">/,css('internship-candidate.css')).replace(/<link rel="stylesheet" href="[^"]*candidate-assets\/auth.css">/,'').replace(/<link rel="stylesheet" href="[^"]*v49-assets\/enquiry.css">/,css('internship-enquiry.css')).replace(/<script defer src="[^"]*v49-assets\/enquiry.js"><\/script>/,config+scripts('internship-enquiry.js'));
 for(const folder of ['internship-enquiry/','education-loan-enquiry/'])write('dist/'+folder+'index.html',enquiry);
 write('dist/internships/jobs/index.html','<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Internships | EDMIIT</title>'+css('job-posts.css')+config+scripts('job-share.js','jobs-public.js')+'</head><body><main class="job-shell"><div class="job-top"><a href="'+base+'"><img src="'+base+'static/logo.webp" alt="EDMIIT"></a><a href="'+base+'internships/?view=explore">Explore internships</a></div><div id="job-view" aria-live="polite"><p>Loading published internships…</p></div></main></body></html>');
 // Legacy entry links use same-site static pages, never a missing server route.
 for(const [folder,target] of [['explore-internships/','internships/?view=explore'],['internships/explore/','internships/?view=explore'],['workspace/operations/internships/','workspace/operations/']]){
  const href=base+target;write('dist/'+folder+'index.html','<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url='+href+'"><title>EDMIIT</title></head><body><a href="'+href+'">Continue to EDMIIT</a></body></html>');
 }
 // Extend privacy description without exposing internal storage or job data.
 edit('privacy/index.html',s=>s.replace('<h2>Information requested</h2>','<h2>Internship accounts and applications</h2><p>Candidate profiles, contact information, application submissions and status updates are used by authorized EDMIIT staff for internship guidance and recruitment review. Published job posts are public; candidate records and draft postings are not public. Student and internship accounts are separate.</p><h2>Information requested</h2>'));
 console.log('PASS: V56 static Pages integration, public sector-only list, unified admin entry and live Apps Script transport.');
}
