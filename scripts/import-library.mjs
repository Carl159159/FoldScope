import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {normalizeEntry,categoryInfo} from '../server/library-core.mjs';
await mkdir('content/library',{recursive:true});
const limit=Number(process.env.LIBRARY_LIMIT||3500),map=new Map();
const filename='content/library/proteins.json';
try{for(const p of JSON.parse(await readFile(filename,'utf8')))map.set(p.id,p)}catch{}
const fields='accession,id,protein_name,gene_names,organism_name,length,sequence,cc_function,cc_disease,cc_subcellular_location,cc_pathway,ft_domain,ft_region,ft_act_site,ft_binding,xref_pdb,xref_geneid,xref_genewiki,keyword,protein_families';
let url='https://rest.uniprot.org/uniprotkb/search?'+new URLSearchParams({query:'(organism_id:9606) AND (reviewed:true)',format:'json',size:'500',fields,sort:'annotation_score desc'});
let previous={};try{previous=JSON.parse(await readFile('content/library/manifest.json','utf8'))}catch{}
let pages=0,total=previous.upstreamTotal||0;
while(url&&map.size<limit){
 let response;
 for(let attempt=0;attempt<4;attempt++){
  try{response=await fetch(url,{signal:AbortSignal.timeout(90000),headers:{'User-Agent':'FoldScope-Education/3.0'}});if(!response.ok)throw Error(`HTTP ${response.status}`);break}
  catch(e){if(attempt===3)throw e;await new Promise(r=>setTimeout(r,1000*(attempt+1)))}
 }
 const body=await response.json(),fetchedAt=new Date().toISOString();total=Number(response.headers.get('x-total-results'));
 for(const u of body.results){const p=normalizeEntry(u,fetchedAt);if(p.reviewed&&p.organism==='Homo sapiens'&&p.sequence)map.set(p.id,p)}
 pages++;url=response.headers.get('link')?.match(/<([^>]+)>; rel="next"/)?.[1];
 await writeFile(filename,JSON.stringify([...map.values()]));console.log(`Page ${pages}: ${map.size} reviewed human proteins / upstream ${total}`);
 await new Promise(r=>setTimeout(r,300));
}
const counts=Object.fromEntries(Object.keys(categoryInfo).map(k=>[k,[...map.values()].filter(p=>p.categoryKey===k).length]));
await writeFile('content/library/manifest.json',JSON.stringify({...previous,version:3,count:map.size,upstreamTotal:total,fetchedAt:pages?new Date().toISOString():previous.fetchedAt,lastImportAt:new Date().toISOString(),query:'(organism_id:9606) AND (reviewed:true)',source:'https://rest.uniprot.org/uniprotkb/search',license:'UniProt CC BY 4.0',counts,bytes:(await stat(filename)).size},null,2));
console.log('Library saved:',map.size,counts);
