// Exercise the exact production verifier against the completed canonical Pages artifact.
import assert from 'node:assert/strict';
import {verifyPublished,localRequest} from './verify-published.mjs';
const request=localRequest();
const actual=await verifyPublished(request);
console.log('PASS: actual V47 build satisfies the production publication contract');

function withChanges(changes){
 return async asset=>{
  if(Object.hasOwn(changes,asset)){
   const change=changes[asset];
   if(change instanceof Error)throw change;
   if(typeof change==='function')return new Response(await change(await (await request(asset)).text()));
   return new Response(change);
  }
  return request(asset);
 };
}
const rewrite=(asset,from,to='')=>withChanges({[asset]:body=>body.replaceAll(from,to)});
const manifest=patch=>JSON.stringify({...actual.r,...patch});

await assert.rejects(verifyPublished(withChanges({'release.json':manifest({release:46})})),/older or different/);
await assert.rejects(verifyPublished(withChanges({'release.json':manifest({journeyRelease:45})})),/older or different/);
await assert.rejects(verifyPublished(withChanges({'release.json':manifest({adminOperationsRelease:undefined})})),/older or different/);
await assert.rejects(verifyPublished(rewrite('static/v47-admin.js','v47AdminPortal')),/v47AdminPortal/);
await assert.rejects(verifyPublished(rewrite('static/v36-workspace.js','v46AdminJourney')),/v46AdminJourney/);
await assert.rejects(verifyPublished(withChanges({'release.json':manifest({moduleRelease:42})})),/older or different/);
await assert.rejects(verifyPublished(withChanges({'release.json':manifest({documentPolicy:'replaceable'})})),/older or different/);
await assert.rejects(verifyPublished(rewrite('static/v12.js','v44CommitVaultDocument')), /v44CommitVaultDocument/);
await assert.rejects(verifyPublished(request,{expected:'deliberately-wrong-commit'}),/older or different/);
await assert.rejects(verifyPublished(rewrite('static/v12.js','v42ProfileForm','v28CorrectionForm')),/static\/v12\.js missing V47 marker: v42ProfileForm/);
await assert.rejects(verifyPublished(withChanges({'static/v42-ui.js':Error('Built artifact missing: static/v42-ui.js')})),/Built artifact missing/);
await assert.rejects(verifyPublished(rewrite('static/v42-ui.js','data-v42-attachment-input')),/data-v42-attachment-input/);
await assert.rejects(verifyPublished(rewrite('static/app.js','v42Topbar(user)')),/v42Topbar/);
await assert.rejects(verifyPublished(rewrite('student/','/static/v42-ui.js?v=46')),/Student Portal missing V47 marker/);
await assert.rejects(verifyPublished(rewrite('static/v42.css','.v42-profile-layout')),/v42-profile-layout/);
await assert.rejects(verifyPublished(rewrite('static/v25.js','data-v43-request-country')), /data-v43-request-country/);
await assert.rejects(verifyPublished(rewrite('static/v12.js','v43ShowVault')), /v43ShowVault/);
await assert.rejects(verifyPublished(rewrite('static/v42.css','.v43-vault')), /v43-vault/);
console.log('PASS: stale release, incorrect commit, old profile, missing or broken V47 assets rejected');

const asset='/static/university-1-logo.webp';
const fixture={
 'release.json':manifest({localLogos:1,localPhotos:0}),
 'static/university-media.js':'const universityMedia='+JSON.stringify({1:{logo:asset}})+';',
 [asset]:Buffer.from('524946460400000057454250','hex') // signature-only fixture; no actual university image
};
assert.equal((await verifyPublished(withChanges(fixture))).assets,1);
await assert.rejects(verifyPublished(withChanges({...fixture,[asset]:'not WebP'})),/Invalid published WebP/);
await assert.rejects(verifyPublished(withChanges({...fixture,[asset]:Error('Fixture image HTTP 404')})),/Fixture image HTTP 404/);
await assert.rejects(verifyPublished(withChanges({...fixture,'release.json':manifest({localLogos:0,localPhotos:1})})),/asset count/);
console.log('PASS: media response, image signature, missing asset and manifest mismatch enforced');
