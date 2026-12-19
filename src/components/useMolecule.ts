import {useEffect, useRef, useState} from 'react';
import type {AtomSpec, GLViewer} from '3dmol';
import {loadModel, type Protein} from '../lib/api';

export const palette = ['#82ece5', '#b19bff', '#ffba90', '#92dfaf'];
export const confidenceColors = ['#ff9d76', '#f8d778', '#6ee4ed', '#669dff'];
export const confColor = (n:number) => confidenceColors[n>90 ? 3 : n>=70 ? 2 : n>=50 ? 1 : 0];
const selectionColor = '#ffe4cb';
type Options = {
  id:string; mode:string; color:string; spin:boolean; range:[number,number]|null;
  onSelect:(n:number)=>void; onReset?:()=>void; threshold?:number;
};
const mol = () => (window as Window & {$3Dmol?:typeof import('3dmol')}).$3Dmol;

// A broadside view of the three teaching examples. Keep native atomic coordinates.
const views:Record<string, [number,number]> = {
  P12931:[0,45], P02144:[-75,45], P04637:[15,-75]
};
export function fitMolecule(v:GLViewer, protein:Protein) {
  const [yaw,pitch] = views[protein.id] ?? [22,-15];
  v.setView([0,0,0,0,0,0,0,1]);
  v.zoomTo();
  v.rotate(yaw,'y');
  v.rotate(pitch,'x');
  const box = v.getCanvas().getBoundingClientRect();
  if (!box.width || !box.height) return;
  const points = v.modelToScreen(protein.residues);
  let reachX=1, reachY=1;
  for (const {x,y} of points) {
    reachX=Math.max(reachX,Math.abs(x-box.left-window.scrollX-box.width/2));
    reachY=Math.max(reachY,Math.abs(y-box.top-window.scrollY-box.height/2));
  }
  // Leave room for side chains and controls, including portrait phone screens.
  const zoom = Math.min(protein.id==='P02144'?1.88:1.62, .395*box.width/reachX, .4*box.height/reachY);
  if (Number.isFinite(zoom)) v.zoom(zoom);
}

export function useMolecule({id,mode,color,spin,range,onSelect,onReset,threshold=0}:Options) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<GLViewer|null>(null);
  const callback = useRef(onSelect), reset = useRef(onReset);
  callback.current=onSelect;
  reset.current=onReset;
  const [data,setData] = useState<Protein|null>(null);
  const [error,setError] = useState(''), [surfaceError,setSurfaceError] = useState('');
  const [surfaceBusy,setSurfaceBusy] = useState(false);
  const [loadVersion,setLoadVersion] = useState(0);
  const loadedId = useRef('');
  const ready = !!data && loadedId.current===id && !error;

  useEffect(()=>{
    const m=mol(), node=host.current;
    if (!node) return;
    try {
      if (!m) throw Error('WebGL 引擎不可用');
      viewer.current=m.createViewer(node,{
        backgroundColor:'#12294a', backgroundAlpha:0, antialias:true,
        minimumZoomToDistance:9, cartoonQuality:12
      });
    } catch {
      setError('三维引擎启动失败，请使用支持 WebGL 的 Edge 或 Chrome');
    }
    return ()=>{
      const v=viewer.current;
      v?.spin(false);
      v?.setViewChangeCallback(null);
      v?.clear();
      v?.getCanvas().remove();
      viewer.current=null;
    };
  },[loadVersion]);

  useEffect(()=>{
    const v=viewer.current;
    if(!v) return;
    const abort=new AbortController();
    setData(null);
    setError('');
    setSurfaceError('');
    setSurfaceBusy(false);
    reset.current?.();
    v.spin(false);
    v.clear();
    loadModel(id,abort.signal).then(result=>{
      if(abort.signal.aborted) return;
      v.addModel(result.pdb,'pdb');
      v.setClickable({},true,(atom:AtomSpec)=>callback.current(Number(atom.resi)));
      fitMolecule(v,result.protein);
      loadedId.current=id;
      setData(result.protein);
    }).catch(e=>{
      if(!abort.signal.aborted) setError(e instanceof Error?e.message:'结构载入失败');
    });
    return ()=>abort.abort();
  },[id,loadVersion]);

  useEffect(()=>{
    const v=viewer.current;
    if(!ready || !data || !v) return;
    let stopped=false;
    v.removeAllSurfaces();
    setSurfaceBusy(false);
    setSurfaceError('');
    const domains=data.features.filter(f=>f.type==='Domain');
    const inRange=(a:AtomSpec)=>!!range && Number(a.resi)>=range[0] && Number(a.resi)<=range[1];
    const visible=(a:AtomSpec)=>Number(a.b)>=threshold || inRange(a);
    const atomColor=(a:AtomSpec)=>{
      if(inRange(a)) return selectionColor;
      if(!visible(a)) return '#495d7b';
      if(color==='confidence') return confColor(Number(a.b));
      if(color==='domains'){
        const i=domains.findIndex(d=>Number(a.resi)>=d.start && Number(a.resi)<=d.end);
        return i>=0 ? palette[i%palette.length] : '#869aba';
      }
      return '#86e3e7';
    };
    const ribbon={style:'oval', thickness:.48, arrows:true, colorfunc:atomColor};
    v.setStyle({}, {cartoon:{...ribbon,opacity:mode==='surface'?.36:1}});
    if(threshold>0) v.setStyle({predicate:(a:AtomSpec)=>!visible(a)},{
      cartoon:{...ribbon,opacity:.2}
    });
    const sel=range ? {resi:Array.from({length:range[1]-range[0]+1},(_,i)=>range[0]+i)} : {};
    if(mode==='sticks') v.addStyle(range?sel:threshold?{predicate:visible}:{},{
      stick:{radius:.13,colorfunc:atomColor}
    });
    if(range && range[1]-range[0]<15) v.addStyle(sel,{stick:{radius:.2,color:selectionColor}});
    v.render();
    if(mode==='surface' && (!threshold || range || data.residues.some(r=>r.confidence>=threshold))){
      setSurfaceBusy(true);
      const surfaceStyle={opacity:.79,colorfunc:atomColor};
      Promise.resolve().then(()=>{
        if(!stopped) return v.addSurface('MS',surfaceStyle,threshold?{predicate:visible}:{});
      }).then(()=>{
        if(!stopped) { setSurfaceBusy(false); v.render(); }
      }).catch(()=>{
        if(!stopped) { setSurfaceBusy(false); setSurfaceError('表面生成失败，请切回飘带后重试'); }
      });
    }
    return ()=>{ stopped=true; };
  },[data,ready,mode,color,range,threshold]);

  useEffect(()=>{
    const v=viewer.current;
    if(ready) v?.spin(spin?'y':false,.28);
    return ()=>v?.spin(false);
  },[spin,ready]);
  return {host,viewer,data,ready,error:error||surfaceError,surfaceBusy,loadVersion,setLoadVersion};
}
