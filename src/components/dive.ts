// Keep the last transparent frame over the route change until 3Dmol paints.
let close: (()=>void)|undefined
export function bridgeToLab(id:string){
  close?.()
  const live=document.querySelector<HTMLCanvasElement>('.tidal-silk[data-visible=true]')
  const cover=document.createElement('div')
  cover.className='dive-bridge'
  cover.setAttribute('aria-hidden','true')
  if(live){
    const frame=document.createElement('canvas')
    frame.width=live.width;frame.height=live.height
    frame.getContext('2d')?.drawImage(live,0,0)
    cover.append(frame)
  }
  const note=document.createElement('span')
  note.textContent='正在载入三维结构'
  cover.append(note)
  document.body.append(cover)
  const done=()=>{
    if(close!==done)return
    close=undefined
    window.clearTimeout(timer)
    window.removeEventListener('popstate',done)
    window.removeEventListener('foldscope:painted',onPaint)
    cover.classList.add('unveil')
    window.setTimeout(()=>cover.remove(),620)
  }
  const onPaint=(e:Event)=>{if((e as CustomEvent).detail===id)done()}
  const timer=window.setTimeout(done,4000)
  window.addEventListener('foldscope:painted',onPaint)
  window.addEventListener('popstate',done)
  close=done
}
