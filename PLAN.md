# Earmap — Plan

## 1. Goal

A mobile-first ear-training app that builds **usable relative pitch** for playing and composing, not party-trick absolute pitch. Every exercise should answer: *"would this help me figure out a song, or write the one in my head?"*

Who it's for: **guitar and piano** students (Musora-style learners), hobby songwriters, and me. Both instruments are first-class — neither is an afterthought.

### Guitar and piano

The user picks an instrument (and can switch any time). It drives:

| | Guitar | Piano |
|---|---|---|
| Sound | Plucked steel/nylon string | Acoustic piano |
| Default range | E2–E5 | C3–C6 (wider as you level up) |
| Chord voicings | Real guitar shapes (open, barre, power chords) | Close and open voicings, inversions, two hands |
| Answer input | Fretboard (tunings, left-handed, from Fretmap) | Keyboard (1–3 octaves, scrollable) |
| "Show me" after answering | Where it lies on the neck | Which keys |
| Mic input | Single notes | Single notes |

Training on *your* instrument's timbre matters: a major third on a piano and on a distorted guitar feel different at first. Later, a "mixed" mode alternates timbres so the skill transfers.

## 2. Principles

1. **Context first.** Most exercises start by establishing a key (drone or I–IV–V–I cadence). Isolated sounds come second.
2. **Adaptive, not random.** Spaced repetition: items you miss come back sooner; items you nail fade out.
3. **Answer like a musician.** Buttons for speed, but also fretboard, keyboard and microphone answers.
4. **Real timbres.** Guitar and piano sounds, never bare sine waves.
5. **Same DNA as Fretmap.** Static site, no build required to run, GitHub Pages, offline, no account, data in the browser, PolyForm Noncommercial.

## 3. Platform & stack

| Concern | Choice | Why |
|---|---|---|
| App type | Installable PWA | Works on iOS + Android from one codebase; matches Fretmap |
| Language | Vanilla JS (ES modules) | No toolchain; easy to share code with Fretmap |
| Audio | Web Audio API (+ sample player) | Precise scheduling, low latency |
| Guitar + piano sound | M0: synthesized in the browser (Karplus-Strong string for guitar, additive piano model). Later: optional sampled sound packs | Zero download, works offline from day one; samples add realism later |
| Pitch detection | YIN / autocorrelation on mic input | Already proven by Fretmap's tuner |
| Storage | localStorage → IndexedDB for history | Private, offline |
| Hosting | GitHub Pages | Free, same as Fretmap |
| Tests | Node built-in test runner for the theory engine | Zero dependencies |

Option for later: wrap with Capacitor for App Store / Play Store if a PWA isn't enough (mainly iOS audio quirks and discoverability).

## 4. Architecture

```
eartraining/
  index.html            app shell
  manifest.webmanifest  PWA install info
  sw.js                 offline cache
  src/
    theory/             pure functions, no DOM, no audio — shareable with Fretmap
      notes.js          note names, MIDI numbers, enharmonics
      intervals.js      interval names ↔ semitones
      chords.js         chord formulas, voicings
      keys.js           scales, diatonic chords, Roman numerals
    audio/
      engine.js         AudioContext, scheduler, unlock-on-tap (iOS)
      instruments.js    guitar + piano voices, play any MIDI note
      pitch.js          mic pitch detection
    trainer/
      exercises/        one module per exercise type (generate question, check answer)
      srs.js            spaced repetition / item weighting
      session.js        runs a set of questions, scoring, streaks
      stats.js          accuracy, confusion matrix, response time
    ui/
      screens/          home, exercise, results, stats, settings
      inputs/           buttons, fretboard, keyboard, mic
  tests/
```

### Exercise contract

Every exercise module exports the same shape, so new types plug in easily:

```js
{
  id: 'intervals',
  levels: [...],                 // ordered sets of items to unlock
  generate(level, rng) -> question   // what to play + correct answer
  play(question, audio)          // how to play it (incl. key context)
  answers(level) -> choices      // what the user can pick from
  check(question, answer) -> { correct, detail }
}
```

### Adaptive engine (v1)

- Each item (e.g. "m3 ascending") has a weight. Wrong → weight up, right → weight down (faster answer = bigger drop).
- Questions are drawn by weight.
- A level unlocks when the current set is ≥ 80% over the last 20–30 attempts.
- Later: proper SM-2/FSRS-style scheduling across days.

### Data kept per attempt

`{ exercise, item, answer, correct, ms, timestamp, key, inputMethod }` — enough for accuracy, confusion matrices ("you mix up m6/M6"), and progress over time.

## 5. Exercise design

| Exercise | What plays | You answer | Progression |
|---|---|---|---|
| Intervals | Two notes | Interval name | P5/P4/P8 → M3/m3 → seconds → sixths/sevenths → tritone; melodic ↑, ↓, harmonic |
| Chord quality | One chord | Quality | maj/min → +dim/aug → sus → 7ths (maj7, 7, m7, m7b5, dim7) |
| Scale degrees | Cadence, then a note | Degree 1–7 | 1/3/5 → full major scale → minor → chromatic |
| Progressions | Cadence, then 3–4 chords | Roman numerals | I/IV/V → +vi → +ii/iii → minor keys, borrowed chords |
| Melodic dictation | Short phrase | Notes on fretboard/keyboard | 3 notes stepwise → 5 notes with leaps |
| Sing/play back | A note or interval | Via microphone | Match pitch → sing the interval |

Composition tie-in: after each answer, a "hear it in a song" hint (e.g. "P4 up = *Here Comes the Bride*") and a "play it" button that shows it on a fretboard.

## 6. Risks & mitigations

| Risk | Mitigation |
|---|---|
| iOS Web Audio needs a user tap, can be muted by the silent switch | Unlock audio on first tap; explain silent-switch in settings |
| Audio timing jitter on cheap phones | Schedule with AudioContext time, not setTimeout |
| Synth sounds less real than samples | Good enough to train relative pitch; sampled packs are an M5 option, lazy-loaded |
| Mic pitch detection on chords | Only use mic for single notes |
| Scope creep | Ship the MVP (milestones 0–2) before anything else |

## 7. Success criteria for the MVP

- Installs on my phone and works offline
- I use it 10 minutes a day for two weeks without hitting a bug that stops a session
- Stats show measurable improvement on at least one exercise

## 8. Decisions taken during the first build (Dec 2026)

- **Synthesized sound, not samples.** The build environment had no access to sample libraries, and synthesis keeps the app tiny and offline from the first load. Every note is unit-tested for tuning. The piano's string stiffness (inharmonicity) is kept subtle because stronger values pulled the perceived pitch up to 20 cents sharp.
- **Key stays put for 4 questions** in scale degrees, so you hear a full cadence on a new key and just the tonic chord after that.
- **Microphone grading is octave-independent** (any octave of the target counts) and ignores input while the app's own sound is ringing.
- **Custom drills don't unlock levels**, so levels keep meaning something.
- **Multi-part answers** (progressions, melodies) score per chord/note for the adaptive engine, and per question for the session score.

## 9. Open questions for Daniel

- App name: the repo is `eartraining`, the app calls itself **Earmap** (to pair with Fretmap). Keep, or rename?
- Portuguese translation: worth doing next? Best done together so the wording is right.
- Sampled sounds: if you have (or record) guitar/piano samples you're happy to share, they can replace or complement the synths.
- Fretmap ↔ Earmap deep links need a small change in Fretmap too.
