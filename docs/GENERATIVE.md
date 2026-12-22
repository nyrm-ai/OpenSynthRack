# Music that changes while it plays

Choose **Beginner Rack**. Open **…** beside **Save**. In **Project tools**, enter `881` for **Performance seed** and press **Set seed**, then **Play**. This seed gives the finished patch a clear first note.

Use **+ Module** on a shelf. To patch `Clock.tick → Notes.clock`, tap the output first and the input second. This replaces any cable at that input. Tap a connected input alone to unplug.

## Give a melody several time scales

1. Set **Tempo** to 72. Keep the clock on **Eighth** and set **Length** on Notes to 13. At eight steps per bar, the first note meets the downbeat again after 13 bars.
2. Add **Long cycle LFO**. Connect `Long cycle LFO.out → Oscillator.colorCV`. Set **Depth** to 18%. Try 0.1 Hz for a sweep every ten seconds. Then turn **Rate** down to 0.0001 Hz. The display reads **166.7 min**, a cycle of 2 hours, 46 minutes and 40 seconds.
3. Add **Scene arranger**. Patch `density → Notes.density`, `pitch → Notes.transpose` and `color → Filter.cv` from the arranger. Set **Fade** to 4 bars, **Follow** to 60% and global **Intensity** to 50%.
4. For section volume, add **Amplifier (VCA)**. Patch `Filter.out → new VCA.in`, `Scene arranger.level → new VCA.level` and finally `new VCA.out → Amplifier.in`. Keep `Notes.gate → Envelope.gate` and `Envelope.out → Amplifier.level` in place to shape each note.

Choose **Edit sections**. Enter the three rows below. The last three columns are the **Where to next?** weights. Select **Apply arrangement** to restart from Drift.

| Section | Bars | Level | Density | Color | Semitones | To Drift | To Rise | To Fall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Drift | 32 | 0.72 | 0.78 | 0.16 | 0 | 0 | 3 | 1 |
| Rise | 24 | 0.90 | 0.96 | 0.52 | 5 | 0 | 0 | 1 |
| Fall | 16 | 0.55 | 0.48 | 0.08 | -5 | 3 | 1 | 0 |

Drift goes to Rise three times as often as Fall on average. Rise always leads to Fall. An all-zero row advances in order and wraps back to the first section. For a quick audition, use one bar per section and half a bar of fade.

The section fades its level, density and color. The sequencer samples transposition on the next played note. A step with **Probability** 50% at density 0.78 has a 39% chance of playing. Raise **Intensity** to bring up those three controls together. Section weights stay fixed.

## Two variations on other presets

- **Generative Ambient** gives the bell five chances to play in thirteen steps. **Sample & hold** picks a value on each hit and **A pentatonic** rounds it to a scale note. Add a **Clock divider** set to 8, a **Sequential switch** of length 2 and an **LFO** at 0.015 Hz with 58% depth. Wire `Pulse.bar → Clock divider.clock`, `Clock divider.gate → Sequential switch.clock`, `Currents.x → Sequential switch.a`, `LFO.out → Sequential switch.b` and `Sequential switch.out → Sample & hold.in`. The melody alternates every eight bars between chaotic motion and a regular wave.
- **Rhythm Workshop** uses a probability gate called **Open chance**. Add an **Attenuverter**, set **Amount** to -0.5 and **Offset** to 1. Wire `Breakbeat.density → Attenuverter.in` and `Attenuverter.out → Open chance.density`. The open hat gets more chances during sparse sections. On **Snare pattern**, **Fill** can repeat the previous hit on rests in the last two steps of every fourth pass. Tap a note to edit its **Accent**.

## Replay a favorite take

**Save** keeps the seed, wiring and notes together. **Stop** then **Play** repeats the same choices from the start. In **Project tools**, **Shuffle** proposes a new number and **Set seed** restarts the piece with fresh choices. **Mute** keeps time moving. Keep the browser and device active for continuous listening.
