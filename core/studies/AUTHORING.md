# Maintaining the examples

Each numbered example is a normal version 2 project plus local teaching notes. The files in this folder contain original scores, module settings, cables and text. All groups use the builder in [kit.js](kit.js). [lessons.js](lessons.js) connects those records to the preset list, searches, comparison controls, cable tracing and guided builds.

Keep existing identifiers stable. A named save or a local URL such as `PLAY.html#x17` uses the code to find its lesson. Changing an existing example’s module ids can disconnect a saved project from its comparison or trace. Editing a title or explanation is safe.

## A short example

The following illustrates the structure of one patch. Its number is already in use.

```js
function drumStudies({start,shelf,add,line,macro,finish}){
  start(1,'Four footsteps',112,.04,.72);
  shelf('First shelf');
  add('clk','clock','Pulse',{division:2});
  add('beat','euclid','Four hits',{length:16,hits:4},{clock:'clk.tick'});
  add('low','kick','Bass drum',{color:.3},{gate:'beat.gate'});
  add('out','output','Speakers',{level:.8},{left:'low.out'});
  macro('beat','hits','Kick count');
  finish({
    listen:'Count four steady kicks before the pattern repeats.',
    why:'The clock gives the drum sixteen chances to play. Spreading four hits evenly puts a kick on each beat, leaving a gap where another drum could answer.',
    term:['Euclidean rhythm','A way of spacing a chosen number of hits as evenly as possible around a loop.'],
    wire:['beat.gate','low.gate','The drum starts on the four chosen pulses. The other twelve pass in silence.'],
    try:['beat','hits',7,'Add three more kicks. Listen for shorter gaps between the strokes.']
  });
}
```

- `start(number,title,bpm,swing,master)` starts an independent project with a reproducible seed. The number chooses the topic, sort order and two-digit code.
- `shelf(name)` starts a new row. `add(id,type,name,params,inputs,extra)` puts a module there. Keys in inputs are receiving pins. Values are source ids with a dot and a sending pin. The last three arguments are optional.
- `line(id,name,clockPin,score,gate,extraInputs,fill)` adds a sequencer. A score holds up to sixteen MIDI note numbers, null rests or arrays of note, probability and accent.
- `macro(id,key,name)` pins an existing control. `finish(notes)` checks the project, featured wire and A/B change. Use a parameter value or the special pair `'bypass', true` on an effect.
- For a larger bank, extend the numeric range and group in kit.js. Register any new scripts in PLAY.html, lessons.js and the test loader. Update counts and ranges in the tests and guide.

## Single-module basic demos (`yNN`)

Every module in `Library` MUST also have one minimal single-module demo in [basics.js](basics.js) (`y01`–`y82` today, with one new ID for each new module).

- Call `finish({ module: '<type>', listen, why, term, wire, try })` — the `module` field is required and validated by `StudyKit.buildBasics`.
- Use the smallest rack needed to hear that one module clearly, with A/B comparing **with vs. without (`bypass: true`)** for effects or **setting A vs. a clear contrasting setting B** for sources, drums, timing, modulation, utilities, and outputs.
- Write all text in plain conversational English, and make sure any technical term used has a plain-English entry in [glossary.js](../glossary.js).
- Run `node tests/beginner-rules.cjs` and `node tests/beginner-ui.cjs` to enforce 100% module coverage, glossary integrity, and audible A/B contrast.

Run `node tests/preview-study.cjs drum 6 --ab` for a quick render of one group. Run `node tests/studies.cjs` and `node tests/tutorial.cjs` for the whole bank. Rebuild the [reading guide](../../docs/EXAMPLES.md) with `node tests/example-guide.cjs` after changing the music or notes.
