# OpenSynthRack

**A modular synthesizer for music that keeps changing.** Patch it by hand, write a score in JavaScript, or let a game decide how the music moves. The studio runs offline in desktop Chrome with no installation, account or build step.

## Play in a minute

1. Download and extract the **Studio ZIP** or the whole repository. Keep the files together.
2. Open [PLAY.html](PLAY.html) in Chrome, turn down your volume and press **Play**.
3. Choose **Examples**, search for **x67** and open *The House Remembers*. The piano plays four notes. Listen for the low string turning the tune upside down. Change **How far back?** to choose what the choir remembers.

The full download also includes a [listening room](index.html). Open it locally to switch between recordings and jump into their patches. If you are viewing the repository on GitHub, download it first. GitHub’s file viewer shows the HTML source.

![The House Remembers open in the studio with its lesson, memory controls and connected modules](docs/studio.png)

## Follow a sound

| Start here | Try this |
| --- | --- |
| [x36 · A first comparison](PLAY.html#x36) | Press B to take the rasp out of the bass. Trace the cable, then rebuild the patch one connection at a time. |
| [x59 · The Bell Below](PLAY.html#x59) | Three voices trade calls over a changing bass. Switch the bass off, then bring it back. [Hear two minutes](auditions/Studio/The%20Bell%20Below.wav). |
| [The Undertow](PLAY.html#the-undertow) | Put on headphones and follow a drone between two keys. Turn up the tension or [compare it blind with The Bell Below](auditions/Studio/Compare.html). |
| [x67 · The House Remembers](PLAY.html#x67) | Compare [the first three minutes](auditions/Studio/The%20House%20Remembers.wav) with [the return at half an hour](auditions/Studio/The%20House%20Remembers%20-%20Return.wav). |

**Learn** includes guided builds and 13 composition challenges. Each of the 82 modules has its own short A/B demonstration. Click **?** on a module to hear it, or browse the [67 musical examples](docs/EXAMPLES.md). The [studio guide](docs/STUDIO.md) covers patching, shortcuts, snapshots, live recording and spatial audio.

## Make it yours

- **Compose.** Connect phrases, players, echoes and memories with violet Music cables. The [composition guide](docs/COMPOSITION.md) follows one piece from its opening notes to its long-delayed return.
- **Keep a take.** Use **Catch** for the moment you just heard, **Rec** for a multichannel WAV, or **Save** for an editable project. The first two recording channels carry the stereo mix. The extra tracks let you rebalance parts in Audacity.
- **Bring a sound.** Import a file or record into Sampler or Granular cloud. For microphone input, run `python3 serve.py` from the extracted folder or launch `Start-OpenSynthRack.bat` on Windows with Python 3.8+ installed. Visit [the local studio](http://127.0.0.1:8765/PLAY.html) and grant input permission if you want to record. Stop the server with Ctrl+C.
- **Bring an older patch.** Stillwell projects and instrument bundles open directly. Save writes a new [version 2 project](docs/FORMAT.md) with the `.opensynthrack.json` extension. Save important work to files before switching folders or browsers. Browser storage is local to the original location, and project files can include recorded samples.

## Compose from the command line

The source download includes a dependency-free CLI. Run these commands from its root using Node.js 22 or newer.

```sh
node opensynthrack.cjs list
node opensynthrack.cjs new --from x67 --out house.opensynthrack.json
node opensynthrack.cjs validate house.opensynthrack.json
node opensynthrack.cjs render x59 --seconds 30 --out bell.wav --multitrack
node opensynthrack.cjs export-game "The Undertow" --out score.game.js --demo listen.html
```

Open the generated `listen.html` in Chrome with `score.game.js` in the same directory. Start the music and switch between low health with a boss present and low health after the fight. The exported JavaScript contains the score and the runtime it uses. Your game can call `music.update({ hp: 0.18, enemies: 3, boss: true })` without loading the editor.

Read the [CLI and composing handbook](docs/AGENT-COMPOSING.md), [game cartridge guide](docs/GAME-CARTRIDGE.md), [module reference](docs/MODULES.md) and [validation notes](docs/VALIDATION.md). Contributions of music, lessons and code are welcome. See [Contributing](CONTRIBUTING.md).

## License and music

The [MIT license](LICENSE) covers OpenSynthRack, its examples, documentation and bundled recordings. Keep the copyright and permission notices when redistributing copies or substantial portions. Exported game cartridges already include the runtime notice.

**Your own music is yours to use**, including in commercial games, videos and albums. You owe OpenSynthRack no royalties or credit for creating music with the instrument. Check the terms of any samples or other material you bring in.
