// One practice run: picks questions adaptively, checks answers, records progress.
import { pickItem } from './srs.js';
import { exState, record } from './progress.js';
import { addAttempt } from './history.js';
import { pickInstrument } from './playback.js';

export class Session {
  constructor(ex, level, { length = 20, rng = Math.random } = {}) {
    this.ex = ex;
    this.level = level;
    this.length = length;
    this.rng = rng;
    this.index = -1;
    this.results = [];
    this.lastItem = null;
    this.unlocked = null;
    this.q = null;
  }

  get done() {
    return this.index >= this.length - 1 && this.q?.finished;
  }

  next() {
    this.index++;
    const lv = this.ex.levels[this.level];
    const weights = exState(this.ex.id).weights;
    const item = this.ex.pickItem
      ? this.ex.pickItem(this.level, weights, this.lastItem, this.rng)
      : pickItem(lv.items, weights, this.lastItem, this.rng);
    this.lastItem = item;
    const inst = pickInstrument(this.rng);
    const q = this.ex.makeQuestion(item, { level: this.level, inst, rng: this.rng, weights });
    q.part = 0;
    q.given = [];
    q.finished = false;
    q.shownAt = performance.now();
    q.partStart = q.shownAt;
    this.q = q;
    return q;
  }

  /** Answer the current part. Returns { correct, expected, finished, allCorrect }. */
  answer(choiceId) {
    const q = this.q;
    if (!q || q.finished) return null;
    const part = q.parts[q.part];
    const correct = choiceId === part.answer;
    const ms = Math.round(performance.now() - q.partStart);
    q.given.push({ choice: choiceId, correct, ms });
    const { unlockedNow } = record(this.ex.id, { level: this.level, item: part.item, correct, ms }, this.ex.levels.length);
    if (unlockedNow !== null) this.unlocked = unlockedNow;
    addAttempt({ ex: this.ex.id, level: this.level, item: part.item, answer: choiceId, correct, ms, inst: q.inst });
    q.part++;
    q.partStart = performance.now();
    if (q.part >= q.parts.length) {
      q.finished = true;
      const allCorrect = q.given.every((g) => g.correct);
      this.results.push({ q, allCorrect, ms: q.given.reduce((a, g) => a + g.ms, 0) });
    }
    return { correct, expected: part.answer, finished: q.finished, allCorrect: q.finished && q.given.every((g) => g.correct) };
  }

  summary() {
    const n = this.results.length;
    const right = this.results.filter((r) => r.allCorrect).length;
    const avgMs = n ? Math.round(this.results.reduce((a, r) => a + r.ms, 0) / n) : 0;
    return { n, right, accuracy: n ? Math.round((100 * right) / n) : 0, avgMs, unlocked: this.unlocked };
  }
}
