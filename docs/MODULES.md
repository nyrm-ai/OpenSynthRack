# OpenSynthRack · A musician’s guide to the 82 modules

[Composition](#composition) · [Sources](#sources) · [Drums](#drums) · [Sequencing](#sequencing) · [Modulation](#modulation) · [Utilities](#utilities) · [Effects](#effects) · [Mix and space](#mix-and-space)

## Start with one voice

Add **Clock**, **Step sequencer**, **Plucked string** and **Stereo Out**. Set the Clock division to Eighth. Tap the two jacks on each line or drag between them. Begin with the master low and press **Play**.

| From | To | Listen for |
| --- | --- | --- |
| Clock `tick` | Step sequencer `clock` | Two steps per beat |
| Step sequencer `pitch` | Plucked string `pitch` | The changing notes |
| Step sequencer `gate` | Plucked string `gate` | A new strike on each played step |
| Step sequencer `accent` | Plucked string `vel` | Different strengths as you change individual accents |
| Plucked string `out` | Stereo Out `left` | A centered voice from one cable |

Change the row length to 13. Add a second row of 16 on the same clock and send its gates to a Closed hat. To hear both, tap the connected Stereo Out input to unplug it, feed the two sounds into Mixer `a` and `b`, then connect Mixer `sum` to Stereo Out `left`. Those rows meet every 208 steps. Leave their reset jacks free so they can drift past the bar line.

## Read the rack

- **Audio** carries one channel per cable. Split an output to several destinations. Each input takes one cable. Patch a new output to an occupied input to replace its wire. A Mixer adds sounds.
- **CV** moves a parameter. For melodic oscillators, zero pitch CV with Tune at zero plays middle C. Adding 1 raises pitch an octave, and adding 1/12 raises it one semitone. Sample players, drums and chord roots have their own starting pitches.
- **Gate** goes high and low. A drum strikes on the rising edge. An ADSR holds while the gate stays high. A short clock pulse usually makes a very short envelope.
- **If a patch is quiet**, follow its audio all the way to Stereo Out, Spatial Pan or Direct Out. Check for a gate at a struck voice, a positive level at a VCA and an open mixer channel. A sequencer by itself sends control signals.
- **Reading the entries** — the code after a module name is its project type. Pins use full names. A panel can shorten `positionCV` to `pos`, `transpose` to `shift` and omit the final `CV` on a jack. Hover over a jack for its full name. Controls show panel labels. A dial without a listed range runs from 0 to 100%. “st” means semitones.

See [the patch format](FORMAT.md) for saved values and [speaker setup](SPEAKERS.md) for channel routing. [Research](RESEARCH.md) explains the hardware conventions behind the rack.

## Sources

Oscillators and drones keep running between notes. For a shaped melody, patch one through an Amplifier (VCA) and send an ADSR envelope to its `level`. Sampler and Granular cloud use a built-in C4 bell until you load a sample. They play mono PCM at a 48 kHz source rate. Raising pitch also speeds playback.

### Analog VCO `osc`

This oscillator runs continuously. Connect the sequencer’s pitch and put a VCA after the audio output for rests. Select Pulse and send a shallow LFO to `colorCV` to vary pulse width.

**In** CV `pitch`, `colorCV` · **Out** audio `out`<br>
**Controls** Wave (Sine / Triangle / Saw / Pulse / Glass / Reed) · Tune (±24 st) · Colour

### FM pair `fm`

A sine wave modulates the phase of a second sine. Set Ratio to 3 and patch a short envelope into `indexCV` for a bell attack. A fractional ratio such as 2.71 produces a less harmonic clang.

**In** CV `pitch`, `indexCV` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Ratio (0.25–8×) · Index

### Wavetable `table`

Scan blends five wave shapes. Connect a low-depth LFO to `scanCV` for slow changes from hollow to bright. Warp bends each cycle and adds upper harmonics.

**In** CV `pitch`, `scanCV` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Scan · Warp

### Supersaw `supersaw`

Seven slightly detuned saws beat together. Feed `out` into a low-pass filter. Raise Spread for a thicker sound or Body to bring in a triangle one octave below.

**In** CV `pitch`, `spreadCV` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Spread · Body

### Plucked string `pluck`

Each rising gate excites one of four simulated strings. Connect the sequencer’s accent to `vel`. Lengthen Decay until notes overlap, then lower Colour if the pick noise stands out.

**In** CV `pitch`, `vel` · gate `gate` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Decay (0.1–10 s) · Colour

### Chord drone `chord`

Five notes swell independently. Send a Long cycle LFO to `swell` to lift the upper notes and level. A scene’s `pitch` into `cv` transposes the entire voicing relative to Root.

**In** CV `cv`, `swell` · **Out** audio `out`<br>
**Controls** Root (C1–C5, 24–72 MIDI) · Voicing (Minor 9 / Open 5 / Sus 2 / Major 9) · Bloom

### Evolving chord `harmony`

A lush stereo five-note harmonic drone that glides smoothly between two musical keys (Key A and Key B) and adds subtle binaural beats between left and right ears. Patch its `key` output into a sequencer or sampler so melodic voices borrow whichever key the drone is currently visiting.

**In** CV `morphCV`, `swell`, `cv` · **Out** audio `out`, `left`, `right` · CV `key`<br>
**Controls** Key A (C1–C5) · Key B (C1–C5) · Mood (Dark Minor 9 / Phrygian Dread / Open Fifths / Lydian Glass / Tritone Fog) · A ↔ B · Binaural (0–14 Hz) · Bloom

### Noise `noise`

Colour moves from rumble through hiss to a bright spray. Feed Noise through a VCA with a short ADSR for percussion, or move a band-pass filter slowly for wind.

**In** CV `colorCV` · **Out** audio `out`<br>
**Controls** Colour · Level

### Sampler `sampler`

A gate starts a slice. Loop repeats while high. Reverse plays the selected slice backward. With no gate cable, playback starts automatically. Patch Sample and hold into `positionCV` to pick a new start on each strike.

**In** CV `pitch`, `positionCV` · gate `gate` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Position · Length (1–100%) · Play (One shot / Loop / Reverse)

### Granular cloud `granular`

Several short, overlapping fragments play around Position. Leave `gate` empty for a continuous cloud. Try a Long cycle LFO at 10% depth into `positionCV` and raise Spray until the original attack dissolves.

**In** CV `pitch`, `positionCV` · gate `gate` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Position · Size (0.02–0.5 s) · Spray

## Drums

Each rising gate starts a hit. Pitch, velocity and timbre are set at that instant, so a later pitch change leaves the tail intact. Leave `vel` empty for full strength or patch the sequencer’s `accent`. Each instrument can overlap two hits.

### Kick `kick`

A sine drops quickly in pitch. Set Clock to Quarter and patch `tick` to `gate` for a four-beat foundation. Raise Colour for a sharper beater and a steeper drop.

**In** CV `vel`, `pitch` · gate `gate` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Decay (0.02–3 s) · Colour

### Snare `snare`

Two drum tones mix with a burst of noise. With a sixteenth-note clock, use a 16-step row with hits on steps 5 and 13 for the backbeat. Add quieter hits using `vel`.

**In** CV `vel`, `pitch` · gate `gate` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Decay (0.02–3 s) · Colour

### Closed hat `hat`

Feed `half` from a sixteenth-note Clock into `gate` for eighth notes. Split that same signal to the Open hat’s `choke` so the closed stroke cuts off the wash.

**In** CV `vel`, `pitch` · gate `gate` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Decay (0.02–3 s) · Colour

### Open hat `openhat`

A longer metallic wash. Use a second rhythm for its `gate` and send the closed stroke to `choke`. Shorten Decay when an open stroke crowds the next beat.

**In** CV `vel`, `pitch` · gate `gate`, `choke` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Decay (0.02–3 s) · Colour

### Floor tom `tom`

A falling tuned body tone with quieter upper resonances. Connect a sequencer’s `pitch` and `gate` for a sparse melodic fill. Try three hits over seven steps.

**In** CV `vel`, `pitch` · gate `gate` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Decay (0.02–3 s) · Colour

### Steel plate `metal`

An initial scrape gives way to unevenly spaced ringing tones. Send the Probability gate’s occasional `skip` to `gate`, lower Tune by 12 st and feed the result into Echo + hall.

**In** CV `vel`, `pitch` · gate `gate` · **Out** audio `out`<br>
**Controls** Tune (±24 st) · Decay (0.02–3 s) · Colour

## Sequencing

One Clock can drive many rows. Try an eight-step pattern against five steps. For periodic alignment, send a Clock `bar` pulse to `reset`. A scene’s transition weights are relative. Weights 3 and 1 favor the first destination three to one. An all-zero row advances in order. Follow sets how much global intensity influences level, density and color.

### Clock `clock`

Tick sends short pulses at the selected division. Half fires every second tick and bar marks every four beats. Patch `tick` to a sequencer’s `clock`. Swing delays alternate ticks.

**In** none · **Out** gate `tick`, `half`, `bar`<br>
**Controls** Division (Quarter / Eighth / Sixteenth)

### Step sequencer `seq`

Each clock edge reads one note or rest. Patch `pitch` to a VCO and `gate` to an ADSR. Pitch and accent hold through rests. Density scales the chance per step. Every fourth pass, Fill can repeat the previous note in either of the last two steps if it is a rest.

**In** CV `density`, `transpose` · gate `clock`, `reset` · **Out** CV `pitch`, `accent` · gate `gate`<br>
**Controls** Length (1–16) · Gate (2–98%) · Tune (±24 st) · Fill

### Euclidean rhythm `euclid`

Spread hits as evenly as possible across a cycle. Patch Clock `tick` into `clock` and `gate` to a drum. Try 5 hits over 8 steps. Rotate shifts the pattern and Density can skip hits.

**In** CV `density` · gate `clock`, `reset` · **Out** gate `gate`<br>
**Controls** Steps (1–32) · Hits (0–32) · Rotate (0–31)

### Clock divider `divide`

Pass one pulse from each group. Feed Clock `bar` into `clock` and divide by four to move a chord row once every four bars. Offset selects which pulse passes.

**In** gate `clock`, `reset` · **Out** gate `gate`<br>
**Controls** Divide by (1–64) · Offset (0–63)

### Probability gate `prob`

Each incoming pulse takes one branch. Send `gate` to the Snare and `skip` to Steel plate. With Chance at 80%, roughly one in five goes to the plate. Density scales that chance for the main branch.

**In** CV `density` · gate `clock` · **Out** gate `gate`, `skip`<br>
**Controls** Chance

### Scene arranger `arrange`

Sections follow the transport’s bars. Send `density` to a sequencer and `color` to a filter. Fade eases level, density and color between sections. Pitch changes at the boundary and `change` pulses there. The optional clock input supplies pulses that can pass to `gate` according to density.

**In** gate `clock` · **Out** CV `level`, `density`, `color`, `pitch` · gate `gate`, `change`<br>
**Controls** Fade (0–16 bars) · Follow

## Modulation

These outputs move controls. Start with a small Depth and listen through the module being controlled.

### Sample and hold `hold`

Each clock edge captures `in`. With `in` open it draws a repeatable random value from −1 to +1. Patch Clock `half` to `clock` and `out` through a Scale quantizer to oscillator pitch. Slew softens the jumps.

**In** CV `in` · gate `clock` · **Out** CV `out`<br>
**Controls** Slew (0–5 s) · Depth

### LFO `lfo`

This repeating CV moves above and below zero. Send it to filter `cv` for a sweep or to Spatial Pan `x` for motion. For a sine, Phase at 25% starts at the peak. A reset pulse restarts the cycle.

**In** gate `reset` · **Out** CV `out`<br>
**Controls** Rate (0.001–30 Hz) · Wave (Sine / Triangle / Saw / Square) · Depth · Phase

### Long cycle LFO `slow`

Use this for changes over minutes. At 0.005 Hz one cycle lasts 200 seconds. Connect it to Chord drone `swell` and leave `reset` empty to preserve motion across phrase boundaries.

**In** gate `reset` · **Out** CV `out`<br>
**Controls** Rate (0.0001–0.1 Hz) · Wave (Sine / Triangle / Saw / Square) · Depth · Phase

### Chaotic motion `chaos`

Three related signals wander at a pace set by Rate. Patch `x` to a filter and `y` to Spatial Pan. Clock a Sample and hold on `out` to turn continuous motion into a stepped line.

**In** none · **Out** CV `out`, `x`, `y`<br>
**Controls** Rate (0.001–4 Hz) · Depth

### ADSR envelope `env`

A gate starts Attack, then Decay leads to the Sustain level. Release starts wherever the gate ends. Split `out` to VCA `level` and filter `env` so loudness and brightness fall together.

**In** gate `gate` · **Out** CV `out`<br>
**Controls** Attack (0.001–10 s) · Decay (0.001–10 s) · Sustain · Release (0.001–20 s)

### State mapper `state`

Turns a live game or performance variable (Tension, Danger, Health, Focus, Intensity, or Manual/CV) into a smoothed control curve plus a non-flickering threshold gate (with built-in hysteresis). Includes live test sliders directly on the panel when set to a named game signal.

**In** CV `in` · gate `clock` · **Out** CV `out` · gate `gate`<br>
**Controls** Signal · Level · Shape (Linear / Smooth S / Gentle rise / Inverted / Stepped) · Glide (0–6 s) · Switch at · Timing (Free / On clock)

## Utilities

Use these between other modules. The VCA shapes audio. The other three process CV.

### Scale quantizer `quant`

Round pitch CV to the nearest note in the chosen key and scale. Connect Sample and hold to `in` and `out` to a VCO’s `pitch`. Try Minor pentatonic for a sparse melody.

**In** CV `in` · **Out** CV `out`<br>
**Controls** Key (C / C# / D / Eb / E / F / F# / G / Ab / A / Bb / B) · Scale (Chromatic / Major / Minor / Dorian / Minor pentatonic / Whole tone / Phrygian / Fifths)

### Sequential switch `switch4`

Choose successive CV inputs on clock pulses. Feed two sequencer pitches to `a` and `b`, set Length to 2 and clock from `bar` to trade melodies. A reset returns to A.

**In** CV `a`, `b`, `c`, `d` · gate `clock`, `reset` · **Out** CV `out`<br>
**Controls** Length (1–4)

### Amplifier (VCA) `vca`

Send oscillator audio to `in` and an envelope to `level`. Bias opens the amplifier continuously. The sum of Bias and level is limited to 0–1 before Gain, so a high Bias leaves less room for articulation.

**In** audio `in` · CV `level` · **Out** audio `out`<br>
**Controls** Gain (0–2×) · Bias

### Attenuverter `atten`

Multiply CV by Amount, then add Offset. Put an LFO through Amount 0.5 and Offset 0.5 to move a VCA from closed to open. A negative Amount reverses the motion.

**In** CV `in` · **Out** CV `out`<br>
**Controls** Amount (±2×) · Offset (±1 V)

### Control blender `cvmix`

Combines up to four blue control cables onto one output so multiple automatic movements (like a slow LFO + Chaotic motion + State mapper) can steer the same knob together. Negative values flip a movement upside down.

**In** CV `a`, `b`, `c`, `d` · **Out** CV `out`<br>
**Controls** A (±2×) · B (±2×) · C (±2×) · D (±2×) · Offset (±1 V)

## Effects

Blend sets the balance between the original and the effect. Start low when adding gain, feedback or resonance. The filter uses a digital two-pole response, and the pedals model clipping and tone shaping. External cable loops are blocked. Use each effect’s internal feedback control.

### Resonant filter `filter`

Cutoff moves the frequency edge. Q emphasizes it. Send an LFO to `cv` and turn Depth negative to invert the sweep. A full envelope into `env` adds a separate two octaves. Try Band-pass on Noise.

**In** audio `in` · CV `cv`, `env` · **Out** audio `out`<br>
**Controls** Cutoff (24–18000 Hz) · Q (0.5–8) · Depth (±4 oct) · Mode (Low-pass / High-pass / Band-pass / Notch)

### Overdrive `drive`

Put this after a bass VCA. Gain and `cv` push the signal into soft clipping. Tone shapes the treble afterward. Blend restores clean attack. Trim affects the processed side, so match its level by ear with bypass.

**In** audio `in` · CV `cv` · **Out** audio `out`<br>
**Controls** Gain · Tone · Blend · Trim (-18–6 dB)

### Fuzz `fuzz`

Stronger clipping and a level-dependent response roughen sustained notes. Patch a Plucked string to `in` and a separate ADSR envelope to `cv` for more gain on the attack. Bias makes the clipping asymmetric.

**In** audio `in` · CV `cv` · **Out** audio `out`<br>
**Controls** Gain · Bias · Tone · Blend

### Wavefolder `folder`

Start with a sine. Higher Fold bends loud peaks back on themselves, adding harmonics. Send the ADSR to `cv` for extra folds on the attack. Bias favors even harmonics.

**In** audio `in` · CV `cv` · **Out** audio `out`<br>
**Controls** Fold · Bias (±1) · Blend

### Ring modulator `ring`

Multiply the input by a sine, producing sum and difference frequencies. Try 4 Hz for a pulse or 320 Hz for bells. CV tunes the sine. A second oscillator into `carrier` replaces the internal sine.

**In** audio `in`, `carrier` · CV `cv` · **Out** audio `out`<br>
**Controls** Carrier (1–4000 Hz) · Blend

### Bit crusher `crush`

Bits sets the number of level steps. Rate holds each sample for a shorter or longer time. Try a drum bus at 6 bits and 4,200 Hz with an LFO on `cv` to sweep the rate.

**In** audio `in` · CV `cv` · **Out** audio `out`<br>
**Controls** Bits (3–16) · Rate (500–48000 Hz) · Blend

### Tape `tape`

Add gentle saturation with Heat, slow pitch variation with Wow and treble loss with Age. Patch a chord to `in` and a slow envelope to `cv` for more pitch wobble as it swells.

**In** audio `in` · CV `cv` · **Out** audio `out`<br>
**Controls** Heat · Wow · Age · Blend

### Stereo chorus `chorus`

Two moving delays widen a steady sound. Send a Supersaw to `in` and both channels to Stereo Out. Depth sets the pitch movement and `cv` changes the sweep rate.

**In** audio `in` · CV `cv` · **Out** audio `out`, `left`, `right`<br>
**Controls** Rate (0.02–6 Hz) · Depth · Blend

### Phaser `phaser`

Six phase-shifting stages cancel bands of the original signal as they sweep. Start around 50% Blend on a bright pad. Send an LFO to `cv` to move the center of the sweep.

**In** audio `in` · CV `cv` · **Out** audio `out`<br>
**Controls** Rate (0.02–8 Hz) · Feedback · Depth · Blend

### Comb resonator `comb`

A short delay rings at a tunable pitch. Feed a noise burst into `in` and pitch into `cv`. Tune near 261.63 Hz for middle C. Negative feedback shifts the resonances. Strong damping can pull the pitch slightly flat.

**In** audio `in` · CV `cv` · **Out** audio `out`<br>
**Controls** Tune (30–2000 Hz) · Feedback (±0.94) · Damping · Blend

### Spectral freeze `freeze`

Play a chord, then engage Hold or sustain a gate. The module captures up to 24 strong frequencies and sustains them as a pad. Drift detunes them slowly. Send pitch CV for transposition. Release both Hold and Gate to return to live sound.

**In** audio `in` · CV `cv` · gate `gate` · **Out** audio `out`<br>
**Controls** Hold (Live / Freeze) · Drift · Blend

### Rhythm chopper `chop`

Carves smooth, click-free rhythmic dropouts and stutters into any sustained sound — especially striking over a reversed bell, recorded sample, or drone. Syncs to a Clock cable or falls back to the global beat automatically.

**In** audio `in` · CV `cv` · gate `clock` · **Out** audio `out`<br>
**Controls** Dropout · Style (Random drop / Alternate / Stutter 3 / Every 4th) · Open time · Softness (2–80 ms) · Blend

### Vintage ladder `ladder`

A steeper 4-stage low-pass filter inspired by classic analog synthesizers. Drive warms the signal inside the filter and Resonance adds a creamy, singing peak without losing bass weight.

**In** audio `in` · CV `cv`, `env` · **Out** audio `out`<br>
**Controls** Cutoff (28–16000 Hz) · Resonance · Drive · Depth (±4 oct)

### Tube warmth `tube`

Adds silky vacuum-tube warmth, gentle low-end body, and glowing even harmonics — far smoother and subtler than Overdrive or Fuzz.

**In** audio `in` · CV `cv` · **Out** audio `out`<br>
**Controls** Warmth · Glow · Tone · Blend

## Mix and space

For Stereo chorus, Echo + hall and Shimmer reverb, use `out` for a mono average or `left` and `right` for stereo. The last three modules below send directly to the listening system. Their signals add at the master. Routing the same sound to several of them can raise its level. Spatial placement depends on the active speaker layout.

### Mixer `mix`

Combine up to four mono signals. Start each dial below halfway and send `sum` to Echo + hall. Driving one channel before the mixer keeps the others clean. Driving the sum makes the voices distort together.

**In** audio `a`, `b`, `c`, `d` · **Out** audio `sum`<br>
**Controls** A · B · C · D

### Echo + hall `echo`

Send Mixer `sum` to `in`. Try 0.375 s for dotted eighth notes at 120 BPM. Moving Time bends repeats. CV controls the echo mix and Hall adds a diffuse tail even with Echo at zero.

**In** audio `in` · CV `cv` · **Out** audio `out`, `left`, `right`<br>
**Controls** Time (0.02–1 s) · Feedback (0–87%) · Echo · Hall

### Shimmer reverb `shimmer`

An octave-up voice feeds a moving reverb. Feed it a sparse pluck, keep Blend near 25% and raise Lift or send a slow LFO to `cv`. Tone darkens or brightens the tail.

**In** audio `in` · CV `cv` · **Out** audio `out`, `left`, `right`<br>
**Controls** Lift · Decay · Tone · Blend

### Stereo Out `output`

Send an effect’s `left` and `right` here. One cable alone plays in the center. Width at 100% preserves the pair. Turn it down to check mono or up to emphasize stereo differences.

**In** audio `left`, `right` · **Out** speaker bus<br>
**Controls** Level · Width (0–200%)

### Spatial Pan `pan`

Place one mono voice with X and Y. Try an LFO on `x` and a slower one on `y`. Distance softens treble and lowers level. With Level at zero, an ADSR on `level` opens the sound.

**In** audio `in` · CV `x`, `y`, `distance`, `level` · **Out** speaker bus<br>
**Controls** X (±1) · Y (±1) · Distance · Level

### Direct Out `direct`

Send a single voice to one logical speaker. Channel follows the speaker map. An unavailable speaker folds to the front outputs. For a subwoofer, choose the mapped low-frequency channel.

**In** audio `in` · **Out** speaker bus<br>
**Controls** Channel (1–8) · Level

## Composition

The violet Music cable carries a whole phrase or a timed step. [Compose your first exchange](COMPOSITION.md) or open one of these single-box comparisons. Press A and B to compare the sound.

| Try | Module | What to listen for |
| --- | --- | --- |
| [y54](../PLAY.html#y54) | Phrasebook | Write up to 32 pages. A rest after each page gives a second player room to answer. |
| [y55](../PLAY.html#y55) | Phrase player | Speed changes note spacing. Hold changes how much of each step sounds. A chord travels out of Notes together. |
| [y56](../PLAY.html#y56) | Phrase transformer | Invert turns a rise into a fall. Reverse plays the ending first. Grace notes put a quick neighbor before a longer step. |
| [y57](../PLAY.html#y57) | Phrase selector | Choose turns the pages of a connected book. Match Pages to the size of the book. A high Novelty input avoids immediate repeats. |
| [y58](../PLAY.html#y58) | Musical memory | Compare the newest page with the one before it. Feed Read a pulse to control exactly when the memory speaks. |
| [y59](../PLAY.html#y59) | Recall | Save the first or latest page and play it after a wait measured in beats. |
| [y60](../PLAY.html#y60) | Variation | Chance picks notes to change. Size limits the number of keys they can move. |
| [y61](../PLAY.html#y61) | Familiarity | A recent repeat raises Out. Frequency gives the share of matching pages among the last 32. Try using this to gradually open a filter on a tune you know. |
| [y62](../PLAY.html#y62) | Phrase listener | Listen to whole pages and choose a cue for a beginning, ending, gap or long note. Busy stays high throughout the page. |
| [y63](../PLAY.html#y63) | Responder | Delay an answer from the start or end. Extra wait varies the timing. Cue overrides the starting point. Up to eight answers can wait. |
| [y64](../PLAY.html#y64) | Turn manager | A and B can alternate, favor one voice or speak together. Busy blocks new turns. Chain two managers for three voices. |
| [y65](../PLAY.html#y65) | Relationship | Harmonize, copy, interrupt or contradict the first voice. Add a Responder to decide when the second voice speaks. |
| [y66](../PLAY.html#y66) | Harmonic center | Move a phrase onto nearby scale notes. Chord plays the first, third and fifth together. For pitches between keys, choose My scale and enter decimal distances above home. |
| [y67](../PLAY.html#y67) | Progression | Write one chord per line. Chord carries the whole group. Key follows the first entry in the row. |
| [y68](../PLAY.html#y68) | Voice leading | Keep common notes and restrain leaps. Crossing can keep voices ordered. Very small Travel settings can prevent the exact new chord. |
| [y69](../PLAY.html#y69) | Borrowed harmony | Sometimes pull a page toward a second home and scale. Push raises the odds for that page. |
| [y70](../PLAY.html#y70) | Tension | Set the odds of reaching for a tense interval. Level reports that target. Heard measures the share of incoming pitches closer to your tense intervals than to the calm set. Edit intervals lets you define what counts as calm or tense. |
| [y71](../PLAY.html#y71) | Cadence | The last sounding step settles, hangs or breaks off. Trailing rests stay intact. |
| [y72](../PLAY.html#y72) | Conductor | Plan movements in bars and weight the possible destinations. Patch Cue to wait for a phrase ending after the chosen duration. |
| [y73](../PLAY.html#y73) | Note bridge | Send an older pitch and gate pair through a violet cable. Beats sets the length of each step. |
| [y74](../PLAY.html#y74) | Function | Combine four control cables, time and game state into three values and a switch. [Write a rule](COMPOSITION.md#give-the-game-a-musical-rule). |
| [y75](../PLAY.html#y75) | Prepared piano | Raise Touch for metal and hammer noise. Tail sets how long the strings ring. |
| [y76](../PLAY.html#y76) | Bowed string | Give it a long note. Raise Touch to hear the pressure and scrape at the edges. |
| [y77](../PLAY.html#y77) | Breath | Let a little air escape around the pitch. Try a tune an octave higher. |
| [y78](../PLAY.html#y78) | Formant choir | Sustain a chord and shape the vowel with Color and Touch. |
| [y79](../PLAY.html#y79) | Resonant body | Send a dry sound through a wooden chamber. Tune its lowest ringing note with Home. |
| [y80](../PLAY.html#y80) | Modal resonator | Strike a bowl with a drum, a pluck or a recording. Lengthen Ring to hear its unevenly spaced tones. |
| [y81](../PLAY.html#y81) | Sympathetic strings | Hold an open string near the melody. Some pitches will set it singing more strongly than others. |
| [y82](../PLAY.html#y82) | Tape machine | Wobble bends pitch. Wear rolls off the bright edge and compresses peaks. |

The four note-driven voices each have twelve reusable voice slots. Give long tails room to finish. These sounds are synthesized from vibrating partials, filtered noise and resonances. No acoustic recordings or sample libraries are required.
