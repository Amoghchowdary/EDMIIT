// Share only public post content. A localhost link is never dispatched externally.
function bindJobShare(root=document.querySelector('[data-share-title]')){
 if(!root)return;
 const box=root.querySelector('.share-text'),message=root.querySelector('[data-share-status]');
 const title=root.dataset.shareTitle,url=root.dataset.shareUrl;
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const original=box.value,text=original+(local?'':'\n\n'+url);
 const shortText=original.length>1400?original.slice(0,1400)+'…\n(Full description available via Copy post.)':original;
 const appText=shortText+(local?'':'\n\n'+url);
 box.value=text;
 root.querySelector('[data-share-whatsapp]').href='https://wa.me/?text='+encodeURIComponent(appText);
 root.querySelector('[data-share-email]').href='mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(appText);
 async function copy(value,label){try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(value);message.textContent=label;}catch{box.value=value;box.focus();box.select();message.textContent='Select and copy the text using your device.';}}
 root.querySelector('[data-share-copy]').onclick=()=>copy(text,'Post copied.');
 root.querySelector('[data-share-link]').onclick=()=>copy(url,local?'Local preview link copied.':'Link copied.');
 const native=root.querySelector('[data-share-native]');
 if(typeof navigator.share==='function'){native.hidden=false;native.onclick=async()=>{try{await navigator.share({title,text:original,...(local?{}:{url})});message.textContent='Share sheet completed.';}catch(e){if(e.name!=='AbortError')message.textContent='Sharing was unavailable. Copy the post instead.';}}}
}
bindJobShare();
