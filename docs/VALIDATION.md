# OpenSynthRack validation

## OpenSynthRack 0.5.0

Run `node tools/test.cjs --full` and `python3 tests/launcher.py` with the source distribution. Each browser test launches a muted Chrome with a fresh offline profile. The optional Python launcher test runs on loopback.

- **Collection and playback.** The collection suite checks natural order, invalid files, seeded profiles, shuffled passes, pause, a bounded two-graph crossfade, single-graph transitions and end fades. The Listen browser test imports an album into IndexedDB, reloads it, changes modes, pauses, checks the actual worklet overlap, lets the timer end the set and confirms edits prevent replacement.
- **History and receipts.** Browser tests check time exclusions, preferences, JSON and CSV exports, opt-out, deletion and parent links after a new page load. A separate x67 smoke check exercised a saved performance with musical memory and an external input. Browser data may be evicted. Export important material.
- **Instruments and wiring.** Twenty instrument and ensemble definitions are round-tripped and auditioned. Additional browser tests cover locks, variants, insertion, control recall and long-distance patching, including narrow layouts. The [format audit](PROCEDURAL.md) documents the measured scope of the comparison between Node and Chrome.

A shortened session tests the scheduler. These checks do not certify an uninterrupted hour on every machine, precise timing in a suspended tab or mobile hardware performance.

## OpenSynthRack 0.4.0

Run `node tools/test.cjs --full` from the repository root for the Node and Chrome suites. Run `python3 tests/launcher.py` separately to verify the optional local server. See [Contributing](../CONTRIBUTING.md) for prerequisites and shorter test groups.

The Windows release checks used Node 25 and headless Chrome. All eight non-empty factory scores rendered byte-identical 48 kHz stereo excerpts in the browser. Rendering the two editable scores from the CLI reproduced the 120-second Bell Below and 180-second House Remembers recordings byte for byte. The listening room test plays four WAVs offline, checks layouts from 320 to 1440 pixels wide, opens the live scores and checks a legacy preference.

The launcher test starts a loopback server on an ephemeral port, checks the studio and all of its local assets, and verifies that the server declines requests for unrelated files. The recording tests use simulated input or folder handles where needed. No microphone, physical surround rig or long recording to a real disk was tested.

## Score and engine checks before the rename · 2026-12-22

The studio ran locally on Windows. Browser checks used the repository's isolated, muted, offline headless Chrome harness. No live microphone, external audio hardware, game process or GPU was needed.

- `node tests/studies.cjs` checked all 67 examples in both listening states over six seconds. `node tests/tutorial.cjs` reconstructed all 976 guided connections and exercised all 67 A/B controls, including the narrow layout. `node tests/example-guide.cjs --check` checked the written catalog.
- `node tests/beginner-rules.cjs` rendered 82 single-module comparisons in both states and checked 94 glossary entries. `node tests/score-ui.cjs` exercised all 13 composition challenges, four accompaniments, the 51-cable Bell Below handoff, chord editing, undo, preset and snapshot restoration, invalid rules, memory promotion, a Catch WAV download, variation recall and a bookmark return.
- `node tests/composition.cjs` checked the authoring helper, transformed note timing, custom tuning, memory collection, frequency and tension measurements, state formulas, x67 game playback, seeded return and audio excerpt alignment. A simulated worklet port replayed a dial and graph edit and matched the reference stereo samples after the startup fade. This test uses a short bookmark. It does not establish the cost of a long live restore.
- Additional Node suites were bank, sources, patterns, effects, spatial, project, soak, studies, v3-features, cartridge and cli-and-multitrack. Additional browser suites were studio, integration, edit, tutorial, workshops, beginner-ui and v3-ui. The cartridge suite runs each of the 82 basic patches in isolation for 512 frames. The full basic comparisons use four seconds of studio audio per state.
- `node opensynthrack.cjs analyze x67 --minutes 60` simulated 5,766 notes, 1,384 player page arrivals, 216 distinct player-specific pitch and rhythm patterns and 133 movement visits. The four-note visitor entered at 30 minutes. The simulation skips audio and operates at 512 Hz. These numbers describe the seed and its musical events. They cannot predict whether a listener will grow tired of the music.
- A 180-second, 48 kHz stereo render from the saved project matched the x67 WAV byte for byte. `node opensynthrack.cjs render x67 --from 1789 --seconds 36 --out return.wav` ran the full synthesis through the half-hour return. Short excerpts of both WAVs were auditioned. No uninterrupted hour of live listening, physical surround test or on-device mobile test was performed.
