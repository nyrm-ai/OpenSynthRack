# A portable procedural music score

A saved project describes how to perform a piece. A recording preserves one particular take. A performance receipt connects a moment in a take to the score, settings and decisions that produced it.

This document describes the v2 score contract implemented by OpenSynthRack 0.5. The [file format guide](FORMAT.md) covers individual fields and examples. The [integration guide](INTEGRATION.md) lists the scripts needed to run the synthesizer without the editor.

## Check a file and declare its dependencies

From the source distribution, run the following with Node.js 22 or newer.

```sh
node opensynthrack.cjs validate "compositions/The Bell Below.opensynthrack.json"
node tools/manifest.cjs "compositions/The Bell Below.opensynthrack.json"
node tools/manifest.cjs "compositions/The Bell Below.opensynthrack.json" > bell.manifest.json
```

The optional manifest also accepts an `.opensynthrack.instrument.json` file. Keep the original file alongside its manifest. A manifest cannot replace the score, the runtime or permission to share a sample.

| Manifest v1 field | Interpretation |
| --- | --- |
| `fileBytes`, `fileSha256` | Original file bytes, including formatting |
| `formatVersion`, `kind` | Stored graph format after import and normalization, project or subrack |
| `normalizedBytes`, `gzipBytes`, `normalizedSha256` | Compact UTF-8 output of `Project.stringify`, gzip level 9 size and digest of the uncompressed compact bytes |
| `runtime.version`, `runtime.dspBytes`, `runtime.dspSha256` | Package version and fingerprint of the serialized signal processing code from `engineSource()` |
| `runtime.moduleTypes`, `modules` | Required module types, instance identifiers and structured score versions in project order |
| `embedded` | Owning module, encoding, sample rate, channel count, decoded and base64 sizes, and digest of the decoded sample bytes |
| `external` | Empty in v2. Imported sounds live inside the score. Album art, recordings and the containing playlist are separate documents |

The normalized digest includes display names and layout flags. It can change while the music stays identical. Preserve the original file digest for archival identity. Matching DSP fingerprints describe the processing code, including source formatting. They do not identify every host script, operating system, floating-point implementation or device setting. Archive the complete runtime release with important performances.

## Version boundaries

The [JSON Schema](score-v2.schema.json) describes the structural envelope of projects and instrument bundles using draft 2020-12. The schema is included for external editors. OpenSynthRack performs no network lookup for it. Validate data with `Project.parse(text, Library)` before replacing any current patch. This also checks graph relationships, module control limits, valid PCM padding, aggregate budgets and the grammar of function expressions. A schema alone cannot check these rules.

- **Project v2** stores ordered modules, directed cables, performance defaults and optional profiles. Each instance has a unique case-sensitive `id`. Each `type` names an entry in the engine's registry. Keep IDs stable when renaming panels. Changing an ID can change both the wiring and the generated music.
- **Instrument v2** uses `kind` equal to `subrack` and at least one module on a virtual main shelf. A v1 `instrument` metadata object may add an ID, instrument or ensemble classification, family, role, tags, suggested MIDI range, audition phrase, level, articulation, description and author. Insertion clones the graph with fresh IDs. A saved composition contains its own copy.
- **Structured module data v1** applies to `book`, `center`, `progress`, `tension`, `conductor` and `formula`. Omitting `schema` selects 1. The command `node opensynthrack.cjs schema` supplies per-type controls and jacks.
- **Optional profiles** named `canonical`, `living` and `unbound` can declare an integer seed and two-element ranges for tempo (`bpm`), swing and intensity. Use equal endpoints for canonical settings. Store the actual resolved values and seed in any record of a performance. A profile name by itself cannot recover a particular draw.

The runtime migrates supported classic v1 projects on load. Keep the source file, as migration can change timbre and timing. Unknown project versions, module types, structured score versions, instrument metadata versions, controls and unsupported cables fail validation. The writer selects known fields. Preserve any external annotations independently. Future incompatible changes need an explicit migration or a new version. An older studio can silently omit optional metadata that it predates.

### Musical data and presentation

Carry module IDs, types and order, knobs, bypass flags, pages, note rows, scene and conductor data, samples, cable order, tempo, seed, intensity, swing and gain into a faithful performance. Module names, descriptions, display shelves, panel folding, lesson codes and macro captions support the editor. Macros are references to the same underlying controls. A renderer can ignore the captions while preserving their targets for automation. Preserve all ordered arrays even if a display groups modules differently. Device layout, playhead, musical memory, local history and live inputs sit outside the static score.

### Bounds

Validate a maximum of 20,000,000 UTF-8 bytes, 256 modules, 64 shelves, 4,096 cables and 2,048 macros. Each PCM asset is mono signed 16-bit little-endian at 48,000 Hz. A clip may hold 30 seconds and all clips together may hold 120 seconds, including copies. A phrasebook has up to 32 pages of 64 steps, with up to six simultaneous pitches per step. Use the [full limits](FORMAT.md) and actual module validators when ingesting a file. Allocation limits cannot guarantee that a particular device meets its audio deadline.

## How the reference player advances

