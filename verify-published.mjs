// Same release contract for the built artifact and the canonical published site.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';

const config=JSON.parse(readFileSync(new URL('./deployment.json',import.meta.url)));
const release=57;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

function requireMarkers(body,asset,markers){
 for(const marker of markers)if(!body.includes(marker))throw Error(asset+' missing V47 marker: '+marker);
}

export async function verifyPublished(request,{site=config.siteUrl,expected=process.env.GITHUB_SHA||''}={}){
 const text=async asset=>(await request(asset)).text();
 const r=await (await request('release.json')).json();
 if(r.release!==release||r.authRelease!==25||r.studentPresentationRelease!==57||r.moduleRelease!==56||r.internshipRelease!==56||r.adminOperationsRelease!==47||r.journeyRelease!==46||r.documentPolicy!=="one-time-per-type-v1"||r.universityCount!==132||r.site!==site||(expected&&r.commit!==expected))throw Error('Production still serves an older or different Pages artifact');
 const [home,student,signIn,register]=await Promise.all(['','student/','student/sign-in/','student/register/'].map(text));
 requireMarkers(home,'Homepage',['name="mobile_number"','/get-started/','id="internship-pathways"']);
 requireMarkers(student,'Student Portal',['Student Portal | EDMIIT','/static/v42-ui.js?v=46','/static/v42.css?v=46','/static/v57-workspace.js?v=57','/static/v57.css?v=57']);
 requireMarkers(signIn,'Student Sign In',['Student Sign In | EDMIIT','/static/v42-ui.js?v=46']);
 requireMarkers(register,'Student registration',['Create Student Account | EDMIIT','/static/v42-ui.js?v=46']);
 const [appJS,educationJS,workspaceJS,vaultJS,profileJS,profileCSS]=await Promise.all([
  'static/app.js','static/education-catalog.js','static/v25.js','static/v12.js','static/v42-ui.js','static/v42.css'
 ].map(text));
 requireMarkers(appJS,'static/app.js',['verify_request_id','data-code-view','recover_from_inbox','data-existing-code','v25RenderStudent','v42Topbar(user)','v42SideProfile(user)','v42BindShell']);
 requireMarkers(educationJS,'static/education-catalog.js',['bindEducationSelectors']);
 requireMarkers(workspaceJS,'static/v25.js',['v28UniversityCarousel','v42BindProfile','v43UniversityMatches','data-v43-request-country','v43BindUniversityMedia']);
 requireMarkers(vaultJS,'static/v12.js',['v42ProfileForm','Select a document','v43ShowVault','data-v41-file-state','v44CommitVaultDocument','data-v44-document-locked','data-v46-vault-added','data-v46-doc-count']);
 requireMarkers(profileJS,'static/v42-ui.js',['v44SyncScannerChoices','function v42ProfileForm','function v42Topbar','function v42BindShell','data-v42-toggle','data-v42-photo-input','data-v42-attachment-input','profile_degree','profile_inter','profile_ssc','profile_test','profile_work','Update personal information','v46PassportPanel','profile_passport']);
 requireMarkers(profileCSS,'static/v42.css',['.v42-collapsed','.v42-profile-layout','.v42-attachment','.v43-vault','.v43-university-placeholder']);
 requireMarkers(await text('static/v36-workspace.js'),'static/v36-workspace.js',['v46Journey','v46AdminJourney','v46JourneyTime']);
 const operations=await text('workspace/operations/');
 requireMarkers(operations,'Operations portal',['v47-admin.js?v=47','v47-admin.css?v=47','Private Operations | EDMIIT','internship-workspace.js?v=56']);
 for(const page of [home,student,signIn,register])if(page.includes('v47-admin.js')||page.includes('v47-admin.css'))throw Error('Admin assets leaked into public or student page');
 requireMarkers(await text('static/v47-admin.js'),'static/v47-admin.js',['v47AdminPortal','data-v47-drill','v47Filters','v47Detail','/api/admin/student-id','/api/admin/allocation','/api/admin/operations','v47Activity']);
 requireMarkers(await text('static/v47-admin.css'),'static/v47-admin.css',['.v47-metric','.v47-sidebar','.v47-filters']);
 requireMarkers(await text('internships/'),'Candidate portal',['internship-workspace.js?v=56','noindex']);
 requireMarkers(await text('get-started/'),'Account chooser',['/internships/','/student/']);
 requireMarkers(await text('internships/jobs/'),'Public job share',['jobs-public.js?v=56']);
 requireMarkers(await text('static/internship-workspace.js'),'Internship module',['candidate-register','admin/templates','jobRevision','openEdmiitInternshipAdmin']);
 requireMarkers(await text('static/internship-rpc.js'),'Internship API',['protocol:16','text/plain']);
 requireMarkers(await text('static/v57-workspace.js'),'Student presentation',['v57ActionCharts','v57Activity','v57-saved-document','v57-receipt-grid']);
 requireMarkers(await text('internship-guidance/'),'Public internship guidance',['Internship guidance for students in India','rel="canonical"']);
 const mediaJS=await text('static/university-media.js');
 const media=JSON.parse(mediaJS.replace(/^const universityMedia=/,'').replace(/;\s*$/,''));
 if(!media||typeof media!=='object'||Array.isArray(media))throw Error('Invalid published university media mapping');
 const logos=Object.values(media).filter(m=>m.logo),photos=Object.values(media).filter(m=>m.photo);
 const assets=[...logos.map(m=>m.logo),...photos.map(m=>m.photo)];
 if(!Number.isInteger(r.localLogos)||r.localLogos<0||r.localLogos>132||!Number.isInteger(r.localPhotos)||r.localPhotos<0||r.localPhotos>132||logos.length!==r.localLogos||photos.length!==r.localPhotos||new Set(assets).size!==assets.length)throw Error('Published asset count disagrees with release manifest');
 for(let i=0;i<assets.length;i+=8){
  await Promise.all(assets.slice(i,i+8).map(async asset=>{
   const url=new URL(asset,site);
   if(url.origin!==new URL(site).origin||!/^\/static\/university-\d+-(logo|photo)\.webp$/.test(url.pathname)||url.search||url.hash)throw Error('Invalid university media URL '+asset);
   const res=await request(asset),bytes=Buffer.from(await res.arrayBuffer());
   if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid published WebP '+asset);
  }));
 }
 return {r,assets:assets.length};
}

