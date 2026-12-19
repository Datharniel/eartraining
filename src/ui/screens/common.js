// Pieces shared by several screens.
import { h, icon } from '../dom.js';
import { go } from '../router.js';
import { settings, set } from '../../store.js';

/** Header with an optional back button and right-hand actions. */
export function header(title, { backTo, sub, actions = [] } = {}) {
  return h(
    'header.top',
    backTo !== undefined ? h('button.icon-btn', { 'aria-label': 'Back', onclick: () => go(backTo) }, icon('back')) : null,
    h('h1', title, sub ? h('small', sub) : null),
    ...actions,
  );
}

/** Guitar / Piano (/ Mixed) switch bound to settings. */
export function instrumentSwitch({ mixed = true } = {}) {
  const opts = [
    ['guitar', 'Guitar', 'guitar'],
    ['piano', 'Piano', 'piano'],
  ];
  if (mixed) opts.push(['mixed', 'Mixed', null]);
  const wrap = h('div.seg.full', { role: 'group', 'aria-label': 'Instrument' });
  const paint = () => {
    for (const b of wrap.children) b.setAttribute('aria-pressed', String(b.dataset.v === settings().instrument));
  };
  for (const [v, label, ic] of opts) {
    wrap.append(
      h('button', { 'data-v': v, onclick: () => { set({ instrument: v }); paint(); } }, ic ? icon(ic) : null, label),
    );
  }
  paint();
  return wrap;
}
