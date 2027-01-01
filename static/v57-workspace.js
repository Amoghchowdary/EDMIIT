/* V57 student-only presentation. No API, permissions, or data model changes. */
const v57Palette=['#132b53','#f2c57c','#dce7cb','#db8e69','#e8e1d6','#d8d4ef','#b7d8e4','#284b46','#f6e5cf'];
function v57Tile(label,value,icon,detail=''){
 return `<article class="v25-stat v57-record-tile"><div><span>${esc(label)}</span><i aria-hidden="true">${v38Icon(icon)}</i></div><strong>${esc(value)}</strong>${detail?'<small>'+esc(detail)+'</small>':''}</article>`;
}
function v57StatusCounts(requests){
 const counts=new Map();for(const request of requests||[]){const status=String(request.status||'Not recorded');counts.set(status,(counts.get(status)||0)+1);}
 return [...counts].map(([label,n],i)=>({label,n,color:v57Palette[i%v57Palette.length]}));
}
function v57Day(value){
 if(!value||!Number.isFinite(Date.parse(value)))return '';
 return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
}
function v57Activity(d,initial={}){
 const grouped=new Map();
 function add(value,type,label){const day=v57Day(value);if(!day)return;
  const item=grouped.get(day)||{day,account:[],documents:[]};item[type].push(label);grouped.set(day,item);}
 add(d.accountCreatedAt,'account','Account created');
 add(initial.onboarding_completed_at,'account','Profile completed');
 add(d.loginAt,'account','Current login');
 for(const doc of d.documents||[])add(doc.uploaded_at,'documents',docTypes[doc.kind]||doc.kind);
 return [...grouped.values()].sort((a,b)=>a.day.localeCompare(b.day));
}
function v57ActionCharts(d,initial){
 const counts=v57StatusCounts(d.requests),total=counts.reduce((n,r)=>n+r.n,0);
 let position=0;const segments=counts.map(r=>{const start=position;position+=r.n/total*100;return r.color+' '+start+'% '+position+'%';});
 const activity=v57Activity(d,initial),max=Math.max(1,...activity.map(r=>r.account.length+r.documents.length));
 return `<div class="v57-action-charts"><section class="panel v36-chart-card"><h3>Application status</h3><p>Current status of your recorded applications</p><div class="v36-donut-wrap"><div class="v36-donut" style="--ring:${total?'conic-gradient('+segments.join(',')+')':'#e8e1d6'}" role="img" aria-label="${esc(total?counts.map(r=>r.label+': '+r.n).join(', '):'No applications recorded')}"><div><strong>${total}</strong><small>Applications</small></div></div><div class="v36-legend">${counts.map(r=>`<div><i style="--swatch:${r.color}"></i><span>${esc(r.label)}</span><strong>${r.n}</strong></div>`).join('')||'<p>No applications recorded yet.</p>'}</div></div></section><section class="panel v36-chart-card"><h3>Account and document activity</h3><p>Actual recorded dates (IST) — account creation, profile completion, current login and document uploads.</p><div class="v57-chart-legend"><span><i></i> Account events</span><span><i></i> Documents uploaded</span></div>${activity.length?`<div class="v57-activity-graph" role="list" aria-label="Account and document events by date">${activity.map(r=>`<div class="v57-activity-row" role="listitem"><time datetime="${esc(r.day)}">${esc(v25Date(r.day))}</time><div><div class="v57-bar" aria-label="${r.account.length} account events, ${r.documents.length} document uploads"><i style="width:${r.account.length/max*100}%"></i><i style="width:${r.documents.length/max*100}%"></i></div><small>${esc([...r.account,...r.documents.map(x=>'Uploaded: '+x)].join(' · '))}</small></div><strong>${r.account.length+r.documents.length}</strong></div>`).join('')}</div>`:'<p>No dated account or document activity recorded yet.</p>'}</section></div>`;
}
// Replace only the old global student milestone visualization and duplicate date list.
// The original assigned guidance, per-application timeline, tasks and their bindings remain.
v25Action=function(d,initial){
 const original=v36OriginalAction(d,initial);
 const start='<div class="v25-two"><section class="panel"><h3>Account and document activity</h3>';
 const i=original.indexOf(start),end=original.indexOf('</section>',i);
 if(i<0||end<0)throw Error('Action plan layout contract changed');
 return original.slice(0,i)+v57ActionCharts(d,initial)+'<div class="v25-two v57-guidance">'+original.slice(end+10);
};
v25FeeRecords=function(d){
 const fees=d.fees||[],totals=new Map();
 for(const f of fees){const t=totals.get(f.currency)||[0,0,0,0];[f.amount_minor,f.scholarship_minor,f.paid_minor,f.balance_minor].forEach((n,i)=>t[i]+=Number(n)||0);totals.set(f.currency,t);}
 const sums=[...totals].map(([currency,t])=>`<section aria-label="${esc(currency)} totals"><h3>${esc(currency)} totals</h3><div class="v25-stat-grid v57-fee-grid">${['Total fee','Scholarship recorded','Paid','Outstanding'].map((label,i)=>v57Tile(label,v25Money(currency,t[i]),'Fee records')).join('')}</div></section>`).join('');
 const records=fees.map(f=>`<section class="panel v57-fee-record"><div class="v25-section-head"><h3>${esc(f.label)}</h3>${v25Status(f.status)}</div><div class="v25-stat-grid v57-fee-grid">${[['Original fee',f.amount_minor],['Scholarship',f.scholarship_minor],['Paid',f.paid_minor],['Balance',f.balance_minor]].map(([label,n])=>v57Tile(label,v25Money(f.currency,n),'Fee records')).join('')}</div><h4>Receipts</h4>${f.receipts?.length?`<div class="v25-stat-grid v57-receipt-grid">${f.receipts.map(r=>v57Tile('Receipt '+r.reference,v25Money(f.currency,r.amount_minor),'Fee records',v25Date(r.paid_at))).join('')}</div>`:`<p>${f.legacyPaid?'Legacy staff-entered paid status; receipt reference not yet recorded.':'No receipt recorded.'}</p>`}</section>`).join('');
 return sums+(records||'<section class="panel"><h3>Fee and receipt records</h3><p>No fee records yet.</p></section>')+'<p class="v25-muted">Records are entered by EDMIIT staff. No online payment is processed here.</p>';
};
// Retain the existing immutable submission forms, data hooks, consent and OCR flow.
// Saved entries remain in the grid even when the selector changes.
const v57OriginalVault=v12Vault;
v12Vault=function(d){
 const html=v57OriginalVault(d),counts=v46VaultCounts(d.documents);
 return html.replace('panel v40-vault v43-vault','panel v40-vault v43-vault v57-vault')
  .replace('<div class="v46-vault-summary"><div><span>Documents added</span><strong data-v46-vault-added>','<div class="v25-stat-grid v57-vault-summary"><article class="v25-stat"><div><span>Documents added</span><i aria-hidden="true">'+v38Icon('Document vault')+'</i></div><strong data-v46-vault-added>')
  .replace('</strong></div><div><span>Pending</span><strong data-v46-vault-pending>','</strong></article><article class="v25-stat"><div><span>Pending</span><i aria-hidden="true">'+v38Icon('Action plan')+'</i></div><strong data-v46-vault-pending>')
  .replace('</strong></div></div><label class="field v43-vault-picker">','</strong></article></div><label class="field v43-vault-picker">')
  .replace('class="v12-doc-grid v25-vault-grid" hidden','class="v12-doc-grid v25-vault-grid v25-stat-grid"'+(counts.added.size?'':' hidden'))
  .replace(/<article class="v12-doc v40-document" ([^>]+) data-v41-file-state="saved" hidden>/g,'<article class="v12-doc v40-document v25-stat v57-saved-document" $1 data-v41-file-state="saved">');
};
v43ShowVault=function(c,kind){
 const selected=vaultTypes.includes(kind)?kind:'',cards=[...c.querySelectorAll('[data-v25-vault-card]')];
 const grid=c.querySelector('#v43-vault-grid'),guide=c.querySelector('[data-v43-vault-guide]');
 let visible=0,upload=false;
 for(const card of cards){const saved=card.dataset.v41FileState==='saved',chosen=card.dataset.v25VaultCard===selected;card.hidden=!saved&&!chosen;if(!card.hidden)visible++;if(chosen&&!saved)upload=true;}
 if(grid)grid.hidden=visible===0;if(guide)guide.hidden=!upload;return selected;
};
const v57OriginalCommit=v44CommitVaultDocument;
v44CommitVaultDocument=function(card,record){
 const ok=v57OriginalCommit(card,record);
 if(ok){card.classList.add('v25-stat','v57-saved-document');card.hidden=false;const root=card.closest('.v57-vault');if(root)v43ShowVault(root,root.querySelector('#v25-vault-type')?.value||'');}
 return ok;
};
