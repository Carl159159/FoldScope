import {useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate,useNavigationType,useSearchParams} from 'react-router-dom';
import {Search,ArrowUpRight,ChevronLeft,ChevronRight,RotateCw,LayoutGrid,List,SlidersHorizontal,X,Check,Box} from 'lucide-react';
import {api,type Protein} from '../lib/api';
import {useSession} from '../lib/session';
import ProteinCard,{type LibraryCard} from '../components/ProteinCard';

type Category={key:string;name:string;count:number};
type Stats={count:number;modelCount:number;majorCount:number;fetchedAt:string;categories:Category[]};
type Results={results:LibraryCard[];total:number;page:number;pages:number;fetchedAt:string};
type LiveResults={results:Protein[];fetchedAt:string};
const examples=[
  {id:'P02144',name:'肌红蛋白'},
  {id:'P12931',name:'SRC 激酶'},
  {id:'P01308',name:'胰岛素'},
  {id:'P04637',name:'p53'},
];

// A slowly moving fan of translucent filaments, with the text left above clear water.
function Tide(){
  return <svg className="atlas-waves" aria-hidden="true" viewBox="0 0 960 232" preserveAspectRatio="none">
    <defs>
      <linearGradient id="atlas-current">
        <stop stopColor="currentColor" stopOpacity="0"/>
        <stop offset=".35" stopColor="currentColor" stopOpacity=".6"/>
        <stop offset=".61" stopColor="#b9afff"/>
        <stop offset=".73" stopColor="#ffcaac"/>
        <stop offset=".88" stopColor="currentColor" stopOpacity=".4"/>
        <stop offset="1" stopColor="currentColor" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <g stroke="url(#atlas-current)" fill="none" strokeWidth=".85">
      {Array.from({length:44},(_,i)=><path key={i} opacity={.3+.45*Math.cos(i/14)**2}
        d={`M 0 ${175-i} C 170 ${-10+i*6} 337 ${325-i*8} 510 ${86+i*1.6} S 732 ${280-i*6.5} 960 ${100+i*2}`}/>)}
    </g>
  </svg>;
}

