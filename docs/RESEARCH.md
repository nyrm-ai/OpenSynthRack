# How to patch a small modular instrument

Research for the first build of **OpenSynthRack**. The source links below go to the manufacturers and browser standards. The rack will have its own layout, algorithms and panel lettering.

## One note needs three things

Imagine a violin. The left hand chooses pitch, the start and end of a bow stroke mark time, and the bow pressure changes loudness within that time. A modular patch gives each job a wire. Most oscillators run continually. A silent patch might just have a closed amplifier.

- **Audio** is the sound path. Try oscillator (VCO) → low-pass filter (VCF) → voltage-controlled amplifier (VCA) → mixer → output. Lower the cutoff to darken the tone. Raise resonance to emphasize the moving edge of that filter.
- **Control voltage (CV)** moves a parameter like a hand turning a dial. For pitch at 1 V/oct, adding a volt doubles frequency. A semitone is 1/12 V. If the tuning knob gives 110 Hz at 0 V, +1 V gives 220 Hz. Another oscillator may have a different starting note. A low-frequency oscillator (LFO) is useful for slow recurring motion.
- **Gates** stay high for the duration of a note. A **trigger** is a brief pulse whose leading edge starts something. A clock sends a stream of those edges. A sequencer advances on each edge and supplies both pitch CV and gates. At 90 beats per minute, with four steps per quarter note, one step lasts 60 / (90 × 4) seconds. A rest still uses one step.
- **Envelope** converts gate to changing CV. Attack rises, decay falls to the sustain level, sustain holds, and release starts when the gate goes low, even if that happens mid-attack. Plug this CV into VCA level. A second copy can move filter cutoff. This is how short, bright plucks can come from an oscillator that never stops.

### Levels and polarity