export function localRequest(root=new URL('./dist/',import.meta.url),site=config.siteUrl){
 const directory=path.resolve(fileURLToPath(root));
 return async asset=>{
  const url=new URL(asset,site);
  if(url.origin!==new URL(site).origin)throw Error('Cross-origin local artifact: '+asset);
  let relative=decodeURIComponent(url.pathname).replace(/^\//,'');
  if(!relative||relative.endsWith('/'))relative+='index.html';
  const target=path.resolve(directory,relative);
  if(!target.startsWith(directory+path.sep))throw Error('Invalid local artifact path '+asset);
  try{return new Response(await fs.readFile(target));}
  catch(e){if(e.code==='ENOENT'||e.code==='EISDIR')throw Error('Built artifact missing: '+asset);throw e;}
 };
}

function report({r,assets},label){
 console.log('PASS: '+label+' V56 ('+(r.commit||'commit unspecified')+'), same-site routes, current workspace assets, '+r.localLogos+'/132 logos and '+r.localPhotos+'/132 photos respond with WebP.');
 if(assets<264)console.warn('MEDIA INCOMPLETE: missing institution assets still require retrieval and review.');
}
async function main(){
 if(process.argv.includes('--local')){
  report(await verifyPublished(localRequest()),'built artifact');
  return;
 }
 let last;
 for(let attempt=0;attempt<8;attempt++){
  try{
   const request=async asset=>{
    const url=new URL(asset,config.siteUrl);url.searchParams.set('edmiit_verify',Date.now().toString());
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error(asset+' HTTP '+response.status);
    return response;
   };
   report(await verifyPublished(request),'published');
   return;
  }catch(e){last=e.message;console.warn('Production verification '+(attempt+1)+'/8: '+last);if(attempt<7)await delay(10000);}
 }
 throw Error(last);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(e=>{console.error('BLOCKED: '+e.message);process.exitCode=1;});
}
