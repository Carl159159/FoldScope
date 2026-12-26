import {useEffect, useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, BookOpen, Check, CircleCheck, ChevronDown, Clock, Orbit} from 'lucide-react';
import articles from '../../content/articles.json';
import news from '../../content/news.json';
import PearlChain from '../components/PearlChain';
import ChapterArt from '../components/ChapterArt';
import EditorialItem from '../components/EditorialItem';
import ImageZoom from '../components/ImageZoom';
import LearningTask, {lessons, lessonUrl} from '../components/LearningTask';
import NewsConnections, {exampleUrl} from '../components/NewsConnections';
import {invalidateSavedItems} from '../components/SavedAction';
import {useSession} from '../lib/session';
import {api} from '../lib/api';
import {chapterLinks, useReadingProgress} from './readingProgress';

export function PageHead({eyebrow,title,description}:{eyebrow:string;title:string;description:string}){
  return <div className="page-head"><span className="kicker">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
}

const number = (n: number) => String(n).padStart(2, '0');
const categories = ['全部', ...new Set(news.map(n => n.category))];
const years = ['全部年份', ...new Set(news.map(n => n.date.slice(0, 4)))];
const lastUpdate = news.map(n => n.editedAt).sort().at(-1);
const pageSize = 8;

export function News() {
  const [category, setCategory] = useState('全部');
  const [year, setYear] = useState('全部年份');
  const [page, setPage] = useState(1);
  const filtered = news.filter(n =>
    (category === '全部' || n.category === category) && (year === '全部年份' || n.date.startsWith(year)));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  function changePage(step: number) {
    setPage(current => current + step);
    window.scrollTo({top: 0});
  }
  return <main className="site-container folio folio-news">
    <div className="folio-title">
      <div><span className="folio-flag">The science edit</span><h1>前沿动态</h1></div>
      <p aria-live="polite">{filtered.length} 条精选<span/>更新于 {lastUpdate}</p>
    </div>
    <div className="folio-filters">
      <div role="group" aria-label="动态分类">
        {categories.map(c =>
          <button key={c} aria-pressed={c === category} onClick={() => {setCategory(c); setPage(1)}}>{c}</button>)}
      </div>
      <label><select aria-label="动态年份" value={year} onChange={e => {setYear(e.target.value); setPage(1)}}>
        {years.map(y => <option key={y}>{y}</option>)}
      </select><ChevronDown size={15}/></label>
    </div>
    <div className="folio-feed">
      {filtered.slice((page - 1) * pageSize, page * pageSize).map((n, i) =>
        <EditorialItem key={n.id} item={n} featured={i === 0}/>)}
    </div>
    {!filtered.length && <div className="empty-box">
      <h2>这一年暂无该主题的动态</h2>
      <button className="inline-link" onClick={() => {setCategory('全部'); setYear('全部年份'); setPage(1)}}>
        查看全部动态 <ArrowRight size={16}/>
      </button>
    </div>}
    {pages > 1 && <nav className="folio-pagination" aria-label="动态分页">
      <button disabled={page === 1} onClick={() => changePage(-1)}><ArrowLeft size={16}/> 上一页</button>
      <span>{number(page)} / {number(pages)}</span>
      <button disabled={page === pages} onClick={() => changePage(1)}>下一页 <ArrowRight size={16}/></button>
    </nav>}
  </main>
}

const topics: Record<string, string> = {
  dna: 'DNA · 双螺旋', protein: 'MB · 肌红蛋白', sequencing: '测序信号',
  alignment: '序列比对', databases: '生物数据库', plddt: 'p53 · 预测置信度'
};

