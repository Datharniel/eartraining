// Fretboard (guitar) and keyboard (piano) views: "show me" after answering, and tap-to-answer input.
import { h, svg } from './dom.js';
import { noteName, pitchClass } from '../theory/notes.js';
import { STANDARD_TUNING, guitarShape } from '../theory/chords.js';
import * as audio from '../audio/engine.js';

const NS = 'http://www.w3.org/2000/svg';
const ROLE_COLORS = ['var(--root)', 'var(--fifth)', 'var(--third)', 'var(--seventh)', 'var(--ext)'];

// ---------------------------------------------------------------- fretboard

/** Place MIDI notes on strings/frets with the smallest hand span. Returns [{ s, f, midi }]. */
export function placeOnFretboard(midis, { tuning = STANDARD_TUNING, maxFret = 15, distinct = false } = {}) {
  const opts = midis.map((m) => {
    const o = [];
    tuning.forEach((open, s) => {
      const f = m - open;
      if (f >= 0 && f <= maxFret) o.push({ s, f, midi: m });
    });
    return o;
  });
  if (opts.some((o) => !o.length)) return opts.flatMap((o) => o.slice(0, 1));
  let best = null;
  let bestScore = Infinity;
  const pick = [];
  const rec = (i) => {
    if (i === opts.length) {
      const strings = new Set(pick.map((p) => p.s));
      if (distinct && strings.size < pick.length && midis.length <= tuning.length) return;
      // Same note twice in a melody: keep it in the same place.
      for (let a = 0; a < pick.length; a++) for (let b = a + 1; b < pick.length; b++) {
        if (pick[a].midi === pick[b].midi && (pick[a].s !== pick[b].s)) return;
      }
      const fr = pick.map((p) => p.f);
      const span = Math.max(...fr) - Math.min(...fr);
      if (span > 5) return;
      const score = span * 10 + Math.min(...fr) + (span <= 3 ? 0 : 15);
      if (score < bestScore) {
        bestScore = score;
        best = pick.slice();
      }
      return;
    }
    for (const o of opts[i]) {
      pick.push(o);
      rec(i + 1);
      pick.pop();
    }
  };
  rec(0);
  return best || opts.map((o) => o[0]);
}

/**
 * Fretboard SVG.
 * marks: [{ s, f, label, color }], onTap(midi, s, f) makes it interactive.
 */
export function fretboard({ marks = [], frets = 15, leftHanded = false, onTap, tuning = STANDARD_TUNING, focusFret } = {}) {
  const strings = tuning.length;
  const fw = 46; // fret width
  const nutX = 34;
  const sh = 26; // string spacing
  const top = 18;
  const W = nutX + fw * frets + 14;
  const H = top * 2 + sh * (strings - 1) + 14;
  const x = (f) => (f === 0 ? nutX - 16 : nutX + fw * (f - 0.5));
  const y = (s) => top + sh * (strings - 1 - s); // high e at top
  const el = svg(`<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fretboard"></svg>`);
  if (leftHanded) el.style.transform = 'scaleX(-1)';
  const g = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    el.append(n);
    return n;
  };
  g('rect', { x: nutX, y: top - 8, width: fw * frets, height: sh * (strings - 1) + 16, rx: 4, fill: 'var(--wood)' });
  for (const f of [3, 5, 7, 9, 15]) if (f <= frets) g('circle', { cx: nutX + fw * (f - 0.5), cy: top + (sh * (strings - 1)) / 2, r: 5, fill: 'var(--inlay)', opacity: 0.5 });
  if (frets >= 12) {
    g('circle', { cx: nutX + fw * 11.5, cy: top + sh * 1.5, r: 5, fill: 'var(--inlay)', opacity: 0.5 });
    g('circle', { cx: nutX + fw * 11.5, cy: top + sh * 3.5, r: 5, fill: 'var(--inlay)', opacity: 0.5 });
  }
  g('rect', { x: nutX - 4, y: top - 8, width: 5, height: sh * (strings - 1) + 16, fill: 'var(--nut)' });
  for (let f = 1; f <= frets; f++) g('line', { x1: nutX + fw * f, x2: nutX + fw * f, y1: top - 8, y2: top + sh * (strings - 1) + 8, stroke: 'var(--fret)', 'stroke-width': 2 });
  for (let s = 0; s < strings; s++) g('line', { x1: nutX - 22, x2: nutX + fw * frets, y1: y(s), y2: y(s), stroke: 'var(--string)', 'stroke-width': 0.8 + (strings - 1 - s) * 0.35 });
  for (const f of [3, 5, 7, 9, 12, 15]) if (f <= frets) {
    const t = g('text', { x: nutX + fw * (f - 0.5), y: H - 2, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' });
    t.textContent = f;
    if (leftHanded) t.setAttribute('transform', `scale(-1 1) translate(${-2 * (nutX + fw * (f - 0.5))} 0)`);
  }
  for (const m of marks) {
    const cx = x(m.f);
    const cy = y(m.s);
    g('circle', { cx, cy, r: 11, fill: m.color || 'var(--focus)', stroke: 'var(--panel)', 'stroke-width': 1.5 });
    if (m.label) {
      const t = g('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#fff' });
      t.textContent = m.label;
      if (leftHanded) t.setAttribute('transform', `scale(-1 1) translate(${-2 * cx} 0)`);
    }
  }
  if (onTap) {
    el.style.cursor = 'pointer';
    el.addEventListener('pointerdown', (e) => {
      const r = el.getBoundingClientRect();
      let px = ((e.clientX - r.left) / r.width) * W;
      if (leftHanded) px = W - px;
      const py = ((e.clientY - r.top) / r.height) * H;
      const s = Math.max(0, Math.min(strings - 1, strings - 1 - Math.round((py - top) / sh)));
      const f = px < nutX ? 0 : Math.max(1, Math.min(frets, Math.ceil((px - nutX) / fw)));
      onTap(tuning[s] + f, s, f);
    });
  }
  const wrap = h('div.fretboard', el);
  if (focusFret !== undefined) requestAnimationFrame(() => { wrap.scrollLeft = Math.max(0, x(focusFret) - wrap.clientWidth / 2); });
  return wrap;
}

