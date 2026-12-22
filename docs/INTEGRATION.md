# OpenSynthRack · Reusing the instrument

Use the audio engine in a browser host or export just the modules a game needs. See [Game cartridges](GAME-CARTRIDGE.md).

## Runtime boundary

Load these classic scripts in order from the project root. No editor or panel is required.

```html
<script src="space.js"></script>
<script src="core/sources.js"></script>
<script src="core/expressions.js"></script>
<script src="core/music.js"></script>
<script src="core/acoustic.js"></script>
<script src="core/patterns.js"></script>
<script src="core/effects.js"></script>
<script src="core/spatial.js"></script>
<script src="core/speakers.js"></script>
<script src="core/project.js"></script>
<script src="core/host.js"></script>
<script src="core/bank.js"></script>
```

The API below works in a following classic script. The volume, notes, seed, arrangement and spatial sources belong to the project. The speaker layout and physical channel map belong to the listening device.

```js
const cue = Project.normalize(factoryBank(Library)[0], Library)
const music = new LiveRack(report => {
  // Approximately 20 callbacks per second while running.
  // report.beat, report.steps, report.frame, report.sr and report.peak
}, message => console.warn(message))

async function startMusic() {
  // Call directly during a user's start gesture.
  await music.start(cue)
}

function setIntensity(value) {
  if (!Number.isFinite(value)) return
  cue.intensity = Math.max(0, Math.min(1, value))
  music.param(null, 'intensity', cue.intensity)
}

function setBodyFrequency(hz) {
  if (!Number.isFinite(hz)) return
  const body = cue.modules.find(m => m.id === 'body')
  const [,low,high] = Library[body.type].knobs.cutoff
  body.params.cutoff = Math.round(Math.max(low, Math.min(high, hz)))
  music.param(body.id, 'cutoff', body.params.cutoff)
}
```

- The Second Lift and other arrangements with Follow respond to Intensity. A plain rack needs explicit patching to translate scene changes into musical actions. Ramp the value over several beats for a gentle transition. UI timers can adjust the target. The worklet owns sample timing.
- Call `music.set(cue)` after changing wires, sequence data or discrete switches. This fades through the connection change, retaining compatible per-instance state and continuous transport. `music.set(cue,true)` starts a replacement cue from the beginning during playback. Use a new start after Stop. Avoid loading whole graphs every frame.
- `music.mute(true)` keeps time. `music.stop()` fades to idle. `music.dispose()` closes the player's own context. For a game with an existing audio bus, adapt the destination, speaker negotiation and context ownership before embedding. A shared master should leave headroom for dialogue and effects.
- `music.probe('body.out')` selects a signal for signed peak telemetry. `music.probe(null)` disables it. The signal and step interfaces work independently of layout. No 3D or visualization renderer is part of this build.
- Read portable JSON with `Project.parse(text,Library)` and check whether it is a full project or a sub-rack. [FORMAT.md](FORMAT.md) covers validation, sub-rack insertion and v1 import. The worklet is embedded as a data URL for direct file launch. A deployment with restrictive content policy should supply a static worklet module and a separate export worker.

## Composition and game controls

Use `music.setState('health', .18)`, `music.setState('enemies', 3)` and `music.setState('boss', 1)` to feed a Function module. The game cartridge translates its `hp` input into health and passes both enemy count and boss presence along with the derived mood controls. See [a playable example](COMPOSITION.md#give-the-game-a-musical-rule). Only the studio requests rolling audio and note capture. Game cartridges use their own lean processor.

## Rendered fallback

`await exportAudio(cue,60)` returns a 60-second 48 kHz stereo PCM16 WAV ArrayBuffer. Maximum duration is 180 seconds. The export starts from the beginning and fades at its end. The files in auditions/Studio are immediately usable for review. A repeating game score should use overlapping takes with explicit music-aware crossfades, or stay on the continuous synth. The weighted section order and free-running motion make raw file-end joins audible.

## Phone work still needed

- Use a Play gesture to create or resume Web Audio. [Chrome's autoplay guide](https://developer.chrome.com/blog/autoplay/) explains the browser policy. The current app offers a responsive layout with pointer and touch control.
- A call, screen lock, route change or app switch can interrupt audio. [MDN's iOS Safari notes](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state#resuming_interrupted_play_states_in_ios_safari) describe this. This build asks the listener to press Play again, which can reset the cue. Background playback is not guaranteed.
- Native options to evaluate include [Android MediaSessionService](https://developer.android.com/media/media3/session/background-playback) and [Apple's playback audio session](https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback) with the appropriate background capability. Verify the current platform policies before shipping. Test interruptions, headphones, Bluetooth, battery use and thermal load on actual devices.
- The headphone setting is a simple inter-ear delay and filtering model for Spatial Pan. A real multichannel device needs physical channel verification. See [SPEAKERS.md](SPEAKERS.md).
