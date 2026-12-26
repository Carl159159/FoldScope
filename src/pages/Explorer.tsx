import {memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import type {GLViewer} from '3dmol';
import {
  ArrowUpRight, BookOpen, Check, ChevronRight, CircleHelp, Compass, Download,
  Expand, Focus, Fullscreen, Microscope, Minimize, Link2, ScanLine,
  PanelLeft, PanelRight, Pause, Play, Rotate3d, Search, X,
} from 'lucide-react';
import {useMolecule, fitMolecule, palette, confColor, confidenceColors} from '../components/useMolecule';
import type {Protein, Residue} from '../lib/api';
import {observationLink,readObservation,type Span} from '../lib/observation';
import RegionComparison from '../components/RegionComparison';
import {lessons} from '../components/LearningTask';

const proteins=[
  {id:'P12931',gene:'SRC',name:'原癌基因酪氨酸激酶',length:536},
  {id:'P02144',gene:'MB',name:'肌红蛋白',length:154},
  {id:'P04637',gene:'TP53',name:'肿瘤抑制蛋白 p53',length:393}
];
const typeName:Record<string,string>={'Domain':'结构域','Region':'功能区域','Active site':'活性位点','Binding site':'结合位点','Motif':'功能基序'};
const notes:Record<string,string>={
  P12931:'SRC 是参与细胞信号转导的非受体酪氨酸激酶。依次选择 SH3、SH2 和激酶结构域，观察它们怎样拼合在一起。',
  P02144:'肌红蛋白在肌肉细胞中参与氧气储存与扩散。紧凑的螺旋折叠为血红素提供结合环境。本页单体预测模型不含血红素。',
  P04637:'p53 是调控细胞应激响应的转录因子。比较 DNA 结合核心与末端区域的预测置信度。低分值提示结构不确定性，仍可能具有功能。'
};
const mean=(r:Residue[])=>r.length?r.reduce((s,a)=>s+a.confidence,0)/r.length:0;
const indices=([start,end]:Span)=>Array.from({length:end-start+1},(_,i)=>start+i);
function motion(ms:number) {
  return document.documentElement.dataset.motion==='reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms;
}

function SampleList({id,onChoose}:{id:string;onChoose:(id:string)=>void}){
  const [query,setQuery]=useState('');
  const matches=proteins.filter(p=>(p.gene+p.name+p.id).toLowerCase().includes(query.trim().toLowerCase()));
  return <aside className="library panel">
    <div className="panel-heading"><span>精选样本</span><span className="mono">01 — 03</span></div>
    <label className="search"><Search size={15}/><input type="search" aria-label="搜索精选蛋白质" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索名称或编号"/></label>
    <div className="protein-list">
      {matches.map(p=><button className={`protein-card ${id===p.id?'selected':''}`} key={p.id} onClick={()=>onChoose(p.id)} aria-pressed={id===p.id} aria-label={`${p.gene} ${p.name} ${p.id}`}>
        <img src={`/art/library/${p.id}.svg`} alt=""/>
        <div><div className="protein-name">{p.gene} {id===p.id&&<span className="live-dot"/>}</div>
          <div className="protein-cn">{p.name}</div>
          <div className="protein-meta">{p.id} · {p.length} aa</div></div>
      </button>)}
      {!matches.length&&<p className="empty">精选样本中无匹配项，可到图鉴继续查找。</p>}
    </div>
    <Link to="/proteins" className="lab-catalog">浏览全部蛋白质</Link>
    <div className="lab-aside-note">
      <Microscope size={19} strokeWidth={1.4}/>
      <h3>观察提示</h3>
      <p>{notes[id]||'在下方序列选取一段氨基酸，查看它们在空间中的排列。切换到区域分析，可了解这段序列的组成。'}</p>
    </div>
    <div className="library-bottom">
      <span>模型与注释</span>
      <div><a href="https://alphafold.ebi.ac.uk/" target="_blank" rel="noreferrer">AlphaFold DB ↗</a>
      <a href="https://www.uniprot.org/" target="_blank" rel="noreferrer">UniProt ↗</a></div>
    </div>
  </aside>;
}

// Project the live Cα coordinates through the actual 3Dmol camera. Only the
// overlay moves during playback, so a molecular surface need not be regenerated.
function ChainMarker({viewer,residues,cursor}:{viewer:RefObject<GLViewer|null>;residues:Residue[];cursor:number}){
  const overlay=useRef<SVGSVGElement>(null);
  const point=useRef<SVGGElement>(null);
  const trail=useRef<SVGPolylineElement>(null);
  useEffect(()=>{
    const v=viewer.current, el=overlay.current, g=point.current, line=trail.current;
    if(!v||!el||!g||!line||!residues[cursor-1])return;
    const segment=residues.slice(Math.max(0,cursor-9),cursor);
    function project(){
      const bounds=el!.getBoundingClientRect();
      const pts=v!.modelToScreen(segment).map(p=>[p.x-bounds.left-window.scrollX,p.y-bounds.top-window.scrollY]);
      const [x,y]=pts[pts.length-1];
      g!.setAttribute('transform',`translate(${x} ${y})`);
      line!.setAttribute('points',pts.map(p=>p.join(',')).join(' '));
    }
    project();
    v.setViewChangeCallback(project);
    return ()=>v.setViewChangeCallback(null);
  },[viewer,residues,cursor]);
  return <svg ref={overlay} className="chain-marker" aria-hidden="true">
    <polyline ref={trail} stroke="#ffce9e" strokeWidth="2" fill="none" strokeLinejoin="round" strokeOpacity=".76"/>
    <g ref={point}><circle r="10" stroke="#ffddbb" fill="#ffc69c" fillOpacity=".25"/><circle r="4.5" fill="white"/></g>
  </svg>;
}

type SequenceProps={
  data:Protein|null;range:Span|null;cursor:number;pending:number|null;
  pick:(n:number,shift:boolean)=>void;reset:()=>void;toggle:()=>void;showModel:()=>void;
};
type RowProps=Pick<SequenceProps,'data'|'range'|'pick'|'pending'> & {columns:number};
const ResidueRows=memo(function ResidueRows({data,range,pick,pending,columns}:RowProps){
  const [at,setAt]=useState(1);
  useEffect(()=>{setAt(range?.[0]||1)},[range]);
  return <>{data&&Array.from({length:Math.ceil(data.sequence.length/columns)},(_,row)=><div className="sequence-row" key={row}>
    <span className="seq-number">{row*columns+1}</span>
    <div style={{gridTemplateColumns:'repeat('+columns+',minmax(0,1fr))'}}>{data.sequence.slice(row*columns,(row+1)*columns).split('').map((aa,i)=>{
      const n=row*columns+i+1;
      const selected=!!range&&n>=range[0]&&n<=range[1];
      return <button key={n} title={`${aa}${n} · pLDDT ${data.residues[n-1]?.confidence.toFixed(1)}`} className={selected?'residue selected-residue':'residue'} aria-pressed={selected}
        style={{'--residue-color':confColor(data.residues[n-1]?.confidence||0)} as CSSProperties}
        tabIndex={n===at?0:-1} data-anchor={pending===n||undefined}
        aria-label={data.residues[n-1].aa3+' 第 '+n+' 位，pLDDT '+data.residues[n-1].confidence.toFixed(1)}
        onFocus={()=>setAt(n)}
        onKeyDown={e=>{
          const offsets:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowDown:columns,ArrowUp:-columns,Home:1-n,End:data.sequence.length-n};
          if(!Object.hasOwn(offsets,e.key))return;
          e.preventDefault();
          const next=Math.min(data.sequence.length,Math.max(1,n+offsets[e.key]));
          e.currentTarget.closest('.sequence-scroll')?.querySelectorAll<HTMLButtonElement>('.residue')[next-1]?.focus();
        }}
        onClick={e=>pick(n,e.shiftKey)}>{aa}</button>
    })}</div>
    <span className="seq-number end-number">{Math.min((row+1)*columns,data.sequence.length)}</span>
  </div>)}</>;
});
function SequencePanel({data,range,pick,pending,toggle,showModel,reset,cursor}:SequenceProps){
  const list=useRef<HTMLDivElement>(null);
  const [columns,setColumns]=useState(20);
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      const width=entry.contentRect.width;
      setColumns(width>=830?50:width>=540?30:width>=440?20:10);
    });
    observer.observe(list.current!);
    return ()=>observer.disconnect();
  },[]);
  const count=data?.sequence.length||1;
  const [preview,setPreview]=useState(0);
  const point=preview||cursor||pending||(range&&range[0]===range[1]?range[0]:0);
  const active=data?.residues[point-1];
  const curve=useMemo(()=>data?.residues.map((r,i)=>`${(i+.5)/count*800},${78-r.confidence*.76}`).join(' ')||'',[data,count]);
  useEffect(()=>{
    const el=list.current;
    const selected=cursor?el?.querySelectorAll('.residue')[cursor-1]:el?.querySelector('.selected-residue');
    if(!el||!selected)return;
    const bounds=el.getBoundingClientRect(),target=selected.getBoundingClientRect();
    if(target.top<bounds.top||target.bottom>bounds.bottom) el.scrollTop+=target.top-bounds.top-6;
    if(target.left<bounds.left||target.right>bounds.right) el.scrollLeft+=target.left-bounds.left-12;
    if(cursor) selected.classList.add('chain-active');
    return ()=>selected.classList.remove('chain-active');
  },[range,cursor,columns]);
  function indexAt(svg:SVGSVGElement,x:number){
    const box=svg.getBoundingClientRect();
    return Math.min(count,Math.max(1,Math.floor((x-box.left)/box.width*count)+1));
  }
  return <section className="sequence-panel panel">
    <div className="panel-heading"><div>序列与置信度</div>
      <span className="mono">{active?`${active.aa3} ${point}  ·  ${active.confidence.toFixed(1)}`:`${data?.sequence.length||'—'} aa`}</span></div>
    <div className="confidence-chart"><div className="chart-scale"><span>100</span><span>50</span><span>0</span></div>
      <svg viewBox="0 0 800 78" preserveAspectRatio="none" role="img" aria-label="逐残基 pLDDT 曲线，点击可选择对应残基"
        onPointerMove={e=>setPreview(indexAt(e.currentTarget,e.clientX))} onPointerLeave={()=>setPreview(0)}
        onClick={e=>{if(data){const n=indexAt(e.currentTarget,e.clientX);pick(n,e.shiftKey);setPreview(0)}}}>
        <defs><linearGradient id="lab-curve" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="78">
          {confidenceColors.slice().reverse().flatMap((c,i)=>[
            <stop key={i+'from'} offset={[0,.1,.3,.5][i]} stopColor={c}/>,
            <stop key={i+'to'} offset={[.1,.3,.5,1][i]} stopColor={c}/>
          ])}
        </linearGradient></defs>
        <path d="M0 1H800M0 39H800M0 77H800" stroke="currentColor" strokeOpacity=".3" strokeDasharray="3 5" fill="none"/>
        {data&&<>
          <polygon points={`0,78 ${curve} 800,78`} fill="url(#lab-curve)" opacity=".17"/>
          <polyline points={curve} stroke="url(#lab-curve)" strokeWidth="1.5" fill="none" vectorEffect="non-scaling-stroke"/>
          {range&&<rect x={(range[0]-1)/count*800} width={Math.max(3,(range[1]-range[0]+1)/count*800)} height="78" fill="var(--lab-peach)" opacity=".29"/>}
          {!!pending&&<line x1={(pending-.5)/count*800} x2={(pending-.5)/count*800} y2="78" stroke="currentColor" strokeDasharray="4 2" strokeWidth="2" vectorEffect="non-scaling-stroke"/>}
          {!!point&&<line x1={(point-.5)/count*800} x2={(point-.5)/count*800} y2="78" stroke="var(--lab-peach)" strokeWidth="2" vectorEffect="non-scaling-stroke"/>}
        </>}
      </svg></div>
    <div className="chart-ticks"><span>1</span><span>{data?Math.round(count/2):'—'}</span><span>{data?.sequence.length}</span></div>
    <div className="sequence-scroll" ref={list}><ResidueRows data={data} range={range} pick={pick} pending={pending} columns={columns}/></div>
    <div className="sequence-footer">
      <button className="interval-toggle" onClick={toggle} disabled={!data} aria-pressed={pending!==null}>
        <ScanLine size={15}/>{pending===null?'两点选区':'取消选区'}
      </button>
      <span aria-live="polite">{pending!==null?(pending?'起点 '+pending+' · 请选择终点':'选择起点，再选终点'):
        range?range[0]+'–'+range[1]+' · '+(range[1]-range[0]+1)+' 个残基':'点选残基 · Shift 扩选'}</span>
      {range&&pending===null&&<button className="model-jump" onClick={showModel}>查看模型</button>}
      <button onClick={reset} disabled={!range&&!cursor&&pending===null}>清除选择</button>
    </div>
  </section>;
}

