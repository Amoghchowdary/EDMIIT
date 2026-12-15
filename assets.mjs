import {writeFile,mkdir,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const items=[['campus',8199659],['study',6929272],['flight',2363809],['consult',3184291]];
await Promise.all(items.map(async ([name,id])=>{const file=path.join(root,'static',`photo-${name}.jpg`);try{if((await stat(file)).size>10000)return}catch{};try{const r=await fetch(`https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=2400`,{signal:AbortSignal.timeout(9000)});if(!r.ok||!r.headers.get('content-type')?.includes('image/'))throw Error('Image unavailable');const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length<10000||bytes.length>18000000)throw Error('Unexpected asset size');await writeFile(file,bytes);console.log(`Cached ${name} photography (2400px source request)`)}catch(e){console.warn(`Photo ${name} not cached: ${e.message}. Online fallback remains configured.`)}}));

