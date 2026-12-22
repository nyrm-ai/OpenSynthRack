# Speaker routing

Open **Surround Studio** for two moving voices and a stereo bed. Use the layout button in the transport to open speaker settings. The button starts at **Stereo** on a new installation. For a first listen on headphones choose **Headphones** and turn on **Binaural pan**. Compare the same phrase with the switch off. The panned harp and bell should change, while the front ambience stays put.

## Set up the room

1. Choose a layout. The browser determines how many device channels are available. The rack uses up to eight.
2. Each row pairs a numbered speaker with an **Out** on the current device. Choose a different output to move that speaker. Choosing a used output swaps the assignments. A map belongs to its layout. **Reset this map** restores the default order and, for Custom, the default positions.
3. Use **Test** on an active row to play two quiet notes on its assigned device channel. Identify the actual speaker by ear. The test lasts 0.48 s, peaks at about −28 dBFS and uses a lower pitch on the subwoofer. It is independent of the patch voices.
4. If the requested layout exceeds the available channels, the rack shows the active stereo or mono fallback. If only the manual assignments exceed capacity, the rack uses the default order. The requested settings are retained. Confirm the active map again after changing devices.

| Layout | Logical speaker numbers in order |
| --- | --- |
| Mono | 1 mono |
| Stereo or Headphones | 1 left, 2 right |
| 2.1 | 1 left, 2 right, 3 sub |
| Quad | 1 front left, 2 front right, 3 rear left, 4 rear right |
| 5.1 | 1 front left, 2 front right, 3 center, 4 sub, 5 surround left, 6 surround right |
| 7.1 | 1 front left, 2 front right, 3 center, 4 sub, 5 rear left, 6 rear right, 7 side left, 8 side right |
| Custom | 1–8 full-range slots. Choose a speaker count and enter each speaker's X and Y from −1 to +1. |

These numbers describe the rack. Browser, operating system and audio interface routing can differ. For example, a 2.1 system with a built-in crossover might expose just two device channels. Choose Stereo in that case. For an interface exposing a separate sub on device output 4, choose 2.1 and set the sub row to Out 4. A channel count cannot identify a physical speaker or guarantee how an external receiver handles it.

Speaker preferences stay separate from project files. They persist in this browser when local storage is available. Project files retain the modules, CV routes and their settings. The stereo WAV export uses ordinary left and right channels regardless of the monitor map.

## Patch the outputs

All three module types are destinations. You can add several at once. They sum before the master and its output limiter. Start with a low level on each one, especially when the same sound follows multiple paths.

- **Stereo Out** sends a stereo pair to slots 1 and 2. Plugging in just one cable centers the sound. Width at 100% preserves the pair, 0% sums to mono and above 100% reduces the common center. A mono layout receives the average of a stereo pair.
- **Spatial Pan** places a single voice. Connect its **In** and drag the dot. Left is X = −1, right is X = +1, rear is Y = −1 and front is Y = +1. Focus the pad and use arrow keys to move by 0.05, Shift plus an arrow for 0.01, or Home to center. The dot shows the base position. Each CV input adds to its matching knob and stops at the knob limits. Patch a slow sine LFO to X and a second sine of the same rate, a quarter cycle ahead, to Y for an orbit. Set both depths near 0.8. Distance at maximum reduces level by about 14 dB and rolls off treble.
- **Direct Out** sends a mono voice to one logical speaker. Use Channel 4 in 5.1 to send a low voice to the sub. If a speaker is unavailable the source folds to the front pair or mono. With a requested surround layout in fallback, a rear-left source goes left and the sub stays filtered. A Direct Out uses the current layout numbering, so check the target when changing rooms.

## What the model does

Ordinary stereo uses equal-power panning. Moving toward the rear softens treble. Headphone binaural processing adds a variable delay up to 0.62 ms and shades the farther ear. It applies to Spatial Pan only. This is a simple head model without measured ear responses, head tracking or room calibration. Front-to-back location can be subtle.

Surround and Custom use inverse-square weights based on the pad coordinates. The squared gains sum to one at a fixed position. Closely spaced speakers share a source. The map represents relative positions on a floor plan. It does not model actual travel time through a room.

For 2.1, 5.1 and 7.1, Stereo Out and Spatial Pan keep their full-range outputs and send a 30% bass copy to the sub through two successive 110 Hz low-pass stages. Direct Out to the sub uses the same filtering with the module's level. This supplemental bass feed leaves crossover and driver protection to the playback system.

## Integration and verification

`Speakers.resolve(settings, maxChannels)` returns a serializable layout. The host gives each sink this layout and a shared, cleared bus of `layout.count` samples per frame. A sink adds directly to `bus[layout.map[logicalIndex]]`. Both indices in code are zero-based. A sparse assignment can make the bus wider than the logical speaker list. Leave unassigned outputs silent. A live destination uses discrete interpretation. [MDN describes how discrete routing handles extra channels](https://developer.mozilla.org/en-US/docs/Web/API/AudioNode/channelInterpretation).

A host can read [the destination channel limit](https://developer.mozilla.org/en-US/docs/Web/API/AudioDestinationNode/maxChannelCount) after creating an audio context. A zero maximum means a fixed channel count. For a test tone, `Speakers.tone(context, layout, deviceIndex)` returns an unstarted, unconnected source for the selected active device channel. The host connects and starts it once. [MDN documents the buffer source and its channel count](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode).

From the project folder run `node tests/spatial.cjs --rack`. This exercises the serialized DSP, all eight layouts across capacities 1–8, reversed channel maps, the 30 speaker test buffers, layout changes, CV motion, bass filtering, fallback, persistence and the Surround Studio graph. The rack test runs 16 seconds of simulated 7.1 audio and one second in each other layout. It prints linear peaks and per-channel RMS. These checks use memory buffers only. Physical speaker identity, sound in a particular room and listener perception require a real listening test.