// ---------------------------------------------------------------- keyboard

const BLACK = new Set([1, 3, 6, 8, 10]);

/** Piano keyboard SVG from lo to hi (MIDI, inclusive). marks: { midi: { color, label } } */
export function keyboard({ lo = 48, hi = 72, marks = {}, onTap } = {}) {
  while (BLACK.has(pitchClass(lo))) lo--;
  while (BLACK.has(pitchClass(hi))) hi++;
  const ww = 30;
  const wh = 110;
  const bw = 19;
  const bh = 68;
  const whites = [];
  for (let m = lo; m <= hi; m++) if (!BLACK.has(pitchClass(m))) whites.push(m);
  const W = whites.length * ww + 2;
  const el = svg(`<svg xmlns="${NS}" width="${W}" height="${wh + 2}" viewBox="0 0 ${W} ${wh + 2}" role="img" aria-label="Keyboard"></svg>`);
  const g = (tag, attrs, parent = el) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    parent.append(n);
    return n;
  };
  const xOf = {};
  whites.forEach((m, i) => {
    xOf[m] = 1 + i * ww;
    const mk = marks[m];
    const r = g('rect', { x: 1 + i * ww, y: 1, width: ww - 1, height: wh, rx: 3, fill: mk ? mk.color : 'var(--key-white)', stroke: 'var(--line)', 'data-midi': m });
    r.style.cursor = onTap ? 'pointer' : 'default';
    if (pitchClass(m) === 0) {
      const t = g('text', { x: 1 + i * ww + ww / 2, y: wh - 6, 'text-anchor': 'middle', 'font-size': 10, fill: mk ? '#fff' : '#6b7680' });
      t.textContent = noteName(m);
    }
    if (mk?.label) {
      const t = g('text', { x: 1 + i * ww + ww / 2, y: wh - 22, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#fff' });
      t.textContent = mk.label;
    }
  });
  for (let m = lo; m <= hi; m++) {
    if (!BLACK.has(pitchClass(m))) continue;
    const x = xOf[m - 1] + ww - bw / 2;
    const mk = marks[m];
    g('rect', { x, y: 1, width: bw, height: bh, rx: 2, fill: mk ? mk.color : 'var(--key-black)', 'data-midi': m }).style.cursor = onTap ? 'pointer' : 'default';
    if (mk?.label) {
      const t = g('text', { x: x + bw / 2, y: bh - 8, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, fill: '#fff' });
      t.textContent = mk.label;
    }
  }
  if (onTap) {
    el.addEventListener('pointerdown', (e) => {
      const m = e.target.getAttribute?.('data-midi');
      if (m) {
        const midi = parseInt(m, 10);
        e.target.animate?.([{ opacity: 0.5 }, { opacity: 1 }], 180);
        onTap(midi);
      }
    });
  }
  const wrap = h('div.keyboard', el);
  const marked = Object.keys(marks).map(Number);
  if (marked.length) requestAnimationFrame(() => {
    const mid = (Math.min(...marked) + Math.max(...marked)) / 2;
    const nearest = whites.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a), whites[0]);
    wrap.scrollLeft = Math.max(0, xOf[nearest] - wrap.clientWidth / 2);
  });
  return wrap;
}

