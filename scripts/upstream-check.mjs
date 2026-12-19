import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:5180';const get=async p=>{const r=await fetch(base+p);assert.equal(r.status,200,p);return r};
const search=await(await get('/api/proteins?q=insulin')).json();assert.ok(search.results.length);
const model=await(await get('/api/proteins/P01308/model')).json();assert.equal(model.protein.sequence.length,model.protein.residues.length);assert.ok(model.pdb.startsWith('HEADER'));
const cached=await(await get('/api/proteins/P01308/model')).json();assert.equal(model.protein.source.downloadedAt,cached.protein.source.downloadedAt);
const meta=await(await get('/api/rcsb/4HHB')).json();const pdb=await(await get('/api/rcsb/4HHB/structure')).text();assert.ok(pdb.includes('ATOM  '));
const result={status:'PASS',checkedAt:new Date().toISOString(),checks:['UniProt live query via backend','AlphaFold insulin model and sequence mapping','model cache reuse','RCSB metadata and structure proxy'],sample:{uniprot:search.results.length,insulinLength:model.protein.sequence.length,pdb:'4HHB',rcsbTitle:meta.data.struct.title}};await writeFile('qa/v2/upstream-result.json',JSON.stringify(result,null,2));console.log(result);
