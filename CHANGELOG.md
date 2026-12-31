# Changelog

## Unreleased
- Intervals: after you answer, play a short tune that contains the interval, on the same notes as the question. Songs that can't be included link to YouTube instead
- Fix: The Entertainer's minor 6th is between its 3rd and 4th notes, not the 2nd and 3rd
- Credits: the guitar recordings are CC BY 3.0 (they were listed as MIT), and the app's licence says it does not cover the recordings

## 0.7.0 — tutorials and an exercise review
- "How it works" tutorial for every exercise: 3–4 short steps with playable examples that light up the matching answer buttons. Opens automatically the first time; reopen it from the exercise page
- Fix: melodic dictation level 1 always had 2 as the first answer (now uses 1, 2 and 3 with small leaps) and its prompt was confusing
- Fix: piano two-hand voicings could put the bass too low (below C2)
- New automated review: thousands of generated questions per exercise, level and instrument are checked against their answers
- Readable text on light accent colours (scale degrees)

## 0.6.2
- Updates show up the next time you open the app (no more stale offline copy)

## 0.6.1
- After any answer, the app waits for you to tap Next, so you have time to study the chord on the fretboard or keyboard (auto-advance is now an opt-in setting)
- Next is a clear accent-coloured button; the answer panel scrolls into view

## 0.6.0 — real instruments, livelier look
- Real recorded sounds: Salamander Grand Piano and University of Iowa acoustic guitar, each note pitch-corrected and loudness-matched (synth voices remain as a fallback)
- Tap a level to start it straight away
- Custom practice moved to its own page
- New look: coloured exercise cards, a listening "stage" with animated play button and sound bars, answer buttons that fill the row evenly, coloured right/wrong feedback

## 0.5.0 — polish
- Daily goal and day streak on the home screen
- First-run welcome tips
- iPhone: sound plays even with the silent switch on
- Right/wrong answers marked with ✓/✗ (not colour alone), screen-reader labels, reduced-motion support
- Social preview image and README

## 0.4.0 — M4: harmony and composition
- Progressions: Roman numerals in major, minor and with 7th chords; smooth piano voice leading; "bass line" helper
- Melodic dictation: 3–5 note phrases in major and minor
- Inversions: which chord tone is in the bass
- Custom drills for progressions
- Better fretboard placement for melodies (one hand position)

## 0.3.0 — M3: answer like a musician
- Fretboard (guitar) and keyboard (piano) drawn after every answer
- Answer by tapping the fretboard or keyboard (intervals, scale degrees, melodies)
- Mixed mode: alternate guitar and piano sounds
- Sing or play it: microphone pitch grading, octave-independent, ignores the app's own sound

## 0.2.0 — M2: MVP
- Chord quality and scale degree exercises
- Adaptive weighting, level unlocking at 80% over 20 answers
- Answer history (IndexedDB), stats screen, export/import/reset

## 0.1.0 — M1: intervals
- Interval trainer with 8 levels, custom sets, results screen, song hints, "hear your answer"

## 0.0.1 — M0: foundations
- Theory engine, guitar and piano synthesis (tested for tuning), sound check, installable offline PWA