export function Learn() {
  const {progress, temporary} = useReadingProgress();
  const last = articles.find(a => a.id === progress.lesson);
  const resume = last && !progress.read.includes(last.id);
  const target = resume ? last : articles.find(a => !progress.read.includes(a.id));
  const anchor = resume ? progress.anchor : '';
  const [active, setActive] = useState(target ? articles.indexOf(target) : 0);
  const lesson = articles[active];
  const turn = (step: number) => setActive(i => (i + step + articles.length) % articles.length);
  return <main className="site-container folio folio-learn">
    <div className="folio-title">
      <div><span className="folio-flag">Learning atlas</span><h1>生信入门</h1></div>
      <p>{articles.length} 个章节<span/>{articles.reduce((minutes, a) => minutes + a.minutes, 0)} 分钟<span/>每章附观察任务</p>
    </div>
    {last && <div className="folio-trail">
      <div className="folio-progress">
        <span>{temporary ? '本次' : '本机'}已读 {progress.read.length} / {articles.length} 章</span>
        <div aria-hidden="true">{articles.map(a => <i key={a.id} className={progress.read.includes(a.id) ? 'read' : ''}/>)}</div>
      </div>
      {target ? <Link to={'/learn/' + target.id + (anchor ? '#' + anchor : '')}>
        <BookOpen size={16}/>{resume ? '继续阅读' : '接着读'} · 第 {articles.indexOf(target) + 1} 章
        <span>{chapterLinks(target).find(link => link.id === anchor)?.title || target.title}</span>
      </Link> : <span><CircleCheck size={17}/>全部章节已读</span>}
    </div>}
    <div className="folio-atlas">
      <section aria-label="章节预览">
        <Link to={'/learn/' + lesson.id} className="folio-plate">
          <div key={lesson.id} className="folio-plate-art"><ChapterArt topic={lesson.id}/></div>
          <div className="folio-plate-top"><span>FIG. {number(active + 1)}</span>{topics[lesson.id]}</div>
          <div className="folio-caption" aria-live="polite">
            <strong>{lesson.title}</strong>
            <span>{lesson.summary}</span>
          </div>
        </Link>
        <div className="folio-turn">
          <span>{number(active + 1)} <i/> {number(articles.length)}</span>
          <div>
            <button onClick={() => turn(-1)} aria-label="预览上一章"><ArrowLeft size={21} strokeWidth={1.6}/></button>
            <button onClick={() => turn(1)} aria-label="预览下一章"><ArrowRight size={21} strokeWidth={1.6}/></button>
          </div>
        </div>
      </section>
      <nav className="folio-index" aria-label="章节目录">
        {articles.map((a, i) =>
          <Link key={a.id} to={'/learn/' + a.id} className={'article-card' + (i === active ? ' is-current' : '')}
            onFocus={() => setActive(i)}
            onPointerEnter={e => { if (e.pointerType === 'mouse') setActive(i) }}>
            <span className="folio-number">{number(i + 1)}</span>
            <div>
              <span>{a.category}<i/>{a.minutes} 分钟
                {progress.read.includes(a.id) && <em><Check size={13}/>已读</em>}
              </span>
              <h2>{a.title}</h2>
            </div>

          </Link>)}
      </nav>
    </div>
  </main>
}

type Story = (typeof news)[number];
type Lesson = (typeof articles)[number];

function MarkStory({story}: {story: Story}) {
  const {user, setMessage} = useSession();
  const navigate = useNavigate();
  const [marked, setMarked] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    if (!user) { setMarked(false); return }
    setBusy(true);
    api<{kind: string; id: string}[]>('/me/items').then(items => {
      if (active) setMarked(items.some(item => item.kind === 'bookmark' && item.id === story.id));
    }).catch(() => {}).finally(() => { if (active) setBusy(false) });
    return () => { active = false };
  }, [user?.id, story.id]);
  async function toggle() {
    if (!user) {navigate('/login?next=' + encodeURIComponent('/news/' + story.id)); return}
    setBusy(true);
    try {
      await api('/me/items/bookmark/' + story.id, {
        method: marked ? 'DELETE' : 'PUT',
        body: marked ? undefined : JSON.stringify({title: story.title}),
      });
      invalidateSavedItems();
      setMarked(!marked);
      setMessage(marked ? '已取消标记' : '已标记到个人中心');
    } catch (e) {setMessage(String(e))}
    finally {setBusy(false)}
  }
  return <button disabled={busy} className="folio-mark" onClick={toggle} aria-pressed={marked}>
    <Bookmark size={16} fill={marked ? 'currentColor' : 'none'}/>{marked ? '取消标记' : '标记这条动态'}
  </button>
}

function Figure({item}: {item: Story | Lesson}) {
  const credit = 'imageCredit' in item ? item.imageCredit
    : item.id === 'plddt' ? 'p53 · P04637 预测模型的 Cα 坐标投影，右图按 pLDDT 着色'
    : item.id === 'protein' ? '肌红蛋白 · P02144 的序列和预测结构' : 'FoldScope 教学示意图';
  return <figure className="folio-figure">
    <ImageZoom src={'image' in item ? item.image : '/art/learning/' + item.id + '.svg'}
      alt={'imageAlt' in item ? item.imageAlt : item.title + ' · 科学图解'} credit={credit}/>
    <figcaption><span>{credit}</span>
      {'imageSource' in item && <a target="_blank" rel="noreferrer" href={item.imagePage || item.url}>
        配图来源 <ArrowUpRight size={14}/>
      </a>}
    </figcaption>
  </figure>
}

function Glossary({id}: {id: string}) {
  return <section className="folio-glossary" id="terms" tabIndex={-1}>
    <h2>术语速查</h2>
    {(lessons[id]?.terms || []).map(([term, meaning]) =>
      <div key={term}><strong>{term}</strong><p>{meaning}</p><Link to={lessonUrl(id)}>观察案例</Link></div>)}
  </section>
}

