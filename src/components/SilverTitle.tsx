import {illuminate,type SilverLight} from './silverLight'

export type TitleWords=readonly [string,string,string,string]
type Props={words:TitleWords;light:SilverLight;still:boolean;paused:boolean;intro:boolean}

// The button gives the four independently positioned words a single accessible
// name. Only the words receive pointer events, leaving the central model clickable.
export default function SilverTitle({words,light,still,paused,intro}:Props){
  const quiet=still||paused
  const label=words.join('')+(intro?'':'？')
  return <h1 className={'molecular-heading '+(intro?'opening-title':'story-title')}
    data-length={words[2].length+words[3].length}>
    <button type="button" className="silver-title" aria-label={label} aria-disabled={quiet}
      aria-description="触发从标题沿分子链传播的光波"
      onClick={e=>{
        if(quiet)return
        illuminate(light)
        e.currentTarget.querySelectorAll('.word-face').forEach((el,i)=>{
          el.animate?.([{filter:'brightness(1)'},{filter:'brightness(1.28) drop-shadow(0 0 10px var(--glacier))'},{filter:'brightness(1)'}],
            {duration:550,delay:i*95,easing:'ease-out'})
        })
      }}>
      {words.map((text,i)=><span key={i} className={'title-word word-'+(i+1)} aria-hidden="true">
        <span className="word-face" onPointerMove={e=>{
          if(quiet||e.pointerType==='touch')return
          const rect=e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--shine',100*(e.clientX-rect.left)/rect.width+'%')
        }}>
          {!intro&&i===1?Array.from(text.replace(/，$/,''),(letter,j)=><span key={j}>{letter}</span>):intro&&i%2===1?
            <>{text.slice(0,-1)}<span className="verse-point">{text.slice(-1)}</span></>:text}
          {!intro&&i===3&&<span className="question-mark">？</span>}
        </span>
      </span>)}
      {intro?<>
        <svg className="title-trace" aria-hidden="true" viewBox="0 0 350 290">
          <path d="M5 208H70l56-56H239"/><circle cx="70" cy="208" r="3"/>
        </svg>
        <svg className="title-trace trace-end" aria-hidden="true" viewBox="0 0 350 290">
          <path d="M80 190H2 M236 106H346"/><circle cx="62" cy="190" r="3"/>
        </svg>
      </>:<svg className="title-trace" aria-hidden="true" viewBox="0 0 500 294">
        <path d="M312 119H414l28-28 M0 166V233h31 M-3 166h6m-6 8h6m-6 8h6"/>
        <circle cx="443" cy="90" r="3"/>
      </svg>}
    </button>
  </h1>
}
