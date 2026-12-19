import {useEffect} from 'react'
import {useLocation} from 'react-router-dom'
import {useSession} from '../lib/session'

// Leave navigation to React Router, including location state, link modifiers and history.
export default function SiteMotion(){
  const {pathname}=useLocation()
  const {prefs}=useSession()
  useEffect(()=>{
    if(prefs.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target=document.querySelector('main:not(.tidal-home)')
    const animation=target?.animate?.([{opacity:.5},{opacity:1}],{duration:300,easing:'ease-out'})
    return ()=>animation?.cancel()
  },[pathname,prefs.reduceMotion])
  return null
}
