import {readFile,writeFile,stat} from 'node:fs/promises';
import {classify,categoryInfo} from '../server/library-core.mjs';
const proteins=JSON.parse(await readFile('content/library/proteins.json','utf8'));
const curated=JSON.parse(await readFile('content/curated.json','utf8'));
const overrides={TNF:'immune',CCL2:'immune',CXCL8:'immune',CXCL12:'immune',CXCR4:'immune',FOXP3:'immune',TTR:'transport',EPO:'metabolism',SNCA:'neural',APP:'neural',MAPT:'neural',PRNP:'neural',HTT:'neural',BDNF:'neural',NGF:'neural',CALM1:'signal',STAT3:'signal',SMAD3:'signal',SMAD4:'signal',KRAS:'cancer',HRAS:'cancer',NRAS:'cancer',PTEN:'cancer',RB1:'cancer',MDM2:'cancer'};
for(const p of proteins){const c=curated.find(c=>c.id===p.id);p.categoryKey=c?Object.keys(categoryInfo).find(k=>categoryInfo[k].name===c.category)||classify(p):overrides[p.gene]||classify(p);p.category=categoryInfo[p.categoryKey].name}
await writeFile('content/library/proteins.json',JSON.stringify(proteins));
const manifest=JSON.parse(await readFile('content/library/manifest.json','utf8'));manifest.counts=Object.fromEntries(Object.keys(categoryInfo).map(k=>[k,proteins.filter(p=>p.categoryKey===k).length]));manifest.editorialGuideCount=proteins.filter(p=>p.editorial?.summary).length;
manifest.bytes=(await stat('content/library/proteins.json')).size;
await writeFile('content/library/manifest.json',JSON.stringify(manifest,null,2));
console.log('Indexed',proteins.length,'guides',manifest.editorialGuideCount,manifest.counts);
