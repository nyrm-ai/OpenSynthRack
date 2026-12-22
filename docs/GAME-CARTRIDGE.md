# OpenSynthRack · Game Music Cartridges (Stripped-Down Headless Export)

OpenSynthRack exports a composition and its required synthesis and control code as one standalone JavaScript file. Music cables, Conductor movements and Function rules run inside the cartridge. The editor, capture history and tutorials stay in the studio.

For a playable score with musical memory, run `node opensynthrack.cjs export-game x67 --out house.game.js --demo house-test.html`. The default mapper exposes health, enemies, boss, danger, focus and tension to Function rules. See [the game rule walkthrough](COMPOSITION.md#give-the-game-a-musical-rule).

## Why a Game Cartridge?

- **Size** depends on the selected modules, shared helpers and samples. Example exports are about 28 KB for y06 and 91 KB for The Undertow. Pinning a control preserves its game mapping.
- **Endless & seamless:** Runs live in an `AudioWorklet` background thread, so your game soundtrack can play for hours without repeating loops or audible crossfade seams.
- **Compound game-state logic (`music.update(gameState)`):** Your game never needs to know synthesizer internals (like filter Hz or dropout ratios). Just send plain game state like `{ hp: 0.18, enemies: 3, boss: true }` vs. `{ hp: 0.18, enemies: 0, boss: false }` — the cartridge maps those combinations into distinct, smoothly gliding musical moods!

## Exporting a Cartridge

### From OpenSynthRack in your browser
1. Open `•••` (**Project tools**) beside Save.
2. Click **Test & export Game Cartridge…**.
3. Drag **Player HP**, **Nearby enemies**, and **Boss present** (or click the 4 quick state buttons) to **hear** how your composition responds live to *Exploration*, *Boss Battle*, *Low HP + Boss!*, and *Low HP + Cleared*.
4. Click **Download `.opensynthrack.game.js`** (and optionally **Download test page (.html)** to test it completely outside OpenSynthRack).

### From the CLI
```powershell
.\opensynthrack.bat export-game "The Undertow" --out .\undertow.game.js --demo .\undertow-test.html
```

## Using a Cartridge Inside Your Game

```js
// Works via <script src="undertow.game.js">, require('./undertow.game.js'), or Electron/WebView.
const music = createOpenSynthRackMusic({
  context: myGameAudioContext,     // optional — attaches to your game's existing AudioContext
  destination: myMusicGainNode,    // optional — routes into your game's music volume bus
  master: 0.65,
  onState: (mapped) => console.log('Active music mood:', mapped.mood)
});

// Call on the player's first click or keypress:
await music.start();

// Send raw game state whenever gameplay changes:
music.update({ hp: 0.18, enemies: 3, boss: true });   // -> "low_hp_threat": urgent, tense, active dropouts
music.update({ hp: 0.18, enemies: 0, boss: false });  // -> "low_hp_aftermath": dark muffled wounded stillness
music.update({ hp: 0.90, enemies: 0, boss: false });  // -> "exploration": open calm baseline

// Or plug in your own custom JavaScript state function at any time:
music.setMapper((state) => {
  if (state.hp < 0.25 && state.boss) {
    return { intensity: 1.0, state: { danger: 1, tension: 1 }, params: { 'drone.morph': 1.0 } };
  }
  if (state.hp < 0.25 && state.enemies === 0) {
    return { intensity: 0.15, state: { danger: 0.1, tension: 0.3 }, params: { 'ladL.cutoff': 190, 'ladR.cutoff': 210 } };
  }
  return { intensity: 0.5, state: { danger: 0, tension: 0.35 } };
});

// Direct controls:
music.endpoint('tension', 0.8);
music.setVolume(0.4);
music.mute(true);
music.stop();
music.dispose();
```

## Headless Testing in Node (Zero Browser Required)
Every exported cartridge also includes `createOpenSynthRackMusic.createHeadless(sampleRate)` so your game's CI tests can verify audio states offline without launching Chrome.

## Distribution

The generated JavaScript includes the OpenSynthRack runtime and its [MIT notice](../LICENSE). Preserve that notice in distributions, including when bundling or minifying. The project can contain samples. Check that you can distribute those with your game. A game that only plays your own rendered audio needs no OpenSynthRack runtime.

Browser exports use `createOpenSynthRackMusic()`. The earlier `createStillwellMusic()` name remains available for existing integrations. Node exports still return the factory function directly.