export default function Explorer(){
  const [params,setParams]=useSearchParams();
  const id=params.get('id')||'P12931';
  const [mode,setMode]=useState('cartoon'), [color,setColor]=useState('confidence'), [spin,setSpin]=useState(false);
  const [range,setRange]=useState<Span|null>(null), [start,setStart]=useState(''), [end,setEnd]=useState('');
  const [activeFeature,setActiveFeature]=useState(''), [tab,setTab]=useState('features');
  const [tour,setTour]=useState(false), [step,setStep]=useState(0), [notice,setNotice]=useState('');
  const [leftOpen,setLeftOpen]=useState(true), [rightOpen,setRightOpen]=useState(true);
  const [confidenceFocus,setConfidenceFocus]=useState(false), [threshold,setThreshold]=useState(70);
  const [playing,setPlaying]=useState(false), [cursor,setCursor]=useState(0);
  const [fullscreen,setFullscreen]=useState(false);
  const stage=useRef<HTMLDivElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const [manualLink,setManualLink]=useState('');
  const [reference,setReference]=useState<Span|null>(null);
  // null = off, 0 = waiting for the first endpoint, positive = anchored.
  const [pending,setPending]=useState<number|null>(null);
  const anchor=useRef(0);
  const cameraFrame=useRef(0);
  const stopFocus=useCallback(()=>cancelAnimationFrame(cameraFrame.current),[]);
  useEffect(()=>stopFocus,[stopFocus]);
  const focused=!leftOpen&&!rightOpen;

  const select=useCallback((r:Span|null,label='')=>{
    stopFocus();
    anchor.current=r?.[0]||0;
    setPending(null);
    setPlaying(false);setCursor(0);setRange(r);
    setStart(r?String(r[0]):'');setEnd(r?String(r[1]):'');setActiveFeature(label);
  },[stopFocus]);
  const {host,viewer,data,ready,error,surfaceBusy,setLoadVersion}=useMolecule({
    id,mode,color,spin,range,threshold:confidenceFocus?threshold:0,
    onSelect:n=>pending===null?select([n,n]):pick(n,false),
    onReset:()=>{select(null);setReference(null);setSpin(false);setTour(false);setConfidenceFocus(false);setMode('cartoon')}
  });
  useEffect(()=>{
    if(!ready&&!error)return
    let next=0
    const frame=requestAnimationFrame(()=>{next=requestAnimationFrame(()=>{
      window.dispatchEvent(new CustomEvent('foldscope:painted',{detail:id}))
    })})
    return()=>{cancelAnimationFrame(frame);cancelAnimationFrame(next)}
  },[id,ready,error])
  const focus=useCallback((r:Span,label='')=>{
    select(r,label);
    const v=viewer.current;
    if(!v)return;
    // 3Dmol's relative zoom animations can overlap. Interpolate only translation
    // and zoom here so a new selection can interrupt the previous movement.
    const start=v.getView(),duration=motion(460);
    v.zoomTo({resi:indices(r)});
    if(!duration)return;
    const end=v.getView(),begin=performance.now();
    v.setView(start);
    function frame(now:number){
      if(!v||v!==viewer.current)return;
      const t=Math.max(0,Math.min(1,(now-begin)/duration)),weight=t*t*(3-2*t);
      const pose=v.getView();
      for(let i=0;i<4;i++)pose[i]=start[i]+(end[i]-start[i])*weight;
      v.setView(pose);
      if(t<1)cameraFrame.current=requestAnimationFrame(frame);
    }
    cameraFrame.current=requestAnimationFrame(frame);
  },[select,viewer]);
  const pick=useCallback((n:number,shift:boolean)=>{
    if(pending===0){setPending(n);return}
    const origin=pending??(shift&&anchor.current?anchor.current:n);
    focus([Math.min(n,origin),Math.max(n,origin)]);
    anchor.current=origin;
  },[pending,focus]);
  useEffect(()=>{
    if(pending===null)return;
    const cancel=(e:KeyboardEvent)=>{if(e.key==='Escape')setPending(null)};
    document.addEventListener('keydown',cancel);
    return ()=>document.removeEventListener('keydown',cancel);
  },[pending]);
  function togglePick(){
    setPending(pending===null?0:null);
    setPlaying(false);setCursor(0);setTour(false);setSpin(false);
  }
  function showModel(){
    host.current?.focus({preventScroll:true});
    stage.current?.scrollIntoView({block:'center',behavior:motion(1)?'smooth':'instant'});
  }
  const reset=useCallback(()=>{
    select(null);
    setConfidenceFocus(false);
    if(viewer.current&&data)fitMolecule(viewer.current,data);
  },[data,select,viewer]);

  useEffect(()=>{
    if(!notice)return;
    const t=setTimeout(()=>setNotice(''),4000);
    return ()=>clearTimeout(t);
  },[notice]);
  useEffect(()=>{
    if(!ready||!data)return;
    const view=readObservation(params,data.id,data.sequence.length);
    setTour(false);setSpin(false);
    setColor(view.color);setMode(view.mode);setTab(view.tab);
    setReference(view.reference);
    setThreshold(view.threshold||70);setConfidenceFocus(!!view.threshold);
    const r=view.range;
    if(r){
      const feature=data.features.find(f=>f.start===r[0]&&f.end===r[1]);
      focus(r,feature?.description);
    }else{
      select(null);
      if(!view.threshold&&viewer.current)fitMolecule(viewer.current,data);
    }
  },[ready,data,params,focus,select,viewer]);
  const confident=useMemo(()=>data?.residues.filter(r=>r.confidence>=threshold).map(r=>r.index)||[],[data,threshold]);
  useEffect(()=>{
    if(!ready||!data||!confidenceFocus||range||!viewer.current)return;
    if(confident.length)viewer.current.zoomTo({resi:confident});
    else fitMolecule(viewer.current,data);
  },[confidenceFocus,confident,ready,data,range,viewer]);
  useEffect(()=>{
    const sync=()=>setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange',sync);
    return ()=>document.removeEventListener('fullscreenchange',sync);
  },[]);

  useEffect(()=>{
    if(!playing||!data)return;
    const timer=window.setInterval(()=>{
      if(!document.hidden)setCursor(n=>Math.min(n+1,data.sequence.length));
    },Math.min(260,Math.max(70,28000/data.sequence.length)));
    return ()=>window.clearInterval(timer);
  },[playing,data]);
  useEffect(()=>{
    if(playing&&cursor===data?.sequence.length)setPlaying(false);
  },[cursor,playing,data]);
  function trace(){
    if(!data)return;
    if(playing){setPlaying(false);return}
    if(!cursor||cursor===data.sequence.length){
      reset();setSpin(false);setTour(false);setCursor(1);
    }
    setPlaying(true);
  }

  const selected=useMemo(()=>data?(range?data.residues.filter(r=>r.index>=range[0]&&r.index<=range[1]):data.residues):[],[data,range]);
  const avg=mean(selected),high=selected.filter(r=>r.confidence>=70).length;
  const composition=useMemo(()=>{
    const counts:Record<string,number>={};
    if(data)for(const aa of data.sequence.slice((range?.[0]||1)-1,range?.[1]||data.sequence.length))counts[aa]=(counts[aa]||0)+1;
    return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5);
  },[data,range]);
  function applyRange(){
    const a=Number(start),b=Number(end);
    if(!data||!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<a||b>data.sequence.length){
      setNotice(`请输入 1–${data?.sequence.length||0} 内的有效区间，终点不得小于起点。`);return;
    }
    focus([a,b]);
  }
  function download(kind:'image'|'report'){
    if(!data||!ready||!viewer.current)return;
    const a=document.createElement('a');
    if(kind==='image'){
      a.href=viewer.current.pngURI();
      a.download=`FoldScope-${data.gene}.png`;a.click();
      setNotice('已导出三维模型 PNG。');
    }else{
      const baseline=reference?mean(data.residues.slice(reference[0]-1,reference[1])):0;
      const report={project:'FoldScope',protein:data.gene,accession:data.id,range:range||[1,data.sequence.length],residueCount:selected.length,
        comparison:reference?{referenceRange:reference,referenceMeanPLDDT:Number(baseline.toFixed(2)),currentMinusReference:Number((avg-baseline).toFixed(2))}:undefined,
        meanPLDDT:Number(avg.toFixed(2)),fractionPLDDTBelow50:selected.filter(r=>r.confidence<50).length/selected.length,sources:data.source,
        note:'pLDDT 是预测局部置信度，不能解释为功能活性或致病概率。'};
      const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
      a.href=url;a.download=`FoldScope-${data.gene}-report.json`;a.click();URL.revokeObjectURL(url);
      setNotice('已导出区域分析与数据来源。');
    }
  }
  const annotations=useMemo(()=>data?.features.filter((feature,i,all)=>
    all.findIndex(other=>other.start===feature.start&&other.end===feature.end&&
      other.type===feature.type&&other.description===feature.description)===i
  )||[],[data])
  const featured=data?.features.find(f=>f.type==='Domain')||data?.features[0];
  const tourItems=data?[
    {title:'认识整体折叠',text:notes[data.id]||data.description||data.proteinName},
    {title:'定位功能区域',text:featured?`在模型和序列中，浅杏色标出了 UniProt 注释的 ${featured.description} 区域，位置为 ${featured.start}–${featured.end}。`:'当前样本没有对应的功能区域注释。可点击序列中的任意残基，在三维模型中定位它。'},
    {title:'理解结构的不确定性',text:'蓝色代表较高的局部预测置信度，橙色代表较低置信度。低分区域可能柔性较大，也可能依赖其他分子的结合。'}
  ]:[];
  function goTour(n:number){
    setStep(n);setTour(true);setSpin(false);
    if(n===1&&featured){focus([featured.start,featured.end],featured.description);setColor('domains')}
    else{reset();setColor('confidence')}
  }
  const current=data?.residues[cursor-1];
  const sample=proteins.find(p=>p.id===id);
  const requested=params.get('task')||'';
  const task=Object.hasOwn(lessons,requested)&&lessons[requested].protein===id?requested:'';
  async function share(){
    if(!ready||!data)return;
    const link=observationLink({id:data.id,range,reference,mode,color,tab,threshold:confidenceFocus?threshold:0});
    try{
      await navigator.clipboard.writeText(link);
      setNotice('已复制观察链接，打开可还原选区和显示设置。');
    }catch{
      setManualLink(link);
      dialog.current?.showModal();
      requestAnimationFrame(()=>dialog.current?.querySelector('input')?.select());
    }
  }

  return <div className="app-shell explorer-shell pearl-lab">
    <div className="lab-view-controls">
      <h1>结构实验室</h1>
      <div className="lab-side-toggles">
        <button aria-pressed={!leftOpen} onClick={()=>setLeftOpen(!leftOpen)} aria-label={leftOpen?'收起样本':'展开样本'} title={leftOpen?'收起样本':'展开样本'}><PanelLeft size={17}/></button>
        <button aria-pressed={!rightOpen} onClick={()=>setRightOpen(!rightOpen)} aria-label={rightOpen?'收起洞察':'展开洞察'} title={rightOpen?'收起洞察':'展开洞察'}><PanelRight size={17}/></button>
        <button onClick={()=>{setLeftOpen(focused);setRightOpen(focused)}} aria-pressed={focused}><Fullscreen size={15}/>{focused?'退出专注':'专注模式'}</button>
      </div>
      <div className="lab-perspectives">
        <button aria-pressed={!confidenceFocus} onClick={reset}>完整结构</button>
        <button disabled={!ready} aria-pressed={confidenceFocus} onClick={()=>{
          select(null);setConfidenceFocus(true);setColor('confidence');
          if(confidenceFocus&&!range&&confident.length)viewer.current?.zoomTo({resi:confident});
        }}>高置信度区域聚焦</button>
      </div>
      <button className="lab-tour" aria-label="开始引导探索" onClick={()=>goTour(0)} disabled={!ready}><Compass size={17}/> 引导探索</button>
    </div>
    {task&&<p className="task-context"><BookOpen size={15}/>学习任务 · {id} / {lessons[task].start}–{lessons[task].end}<Link to={`/learn/${task}#observe`}>返回课程</Link></p>}
    <main className={'workspace '+(!leftOpen?'hide-library ':'')+(!rightOpen?'hide-inspector':'')}>
      <SampleList id={id} onChoose={next=>setParams({id:next})}/>
      <section className="center-column">
        <div className="viewer-panel panel" ref={stage}>
          <div className="lab-depth" aria-hidden="true"><div/></div>
          <div className="viewer-top">
            <div>
              <h2>{data?.gene||sample?.gene||id}<span>{data?.title||sample?.name}</span></h2>
              <div className="model-meta"><span>{data?.id||id}</span><span>链 A</span><span>{data?.sequence.length||sample?.length||'—'} aa</span>
                <span>AlphaFold 预测{data?.modelVersion?` v${data.modelVersion}`:''}</span></div>
            </div>
            <button className="icon-button" title="全屏视图" aria-pressed={fullscreen} onClick={()=>{
              if(document.fullscreenElement)void document.exitFullscreen();
              else if(stage.current?.requestFullscreen)stage.current.requestFullscreen().catch(()=>setNotice('当前环境不支持全屏。'));
              else setNotice('当前环境不支持全屏。');
            }}>{fullscreen?<Minimize size={17}/>:<Expand size={17}/>}</button>
          </div>
          <div className="molecular-canvas" ref={host} aria-label="三维结构，方向键旋转，加减键缩放" tabIndex={0}
            onPointerDown={stopFocus} onWheel={stopFocus}
            onKeyDown={e=>{
              const v=viewer.current;
              if(!v||!ready)return;
              if(e.key==='ArrowRight'||e.key==='ArrowLeft')v.rotate(e.key==='ArrowRight'?8:-8,'y');
              else if(e.key==='ArrowUp'||e.key==='ArrowDown')v.rotate(e.key==='ArrowUp'?8:-8,'x');
              else if(['+','=','-'].includes(e.key)){stopFocus();v.zoom(e.key==='-'?.9:1.1)}
              else return;
              e.preventDefault();
            }}/>
          {current&&data&&<ChainMarker viewer={viewer} residues={data.residues} cursor={cursor}/>}
          {(!ready||surfaceBusy)&&!error&&<div className="loading"><span className="spinner"/>{surfaceBusy?'正在生成分子表面…':'正在构建三维结构…'}</div>}
          {error&&<div className="viewer-error">
            {sample&&!ready&&<img src={`/art/library/${sample.id}.svg`} alt="静态 Cα 结构投影"/>}
            <span>{sample&&!ready?'静态投影 · ':''}{error}</span>
            <button onClick={()=>setLoadVersion(v=>v+1)}>重新载入</button>
          </div>}
          <div className="viewer-left-controls">
            <button className={spin?'active':''} title={spin?'暂停旋转':'自动旋转'} onClick={()=>setSpin(!spin)} disabled={!ready}>{spin?<Pause size={17}/>:<Rotate3d size={19}/>}</button>
            <button title="重置视角" onClick={reset} disabled={!ready}><Focus size={18}/></button>
            <button title="导出三维截图" onClick={()=>download('image')} disabled={!ready||surfaceBusy}><Download size={17}/></button>
            <button className="copy-view" title="复制观察链接" aria-label="复制观察链接" disabled={!ready} onClick={share}><Link2 size={18}/></button>
          </div>
          <dialog className="observation-dialog" ref={dialog} aria-labelledby="copy-title">
            <h3 id="copy-title">复制观察链接</h3>
            <p>浏览器无法自动复制。请复制下方链接，打开后可恢复选区、对照和显示设置。</p>
            <input aria-label="观察链接" value={manualLink} readOnly onFocus={e=>e.target.select()}/>
            <form method="dialog"><button>关闭</button></form>
          </dialog>
          {confidenceFocus&&<div className="lab-threshold">
            <label>pLDDT ≥ {threshold}<input aria-label="聚焦置信度阈值" type="range" min="50" max="95" value={threshold} onChange={e=>setThreshold(Number(e.target.value))}/></label>
            <span>{confident.length} 残基 · {range?'选区仍高亮':'其余淡化'}</span>
          </div>}
          <div className={'canvas-caption '+(current?'tracing':'')}>
            {current?<><span className="walk-stats">{current.aa3} {cursor} · <span>pLDDT </span>{current.confidence.toFixed(1)}</span>
              <input type="range" min={1} max={data?.sequence.length} value={cursor} aria-label="沿链观察位置" onChange={e=>{setPlaying(false);setCursor(Number(e.target.value))}}/>
              <button onClick={()=>focus([cursor,cursor])}>定位</button>
              <button aria-label="退出沿链漫游" onClick={()=>{setPlaying(false);setCursor(0)}}><X size={14}/></button></>:
              <><span className="live-dot"/>{ready?'INTERACTIVE 3D':error?'PREVIEW':'INITIALIZING'}<span>拖动旋转 · 滚轮缩放 · 点击选择残基</span></>}
            <button className="trace-control" disabled={!ready} onClick={trace} title="沿真实 Cα 主链依次查看每个残基的位置和置信度">
              {playing?<Pause size={13}/>:<Play size={13}/>}{playing?'暂停':current&&cursor!==data?.sequence.length?'继续':'沿链漫游'}
            </button>
          </div>
          {tour&&data&&<div className="tour-card">
            <button className="tour-close" aria-label="关闭导览" onClick={()=>setTour(false)}><X size={15}/></button>
            <div className="eyebrow">引导探索 · 0{step+1} / 03</div>
            <h3>{tourItems[step].title}</h3><p>{tourItems[step].text}</p>
            <button onClick={()=>step<2?goTour(step+1):setTour(false)}>{step<2?'继续探索':'完成导览'} <ChevronRight size={14}/></button>
          </div>}
          <div className="viewer-bottom">
            <div className="segmented">
              {[['cartoon','飘带'],['surface','分子表面'],['sticks','球棍细节']].map(([key,label])=><button key={key} className={mode===key?'active':''} aria-pressed={mode===key} onClick={()=>setMode(key)} disabled={!ready}>{label}</button>)}
            </div>
            <div className="color-control"><span>着色</span><select aria-label="结构着色方式" value={color} onChange={e=>setColor(e.target.value)}>
              <option value="confidence">预测置信度</option><option value="domains">功能结构域</option><option value="uniform">极光青</option>
            </select></div>
          </div>
        </div>
        <SequencePanel key={id} data={data} range={range} pick={pick} pending={pending} toggle={togglePick} showModel={showModel} reset={reset} cursor={cursor}/>
      </section>

      <aside className="inspector panel">
        <div className="panel-heading"><span>结构洞察</span><span className="scope-tag">{range?`区域 ${range[0]}–${range[1]}`:'完整结构'}</span>
          {range&&<button className="model-jump" onClick={showModel}>查看模型</button>}
        </div>
        <div className="insight-intro">
          <span className="eyebrow">{data?.organism}</span>
          <h3>{data?.proteinName||(error?'暂无结构数据':'载入中…')}</h3>
          <p>{data?.description}</p>
        </div>
        <div className="metric-row">
          <div><span title="局部结构预测置信度，取值 0 至 100。分值越高，局部结构预测越可靠。">平均 pLDDT <CircleHelp size={12}/></span><strong>{data?avg.toFixed(1):'—'}<small>/100</small></strong></div>
          <div><span>≥70 残基占比</span><strong>{selected.length?(high/selected.length*100).toFixed(0):'—'}<small>%</small></strong></div>
        </div>
        <div className="confidence-legend">
          <div className="lab-scale">{confidenceColors.map((c,i)=><i key={i} style={{background:c}}/>)}</div>
          <div><span>低</span><span>50</span><span>70</span><span>90</span><span>高</span></div>
        </div>
        <div className="inspector-tabs">
          <button className={tab==='features'?'active':''} onClick={()=>setTab('features')}>功能注释</button>
          <button className={tab==='analysis'?'active':''} onClick={()=>setTab('analysis')}>区域分析 {range&&<i/>}</button>
        </div>
        {tab==='features'?<div className="feature-content">
          <div className="section-label">UniProt 注释 <span>{annotations.length} 项</span></div>
          <div className="feature-list">
            {data&&!data.features.length&&<p>该样本暂无可定位的功能注释。</p>}
            {data&&annotations.map((f,i)=>{
              const accent=f.type==='Domain'?palette[data.features.filter(a=>a.type==='Domain').indexOf(f)%palette.length]:'#819ebb';
              return <button key={i} className={`feature ${activeFeature===f.description&&range?.[0]===f.start?'feature-active':''}`}
                onClick={()=>{focus([f.start,f.end],f.description);setColor('domains')}}>
                <span className="feature-stripe" style={{background:accent}}/>
                <div>
                  <div className="feature-type">{typeName[f.type]||f.type}<span>{f.start===f.end?f.start:`${f.start}–${f.end}`}</span></div>
                  <strong>{f.description}</strong>
                  <div className="feature-track"><i style={{left:`${(f.start-1)/data.sequence.length*100}%`,width:`${Math.max(1.5,(f.end-f.start+1)/data.sequence.length*100)}%`,background:accent}}/></div>
                </div><ChevronRight size={13}/>
              </button>
            })}
          </div>
          {data?.function&&!notes[id]&&<div className="science-note"><BookOpen size={16}/><div><strong>功能说明</strong><p>{data.function}</p></div></div>}
        </div>:<div className="analysis-content">
          <div className="section-label">选择序列区间 <span>1 — {data?.sequence.length}</span></div>
          <form className="range-inputs" onSubmit={e=>{e.preventDefault();applyRange()}}>
            <input type="number" aria-label="起始残基" placeholder="起点" value={start} onChange={e=>setStart(e.target.value)}/><span>—</span>
            <input type="number" aria-label="终止残基" placeholder="终点" value={end} onChange={e=>setEnd(e.target.value)}/>
            <button title="定位区间" disabled={!ready}><Focus size={15}/></button>
          </form>
          <div className="range-label">{range?`当前区间 ${range[0]}–${range[1]}`:'当前统计 · 完整蛋白质'}</div>
          <div className="analysis-stat"><span>残基数量</span><strong>{selected.length}</strong></div>
          <div className="analysis-stat"><span>平均 pLDDT</span><strong>{avg.toFixed(2)}</strong></div>
          <div className="analysis-stat"><span>低置信度比例 &lt;50</span><strong>{selected.length?(selected.filter(r=>r.confidence<50).length/selected.length*100).toFixed(1):0}%</strong></div>
          {data&&<RegionComparison data={data} reference={reference} pin={setReference} range={range} focus={focus}/>}
          <div className="section-label composition-title">主要氨基酸组成</div>
          {composition.map(([aa,n])=><div className="composition" key={aa}><span>{aa}</span><div><i style={{width:`${n/selected.length*100}%`}}/></div><span>{(n/selected.length*100).toFixed(1)}%</span></div>)}
          <button className="export-report" onClick={()=>download('report')} disabled={!ready}><Download size={14}/> 导出区域分析 JSON</button>
          <button className="share-report" onClick={share} disabled={!ready}><Link2 size={14}/>复制观察链接</button>
        </div>}
        {data&&<div className="inspector-source">
          <span><Check size={12}/> 数据来源</span>
          <div><a href={data.source.alphafold} target="_blank" rel="noreferrer">模型 <ArrowUpRight size={12}/></a>
            <a href={data.source.uniprot} target="_blank" rel="noreferrer">注释 <ArrowUpRight size={12}/></a></div>
        </div>}
      </aside>
    </main>
    {notice&&<div role="status" className="toast">{notice}</div>}
  </div>;
}
