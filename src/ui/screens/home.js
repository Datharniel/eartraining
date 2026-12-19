import { h, icon } from '../dom.js';
import { go } from '../router.js';
import { header, instrumentSwitch } from './common.js';
import { EXERCISES } from '../../trainer/registry.js';
import { exerciseSummary } from '../../trainer/progress.js';
import { attempts } from '../../trainer/history.js';
import { dayStreak } from '../../trainer/stats.js';
import { settings } from '../../store.js';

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
  if (!localStorage.getItem('earmap.welcomed')) {
    const card = h('div.panel', { style: { marginTop: '6px', boxShadow: 'inset 0 0 0 2px var(--focus)' } },
      h('b', 'Welcome to Earmap'),
      h('ul', { style: { margin: '8px 0 10px', paddingLeft: '18px', color: 'var(--muted)', fontSize: '14px' } },
        h('li', 'Pick guitar or piano below — sounds, ranges and chord shapes follow your instrument.'),
        h('li', 'Start with Intervals, level 1. Ten minutes a day beats an hour once a week.'),
        h('li', 'Headphones help. On iPhone, turn the volume up (the app plays even in silent mode).'),
        h('li', 'Missed one? Tap “Hear …” to compare your answer with the right one.')),
      h('button.btn', { onclick: () => { localStorage.setItem('earmap.welcomed', '1'); card.remove(); } }, 'Got it'));
    main.append(card);
  }
  const goal = settings().dailyGoal;
  if (goal) {
    const fill = h('i', { style: { width: '0%' } });
    const label = h('span', 'Today');
    const right = h('span', { style: { color: 'var(--muted)' } }, '');
    main.append(h('div.panel', { style: { marginTop: '6px' } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginBottom: '8px' } }, label, right),
      h('div.bar', fill)));
    attempts().then((all) => {
      const today = new Date().toDateString();
      const n = all.filter((a) => new Date(a.t).toDateString() === today).length;
      fill.style.width = `${Math.min(100, (100 * n) / goal)}%`;
      label.textContent = n >= goal ? 'Daily goal reached 🎉' : `Today: ${n} of ${goal} answers`;
      const st = dayStreak(all);
      right.textContent = st ? `${st}-day streak` : '';
    });
  }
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
