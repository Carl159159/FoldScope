import type {GLViewer, ViewerSpec} from '3dmol';

type Engine = typeof import('3dmol');
const installed = () => (window as Window & {$3Dmol?:Engine}).$3Dmol;
let pending:Promise<Engine>|undefined;

// The local UMD build is shared by prefetch, the lab and experimental structures.
// Route changes cancel the caller's work, never another caller's engine request.
export function loadMoleculeEngine():Promise<Engine>{
  const engine=installed();
  if(typeof engine?.createViewer==='function')return Promise.resolve(engine);
  if(pending)return pending;
  const script=document.createElement('script');
  pending=new Promise<Engine>((resolve,reject)=>{
    const fail=()=>reject(new Error('三维引擎载入失败，请检查网络后重试。'));
    script.src='/vendor/3Dmol-min.js';
    script.async=true;
    script.onerror=fail;
    script.onload=()=>{
      const loaded=installed();
      if(typeof loaded?.createViewer==='function')resolve(loaded);
      else fail();
    };
    document.head.appendChild(script);
  }).finally(()=>{
    script.onload=script.onerror=null;
    script.remove();
    pending=undefined;
  });
  return pending;
}

export function createMoleculeViewer(engine:Engine,host:HTMLDivElement,options:ViewerSpec){
  try{
    return engine.createViewer(host,options);
  }catch{
    host.replaceChildren();
    throw new Error('三维引擎启动失败，请使用支持 WebGL 的 Edge 或 Chrome');
  }
}

export function disposeMoleculeViewer(viewer:GLViewer|null){
  if(!viewer)return;
  viewer.spin(false);
  viewer.setViewChangeCallback(null);
  viewer.clear();
  viewer.getCanvas().remove();
}
