import {readFileSync,writeFileSync,mkdirSync,rmSync,readdirSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const config=JSON.parse(readFileSync(path.join(root,'deployment.json'),'utf8'));
const base=process.env.EDMIIT_PAGES_URL||'https://amoghchowdary.github.io/EDMIIT/';
function httpsUrl(value,originOnly=false){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||(originOnly&&u.pathname!=='/'))throw Error('Use an HTTPS URL without credentials, query or fragment'+(originOnly?', at the domain root':''));return originOnly?u.origin:u.href.replace(/\/?$/,'/');}
const site=httpsUrl(base),gateway=process.env.EDMIIT_GATEWAY_ORIGIN?httpsUrl(process.env.EDMIIT_GATEWAY_ORIGIN,true):'';
if(gateway&&new URL(site).origin===gateway)throw Error('The Pages origin cannot also be the Node gateway origin.');
const dir=path.join(root,'dist');rmSync(dir,{recursive:true,force:true});mkdirSync(path.join(dir,'static'),{recursive:true});
const scripts=['directory.js','university-media.js','v3.js','vivo.js','v6.js','v7.js','v8.js','app.js'];
const css=['style.css','vivo.css','v6.css','v7.css','v8.css','v10.css','v11.css','v12.css','v13.css'];
function transform(s){return s.replaceAll('/static/','./static/').replaceAll('href="/#','href="#').replaceAll('href="/"','href="./"').replace(/href="\/student(\?university=\$\{u\.id\})?"/g,(_,query)=>gateway?`href="${gateway}/student${query||''}"`:'href="#edmiit-service-status"');}
for(const f of [...scripts,...css]){
 let s=readFileSync(path.join(root,'static',f),'utf8');
 if(f==='app.js'){
  const cut=s.indexOf('async function api(');if(cut<0)throw Error('Expected public app boundary missing');
  s=s.slice(0,cut);
  const old="d.close();$('#country').value=u.name;$('#counselling').scrollIntoView()";
  if(!s.includes(old))throw Error('Expected profile action missing');
  s=s.replace(old,"d.close();pagesGuidance(u.id)");
  s+=`\nasync function api(){throw Error('Use the secure EDMIIT workspace for submissions.')}\nconst pagesGateway=${JSON.stringify(gateway)};\nfunction pagesGuidance(id){if(pagesGateway){location.assign(pagesGateway+'/?university='+encodeURIComponent(id)+'#counselling');}else document.querySelector('#edmiit-service-status').scrollIntoView();}\nhome();\nfor(const [selector,fragment,heading] of [['#lead','counselling','Request application guidance'],['[data-loan-form=public]','education-loans','Request education loan guidance']]){const form=document.querySelector(selector);if(!form)throw Error('Expected public form missing');const card=document.createElement('div');card.className=form.className;const h=document.createElement('h3');h.textContent=heading;const p=document.createElement('p');p.textContent=pagesGateway?'Continue to the EDMIIT workspace to complete your enquiry. This public page does not collect personal information.':'Online submissions are not enabled on this public preview yet.';card.append(h,p);if(pagesGateway){const link=document.createElement('a');link.className='btn';link.href=pagesGateway+'/#'+fragment;link.textContent='Continue to enquiry ↗';card.append(link);}form.replaceWith(card);}\nconst note=document.createElement('div');note.id='edmiit-service-status';note.className='section';note.setAttribute('role','status');note.textContent=pagesGateway?'Student and enquiry services are available through the separate EDMIIT workspace. Use fictional test details until production security is approved.':'Public website preview. Student login and online enquiries will be enabled after the secure gateway is configured.';document.querySelector('footer').before(note);\n`;
 }
 if(f==='v8.js')s=s.replace('Local review environment. Do not submit confidential documents or financial identifiers.','Public preview. Do not submit confidential documents or financial identifiers.').replace('International education · Local review release','International education · Public preview');
 writeFileSync(path.join(dir,'static',f),f.endsWith('.css')?s.replaceAll('/static/','./'):transform(s));
}
for(const f of readdirSync(path.join(root,'static'))){if(/^(logo\.webp|photo-[a-z]+\.jpg)$/.test(f))copyFileSync(path.join(root,'static',f),path.join(dir,'static',f));}
const original=readFileSync(path.join(root,'static/index.html'),'utf8');let html=original.replace(/<script src="\/static\/[^"<>]+"><\/script>/g,'');
html=transform(html).replace('</head>',`<link rel="canonical" href="${site}"><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Organization',name:'EDMIIT',url:site,sameAs:['https://x.com/edmiit','https://www.youtube.com/@EDMIIT','https://www.instagram.com/edmiit.in/','https://www.facebook.com/profile.php?id=61597289234641']})}</script></head>`).replace('</body>',scripts.map(f=>`<script src="./static/${f}"></script>`).join('')+'<noscript>JavaScript is required for the interactive EDMIIT university directory.</noscript></body>');
// Default to noindex for the preview. Enable public indexing only after domain/content approval.
const indexed=process.env.EDMIIT_ALLOW_INDEXING==='true'&&new URL(site).hostname!=='amoghchowdary.github.io';
if(!indexed)html=html.replace('</head>','<meta name="robots" content="noindex,follow"></head>');
writeFileSync(path.join(dir,'index.html'),html);writeFileSync(path.join(dir,'.nojekyll'),'');
writeFileSync(path.join(dir,'robots.txt'),`User-agent: *\nAllow: /\nDisallow: /student\nDisallow: /workspace/\n${indexed?'Sitemap: '+site+'sitemap.xml\n':''}`);
if(indexed)writeFileSync(path.join(dir,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}</loc></url></urlset>`);
writeFileSync(path.join(dir,'404.html'),'<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>EDMIIT | Page not found</title><h1>Page not found</h1><a href="'+site+'">Return to EDMIIT</a>');
console.log(`PASS: public Pages artifact built for ${site}; gateway ${gateway||'not configured (forms disabled)'}`);
