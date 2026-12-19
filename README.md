# Earmap

**Ear training for guitar and piano.** Hear it, name it, play it.

> Status: planning. Nothing to try yet — see [PLAN.md](PLAN.md) and [ROADMAP.md](ROADMAP.md).

Earmap is a companion to [Fretmap](https://github.com/Datharniel/fretmap), built for guitar and piano players alike. Pick your instrument and everything follows it: the sound you hear, the range, how chords are voiced, and whether you answer on a fretboard or a keyboard. It plays you notes, intervals, chords and progressions and challenges you to recognise them, then adapts to what you get wrong. The goal is relative pitch you can use: hearing a song and knowing what's going on, and writing what you hear in your head.

Free, runs in the browser, installs on your phone like an app. No account.

## Planned exercises

- **Intervals**: melodic up, melodic down and harmonic
- **Chord quality**: triads, then seventh chords
- **Scale degrees**: hear a cadence, then name the note's place in the key
- **Progressions**: name chords by Roman numeral
- **Melodic dictation**: hear a short phrase, play it back on the fretboard or the piano keyboard
- **Sing or play it**: answer through the microphone

## License

Made by Daniel Andrade ([Datharniel](https://github.com/Datharniel)). Free for personal and non-commercial use under the [PolyForm Noncommercial License 1.0.0](LICENSE).

Required Notice: Copyright 2026 Daniel Andrade (Datharniel) (https://github.com/Datharniel/eartraining)

## Development

No build step. Serve the folder and open it:

```sh
npm run serve        # http://localhost:8080
npm test             # theory + audio tests (Node 20+)
npm run sw           # refresh the offline cache list before a release
```

Code layout: `src/theory` (pure music theory), `src/audio` (synthesis, Web Audio, pitch detection), `src/trainer` (exercises, adaptive engine, progress), `src/ui` (screens). See [PLAN.md](PLAN.md).
