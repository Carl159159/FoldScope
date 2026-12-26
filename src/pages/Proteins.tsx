import {useEffect,useRef,useState} from 'react';
import type {GLViewer} from '3dmol';
import {Link,useLocation,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,ArrowUpRight,Heart} from 'lucide-react';
import curated from '../../content/curated.json';
import {api,type Protein} from '../lib/api';
import {createMoleculeViewer,disposeMoleculeViewer,loadMoleculeEngine} from '../lib/moleculeEngine';
import {useSession} from '../lib/session';
import {invalidateSavedItems} from '../components/SavedAction';
import StructureEntry from '../components/StructureEntry';
import ProteinKnowledge from '../components/ProteinKnowledge';

export {default as Proteins} from './ProteinLibrary';

type Detail=Protein & {
  categoryKey?:string;
  editorial?:{subtitle?:string;summary?:string};
  education?:{intro?:string};
};
export function ProteinDetail(){
  const {id:rawId=''}=useParams(),navigate=useNavigate();
  const {state}=useLocation();
  const id=rawId.toUpperCase();
  const {user,setMessage}=useSession();
  const curatedEntry=curated.find(p=>p.id===id);
  const [data,setData]=useState<Detail|null>(null),[error,setError]=useState('');
  const [saved,setSaved]=useState(false),[saving,setSaving]=useState(false);
  const search=typeof state?.atlasSearch==='string'&&state.atlasSearch.startsWith('?')?state.atlasSearch:'';
  useEffect(()=>{
    const abort=new AbortController();
    const signal=abort.signal;
    setData(null);setError('');setSaved(false);
    api<Detail>('/proteins/'+encodeURIComponent(id),{signal}).then(p=>{
      if(signal.aborted)return;
      setData(p);
      if(!user)return;
      api('/me/items/history/'+id,{method:'PUT',signal,body:JSON.stringify({
        title:(curatedEntry?.title||p.title||p.proteinName).slice(0,180)
      })}).catch(()=>{});
      api<{kind:string;id:string}[]>('/me/items',{signal}).then(items=>{
        if(!signal.aborted)setSaved(items.some(i=>i.kind==='favorite'&&i.id===id));
      }).catch(()=>{});
    }).catch(e=>{if(!signal.aborted)setError(e instanceof Error?e.message:'读取失败')});
    return()=>abort.abort();
  },[id,user?.id]);
  const title=curatedEntry?.title||data?.title||data?.proteinName||id;
  async function favorite(){
    if(!user){navigate('/login?next='+encodeURIComponent('/proteins/'+id));return}
    setSaving(true);
    try{
      await api('/me/items/favorite/'+id,{
        method:saved?'DELETE':'PUT',body:saved?undefined:JSON.stringify({title:title.slice(0,180)})
      });
      invalidateSavedItems();setSaved(!saved);setMessage(saved?'已取消收藏':'已加入收藏');
    }catch(e){setMessage(String(e))}
    finally{setSaving(false)}
  }
  return <main className="site-container inner-page pearl-atlas atlas-detail">
    <div className="atlas-back">
      <Link className="back-link" to={'/proteins'+search}><ArrowLeft size={17}/>蛋白质图鉴</Link>
      {data&&<button type="button" disabled={saving} aria-pressed={saved} className={'atlas-favorite'+(saved?' saved':'')} onClick={favorite}>
        <Heart size={17} fill={saved?'currentColor':'none'}/>{saved?'已收藏':'收藏蛋白质'}
      </button>}
    </div>
    {error&&<div className="empty-box"><h2>暂时无法载入这个条目</h2><p>{error}</p><Link to="/proteins/P12931">查看内置 SRC 样本 →</Link></div>}
    {!data&&!error&&<p className="empty-box">正在读取蛋白质信息…</p>}
    {data&&data.id===id&&<>
      <section className="atlas-feature" data-group={data.categoryKey}>
        <div className="atlas-abstract">
          <span className="atlas-kicker">{curatedEntry?.category||data.category||data.organism} / {id}</span>
          <h1>{title}</h1>
          {data.proteinName!==title&&<div lang="en">{data.proteinName}</div>}
          <p>{curatedEntry?.summary||data.editorial?.summary||data.education?.intro||
            '下方功能注释由 UniProt 提供，可结合原始条目中的实验与证据信息阅读。'}</p>
          <div className="sequence-facts">
            <div><span>基因</span><strong>{data.gene||'—'}</strong></div>
            <div><span>序列长度</span><strong>{data.sequence.length.toLocaleString()} aa</strong></div>
            <div><span>物种</span><strong>{data.organism}</strong></div>
          </div>
        </div>
        <div>
          <StructureEntry id={id} title={title} cover={data.cover} coverKind={data.coverKind}/>
          <div className="atlas-caption">
            {data.coverKind==='structure'
              ?<span>单体预测模型的 Cα 轨迹，不包含完整的配体和复合体。</span>
              :<span>{data.cover?'花瓣图展示氨基酸组成，花瓣越长，占比越高。':'实验室将尝试载入在线预测模型。'}</span>}
            <a href={data.source.alphafold} target="_blank" rel="noreferrer">AlphaFold DB <ArrowUpRight size={14}/></a>
          </div>
        </div>
      </section>
      <ProteinKnowledge key={id} id={id} base={data}/>
    </>}
  </main>;
}

