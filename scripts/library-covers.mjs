import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pdbResidues} from '../server/library-core.mjs';
const proteins=JSON.parse(await readFile('content/library/proteins.json','utf8'));
const models=JSON.parse(await readFile('content/library/models.json','utf8'));
await mkdir('public/art/library',{recursive:true});
const escape=s=>String(s).replace(/[<>&"]/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[x]));
for(const p of proteins){
 let d='',kind='序列概念示意 · 非预测结构';
 if(models[p.id]){
  const r=pdbResidues(await readFile(models[p.id].path,'utf8'));
  const points=r.map(a=>[a.x*.85+a.z*.4,a.y*.9-a.z*.2]);
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys);
  const scale=Math.min(340/(Math.max(...xs)-minX||1),205/(Math.max(...ys)-minY||1));
  const midX=(Math.max(...xs)+minX)/2,midY=(Math.max(...ys)+minY)/2;
  d=points.map(([x,y],i)=>`${i?'L':'M'}${(240+(x-midX)*scale).toFixed(1)} ${(130+(y-midY)*scale).toFixed(1)}`).join(' ');
  kind='AlphaFold · Cα 结构投影';
 }else{
  const seed=[...p.sequence.slice(0,120)+p.id].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,13);
  const phase=seed%628/100,loops=3+seed%4;
  d=Array.from({length:115},(_,i)=>{
   const t=i/114*Math.PI*2,x=240+Math.sin(t*loops+phase)*72+Math.cos(t)*70,y=125+Math.cos(t*(loops-1)+phase)*45+Math.sin(t)*48;
   return `${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
 }
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" role="img" aria-label="${escape(p.gene)} ${kind}"><defs><radialGradient id="b"><stop stop-color="#1d4260"/><stop offset="1" stop-color="#0c192b"/></radialGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8cb5ff"/><stop offset=".5" stop-color="#72dace"/><stop offset="1" stop-color="#9a99eb"/></linearGradient></defs><path fill="url(#b)" d="M0 0H480V280H0Z"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#7db8f5" stroke-width="14" opacity=".07"/><path d="${d}" stroke="#14273d" stroke-width="8"/><path d="${d}" stroke="url(#r)" stroke-width="${models[p.id]?2.8:5}"/><path d="${d}" stroke="#d4f1ff" stroke-width=".6" opacity=".45"/></g><text x="20" y="256" fill="#a1bed3" font-family="system-ui,Microsoft YaHei,sans-serif" font-size="11" letter-spacing="1">${kind}</text><text x="460" y="256" fill="#7993ac" text-anchor="end" font-family="monospace" font-size="11">${p.sequence.length} aa</text></svg>`;
 await writeFile(`public/art/library/${p.id}.svg`,svg);
}
console.log(proteins.length,'unique lightweight covers,',Object.keys(models).length,'real structure projections');
