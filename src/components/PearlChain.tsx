import {useEffect,useRef,useState} from 'react'
import {useSession} from '../lib/session'
import {useQuiet} from './Sea'

// An illustrative strand. The actual sequence/structure correspondence is in the lesson figure.
export default function PearlChain(){
 const canvas=useRef<HTMLCanvasElement>(null)
 const {prefs}=useSession()
 const [ready,setReady]=useState(false)
 const quiet=useQuiet()
 const state=useRef({quiet,day:prefs.theme==='light'})
 state.current={quiet,day:prefs.theme==='light'}
 useEffect(()=>{
   const el=canvas.current!,host=el.closest<HTMLElement>('.tidal-lesson')||el.parentElement!
   if(typeof WebGL2RenderingContext==='undefined'||!window.IntersectionObserver)return
   let dispose=()=>{},live=true,started=false
   const observer=new IntersectionObserver(([entry])=>{
     if(entry.isIntersecting&&!started){
       started=true
       void import('./strand').then(({strand})=>{
         if(live)dispose=strand(el,host,()=>state.current,setReady)
       }).catch(()=>setReady(false))
     }
   },{rootMargin:'200px'})
   observer.observe(el)
   return()=>{live=false;observer.disconnect();dispose()}
 },[])
 return <div className="pearl-strand" aria-hidden="true" data-lit={ready}>
   {!ready&&<img src="/art/peptide-ocean.png" alt="" loading="lazy"/>}
   <canvas ref={canvas}/>
 </div>
}
