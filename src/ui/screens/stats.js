import { h } from '../dom.js';
import { header } from './common.js';
import { EXERCISES } from '../../trainer/registry.js';
import { attempts as loadAttempts } from '../../trainer/history.js';
import { itemAccuracy, topConfusions, daily, byInstrument, dayStreak } from '../../trainer/stats.js';

let selected = 'intervals';

function labelFor(meta, id) {
  const c = meta.module?.custom;
  return c ? c.label(id) : id;
}

export function statsScreen(root) {
  root.append(header('Stats', { backTo: '' }));
  const main = h('main');
  root.append(main);
  const body = h('div');
  const avail = EXERCISES.filter((e) => e.available);
  const seg = h('div.seg', { style: { flexWrap: 'wrap' } });
  for (const e of avail) {
    seg.append(h('button', { 'data-v': e.id, onclick: () => { selected = e.id; paint(); } }, e.title));
  }
  main.append(seg, body);

  let all = [];
  async function paint() {
    for (const b of seg.children) b.setAttribute('aria-pressed', String(b.dataset.v === selected));
    const meta = avail.find((e) => e.id === selected) || avail[0];
    const list = all.filter((a) => a.ex === meta.id);
    body.replaceChildren();

    // Overview across everything.
    const days = daily(all, 14);
    const maxN = Math.max(5, ...days.map((d) => d.n));
    body.append(h('div.section-title', 'Last 14 days'),
      h('div.panel',
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(14, 1fr)', gap: '4px', alignItems: 'end', height: '70px' } },
          days.map((d) => h('div', {
            title: `${d.day.toLocaleDateString()}: ${d.n} answers`,
            style: { height: `${Math.max(3, (64 * d.n) / maxN)}px`, borderRadius: '3px', background: d.n ? 'var(--good)' : 'var(--chip)', opacity: d.n ? 0.4 + 0.6 * (d.right / d.n) : 1 },
          }))),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', color: 'var(--muted)', fontSize: '13px', marginTop: '8px' } },
          h('span', `${all.length} answers in total`), h('span', `${dayStreak(all)}-day streak`))));

    if (!list.length) {
      body.append(h('p.empty', `No ${meta.title.toLowerCase()} answers yet. Practise a session and your stats will show up here.`));
      return;
    }
    const right = list.filter((a) => a.correct).length;
    const inst = byInstrument(list);
    body.append(h('div.section-title', meta.title),
      h('div.grid2',
        tile(`${Math.round((100 * right) / list.length)}%`, `${list.length} answers`),
        tile(['guitar', 'piano'].map((k) => inst[k] ? `${inst[k].accuracy}%` : '–').join(' / '), 'Guitar / piano')));

    const items = itemAccuracy(list);
    const rows = h('div.panel');
    for (const it of items) {
      rows.append(h('div', { style: { display: 'grid', gridTemplateColumns: '64px 1fr 74px', gap: '10px', alignItems: 'center', padding: '6px 0' } },
        h('b', labelFor(meta, it.item)),
        h('div.bar', h('i', { style: { width: `${it.accuracy}%`, background: it.accuracy >= 80 ? 'var(--good)' : it.accuracy >= 50 ? 'var(--third)' : 'var(--bad)' } })),
        h('span', { style: { textAlign: 'right', fontSize: '13px', color: 'var(--muted)' } }, `${it.accuracy}% · ${it.n}`)));
    }
    body.append(h('div.section-title', 'By answer (weakest first)'), rows);

    const mix = topConfusions(list);
    if (mix.length) {
      body.append(h('div.section-title', 'You mix these up'),
        h('div.panel', mix.map((m) => h('div.row',
          h('span.lbl', `${labelFor(meta, m.asked)} heard as ${labelFor(meta, m.answered)}`),
          h('span.pill', `${m.count}× · ${m.share}%`)))));
    }
  }

  function tile(big, small) {
    return h('div.panel', h('div', { style: { fontFamily: 'var(--font-cond)', fontSize: '30px', fontWeight: 700 } }, big), h('div', { style: { color: 'var(--muted)', fontSize: '13px' } }, small));
  }

  loadAttempts().then((a) => {
    all = a;
    paint();
  });
  paint();
}
