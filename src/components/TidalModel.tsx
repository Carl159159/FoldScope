import { useEffect, useRef, useState } from 'react'
import type { Protein } from '../lib/api'

import type {SilverLight} from './silverLight'

type Portrait = { light:SilverLight; id:string; index:number; start:number; end:number; enter:boolean; dive:boolean; still:boolean; paused:boolean }
export default function TidalModel(props:Portrait) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const motion = useRef(props)
  motion.current=props
  const [ready, setReady] = useState(false)
  const { id,index,start,end } = props
  useEffect(()=>{
    const el=canvas.current!
    const stage=el.parentElement!
    const host=stage.querySelector<HTMLElement>('.hero-structure')!
    const abort=new AbortController()
    let dispose=()=>{}
    setReady(false)
    async function render(){
      const [three, {ribbonGeometry}, {nacreMaterial}, data] = await Promise.all([
        import('three'),import('./nacreGeometry'),import('./nacreMaterial'),
        fetch('/data/'+id+'.json',{signal:abort.signal}).then(r=>r.json() as Promise<Protein>)
      ])
      if(abort.signal.aborted)return
      // Retain the last frame when paused or using reduced motion.
      const renderer=new three.WebGLRenderer({
        canvas:el,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'
      })
      renderer.setClearColor(0,0)
      const scene=new three.Scene()
      const camera=new three.OrthographicCamera(-1,1,1,-1,.1,600)
      camera.position.z=3000
      const g=ribbonGeometry(data.residues.slice(start-1,end))
      const material=nacreMaterial(index)
      const ribbon=new three.Mesh(g,material)
      scene.add(ribbon)
      const angles=[[.2,-.44,-.32],[.29,.44,.29],[.1,-.18,-.53]][index]
      const box=new three.Box3(),probe=new three.Vector3(),extent=new three.Vector3(),offset=new three.Vector3()
      const coords=g.getAttribute('position')
      let width=0,height=0,diveStart=0,hover=0
      let visible=true,frame=0,last=0,dive=0,elapsed=0,enter=motion.current.enter?1:0,auto=0,px=0,py=0,dx=0,dy=0
      let painted=false,dirty=true
      function resize(){
        const w=el.clientWidth,h=el.clientHeight
        if(!w||!h) return
        width=w;height=h
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,Math.sqrt(3200000/(w*h))))
        renderer.setSize(w,h,false)
        camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2
        camera.far=7000
        camera.updateProjectionMatrix()
        dirty=true
      }
      const move=(e:PointerEvent)=>{
        if(e.pointerType==='touch'||motion.current.still)return
        const b=host.getBoundingClientRect()
        dx=2*(e.clientX-b.left)/b.width-1;dy=2*(e.clientY-b.top)/b.height-1
      }
      const leave=()=>{dx=0;dy=0}
      const appearDuration = motion.current.enter ? .7 : 2.9
      const draw=(now:number)=>{
        if(!visible||abort.signal.aborted)return
        frame=requestAnimationFrame(draw)
        if(!width||!height||document.hidden)return
        const p=motion.current
        const sky=p.light
        const changing=material.uniforms.day.value!==sky.day
        if(!dirty && now-last<(p.enter||p.dive||elapsed<appearDuration||Math.abs(dx-px)+Math.abs(dy-py)>.002||sky.signal<2?16:32))return
        const dt=last===0?0:Math.min((now-last)/1000,.16)
        last=now
        if(!changing && !p.dive && p.still && !dirty && enter===Number(p.enter) && elapsed===appearDuration)return
        if(!changing && !p.dive && p.paused && !dirty && painted && enter===Number(p.enter))return // hold the current pose
        if(p.still || (p.enter && p.paused) || (p.paused && !painted))elapsed=appearDuration
        else if(!p.paused)elapsed=Math.min(appearDuration,elapsed+dt)
        enter=p.still||p.paused?Number(p.enter):Math.min(Number(p.enter),enter+dt/.98)
        const time=Math.min(1,elapsed/appearDuration)
        const s=1-Math.pow(1-time,3)
        const glide=enter*enter*(3-2*enter)
        if(p.enter && !p.still && !p.paused)auto+=dt
        px=p.still?0:Math.abs(dx-px)<.001?dx:px+(dx-px)*.09
        py=p.still?0:Math.abs(dy-py)<.001?dy:py+(dy-py)*.09
        const tilt = p.still?0:Math.sin(auto*.34)*.29
        ribbon.rotation.set(angles[0]-(1-s)*.4+py*.18+glide*.12,angles[1]+(1-s)*1.12+px*.24+glide*.34+tilt,angles[2]+(1-s)*.22+Math.sin(auto*.5)*.048)
        if(p.dive){
          diveStart ||= now
          dive=Math.min(1,(now-diveStart)/1100)
        }
        const approach=three.MathUtils.smoothstep(dive,.07,.68)
        const tunnel=three.MathUtils.smootherstep(dive,.26,1)
        ribbon.rotation.y+=tunnel*.53
        // Fit the rotating silhouette to the hit target, never clip against its local box.
        box.makeEmpty()
        for(let i=0;i<coords.count;i+=4)box.expandByPoint(probe.fromBufferAttribute(coords,i).applyQuaternion(ribbon.quaternion))
        box.getSize(extent);box.getCenter(offset)
        const target=host.getBoundingClientRect(),bounds=stage.getBoundingClientRect()
        const cx=target.left+target.width/2-bounds.left,cy=target.top+target.height/2-bounds.top
        const safeW=Math.max(1,Math.min(target.width*.91,cx*1.92,(width-cx)*1.92))
        const safeH=Math.max(1,Math.min(target.height*.91,cy*1.92,(height-cy)*1.92))
        hover+=((!p.still&&!p.paused&&host.matches(':hover')?1:0)-hover)*Math.min(1,dt*5)
        const scale=Math.min(safeW/extent.x,safeH/extent.y)*(.92+.046*s+.034*hover)
        ribbon.scale.setScalar(scale)
        ribbon.position.set((cx-width*.5)*(1-approach)-offset.x*scale,
          (height*.5-cy+Math.sin(auto*.72)*4)*(1-approach)-offset.y*scale,0)
        camera.zoom=1+3.3*tunnel*tunnel
        if(p.dive)camera.updateProjectionMatrix()
        material.uniforms.appear.value=p.dive?1:p.enter?Math.max(.1+.9*time,glide):.1+.9*time
        material.uniforms.time.value=sky.water
        material.uniforms.day.value=sky.day
        material.uniforms.cursor.value.set(sky.x,sky.y)
        material.uniforms.signalAge.value=sky.signal
        renderer.render(scene,camera)
        if(!painted) {painted=true; setReady(true)}
        dirty=false
      }
      // Only request a redraw for layout changes. Resizing the render target on
      // each animated sample-link resize would keep clearing its backing store.
      const layout=new ResizeObserver(()=>{dirty=true})
      layout.observe(host)
      const size=new ResizeObserver(resize)
      const presence=new IntersectionObserver(([entry])=>{
        if(visible===entry.isIntersecting)return
        visible=entry.isIntersecting
        if(visible){dirty=true;frame=requestAnimationFrame(draw)}
        else cancelAnimationFrame(frame)
      })
      const lost=()=>setReady(false)
      const restore=()=>{painted=false;dirty=true}
      el.addEventListener('webglcontextrestored',restore)
      document.addEventListener('visibilitychange',restore)
      el.addEventListener('webglcontextlost',lost)
      host.addEventListener('pointermove',move)
      host.addEventListener('pointerleave',leave)
      size.observe(stage);presence.observe(stage)
      resize()
      frame=requestAnimationFrame(draw)
      dispose=()=>{
        cancelAnimationFrame(frame)
        layout.disconnect();size.disconnect();presence.disconnect()
        host.removeEventListener('pointermove',move)
        host.removeEventListener('pointerleave',leave)
        el.removeEventListener('webglcontextlost',lost)
        el.removeEventListener('webglcontextrestored',restore)
        document.removeEventListener('visibilitychange',restore)
        g.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss()
      }
    }
    render().catch(()=>{if(!abort.signal.aborted)setReady(false)})
    return ()=>{abort.abort();dispose()}
  },[id,index,start,end])
  return <>
    <canvas className="tidal-silk" data-visible={ready} ref={canvas} aria-hidden="true"/>
  </>
}