function Contents({item, current}: {item: Story | Lesson; current: string}) {
  const learning = 'sections' in item;
  return <aside className="folio-aside">
    <span className="folio-flag">{learning ? '本章目录' : '原文信息'}</span>
    {learning ? <nav aria-label="本章目录">
      {chapterLinks(item).map((link, i) =>
        <a key={link.id} href={'#' + link.id} aria-current={current === link.id ? 'location' : undefined}>
          <span>{number(i + 1)}</span>{link.title}
        </a>)}
    </nav> : <>
      <a href={item.url} target="_blank" rel="noreferrer">{item.source}<ArrowUpRight size={15}/></a>
      <time dateTime={item.date}>{item.date}</time>
      <a href="#observe">关联蛋白质<ChevronDown size={16}/></a>
    </>}
    <Link className="folio-to-lab" to={learning ? lessonUrl(item.id) : exampleUrl(item.id)}>
      <Orbit size={19} strokeWidth={1.55}/>进入结构实验室
    </Link>
  </aside>
}

export function ReadingDetail({kind}: {kind: 'learn' | 'news'}) {
  const {id} = useParams();
  const items = kind === 'learn' ? articles : news;
  const index = items.findIndex(a => a.id === id);
  const item = items[index], next = items[index + 1];
  const {progress, toggleRead, current, temporary} = useReadingProgress(kind === 'learn' ? articles[index] : undefined);
  if (!item) return <NotFound/>;
  const learning = 'sections' in item;
  const read = progress.read.includes(item.id);
  const sectionName = learning ? '生信入门' : '前沿动态';
  return <main className="site-container folio folio-detail">
    <div className="folio-toolbar">
      <Link to={'/' + kind}><ArrowLeft size={17}/> {sectionName}</Link>
      {learning ? <span>{number(index + 1)} / {number(articles.length)}</span> : <MarkStory key={item.id} story={item}/>}
    </div>
    <div className="folio-columns">
      <article className={learning ? 'folio-chapter' : undefined}>
        <div className="folio-byline">{item.category}<i/>
          {learning ? <><Clock size={14}/>{item.minutes} 分钟阅读</> : <time dateTime={item.date}>{item.date}</time>}
        </div>
        <h1 className={learning&&id==='protein'?'chain-heading':undefined}>{item.title}</h1>
        <p className="folio-lead">{item.summary}</p>
        {learning && <nav className="folio-jump" aria-label="章节导航">
          <a href="#section-0" aria-current={current.startsWith('section-') ? 'location' : undefined}>正文</a>
          <a href="#observe" aria-current={current === 'observe' ? 'location' : undefined}>观察任务</a>
          <a href="#terms" aria-current={current === 'terms' ? 'location' : undefined}>术语速查</a>
        </nav>}
        {learning&&id==='protein'&&<div className="chain-intro"><PearlChain/></div>}
        <Figure item={item}/>
        {learning ? <>
          {item.sections.map((section, i) => <section id={'section-' + i} key={section.heading} tabIndex={-1}>
            <h2>{section.heading}</h2><p>{section.text}</p>
          </section>)}
          <LearningTask key={item.id} id={item.id}/>
          <Glossary id={item.id}/>
          <div className="folio-completion">
            <button type="button" aria-pressed={read} onClick={toggleRead}>
              <CircleCheck size={18}/>{read ? '已读 · 撤销' : '标为已读'}
            </button>
            <span role="status">{temporary ? '本次' : '本机'}已读 {progress.read.length} / {articles.length} 章</span>
          </div>
        </> : <>
          {item.body.map((p, i) => <p key={i}>{p}</p>)}
          <NewsConnections id={item.id}/>
        </>}
        <div className="folio-sources">
          <a target="_blank" rel="noreferrer" href={learning ? item.source : item.url}>
            {learning ? '延伸阅读 · ' + new URL(item.source).hostname.replace(/^www\./, '') : '原文 · ' + item.source}
            <ArrowUpRight size={16}/>
          </a>
          <small>核阅于 {item.editedAt}{!learning && ' · 配图获取于 ' + item.imageFetchedAt.slice(0,10)}</small>
        </div>
        <Link className="folio-next" to={'/' + kind + (next ? '/' + next.id : '')}>
          <span>{next ? (learning ? '下一章' : '下一篇') : '返回目录'}</span>
          <strong>{next ? next.title : sectionName}</strong>
          <ArrowRight size={24} strokeWidth={1.45}/>
        </Link>
      </article>
      <Contents item={item} current={current}/>
    </div>
  </main>
}
export function NotFound(){return <main className="site-container inner-page"><PageHead eyebrow="404 / NOT FOUND" title="这条探索路径暂不存在" description="回到首页，继续发现生命中的信息。"/><Link className="primary-link" to="/">返回首页 <ArrowRight size={16}/></Link></main>}