1. Validate every cable from a declared output to one matching input. Audio, CV, gate and Music are separate signal types. An input has at most one source. Reject cycles even in disconnected parts of the rack.
2. Start depth-first visits in module array order. Visit upstream dependencies in incoming cable order. Append the current ID after all its sources. This makes the producer's value available to a consumer in the same sample.
3. Begin with the unsigned 32-bit score seed. For each character in an instance ID, replace `seed` with `Math.imul(seed ^ characterCode, 16777619) >>> 0`. Give the module `seed || 1`. For example, Beginner Rack has seed 4621. Its `notes` module receives 1324724130 and `tone` receives 3531601737.
4. On each sample, clear the channel bus, update parameter glides on the eight-frame grid and visit the sorted nodes. Set the context from the current frame and beat. A Music cable lends its message for one sample. Copy any retained data. A bypassed module passes the first input matching each output type, or zero if none matches.
5. At the end of that sample add `bpm / (60 * sampleRate)` to the beat and increment the frame. A bar contains four quarter-note beats. The clock delays alternating grid edges by swing. A new page at the phrase player replaces the current phrase, and its first step can sound on that same frame. Finish the output with master smoothing, DC removal and the bounded transfer function in `core/host.js`.

Randomness belongs to the modules. The reference engine uses Mulberry32 in patterns and the chopper, a signed xorshift stream in sources, and a 32-bit linear congruential update with multiplier 1664525 and increment 1013904223 in music and acoustic modules. The output ranges, secondary streams and number of draws differ by module. Preserve the actual factory implementations for playback. Replacing these streams with one global random generator changes the score.

The transport applies messages in arrival order at audio processing boundaries. Rebuild a performance from its initial graph, initial external state, resolved seed and settings, sample rate, layout, and ordered frame-stamped edits. A live rewiring may reuse oscillator and memory state. Loading the edited final graph from scratch skips that history. The wall clock is insufficient to recover it.

## Measured comparison

```sh
node tools/benchmark.cjs --seconds 15 --chrome
```

This run used OpenSynthRack 0.5.0 on Windows x64, Node 25.5.0 and offline headless Chrome 159. Remove `--chrome` to measure only Node. The command prints a JSON report with individual module requirements, timings and hashes. All four pieces use the same JavaScript DSP implementation. At measurement it serialized to 157,102 UTF-8 bytes, with SHA-256 `13f1ca60edeee2f9daad82cfb35e15f66410c3a36cef0f55be918520e740de08`. That size excludes the loader, speaker setup, validation, interface and host environment.

| Fixture | Modules | JSON bytes | Gzip bytes | PCM bytes inside | CPU ms per audio second | Sampled RSS MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Beginner Rack | 8 | 2,030 | 774 | 0 | 39.5 | 60.1 |
| x13 with a generated sample | 13 | 131,004 | 82,770 | 96,000 | 67.7 | 61.9 |
| The Undertow | 32 | 8,457 | 2,419 | 0 | 319.8 | 63.2 |
| x67 · The House Remembers | 44 | 11,213 | 3,159 | 0 | 290.6 | 73.4 |

External audio was zero bytes in all four cases. For x13 only, the benchmark replaces the built-in bell with a one-second synthetic decaying sine wave. Its 96,000 raw bytes occupy 128,000 bytes in base64 inside the JSON total. The factory lesson remains unchanged.

Each fixture used a fresh Node process, a two-second warmup and a fresh graph for 15 seconds of accelerated stereo playback at 48 kHz in 128-frame blocks. CPU is process user plus system time, including supporting threads, divided by generated audio duration. RSS is the largest resident process size sampled at the start and at one-second audio intervals, including Node, loaded modules and warmup allocations. These are individual measurements on one machine. Browser scheduling, overlapping scores, garbage collection, hardware and active voices can affect practical headroom.

For comparison, an ordinary stereo PCM16 WAV at the same rate uses `44 + 192000 × seconds` bytes.

| Duration | Calculated WAV bytes |
| --- | ---: |
| 15 seconds | 2,880,044 |
| 3 minutes | 34,560,044 |
| 10 minutes | 115,200,044 |
| 1 hour | 691,200,044 |

The longer figures are size calculations. The benchmark does not allocate hour-long audio buffers.

### What reproduced

The same two-second openings were rendered twice in Node and once in Chrome with the offline encoder. All four WAVs matched byte for byte, including all 192,000 interleaved PCM16 samples per opening. The observed phrase-player and sequencer note tuples also matched in order, including module ID, frame, pitches and velocity. Their counts in table order were 4, 5, 1 and 3. These observations cover those event sources only.

Exact stored audio, deterministic note reconstruction and a similar-sounding performance are different results. A short byte match between two V8 hosts says little about a one-hour performance with edits on another platform. Capture a recording when exact audio matters. Missing input history, a changed sample rate, unavailable dependencies or a different engine may limit a receipt to approximate playback.

## Candidates for future verification

| Candidate | Property to establish |
| --- | --- |
| Graph validation and scheduling | Acceptance implies a unique driver per input and every dependency preceding its consumer. Reordering the editor view leaves the graph intact. |
| Subrack insertion | Fresh IDs are injective, internal endpoints are preserved and previous cables are unchanged. |
| PCM conversion | Accepted byte counts fit the stated budgets and every signed 16-bit sample round-trips. |
| Random streams and timing | A fixed seed and decision sequence yield the same states. Same-frame events follow the specified order. |
| Expression evaluator | Accepted programs have bounded instruction, register and stack use. |
| Receipt replay | Replaying all supported messages at the same frames yields the same observable event trace under the same runtime assumptions. |

These are proposed properties. No proof assistant or formal verification step is part of this release.
