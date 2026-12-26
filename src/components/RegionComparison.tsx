import {ArrowLeftRight, BookmarkPlus, X} from 'lucide-react'
import type {Protein} from '../lib/api'
import type {Span} from '../lib/observation'

type Props={
  data:Protein
  range:Span|null
  reference:Span|null
  pin:(span:Span|null)=>void
  focus:(span:Span)=>void
}

export default function RegionComparison({data,range,reference,pin,focus}:Props){
  if(!reference)return <button className="compare-pin" disabled={!range} onClick={()=>pin(range)}>
    <BookmarkPlus size={15}/>{range?'将选区设为对照':'选择一段序列后可设为对照'}
  </button>
  const length=data.sequence.length
  const current:Span=range??[1,length]
  const same=current[0]===reference[0]&&current[1]===reference[1]
  const average=([a,b]:Span)=>data.residues.slice(a-1,b).reduce((n,r)=>n+r.confidence,0)/(b-a+1)
  const a=average(reference),b=average(current)
  const delta=Number((b-a).toFixed(2))
  function row(label:string,span:Span,score:number){
    return <div className="compare-row">
      <span>{label} {span[0]}–{span[1]}</span><b>{score.toFixed(2)}</b>
      <div><i style={{left:(span[0]-1)/length*100+'%',width:(span[1]-span[0]+1)/length*100+'%'}}/></div>
    </div>
  }
  return <section className="region-compare" aria-label="同一蛋白质的区域对照">
    <header>平均 pLDDT 对照<button aria-label="移除对照" title="移除对照" onClick={()=>pin(null)}><X size={15}/></button></header>
    {row('对照',reference,a)}
    {same?<p>再选一段序列，或清除选择与全链比较。</p>:<>
      {row(range?'当前':'全链',current,b)}
      <footer><span>差值 {delta>0?'+':''}{delta.toFixed(2)}</span>
        <button onClick={()=>{pin(current);focus(reference)}}><ArrowLeftRight size={14}/>交换选区</button>
      </footer>
    </>}
  </section>
}
