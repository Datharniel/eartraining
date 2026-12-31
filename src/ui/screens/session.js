// The practice screen: listen, answer, learn from the feedback, next.
import { h, icon } from '../dom.js';
import { go } from '../router.js';
import { exercise } from '../../trainer/registry.js';
import { Session } from '../../trainer/session.js';
import { setLastSession } from './results.js';
import { settings } from '../../store.js';
import * as audio from '../../audio/engine.js';
import { revealView, answerInput } from '../instrument-view.js';
import { withCustomLevel } from '../../trainer/custom.js';

export function sessionScreen(root, [id, levelStr]) {
  const meta = exercise(id);
  if (!meta?.available) return go('');
  const custom = levelStr === 'custom';
  const ex = custom ? withCustomLevel(meta.module) : meta.module;
  const level = custom ? ex.levels.length - 1 : Math.min(parseInt(levelStr, 10) || 0, ex.levels.length - 1);
  const session = new Session(ex, level, { length: settings().sessionLength });
  session.custom = custom;
  window.__session = session; // for automated tests

  // --- layout
  const bar = h('i', { style: { width: '0%' } });
  const count = h('span.count');
  const top = h('header.top',
    h('button.icon-btn', { 'aria-label': 'Stop', onclick: () => go('ex/' + id) }, icon('close')),
    h('div.bar', { style: { flex: 1 } }, bar),
    count);
  const promptQ = h('div.q');
  const promptCtx = h('div.context');
  const playBtn = h('button.play-btn', { 'aria-label': 'Play again', onclick: () => play() }, icon('play'));
  const extras = h('div.sub-actions');
  const chips = h('div.note-chips');
  const answers = h('div.answers');
  const input = h('div.instrument-input');
  const feedback = h('div.feedback', { 'aria-live': 'polite' });
  const viz = h('div.viz', { 'aria-hidden': 'true' }, Array.from({ length: 7 }, () => h('i')));
  const stage = h('section.stage',
    h('div.stage-label', custom ? `${meta.title} · Custom` : `${meta.title} · Level ${level + 1}: ${ex.levels[level].name}`),
    promptQ, h('div', promptCtx),
    h('div.play-wrap', playBtn), viz, extras);
  const main = h('main.session', stage, chips, answers, input, feedback);
  root.style.setProperty('--accent', meta.color);
  root.style.setProperty('--on-accent', meta.onColor || '#fff');
  root.append(top, main);

  let q = null;
  let playingUntil = 0;
  let advanceTimer = null;
  let disposed = false;

  const setPlaying = (end) => {
    playingUntil = end || 0;
    stage.classList.add('playing');
    const ms = Math.max(200, (playingUntil - audio.now()) * 1000);
    setTimeout(() => { if (audio.now() >= playingUntil - 0.05) stage.classList.remove('playing'); }, ms);
  };

  function play() {
    if (!q) return;
    audio.stopAll();
    setPlaying(q.play());
  }

  function nextQuestion() {
    clearTimeout(advanceTimer);
    if (session.results.length >= session.length) {
      setLastSession(session);
      go('results');
      return;
    }
    q = session.next();
    const n = session.index + 1;
    count.textContent = `${n} / ${session.length}`;
    bar.style.width = `${(100 * session.results.length) / session.length}%`;
    promptQ.textContent = q.prompt;
    promptCtx.textContent = [q.context, settings().instrument === 'mixed' ? (q.inst === 'piano' ? 'Piano' : 'Guitar') : null].filter(Boolean).join(' · ');
    extras.replaceChildren(...(q.extras || []).map((x) =>
      h('button.btn.ghost', { onclick: () => { audio.stopAll(); setPlaying(x.play()); } }, x.label)));
    chips.replaceChildren();
    feedback.replaceChildren();
    renderAnswers();
    input.replaceChildren();
    if (settings().answerMode === 'instrument') {
      const el = answerInput(q, { onAnswer: answer, leftHanded: settings().leftHanded });
      if (el) input.append(el);
    }
    setTimeout(() => { if (!disposed) play(); }, 250);
  }

  function renderAnswers() {
    const choices = ex.choices(level, q);
    answers.className = 'answers' + (choices.some((c) => String(c.label).length > 4) ? ' wide' : '');
    answers.replaceChildren(...choices.map((c, i) => {
      const b = h('button.ans', { 'data-id': c.id, 'aria-label': c.sub ? `${c.label}, ${c.sub}` : String(c.label), onclick: () => answer(c.id) }, c.label, c.sub ? h('small', c.sub) : null);
      b.title = `Key ${i < 9 ? i + 1 : i === 9 ? 0 : ''}`;
      return b;
    }));
  }

  function answer(choiceId) {
    if (!q || q.finished) return;
    const partBefore = q.part;
    const res = session.answer(choiceId);
    if (!res) return;
    const btn = answers.querySelector(`[data-id="${CSS.escape(choiceId)}"]`);
    if (q.parts.length > 1) {
      // Multi-part (progressions, melodies): show each answer as a chip.
      chips.append(h('span.note-chip' + (res.correct ? '.good' : '.bad'), q.partLabel ? q.partLabel(partBefore, choiceId) : choiceId));
      if (!res.finished) {
        btn?.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1)' }], 140);
        return;
      }
    } else {
      btn?.classList.add(res.correct ? 'correct' : 'wrong');
      if (!res.correct) answers.querySelector(`[data-id="${CSS.escape(res.expected)}"]`)?.classList.add('correct');
    }
    answers.querySelectorAll('.ans').forEach((b) => {
      b.disabled = true;
      if (!b.classList.contains('correct') && !b.classList.contains('wrong')) b.classList.add('dim');
    });
    audio.feedback(res.allCorrect ? 'correct' : 'wrong');
    showFeedback(res.allCorrect, choiceId);
    bar.style.width = `${(100 * session.results.length) / session.length}%`;
    if (res.allCorrect && settings().autoAdvance) {
      advanceTimer = setTimeout(nextQuestion, 1300);
    }
  }

  function showFeedback(ok, choiceId) {
    const actions = [
      h('button.btn.ghost', { onclick: () => { cancelAdvance(); play(); } }, icon('replay'), ' Again'),
    ];
    if (!ok && q.playChoice && q.parts.length === 1) {
      actions.push(h('button.btn.ghost', { onclick: () => { cancelAdvance(); audio.stopAll(); setPlaying(q.playChoice(choiceId)); } }, `Hear ${choiceLabel(choiceId)}`));
    }
    if (q.resolve) actions.push(h('button.btn.ghost', { onclick: () => { cancelAdvance(); audio.stopAll(); setPlaying(q.resolve()); } }, 'Resolve'));
    actions.push(h('button.btn.next-btn', { onclick: nextQuestion }, session.results.length >= session.length ? 'Finish' : 'Next →'));
    const hint = q.hint?.();
    const panel = h('div.panel' + (ok ? '.good' : '.bad'),
      h('div.verdict' + (ok ? '.good' : '.bad'), ok ? 'Right!' : 'Not quite'),
      h('div', q.describe()),
      hint ? h('div.detail', hint, q.listen
        ? [' · ', h('a', { href: q.listen, target: '_blank', rel: 'noopener', onclick: () => { cancelAdvance(); audio.stopAll(); } }, 'YouTube ↗')]
        : null) : null,
      q.tune ? h('div.actions', h('button.btn.ghost.tune-btn', {
        'aria-label': `Play ${q.tune.title}`,
        onclick: () => { cancelAdvance(); audio.stopAll(); setPlaying(q.tune.play()); },
      }, icon('play'), q.tune.title)) : null,
      h('div.actions', actions));
    const reveal = revealView(q, { flats: settings().flats, leftHanded: settings().leftHanded });
    if (reveal) panel.append(reveal);
    feedback.replaceChildren(panel);
    requestAnimationFrame(() => panel.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  }

  function choiceLabel(id) {
    const c = ex.choices(level, q).find((x) => x.id === id);
    return c ? c.label : id;
  }

  function cancelAdvance() {
    clearTimeout(advanceTimer);
  }

  const onKey = (e) => {
    if (e.target.closest?.('input, select, textarea')) return;
    if (e.key === ' ') { e.preventDefault(); play(); return; }
    if (e.key === 'Enter' && q?.finished) { e.preventDefault(); nextQuestion(); return; }
    const n = e.key === '0' ? 10 : parseInt(e.key, 10);
    if (n >= 1) {
      const b = answers.querySelectorAll('.ans')[n - 1];
      if (b && !b.disabled) b.click();
    }
  };
  window.addEventListener('keydown', onKey);
  nextQuestion();

  return () => {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--on-accent');
    disposed = true;
    clearTimeout(advanceTimer);
    window.removeEventListener('keydown', onKey);
  };
}
