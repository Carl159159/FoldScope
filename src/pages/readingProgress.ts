import {useEffect, useState} from 'react';
import articles from '../../content/articles.json';

type Lesson = (typeof articles)[number];
type Progress = {read: string[]; lesson: string; anchor: string};
const key = 'foldscope-reading-v1';
let temporary: Progress | undefined;

export function chapterLinks(lesson: Lesson) {
  return [
    ...lesson.sections.map((s, i) => ({id: 'section-' + i, title: s.heading})),
    {id: 'observe', title: '观察任务'},
    {id: 'terms', title: '术语速查'}
  ];
}

function load(): Progress {
  if (temporary) return temporary;
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    const lesson = articles.find(a => a.id === data?.lesson);
    return {
      read: articles.filter(a => Array.isArray(data?.read) && data.read.includes(a.id)).map(a => a.id),
      lesson: lesson?.id || '',
      anchor: lesson && chapterLinks(lesson).some(link => link.id === data.anchor) ? data.anchor : ''
    };
  } catch {
    return {read: [], lesson: '', anchor: ''};
  }
}

function save(progress: Progress) {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
    temporary = undefined;
  }
  catch { temporary = progress }
  return progress;
}

export function useReadingProgress(lesson?: Lesson) {
  const [progress, setProgress] = useState(load);
  const [current, setCurrent] = useState('');
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === key) setProgress(load());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    if (!lesson) return;
    const id = lesson.id;
    const sections = chapterLinks(lesson).reverse().map(link => document.getElementById(link.id));
    let previous: string | undefined;
    let frame = 0;
    function update() {
      frame = 0;
      const line = Math.max(155, Math.min(240, window.innerHeight * .32));
      // A tall viewport may reach the end before the glossary reaches the reading line.
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const section = atEnd
        ? sections.find(el => el && el === document.activeElement && el.getBoundingClientRect().top >= 0) || sections[0]
        : sections.find(el => el && el.getBoundingClientRect().top <= line);
      const anchor = section?.id || '';
      if (previous === anchor) return;
      previous = anchor;
      setCurrent(anchor);
      // Moving keyboard focus back to the top toolbar scrolls past every section.
      // Retain the last actual reading location when only the cover is visible.
      const latest = load();
      if (anchor || latest.lesson !== id) setProgress(save({...latest, lesson: id, anchor}));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    // The layout resets scroll on route changes. Restore the requested section afterwards.
    frame = requestAnimationFrame(() => {
      const target = sections.find(el => el?.id === window.location.hash.slice(1));
      target?.scrollIntoView({behavior: 'instant'});
      target?.focus({preventScroll: true});
      update();
    });
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
    };
  }, [lesson]);

  function toggleRead() {
    if (!lesson) return;
    const latest = load();
    const read = latest.read.includes(lesson.id)
      ? latest.read.filter(id => id !== lesson.id)
      : [...latest.read, lesson.id];
    setProgress(save({...latest, read}));
  }
  return {progress, current, toggleRead, temporary: !!temporary};
}
