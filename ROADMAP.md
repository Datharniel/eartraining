# Earmap — Roadmap

Each milestone ends with something usable. Tick boxes as you go.

## M0 — Foundations
*Goal: sound comes out of a phone, reliably.*

- [x] Repo, license, README
- [ ] GitHub Pages enabled (Settings → Pages → Deploy from branch → main / root)
- [x] App shell: `index.html`, dark theme matching Fretmap, mobile layout
- [x] Theory engine: notes, intervals, chords, keys — with unit tests
- [x] Audio engine: AudioContext, unlock on first tap, scheduled playback
- [x] Guitar and piano voices: play any note, interval or chord on either
- [x] Instrument switch (guitar / piano) saved in settings
- [x] Guitar chord shapes and piano voicings in the theory engine
- [x] Sound check screen to hear both instruments
- [x] PWA: manifest, icons, service worker, works offline

## M1 — Intervals (first playable)
*Goal: a real practice session on one exercise.*

- [x] Exercise contract + session runner (10/20/30 questions)
- [x] Intervals: ascending, descending, harmonic
- [x] Answer buttons, replay, "play the correct one", feedback sound
- [x] Results screen: score, time, what you missed
- [x] Settings: instrument, session length, custom interval sets + direction

## M2 — MVP
*Goal: something I'd use daily and share with a few students.*

- [x] Chord quality exercise (triads → 7ths)
- [x] Scale degree exercise with cadence / drone
- [x] Adaptive weighting + level unlocking
- [x] Attempt history in IndexedDB
- [x] Stats screen: accuracy per item, confusion matrix, streak
- [x] Song-reference hints for intervals
- [x] Export / import / reset progress
- [ ] Release v0.1 and test with 3–5 people

## M3 — Answer like a musician
- [x] Fretboard input for guitar (reuse Fretmap's fretboard rendering, tunings, left-handed)
- [x] Keyboard input for piano (1–3 octaves, scrollable)
- [x] Mixed mode: alternate guitar and piano sounds so the skill transfers
- [x] Mic input: play or sing single notes, graded with pitch detection
- [x] "Show me" after each answer: on the fretboard or on the keyboard

## M4 — Harmony & composition
- [x] Chord progressions with Roman numerals (major, minor, 7ths) with smooth piano voice leading
- [x] Melodic dictation (3–5 notes, major and minor), answer by degree or on the instrument
- [x] Chord inversions exercise; varied voicings (guitar shapes; piano close/open/two-hand)
- [x] Custom drills: build your own set of items

## M5 — Polish & reach
- [x] Daily goal + streak
- [ ] Reminders (needs push notifications; limited on iOS PWAs)
- [x] Export/import progress (JSON)
- [ ] Sampled sound packs: grand/upright piano, clean/distorted/nylon guitar
- [x] Accessibility: screen reader labels, colour-blind safe feedback, reduced motion
- [x] iPhone silent-switch fix, first-run tips, social preview image
- [ ] Portuguese translation
- [ ] Link Fretmap ↔ Earmap (open a chord/scale from one in the other)
- [ ] Decide on Capacitor wrapper for app stores

## Ideas parking lot
- Rhythm dictation
- Transcribe-a-riff mode with slowed-down audio
- Spaced repetition across days (FSRS)
- Shared theory module between Fretmap and Earmap (`dark-common`-style package)
