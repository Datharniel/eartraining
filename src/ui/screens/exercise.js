// Exercise intro: tap a level to start it.
import { h, icon } from '../dom.js';
import { go } from '../router.js';
import { header, instrumentSwitch } from './common.js';
import { exercise, playRoute } from '../../trainer/registry.js';
import { customConfig, saveCustom } from '../../trainer/custom.js';
import { TUTORIALS, tutorialSeen } from '../../trainer/tutorials.js';
import { exState, setLevel, levelStats, unlockAll, exerciseSummary, UNLOCK_WINDOW } from '../../trainer/progress.js';

export function exerciseScreen(root, [id]) {
  const meta = exercise(id);
  if (!meta?.available) return go('');
  const ex = meta.module;
  // First visit: show how the exercise works before anything else.
  if (TUTORIALS[id] && !tutorialSeen(id)) return go('learn/' + id);
  root.style.setProperty('--accent', meta.color);
  root.style.setProperty('--on-accent', meta.onColor || '#fff');
  root.append(header(meta.title, { backTo: '' }));
  const main = h('main');
  root.append(main);

  const sum = exerciseSummary(id);
  const st0 = exState(id);
  main.append(h('section.hero',
    h('div.badge', meta.badge),
    h('div', h('h2', meta.title), h('p', meta.blurb)),
    h('div.stats',
      h('div.stat', h('b', sum?.attempts ? `${sum.accuracy}%` : '–'), h('span', 'accuracy')),
      h('div.stat', h('b', `${st0.unlocked + 1}/${ex.levels.length}`), h('span', 'levels open')),
      h('div.stat', h('b', String(sum?.best || 0)), h('span', 'best streak'))),
    TUTORIALS[id] ? h('button.btn.ghost.how', { onclick: () => go('learn/' + id) }, 'How it works') : null));

  main.append(h('div.section-title', 'Instrument'), instrumentSwitch());
  main.append(h('div.section-title', 'Tap a level to start'));
  const list = h('div.list');
  main.append(list);

  const paint = () => {
    list.replaceChildren();
    const st = exState(id);
    ex.levels.forEach((lv, i) => {
      const locked = i > st.unlocked;
      const { n, accuracy } = levelStats(id, i);
      list.append(h('button.level' + (i === st.level && !locked ? '.current' : ''), {
        disabled: locked,
        'aria-label': `Level ${i + 1}: ${lv.name}${locked ? ' (locked)' : ''}`,
        onclick: () => { setLevel(id, i); go(playRoute(id, i)); },
      },
      h('div.num', locked ? '🔒' : String(i + 1)),
      h('div',
        h('h3', lv.name),
        h('p', lv.desc),
        !locked && n ? h('div.bar', h('i', { style: { width: `${accuracy}%`, background: accuracy >= 80 ? 'var(--good)' : 'var(--accent)' } })) : null),
      h('div.go', locked ? '' : n ? `${accuracy}%` : 'New', locked ? null : icon('play')),
      ));
    });
    const next = st.unlocked + 1;
    hint.textContent = next < ex.levels.length
      ? `Get 80% over your last ${UNLOCK_WINDOW} answers on level ${st.unlocked + 1} to unlock level ${next + 1}.`
      : 'All levels unlocked.';
    unlockBtn.style.display = next < ex.levels.length ? '' : 'none';
  };

  const hint = h('p', { style: { color: 'var(--muted)', fontSize: '14px', margin: '10px 2px 0' } });
  const unlockBtn = h('button.btn.ghost', { style: { marginTop: '8px' }, onclick: () => { unlockAll(id, ex.levels.length); paint(); } }, 'Unlock all levels');
  main.append(hint, unlockBtn);
  paint();
  if (ex.custom) {
    main.append(h('div.section-title', 'Your own drill'),
      h('button.level', { onclick: () => go('custom/' + id) },
        h('div.num', '✎'),
        h('div', h('h3', 'Custom practice'), h('p', 'Choose exactly what to train')),
        h('div.go', icon('play'))));
  }
  return () => {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--on-accent');
  };
}

/** Separate page: pick the items for a custom drill, then start it. */
export function customScreen(root, [id]) {
  const meta = exercise(id);
  if (!meta?.module?.custom) return go('ex/' + id);
  root.style.setProperty('--accent', meta.color);
  root.style.setProperty('--on-accent', meta.onColor || '#fff');
  root.append(header('Custom practice', { backTo: 'ex/' + id }));
  const main = h('main');
  root.append(main);
  main.append(h('p', { style: { margin: '0 2px', color: 'var(--muted)' } }, `${meta.title}: build your own drill.`), customPanel(meta.module, id));
  return () => {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--on-accent');
  };
}

function customPanel(ex, id) {
  const cfg = customConfig(ex);
  const chips = h('div.chips');
  const startBtn = h('button.btn.big.wide', { style: { background: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--on-accent, #fff)' }, onclick: () => go(`play/${id}/custom`) }, 'Start practising');
  const paint = () => {
    startBtn.disabled = cfg.items.length < 2;
    for (const c of chips.children) c.setAttribute('aria-pressed', String(cfg.items.includes(c.dataset.id)));
  };
  for (const it of ex.custom.items) {
    chips.append(h('button.chip', {
      'data-id': it,
      onclick: () => {
        cfg.items = cfg.items.includes(it) ? cfg.items.filter((x) => x !== it) : ex.custom.items.filter((x) => x === it || cfg.items.includes(x));
        saveCustom(ex, cfg);
        paint();
      },
    }, ex.custom.label(it)));
  }
  const panel = h('div.panel', chips);
  const o = ex.custom.options;
  if (o) {
    const seg = h('div.seg', { style: { marginTop: '12px' } });
    const paintSeg = () => { for (const b of seg.children) b.setAttribute('aria-pressed', String(b.dataset.v === cfg.option)); };
    for (const [v, label] of o.values) {
      seg.append(h('button', { 'data-v': v, onclick: () => { cfg.option = v; saveCustom(ex, cfg); paintSeg(); } }, label));
    }
    paintSeg();
    panel.append(h('div', { style: { fontSize: '13px', color: 'var(--muted)', marginTop: '12px' } }, o.label), seg);
  }
  paint();
  return h('div',
    h('div.section-title', 'Pick at least two'), panel,
    h('p', { style: { color: 'var(--muted)', fontSize: '13px', margin: '8px 2px 0' } }, 'Custom sessions still adapt to your weak spots, but they don’t unlock levels.'),
    h('div.sticky-cta', startBtn));
}
