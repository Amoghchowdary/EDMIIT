// Student workspace presentation layer; original forms and permissions remain intact.
const v36Tracked=new Set();
function v36TrackTab(tab,uid){const key=String(uid)+':'+tab;if(v36Tracked.has(key))return;v36Tracked.add(key);const token=typeof portalToken==='undefined'?null:portalToken;setTimeout(()=>{if(!token||token!==portalToken){v36Tracked.delete(key);return;}void api('/api/student/activity','POST',{section:tab},token).catch(()=>v36Tracked.delete(key));},650);}
const v36OriginalApplications=v25Applications;
v25Applications=function(d,initial){
 const html=v36OriginalApplications(d,initial);
 return '<div class="v36-applications">'+html.replace('<label class="field">University<select name="country"', '<label class="field v36-search-field">Search university<input type="search" data-v36-uni-search placeholder="Search by name" autocomplete="off"></label><label class="field">University<select name="country"')+'</div>';
};
const v36OriginalPersonal=v25Personal;
v25Personal=function(...args){return v36OriginalPersonal(...args).replace('<section class="panel v32-scanner','<div class="v36-profile-grid"><section class="panel v32-scanner').replace('<section class="panel"><div class="v25-section-head"><h3>Academic preferences','</div><section class="panel v36-preferences"><div class="v25-section-head"><h3>Academic preferences');};
const v36OriginalMessage=v12MessagePanel;
v12MessagePanel=function(messages,staff=false,uid){
 if(staff)return v36OriginalMessage(messages,staff,uid);
 return `<section class="v36-chat v41-chat"><div class="v36-chat-main"><header><span class="v36-avatar v39-brand-avatar"><img src="/static/logo.webp" alt="EDMIIT" width="88" height="28" decoding="async"></span><h3>Admissions</h3></header><div class="v12-message-list v36-chat-list" role="log" aria-label="Conversation" aria-live="polite">${messages.map(m=>`<article class="v36-bubble ${m.sender==='staff'?'received':'sent'}"><small>${m.sender==='staff'?'Team':'You'} · ${esc(v25Date(m.created_at))}</small><p>${esc(m.body)}</p></article>`).join('')||'<div class="v36-empty">Ask about your application or documents.</div>'}</div><form id="v12-message-form"><textarea name="body" aria-label="Message" placeholder="Write a message…" required maxlength="1000"></textarea><div class="v36-composer"><small>Never share passwords or document identifiers.</small><button class="btn" type="submit">Send message</button></div><p class="msg" role="status"></p></form></div></section>`;
};
const v36OriginalBindMessages=v12BindMessages;
v12BindMessages=function(c,...args){v36OriginalBindMessages(c,...args);const list=c.querySelector('.v36-chat-list');if(list)list.scrollTop=list.scrollHeight;};
// V46: ordered milestones with actual server timestamps and one shared chart denominator.
const v46StageNames=[['login','Login'],['personal','Personal details'],['documents','Document submission'],['shortlist','University shortlisting'],['offer','Offer from university'],['loan_start','Start education loan'],['unconditional','Unconditional offer from university'],['loan_complete','Education loan sanction and disbursement'],['deposit','Initial deposit to secure university seat'],['interviews','University interviews (if scheduled)'],['cas_payment','Payment for CAS'],['cas_document','CAS document received'],['health','Health certificate / TB test'],['ihs_visa_slot','IHS and visa slot booking'],['visa_interview','Visa interview'],['visa_status','Visa status'],['flight','Flight booking'],['enrollment','Enrollment']];
const v46JourneyPalette=[['Completed','#284b46'],['In progress','#e98929'],['Pending','#b9c5d4'],['Not applicable','#d8d4ef']];
function v46Journey(d){
 const records=Array.isArray(d.journey)?d.journey:[];
 return v46StageNames.map(([key,label])=>{const r=records.find(x=>x.key===key)||{};return {...r,key,label,status:v46JourneyPalette.some(x=>x[0]===r.status)?r.status:'Pending',at:r.at||''};});
}
function v46JourneyTime(value){
 if(!value||!Number.isFinite(Date.parse(value)))return 'Not recorded';
 return new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(value))+' IST';
}
function v36ActionCharts(d){
 const stages=v46Journey(d),counts=v46JourneyPalette.map(([label,color])=>({label,color,n:stages.filter(x=>x.status===label).length})),done=counts[0].n,applicable=stages.length-counts[3].n;
 const segments=stages.flatMap((x,i)=>{const start=i*100/stages.length,end=(i+1)*100/stages.length,color=v46JourneyPalette.find(([status])=>status===x.status)[1];return [color+' '+start+'% '+(end-.35)+'%','#fff '+(end-.35)+'% '+end+'%'];});
 return `<div class="v46-journey-layout"><section class="panel v36-chart-card v46-journey-chart"><h3>Action plan review</h3><p class="v46-chart-key">18 segments · one per milestone</p><div class="v36-donut-wrap"><div class="v36-donut" style="--ring:conic-gradient(${segments.join(',')})" role="img" aria-label="${esc(counts.map(x=>x.label+': '+x.n).join(', '))}"><div><strong>${done}/${applicable}</strong><small>Completed</small></div></div><div class="v36-legend">${counts.map(x=>`<div><i style="--swatch:${x.color}"></i><span>${x.label}</span><strong>${x.n}</strong></div>`).join('')}</div></div><p class="v46-journey-range"><strong>Login:</strong> ${esc(v46JourneyTime(stages[0].at))}<br><strong>Enrollment:</strong> ${esc(v46JourneyTime(stages.at(-1).at))}</p></section><section class="panel v46-journey-flow"><h3>Portal activity</h3><p>Milestone flow · recorded timestamps (IST)</p><ol>${stages.map((x,i)=>`<li data-v46-stage="${x.key}" data-status="${esc(x.status)}"><span class="v46-step-number">${i+1}</span><div><h4>${esc(x.label)}</h4><small>${esc(v46JourneyTime(x.at))}${x.source?' · '+esc(x.source):''}</small>${x.note?`<p>${esc(x.note)}</p>`:''}</div><span class="v46-stage-status">${esc(x.status)}</span></li>`).join('')}</ol></section></div>`;
}
function v46AdminJourney(s){
 const stages=v46Journey(s);
 return `<section class="v7-admin-block v46-admin-journey"><h4>Student journey milestones</h4><p>Record confirmed milestones and optional steps. Login and personal details are recorded automatically.</p>${stages.map((x,i)=>`<details class="v46-admin-stage"><summary>${i+1}. ${esc(x.label)} · ${esc(x.status)}</summary><p>${esc(v46JourneyTime(x.at))}${x.source?' · '+esc(x.source):''}</p>${['login','personal'].includes(x.key)?'':`<form data-v7-action="plan" data-uid="${s.id}"><input type="hidden" name="journey_stage" value="${x.key}"><label class="field">Status<select name="journey_status">${['Pending','In progress','Completed',...(x.optional?['Not applicable']:[])].map(status=>`<option ${x.status===status?'selected':''}>${status}</option>`).join('')}</select></label><label class="field">Note<input name="journey_note" maxlength="300" value="${esc(x.note||'')}"></label><button type="submit" class="btn">Save milestone</button><p class="msg" role="status"></p></form>`}</details>`).join('')}</section>`;
}
const v36OriginalAction=v25Action;v25Action=function(d,initial){return v36OriginalAction(d,initial).replace('<div class="v25-two">',v36ActionCharts(d)+'<div class="v25-two v36-action-details">');};
const v36OriginalFees=v25FeeRecords;v25FeeRecords=function(d){return '<div class="v36-fees">'+v36OriginalFees(d)+'</div>';};
const v36OriginalLoan=v25LoanChecklist;v25LoanChecklist=function(d){return `<section class="panel v36-loan-guide"><div><h3>Prepare for your education loan</h3><p>EDMIIT’s guide to organising your application before speaking with a lender.</p><small>Requirements vary by lender and country.</small></div><video controls playsinline preload="metadata" aria-label="EDMIIT education loan preparation guide" src="${esc((typeof v36AssetRoot!=='undefined'?v36AssetRoot:'')+'edmiit-loan-guide.mp4')}"></video></section>`+v36OriginalLoan(d);};
