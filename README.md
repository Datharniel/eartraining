# Earmap

**Ear training for guitar and piano.** Hear it, name it, play it.

👉 **Open the app: [datharniel.github.io/eartraining](https://datharniel.github.io/eartraining/)**

Free, runs in the browser, installs on your phone like an app, works offline. No account.

![Earmap on a phone](preview.png)

Earmap is a companion to [Fretmap](https://github.com/Datharniel/fretmap), built for guitar and piano players alike. Pick your instrument and everything follows it: the sound you hear, the range, how chords are voiced (real guitar shapes, or piano voicings with smooth voice leading), and whether you answer on a fretboard or a keyboard. Mixed mode alternates the two so the skill transfers.

## Exercises

- **Intervals**: up, down or together, 8 levels from 4ths and 5ths to every interval
- **Chord quality**: major/minor up to 7ths, sus, 6ths and 9ths
- **Scale degrees**: hear the key, then place the note (functional ear training), with resolution to the tonic
- **Inversions**: which chord tone is in the bass
- **Progressions**: name chords 2–4 by Roman numeral, in major and minor keys and with 7th chords
- **Melodic dictation**: short phrases starting on 1, answered by degree or tapped on the instrument
- **Sing or play it**: the microphone grades your pitch live — sing, or play your real guitar or piano

## How it helps you learn

- **Adaptive**: what you miss comes back more often; what you nail fades out
- **Levels**: get 80% over your last 20 answers to unlock the next one (or unlock everything)
- **Custom drills**: pick exactly which intervals, chords, degrees or numerals to practise
- **Learn from mistakes**: hear your wrong answer next to the right one, song hints for intervals, "how it feels" tips for chords and degrees
- **Show me**: every answer is drawn on the fretboard or keyboard
- **Stats**: weakest answers first, your most common mix-ups, guitar vs piano accuracy, a 14-day chart, daily goal and streak

## Sounds

Real recordings, pitch-corrected note by note: the **Salamander Grand Piano** by Alexander Holm (CC-BY 3.0) and **acoustic guitar** samples from the University of Iowa Electronic Music Studios, edited by Nicholaus P. Brosowsky (CC BY 3.0). See [sounds/CREDITS.md](sounds/CREDITS.md).

## Privacy

Everything runs in your browser. The microphone is only used in "Sing or play it", only while that screen is open, and nothing is recorded or sent anywhere. Progress is stored on your device; you can export it as a backup from Settings → Your data.

## Development

No build step and no dependencies. Serve the folder and open it:

```sh
npm run serve        # http://localhost:8080
npm test             # theory, audio-tuning and trainer tests (Node 20+)
npm run sw           # refresh the offline cache list before a release
```

| Folder | What's in it |
|---|---|
| `src/theory` | Notes, intervals, chords (guitar shape finder, piano voicings), keys — pure functions |
| `src/audio` | Sample playback with per-note tuning, synth fallback (Karplus-Strong guitar, additive piano), Web Audio engine, YIN pitch detection, microphone |
| `sounds` | Recorded piano and guitar notes plus `manifest.json` (tuning, onset, loudness) |
| `src/trainer` | Exercises, sessions, adaptive weighting, progress, history, stats |
| `src/ui` | Screens, router, fretboard and keyboard views |

Every note the synths produce is tested to be in tune (guitar within 2 cents, piano within 6). See [PLAN.md](PLAN.md), [ROADMAP.md](ROADMAP.md) and [CHANGELOG.md](CHANGELOG.md).

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/Datharniel/eartraining/issues/new).

## License

Made by Daniel Andrade ([Datharniel](https://github.com/Datharniel)). Free for personal and non-commercial use under the [PolyForm Noncommercial License 1.0.0](LICENSE).

That licence does not apply to the recordings in `sounds/`, which are by others and stay under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) ([credits](sounds/CREDITS.md)).

Required Notice: Copyright 2026 Daniel Andrade (Datharniel) (https://github.com/Datharniel/eartraining)
