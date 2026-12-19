// Hash router: #/path → screen(root, params) → optional cleanup function.
import { clear } from './dom.js';
import { stopAll } from '../audio/engine.js';

const routes = [];
let root = null;
let cleanup = null;

export function route(pattern, screen) {
  routes.push([pattern, screen]);
}

export function mount(el) {
  root = el;
  window.addEventListener('hashchange', render);
  render();
}

export function go(path) {
  if (location.hash.replace(/^#\/?/, '') === path) render();
  else location.hash = '#/' + path;
}


export function render() {
  const path = location.hash.replace(/^#\/?/, '');
  for (const [re, screen] of routes) {
    const m = re.exec(path);
    if (m) {
      if (cleanup) cleanup();
      cleanup = null;
      stopAll();
      clear(root);
      cleanup = screen(root, m.slice(1)) || null;
      window.scrollTo(0, 0);
      return;
    }
  }
  go('');
}
