# OpenSynthRack project files

A project stores the instrument, the notes and the wiring in one UTF-8 `.opensynthrack.json` file. It can also carry the audio you import. Keep an exported copy if you want to move a piece to a different browser or machine. A file containing samples also shares those sounds with anyone who receives it.

Projects based on a numbered example or single-module basic demo may also have a top-level `study` value such as `"x36"` or `"y01"`. This optional string consists of a lowercase `x` (musical example) or `y` (single-module basic demo) and two digits. It links the project to local explanatory text, a control and a featured cable. Unknown numbers open as ordinary projects. No guide code or external links come from the project file. The graph and all parameters are stored in full, including an A/B change if you save while listening to it.

Read the [procedural music specification and benchmark](PROCEDURAL.md) for schema, runtime dependencies, execution order and reproducibility. See the [album and playlist guide](LISTEN.md) for optional playback profiles, the [instrument guide](INSTRUMENTS.md) for optional bundle metadata and [history](HISTORY.md) for performance receipts.

## Importing a Stillwell project

OpenSynthRack keeps the version 2 project format. Open accepts older .stillwell.json files and instrument bundles without renaming them. Save writes a fresh copy with the new extension. Browser recovery and saved module settings can only carry over if the same origin still has the old data. Save important projects to files before moving the studio.

## A playable example

This v2 project plays eight steps at 84 BPM. The oscillator follows the pitch row. The envelope opens the amplifier on each gate. The final cable feeds the left input of a stereo output, which centers a single input. The macro named Brightness edits the same control as Colour on the oscillator.

```json
{
  "version": 2,
  "name": "Small hours",
  "bpm": 84,
  "master": 0.35,
  "modules": [
    { "id": "pulse", "type": "clock", "params": { "division": 1 } },
    { "id": "line", "type": "seq", "params": { "length": 8 },
      "steps": [48, null, 55, 58, null, 55, 63, null, null, null, null, null, null, null, null, null] },
    { "id": "voice", "type": "osc", "params": { "wave": 1, "color": 0.35 } },
    { "id": "shape", "type": "env", "params": { "release": 0.5 } },
    { "id": "amp", "type": "vca" },
    { "id": "front", "type": "output" }
  ],
  "cables": [
    ["pulse.tick", "line.clock"],
    ["line.pitch", "voice.pitch"],
    ["line.gate", "shape.gate"],
    ["voice.out", "amp.in"],
    ["shape.out", "amp.level"],
    ["amp.out", "front.left"]
  ],
  "macros": [{ "id": "voice", "key": "color", "name": "Brightness" }]
}
```

Omitted controls and rows inherit the module defaults. Saving through `Project.stringify` writes those values explicitly, so the example above and its expanded version play with the same settings.

## Data rules

| Project field | Meaning and range |
| --- | --- |
| `version` | Required integer 2 for a new project. Classic v1 input is converted on load. |
| `name`, `description` | Defaults to Untitled and an empty description. Names contain 1–96 characters and cannot be blank or contain ASCII control characters. Descriptions allow up to 1,000 characters. |
| `seed` | Integer 1–4,294,967,295, default 1. The host combines the seed and module ID for reproducible random choices. |
| `bpm`, `swing` | 40–200 beats per minute and 0–0.48 swing. Defaults are 90 and 0. |
| `intensity`, `master` | Both range from 0 to 1. Defaults are 0.5 and 0.55. Through the arranger’s Follow control, intensity changes level, density, colour and how many gates pass. The seed and weights choose sections. Master scales output. |
| `shelves` | An ordered array of 1–64 objects with `id` and `name`. The default is one shelf named Main with ID `main`. |
| `modules` | Up to 256 modules in panel order. Each belongs to one shelf, defaulting to the first. |
| `cables` | Up to 4,096 pairs of strings. Each pair goes from `moduleId.output` to `moduleId.input`. |
| `macros` | Up to 2,048 shortcuts to existing module controls. Each has the module `id`, control `key` and display `name`. Each target can appear once. |

The last three arrays default to empty. A silent or partly wired project is valid. An empty rack can be created with `Project.normalize({version:2}, Library)`.

IDs are case sensitive. Use 1–64 ASCII letters, digits or underscores, starting with a letter or underscore. Names inherited from `Object.prototype`, including `constructor` and `__proto__`, are reserved. A module ID must be unique across the rack. Shelf IDs are unique within their own list. Display names can repeat.

### Module fields

Each module needs an `id` and a registered `type`. Optional fields are `name`, `shelf`, `params`, `bypass` and `collapsed`. The two flags default to false. Knobs in `params` are finite numbers in the ranges defined by the module library. Options use zero-based indices. Integer controls and options require whole numbers. Continuous controls keep their precision. The validator rejects unknown control keys.

- **Sequencer** (`seq`) stores exactly 16 entries in each of `steps`, `chance` and `accents`. A step is a MIDI note from 0 to 127 or `null` for a rest. Chance and accent values range from 0 to 1. Shortening the active length leaves the extra steps intact.
- **Arranger** (`arrange`) stores 1–8 entries in `scenes`. Each scene has a name, integer `bars` from 1 to 256, `level`, `density` and `color` from 0 to 1, integer `transpose` from −24 to 24 semitones, and `weights`. Give every possible destination one weight from 0 to 100 in scene order. Values need not sum to 100. All zeros advance to the next section in order.
- **Sampler and granular modules** (`sampler`, `granular`) can carry `pcm` and `sampleName`. Without them the module uses its built-in sound. The name can contain up to 255 characters. Remove both fields to clear an import.

Only like signals connect. Audio feeds audio, CV feeds CV, gates feed gates and Music feeds Music. One output can feed many inputs. Each input accepts one cable. All external cycles, including self-connections, are rejected. Use a module with built-in feedback for controlled repeats. Processing order follows dependencies even when panels move between shelves.

