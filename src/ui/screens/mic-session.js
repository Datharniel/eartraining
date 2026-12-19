// Sing-or-play practice: listen to the reference, then produce the target pitch into the microphone.
import { h, icon } from '../dom.js';
import { go } from '../router.js';
import { exercise } from '../../trainer/registry.js';
import { Session } from '../../trainer/session.js';
import { setLastSession } from './results.js';
import { settings } from '../../store.js';
import * as audio from '../../audio/engine.js';
import { startMic, stopMic, micSupported } from '../../audio/mic.js';
import { noteName } from '../../theory/notes.js';
import { revealView } from '../instrument-view.js';

const TIMEOUT_MS = 12000;

export function micSessionScreen(root, [levelStr]) {
  const meta = exercise('sing');
  const ex = meta.module;
  const level = Math.min(parseInt(levelStr, 10) || 0, ex.levels.length - 1);
  const session = new Session(ex, level, { length: Math.min(settings().sessionLength, 20) });
  window.__session = session;

  const bar = h('i', { style: { width: '0%' } });
  const count = h('span.count');
  root.append(h('header.top',
    h('button.icon-btn', { 'aria-label': 'Stop', onclick: () => go('ex/sing') }, icon('close')),
    h('div.bar', { style: { flex: 1 } }, bar), count));

  const promptQ = h('div.q');
  const ctxLine = h('div.context');
  const big = h('div', { style: { fontFamily: 'var(--font-cond)', fontSize: '44px', fontWeight: 700, marginTop: '6px' } });
  const playBtn = h('button.play-btn', { 'aria-label': 'Play again', onclick: () => playRef() }, icon('play'));
  const hz = h('div.hz', '—');
  const centsTxt = h('div.cents', 'Waiting for the reference…');
  const needle = h('i', { style: { position: 'absolute', top: '-3px', width: '4px', height: '14px', borderRadius: '2px', background: 'var(--ink)', left: '50%', transition: 'left .08s' } });
  const scale = h('div', { style: { position: 'relative', height: '8px', borderRadius: '4px', margin: '10px 0 4px', background: 'linear-gradient(90deg, var(--bad), var(--third) 30%, var(--good) 42%, var(--good) 58%, var(--third) 70%, var(--bad))' } }, needle);
  const hold = h('i', { style: { width: '0%' } });
  const meter = h('div.panel', h('div.mic-meter', h('div', hz, centsTxt)), scale, h('div.bar', { style: { marginTop: '8px' } }, hold));
  const actions = h('div.sub-actions');
  const feedback = h('div.feedback');
  const main = h('main',
    h('div', { style: { textAlign: 'center', color: 'var(--muted)', fontSize: '13px' } }, `${meta.title} · Level ${level + 1}: ${ex.levels[level].name}`),
    h('div.prompt', promptQ, ctxLine, big, playBtn), actions, meter, feedback);
  root.append(main);

  let q = null;
  let ignoreUntil = 0;
  let heldMs = 0;
  let lastT = 0;
  let deadline = 0;
  let disposed = false;
  let listening = false;

  if (!micSupported()) {
    meter.replaceChildren(h('p.empty', 'This browser can’t use the microphone. Try Safari or Chrome on your phone.'));
  }

  function playRef() {
    if (!q) return;
    audio.stopAll();
    const end = q.play();
    // Ignore the mic while our own sound rings (plus the room tail), so the speaker can't answer for you.
    ignoreUntil = performance.now() + (end - audio.now()) * 1000 + 700;
    deadline = ignoreUntil + TIMEOUT_MS;
    heldMs = 0;
    playBtn.classList.add('playing');
    setTimeout(() => playBtn.classList.remove('playing'), Math.max(200, ignoreUntil - performance.now() - 400));
  }

  function onReading(r) {
    if (disposed || !q || q.finished) return;
    const now = performance.now();
    const dt = lastT ? Math.min(100, now - lastT) : 0;
    lastT = now;
    if (now < ignoreUntil) {
      centsTxt.textContent = 'Listen…';
      return;
    }
    if (now > deadline) {
      finish(false);
      return;
    }
    if (!r) {
      centsTxt.textContent = 'Your turn — sing or play';
      heldMs = Math.max(0, heldMs - dt);
      hold.style.width = `${(100 * heldMs) / ex.holdMs}%`;
      return;
    }
    // Octave doesn't matter: compare pitch classes.
    let diff = ((r.midi - q.targetPc) % 12 + 12) % 12;
    if (diff > 6) diff -= 12;
    const cents = Math.round(diff * 100);
    hz.textContent = noteName(Math.round(r.midi), { flats: settings().flats });
    const near = Math.abs(cents) <= ex.tolerance;
    const off = Math.abs(cents);
    const amount = off > 100 ? `${(off / 100).toFixed(1).replace('.0', '')} semitones` : `${off} cents`;
    centsTxt.textContent = near ? 'Hold it…' : `${amount} ${cents > 0 ? 'sharp' : 'flat'}`;
    needle.style.left = `${50 + Math.max(-50, Math.min(50, cents / 2))}%`;
    heldMs = near ? heldMs + dt : Math.max(0, heldMs - dt * 2);
    hold.style.width = `${Math.min(100, (100 * heldMs) / ex.holdMs)}%`;
    if (heldMs >= ex.holdMs) finish(true);
  }

  function finish(ok) {
    if (q.finished) return;
    session.answer(ok ? q.parts[0].answer : '__miss');
    audio.feedback(ok ? 'correct' : 'wrong');
    bar.style.width = `${(100 * session.results.length) / session.length}%`;
    const panel = h('div.panel',
      h('div.verdict' + (ok ? '.good' : '.bad'), ok ? 'Spot on!' : 'Not this time'),
      h('div', q.describe()),
      h('div.actions',
        h('button.btn.ghost', { onclick: () => { audio.stopAll(); q.playTarget(); } }, 'Hear it'),
        h('button.btn.next-btn', { onclick: nextQuestion }, session.results.length >= session.length ? 'Finish' : 'Next →')));
    const rv = revealView(q, { flats: settings().flats, leftHanded: settings().leftHanded });
    if (rv) panel.append(rv);
    feedback.replaceChildren(panel);
    actions.replaceChildren();
    if (ok && settings().autoAdvance) setTimeout(() => { if (!disposed && q.finished) nextQuestion(); }, 1500);
  }

  async function ensureMic() {
    if (listening) return true;
    try {
      await startMic(onReading);
      listening = true;
      return true;
    } catch (e) {
      meter.replaceChildren(h('p.empty', 'Microphone access was blocked. Allow it in your browser settings for this site, then come back.'));
      return false;
    }
  }

  async function nextQuestion() {
    if (session.results.length >= session.length) {
      stopMic();
      setLastSession(session);
      go('results');
      return;
    }
    q = session.next();
    count.textContent = `${session.index + 1} / ${session.length}`;
    promptQ.textContent = q.prompt;
    ctxLine.textContent = q.context || '';
    big.textContent = q.big;
    feedback.replaceChildren();
    hold.style.width = '0%';
    hz.textContent = '—';
    actions.replaceChildren(
      h('button.btn.ghost', { onclick: playRef }, icon('replay'), ' Reference'),
      h('button.btn.ghost', { onclick: () => finish(false) }, 'Show me'));
    if (await ensureMic()) playRef();
  }

  // Starting needs a tap (mic permission + audio). The Start button on the previous screen counts.
  nextQuestion();

  return () => {
    disposed = true;
    stopMic();
  };
}
