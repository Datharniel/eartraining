// "How it works": a short step-by-step tutorial for one exercise, with playable examples.
import { h, icon } from '../dom.js';
import { go } from '../router.js';
import { header } from './common.js';
import { exercise, playRoute } from '../../trainer/registry.js';
import { exState } from '../../trainer/progress.js';
import { TUTORIALS, markTutorialSeen } from '../../trainer/tutorials.js';
import { settings } from '../../store.js';
import * as audio from '../../audio/engine.js';

export function tutorialScreen(root, [id]) {
  const meta = exercise(id);
  const steps = TUTORIALS[id];
  if (!meta?.available || !steps) return go('ex/' + id);
  root.style.setProperty('--accent', meta.color);
  root.style.setProperty('--on-accent', meta.onColor || '#fff');
  const finish = (to) => {
    markTutorialSeen(id);
    go(to);
  };
  root.append(header('How it works', {
    backTo: 'ex/' + id,
    actions: [h('button.btn.ghost', { onclick: () => finish('ex/' + id) }, 'Skip')],
  }));
  const main = h('main');
  root.append(main);

  let i = 0;
  const timers = [];
  const card = h('section.tut');
  const dots = h('div.tut-dots');
  const backBtn = h('button.btn.ghost', { onclick: () => show(i - 1) }, 'Back');
  const nextBtn = h('button.btn.next-btn', { onclick: () => (i < steps.length - 1 ? show(i + 1) : finish(playRoute(id, exState(id).level))) });
  main.append(
    h('div.hero.tut-hero', h('div.badge', meta.badge), h('div', h('h2', meta.title), h('p', meta.blurb))),
    card, dots, h('div.tut-nav', backBtn, nextBtn),
    h('p.tut-later', 'You can open this again from the ', h('b', 'How it works'), ' button on the exercise page.'));

  function inst() {
    const s = settings().instrument;
    return s === 'mixed' ? 'guitar' : s;
  }

  function show(n) {
    timers.splice(0).forEach(clearTimeout);
    audio.stopAll();
    i = Math.max(0, Math.min(steps.length - 1, n));
    const st = steps[i];
    const chips = st.mock ? h('div.tut-mock', st.mock.map((m) => h('span.tut-chip', { 'data-id': m }, m))) : null;
    const demoBtn = st.demo
      ? h('button.btn.tut-play', {
        onclick: () => {
          timers.splice(0).forEach(clearTimeout);
          audio.stopAll();
          chips?.querySelectorAll('.lit').forEach((c) => c.classList.remove('lit'));
          card.classList.add('playing');
          const { end, cues } = st.demo.play(inst());
          for (const c of cues || []) {
            timers.push(setTimeout(() => {
              chips?.querySelectorAll('.lit').forEach((x) => x.classList.remove('lit'));
              chips?.querySelector(`[data-id="${CSS.escape(c.id)}"]`)?.classList.add('lit');
            }, Math.max(0, (c.t - audio.now()) * 1000)));
          }
          timers.push(setTimeout(() => card.classList.remove('playing'), Math.max(300, (end - audio.now()) * 1000)));
        },
      }, icon('play'), st.demo.label)
      : null;
    card.replaceChildren(
      h('div.tut-count', `Step ${i + 1} of ${steps.length}`),
      h('h3', st.title),
      h('p', st.text),
      demoBtn,
      chips ? h('div.tut-mock-label', 'Answer buttons look like this — watch them light up:') : null,
      chips);
    dots.replaceChildren(...steps.map((_, k) => h('button' + (k === i ? '.on' : ''), { 'aria-label': `Step ${k + 1}`, onclick: () => show(k) })));
    backBtn.style.visibility = i === 0 ? 'hidden' : 'visible';
    nextBtn.textContent = i < steps.length - 1 ? 'Next →' : `Start level ${exState(id).level + 1}`;
  }
  show(0);

  return () => {
    timers.splice(0).forEach(clearTimeout);
    root.style.removeProperty('--accent');
    root.style.removeProperty('--on-accent');
  };
}
