import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
const config=JSON.parse(readFileSync('deployment.json','utf8'));
assert.equal(config.repository,'https://github.com/Amoghchowdary/EDMIIT');
assert(config.appsScriptUrl.endsWith('/exec'));
const build=(site,gateway)=>execFileSync(process.execPath,['build-pages.mjs'],{env:{...process.env,EDMIIT_PAGES_URL:site,EDMIIT_GATEWAY_ORIGIN:gateway,EDMIIT_ALLOW_INDEXING:'false'},stdio:'inherit'});
for(const [site,gateway] of [['https://amoghchowdary.github.io/EDMIIT/',''],['https://example.test/','https://workspace.example.test']]){
 build(site,gateway);const html=readFileSync('dist/index.html','utf8'),app=readFileSync('dist/static/app.js','utf8');
 assert(html.includes('href="./static/style.css"'));assert(html.includes(`href="${site}"`));assert(!html.includes('src="/static/'));assert(!app.includes('/workspace/operations'));assert(!app.includes('LocalPreview!2026'));assert(!app.includes(config.appsScriptUrl));assert(app.includes('forms')||app.includes('form.replaceWith(card)'));assert(app.includes(gateway?`${gateway}/student`:'href="#edmiit-service-status"'));assert(!app.includes('href="/student'));
 assert(readdirSync('dist').every(x=>['index.html','404.html','robots.txt','.nojekyll','sitemap.xml','static'].includes(x)));
 for(const f of readdirSync('dist/static').filter(f=>f.endsWith('.js')))execFileSync(process.execPath,['--check','dist/static/'+f]);
}
console.log('PASS: Pages project-path/custom-domain builds, public-only artifact, exact routes, no backend secrets or admin code, JS syntax');
