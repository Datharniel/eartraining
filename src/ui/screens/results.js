// End-of-session summary.
import { h, icon } from '../dom.js';
import { go } from '../router.js';
import { header } from './common.js';
import { exercise, playRoute } from '../../trainer/registry.js';
import * as audio from '../../audio/engine.js';

let last = null;
export function setLastSession(s) {
  last = s;
}

export function resultsScreen(root) {
  if (!last) return go('');
  const s = last;
  const meta = exercise(s.ex.id);
  const sum = s.summary();
  root.append(header('Results', { backTo: 'ex/' + s.ex.id }));
  const main = h('main');
  root.append(main);

  const words = sum.accuracy >= 90 ? 'Excellent!' : sum.accuracy >= 75 ? 'Nice work' : sum.accuracy >= 50 ? 'Getting there' : 'Keep at it — this is how ears grow';
  main.append(h('div.big-score', h('b', `${sum.accuracy}%`), h('span', `${sum.right} of ${sum.n} right · ${(sum.avgMs / 1000).toFixed(1)} s per answer`), h('p', { style: { fontWeight: 600, marginTop: '10px' } }, words)));

  if (sum.unlocked !== null) {
    main.append(h('div.panel', { style: { textAlign: 'center', boxShadow: 'inset 0 0 0 2px var(--good)' } },
      h('b', `Level ${sum.unlocked + 1} unlocked: ${s.ex.levels[sum.unlocked].name}`),
      h('p', { style: { margin: '4px 0 0', color: 'var(--muted)' } }, s.ex.levels[sum.unlocked].desc)));
  }

  const missed = s.results.filter((r) => !r.allCorrect);
  if (missed.length) {
    main.append(h('div.section-title', 'Missed — tap to hear again'));
    const list = h('div.panel.missed');
    for (const r of missed) {
      const yours = r.q.given.map((g) => (g.choice === '__miss' ? 'no match' : g.choice)).join(' ');
      list.append(h('div.row',
        h('span.lbl', r.q.describe(), h('span.hint', yours === 'no match' ? 'No match in time' : `You said ${yours}`)),
        h('button.icon-btn', { 'aria-label': 'Play', onclick: () => { audio.stopAll(); (r.q.playTarget || r.q.play)(); } }, icon('play'))));
    }
    main.append(list);
  }

  main.append(h('div', { style: { display: 'grid', gap: '10px', marginTop: '20px' } },
    h('button.btn.big.wide', { onclick: () => go(playRoute(s.ex.id, s.custom ? 'custom' : s.level)) }, 'Again'),
    sum.unlocked !== null ? h('button.btn.ghost.wide', { onclick: () => go(playRoute(s.ex.id, sum.unlocked)) }, `Try level ${sum.unlocked + 1}`) : null,
    h('button.btn.ghost.wide', { onclick: () => go('') }, 'Home')));
  void meta;
}
