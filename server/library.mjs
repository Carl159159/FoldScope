import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {categoryInfo,pdbResidues,validModel} from './library-core.mjs';

export function createLibrary(db,root){
 const path=resolve(root,'content/library/proteins.json'),modelPath=resolve(root,'content/library/models.json');
 const models=existsSync(modelPath)?JSON.parse(readFileSync(modelPath,'utf8')):{};
 const manifest=existsSync(resolve(root,'content/library/manifest.json'))?JSON.parse(readFileSync(resolve(root,'content/library/manifest.json'),'utf8')):{};
 db.exec(`CREATE TABLE IF NOT EXISTS library_meta(key TEXT PRIMARY KEY,value TEXT);
 CREATE TABLE IF NOT EXISTS library_proteins(id TEXT PRIMARY KEY,gene TEXT,title TEXT,category TEXT,search TEXT,priority INTEGER,modeled INTEGER,payload TEXT);
 CREATE INDEX IF NOT EXISTS library_category ON library_proteins(category,modeled,priority);`);
 if(existsSync(path)){
  const revision=String(statSync(path).mtimeMs)+':'+(existsSync(modelPath)?statSync(modelPath).mtimeMs:0);
  if(db.prepare('SELECT value FROM library_meta WHERE key=?').get('revision')?.value!==revision){
   const rows=JSON.parse(readFileSync(path,'utf8')),insert=db.prepare('INSERT INTO library_proteins VALUES(?,?,?,?,?,?,?,?)');
   db.transaction(()=>{
    db.prepare('DELETE FROM library_proteins').run();
    for(const p of rows){
     const title=p.title||p.proteinName;
     const search=[p.id,p.gene,title,p.proteinName,p.category,p.function,...(p.geneAliases||[]),...(p.alternativeNames||[]),...(p.keywords||[])].join(' ').toLowerCase();
     insert.run(p.id,p.gene,title,p.categoryKey,search,p.priority||0,models[p.id]?1:0,JSON.stringify(p));
    }
    db.prepare('INSERT OR REPLACE INTO library_meta VALUES(?,?)').run('revision',revision);
   })();
  }
 }
 const count=()=>db.prepare('SELECT count(*) n FROM library_proteins').get().n;
 const decorate=p=>({...p,title:p.title||p.proteinName,education:categoryInfo[p.categoryKey]||categoryInfo.other,modelAvailable:!!models[p.id],cover:`/art/library/${p.id}.svg`,coverKind:models[p.id]?'structure':'concept'});
 const get=id=>{const row=db.prepare('SELECT payload FROM library_proteins WHERE id=?').get(id);return row?decorate(JSON.parse(row.payload)):null};
 function summary(p){return {id:p.id,gene:p.gene,title:p.title,proteinName:p.proteinName,category:p.category,categoryKey:p.categoryKey,length:p.sequence.length,summary:p.editorial?.summary||p.education.intro,subtitle:p.editorial?.subtitle||p.proteinName,cover:p.cover,coverKind:p.coverKind,modelAvailable:p.modelAvailable,major:!!p.editorial}}
 function stats(){return {count:count(),modelCount:Object.keys(models).length,majorCount:manifest.majorCount||0,fetchedAt:manifest.fetchedAt,source:'UniProt / Swiss-Prot',license:'CC BY 4.0',categories:db.prepare('SELECT category key,count(*) count FROM library_proteins GROUP BY category').all().map(c=>({...c,...categoryInfo[c.key]}))}}
 function list(query){
  const q=String(query.q||'').trim().toLowerCase().slice(0,120),categories=String(query.categories||'').split(',').filter(c=>categoryInfo[c]);
  const page=Math.max(1,Math.min(10000,Math.floor(Number(query.page)||1))),size=Math.max(1,Math.min(48,Math.floor(Number(query.size)||12)));
  const args=[],where=[];
  if(q){where.push("search LIKE ? ESCAPE '\\'");args.push('%'+q.replace(/[\\%_]/g,'\\$&')+'%')}
  if(categories.length){where.push(`category IN (${categories.map(()=>'?').join(',')})`);args.push(...categories)}
  if(query.modeled==='true')where.push('modeled=1');
  const condition=where.length?' WHERE '+where.join(' AND '):'';
  const total=db.prepare('SELECT count(*) n FROM library_proteins'+condition).get(...args).n;
  const pages=Math.max(1,Math.ceil(total/size)),current=Math.min(page,pages);
  const rows=db.prepare('SELECT payload FROM library_proteins'+condition+' ORDER BY priority DESC,modeled DESC,gene,id LIMIT ? OFFSET ?').all(...args,size,(current-1)*size);
  return {results:rows.map(r=>summary(decorate(JSON.parse(r.payload)))),total,page:current,pages,size,fetchedAt:manifest.fetchedAt};
 }
 function model(id){
  const entry=models[id],protein=get(id);if(!entry||!protein)return null;
  const path=resolve(root,entry.path);if(!path.startsWith(root+ '\\')&&!path.startsWith(root+'/'))return null;
  if(!existsSync(path))return null;const pdb=readFileSync(path,'utf8');if(!validModel(pdb,protein.sequence))return null;
  return {protein:{...protein,residues:pdbResidues(pdb),modelVersion:entry.modelVersion,description:protein.editorial?.summary||protein.education.intro,source:{...protein.source,pdbUrl:entry.pdbUrl,modelFetchedAt:entry.fetchedAt}},pdb,offline:true};
 }
 return {get,list,stats,model,summary};
}
