// Apply saved appearance before the app and styles load.
try {
  const saved = JSON.parse(localStorage.getItem('foldscope-prefs') || '{}');
  const root = document.documentElement;
  root.dataset.theme = saved.theme === 'light' ? 'light' : 'dark';
  root.dataset.background = saved.background === 'grid' ? 'grid' : 'glow';
  root.dataset.accent = ['blue', 'teal', 'purple'].includes(saved.accent) ? saved.accent : 'blue';
  root.dataset.motion = saved.reduceMotion ? 'reduced' : 'normal';
} catch { /* The app retains its defaults if storage is unavailable. */ }
