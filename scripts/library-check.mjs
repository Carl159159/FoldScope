import assert from 'node:assert/strict';
import {readFile,access,mkdir,writeFile} from 'node:fs/promises';
import {validModel} from '../server/library-core.mjs';
const proteins=JSON.parse(await readFile('content/library/proteins.json','utf8')),models=JSON.parse(await readFile('content/library/models.json','utf8'));
assert.ok(proteins.length>=3500);assert.equal(new Set(proteins.map(p=>p.id)).size,proteins.length);assert.equal(Object.keys(models).length,100);
for(const p of proteins){assert.equal(p.reviewed,true,p.id);assert.equal(p.organism,'Homo sapiens',p.id);assert.match(p.sequence,/^[A-Z]+$/);assert.ok(p.source.downloadedAt);const cover=await readFile(`public/art/library/${p.id}.svg`,'utf8');assert.ok(cover.includes(models[p.id]?'Cα 结构投影':'非预测结构'),p.id)}
for(const [id,m] of Object.entries(models)){const p=proteins.find(p=>p.id===id),pdb=await readFile(m.path,'utf8');assert.equal(validModel(pdb,p.sequence),true,id)}
const news=JSON.parse(await readFile('content/news.json','utf8'));for(const n of news){assert.ok(n.image&&n.imageSource&&n.imageFetchedAt,n.id);await access('public'+n.image);assert.match(n.url,/^https:/)}
const base='http://127.0.0.1:5180/api',get=async path=>{const r=await fetch(base+path);assert.equal(r.status,200,path);return r.json()};
const stats=await get('/library/stats');assert.equal(stats.count,proteins.length);assert.equal(stats.modelCount,100);assert.equal(stats.categories.reduce((a,c)=>a+c.count,0),proteins.length);
const first=await get('/library'),second=await get('/library?page=2');assert.equal(first.results.length,12);assert.equal(second.results.length,12);assert.ok(!first.results.some(p=>second.results.some(q=>q.id===p.id)));assert.ok(!('sequence'in first.results[0]));
assert.equal((await get('/library?q=P01308')).results[0].id,'P01308');assert.ok((await get('/library?q=胰岛素')).results.some(p=>p.id==='P01308'));
const category=await get('/library?categories=oxygen,cancer');assert.equal(category.total,stats.categories.filter(c=>['oxygen','cancer'].includes(c.key)).reduce((a,c)=>a+c.count,0));assert.ok(category.results.every(p=>['oxygen','cancer'].includes(p.categoryKey)));
assert.equal((await get('/library?modeled=true')).total,100);const percent=await get('/library?q=%25');assert.ok(percent.total>0&&percent.total<100);assert.equal((await get('/library?q=__NoSuchProtein__')).total,0);
const p=await get('/proteins/P01308'),model=await get('/proteins/P01308/model');assert.equal(p.title,'胰岛素');assert.equal(p.sequence.length,110);assert.equal(model.offline,true);assert.equal(model.protein.residues.length,110);
const result={status:'PASS',entries:proteins.length,models:Object.keys(models).length,covers:proteins.length,news:news.length,checks:['all entries are reviewed human proteins with sources','unique accessions and sequence data','100 PDB models match complete sequences','all model/concept covers correctly labelled','news image files and provenance','SQLite search, pagination, categories and model filters','offline insulin model and detail']};
await mkdir('qa/v3',{recursive:true});await writeFile('qa/v3/library-result.json',JSON.stringify(result,null,2));console.log(result);