// ---------------------------------------------------------------- per-question views

function labelFor(midi, i, q, flats) {
  return q.show?.labels?.[i] ?? noteName(midi, { flats, withOctave: false });
}

/** "Show me": the answer on the question's instrument, inside the feedback panel. */
export function revealView(q, { flats = false, leftHanded = false } = {}) {
  const show = q.show;
  if (!show?.notes?.length) return null;
  const notes = show.notes;
  const color = (i, m) => (show.chord ? (pitchClass(m) === pitchClass(show.chord.rootPc) ? 'var(--root)' : 'var(--fifth)') : ROLE_COLORS[Math.min(i, ROLE_COLORS.length - 1)]);
  let view;
  if (q.inst === 'guitar') {
    let placed;
    if (show.chord) {
      const shape = guitarShape(show.chord.rootPc, show.chord.quality);
      const sameNotes = shape && shape.notes.length === notes.length && shape.notes.every((n, i) => n === notes[i]);
      placed = sameNotes
        ? shape.frets.map((f, s) => (f === null ? null : { s, f, midi: STANDARD_TUNING[s] + f })).filter(Boolean)
        : placeOnFretboard(notes, { distinct: true });
    } else {
      const withTonic = show.tonic !== undefined && !notes.includes(show.tonic) ? [...notes, show.tonic] : notes;
      placed = placeOnFretboard(withTonic, { distinct: q.dir === 'harmonic' });
    }
    const seen = new Set();
    const marks = [];
    placed.forEach((p) => {
      const key = p.s + ':' + p.f;
      if (seen.has(key)) return;
      seen.add(key);
      const i = notes.indexOf(p.midi);
      if (i === -1) marks.push({ ...p, label: '1', color: 'var(--muted)' });
      else marks.push({ ...p, label: labelFor(p.midi, i, q, flats), color: color(i, p.midi) });
    });
    const fr = marks.map((m) => m.f);
    view = fretboard({ marks, leftHanded, focusFret: fr.length ? (Math.min(...fr) + Math.max(...fr)) / 2 : 0 });
  } else {
    const marks = {};
    notes.forEach((m, i) => { marks[m] = { color: color(i, m), label: labelFor(m, i, q, flats) }; });
    if (show.tonic !== undefined && !marks[show.tonic]) marks[show.tonic] = { color: 'var(--muted)', label: '1' };
    const all = Object.keys(marks).map(Number);
    const lo = Math.min(...all) - 5;
    const hi = Math.max(Math.max(...all) + 5, lo + 24);
    view = keyboard({ lo, hi, marks });
  }
  view.addEventListener('click', () => {
    audio.stopAll();
    q.show.chord ? audio.chord(notes, { inst: q.inst }) : audio.sequence(notes.map((n) => ({ notes: n, dur: 0.6 })), { inst: q.inst });
  });
  return h('div', { style: { marginTop: '6px' } }, view);
}

/**
 * Tap-to-answer on the instrument. Only for exercises that define q.fromInstrument(midi) → choice id.
 * Shows any reference notes (q.reference) and plays what you tap.
 */
export function answerInput(q, { onAnswer, leftHanded = false } = {}) {
  if (!q.fromInstrument) return null;
  const ref = q.reference || [];
  const tap = (midi) => {
    audio.note(midi, { inst: q.inst, dur: 0.9 });
    const id = q.fromInstrument(midi);
    if (id) onAnswer(id, midi);
  };
  let view;
  if (q.inst === 'guitar') {
    const marks = placeOnFretboard(ref).map((p) => ({ ...p, label: '●', color: 'var(--muted)' }));
    view = fretboard({ marks, leftHanded, onTap: tap, focusFret: marks[0]?.f ?? 3 });
  } else {
    const marks = {};
    ref.forEach((m) => { marks[m] = { color: 'var(--muted)', label: '●' }; });
    const [lo, hi] = audio.INSTRUMENTS.piano.range;
    view = keyboard({ lo, hi, marks, onTap: tap });
  }
  return h('div',
    h('div', { style: { textAlign: 'center', color: 'var(--muted)', fontSize: '13px', margin: '4px 0 6px' } }, q.instrumentPrompt || 'Tap your answer on the instrument'),
    view);
}