In [Doepfer's A-100 guide](https://doepfer.de/a100_man/a100t_e.htm), typical audio swings from −5 to +5 V (10 V peak to peak). A positive-only envelope might span 0 to +8 V. A bipolar LFO moves both above and below the dial's setting. A common gate is 0/+5 V. Specific modules differ. An attenuator reduces the excursion, e.g. turning an 8 V peak into 4 V at half gain. An attenuverter can also reverse its direction. A big CV can pin a receiving control at its limit. Start small, especially around pitch. Split one output to feed several inputs, and use a mixer to sum outputs.

Here these are digital conventions. Pitch is relative to C4 (MIDI 60) with 12 equal steps per octave, gate is low/high, envelope runs 0…1, slow modulation runs −1…1, and audio uses floating point. The patcher separates audio, CV and gates for clarity. Real patching can blur these boundaries. There is no physical CV output.

## Reference instruments and design decisions

| Source | What the hardware does | What to keep in this instrument |
| --- | --- | --- |
| [Doepfer A-110-1](https://doepfer.de/a100_man/a110_man.pdf), pp. 1–4 | Pitch CV, tune, range, sync and pulse width, simultaneous pulse, saw, triangle and sine | Two melodic oscillators with pitch, tuning and selectable wave shape. One audio output each. Add a separate slowly beating chord source. |
| [Doepfer A-120](https://doepfer.de/a120.htm) | Transistor ladder low-pass, 24 dB/oct, three summed control inputs, cutoff, resonance up to self-oscillation | A resonant digital low-pass with cutoff and adjustable CV depth. Use a two-pole response, keep resonance bounded. No claim of ladder response. |
| [Doepfer A-140-1](https://doepfer.de/a100_man/A140_man.pdf), pp. 1–4 and [A-130-1](https://doepfer.de/a130.htm) | Gate and retrigger start an ADSR with normal and inverted outputs. The linear VCA sums audio and uses two CVs plus manual gain. Approximately +5 V fully opens it at zero bias. | Patch the envelope to level or tone. Keep a gate input, four stages and a linear, normally closed VCA. Simplify to one modulation input per VCA. |
| [Doepfer A-145-1](https://doepfer.de/a145.htm) | Range and rate control, reset jack and several periodic outputs around ±4 V | Free-running slow bipolar motion for a filter, independent of the note loop. |
| [Doepfer A-155-2](https://doepfer.de/a100_man/A-155-2_Manual.pdf), pp. 1–4 and [Intellijel Metropolix](https://intellijel.com/shop/eurorack/metropolix/) | A-155-2 advances on an external clock, with eight continuously variable voltages, gate switches and 0/+10 V gates. Metropolix makes two related pitch/gate tracks with independent lengths and timing. | Internal clock with patchable pulses. Two independent quantized patterns, up to 16 steps each. Unequal lengths produce changing harmonies. |
| [Doepfer A-138b](https://www.doepfer.de/a100_man/A138_man.pdf), pp. 1–4 | Four attenuated inputs, master attenuator, logarithmic audio version or linear CV version | Individual level trims for two leads and a drone. Leave headroom before effects and on the master. |
| [Make Noise / soundhack Mimeophon](https://www.makenoisemusic.com/wp-content/uploads/2024/03/mimeophon-manual.pdf), pp. 9–13 | Mono or stereo in, stereo out, Rate and Zone set timing, Repeats feeds back, Color changes timbre, Mix balances echoes | Darkening stereo repeats plus a diffuse space. Limit internal feedback. Omit reverse, zones and freeze. |
| [BOSS DS-1 manual](https://static.roland.com/assets/media/pdf/DS-1_M_eng02_W.pdf), [specifications](https://www.boss.info/us/products/ds-1/) and [Intellijel Stomp](https://intellijel.com/downloads/manuals/stomp_manual_v1.0_2023.08.20.pdf), pp. 8–10 | DS-1 mono in/out, Dist, Tone, Level and footswitch. Nominal −20 dBu is about 77.5 mV RMS, a reference level. Stomp trims a send, adapts level and impedance, restores return gain and blends dry/effect. | Model gain into nonlinear clipping, tone shaping, compensated level, wet blend and bypass. Feed one voice to the pedal before mixing to preserve a clean counterline. No circuit or hardware-voltage emulation. |

For a real pedal, a 10 V peak-to-peak modular sine is about 3.54 V RMS, roughly 33 dB above that particular nominal pedal level. Use the appropriate interface and start with a low send. In software turn down the source first, then add distortion, use Tone to control harshness, and compare with bypass at similar perceived level. Master volume comes last.

## Two experiments

1. **Plucked line.** Clock → sequence A. Pitch A → VCO A pitch. Gate A → ADSR A. Envelope A → VCA A level and filter CV. VCO A → low-pass → VCA A → mixer → echo → output. Set attack to about 6 ms, decay to 180 ms, sustain low and release to 150 ms. Open the filter slightly. Remove the envelope cable to the VCA to hear why the pitch cable alone cannot play a note.
2. **Long orbit.** Use 16 slow steps on A and 13 on B. Clock both. Give B its own pitch, gate, envelope, VCO and VCA. Send B and a quiet sustained chord to spare mixer inputs. Replace filter CV with a slow LFO, set a modest depth and let echoes bridge rests. At 64 BPM with eighth notes, the two starting steps meet after 208 steps, or 97.5 seconds. The LFO and effects should continue through that meeting. To add grit, route A through drive before the mixer and keep B clean.

## Browser design research

- [Web Audio Recommendation, §1.32](https://www.w3.org/TR/webaudio-1.0/#AudioWorkletGlobalScope) and [MDN's worklet guide](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Using_AudioWorklet) support a render-thread audio source. Count frames at the context sample rate, retain fractional clock phase, and use the actual output block length. Keep drawing timers out of scheduling. Smooth continuous controls and fade graph edits. Reject external cycles so feedback stays inside bounded effects.
- [MDN on addModule](https://developer.mozilla.org/en-US/docs/Web/API/Worklet/addModule) and [secure contexts](https://www.w3.org/TR/secure-contexts/#is-origin-trustworthy) motivate a classic script with an embedded Blob worklet. The subsequent [browser trial](VALIDATION.md) rejected a Blob worklet from the file origin, so the shipped version includes the same code as a data URL. A local loopback origin is a second option where file handling differs.
- [Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) favor an explicit Play gesture for creating or resuming audio. [OfflineAudioContext](https://developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext) allows rendering without playing sound. A shared deterministic renderer also lets a file export and the live worklet use the same synthesis code. [Storage for file URLs](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) can vary, so provide portable versioned patch files.
