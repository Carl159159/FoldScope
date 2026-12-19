import {useEffect,useRef,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';

import SavedAction from './SavedAction';
import {useSession} from '../lib/session';

export type LibraryCard={
  id:string;gene:string;title:string;proteinName:string;category:string;categoryKey:string;
  length:number;summary:string;subtitle:string;cover:string;coverKind:string;modelAvailable:boolean;major:boolean;
};

type Composition={alphabet:string;counts:Record<string,number[]>};
type Profile={counts:number[];alphabet:string;length:number};
type Point={x:number;y:number;z:number};
type PortraitProps={id:string;title:string;modeled:boolean;cover?:string;large?:boolean};
const base='/art/pearl-atlas/';
let composition:Promise<Composition>|undefined;

// Load the small trace files instead of downloading full atom records for each search result.
async function loadPortrait(id:string,modeled:boolean,signal:AbortSignal):Promise<Point[]|Profile>{
  if(!modeled){
    composition??=fetch(base+'composition.json').then(res=>{
      if(!res.ok)throw Error();
      return res.json();
    }).catch(error=>{composition=undefined;throw error});
    const {alphabet,counts}=await composition;
    if(!counts[id])throw Error();
    return {alphabet,counts:counts[id],length:counts[id].reduce((sum,n)=>sum+n,0)};
  }
  const res=await fetch(base+encodeURIComponent(id)+'.json',{signal});
  if(!res.ok)throw Error();
  const values:number[]=await res.json();
  if(!Array.isArray(values)||values.length%3||!values.length)throw Error();
  const points:Point[]=[];
  for(let i=0;i<values.length;i+=3)points.push({x:values[i],y:values[i+1],z:values[i+2]});
  return points;
}

// Orthographic projection with depth-sorted Catmull–Rom segments through every Cα.
function drawTrace(ctx:CanvasRenderingContext2D,points:Point[],angle:number,hue:number){
  const {width:w,height:h}=ctx.canvas;
  const cy=Math.cos(angle),sy=Math.sin(angle);
  const projected=points.map(({x,y,z})=>{
    const a=x*cy+z*sy,b=z*cy-x*sy;
    // Canvas y grows down, so flip the projected vertical axis to preserve handedness.
    return {x:a,y:-(y*.9+b*.436),z:b*.9-y*.436};
  });
  const [x0,y0,z0]=(['x','y','z'] as const).map(k=>Math.min(...projected.map(p=>p[k])));
  const [x1,y1,z1]=(['x','y','z'] as const).map(k=>Math.max(...projected.map(p=>p[k])));
  const scale=.9*Math.min(w/(x1-x0||1),h/(y1-y0||1));
  const width=Math.min(h*.065,Math.max(h*.013,scale*25));
  projected.forEach(p=>{
    p.x=(p.x-(x0+x1)/2)*scale+w/2;
    p.y=(p.y-(y0+y1)/2)*scale+h/2;
    p.z=(p.z-z0)/(z1-z0||1);
  });
  const ordered=projected.slice(1).map((p,i)=>({i,z:(projected[i].z+p.z)/2}));
  ordered.sort((a,b)=>a.z-b.z);
  ctx.clearRect(0,0,w,h);
  ctx.lineCap='round';
  for(const {i,z} of ordered){
    const a=projected[i],b=projected[i+1],prev=projected[i-1]||a,next=projected[i+2]||b;
    const t=i/(projected.length-1);
    const shade=hue+Math.sin(t*Math.PI*2)*7;
    const light=34+z*48;
    const diameter=width*(.79+.32*z);
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.bezierCurveTo(a.x+(b.x-prev.x)/6,a.y+(b.y-prev.y)/6,
      b.x-(next.x-a.x)/6,b.y-(next.y-a.y)/6,b.x,b.y);
    ctx.lineWidth=diameter*1.16;
    ctx.strokeStyle='hsl('+shade+' 50% '+(light-18)+'%)';
    ctx.stroke();
    ctx.save();
    ctx.translate(-.07*diameter,-.12*diameter);
    // Current paths are already transformed, so offset each reflected highlight explicitly.
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.bezierCurveTo(a.x+(b.x-prev.x)/6,a.y+(b.y-prev.y)/6,
      b.x-(next.x-a.x)/6,b.y-(next.y-a.y)/6,b.x,b.y);
    ctx.lineWidth=diameter*.85;
    ctx.strokeStyle='hsl('+shade+' 44% '+light+'%)';
    ctx.stroke();
    ctx.lineWidth=diameter*.29;
    ctx.strokeStyle='hsl('+(shade-4)+' 45% '+(light+16)+'%)';
    ctx.stroke();
    ctx.restore();
  }
}

function drawComposition(ctx:CanvasRenderingContext2D,profile:Profile,angle:number,hue:number){
  const {width:w,height:h}=ctx.canvas;
  ctx.clearRect(0,0,w,h);
  const {counts,alphabet,length}=profile;
  const most=Math.max(...counts);
  ctx.save();
  ctx.translate(w/2,h/2);
  const radius=Math.min(w,h)*.46;
  const step=Math.PI*2/counts.length;
  counts.forEach((n,i)=>{
    if(!n)return;
    ctx.save();
    ctx.rotate(i*step+angle);
    const height=radius*(.23+.75*Math.sqrt(n/most));
    const color=hue+10*Math.cos(i*step);
    const ink=ctx.createLinearGradient(0,-radius*.2,0,-height);
    ink.addColorStop(0,'hsla('+color+',65%,53%,.16)');
    ink.addColorStop(.68,'hsla('+color+',80%,70%,.68)');
    ink.addColorStop(1,'hsla('+(color-8)+',90%,84%,.96)');
    ctx.beginPath();
    ctx.moveTo(0,-radius*.2);
    ctx.bezierCurveTo(-height*.28,-height*.68,-height*.09,-height*.9,0,-height);
    ctx.bezierCurveTo(height*.15,-height*.91,height*.18,-height*.66,0,-radius*.2);
    ctx.fillStyle=ink;
    ctx.fill();
    ctx.strokeStyle='hsla('+color+',95%,85%,.8)';
    ctx.lineWidth=Math.max(.65,radius*.004);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0,-radius*.26);
    ctx.quadraticCurveTo(-height*.045,-height*.64,0,-height*.94);
    ctx.stroke();
    ctx.restore();
  });
  if(radius>80){
    ctx.fillStyle='#f5fbff';
    ctx.textAlign='center';
    ctx.font='500 '+radius*.17+'px Consolas, monospace';
    ctx.fillText(alphabet[counts.indexOf(most)],0,-radius*.013);
    ctx.font=radius*.105+'px Consolas, monospace';
    ctx.fillText((most/length*100).toFixed(1)+'%',0,radius*.115);
  }
  ctx.restore();
}

