import {Link} from 'react-router-dom';

import SavedAction from './SavedAction';
import ChapterArt from './ChapterArt';

type Item = {id:string; title:string; art:number; date:string; category:string; summary:string; source:string; image?:string; imageAlt?:string};

export default function EditorialItem({item, featured = false}: {item: Item; featured?: boolean}) {
  const coverArt = featured && item.id === 'protein-watermarks-2026';
  return <article className={'editorial-item' + (featured ? ' folio-featured' : '')}>
    <Link to={'/news/' + item.id} className="editorial-row">
      <div className="editorial-cover">
        {coverArt
          ? <ChapterArt topic="watermark"/>
          : <img src={item.image || '/art/science-' + item.art + '.svg'}
              alt={item.imageAlt || '生命科学主题示意图'} loading={featured ? 'eager' : 'lazy'}/>}
        {coverArt && <span className="folio-art-credit">水印 · 艺术示意</span>}
      </div>
      <div className="folio-story">
        {featured && <span className="folio-flag">本期重点</span>}
        <div className="folio-byline">{item.category}<i/><time dateTime={item.date}>{item.date}</time></div>
        <h2>{item.title}</h2>
        <p>{item.summary}</p>
        <span className="folio-source">{item.source}</span>
      </div>
    </Link>
    <SavedAction kind="bookmark" id={item.id} title={item.title}/>
  </article>
}
