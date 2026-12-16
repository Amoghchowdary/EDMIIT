// All .gs files share one Apps Script global namespace. Load the complete module set.
import fs from 'node:fs';
export const gasModuleFiles=()=>fs.readdirSync(new URL('./apps-script/',import.meta.url)).filter(name=>name.endsWith('.gs')).sort();
export const loadGasSource=()=>gasModuleFiles().map(name=>fs.readFileSync(new URL('./apps-script/'+name,import.meta.url),'utf8')).join('\n\n');
