import {Link,useNavigate} from 'react-router-dom'
import {flushSync} from 'react-dom'
import PearlChain from '../components/PearlChain'
import {useQuiet} from '../components/Sea'
import Opening from '../components/Opening'
import SequencePreview from '../components/SequencePreview'
import news from '../../content/news.json'

export default function Home(){
  const navigate=useNavigate(),quiet=useQuiet()
  return <main className="tidal-home">
    <Opening/>
    <div className="tidal-below" id="home-content">
      <SequencePreview/>
      <section className="lesson-group" aria-label="生信入门">
        <Link className="tidal-lesson" to="/learn/protein" aria-label="阅读蛋白质入门" onClick={e=>{
          if(quiet||!document.startViewTransition||e.metaKey||e.shiftKey||e.ctrlKey||e.altKey||e.button!==0)return
          e.preventDefault()
          document.startViewTransition(()=>{
            flushSync(()=>navigate('/learn/protein'))
            window.scrollTo({top:0,behavior:'instant'})
          })
        }}>
          <div className="tidal-chain"><PearlChain/></div>
          <div className="lesson-copy">
            <span className="tidal-overline"><i/>生信入门</span>
            <h2>从一串字母，<br/>到一条会折叠的链。</h2>
            <p>序列里的每个字母，都代表一种氨基酸。把它们串成一条长链，试着在三维结构里找出其中一段。</p>
          </div>
        </Link>
        <Link className="tidal-all lesson-index" to="/learn">全部课程</Link>
      </section>
      <section className="tidal-notes">
        <div>
          <span className="tidal-overline"><i/>研究选读</span>
          <h2>前沿动态</h2>
          <Link className="tidal-all" to="/news">全部动态</Link>
        </div>
        <div>{news.slice(0,3).map(n=><Link key={n.id} to={'/news/'+n.id}>
          <time dateTime={n.date}>{n.date.replaceAll('-','.')}</time><h3>{n.title}</h3>
        </Link>)}</div>
      </section>
    </div>
  </main>
}
