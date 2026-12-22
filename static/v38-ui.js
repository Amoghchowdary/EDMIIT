/* V38 presentation: no additional network calls. */
const v38ChecklistAvailable=false;
function v38Icon(name){
 const paths={
 'Overview':'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 'Messages':'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 10 10 0 0 1-4-.9L3 21l1.6-4.7A8.4 8.4 0 0 1 3 11.5 9 9 0 0 1 12 3a9 9 0 0 1 9 8.5Z"/><path d="M8 10h8M8 14h5"/>',
 'Personal details':'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2"/>',
 'Applications':'<rect x="3" y="6" width="18" height="15" rx="3"/><path d="M8 6V3h8v3M3 12h18M10 12v2h4v-2"/>',
 'Action plan':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2M5 4l2-2M19 4l-2-2"/>',
 'Fee records':'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
 'Education loans':'<path d="m2 9 10-6 10 6-10 6-10-6Zm4 3v6c4 3 8 3 12 0v-6M22 9v7"/>',
 'Document vault':'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 'Document studio':'<path d="M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M12 12l8-8 2 2-8 8-4 1 2-3Z"/>'
 };
 return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.Overview)+'</svg>';
}
function v38LoanDownload(){
 return v25Heading('Education loans')+'<section class="panel v38-loan-document" data-v38-loan-document><div class="v38-loan-icon">'+v38Icon('Document vault')+'</div><div><h3>Education loan checklist</h3>'+(v38ChecklistAvailable?'<p>Download the EDMIIT checklist to prepare your documents.</p><a class="btn" href="/static/education-loan-checklist.pdf" download>Download checklist (PDF)</a>':'<p>The checklist will be available once EDMIIT publishes it.</p>')+'</div></section>';
}
