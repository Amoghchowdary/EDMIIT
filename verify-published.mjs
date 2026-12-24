// Verify that the canonical domain serves this exact published release, not an older cached page.
import fs from 'node:fs';
const c=JSON.parse(fs.readFileSync(new URL('./deployment.json',import.meta.url)));
const expected=process.env.GITHUB_SHA||'';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let last;
for(let attempt=0;attempt<8;attempt++){
 try{
  const request=async path=>{const url=new URL(path,c.siteUrl);url.searchParams.set('edmiit_verify',Date.now().toString());const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error(path+' HTTP '+response.status);return response;};
  const r=await (await request('release.json')).json();
  if(r.release!==42||r.authRelease!==25||r.moduleRelease!==42||r.universityCount!==132||r.site!==c.siteUrl||expected&&r.commit!==expected)throw Error('Production still serves an older or different Pages artifact');
  const [home,student,signIn,register]=await Promise.all(['','student/','student/sign-in/','student/register/'].map(async path=>(await request(path)).text()));
  if(!home.includes('name="mobile_number"')||!home.includes('/student/register/')||!student.includes('Student Portal | EDMIIT')||!signIn.includes('Student Sign In | EDMIIT')||!register.includes('Create Student Account | EDMIIT'))throw Error('Missing V28 frontend routes');
  const appJS=await (await request('static/app.js')).text(),edu=await (await request('static/education-catalog.js')).text();if(!appJS.includes('verify_request_id')||!appJS.includes('data-code-view')||!appJS.includes('recover_from_inbox')||!appJS.includes('data-existing-code')||!appJS.includes('v25RenderStudent')||!edu.includes('bindEducationSelectors'))throw Error('V25 authentication or student workspace assets missing');
  const workspaceJS=await (await request('static/v25.js')).text(),vaultJS=await (await request('static/v12.js')).text();if(!workspaceJS.includes('Update personal information')||!workspaceJS.includes('v28UniversityCarousel')||!vaultJS.includes('v28CorrectionForm')||!vaultJS.includes('All documents'))throw Error('V28 student workspace assets missing');
  const mediaJS=await (await request('static/university-media.js')).text();const media=JSON.parse(mediaJS.replace(/^const universityMedia=/,'').replace(/;\s*$/,''));const assets=Object.values(media).flatMap(m=>['logo','photo'].filter(k=>m[k]).map(k=>m[k]));
  if(assets.length!==r.localLogos+r.localPhotos)throw Error('Published asset count disagrees with release manifest');
  for(let i=0;i<assets.length;i+=8){await Promise.all(assets.slice(i,i+8).map(async path=>{const res=await request(path);const bytes=Buffer.from(await res.arrayBuffer());if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid published WebP '+path);}));}
  console.log(`PASS: published V42 (${r.commit||'commit unspecified'}), same-site routes, ${r.localLogos}/132 logos and ${r.localPhotos}/132 photos respond with WebP.`);if(assets.length<264)console.warn('MEDIA INCOMPLETE: missing institution assets still require retrieval and review.');process.exit(0);
 }catch(e){last=e.message;console.warn(`Production verification ${attempt+1}/8: ${last}`);if(attempt<7)await delay(10000);}
}
console.error('BLOCKED: '+last);process.exitCode=1;
