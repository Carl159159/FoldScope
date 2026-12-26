import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Link,useNavigate} from 'react-router-dom'
import {ArrowDown,ArrowLeft,ArrowRight,Pause,Play,RotateCcw} from 'lucide-react'
import {useSession} from '../lib/session'
import {bridgeToLab} from './dive'
import {primeModel} from '../lib/api'
import {loadMoleculeEngine} from '../lib/moleculeEngine'
import {useSea} from './Sea'
import TidalModel from './TidalModel'
import SilverTitle from './SilverTitle'
import {createLight,touchWater} from './silverLight'

const samples=[
  {id:'P02144',title:'肌红蛋白',words:['肌肉','如何','储存','氧气'] as const,start:1,end:154,length:154,
    desc:'一条由 154 个氨基酸组成的链，折出一个容纳血红素的口袋。氧气就结合在其中的铁原子上。'},
  {id:'P04637',title:'抑癌蛋白 p53',words:['同一','条链，','为何','有疏密'] as const,start:95,end:292,length:393,
    desc:'p53 的中央区域折叠紧密。打开完整结构，对照两端的形态与预测置信度。'},
  {id:'P12931',title:'Src 激酶',words:['信号','如何','在细胞里','传递'] as const,start:270,end:523,length:536,
    desc:'Src 的激酶结构域能给其他蛋白质添加磷酸基团。沿着整条链，再去找找调控它的另外两个结构域。'}
]
type Phase='playing'|'settled'|'leaving'|'entered'
const openingDuration=3350
let hasSeenOpening=false
let lastSample=0

