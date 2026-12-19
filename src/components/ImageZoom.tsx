import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {Expand, Minus, Plus, X} from 'lucide-react';

const steps = [1, 1.5, 2, 3, 4];

export default function ImageZoom({src,alt,credit}: {src:string; alt:string; credit?:string}) {
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState(0);
  const [ratio, setRatio] = useState(1.5);
  const close = useRef<HTMLButtonElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null), viewport = useRef<HTMLDivElement>(null);
  const enlarge = () => setLevel(i => Math.min(steps.length - 1, i + 1));
  const shrink = () => setLevel(i => Math.max(0, i - 1));

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    close.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === 'Escape') setOpen(false);
      if (e.key === '+' || e.key === '=') enlarge();
      if (e.key === '-') shrink();
      if (e.key === '0') setLevel(0);
      if (e.key === 'Tab' && dialog.current) {
        const focusable = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"]'));
        const index = focusable.findIndex(el => el === document.activeElement);
        e.preventDefault();
        focusable[(index + (e.shiftKey ? -1 : 1) + focusable.length) % focusable.length]?.focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', key);
      trigger.current?.focus({preventScroll: true});
    };
  }, [open]);

  useLayoutEffect(() => {
    const view = viewport.current;
    if (view && open) {
      view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2;
      view.scrollTop = (view.scrollHeight - view.clientHeight) / 2;
    }
  }, [level, open, ratio]);

  return <>
    <button className="image-zoom-trigger" ref={trigger} onClick={() => {setLevel(0); setOpen(true)}} aria-label={'查看大图：' + alt}>
      <img className="article-cover" src={src} alt={alt} onLoad={e => {
        const {naturalWidth, naturalHeight} = e.currentTarget;
        if (naturalHeight) setRatio(naturalWidth / naturalHeight);
      }}/>
      <span><Expand size={15}/> 查看大图</span>
    </button>
    {open && createPortal(
      <div className="image-lightbox folio-lightbox" role="dialog" aria-modal="true" aria-label="图片大图"
        ref={dialog} onClick={() => setOpen(false)}>
        <button className="lightbox-close" ref={close} onClick={() => setOpen(false)} aria-label="关闭大图"><X size={24}/></button>
        <div className="folio-zoom-tools" onClick={e => e.stopPropagation()}>
          <button onClick={shrink} disabled={!level} aria-label="缩小图片"><Minus size={18}/></button>
          <button onClick={() => setLevel(0)} aria-label="恢复适应窗口" title="恢复适应窗口">
            <span aria-live="polite">{steps[level] * 100}%</span>
          </button>
          <button onClick={enlarge} disabled={level === steps.length - 1} aria-label="放大图片"><Plus size={18}/></button>
        </div>
        <figure>
          <div className="folio-zoom-view" ref={viewport} tabIndex={0} aria-label="大图浏览区域">
            <img src={src} alt={alt}
              style={{'--zoom':steps[level], '--aspect':ratio} as CSSProperties}
              onClick={e => e.stopPropagation()}/>
          </div>
          <figcaption>{alt}{credit && ' · ' + credit}</figcaption>
        </figure>
      </div>,document.body)}
  </>
}
