import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {validModel} from '../server/library-core.mjs';
await mkdir('server/library-models',{recursive:true});
const proteins=JSON.parse(await readFile('content/library/proteins.json','utf8'));
let manifest={};try{manifest=JSON.parse(await readFile('content/library/models.json','utf8'))}catch{}
const builtin=['P12931','P02144','P04637'];
const candidates=proteins.filter(p=>p.priority&&!builtin.includes(p.id)&&p.sequence.length>=30&&p.sequence.length<=1100).sort((a,b)=>(b.priority-a.priority)||a.sequence.length-b.sequence.length);
const target=100,failures=[];
for(const id of builtin){const p=proteins.find(p=>p.id===id);if(p)manifest[id]={...p.source,path:`public/data/${id}.pdb`,modelVersion:6,builtin:true}}
let cursor=0;
async function worker(){
 while(Object.keys(manifest).length<target&&cursor<candidates.length){
  const p=candidates[cursor++];if(manifest[p.id])continue;
  try{
   let meta;try{const response=await fetch(`https://alphafold.ebi.ac.uk/api/prediction/${p.id}`,{signal:AbortSignal.timeout(15000)});if(response.ok){const arr=await response.json();meta=arr.find(m=>m.uniprotAccession===p.id)||arr[0]}}catch{}
   const version=meta?.latestVersion||6;
   const url=meta?.pdbUrl||`https://alphafold.ebi.ac.uk/files/AF-${p.id}-F1-model_v${version}.pdb`;
   if(!url.startsWith('https://alphafold.ebi.ac.uk/files/'))throw Error('Unexpected model host');
   const response=await fetch(url,{signal:AbortSignal.timeout(35000)});if(!response.ok)throw Error(`HTTP ${response.status}`);
   const pdb=await response.text();if(pdb.length>10000000||!validModel(pdb,p.sequence))throw Error('Model/sequence validation failed');
   // Concurrent workers may complete together; keep the exact target bounded.
   if(Object.keys(manifest).length>=target)break;
   const path=`server/library-models/${p.id}.pdb`;await writeFile(path,pdb);
   manifest[p.id]={pdbUrl:url,path,modelVersion:version,fetchedAt:new Date().toISOString(),length:p.sequence.length,sequenceHash:createHash('sha256').update(p.sequence).digest('hex'),bytes:(await stat(path)).size};
   await writeFile('content/library/models.json',JSON.stringify(manifest,null,2));
   console.log(Object.keys(manifest).length,'/',target,p.gene,p.id,p.sequence.length);
  }catch(e){failures.push({id:p.id,gene:p.gene,error:e.message});console.log('Skip',p.id,e.message)}
  await new Promise(r=>setTimeout(r,300));
 }
}
await Promise.all([worker(),worker(),worker()]);
await writeFile('content/library/models.json',JSON.stringify(manifest,null,2));
await writeFile('content/library/model-import-log.json',JSON.stringify({timestamp:new Date().toISOString(),verified:Object.keys(manifest).length,failures},null,2));
console.log('Verified models:',Object.keys(manifest).length);
