import {readFile,writeFile} from 'node:fs/promises';
import {normalizeEntry,categoryInfo} from '../server/library-core.mjs';
const seeds=JSON.parse(await readFile('content/major-proteins.json','utf8'));
const map=new Map(JSON.parse(await readFile('content/library/proteins.json','utf8')).map(p=>[p.id,p]));
for(let i=0;i<seeds.length;i+=20){
 const group=seeds.slice(i,i+20);
 const query=`(${group.map(p=>`gene_exact:${p.gene}`).join(' OR ')}) AND (organism_id:9606) AND (reviewed:true)`;
 const url='https://rest.uniprot.org/uniprotkb/search?'+new URLSearchParams({query,format:'json',size:'100'});
 let response;for(let attempt=0;attempt<3;attempt++){try{response=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error(`HTTP ${response.status}`);break}catch(e){if(attempt===2)throw e}}
 for(const u of (await response.json()).results){const p=normalizeEntry(u);map.set(p.id,p)}
 console.log('Enriched seed batch',i+group.length,'/',seeds.length);await new Promise(r=>setTimeout(r,300));
}
const curated=JSON.parse(await readFile('content/curated.json','utf8'));
for(const p of map.values()){
 const seed=seeds.find(s=>s.gene===p.gene),edit=curated.find(c=>c.id===p.id);
 if(seed){p.editorial={...seed};p.title=seed.title;p.priority=2}
 if(edit){p.editorial={...p.editorial,...edit};p.title=edit.title;p.priority=3;p.category=edit.category;p.categoryKey=Object.entries(categoryInfo).find(([,v])=>v.name===edit.category)?.[0]||p.categoryKey}
}
await writeFile('content/library/proteins.json',JSON.stringify([...map.values()]));
const manifest=JSON.parse(await readFile('content/library/manifest.json','utf8'));manifest.count=map.size;manifest.majorCount=[...map.values()].filter(p=>p.editorial).length;manifest.fetchedAt=new Date().toISOString();manifest.counts=Object.fromEntries(Object.keys(categoryInfo).map(k=>[k,[...map.values()].filter(p=>p.categoryKey===k).length]));
await writeFile('content/library/manifest.json',JSON.stringify(manifest,null,2));console.log('Total',map.size,'major',manifest.majorCount);
