import {useEffect,useRef} from 'react'
import type { SilverLight } from './silverLight'
import { oceanFragment,oceanVertex } from './silverOcean'

type Sky={light:SilverLight; day:boolean; still:boolean; paused:boolean; entered:boolean; diving:boolean;home:boolean;strength:number}
function ocean(el:HTMLCanvasElement){
  const gl=el.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true})
  if(!gl)return
  const program=gl.createProgram()!
  function compile(type:number,source:string){
    const shader=gl!.createShader(type)!
    gl!.shaderSource(shader,source)
    gl!.compileShader(shader)
    if(!gl!.getShaderParameter(shader,gl!.COMPILE_STATUS)){
      console.error('FoldScope water',gl!.getShaderInfoLog(shader))
      gl!.deleteShader(shader)
      return false
    }
    gl!.attachShader(program,shader);gl!.deleteShader(shader)
    return true
  }
  if(!compile(gl.VERTEX_SHADER,oceanVertex)||!compile(gl.FRAGMENT_SHADER,oceanFragment)){
    gl.deleteProgram(program);return
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return}
  gl.useProgram(program)
  const pos=(name:string)=>gl.getUniformLocation(program,name)
  const screen=pos('screen'),aim=pos('aim'),origin=pos('origin'),time=pos('time'),age=pos('age')
  const day=pos('day'),signal=pos('signal'),portrait=pos('portrait'),enter=pos('enter')
  const depth=pos('depth'),power=pos('power'),rush=pos('rush')
  return {
    paint(light:SilverLight,entered:number,small:boolean,level:number,intensity:number,zoom:number){
      gl.viewport(0,0,el.width,el.height)
      gl.uniform2f(screen,el.width,el.height)
      gl.uniform2f(aim,light.x,light.y)
      gl.uniform2f(origin,light.rippleX,light.rippleY)
      gl.uniform1f(time,light.water);gl.uniform1f(age,light.age)
      gl.uniform1f(day,light.day);gl.uniform1f(signal,light.signal)
      gl.uniform1f(depth,level);gl.uniform1f(power,intensity);gl.uniform1f(rush,zoom)
      gl.uniform1f(enter,entered);gl.uniform1i(portrait,Number(small))
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
    dispose(){gl.deleteProgram(program)}
  }
}

export default function MolecularBackdrop(props:Sky){
  const ref=useRef<HTMLCanvasElement>(null), current=useRef(props)
  current.current=props
  useEffect(()=>{
    const canvas=ref.current!,light=props.light
    let scene=typeof WebGL2RenderingContext==='undefined'?undefined:ocean(canvas)
    let raf=0,previous=0,mix=Number(props.entered),onscreen=true,dirty=true
    let renderScale=1,elapsed=0,frames=0,previousTheme=props.day,from=light.day,transition=1
    let wasPaused=false,level=0,intensity=props.strength,zoom=0
    let previousHome=props.home
    const invalidate=()=>{dirty=true}
    window.addEventListener('scroll',invalidate,{passive:true})
    const resize=()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h)return
      const dpr=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2100000/(w*h)))*renderScale
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
      dirty=true
    }
    const frame=(now:number)=>{
      raf=requestAnimationFrame(frame)
      if(!onscreen||document.hidden){previous=0;return}
      const p=current.current,stopped=p.paused||p.still
      if(p.day!==previousTheme){from=light.day;transition=0;previousTheme=p.day;dirty=true}
      if(wasPaused!==stopped){dirty=true;wasPaused=stopped}
      if(previousHome!==p.home||intensity!==p.strength){
        dirty=true;previousHome=p.home;intensity=p.strength
      }
      if(stopped&&!dirty&&transition>=1&&mix===Number(p.entered))return
      if(!dirty && now-previous<1000/(p.home&&level<.48?61:p.strength>.25?31:21))return
      const dt=previous?Math.min((now-previous)/1000,.09):0
      previous=now
      const scroll=Math.max(0,window.scrollY)/Math.max(1,innerHeight)
      level=p.home?Math.min(4,scroll):Math.min(3.6,.94+scroll*.28)
      zoom=p.diving?Math.min(1,zoom+dt/.97):0
      transition=p.still?1:Math.min(1,transition+dt/1.48)
      light.day=from+(Number(p.day)-from)*transition*transition*(3-2*transition)
      const change=Number(p.entered)-mix
      mix+=stopped?change:Math.sign(change)*Math.min(Math.abs(change),dt)
      if(!stopped){
        light.x+=(light.aimX-light.x)*Math.min(1,dt*4.7)
        light.y+=(light.aimY-light.y)*Math.min(1,dt*4.7)
        light.water+=dt
        light.age=Math.min(10,light.age+dt)
        light.signal=Math.min(10,light.signal+dt)
        elapsed+=dt;frames++
        if(frames===72){
          const old=renderScale
          if(elapsed>3.45)renderScale=Math.max(.64,renderScale-.12)
          else if(elapsed<2.16)renderScale=Math.min(1,renderScale+.09)
          if(old!==renderScale)resize()
          frames=0;elapsed=0
        }
      }
      scene?.paint(light,mix,(canvas.clientWidth<=760&&canvas.clientHeight>=canvas.clientWidth)||(canvas.clientWidth<=1050&&canvas.clientWidth<=.8*canvas.clientHeight),level,intensity,zoom)
      if(scene)canvas.dataset.ready='yes'
      dirty=false
    }
    const restore=()=>{scene=ocean(canvas);dirty=true}
    const lost=(e:Event)=>{e.preventDefault();scene=undefined;delete canvas.dataset.ready}
    const view=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([entry])=>{
      onscreen=entry.isIntersecting;dirty=true
    })
    const size=typeof ResizeObserver==='undefined'?null:new ResizeObserver(resize)
    view?.observe(canvas);size?.observe(canvas);resize()
    canvas.addEventListener('webglcontextlost',lost)
    canvas.addEventListener('webglcontextrestored',restore)
    if(typeof requestAnimationFrame!=='undefined')raf=requestAnimationFrame(frame)
    return()=>{
      if(raf)cancelAnimationFrame(raf)
      window.removeEventListener('scroll',invalidate)
      view?.disconnect();size?.disconnect();scene?.dispose()
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',restore)
    }
  },[props.light])
  return <div className="ocean-world" data-home={props.home} aria-hidden="true"><canvas ref={ref}/></div>
}
