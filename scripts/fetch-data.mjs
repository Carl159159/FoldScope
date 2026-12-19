import {writeFile,mkdir} from 'node:fs/promises';
await mkdir('public/data',{recursive:true});
const entries=[['P12931','SRC','原癌基因酪氨酸激酶','信号转导','从调控区域到催化核心，探索模块化的信号传递。'],['P02144','MB','肌红蛋白','氧气储存','紧凑的球状折叠，构成肌肉中的氧气储存单元。'],['P04637','TP53','肿瘤抑制蛋白 p53','基因组守护','观察高置信度核心与低置信度末端的鲜明对比。']];
const catalog=[];
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(`${r.status} ${url}`);return r;}
for(const [id,gene,title,category,description] of entries){
 const uniprot=await (await get(`https://rest.uniprot.org/uniprotkb/${id}.json`)).json();
 const model={pdbUrl:`https://alphafold.ebi.ac.uk/files/AF-${id}-F1-model_v6.pdb`,latestVersion:6};
 const pdb=await(await get(model.pdbUrl)).text();
 const seq=uniprot.sequence.value;
 const residues=pdb.split('\n').filter(l=>l.startsWith('ATOM  ')&&l.slice(12,16).trim()==='CA').map(l=>({index:Number(l.slice(22,26)),aa3:l.slice(17,20).trim(),confidence:Number(l.slice(60,66)),x:Number(l.slice(30,38)),y:Number(l.slice(38,46)),z:Number(l.slice(46,54))}));
 const features=(uniprot.features||[]).filter(f=>['Domain','Region','Active site','Binding site','Motif'].includes(f.type)).map(f=>({type:f.type,start:f.location.start.value,end:f.location.end.value,description:f.description||f.type})).filter(f=>f.start&&f.end);
 const item={id,gene,title,category,description,sequence:seq,residues,features,function:uniprot.comments?.find(c=>c.commentType==='FUNCTION')?.texts?.[0]?.value||'',organism:uniprot.organism.scientificName,proteinName:uniprot.proteinDescription.recommendedName.fullName.value,source:{uniprot:`https://www.uniprot.org/uniprotkb/${id}/entry`,alphafold:`https://alphafold.ebi.ac.uk/entry/${id}`,pdbUrl:model.pdbUrl,downloadedAt:new Date().toISOString()},modelVersion:model.latestVersion||null};
 await writeFile(`public/data/${id}.pdb`,pdb);await writeFile(`public/data/${id}.json`,JSON.stringify(item,null,2));
 catalog.push({id,gene,title,category,description,length:seq.length});console.log(id,seq.length,residues.length,features.length);
}
await writeFile('public/data/catalog.json',JSON.stringify(catalog,null,2));
