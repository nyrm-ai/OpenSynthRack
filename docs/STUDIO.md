# Playing OpenSynthRack

[Open the studio](../PLAY.html) in desktop Chrome. Press Play at a low volume.

## Choose your workspace

**Listen** opens the [album and playlist player](LISTEN.md). Try **Perform** for the live controls, then return to **Build** for the full rack. Switching views keeps playback and edits. Open [Instruments](INSTRUMENTS.md) to try a new voice, or [History](HISTORY.md) to revisit a listening session or stored performance.

## Three good places to start

1. **Listen** to The Second Lift. Its 18 modules include a weighted six-section arrangement. The slow string layer changes underneath the brighter line. Try the pinned Body and Chamber controls. Raise Intensity to hear the arrangement respond. It keeps playing until you stop it or the browser interrupts audio.
2. **Learn** includes guided workshops, composition challenges and three quick cable builds. Pick First melody. Tap the two highlighted sockets or select Patch it. The clock advances the notes, pitch chooses a frequency, and a gate starts the shape of each note. The sound becomes audible when the chain reaches an output. Try Drum machine and Moving sound next.
3. **Build** with New. Select + Shelf and enter a name. Drag a module name from the library to a shelf, or select a destination under Add to and tap the module. Each instance has its own controls, wires and running state. A minimal playable patch is Chord drone **out** → Stereo Out **left**. Turn the master Level down before patching.

## 67 playable lessons

Open **Examples** beside the rack description, or choose **Learn** and browse the examples. They also follow the nine factory projects and any local albums in the preset list. Search for a module, sound, musical term or code. See the [written guide with a term and module index](EXAMPLES.md).

| Presets | Try listening for |
| --- | --- |
| x01–x08 · Percussion | How seven tom steps cross an eight-step beat, how a drummer closes a hi-hat and how two instruments can share one rhythm. |
| x09–x16 · Polyphony | Two parts moving apart, a delayed copy of a tune and several independent melodies sounding together. |
| x17–x22 · Mixing mixers | A whole drum kit on one dial, parallel distortion, a chord that makes room for the kick and six sounds across three mixers. |
| x23–x35 · Single effects | One effect per patch. Switch it out to hear what changes in the attack, tone, width or tail. |
| x36–x43 · Signal chains | Filter and drive in both orders, moving echoes, divided clocks, held pitches and a switch that chooses between musical parts. |
| x44–x51 · Space and texture | Separate speaker assignments, movement, granular sound and wide chords with a repeating thirteen-step harp. |
| x52–x59 · v3 Studio | Reversed bell dropouts, blended filter tides, two-key binaural drones, vintage ladder bass, tube warmth, adaptive state surges and two-key call-and-response. |
| x60–x67 · Composition | Shared melodies, new harmonies, memory, replies, resonating objects, game rules, movements and The House Remembers. |

Start with **x36**. Play the riff, then select **B · Try it**. The bass loses some rasp while the kick stays the same. **A · Original** brings the rasp back. Either button starts playback if stopped. **Find control** takes you to the setting that changed. **Trace cable** shows the connection and explains what it contributes. **Build it step by step** puts the same modules on the shelves with their settings in place. Tap the glowing jacks or use **Patch it** to wire them together.

A and B affect only the featured setting. If it had your own value, **My setting** brings that back during the comparison. Saving or editing takes the current sound as your starting point. A named project keeps its link to the lesson even after you rename it. The stock example stays available.

## Projects to explore

| Project | Listen for | Try |
| --- | --- | --- |
| The Second Lift | Dark, changing string and bell textures | Edit sections in Lift scenes and compare the transition weights. |
| Beginner Rack | A single pluck with stereo repeats | Turn Cutoff, then Release. Follow the two cables from Envelope. |
| Generative Ambient | Bell grains and an evolving, scale-constrained line | Change the quantizer's scale or use your own audio. |
| Rhythm Workshop | A layered beat with swing and shifting accents | Edit note probability, accent or Fill on a sequencer. |
| Red Relay | An E riff through a driven pedal alongside drums | Switch the pedal between Engaged and Bypassed. |
| Experimental Laboratory | Sampled fifths and moving metallic harmonics | Trace a CV cable and change its source. |
| Surround Studio | Independent moving sound sources | Drag a dot in Spatial Pan and compare headphones with stereo. |
| Empty Rack | Intentional silence | Start with a source and an output. |
| **The Undertow** | Foreboding binaural two-key nocturne with three polyphonic call-and-response voices | Put on headphones, try **Key A ↔ B**, **Dread / Tension**, **Call ↔ Answer**, and **Ghost dropouts**. |

The [Studio auditions](../auditions/Studio/) are 48 kHz stereo WAVs. These excerpts fade out. The live scores keep playing until you stop them or the browser interrupts audio.

## Controls and patching

[Find your way around a large rack](PATCHING.md) with the shelf map, wide view and searchable jack menu.

