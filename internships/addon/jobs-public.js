(async()=>{
 const root=document.getElementById('job-view'),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const id=new URLSearchParams(location.search).get('job'),rpc=window.edmiitI56Rpc,site=window.EDMIIT_I56.site;
 const detailUrl=p=>'/internships/jobs/?job='+encodeURIComponent(p.id);
 try{
  if(id){
   if(!/^j[0-9a-f]{32}$/.test(id))throw Error('This job is not available.');
   const p=await rpc('/api/internships/job?id='+encodeURIComponent(id));
   document.title=p.title+' | EDMIIT';
   const fields=[['Sector',p.sector],['Location',p.location],['Work mode',p.mode],['Duration',p.duration],['Compensation',p.compensation],['Apply by',p.deadline]];
   const shareText=['EDMIIT — Internship opportunity',p.title,p.sector,[p.location,p.mode,p.duration,p.compensation].filter(Boolean).join(' · '),p.deadline?'Apply by: '+p.deadline:'','Role description: '+p.description,'Responsibilities: '+p.responsibilities,'Eligibility: '+p.eligibility].filter(Boolean).join('\n\n');
   const url=new URL('internships/jobs/?job='+encodeURIComponent(p.id),site).href;
   root.innerHTML='<p><a href="/internships/?view=explore">← Explore internships in portal</a></p><article class="job-detail"><div class="job-hero"><span class="job-badge">Published internship</span><h1>'+esc(p.title)+'</h1><p>'+esc(p.sector)+'</p><a class="job-primary" href="/get-started/?job='+encodeURIComponent(p.id)+'">Get Started · Apply →</a></div><dl class="job-facts">'+fields.filter(x=>x[1]).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'+[['Role description',p.description],['Responsibilities',p.responsibilities],['Eligibility',p.eligibility]].map(([k,v])=>'<section class="job-body"><h2>'+esc(k)+'</h2><p class="preserve">'+esc(v)+'</p></section>').join('')+'<div class="job-share" data-share-title="'+esc(p.title)+'" data-share-url="'+esc(url)+'"><h2>Share this opportunity</h2><textarea class="share-text" readonly rows="5" aria-label="Shareable post text">'+esc(shareText)+'</textarea><div class="job-actions"><a data-share-whatsapp class="job-whatsapp" href="#" target="_blank" rel="noopener noreferrer">WhatsApp</a><a data-share-email href="#">Email</a><button type="button" data-share-native hidden>More apps</button><button type="button" data-share-copy>Copy post</button><button type="button" data-share-link>Copy link</button></div><p data-share-status role="status"></p></div></article>';
   bindJobShare(root.querySelector('[data-share-title]'));
  }else{
   const posts=await rpc('/api/internships/jobs');
   root.innerHTML='<div class="job-list-heading"><p class="job-kicker">EDMIIT internships</p><h1>Published internships</h1><p>Browse available openings.</p></div>'+(posts.length?'<div class="job-grid">'+posts.map(p=>'<article class="job-card"><span class="job-badge">'+esc(p.sector)+'</span><h2>'+esc(p.title)+'</h2><p>'+esc([p.location,p.mode,p.duration].filter(Boolean).join(' · '))+'</p><a class="job-primary" href="'+detailUrl(p)+'">Read job post →</a></article>').join('')+'</div>':'<div class="job-empty"><h2>No internships are currently published</h2><p>Check back for new opportunities.</p></div>');
  }
 }catch(e){root.innerHTML='<div class="job-empty"><h1>Job posts unavailable</h1><p>'+esc(e.message)+'</p><a class="job-primary" href="/internships/?view=explore">Explore internships</a></div>'}
})();
