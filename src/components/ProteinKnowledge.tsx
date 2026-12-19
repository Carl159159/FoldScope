import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,BookOpen,Play,MapPin,Layers3,ExternalLink} from 'lucide-react';
import {api,type Protein} from '../lib/api';
import ProteinCard,{type LibraryCard} from './ProteinCard';
type Extra={editorial?:{title?:string;subtitle?:string;summary?:string;story?:string;medical?:string;life?:string;wiki?:string};education?:{name:string;intro:string;look:string};locations?:string[];diseases?:{name:string;description:string;note:string;mim?:string}[];pathways?:string;keywords?:string[];alternativeNames?:string[];geneAliases?:string[];wikiPageId?:string;geneId?:string;categoryKey?:string;modelAvailable?:boolean};
const locationNames:Record<string,string>={'Cytoplasm':'细胞质','Nucleus':'细胞核','Cell membrane':'细胞膜','Membrane':'膜结构','Secreted':'分泌到细胞外','Mitochondrion':'线粒体','Endoplasmic reticulum':'内质网','Golgi apparatus':'高尔基体','Lysosome':'溶酶体','Cytoskeleton':'细胞骨架','Cell junction':'细胞连接'};
const terms=[['kinase','激酶','能把磷酸基团转移到其他分子的一类酶，常参与信号传递。'],['receptor','受体','识别特定分子，并把结合事件连接到细胞响应的蛋白质。'],['transcription','转录','细胞以 DNA 为模板合成 RNA 的过程。'],['binding','结合','分子之间发生特定接触与识别；结合本身不一定引起化学反应。'],['catalyz','催化','降低反应的能量门槛、提高反应速度，酶本身可以重复工作。'],['transport','运输','帮助某种物质跨膜移动，或在不同位置之间传递。'],['phosphorylat','磷酸化','向分子添加磷酸基团的一种调节方式。'],['ubiquitin','泛素','一种可连接到其他蛋白质上的小蛋白，参与降解及其他调控。'],['apoptosis','细胞凋亡','细胞在特定信号调节下有序结束自身生命的一种过程。'],['signal','信号转导','把外部或内部的变化，通过分子相互作用传递给下游过程。'],['protease','蛋白酶','能够切开其他蛋白质中肽键的一类酶。'],['calcium','钙信号','钙离子浓度的变化可以被蛋白质读取，并转化为细胞响应。']] as const;
export default function ProteinKnowledge({id,base}:{id:string;base:Protein}){
 const extra=base as Protein & Extra;
 const [related,setRelated]=useState<LibraryCard[]>([]);
 useEffect(()=>{if(!extra.categoryKey)return;const abort=new AbortController();api<{results:LibraryCard[]}>('/library?'+new URLSearchParams({categories:extra.categoryKey,size:'4'}),{signal:abort.signal}).then(r=>setRelated(r.results.filter(p=>p.id!==id).slice(0,3))).catch(()=>{});return()=>abort.abort()},[extra.categoryKey,id]);
 const name=extra.editorial?.title||base.proteinName,features=(base.features||[]).filter(f=>Number.isInteger(f.start)&&Number.isInteger(f.end)&&f.start>=1&&f.end>=f.start&&f.end<=base.sequence.length),domains=features.filter(f=>f.type==='Domain');
 const definitions=terms.filter(([word])=>(base.function+' '+base.proteinName).toLowerCase().includes(word)).slice(0,5);
 const counts:Record<string,number>={};for(const letter of base.sequence)counts[letter]=(counts[letter]||0)+1;
 const common=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const wiki=extra.editorial?.wiki?`https://en.wikipedia.org/wiki/${encodeURIComponent(extra.editorial.wiki)}`:extra.wikiPageId?`https://en.wikipedia.org/wiki/${encodeURIComponent(extra.wikiPageId)}`:null;
 return <div className="protein-knowledge">
  <nav className="knowledge-jumps" aria-label="条目内容"><a href="#protein-story">认识它</a><a href="#protein-location">功能与位置</a><a href="#protein-research">疾病与研究</a><a href="#protein-anatomy">结构与序列</a><a href="#protein-learning">继续学习</a></nav>
  <section className="knowledge-section" id="protein-story"><div className="section-title"><div><span className="kicker">MEET THE MOLECULE</span><h2>{extra.editorial?.subtitle||'从序列到功能'}</h2></div><BookOpen size={24}/></div>
   <div className="knowledge-story"><div><p>{extra.editorial?.story||extra.education?.look||'观察序列、结构和功能之间的联系，结合原始注释理解分子在细胞中的作用。'}</p>
   <div className="atlas-chain"><span>序列起点</span><code>{base.sequence.slice(0,20)}</code>
    <Link to={`/explore?id=${id}&start=1&end=${Math.min(20,base.sequence.length)}`}>在 3D 中定位 1–{Math.min(20,base.sequence.length)}</Link>
   </div></div>
   <div className="sequence-to-life"><span><b>序列</b><small>{base.sequence.length} 个氨基酸残基</small></span><i>↓</i><span><b>结构</b><small>{domains.length?`${domains.length} 个已注释结构域`:'结合模型与功能注释观察'}</small></span><i>↓</i><span><b>功能</b><small>{extra.education?.name||base.gene}</small></span></div></div>
  </section>
  <section className="knowledge-section" id="protein-location"><span className="kicker">FUNCTION IN CONTEXT</span><h2>它在哪里，怎样工作？</h2>
   <div className="knowledge-facts"><div><MapPin size={20}/><h3>细胞位置</h3><p>{extra.locations?.length?extra.locations.map(l=>locationNames[l]||l).join(' · '):'当前条目未提供可展示的定位注释'}</p></div><div><Layers3 size={20}/><h3>分子身份</h3><p>{base.gene} · {id}<br/>{base.organism} · 已审校人类蛋白质</p></div><div><BookOpen size={20}/><h3>认识这些名字</h3><p>{extra.geneAliases?.length?extra.geneAliases.slice(0,8).join(' / '):base.gene}<br/>{extra.alternativeNames?.slice(0,2).join(' · ')||base.proteinName}</p></div></div>
   <h3>UniProt 功能注释</h3><p className="knowledge-caption">英文原始注释保留研究语境与证据措辞。</p><div className="original-annotation" lang="en">{base.function||'该条目暂未提供功能描述。'}</div>
   {!!definitions.length&&<div className="annotation-dictionary"><h3>读懂注释中的关键词</h3><dl>{definitions.map(([,title,meaning])=><div key={title}><dt>{title}</dt><dd>{meaning}</dd></div>)}</dl></div>}
   {extra.pathways&&<details className="knowledge-disclosure"><summary>进一步了解：参与的生物途径</summary><p lang="en">{extra.pathways}</p></details>}
  </section>
  <section className="knowledge-section" id="protein-research"><span className="kicker">HEALTH & RESEARCH</span><h2>它与健康研究有什么联系？</h2>
   {extra.editorial?.medical&&<p>{extra.editorial.medical}</p>}
   {extra.diseases?.length?<><p className="knowledge-caption">UniProt 收录的疾病关联与研究注释。</p><div className="disease-list">{extra.diseases.slice(0,5).map((d,i)=><article key={i}><h3>{d.name}{d.mim&&<a href={`https://omim.org/entry/${d.mim}`} target="_blank" rel="noreferrer" aria-label={`${d.name} 的 OMIM 条目`}><ExternalLink size={15}/></a>}</h3><p lang="en">{d.description||d.note}</p>{d.note&&d.description&&<details><summary>查看关联说明</summary><p lang="en">{d.note}</p></details>}</article>)}</div>{extra.diseases.length>5&&<details className="knowledge-disclosure"><summary>其余 {extra.diseases.length-5} 条疾病研究注释</summary>{extra.diseases.slice(5).map((d,i)=><div key={i}><h3>{d.name}</h3><p>{d.description||d.note}</p></div>)}</details>}</>:<p>当前收录的 UniProt 注释未列出疾病关联。可以沿着功能、相互作用和相关文献继续了解它的研究背景。</p>}
   {extra.editorial?.life&&<div className="daily-science"><h3>生活中的一点科学</h3><p>{extra.editorial.life}</p></div>}
  </section>
  <section className="knowledge-section" id="protein-anatomy"><div className="section-title"><div><span className="kicker">READ ITS ARCHITECTURE</span><h2>从结构域读到氨基酸</h2></div><Link className="inline-link" to={`/explore?id=${id}`}>在 3D 中观察</Link></div>
   <p>{features.length?'选择下方的功能区域，在三维结构中定位对应片段。':'打开完整序列，对照右侧统计中的常见氨基酸。'}</p><div className="anatomy-grid"><div><h3>功能区域</h3>{features.length?<div className="domain-overview">{features.slice(0,10).map((f,i)=><Link key={i} to={`/explore?id=${id}&start=${f.start}&end=${f.end}&color=domains`}>
   <span>{f.description||f.type}</span><small>{f.start}{f.start!==f.end&&'–'+f.end}</small>
   <div className="domain-line"><i style={{left:`${(f.start-1)/base.sequence.length*100}%`,width:`${(f.end-f.start+1)/base.sequence.length*100}%`}}/></div>
   </Link>)}{features.length>10&&<p className="knowledge-caption">共 {features.length} 条区域注释，可在完整结构实验室中继续查看。</p>}</div>:<p>当前条目没有可展示的结构域或位点注释。</p>}</div><div><h3>常见氨基酸组成</h3><p className="knowledge-caption">按当前完整序列统计</p><div className="sequence-composition">{common.map(([aa,n])=><div key={aa}><b>{aa}</b><div><i style={{width:`${n/base.sequence.length*100}%`}}/></div><span>{(n/base.sequence.length*100).toFixed(1)}%</span></div>)}</div></div></div>
   <details className="knowledge-disclosure"><summary>完整氨基酸序列 · {base.sequence.length} aa</summary><pre className="full-sequence">{base.sequence.match(/.{1,60}/g)?.join('\n')}</pre></details>
   {!!base.pdbIds?.length&&<div className="pdb-list"><h3>继续观察实验结构</h3><p className="knowledge-caption">RCSB PDB 中的相关实验结构，可包含配体或多链复合体。</p>{base.pdbIds.slice(0,8).map(p=><Link key={p} to={`/pdb/${p}`}>{p} ↗</Link>)}</div>}
  </section>
  <section className="knowledge-section" id="protein-learning"><span className="kicker">KEEP YOUR CURIOSITY</span><h2>延伸阅读与影像</h2><div className="learning-links">
   <a href={base.source.uniprot} target="_blank" rel="noreferrer"><DatabaseIcon/><div><h3>UniProt 原始条目</h3><p>功能证据、序列和文献交叉引用</p></div><ArrowUpRight size={20}/></a>
   {wiki&&<a href={wiki} target="_blank" rel="noreferrer"><BookOpen/><div><h3>百科中的 {name}</h3><p>在维基百科继续阅读背景与相关概念</p></div><ArrowUpRight size={20}/></a>}
   {extra.geneId&&<a href={`https://www.ncbi.nlm.nih.gov/gene/${extra.geneId}`} target="_blank" rel="noreferrer"><Layers3/><div><h3>NCBI Gene</h3><p>基因背景、通路与参考文献</p></div><ArrowUpRight size={20}/></a>}
   <a href={`https://search.bilibili.com/all?keyword=${encodeURIComponent(name+' '+base.gene+' 科普')}`} target="_blank" rel="noreferrer"><Play/><div><h3>搜索相关科普视频</h3><p>在 B 站搜索“{name} {base.gene}”</p></div><ArrowUpRight size={20}/></a>
   <a href="https://www.bilibili.com/video/BV1bL4y1q7zn/" target="_blank" rel="noreferrer"><Play/><div><h3>怎样预测与解释蛋白质结构</h3><p>EMBL-EBI 研讨会 · B 站中文字幕转载</p></div><ArrowUpRight size={20}/></a>
  </div><div className="source-box"><span>数据与进一步阅读</span><a href={base.source.uniprot} target="_blank" rel="noreferrer">UniProt / {id} <ArrowUpRight size={14}/></a><small>获取时间：{new Date(base.source.downloadedAt).toLocaleString('zh-CN')} · UniProt CC BY 4.0。科普导读与原始功能注释分别展示。</small></div></section>
  {!!related.length&&<section className="knowledge-section related-proteins"><span className="kicker">CONNECTED MOLECULES</span><h2>沿着同一类功能继续探索</h2><div className="protein-grid">{related.map(p=><ProteinCard key={p.id} protein={p}/>)}</div></section>}
 </div>;
}
function DatabaseIcon(){return <Layers3/>}
