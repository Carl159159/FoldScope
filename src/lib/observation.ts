export type Span=[number,number]
export type Observation={
  id:string
  range:Span|null
  reference:Span|null
  color:string
  mode:string
  threshold:number
  tab:string
}

export function readObservation(params:URLSearchParams,id:string,length:number):Observation{
  const number=(key:string)=>{
    const raw=params.get(key)||''
    return /^\d+$/.test(raw)?Number(raw):0
  }
  const span=(start:string,end:string):Span|null=>{
    const a=number(start),b=number(end)
    return a>=1&&b>=a&&b<=length?[a,b]:null
  }
  const threshold=number('threshold')
  const color=params.get('color'), mode=params.get('mode')
  return {
    id, range:span('start','end'), reference:span('refStart','refEnd'),
    threshold:threshold>=50&&threshold<=95?threshold:0,
    color:color==='domains'||color==='uniform'?color:'confidence',
    mode:mode==='sticks'||mode==='surface'?mode:'cartoon',
    tab:params.get('tab')==='analysis'?'analysis':'features'
  }
}

// Share a deliberate snapshot, never unrelated parameters from the current address.
export function observationLink(view:Observation){
  const url=new URL('/explore',window.location.origin)
  const params=url.searchParams
  params.set('id',view.id)
  if(view.range){
    params.set('start',String(view.range[0]))
    params.set('end',String(view.range[1]))
  }
  params.set('color',view.color)
  if(view.mode!=='cartoon')params.set('mode',view.mode)
  if(view.threshold)params.set('threshold',String(view.threshold))
  if(view.tab==='analysis')params.set('tab','analysis')
  if(view.reference){
    params.set('refStart',String(view.reference[0]))
    params.set('refEnd',String(view.reference[1]))
  }
  return url.href
}
