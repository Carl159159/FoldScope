import {useEffect,useRef,useState} from 'react'
import {illuminate,type SilverLight} from './silverLight'

type Props={rows:[string,string];light:SilverLight;still:boolean;paused:boolean;intro:boolean}
export default function SilverTitle(props:Props){
  const {rows:[a,b],light}=props
  const surface=useRef<HTMLCanvasElement>(null)
  const pointer=useRef({x:-2,y:-2,power:0})
  const latest=useRef(props)
  latest.current=props
  const [loaded,setLoaded]=useState(false)
  const longest=Math.max(a.length,b.length)
  useEffect(()=>{
    let disposed=false,release=()=>{}
    const el=surface.current!
    setLoaded(false)
    async function setup(){
      if(typeof WebGL2RenderingContext==='undefined')return
      const {buildTitle}=await import('./silverSculpture')
      if(disposed)return
      release=buildTitle(el,[a,b],()=>latest.current,pointer.current,()=>setLoaded(true))
    }
    setup().catch(()=>{if(!disposed)setLoaded(false)})
    const lost=()=>setLoaded(false)
    el.addEventListener('webglcontextlost',lost)
    return()=>{
      disposed=true;release()
      el.removeEventListener('webglcontextlost',lost)
    }
  },[a,b])
  const label=a+b
  const fire=()=>{
    if(!props.still&&!props.paused)illuminate(light)
  }
  return <h1 className="silver-heading" data-loaded={loaded}>
    <button type="button" aria-label={label} aria-disabled={props.still||props.paused} aria-description="触发从标题沿分子链传播的光波"
      className="silver-title" style={{width:(longest+.12)+'em'}}
      onClick={fire}
      onPointerMove={e=>{
        const r=e.currentTarget.getBoundingClientRect()
        const p=pointer.current
        p.x=(e.clientX-r.left)/r.width;p.y=(e.clientY-r.top)/r.height;p.power=1
      }}
      onPointerLeave={()=>{pointer.current.power=0}}
      onBlur={()=>{pointer.current.power=0}}>
      <span aria-hidden="true">{a}<br/>{b}</span>
      <canvas ref={surface} aria-hidden="true"/>
    </button>
  </h1>
}