- **Transport** starts at the beginning on Play. Stop fades and rewinds for the next Play. Mute keeps the timeline running. Space toggles playback when the page background has focus. Tempo, swing and master Level are global. Intensity affects modules that respond to it, especially Arrangement's Follow control.
- **Cables** carry amber audio, blue control voltage (CV), coral gates or violet Music messages. Tap a filled send and a matching hollow input, or drag. A send can feed many destinations. A new source replaces the previous input wire. Tap a connected input first to unplug. Escape cancels a pending cable. Hover a jack for its trace and recent signed peak. Cables cycles between full, dim and hidden drawing. External feedback cycles are rejected. Use internal feedback controls for repeats.
- **Dials** respond to vertical or diagonal drag. Shift gives finer motion. Focus a dial and use arrows, Shift+arrows, Home or End. Double-click to restore its module default. For a step, select the pitch button to set note, probability and accent. Tap the light below a step to toggle a rest. Length chooses how many slots play. Rests consume a clock pulse. Two lines with different lengths can take many bars to realign.
- **Shelves** can be renamed and moved with their ••• button. Drag a module by its name to place it before another, or drop it on a tray. The module ••• menu provides Earlier, Later, shelf assignment, rename, duplicate, bypass, remove and pins. Duplicate copies controls without incoming or outgoing cables. Bypass passes the first compatible input where possible. Bypassing a generator or output silences it. The − button collapses a panel. Zoom with − / +, reset by clicking the percentage, scroll normally or pan by holding Alt while dragging empty space.
- **Undo and Redo** use `Ctrl+Z` for Undo and `Ctrl+R`, `Ctrl+Y`, or `Ctrl+Shift+Z` for Redo. A history of up to 48 editing steps belongs to this open project. Opening another project resets history. Hardware settings and library files are independent.
- **Pin controls** from any module's ••• menu to build a front panel across the top. The pins operate the original controls. Choose Sub-rack, check modules, then Finish. Saving a named instrument includes the internal wires, samples, settings and associated pins. Tap the saved instrument under My instruments to instantiate a fresh copy. Reconnect any external cables. Use Open for instrument files from another browser.

## Files, samples and arrangements

- **Save** or Ctrl+S prompts for a name and downloads `Name.opensynthrack.json`. The browser chooses the download location and can number repeated names. Save As is also under ••• beside Save. **Open** or Ctrl+O restores the file. Projects contain shelf order, wiring, all controls, notes, arrangement, seed and embedded samples. The physical speaker configuration stays local.
- **Recovery** keeps one recent draft when browser storage permits. Use ••• → Recover edits. Browser data can be cleared, unavailable, or tied to the file location. Keep a named file for anything important. Version 1 JSON patches are accepted. The migration maps their fixed controls to new modules, with approximate timbre and no hidden Wander accents. Old local copies appear in Project tools if accessible on this origin.
- **Sampler and Granular cloud** accept browser-decodable files up to 30 seconds per module and 120 seconds total. The rack folds audio to mono, resamples to 48 kHz and embeds PCM16 in the project. To capture live input, see the recording instructions below. No files are uploaded. File limits and interchange details are in [FORMAT](FORMAT.md).
- **Arrangement** combines up to eight sections. Set the number of four-beat bars, level, density, colour, transposition and weights leading to other sections. A row of zeros advances in order. Applying a new arrangement restarts the timeline. The project seed under ••• reproduces the decisions when starting from the beginning. Keep the same sample rate for matching renders. Saved files describe the instrument, not the transport cursor or the current contents of an echo.
- **Export** under ••• prints 15–180 seconds from step one to a 48 kHz stereo WAV. The worker runs independently of live mute and play position. For a long session, let the live engine play. A WAV preview has a short ending fade.

## Recording and exploring

- **Long takes** in desktop Chrome use Project tools → Long recording to folder. Pick a folder and leave the same rack open. Rec or Stop saves the last part. Append the numbered WAVs in order without crossfading. The channel map stays fixed at the start. Each part holds about 64 MiB of audio. A slow disk can end the take early. Quick Rec saves a single download and stops automatically at 128 MiB. A ten-channel take at 48 kHz uses about 3.46 GB per hour. Offline multitrack renders allow up to 512 MiB of PCM. Channel discovery now includes branches beyond channel 24.

- **Record a microphone, audio interface or virtual input.** Click **● Record…** inside **Sampler** or **Granular cloud** to record straight into your rack (auto-trim silence, normalize, play forward/loop/reverse). With Python 3.8+ installed, double-click **`Start-OpenSynthRack.bat`** for a private local session (`http://127.0.0.1:8765/PLAY.html`, still 100% offline) and grant Chrome input permission. On other platforms run `python3 serve.py` from the studio folder.

- **Presets, snapshots and variation.** Swap saved settings on any module (`•••`) or whole-rack **Snapshots** without unplugging any cables, or click **Explore / Vary** to safely nudge unlocked dials with instant Undo (`Ctrl+Z`) and Redo (**`Ctrl+R`**, `Ctrl+Y`, `Ctrl+Shift+Z`). Live step toggles and switch flips now update with zero audio dip.

- **Record for Audacity.** Press **`● Rec`** in the top transport bar to record your live performance directly to a multichannel PCM16 WAV. The first two channels hold the stereo mix. The additional channels carry aligned taps that you can edit in Audacity. Also available offline under `••• → Export multi-track WAV`.

## More help

- [All 82 modules, knobs and jack connections](MODULES.md)
- [Three generative patch recipes and long-form arranging](GENERATIVE.md)
- [Speaker mapping, test tones and spatial routing](SPEAKERS.md)
- [Original research and manufacturer manuals](RESEARCH.md)
- [Runtime integration](INTEGRATION.md)
- [Test results and limitations](VALIDATION.md)

If silent, check Mute, master level, the output device and the final cable. An unpatched VCA usually starts closed. Verify that it receives a positive Level signal and that the envelope gets a gate. Check that a sequencer has a clock cable and enabled notes. Direct Out can route a signal to a different speaker. Try the stereo layout if in doubt. Large racks and high sample rates cost CPU. Stop audio or remove unused modules if your machine struggles.
