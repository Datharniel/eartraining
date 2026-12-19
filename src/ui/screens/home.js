import { h, icon } from '../dom.js';
import { go } from '../router.js';
import { header, instrumentSwitch } from './common.js';
import { EXERCISES } from '../../trainer/registry.js';
import { exerciseSummary } from '../../trainer/progress.js';

export function homeScreen(root) {
  root.append(
    header('Earmap', {
      sub: 'ear training',
      actions: [
        h('button.icon-btn', { 'aria-label': 'Stats', onclick: () => go('stats') }, icon('stats')),
        h('button.icon-btn', { 'aria-label': 'Settings', onclick: () => go('settings') }, icon('gear')),
      ],
    }),
  );
  const main = h('main');
  main.append(h('div.section-title', 'Your instrument'), instrumentSwitch());
  main.append(h('div.section-title', 'Practice'));
  const list = h('div.list');
  for (const ex of EXERCISES) {
    const sum = ex.available ? exerciseSummary(ex.id) : null;
    list.append(
      h(
        'button.card',
        { disabled: !ex.available, onclick: () => go('ex/' + ex.id) },
        h('div.badge', { style: { background: ex.color } }, ex.badge),
        h('div', h('h3', ex.title), h('p', ex.blurb)),
        ex.available
          ? h('div.meta', h('b', sum && sum.attempts ? `${sum.accuracy}%` : 'New'), sum && sum.level ? `Level ${sum.level}` : '')
          : h('span.pill', 'Soon'),
      ),
    );
  }
  main.append(list);
  main.append(
    h('div.section-title', 'Tools'),
    h('div.list',
      h('button.card', { onclick: () => go('sound') },
        h('div.badge', { style: { background: 'var(--ink)', color: 'var(--bg)' } }, icon('play')),
        h('div', h('h3', 'Sound check'), h('p', 'Hear notes, intervals and chords on guitar and piano')),
        h('span')),
    ),
  );
  root.append(main);
  root.append(
    h('div.foot', 'Free for students. Made by ', h('a', { href: 'https://github.com/Datharniel', target: '_blank', rel: 'noopener' }, 'Datharniel'), ' · companion to ',
      h('a', { href: 'https://datharniel.github.io/fretmap/', target: '_blank', rel: 'noopener' }, 'Fretmap')),
  );
}
