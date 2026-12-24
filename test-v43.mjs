import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const universities=JSON.parse(fs.readFileSync('static/universities.json','utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const context=vm.createContext({universities,esc,console,Date,Intl,URL,URLSearchParams,location:{search:''}});
for(const f of ['v12','v25','v36-workspace','v38-ui','v42-ui'])vm.runInContext(fs.readFileSync('static/'+f+'.js','utf8'),context);
const run=s=>vm.runInContext(s,context);
const countries=[...new Set(universities.map(u=>u.country))];
assert.equal(universities.length,132);
for(const country of countries){
 context.country=country;
 assert.equal(run('universities.filter(u=>v43UniversityMatches(u,country,"")).length'),universities.filter(u=>u.country===country).length);
 const opts=run('v43UniversityOptions(new Set(),country)');
 assert.equal((opts.match(/<option /g)||[]).length,1+universities.filter(u=>u.country===country).length);
 for(const u of universities)assert.equal(opts.includes('value="'+esc(u.name)+'"'),universities.some(v=>v.name===u.name&&v.country===country),u.name);
}
assert.equal(run('universities.filter(u=>v43UniversityMatches(u,"United States"," Florida ATLANTIC ")).length'),1);
assert.equal(run('universities.filter(u=>v43UniversityMatches(u,"United Kingdom","Florida Atlantic")).length'),0);
assert.match(run('v43UniversityOptions(new Set(["Florida Atlantic University"]),"United States","Florida Atlantic")'),/disabled/);
assert.equal(run('v43UniversityOptions(new Set(),"United States","does-not-exist")'),'<option value="">Select university</option>');
const kinds=Array.from(run('vaultTypes.slice()'));
const cards=kinds.map(kind=>({dataset:{v25VaultCard:kind},hidden:true}));
const grid={hidden:true},guide={hidden:true};
context.c={querySelector:s=>s==='#v43-vault-grid'?grid:guide,querySelectorAll:()=>cards};
for(const kind of [...kinds,'','unknown']){
 context.kind=kind;run('v43ShowVault(c,kind)');
 assert.deepEqual(cards.filter(x=>!x.hidden).map(x=>x.dataset.v25VaultCard),kinds.includes(kind)?[kind]:[]);
 assert.equal(grid.hidden,!kinds.includes(kind));assert.equal(guide.hidden,grid.hidden);
}
context.vault={uploadsEnabled:true,documents:[],intake:{}};const html=run('v12Vault(vault)');
assert.equal((html.match(/data-v41-file-state="empty" hidden/g)||[]).length,kinds.length);
assert(!html.includes('All documents'));assert(!html.includes('v25-vault-summary'));
context.u=universities[0];
const path='/static/university-'+context.u.id;
context.m={photo:path+'-photo.webp',photoReviewed:true,logo:path+'-logo.webp',logoReviewed:true};
const image=run('v43UniversityImage(u,m)');assert(image.includes('src="'+context.m.photo+'"'));assert(image.includes('data-v43-fallback-logo="'+context.m.logo+'"'));
context.m.photoReviewed=false;assert(run('v43UniversityImage(u,m)').includes('src="'+context.m.logo+'"'));
context.m.logoReviewed=false;assert(!run('v43UniversityImage(u,m)').includes('<img'));
context.m={photo:'https://example.test/unlicensed.jpg',photoReviewed:true};assert(!run('v43UniversityImage(u,m)').includes('<img'));
let error;const placeholder={hidden:true};const img={dataset:{v43FallbackLogo:path+'-logo.webp'},classList:{add:x=>assert.equal(x,'institution-logo')},parentElement:{querySelector:()=>placeholder},complete:false,hidden:false,addEventListener:(name,fn)=>{assert.equal(name,'error');error=fn;}};
context.mediaContainer={querySelectorAll:()=>[img]};run('v43BindUniversityMedia(mediaContainer)');error();assert.equal(img.src,path+'-logo.webp');error();assert.equal(img.hidden,true);assert.equal(placeholder.hidden,false);
console.log('PASS: V43 all '+countries.length+' country filters, university-name search, applied-university protection, all '+kinds.length+' single-tile document choices, reviewed local media and broken-image fallback.');

// Exercise the actual event-binding code using a deterministic DOM-shaped fixture.
// These independent tests do not substitute for the required Chromium deployment gate.
function input(value=''){
 const handlers={};const result={value,addEventListener:(event,fn)=>{handlers[event]=fn;},emit:(event,next)=>{if(next!==undefined)result.value=next;handlers[event]?.();}};return result;
}
const countryTop=input(),countryForm=input(),searchTop=input(),searchForm=input();
const selection=input('Florida Atlantic University');
const appliedName='University of East Anglia (UEA)';
selection.options=universities.map(u=>({value:u.name,disabled:u.name===appliedName}));
Object.defineProperty(selection,'innerHTML',{set(html){this.options=[...html.matchAll(/<option value="([^"]*)"([^>]*)>/g)].map(m=>({value:m[1],disabled:m[2].includes('disabled')}));this.value='';}});
const boundCards=universities.map(u=>{
 const button={dataset:{v28Select:u.name},disabled:u.name===appliedName,setAttribute(name,value){this[name]=value;}};
 const card={dataset:{v28Name:u.name,v28Region:u.country},hidden:false,classList:{toggle(name,value){card.active=value;}},querySelector:()=>button,button};
 return card;
});
const track={querySelectorAll:()=>boundCards,scrollLeft:0};
const noMatch={hidden:true},formNoMatch={hidden:true};
let focusCount=0;
const form={elements:{country:selection,programme:{focus(){focusCount++;}}},querySelector:()=>formNoMatch,scrollIntoView(){}};
context.bindingContainer={
 querySelector:s=>s==='.v28-university-track'?track:s==='[data-v25-action="/api/student/request"]'?form:s==='[data-v28-empty]'?noMatch:null,
 querySelectorAll:s=>s.includes('data-v28-country')?[countryTop,countryForm]:s.includes('data-v28-search')?[searchTop,searchForm]:[]
};
run('v28BindCarousel(bindingContainer)');
assert.equal(countryTop.value,'United States');assert.equal(countryForm.value,'United States');
assert(boundCards.filter(c=>!c.hidden).every(c=>c.dataset.v28Region==='United States'));
countryForm.emit('change','United Kingdom');
assert.equal(countryTop.value,'United Kingdom');assert.equal(selection.value,'');
assert(!selection.options.some(o=>o.value==='Florida Atlantic University'));
assert(selection.options.find(o=>o.value===appliedName).disabled);
searchTop.emit('input','East Anglia');assert.equal(searchForm.value,'East Anglia');assert.equal(selection.options.length,2);
assert.equal(boundCards.filter(c=>!c.hidden).length,1);
countryTop.emit('change','United States');assert.equal(searchForm.value,'');
searchForm.emit('input','Florida Atlantic');assert.equal(searchTop.value,'Florida Atlantic');
const florida=boundCards.find(c=>c.dataset.v28Name==='Florida Atlantic University');
florida.button.onclick();assert.equal(selection.value,'Florida Atlantic University');assert.equal(florida.button['aria-pressed'],'true');assert.equal(focusCount,1);
searchTop.emit('input','unmatched test words');assert.equal(selection.value,'');assert(noMatch.hidden===false&&formNoMatch.hidden===false);
assert(boundCards.every(c=>c.hidden));
console.log('PASS: V43 actual carousel/form event binding, cross-country reset, shared search, selected card state and empty results.');

// V44: the Personal Details scanner shares the document lock with the vault.
context.savedDocs=[{kind:'ssc',name:'ssc.pdf',size:1024,status:'Reviewed'},{kind:'passport',name:'passport.pdf',size:1024,status:'Submitted'}];
const scanner=run('v32Scanner(savedDocs,true,true)');
assert.match(scanner,/<option value="ssc" disabled>[^<]* · Submitted<\/option>/);
assert.match(scanner,/<option value="passport" disabled>[^<]* · Submitted<\/option>/);
assert.match(scanner,/<option value="inter" selected>/);
assert(scanner.includes('Use a saved certificate'));
const options=kinds.map(value=>({value,disabled:false,textContent:''}));
const select={value:'ssc',options};const notice={hidden:true};
context.scanForm={elements:{kind:select},hidden:false,parentElement:{querySelector:()=>notice}};
assert.equal(run('v44SyncScannerChoices(scanForm,savedDocs)'),'inter');
assert.equal(options.find(o=>o.value==='ssc').disabled,true);
assert.equal(options.find(o=>o.value==='passport').disabled,true);
assert.equal(options.find(o=>o.value==='inter').disabled,false);
context.everyDoc=kinds.map(kind=>({kind}));
assert.equal(run('v44SyncScannerChoices(scanForm,everyDoc)'),'');
assert.equal(context.scanForm.hidden,true);assert.equal(notice.hidden,false);
assert.match(run('v32Scanner(everyDoc,true,true)'),/<form data-v32-upload hidden>/);
assert(!fs.readFileSync('static/v12.js','utf8').includes('/api/intake/delete'));
assert(!fs.readFileSync('static/v42-ui.js','utf8').includes('Replace the saved'));
assert(fs.readFileSync('static/v12.js','utf8').includes('>Download document</a>'));
console.log('PASS: V44 shared certificate lock, saved OCR remains available, exhausted choices hidden, admin download control retained.');
