import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {useLocation} from 'react-router-dom'
import {useSession} from '../lib/session'
import {createLight,touchWater,type SilverLight} from './silverLight'
import MolecularBackdrop from './MolecularBackdrop'

type Stage={entered:boolean;paused:boolean;diving:boolean}
type Ocean={light:SilverLight;setStage:(s:Stage)=>void}
const Context=createContext<Ocean|null>(null)
const Motion=createContext(false)
export const useSea=()=>useContext(Context)
export const useQuiet=()=>useContext(Motion)

export default function Sea({children}:{children:ReactNode}){
  const {prefs}=useSession()
  const {pathname}=useLocation()
  const day=prefs.theme==='light'
  const [stage,setStage]=useState<Stage>({entered:false,paused:false,diving:false})
  const [ocean]=useState(()=>({light:createLight(day),setStage}))
  const [system,setSystem]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    const query=matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>setSystem(query.matches)
    query.addEventListener('change',change)
    return ()=>query.removeEventListener('change',change)
  },[])
  const still=prefs.reduceMotion||system
  const quiet=still||stage.paused
  const home=pathname==='/'
  const energy:Record<string,number>={'/':1,'/login':.72,'/learn':.56,'/proteins':.48,'/news':.35,'/explore':.18}
  const strength=energy[pathname]??.16
  useEffect(()=>{
    const light=ocean.light
    const track=(e:PointerEvent)=>{
      if(quiet||stage.diving||e.pointerType==='touch'||(e.target instanceof Element&&e.target.closest('.home-stage')))return
      light.aimX=e.clientX/innerWidth;light.aimY=e.clientY/innerHeight
      if(home&&e.type==='pointerdown')touchWater(light,light.aimX,light.aimY)
    }
    window.addEventListener('pointermove',track,{passive:true})
    window.addEventListener('pointerdown',track,{passive:true})
    return()=>{
      window.removeEventListener('pointermove',track)
      window.removeEventListener('pointerdown',track)
    }
  },[home,quiet,ocean,stage.diving])
  return <Context.Provider value={ocean}><Motion.Provider value={quiet}>
    <MolecularBackdrop {...stage} light={ocean.light} day={day} still={still} strength={strength} home={home}/>
    {children}
  </Motion.Provider></Context.Provider>
}
