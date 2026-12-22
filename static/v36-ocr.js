// Self-hosted device OCR; raw certificate text is sent only to the authenticated EDMIIT parser.
const v36AssetRoot=typeof document!=='undefined'&&document.currentScript?.src?new URL('./',document.currentScript.src).href:'';
const v36LocalAvailable=()=>!!(v36AssetRoot&&typeof WebAssembly!=='undefined'&&typeof Worker!=='undefined');
const v37OCRLimits=Object.freeze({fileBytes:10*1024*1024,pages:20,text:200000,deadline:240000});
let v36Loader;
function v36LoadOCR(){return v36Loader??=(new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=v36AssetRoot+'ocr/tesseract.min.js';s.onload=()=>resolve(window.Tesseract);s.onerror=()=>reject(Error('Device scan could not start.'));document.head.append(s);})).catch(e=>{v36Loader=null;throw e;});}
function v37PDFText(items){
 let text='',lastY=null;
 for(const item of items){if(typeof item.str!=='string')continue;const y=item.transform?.[5];if(lastY!==null&&Number.isFinite(y)&&Math.abs(y-lastY)>2&&!text.endsWith('\n'))text+='\n';text+=item.str+(item.hasEOL?'\n':' ');lastY=Number.isFinite(y)?y:null;}
 return text;
}
async function v36ExtractFile(file,onProgress=()=>{}){
 if(!v36LocalAvailable())throw Error('Device scan unavailable');if(file.size>v37OCRLimits.fileBytes)throw Error('File exceeds 10 MB');
 const base=v36AssetRoot+'ocr/';let worker,pdf,expired=false,timer,totalPages=1,completed=0;const parts=[];
 const snapshot=()=>({text:parts.join('\n'),pagesProcessed:completed,totalPages});
 const job=(async()=>{
  async function recognize(image){if(expired)throw Error('Scan timed out');if(!worker){const T=await v36LoadOCR();if(expired)throw Error('Scan timed out');worker=await T.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.js',langPath:base,gzip:true,cacheMethod:'none',workerBlobURL:false});if(expired){await worker.terminate();throw Error('Scan timed out');}}return (await worker.recognize(image)).data.text;}
  if(file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name||'')){onProgress(1,1);let image=file,bitmap,canvas;try{if(typeof createImageBitmap==='function'){try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});}catch(_){}if(bitmap&&Math.max(bitmap.width,bitmap.height)>3200){const scale=3200/Math.max(bitmap.width,bitmap.height);canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);image=canvas;}}parts.push(await recognize(image));completed=1;return snapshot();}finally{bitmap?.close();if(canvas)canvas.width=canvas.height=0;}}
  const lib=await import(base+'pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
  pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),cMapUrl:base+'cmaps/',cMapPacked:true,standardFontDataUrl:base+'standard_fonts/',wasmUrl:base+'wasm/',iccUrl:base+'iccs/',isEvalSupported:false,enableXfa:false}).promise;
  totalPages=pdf.numPages;const limit=Math.min(v37OCRLimits.pages,totalPages);
  for(let i=1;i<=limit;i++){if(expired)throw Error('Scan timed out');onProgress(i,limit);const p=await pdf.getPage(i);try{const content=await p.getTextContent();let text=v37PDFText(content.items);if(text.trim().length<180){const raw=p.getViewport({scale:1}),viewport=p.getViewport({scale:Math.min(3,2600/Math.max(raw.width,raw.height))}),canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);try{await p.render({canvasContext:canvas.getContext('2d'),viewport,canvas}).promise;const recognized=await recognize(canvas);if(recognized.trim().length>text.trim().length)text=recognized;}finally{canvas.width=canvas.height=0;}}if(expired)throw Error('Scan timed out');parts.push(text);completed=i;}catch(e){if(completed)break;throw e;}finally{p.cleanup();}}
  return snapshot();
 })();
 try{return await Promise.race([job,new Promise((resolve,reject)=>{timer=setTimeout(()=>{expired=true;if(completed)resolve(snapshot());else reject(Error('Device scan timed out'));},v37OCRLimits.deadline);})]);}finally{clearTimeout(timer);expired=true;if(worker)await worker.terminate().catch(()=>{});if(pdf)await pdf.destroy().catch(()=>{});}
}
async function v36PrepareDocument(kind,file,cloudEnabled,onProgress){
 if(v36LocalAvailable()){
  try{if(!file){const r=await api('/api/intake/file?kind='+encodeURIComponent(kind));const binary=atob(r.content);file=new File([Uint8Array.from(binary,x=>x.charCodeAt(0))],r.name||'certificate',{type:r.mime||r.mime_type||(/\.pdf$/i.test(r.name)?'application/pdf':/\.png$/i.test(r.name)?'image/png':'image/jpeg')});}
   const result=await v36ExtractFile(file,onProgress);if(result.text.trim()){const parsed=await api('/api/intake/ocr','POST',{kind,sourceText:result.text.slice(0,v37OCRLimits.text),source:'local-ocr',pagesProcessed:result.pagesProcessed,totalPages:result.totalPages,textTruncated:result.text.length>v37OCRLimits.text});if(parsed.ocr?.status==='review'||!cloudEnabled)return parsed;}
  }catch(e){if(!cloudEnabled)return {ocr:{status:'retry'}};}
 }
 return cloudEnabled?api('/api/intake/ocr','POST',{kind}):{ocr:{status:'retry'}};
}