// A single active portrait follows pointer or keyboard focus. Other cards cost no animation frames.
export function MolecularPortrait({id,title,modeled,cover,large}:PortraitProps){
  const canvas=useRef<HTMLCanvasElement>(null);
  const [fallback,setFallback]=useState(false);
  const {prefs}=useSession();
  useEffect(()=>{
    const el=canvas.current;
    const ctx=el?.getContext('2d');
    const link=el?.closest('a');
    if(!el||!ctx||!link){setFallback(true);return}
    const abort=new AbortController();
    let data:Point[]|Profile|undefined,frame=0,angle=0,target=0,last=0;
    const reduced=prefs.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hue=Number.parseFloat(getComputedStyle(el).getPropertyValue('--portrait-hue'))||198;
    const render=()=>{
      if(!data)return;
      if(Array.isArray(data))drawTrace(ctx,data,.68+angle,hue);
      else drawComposition(ctx,data,angle,hue);
    };
    function tick(now:number){
      if(now-last>=32){
        last=now;
        angle+=(target-angle)*.15;
        if(Math.abs(angle-target)<.004)angle=target;
        render();
      }
      frame=angle!==target?requestAnimationFrame(tick):0;
    }
    function turn(next:number){
      if(reduced||!data)return;
      target=next;
      if(!frame)frame=requestAnimationFrame(tick);
    }
    const shift=(e:PointerEvent)=>{
      if(e.pointerType==='touch')return;
      const rect=el.getBoundingClientRect();
      turn(Math.min(.75,Math.max(-.75,((e.clientX-rect.left)/rect.width-.5)*1.5)));
    };
    const reset=()=>turn(0);
    const focus=()=>turn(.38);
    function measure(){
      if(!el)return;
      const ratio=Math.min(2,window.devicePixelRatio||1);
      el.width=Math.max(1,Math.round(el.clientWidth*ratio));
      el.height=Math.max(1,Math.round(el.clientHeight*ratio));
      render();
    }
    const resize=new ResizeObserver(measure);
    resize.observe(el);
    loadPortrait(id,modeled,abort.signal).then(value=>{
      if(abort.signal.aborted)return;
      data=value;
      measure();
      el.dataset.ready='true';
    }).catch(()=>{if(!abort.signal.aborted)setFallback(true)});
    link.addEventListener('pointermove',shift);
    link.addEventListener('pointerleave',reset);
    link.addEventListener('focus',focus);
    link.addEventListener('blur',reset);
    return ()=>{
      abort.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      link.removeEventListener('pointermove',shift);
      link.removeEventListener('pointerleave',reset);
      link.removeEventListener('focus',focus);
      link.removeEventListener('blur',reset);
    };
  },[id,modeled,prefs.reduceMotion]);
  const label=modeled?'AlphaFold 模型的 Cα 轨迹':'氨基酸组成图，花瓣越长代表该氨基酸在序列中的占比越高，中心显示最常见残基及其比例';
  return <span className={'atlas-portrait'+(large?' is-large':'')}>
    <span className="atlas-tide" aria-hidden="true"/>
    {fallback&&cover?<img src={cover} alt={title+(modeled?' 结构投影':' 序列概念图')}/>:
      <canvas ref={canvas} role="img" aria-label={title+' · '+label}/>}
    <small>{modeled?'Cα 轨迹':fallback?'概念示意':'氨基酸组成'}</small>
  </span>;
}

export default function ProteinCard({protein:p}:{protein:LibraryCard}){
  const {pathname,search,state}=useLocation();
  const atlasSearch=pathname==='/proteins'?search:state?.atlasSearch;
  const showSubtitle=p.subtitle&&p.subtitle!==p.title;
  return <article className="catalog-item" data-group={p.categoryKey}>
    <Link className="catalog-card" to={'/proteins/'+p.id} state={{atlasSearch}}>
      <div className="atlas-plate">
        <div className="atlas-gene">{p.gene}</div>
        <MolecularPortrait id={p.id} title={p.title} modeled={p.coverKind==='structure'} cover={p.cover}/>
      </div>
      <div className="catalog-body">
        <span className="editorial-meta">{p.category} <b>·</b> {p.id}</span>
        <h2>{p.title}</h2>
        {showSubtitle&&<h3>{p.subtitle}</h3>}
        <p>{p.summary}</p>
        <div className="atlas-legend">
          <span>{p.length.toLocaleString()} aa</span>
          <span>{p.modelAvailable?'离线 3D':'在线检索结构'}</span>
        </div>
      </div>
    </Link>
    <SavedAction kind="favorite" id={p.id} title={p.title.slice(0,180)}/>
  </article>;
}
