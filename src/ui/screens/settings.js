import { h } from '../dom.js';
import { go } from '../router.js';
import { header, instrumentSwitch } from './common.js';
import { settings, set } from '../../store.js';
import * as audio from '../../audio/engine.js';
import { VERSION } from '../../version.js';

function seg(options, key, { onSet } = {}) {
  const wrap = h('div.seg', { role: 'group' });
  const paint = () => {
    for (const b of wrap.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(settings()[key])));
  };
  for (const [v, label] of options) {
    wrap.append(h('button', {
      'data-v': String(v),
      onclick: () => {
        set({ [key]: v });
        paint();
        onSet?.(v);
      },
    }, label));
  }
  paint();
  return wrap;
}

function toggle(key, label, hint) {
  const id = 'set-' + key;
  return h('div.row',
    h('label', { for: id }, label, hint ? h('span.hint', hint) : null),
    h('input.toggle', {
      id, type: 'checkbox', checked: settings()[key],
      onchange: (e) => set({ [key]: e.target.checked }),
    }));
}

export function settingsScreen(root) {
  root.append(header('Settings', { backTo: '' }));
  const main = h('main');
  root.append(main);

  main.append(h('div.section-title', 'Instrument'), instrumentSwitch(),
    h('p', { style: { color: 'var(--muted)', fontSize: '14px', margin: '8px 2px 0' } },
      'Guitar and piano each get their own sound, range and chord voicings. Mixed alternates between them so the skill transfers.'));

  const s = settings();
  main.append(h('div.section-title', 'Practice'));
  main.append(h('div.panel',
    h('div.row', h('span.lbl', 'Questions per session'), seg([[10, '10'], [20, '20'], [30, '30']], 'sessionLength')),
    h('div.row', h('span.lbl', 'Daily goal', h('span.hint', 'Answers per day')), seg([[0, 'Off'], [30, '30'], [50, '50'], [100, '100']], 'dailyGoal')),
    h('div.row', h('span.lbl', 'Answer with', h('span.hint', 'Tap the fretboard / keyboard where it makes sense')),
      seg([['buttons', 'Buttons'], ['instrument', 'Instrument']], 'answerMode')),
    toggle('autoAdvance', 'Auto-advance', 'Skip to the next question by itself after a right answer'),
    toggle('solfege', 'Solfège', 'Show Do Re Mi next to scale degrees'),
    toggle('flats', 'Use flats', 'Show D♭ instead of C♯'),
    toggle('leftHanded', 'Left-handed fretboard'),
  ));

  main.append(h('div.section-title', 'Sound & look'));
  main.append(h('div.panel',
    h('div.row', h('label', { for: 'vol' }, 'Volume'),
      h('input', {
        id: 'vol', type: 'range', min: 0, max: 1.4, step: 0.05, value: s.volume,
        oninput: (e) => set({ volume: parseFloat(e.target.value) }),
        onchange: () => audio.note(60, { dur: 0.6 }),
      })),
    h('div.row', h('span.lbl', 'Theme'), seg([['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], 'theme')),
    h('div.row', h('span.lbl', 'Sound check', h('span.hint', 'Hear both instruments')), h('button.btn.ghost', { onclick: () => go('sound') }, 'Open')),
  ));

  main.append(h('div.section-title', 'Your data'));
  main.append(h('div.panel',
    h('div.row', h('span.lbl', 'Progress', h('span.hint', 'Kept only on this device')),
      h('button.btn.ghost', { onclick: () => go('data') }, 'Manage')),
  ));

  main.append(h('p.foot', `Earmap ${VERSION} · `,
    h('a', { href: 'https://github.com/Datharniel/eartraining/issues/new', target: '_blank', rel: 'noopener' }, 'Report a bug or idea')));
}
