# OpenSynthRack · Agent Composing & CLI Handbook

This guide is designed for AI agents and scriptable composers who want to understand OpenSynthRack in one pass, invent wild original racks in JSON, inspect the rendered audio mathematically, iterate until the sound is extraordinary, and export **Audacity-ready multi-track WAVs**.

For phrase writing, musical analysis and excerpts, see [Composition tools](#composition-tools).

## Find existing material

```sh
node opensynthrack.cjs library list --dir Music
node opensynthrack.cjs albums list --dir Music
node opensynthrack.cjs playlists list --dir Playlists
node opensynthrack.cjs instruments find --tags bowed,warm
node opensynthrack.cjs instruments inspect cedar-viola
node opensynthrack.cjs instruments new cedar-viola --out sketch.opensynthrack.json
node opensynthrack.cjs validate sketch.opensynthrack.json
```

The first three commands read files on disk, including nested folders. They do not read browser history or IndexedDB. Use the returned file path relative to the scanned directory for project commands. The browser can import an exported playlist after its music folders are available. See [collection formats](LISTEN.md), [instrument commands](INSTRUMENTS.md) and [dependency manifests](PROCEDURAL.md).

## 1. Fast CLI Quickstart

Run via `opensynthrack.bat` (uses Node on your PATH on Windows) or `node opensynthrack.cjs`:

```powershell
# 1. Inspect every module's exact sockets, knobs, ranges, and defaults as JSON
.\opensynthrack.bat schema --compact

# 2. Browse all 9 factory presets, 67 xNN musical examples, and 82 yNN basics
.\opensynthrack.bat list

# 3. Save a starter patch from a preset or example
.\opensynthrack.bat new --from "The Undertow" --out my-piece.opensynthrack.json

# 4. Validate a custom patch (checks types, ranges, cycles, orphans, and stems)
.\opensynthrack.bat validate my-piece.opensynthrack.json

# 5. Headlessly analyze 20 seconds of audio: RMS, peak, 3-band EQ, timeline, per-module levels
.\opensynthrack.bat inspect my-piece.opensynthrack.json --seconds 20

# 6. Render a stereo WAV OR an Audacity-ready multi-channel WAV (+ .tracks.txt)
.\opensynthrack.bat render my-piece.opensynthrack.json --out out.wav --seconds 60 --multitrack

# 7. Or split every voice into separate mono WAV files for DAW/Audacity mixing
.\opensynthrack.bat render my-piece.opensynthrack.json --stems-dir .\stems --seconds 60
```

You can also pass `-` to `validate`, `inspect`, or `render` to stream JSON directly over stdin, or pass `--state danger=0.85,health=0.2` to test adaptive game-state reactions.

---

## 2. How OpenSynthRack Patches Work (Machine Cheat Sheet)

An `.opensynthrack.json` file is plain UTF-8 JSON (`version: 2`) describing a directed acyclic graph (DAG) of modules and cables:

```json
{
  "version": 2,
  "name": "My weird piece",
  "seed": 418273,
  "bpm": 74,
  "swing": 0.06,
  "intensity": 0.5,
  "master": 0.8,
  "shelves": [{ "id": "s1", "name": "Voices" }],
  "modules": [
    { "id": "clk", "type": "clock", "shelf": "s1", "params": { "division": 1 } }
  ],
  "cables": [["clk.tick", "seq.clock"]],
  "macros": [{ "id": "flt", "key": "cutoff", "name": "Darkness" }]
}
```

### Signal Conventions
- **Port types must match:** `audio -> audio`, `cv -> cv`, `gate -> gate`, `music -> music`.
- **Fan-out is unlimited** (one output can drive many inputs); **fan-in is 1 cable per input**. Use `mix` to sum audio and `cvmix` (**Control blender**) to sum up to 4 CV cables!
- **No external feedback cycles** (DAG only; use `echo`, `shimmer`, `comb`, `phaser`, or `ladder` for bounded internal feedback).
- **Pitch CV math:** `0.0 V` = **MIDI 60 (C4, 261.63 Hz)**. One octave = `1.0 V`. One semitone = `1/12 V` (`0.083333...`).
- **Continuous vs. triggered voices:**
  - `osc`, `fm`, `table`, `supersaw`, `chord`, `harmony`, `noise`, and un-gated `granular` run continuously — shape them with `env -> vca.level` (or a filter) if you want separate notes.
  - `pluck`, `sampler`, and all 6 drums (`kick`, `snare`, `hat`, `openhat`, `tom`, `metal`) trigger cleanly on rising `gate` edges without needing a VCA.
- **Output ceiling:** All sinks (`output`, `pan`, `direct`) sum onto the master bus, which DC-blocks and soft-limits smoothly toward `0.78`. Aim for `rms` between `0.05` and `0.15` (`-26` to `-16 dBFS`) and `peak` under `0.60`.

---

## 3. Recipes for Getting Weird (and Coherent for Hours)

1. **Non-repeating polymetric loops:** Give two `seq` or `euclid` modules coprime lengths (`7`, `11`, `13`, `15` steps) and never wire `reset`. Pair them with `slow` LFOs at irrational periods (`0.0117 Hz` vs `0.0068 Hz`) plus `chaos` blended via `cvmix`.
2. **Structural call-and-response:** Route a `clock` into `prob` (**Probability gate**). Wire `prob.gate` to Voice A's sequencer/drum and `prob.skip` to Voice B — they will never step on each other and naturally converse across silence.
3. **Two-key binaural harmony & borrowed keys:** Place `harmony` (**Evolving chord**) with `rootA` and `rootB` a chromatic mediant apart (e.g. D2 `38` and F2 `41`, or C2 `36` and Ab2 `44`) and `binaural: 4.5` Hz. Keep `harmony.left` and `harmony.right` separated all the way to `output.left`/`output.right`! Patch `harmony.key` into a sequencer's `transpose` or a reversed `sampler.pitch` so upper voices automatically borrow the drone's shifting root.
4. **Ghostly timed dropouts:** Put `sampler` in `mode: 2` (Reverse) or `freeze` in `hold: 1`, then run it through `chop` (**Rhythm chopper**) synced to `clock.tick` before `echo` or `shimmer`.
5. **Turning noise into haunted strings:** Gate tiny 30 ms puffs of `noise` through `vca` into `comb` (**Comb resonator**) with `feedback: 0.91`, steering `comb.cv` from a `hold -> quant` pitch line!
6. **Metallic sci-fi timbre morphing:** Feed a `table` (Wavetable) into `ring.in` and a pitch-locked `fm` into `ring.carrier`, then run through `folder` (Wavefolder) modulated by `chaos.x` and tamed by `ladder` (Vintage ladder) + `tube` (Tube warmth).
7. **Autonomous song chapters:** Use `arrange` (**Scene arranger**) with 4–8 sections of unequal bar lengths (`7, 11, 9, 13`) and sparse Markov transition weights so the piece visits quiet valleys, tense surges, and unexpected returns over hours.

---

## 4. The Agent Compose → Inspect → Refine Loop

1. Write or generate a candidate `.opensynthrack.json`.
2. Run `node opensynthrack.cjs validate <file>` — fix any missing sockets, wrong port types, or disconnected orphans.
3. Run `node opensynthrack.cjs inspect <file> --seconds 30`:
   - Check `fault === false` and `silentSeconds === 0`.
   - Inspect `moduleLevels` — if a voice shows `silent: true` or `rms < 0.003`, check its `gate`, `vca.level`, or `mix` dial.
   - Check `bands` (`lowPct / midPct / highPct`) — if `highPct > 45%`, soften with `ladder` or `filter`; if `lowPct > 85%`, brighten overtones or raise upper melodies.
   - Check `timeline` — make sure energy breathes instead of flatlining.
4. Export an Audacity-ready multi-track WAV (`node opensynthrack.cjs render <file> --out take.wav --seconds 60 --multitrack`) so a human can open all stems directly in Audacity and polish in post!

## Composition tools

With Node installed, put this script beside [compose.cjs](../compose.cjs) and run it there. The result opens directly in PLAY.html.

```js
const {compose} = require('./compose.cjs')
const piece = compose({name: 'The tenant', tempo: 66, seed: 625714})
const question = piece.phrase('At the gate', {
  notes: ['D4', 'A4', 'F4', 'E4'],
  rhythm: [1.5, .5, .75, 1.25],
  velocity: [.94, .58, .78, .65],
  pause: 4
})
const piano = piece.instrument('preparedPiano', {
  name: 'Felt', params: {tail: 4.6, color: .55}
}).play(question)
piece.instrument('bowedString', {player: {touch: .92}}).respondTo(piano, {
  transform: ['invert', 'fragment'], delay: [.25, 1], shift: -12,
  probability: .84
})
piece.export('tenant.opensynthrack.json')
```

Notes also accept fractional MIDI numbers, chords such as `['D3', 'A3', 'F4']` inside the notes array and null rests. Rhythm, pause and delay use quarter-note beats. Response delays are measured from the end of the source page unless `after: false`. Each transformation operates on the preceding result. Available names are original, invert, reverse, augment, diminish, fragment, ending, mutation, ornament and reharmonize. Reharmonize fits a minor scale. Use a Harmonic center module for other scales.

The helper provides `shelf(name)`, `add(type, label, params, inputs, data)`, `wire(from, to)` and `pin(id, key, name)`. Add returns a module id. Inputs map destination jack names to source strings such as `m1.page`. Data accepts structured fields like pages and movements. Use `project()` to normalize a rack in memory. See [FORMAT.md](FORMAT.md) for limits.

```powershell
node opensynthrack.cjs schema --module conductor
node opensynthrack.cjs events x67 --minutes 2
node opensynthrack.cjs analyze x67 --minutes 60 --compact
node opensynthrack.cjs compare x59 x67 --seconds 90
node opensynthrack.cjs audition x65 --seeds 8 --seconds 15 --dir auditions
node opensynthrack.cjs render x67 --from 1789 --seconds 36 --out return.wav
node opensynthrack.cjs render x67 --from 45m --seconds 90 --stems-dir stems
node opensynthrack.cjs export-game x67 --out house.game.js
```

- **events** includes time, beat, voice, page name, pitches, sounding length and strength for up to 100,000 onsets. The players map identifies immediate Notes or Pitch destinations. A chord counts as one onset and several notes. Use `--state health=.18,enemies=3,boss=1` to set Function inputs.
- **analyze** and **events** use the same seeded control graph at 512 ticks per second, skipping audio modules. These are approximate scheduling tools. Audio-driven control, native-rate randomness and near-coincident edges can diverge. Use inspect and render for definitive audio. Section reports keep the first 5,000 arrivals. The event analysis horizon is up to 24 hours.
- **distinctPhrases** counts player-specific pitch and rhythm sequences before playback. **returns** lists the first 32 exact repeated four-bar groups of sounding events, with onsets rounded to 1/48 beat. Each signature table holds up to 16,384 entries. A low count of exact repeats can coexist with a very familiar tune. **similarSections** compares each movement with up to 32 past visits on the same director. It flags at least 85 percent overlap in the distribution of player, pitch and position within a bar, rounded to a sixteenth note. It reports up to 32 pairs. **longestOnsetGap** measures pauses between attacks, including the beginning and end. Sustained sounds may still be playing.
- **intervals** counts distances in semitones modulo 12 between overlapping notes. **closePitchOverlap** is the fraction closer than two semitones. **compare** also renders both scores and reports the difference between their quietest and loudest one-second RMS levels, silent seconds and broad spectral overlap. **bandOverlap** checks the first 16 dry sources four times per second for shared dominant bands. This suggests places to listen for masking. It cannot tell whether one instrument actually obscures another.
- **audition** writes stereo takes for 1–32 consecutive seeds beginning at the saved seed or `--seed`. **render --from** silently runs every sample up to the requested time, retaining effect tails and performance history. Use seconds or suffixes like 45m or 1h. Allow time for the preroll. Rendered clips can run from 0.1 to 180 seconds. Stem and multichannel PCM are limited to 512 MiB.