### Embedded audio

Store standard padded base64 of raw mono, 48,000 Hz, signed 16-bit little-endian samples in `pcm`. Omit file headers, data URL prefixes and whitespace. Limits are 30 seconds per clip, 120 seconds across the project and 20,000,000 bytes per JSON file. Reusing the same sample in several modules counts each copy. These bounds limit storage and decoding work. A particular device may run out of audio processing time with fewer modules.

`Project.encode(input)` accepts a mono `Int16Array` or a normalized `Float32Array` already at 48 kHz. It clamps float samples to the PCM16 range. `Project.decode(pcm)` returns a new `Int16Array`. The audio host uses this array as `m.sample` in its processing copy. Save the editable project with its original `m.pcm` string.

## Reusable subracks

A `.opensynthrack.instrument.json` subrack has `version: 2`, `kind: "subrack"`, a name, modules, internal cables and macros. Extraction preserves knob values, notes, scene data, embedded samples and panel flags. Connections crossing the selection boundary stay in the original project. Insertion places the copy on one destination shelf and gives each module a fresh ID. Its internal cables and macros point to the new modules. Connect the new rack to the rest of the project after insertion. Fresh IDs can change the random sequences.

For example, with the project above already loaded in `p`, copy its oscillator, envelope and amplifier using the following calls.

```js
const saved = Project.extract(p, ["voice", "shape", "amp"], "Triangle voice")
const data = Project.stringify(saved, Library)
const again = Project.parse(data, Library)
const copies = Project.insert(p, again, Library, p.shelves[0].id)
```

The copy keeps the Brightness macro. It needs a pitch, a gate and a route from its amplifier to a mixer or output.

## API for hosts

`core/project.js` defines `Project` as a classic script. The same module definitions used by the live host form `Library`. The data API does not open a device or start playback.

| Call | Result |
| --- | --- |
| `Project.normalize(raw, lib)` | A detached, validated v2 project including defaults. Converts classic v1 data. |
| `Project.order(p, lib)` | Module IDs in processing order. Verifies every cable, including isolated branches. |
| `Project.add(p, lib, type, shelfId)` | Appends and returns a new module with its own default arrays. |
| `Project.extract(p, ids, name, macros)` | A detached subrack. Omit macros to keep matching project bindings. Pass an empty array to omit all bindings. |
| `Project.bundle(raw, lib)` | A validated, detached subrack on a virtual main shelf. |
| `Project.insert(p, bundle, lib, shelfId)` | Appends a validated copy and returns the new modules. Checks combined limits before appending. |
| `Project.stringify(raw, lib)`, `Project.parse(text, lib)` | Validate and write or read either kind of JSON. Check `kind` to distinguish a subrack from a project. |

Use normalized editable projects for add, extract and insert. The destination defaults to the first shelf. Invalid data throws an error. Load into a temporary variable before replacing the active project. The serializer selects known data fields. Running audio buffers, current bar, playback position, mute state, undo history and hardware speaker settings stay local to the host.

## Classic patches

The v1 importer uses the old fixed panel layout and checks its knob ranges, notes and jacks. It splits the clock's modulation into two LFOs, maps the chord swell and mixer channels to the new jacks, converts the pedal switch to bypass, and expands the old echo-to-output link into a stereo pair. A direct mono path uses the left input.

The written pitches, timing controls and wiring carry over. The old engine's hidden Wander octave jumps and velocity changes are omitted. Oscillators, envelopes, effects and output gain can sound different in v2. Keep the original v1 file for playback with the classic engine. Saving a migrated project writes v2.

Run `node tests/project.cjs` from the project root to check factory round trips, malformed graphs, remapped subracks, sample encoding, size bounds and one second of offline audio from each migrated classic preset.

## Score data in 04

The outer project stays at version 2. Old projects need no conversion. Modules with structured score data carry `schema: 1`. An omitted schema on those modules selects 1. Unknown score versions are rejected. Earlier studios cannot open racks containing unknown module types. The CLI's `schema` command shows each new field and its default.

| Type | Field | Contents |
| --- | --- | --- |
| book | pages | 1–32 objects with a name of up to 64 characters and 1–64 steps. Each step is `[notes, beats, strength, hold]`. A pitch is a number from 0 through 127 including fractions. Use an array of up to six pitches for a chord, null or an empty array for a rest. Beats range from 1/64 to 64. Strength defaults to 0.8 in 0–1 and hold defaults to 0.85 in 0.01–1. |
| center | scale | 1–48 offsets in semitones from 0 up to but excluding 12. Select My scale to use them. |
| progress | chords | 1–64 arrays of 1–6 semitone offsets within ±48 from Home. |
| tension | intervals | Two rows of 1–48 offsets each, from 0 up to but excluding 12. The first row contains stable intervals and the second contains tense intervals. |
| conductor | movements | 1–24 named rows. Integer min and max bars within 1–4096. Levels activity, density, novelty, color, width and tension run from 0 to 1, as do recall and resolve probabilities. Weights has one number in 0–100 for each destination. Missing weights advance in order. |
| formula | rules | Up to 1,024 characters compiled as bounded scalar operations. Invalid syntax or unknown inputs fail before playback. See [Function](COMPOSITION.md#give-the-game-a-musical-rule). |

A step like `[[62,65,69],1.5,0.75,0.8]` plays a D minor chord for 80 percent of a beat and a half. A player performs these steps on the transport. The page data also survives named sub-rack export and game compilation. The rolling buffer, transient memory, variation tree and live replay log belong to the current tab. Promote a captured page to a Phrasebook and save the project to persist it.
