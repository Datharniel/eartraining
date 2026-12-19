// Exercise intro: pick a level, then start.
import { h } from '../dom.js';
import { go } from '../router.js';
import { header, instrumentSwitch } from './common.js';
import { exercise, playRoute } from '../../trainer/registry.js';
import { customConfig, saveCustom } from '../../trainer/custom.js';
import { exState, setLevel, levelStats, unlockAll, UNLOCK_WINDOW } from '../../trainer/progress.js';

export function exerciseScreen(root, [id]) {
  const meta = exercise(id);
  if (!meta?.available) return go('');
  const ex = meta.module;
  root.append(header(meta.title, { backTo: '' }));
  const main = h('main');
  root.append(main);

  main.append(h('div.section-title', 'Instrument'), instrumentSwitch());
  main.append(h('div.section-title', 'Level'));
  const list = h('div.list');
  main.append(list);

  const start = h('button.btn.big.wide', { style: { marginTop: '18px' }, onclick: () => go(playRoute(id, exState(id).level)) }, 'Start');

  const paint = () => {
    list.replaceChildren();
    const st = exState(id);
    ex.levels.forEach((lv, i) => {
      const locked = i > st.unlocked;
      const { n, accuracy } = levelStats(id, i);
      const selected = i === st.level;
      list.append(h('button.card', {
        disabled: locked,
        'aria-pressed': String(selected),
        style: selected ? { boxShadow: 'inset 0 0 0 2px var(--focus)' } : {},
        onclick: () => { setLevel(id, i); paint(); },
      },
      h('div.badge', { style: { background: locked ? 'var(--chip)' : meta.color, color: locked ? 'var(--muted)' : '#fff' } }, locked ? '🔒' : String(i + 1)),
      h('div', h('h3', lv.name), h('p', lv.desc)),
      h('div.meta', locked ? '' : n ? h('b', `${accuracy}%`) : h('span.pill', 'New'), !locked && n ? `last ${n}` : ''),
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
  if (ex.custom) main.append(customPanel(ex, id));
  start.style.marginTop = '0';
  main.append(h('div.sticky-cta', start));
}

function customPanel(ex, id) {
  const cfg = customConfig(ex);
  const chips = h('div.chips');
  const startBtn = h('button.btn.wide', { style: { marginTop: '12px' }, onclick: () => go(`play/${id}/custom`) }, 'Practise these');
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
  const panel = h('div.panel', { style: { marginTop: '6px' } }, chips);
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
  panel.append(startBtn);
  paint();
  return h('div', h('div.section-title', 'Custom practice'), panel,
    h('p', { style: { color: 'var(--muted)', fontSize: '13px', margin: '8px 2px 0' } }, 'Pick at least two. Custom sessions train your weak spots but don’t unlock levels.'));
}
