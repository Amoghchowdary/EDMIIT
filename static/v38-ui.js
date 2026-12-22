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

/* V39: document-specific pictograms; only trusted static SVG markup. */
const v39DocumentPaths=Object.freeze({
 passport:'<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 2.5v19"/><circle cx="13.5" cy="10.5" r="3.5"/><path d="M10 10.5h7M13.5 7c1.5 1.9 1.5 5.1 0 7M13.5 7c-1.5 1.9-1.5 5.1 0 7M11 17h5"/>',
 ssc:'<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-5h6v5M12 5V2l4 1-4 1"/><path d="M8 12h1m6 0h1"/><circle cx="12" cy="10" r="1.5"/>',
 inter:'<path d="m2 8 10-5 10 5-10 5-10-5ZM6 10v5c3 3 9 3 12 0v-5M22 8v7"/><path d="M8 21h8M10 18v3m4-3v3"/>',
 transcripts:'<rect x="7" y="3" width="13" height="17" rx="2"/><path d="M4 7v13a2 2 0 0 0 2 2h10M10 7h7M10 11h7M10 15h5"/>',
 cmm:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7 7h10M7 11h4M7 15h4M7 18h4M14 11h3v7h-3z"/>',
 provisional:'<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4M13 3v6h6l-6-6ZM19 9v2M8 8h2M8 12h2"/><circle cx="17" cy="17" r="5"/><path d="M17 14v3l2 1"/>',
 degree:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 8h10M7 11h5"/><circle cx="17" cy="15" r="3"/><path d="m15 18-1 4 3-2 3 2-1-4"/>',
 lor:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/><path d="m17 13 1 2 2 .5-1.5 1.5.4 2-1.9-1-1.9 1 .4-2L14 15.5l2-.5 1-2Z"/>',
 sop:'<path d="M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6M7 8h6M7 12h3M7 16h3"/><path d="m12 15 1-4 7-7 2 2-7 7-3 2Z"/>',
 moi:'<circle cx="9" cy="9" r="6"/><path d="M3 9h12M9 3c3 3 3 9 0 12M9 3c-3 3-3 9 0 12"/><path d="M11 17a5 5 0 0 0 5 4h5l-2-3a5 5 0 0 0 2-4 5 5 0 0 0-7-4M16 15h2"/>',
 english_test:'<path d="M3 4h18v13H9l-6 4V4Z"/><path d="m6 13 3-6 3 6M7 11h4M14 11l2 2 3-4"/>',
 declaration:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15l2 2 5-5"/>',
 mos:'<path d="M12 21S3 15.7 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.7-9 12-9 12Z"/><path d="M8 12h8M12 8v8"/>'
});
function v39DocumentSvg(kind){
 const key=Object.hasOwn(v39DocumentPaths,kind)?kind:'transcripts';
 return '<svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+v39DocumentPaths[key]+'</svg>';
}
function v39DocumentIcon(kind){
 const key=Object.hasOwn(v39DocumentPaths,kind)?kind:'transcripts';
 return '<span class="v39-document-icon" data-v39-document="'+key+'" aria-hidden="true">'+v39DocumentSvg(key)+'</span>';
}
