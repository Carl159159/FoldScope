import {useEffect, useRef, useState} from 'react'
import {Link} from 'react-router-dom'
import {ScanLine} from 'lucide-react'
import {useSession} from '../lib/session'
import type {Protein} from '../lib/api'
import {useQuiet} from './Sea'

const first = 20, last = 40, columns = 7
const keys:Record<string,number> = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}

function Portrait({protein, position}:{protein:Protein; position:number}) {
  const canvas = useRef<HTMLCanvasElement>(null), marker = useRef<HTMLSpanElement>(null)
  const [ready,setReady] = useState(false)
  const day = useSession().prefs.theme === 'light', still = useQuiet()
  const current = useRef({position,day,still})
  const refresh = useRef(()=>{})
  useEffect(()=>{
    current.current = {position,day,still}
    refresh.current()
  },[position,day,still])
  useEffect(()=>{
    const el=canvas.current!, dot=marker.current!
    let disposed=false, release=()=>{}
    async function start(){
      const [T,{ribbonGeometry},{nacreMaterial}]=await Promise.all([
        import('three'),import('./nacreGeometry'),import('./nacreMaterial')
      ])
      if(disposed)return
      const renderer=new T.WebGLRenderer({canvas:el,alpha:true,antialias:true,powerPreference:'low-power'})
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-26,26,26,-26,.1,300)
      camera.position.z=120
      const origin=new T.Vector3(), point=new T.Vector3()
      const geometry=ribbonGeometry(protein.residues,origin)
      const material=nacreMaterial(0)
      const ribbon=new T.Mesh(geometry,material)
      scene.add(ribbon)
      const steps=protein.residues.length-1
      material.uniforms.segment.value.set((first-1.5)/steps,(last-.5)/steps)
      let frame=0,visible=false,dirty=true,lastPaint=0,elapsed=0
      function draw(now:number){
        frame=0
        if(!visible||disposed||document.hidden)return
        const {position,day,still}=current.current
        if(!still)frame=requestAnimationFrame(draw)
        if(!dirty && now-lastPaint<40)return
        if(!still)elapsed+=Math.min(80,now-lastPaint)/1000
        lastPaint=now
        dirty=false
        const residue=protein.residues[position-1]
        material.uniforms.residue.value=(position-1)/steps
        material.uniforms.day.value=Number(day)
        material.uniforms.time.value=elapsed
        ribbon.rotation.set(.24,.46+.18*Math.sin(elapsed*.39),.14)
        renderer.render(scene,camera)
        // Project the original Cα through the same centered mesh and camera.
        point.set(residue.x,residue.y,residue.z).sub(origin).applyMatrix4(ribbon.matrixWorld).project(camera)
        dot.style.left=(point.x+1)*50+'%'
        dot.style.top=(1-point.y)*50+'%'
        if(!painted){setReady(true);painted=true}
      }
      let painted=false
      function invalidate(){
        dirty=true
        if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(draw)
      }
      function resize(){
        const w=el.clientWidth,h=el.clientHeight
        if(!w||!h)return
        renderer.setPixelRatio(Math.min(devicePixelRatio,2))
        renderer.setSize(w,h,false)
        const unit=25/Math.min(w,h)
        camera.left=-unit*w;camera.right=unit*w;camera.top=unit*h;camera.bottom=-unit*h
        camera.updateProjectionMatrix()
        invalidate()
      }
      const resizeObserver=new ResizeObserver(resize)
      const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;invalidate()})
      refresh.current=invalidate
      resizeObserver.observe(el);observer.observe(el)
      document.addEventListener('visibilitychange',invalidate)
      release=()=>{
        cancelAnimationFrame(frame)
        observer.disconnect();resizeObserver.disconnect()
        document.removeEventListener('visibilitychange',invalidate)
        geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss()
      }
    }
    start().catch(()=>{if(!disposed)setReady(false)})
    return ()=>{disposed=true;refresh.current=()=>{};release()}
  },[protein])
  return <>
    {!ready&&<img alt="" src="/art/portraits/P02144.svg"/>}
    <canvas ref={canvas} aria-hidden="true"/>
    <span className="probe-marker" ref={marker} hidden={!ready} aria-hidden="true"><b>{position}</b></span>
  </>
}

export default function SequencePreview(){
  const section=useRef<HTMLElement>(null)
  const [data,setData]=useState<Protein|null>(null)
  const [failed,setFailed]=useState(false)
  const [selected,setPosition]=useState(31)
  const [hover,setHover]=useState(0)
  const position=hover||selected
  useEffect(()=>{
    const ctrl=new AbortController()
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      observer.disconnect()
      fetch('/data/P02144.json',{signal:ctrl.signal})
        .then(r=>{if(!r.ok)throw Error();return r.json() as Promise<Protein>})
        .then(p=>{if(!ctrl.signal.aborted)setData(p)})
        .catch(()=>{if(!ctrl.signal.aborted)setFailed(true)})
    },{rootMargin:'280px'})
    observer.observe(section.current!)
    return ()=>{observer.disconnect();ctrl.abort()}
  },[])
  const active=data?.residues[position-1]
  return <section className="sequence-probe" ref={section} aria-labelledby="probe-title">
    <div className="probe-controls">
      <span className="tidal-overline"><i/>结构初探</span>
      <h2 id="probe-title">这个字母，<br/>在蛋白质的哪里？</h2>
      <p>选一个字母，在肌红蛋白里找到它的位置。<br/>琥珀色标出第 20 至 40 位残基。</p>
      {failed?<Link className="tidal-all" to="/explore?id=P02144">预览加载失败，打开实验室</Link>:
      <div className="probe-readout">
        <div className="probe-keys" role="group" aria-label="肌红蛋白第 20 至 40 位，方向键移动" onPointerLeave={()=>setHover(0)}>
          {Array.from({length:3},(_,i)=>{
            const from=first+columns*i
            return <div className="probe-row" key={from}>
              <small>{from}</small>
              {data?.residues.slice(from-1,from-1+columns).map(r=>
                <button key={r.index} aria-pressed={r.index===position} tabIndex={r.index===selected?0:-1}
                  aria-label={r.aa3+' 第 '+r.index+' 位'}
                  onClick={()=>setPosition(r.index)} onFocus={()=>{setHover(0);setPosition(r.index)}}
                  onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(r.index)}}
                  onKeyDown={e=>{
                    const move=keys[e.key]
                    if(!move)return
                    e.preventDefault()
                    const next=Math.max(first,Math.min(last,r.index+move))
                    section.current?.querySelectorAll('button')[next-first]?.focus()
                  }}>{data.sequence[r.index-1]}</button>
              )}
              <small>{from+columns-1}</small>
            </div>
          })}
        </div>
        <div role="status">{active?<><strong>{active.aa3} · {position}</strong><span>局部置信度 <b>pLDDT {active.confidence.toFixed(1)}</b></span></>:'正在读取序列…'}</div>
      </div>}
    </div>
    <Link className="probe-model" to={'/explore?id=P02144&start='+position+'&end='+position+'&color=confidence'}
      aria-label={'在实验室观察肌红蛋白第 '+position+' 位残基'}>
      <div className="probe-stage">{data&&<Portrait protein={data} position={position}/>}</div>
      <div className="probe-caption"><span>P02144 · 154 aa</span><span><ScanLine size={17}/>在实验室观察第 {position} 位</span></div>
    </Link>
  </section>
}
