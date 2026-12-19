export async function api<T=any>(path:string,options:RequestInit={}):Promise<T>{const token=localStorage.getItem('foldscope-token');const r=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{ }),...options.headers},signal:options.signal||AbortSignal.timeout(45000)});const data=await r.json().catch(()=>({error:'服务暂不可用'}));if(!r.ok)throw Error(data.error||'请求失败');return data}
export type Residue={index:number;aa3:string;confidence:number;x:number;y:number;z:number};
export type Feature={type:string;start:number;end:number;description:string};
export type Protein={cover?:string;coverKind?:string;id:string;gene:string;title:string;category:string;description:string;sequence:string;residues:Residue[];features:Feature[];function:string;organism:string;proteinName:string;source:{uniprot:string;alphafold:string;downloadedAt:string;pdbUrl:string};modelVersion:number;pdbIds?:string[]};
export const builtins=['P12931','P02144','P04637'];
const warmModels=new Map<string,Promise<{protein:Protein;pdb:string}>>()
export function primeModel(id:string){
 if(!builtins.includes(id)||warmModels.has(id))return
 const pending=readModel(id,new AbortController().signal)
 warmModels.set(id,pending)
 pending.catch(()=>warmModels.delete(id))
}
export async function loadModel(id:string,signal:AbortSignal){
 const warm=warmModels.get(id)
 if(warm){warmModels.delete(id);return warm}
 return readModel(id,signal)
}
async function readModel(id:string,signal:AbortSignal){if(builtins.includes(id)){const [meta,pdb]=await Promise.all([fetch(`/data/${id}.json`,{signal}),fetch(`/data/${id}.pdb`,{signal})]);if(!meta.ok||!pdb.ok)throw Error('内置结构读取失败');return {protein:await meta.json() as Protein,pdb:await pdb.text()}}return api<{protein:Protein;pdb:string}>(`/proteins/${encodeURIComponent(id)}/model`,{signal})}