export default function Opening(){
  const {prefs}=useSession()
  const day=prefs.theme==='light'
  const [fallback]=useState(()=>createLight(day))
  const sea=useSea(),light=sea?.light??fallback
  const navigate=useNavigate()
  const [diving,setDiving]=useState(false)
  const [phase,setPhase]=useState<Phase>(()=>hasSeenOpening?'entered':'playing')
  const [index,setIndex]=useState(lastSample)
  const [paused,setPaused]=useState(false)
  const remaining=useRef(openingDuration)
  const [replay,setReplay]=useState(0)
  const [osStill,setOsStill]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const still=prefs.reduceMotion||osStill
  const intro=phase==='playing'||phase==='settled'
  const sample=samples[index]
  useEffect(()=>{
    if(!diving)return
    window.scrollTo({top:0,behavior:'instant'})
    const timer=window.setTimeout(()=>{
      if(!still)bridgeToLab(sample.id)
      navigate('/explore?id='+sample.id)
    },still?0:1120)
    return()=>window.clearTimeout(timer)
  },[diving,navigate,sample.id,still])
  useLayoutEffect(()=>{
    if(!sea)return
    sea.setStage({entered:!intro,paused:paused&&!diving,diving})
    return ()=>sea.setStage({entered:true,paused:false,diving:false})
  },[sea,intro,paused,diving])
  const primeLab=()=>{
    primeModel(sample.id)
    void loadMoleculeEngine().catch(()=>{})
    void import('../pages/Explorer').catch(()=>{})
  }
  const enter=useCallback(()=>{
    if(!intro||diving)return
    window.scrollTo({top:0,behavior:'instant'})
    hasSeenOpening=true
    setPhase(still||paused?'entered':'leaving')
  },[intro,still,paused,diving])
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>setOsStill(media.matches)
    media.addEventListener('change',change)
    return()=>media.removeEventListener('change',change)
  },[])
  useEffect(()=>{
    if(phase!=='playing'&&phase!=='leaving')return
    if(phase==='playing'&&paused&&!still)return
    const start=performance.now()
    const timer=setTimeout(()=>setPhase(phase==='playing'?'settled':'entered'),still?0:phase==='playing'?remaining.current:1080)
    return()=>{
      clearTimeout(timer)
      if(phase==='playing')remaining.current=Math.max(0,remaining.current-(performance.now()-start))
    }
  },[phase,still,paused])
  useLayoutEffect(()=>{
    if(phase==='entered'){
      window.scrollTo({top:0,behavior:'instant'})
      return
    }
    window.scrollTo({top:0,behavior:'instant'})
    const body=document.body, previous=body.style.overflow
    body.style.overflow='hidden'
    document.documentElement.dataset.homeIntro='active'
    let touchY=0
    const wheel=(e:WheelEvent)=>{
      if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
      if(e.deltaY>1){e.preventDefault();enter()}
    }
    const start=(e:TouchEvent)=>{touchY=e.touches[0]?.clientY??0}
    const move=(e:TouchEvent)=>{
      if(e.touches.length===1 && touchY-e.touches[0].clientY>26){e.preventDefault();enter()}
    }
    const key=(e:KeyboardEvent)=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return
      if(e.target instanceof HTMLElement && e.target.closest('button,a,input,textarea,select,[contenteditable]'))return
      if(['ArrowDown','PageDown',' ','Enter','Escape'].includes(e.key)){e.preventDefault();enter()}
    }
    window.addEventListener('wheel',wheel,{passive:false})
    window.addEventListener('touchstart',start,{passive:true})
    window.addEventListener('touchmove',move,{passive:false})
    window.addEventListener('keydown',key)
    return()=>{
      body.style.overflow=previous
      delete document.documentElement.dataset.homeIntro
      window.removeEventListener('wheel',wheel)
      window.removeEventListener('touchstart',start)
      window.removeEventListener('touchmove',move)
      window.removeEventListener('keydown',key)
    }
  },[phase==='entered',enter])
  const switchTo=(i:number)=>{
    if(diving)return
    lastSample=(i+samples.length)%samples.length
    setIndex(lastSample)
  }
  const restart=()=>{
    window.scrollTo({top:0,behavior:'instant'})
    remaining.current=openingDuration
    light.signal=10;switchTo(0);setPaused(false);setReplay(n=>n+1)
    setPhase('playing')
  }
  const respond=(e:React.PointerEvent<HTMLElement>,down=false)=>{
    if(still||paused||diving)return
    const r=e.currentTarget.getBoundingClientRect()
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
    const speed=Math.hypot(x-light.aimX,y-light.aimY)
    light.aimX=x;light.aimY=y
    if(down||(light.age>.49&&speed>.007&&y>.58))touchWater(light,x,y)
  }
  const optics={light,still,paused,intro}
  return <section data-paused={paused} onPointerMove={e=>respond(e)} onPointerDown={e=>respond(e,true)}
    onPointerLeave={()=>{light.aimX=.73;light.aimY=.25}} className={'tidal-stage home-stage intro-'+phase+(still?' tidal-still':'')+(diving?' tidal-diving':'')} aria-label="蛋白质三维展台">
    <TidalModel light={light} key={sample.id+replay} {...sample} index={index} enter={!intro} dive={diving} still={still} paused={paused&&!diving}/>
    <div className="tidal-inner">
      {intro&&!still&&<button className="silver-motion" aria-label={paused?'继续动画':'暂停动画'} onClick={()=>setPaused(v=>!v)}>
        {paused?<Play size={14}/>:<Pause size={14}/>}
      </button>}
      {(intro||phase==='leaving')&&<div className="tidal-copy verse-copy" inert={!intro} aria-hidden={!intro}>
        <div className="tidal-verse">
          <div className="tidal-overline"><i/>蛋白质三维探索</div>
          <SilverTitle {...optics} intro words={['折叠','之间，','生命','成形。']}/>
          <p>从一段序列，走进蛋白质的立体世界。</p>
          <button type="button" className="tidal-enter" onClick={enter}>
            <span><ArrowDown size={21} strokeWidth={1.4}/></span>
            {phase==='playing'?'跳过开场':'上滑探索'}
          </button>
        </div>
      </div>}
      {!intro&&<div className="tidal-copy story-copy" aria-live="polite">
        <div className="tidal-question" key={sample.id}>
          <div className="tidal-overline"><i/>分子故事 &nbsp; / &nbsp; 0{index+1}</div>
          <SilverTitle words={sample.words} {...optics}/>
          <p>{sample.desc}</p>
          <Link to="/proteins" className="tidal-atlas-link">浏览蛋白质图鉴</Link>
        </div>
      </div>}
      <Link className="tidal-model hero-structure" to={'/explore?id='+sample.id} onPointerEnter={primeLab} onFocus={primeLab}
        aria-label={'点击'+sample.title+'结构，进入实验室'} onClick={e=>{
          if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
          hasSeenOpening=true
          if(still)return
          e.preventDefault()
          if(diving)return
          primeLab();light.signal=.44;light.pulse++
          touchWater(light,.69,.5);setDiving(true)
        }}>
        <svg className="tidal-orbit" viewBox="0 0 600 600" fill="none" aria-hidden="true">
          <circle cx="300" cy="300" r="272" stroke="currentColor" strokeOpacity=".22" strokeWidth=".7" strokeDasharray="188 80 80 15 344 182 230 100 300 200" transform="rotate(-20 300 300)"/>
          <circle cx="300" cy="300" r="279" stroke="currentColor" strokeOpacity=".46" strokeWidth="4" strokeDasharray="0.75 10.2" transform="rotate(38 300 300)"/>
          {[17,124,212,295].map(a=><g transform={'rotate('+a+' 300 300)'} key={a}><circle cx="300" cy="28" r="2.65" fill="currentColor"/><path d="M300 15v7m0 12v7" stroke="currentColor"/></g>)}
        </svg>
        <img className="tidal-poster" src={'/art/portraits/'+sample.id+'.svg'} alt="" aria-hidden="true"/>
        <span className="tidal-specimen">
          <span><strong>{sample.title}</strong></span>
          <small>{sample.id}　/　{sample.start===1?sample.length+' aa':'局部 '+sample.start+'–'+sample.end}</small>
          <span className="tidal-open">进入结构实验室</span>
        </span>
      </Link>
      {!intro && <div className="tidal-controls">
        <div className="tidal-pager" role="group" aria-label="切换蛋白质样本">
          <button type="button" aria-label="上一个样本" onClick={()=>switchTo(index-1)}><ArrowLeft size={18}/></button>
          <span><b>0{index+1}</b><i/>03</span>
          <button type="button" aria-label="下一个样本" onClick={()=>switchTo(index+1)}><ArrowRight size={18}/></button>
        </div>
        <div className="tidal-source">AlphaFold 预测结构 · 艺术配色</div>
        <div className="tidal-tools">
          {!still && <button onClick={()=>setPaused(p=>!p)} aria-label={paused?'继续动画':'暂停动画'}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>}
          <button onClick={restart} aria-label="重播开场"><RotateCcw size={15}/>重播</button>
        </div>
      </div>}
    </div>
  </section>
}