type PdbInfo={data?:{struct?:{title?:string}};fetchedAt?:string};
export function PdbDetail(){
  const {id=''}=useParams();
  const [error,setError]=useState(''),[meta,setMeta]=useState<PdbInfo|null>(null);
  const host=useRef<HTMLDivElement>(null),viewer=useRef<GLViewer|null>(null);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>()=>{
    disposeMoleculeViewer(viewer.current);
    viewer.current=null;
  },[attempt]);
  useEffect(()=>{
    const node=host.current;
    if(!node)return;
    const abort=new AbortController();
    const {signal}=abort;
    setError('');setMeta(null);
    viewer.current?.clear();
    const entry=encodeURIComponent(id);
    const structure=fetch('/api/rcsb/'+entry+'/structure',{signal}).then(r=>{
      if(!r.ok)throw Error('实验结构暂不可用');
      return r.text();
    });
    Promise.all([loadMoleculeEngine(),api<PdbInfo>('/rcsb/'+entry,{signal}),structure])
      .then(([engine,m,pdb])=>{
        if(signal.aborted||node!==host.current)return;
        const v=viewer.current??=createMoleculeViewer(engine,node,{backgroundColor:'#14233d'});
        v.addModel(pdb,'pdb');
        v.setStyle({},{cartoon:{color:'spectrum'}});
        v.setView([0,0,0,0,0,0,0,1]);
        v.zoomTo();v.zoom(.87);v.render();
        setMeta(m);
      }).catch(e=>{
        if(signal.aborted)return;
        abort.abort();
        setError(e instanceof Error?e.message:'实验结构载入失败');
      });
    return()=>abort.abort();
  },[id,attempt]);
  return <main className="site-container inner-page pearl-atlas atlas-pdb">
    <span className="atlas-kicker">RCSB PDB / Experimental structure</span>
    <h1>实验结构 {id}</h1>
    <p>{meta?.data?.struct?.title||'按链彩虹着色，展示实验模型中的结构。'}</p>
    <div className="pdb-canvas">
      <div className="atlas-pdb-host" ref={host}/>
      {!meta&&<span role="status">{error||'正在载入实验结构…'}
        {error&&<button type="button" className="back-link" onClick={()=>setAttempt(n=>n+1)}>重新载入</button>}
      </span>}
    </div>
    <div className="source-box">
      <a href={'https://www.rcsb.org/structure/'+id} target="_blank" rel="noreferrer">RCSB PDB 原始条目 ↗</a>
      <small>实验结构的 B-factor 不解释为 pLDDT。获取于 {meta?.fetchedAt||'—'}</small>
    </div>
  </main>;
}