export default function ProteinLibrary(){
  const [params,setParams]=useSearchParams();
  const {search}=useLocation();
  const navigate=useNavigate();
  const {prefs}=useSession();
  const q=params.get('q')||'',category=params.get('categories')||'';
  // Router navigation may be deferred. Keep keystrokes and IME composition synchronous.
  const [text,setText]=useState(q);
  const navigation=useNavigationType();
  useEffect(()=>{if(navigation==='POP')setText(q)},[navigation,q]);
  const modeled=params.get('modeled')==='true',page=Math.max(1,Number(params.get('page'))||1);
  const list=params.get('view')==='list';
  const selected=category.split(',').filter(Boolean);
  const [draft,setDraft]=useState(selected),[draftModeled,setDraftModeled]=useState(modeled);
  const [stats,setStats]=useState<Stats|null>(null),[result,setResult]=useState<Results|null>(null);
  const [statsFailed,setStatsFailed]=useState(false);
  const [busy,setBusy]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  const [online,setOnline]=useState(false),[live,setLive]=useState<LiveResults|null>(null),[liveError,setLiveError]=useState('');
  const [liveRetry,setLiveRetry]=useState(0);
  const drawer=useRef<HTMLButtonElement>(null);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const grid=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    function focusSearch(e:KeyboardEvent){
      if(e.key!=='/'||e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
      if(e.target instanceof HTMLElement&&(e.target.isContentEditable||e.target.closest('input,textarea,select,[role=dialog],dialog')))return;
      e.preventDefault();
      input.current?.focus();
      input.current?.select();
    }
    window.addEventListener('keydown',focusSearch);
    return()=>window.removeEventListener('keydown',focusSearch);
  },[]);
  useEffect(()=>{
    const abort=new AbortController();
    setStatsFailed(false);
    api<Stats>('/library/stats',{signal:abort.signal})
      .then(data=>{if(!abort.signal.aborted)setStats(data)})
      .catch(()=>{if(!abort.signal.aborted)setStatsFailed(true)});
    return()=>abort.abort();
  },[retry]);
  useEffect(()=>setDraft(category.split(',').filter(Boolean)),[category]);
  useEffect(()=>setDraftModeled(modeled),[modeled]);
  useEffect(()=>{
    const abort=new AbortController();
    setBusy(true);setError('');
    const query=new URLSearchParams({q,categories:category,modeled:String(modeled),page:String(page),size:'12'});
    const timer=setTimeout(()=>api<Results>('/library?'+query,{signal:abort.signal})
      .then(data=>{if(!abort.signal.aborted)setResult(data)})
      .catch(e=>{if(!abort.signal.aborted)setError(e.message)})
      .finally(()=>{if(!abort.signal.aborted)setBusy(false)}),q?180:0);
    return()=>{clearTimeout(timer);abort.abort()};
  },[q,category,modeled,page,retry]);
  useEffect(()=>{
    if(!online)return;
    const abort=new AbortController();
    setLive(null);setLiveError('');
    const timer=setTimeout(()=>api<LiveResults>('/proteins?q='+encodeURIComponent(q),{signal:abort.signal})
      .then(data=>{if(!abort.signal.aborted)setLive(data)})
      .catch(e=>{if(!abort.signal.aborted)setLiveError(e.message)}),400);
    return()=>{clearTimeout(timer);abort.abort()};
  },[online,q,liveRetry]);

  function update(values:Record<string,string>,replace=false){
    if(values.q!==undefined)setText(values.q);
    const next=new URLSearchParams(params);
    Object.entries(values).forEach(([k,v])=>v?next.set(k,v):next.delete(k));
    setParams(next,{replace});
  }
  function turn(next:number){
    update({page:String(next)});
    const reduce=prefs.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('library-results')?.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
  }
  function closeFilters(){
    setFiltersOpen(false);
    setDraft(selected);
    setDraftModeled(modeled);
    drawer.current?.focus({preventScroll:true});
  }
  function clearKeyword(){
    update({q:'',page:''});
    input.current?.focus();
  }
  function reset(keepKeyword=false){
    setDraft([]);setDraftModeled(false);
    update({categories:'',modeled:'',page:'',q:keepKeyword?q:''});
    input.current?.focus();
  }
  const hasFilters=selected.length>0||modeled;
  const canOpen=q===text&&!!q.trim()&&!busy&&!error&&!!result?.total;
  const single=canOpen&&result?.total===1?result.results[0]:undefined;
  const current=result?.page||1,pages=result?.pages||1;
  const numbers=[...new Set([1,...Array.from({length:5},(_,i)=>current-2+i).filter(n=>n>=1&&n<=pages),pages])];
  const hasProfile=result?.results.some(p=>p.coverKind!=='structure');
  return <main className="site-container inner-page protein-library pearl-atlas">
    <header className="atlas-head">
      <Tide/>
      <div>
        <span className="atlas-kicker">Molecular portraits</span>
        <h1>蛋白质图鉴</h1>
      </div>
      <div className="library-facts">
        <span><strong>{stats?.count.toLocaleString('en-US')||'—'}</strong>已审校词条</span>
        <span><strong>{stats?.modelCount??'—'}</strong>离线结构</span>
        <span><strong>{stats?.majorCount??'—'}</strong>中文名称</span>
      </div>
    </header>

    <div className="atlas-tools" onKeyDown={e=>{if(filtersOpen&&e.key==='Escape')closeFilters()}}>
      <div className="catalog-search">
        <Search size={19}/>
        <input ref={input} placeholder="搜索名称、基因或 UniProt ID" aria-label="搜索蛋白质" value={text}
          aria-keyshortcuts="/" aria-controls="library-results" maxLength={120} autoComplete="off" spellCheck={false}
          onChange={e=>update({q:e.target.value,page:''},true)}
          onKeyDown={e=>{
            if(e.nativeEvent.isComposing||filtersOpen)return;
            if(e.key==='Escape'&&q)clearKeyword();
            if(e.key!=='Enter'||!canOpen)return;
            if(single)navigate('/proteins/'+single.id,{state:{atlasSearch:search}});
            else grid.current?.querySelector<HTMLAnchorElement>('.catalog-card')?.focus();
          }}/>
        {!q&&<kbd className="atlas-shortcut" aria-hidden="true">/</kbd>}
        {canOpen&&<span className="atlas-key-tip"><kbd>Enter</kbd>{single?'打开词条':'定位结果'}</span>}
        {q&&<button type="button" aria-label="清除关键词" onClick={clearKeyword}><X size={16}/></button>}
      </div>
      <button type="button" className="atlas-offline" aria-pressed={modeled} onClick={()=>update({modeled:modeled?'':'true',page:''})}>
        {modeled?<Check size={17}/>:<Box size={17}/>}仅看离线 3D
      </button>
      <button className="filter-drawer" ref={drawer} type="button" aria-expanded={filtersOpen}
        aria-controls="atlas-filter-panel" onClick={()=>filtersOpen?closeFilters():setFiltersOpen(true)}>
        <SlidersHorizontal size={17}/>筛选{selected.length>0&&<span>{selected.length}</span>}
      </button>
      <fieldset id="atlas-filter-panel" className="catalog-filters" hidden={!filtersOpen}>
          <legend>按功能分类，可多选</legend>
          {!stats&&<div className="atlas-filter-status" role="status">
            {statsFailed?<>分类暂时无法加载<button type="button" className="atlas-clear" onClick={()=>setRetry(n=>n+1)}>重新加载</button></>:'正在读取分类…'}
          </div>}
          <div className="filter-options">
            {stats?.categories.map(c=><label key={c.key}>
              <input type="checkbox" checked={draft.includes(c.key)}
                onChange={e=>setDraft(e.target.checked?[...draft,c.key]:draft.filter(v=>v!==c.key))}/>
              <span>{c.name}<small>{c.count}</small></span>
            </label>)}
          </div>
          <div className="model-filter">
            <label><input type="checkbox" checked={draftModeled} onChange={e=>setDraftModeled(e.target.checked)}/>仅看已缓存的 3D 结构</label>
            <span>其余条目可尝试在线载入</span>
          </div>
          <div className="filter-confirm">
            <span>{draft.length?`已选择 ${draft.length} 个分类`:'全部分类'}</span>
            <button type="button" className="atlas-clear" onClick={()=>{setDraft([]);setDraftModeled(false)}}>清空</button>
            <button type="button" className="primary-link" onClick={()=>{
              update({categories:draft.join(','),modeled:draftModeled?'true':'',page:''});closeFilters();
            }}>确定</button>
          </div>
      </fieldset>
    </div>

    {!q&&!hasFilters&&page===1&&!filtersOpen&&<nav className="atlas-examples" aria-label="精选蛋白质">
      <span>从这里开始</span>
      {examples.map(({id,name})=><Link key={id} to={'/proteins/'+id} state={{atlasSearch:search}}>
        {name}<small>{id}</small>
      </Link>)}
    </nav>}
    {hasFilters&&<div className="atlas-chosen" role="group" aria-label="已应用的筛选条件">
      {modeled&&<button type="button" aria-label="移除离线 3D 筛选" onClick={()=>update({modeled:'',page:''})}>
        离线 3D<X size={13}/>
      </button>}
      {selected.map(key=>{
        const name=stats?.categories.find(c=>c.key===key)?.name||key;
        return <button key={key} type="button" aria-label={`移除${name}筛选`}
          onClick={()=>update({categories:selected.filter(c=>c!==key).join(','),page:''})}>
          {name}<X size={13}/>
        </button>;
      })}
    </div>}

    <section id="library-results" aria-busy={busy}>
      <div className="atlas-results-head">
        <div aria-live="polite" aria-atomic="true">
          <h2>{q?'检索结果':modeled?'离线结构':category?'已筛选':'全部条目'}</h2>
          <span>{busy?'检索中…':error?'—':(result?.total.toLocaleString('en-US')||0)}</span>
          {(hasFilters||q)&&<button type="button" onClick={()=>reset()} className="atlas-clear">重置</button>}
        </div>
        <div className="atlas-switch" role="group" aria-label="浏览视图">
          <button type="button" title="图鉴视图" aria-label="图鉴视图" aria-pressed={!list} onClick={()=>update({view:''},true)}><LayoutGrid size={17}/></button>
          <button type="button" title="列表视图" aria-label="列表视图" aria-pressed={list} onClick={()=>update({view:'list'},true)}><List size={19}/></button>
        </div>
      </div>
      {hasProfile&&!error&&<p className="atlas-hint">丝带描绘 Cα 轨迹。没有离线结构时，花瓣长度表示各类氨基酸的占比。</p>}
      {error?<div className="empty-box">
        <h3>知识库暂未连接</h3><p>{error}</p>
        <button className="primary-link" onClick={()=>setRetry(n=>n+1)}><RotateCw size={16}/>重试</button>
        <Link className="inline-link" to="/explore">打开内置结构实验室 →</Link>
      </div>:<>
        <div ref={grid} inert={busy} className={'protein-grid'+(list?' atlas-list':'')}>
          {result?.results.map(p=><ProteinCard key={p.id} protein={p}/>)}
        </div>
        {!busy&&result?.total===0&&<div className="empty-box"><h3>没有找到匹配的词条</h3>
          {hasFilters&&q.trim()?<>
            <p>当前筛选范围内没有匹配项，可以保留关键词，在全部词条中查找。</p>
            <button className="inline-link" onClick={()=>reset(true)}>保留关键词，清除筛选</button>
          </>:<>
            <p>{hasFilters?'试试其他分类，或取消离线 3D 限制。':'试试基因名、英文名称或 UniProt ID，也可以在下方展开在线检索。'}</p>
            <button className="inline-link" onClick={()=>reset()}>重置检索</button>
          </>}
        </div>}
      </>}
      {!!result?.total&&!error&&pages>1&&<nav className="library-pagination" aria-label="蛋白质分页">
        <button disabled={current<=1||busy} onClick={()=>turn(current-1)}><ChevronLeft size={16}/>上一页</button>
        <div>{numbers.map((n,i,arr)=><span key={n}>
          {i>0&&n-arr[i-1]>1&&<span className="page-ellipsis">…</span>}
          <button disabled={busy} className={n===current?'active':''} aria-current={n===current?'page':undefined} aria-label={`第 ${n} 页`} onClick={()=>turn(n)}>{n}</button>
        </span>)}</div>
        <button disabled={current>=pages||busy} onClick={()=>turn(current+1)}>下一页<ChevronRight size={16}/></button>
      </nav>}
    </section>
    {stats&&<p className="library-source">UniProt / Swiss-Prot · 获取于 {new Date(stats.fetchedAt).toLocaleDateString('zh-CN')} · <a href="https://www.uniprot.org/help/license" target="_blank" rel="noreferrer">CC BY 4.0 <ArrowUpRight size={13}/></a></p>}
    <details className="live-search" onToggle={e=>setOnline(e.currentTarget.open)}>
      <summary>在 UniProt 中继续在线检索 <ArrowUpRight size={16}/></summary>
      <p>使用当前关键词，检索更多已审校人类蛋白质。</p>
      {online&&!live&&!liveError&&<p role="status">正在连接 UniProt…</p>}
      {liveError&&<p className="inline-state" role="status">在线数据暂未连接，本地知识库仍可使用。
        <button type="button" className="atlas-clear" onClick={()=>setLiveRetry(n=>n+1)}>重新连接</button>
      </p>}
      {live?.results.length===0&&<p role="status">UniProt 未找到匹配词条，请调整搜索关键词。</p>}
      <div className="remote-grid">{live?.results?.map(p=><Link key={p.id} to={'/proteins/'+p.id} state={{atlasSearch:search}}>
        <span>{p.gene}</span><h3>{p.proteinName}</h3><small>{p.id} · {p.sequence.length} aa</small>
      </Link>)}</div>
      {live&&<p className="fetched">UniProt · {new Date(live.fetchedAt).toLocaleString('zh-CN')}</p>}
    </details>
  </main>;
}
