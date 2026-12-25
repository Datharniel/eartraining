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
      actions: [
        h('button.icon-btn', { 'aria-label': 'Stats', onclick: () => go('stats') }, icon('stats')),
        h('button.icon-btn', { 'aria-label': 'Settings', onclick: () => go('settings') }, icon('gear')),
      ],
    }),
  );
  const main = h('main');
  root.append(main);

  // Hero: today's practice.
  const goal = settings().dailyGoal;
  const fill = h('i', { style: { width: '0%' } });
  const left = h('span', '');
  const right = h('span', '');
  const title = h('h2', 'Train your ears');
  const sub = h('p', 'Hear it, name it, play it — on guitar or piano.');
  main.append(h('section.home-hero', title, sub, goal ? h('div.bar', fill) : null, h('div.meta', left, right)));
  attempts().then((all) => {
    const today = new Date().toDateString();
    const n = all.filter((a) => new Date(a.t).toDateString() === today).length;
    const st = dayStreak(all);
    if (goal) {
      fill.style.width = `${Math.min(100, (100 * n) / goal)}%`;
      left.textContent = n >= goal ? 'Daily goal reached 🎉' : `Today ${n} / ${goal} answers`;
    } else left.textContent = `${n} answers today`;
    right.textContent = st ? `🔥 ${st}-day streak` : 'Start a streak today';
    if (all.length) title.textContent = n ? 'Nice — keep going' : 'Welcome back';
  });

  if (!localStorage.getItem('earmap.welcomed')) {
    const card = h('div.panel', { style: { marginTop: '12px', boxShadow: 'inset 0 0 0 2px var(--focus)' } },
      h('b', 'Welcome to Earmap'),
      h('ul', { style: { margin: '8px 0 10px', paddingLeft: '18px', color: 'var(--muted)', fontSize: '14px' } },
        h('li', 'Pick guitar or piano below — sounds, ranges and chord shapes follow your instrument.'),
        h('li', 'Start with Intervals, level 1. Ten minutes a day beats an hour once a week.'),
        h('li', 'Headphones help. On iPhone, turn the volume up (it plays even in silent mode).'),
        h('li', 'Missed one? Tap “Hear …” to compare your answer with the right one.')),
      h('button.btn', { onclick: () => { localStorage.setItem('earmap.welcomed', '1'); card.remove(); } }, 'Got it'));
    main.append(card);
  }

  main.append(h('div.section-title', 'Your instrument'), instrumentSwitch());
  main.append(h('div.section-title', 'Practice'));
  const grid = h('div.ex-grid');
  for (const ex of EXERCISES.filter((e) => e.available)) {
    const sum = exerciseSummary(ex.id);
    grid.append(h('button.ex-card', { style: { '--c': ex.color }, onclick: () => go('ex/' + ex.id) },
      h('div.badge', ex.badge),
      h('div', h('h3', ex.title), h('p', ex.blurb)),
      h('div.foot-row',
        sum?.attempts ? h('span', h('b', `${sum.accuracy}%`), ' accuracy') : h('span', 'New'),
        sum?.attempts ? h('span', `Lvl ${sum.level}`) : null)));
  }
  grid.append(h('button.ex-card', { style: { '--c': 'var(--muted)' }, onclick: () => go('sound') },
    h('div.badge', icon('play')),
    h('div', h('h3', 'Sound check'), h('p', 'Hear notes and chords on guitar and piano')),
    h('div.foot-row', h('span', 'Tool'))));
  main.append(grid);

  root.append(
    h('div.foot', 'Free for students. Made by ', h('a', { href: 'https://github.com/Datharniel', target: '_blank', rel: 'noopener' }, 'Datharniel'), ' · companion to ',
      h('a', { href: 'https://datharniel.github.io/fretmap/', target: '_blank', rel: 'noopener' }, 'Fretmap'),
      h('br'), 'Piano: Salamander Grand Piano (Alexander Holm). Guitar: University of Iowa EMS, edited by Nicholaus P. Brosowsky. Both adapted, ',
      h('a', { href: 'https://creativecommons.org/licenses/by/3.0/', target: '_blank', rel: 'noopener' }, 'CC BY 3.0'), '.'),
  );
}
