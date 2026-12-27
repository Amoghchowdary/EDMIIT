/* Only a published-post identifier, not a role template, is forwarded. */
(()=>{
 const params=new URLSearchParams(location.search),job=params.get('job'),university=params.get('university');
 const query=new URLSearchParams();if(job&&/^j[0-9a-f]{32}$/.test(job))query.set('job',job);
 if(params.get('view')==='explore'||params.get('view')==='jobs')query.set('view','explore');
 if(query.size)document.getElementById('entry52-internships').href='/internships/?'+query.toString();
 if(university&&/^\d{1,8}$/.test(university))document.getElementById('entry52-student').href='/student/?university='+encodeURIComponent(university);
})();
