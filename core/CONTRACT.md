# OpenSynthRack module contract (v2 / v3 / 04)

Classic scripts for direct local PLAY.html, no dependencies. Each file declares exactly one ordinary named function (e.g. function sources(){...}) with no free variables other than Math, standard JS and optionally Space from ../space.js. The host serializes each entire factory via .toString() into the worklet. Calling it returns an object keyed by unique module type.
Example entry (omit unused keys apart from name, category, about, patch, ins, outs, knobs, create)

    osc:{
      name:"Analog VCO",category:"Sources",about:"What this does in plain, beginner-friendly English.",patch:"Connect ... (specific example).",
      ins:{pitch:"cv",fm:"cv"},outs:{out:"audio"},
      knobs:{
       wave:["Shape",["Sine","Triangle","Saw","Pulse"],0],
       tune:["Tune",-24,24,1,0,"st"],
       color:["Colour",0,1,.01,.4,"%"],
       frequency:["Rate",.001,40,.001,.2,"Hz",true]
      },
      create(sr,seed){let phase=0;return function tick(i,p,o,c,m){
        phase=(phase+261.625565*2**(i.pitch+p.tune/12)/sr)%1
        o.out=.5*Math.sin(6.2831853*phase)
      }}
    }

## Mandatory Beginner-First Documentation Checklist (Required for Every Module)
Every module added to `Library` MUST also include:
1. **Plain-English copy:** `about`, `patch`, and `tips` written in conversational English explaining what the listener hears (not unexplained synth jargon).
2. **Glossary coverage (`core/glossary.js`):** Any technical term introduced in the module's name, `about`, `patch`, or `tips` must have a plain-English entry in `core/glossary.js`.
3. **Single-module `yNN` demo (`core/studies/basics.js`):** A minimal playable demo dedicated to this exact module type (`module: '<type>'`) with an A/B comparison showing **with vs. without** or **setting A vs. a dramatically different setting B**.
4. **Passing verification:** `tests/beginner-rules.cjs` must pass (100% module coverage, valid glossary entries, audible A/B contrast, valid project serialization).

Keys for module types, ports and controls are case-sensitive simple JS identifiers, unique within each object. IN and OUT names must differ within a module. Ports types are 'audio' (mono float), 'cv' (octaves relative to MIDI60 at 0 V for pitch, otherwise normalized +/−1), 'gate' (0/1), 'music' (0 or one borrowed packet). All unconnected inputs read 0. ctx c={frame,sr,bpm,beat,bar,swing,intensity,connected,bus,layout}. frame integer per sample, beat in quarter notes fractional starting at 0, bar integer floor(beat/4), bpm 40..200, swing 0..0.48, intensity global 0..1 default .5. c.connected is object {inputName:true} for wired pins. bus Float64Array of active speaker samples cleared each frame, written only by spatial sinks. m={id,type,name,params,bypass,collapsed,shelf, ...} latest plain module object, m.params target values, p smoothed by host except options & integers. Deterministic nonzero uint32 seed per instance. Tick called at sample rate, avoid allocation, reuse local state. Write all outputs each tick. Host manages I/O, layout edits and bypass. Optional c.step integer set by your sequencer for UI (one c per instance). Avoid DOM code. Numeric knob spec [label,min,max,step,default,unit='',log=false] or discrete [label,optionsArray,defaultIndex]. Defaults must be valid. '%' normalized, 'note' MIDI. For a per-knob beginner tip set tips:{key:'...'}.
Project {version:2,name,seed,bpm,swing,intensity,master,shelves:[{id,name}],modules:[m,...],cables:[['srcId.out','dstId.in'],...],description,study?}. Optional `study` matches `xNN` (musical example) or `yNN` (single-module basic demo). Shelf/order in modules. Extra m fields agreed individually. Host handles schema validation. Categories 'Composition','Sources','Drums','Modulation','Sequencing','Utilities','Effects','Mix & space'.
Keep patches offline and portable. Test new modules with the existing DSP and browser suites. See [CONTRIBUTING.md](../CONTRIBUTING.md).

## Score modules

Factories may take the normalized module as the third argument to create(sr,seed,m). Each fields entry pairs a default value with a validator that returns a fresh normalized value. Use schema 1 and update the score editor, format guide and tests for new fields. The musicModules factory also needs expressions for Function.

A violet music output is zero on idle frames. A packet has name, span in quarter-note beats, size and a steps array. Read only the first size steps. Each has count, notes, beats, vel and hold. Read only the first count pitches, with zero for a rest. The packet belongs to its producer for this frame. Never mutate an input or retain it without copying into bounded storage. Emit whole pages into Phrase player and one-step packets into instruments. Use the engine frame as the event timestamp. See [FORMAT.md](../docs/FORMAT.md).

## Cartridge sections

In a DSP factory, each `// @only typeA typeB` line starts a section for the listed module types. The next marker ends it. Use `// @only shared` before common code or closing braces. The editor executes all sections. Cartridge export keeps shared sections and the ones used by the score. Mark both a standalone declaration and its returned property when needed. Run `node tests/cartridge.cjs` to exercise all basic demos as isolated cartridges.
