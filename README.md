# OpenSynthRack

**A modular synthesizer for music that keeps changing.** Patch it by hand, write a score in JavaScript, or let a game decide how the music moves. The studio runs offline in desktop Chrome with no installation, account or build step.

**[Play in your browser](https://nyrm-ai.github.io/OpenSynthRack/PLAY.html)** · [Listening room](https://nyrm-ai.github.io/OpenSynthRack/) · [Download Studio](https://github.com/nyrm-ai/OpenSynthRack/releases/download/v0.5.0/OpenSynthRack-0.5.0-Studio.zip) · [A note from Nyrm](#a-note-from-nyrm)

## Check out this weird thing

**[When the Sun Came Back](https://nyrm-ai.github.io/OpenSynthRack/PLAY.html#album=sun-fair)** · [Download the 12-minute album](https://github.com/nyrm-ai/OpenSynthRack/releases/download/v0.5.0/When-the-Sun-Came-Back.mp3) · [Eight editable scores](compositions/sun-fair/)

The night lasted three hundred years. Then, one morning, somebody heard wheels.

Press **Play queue** for *The Long Table*, an hour-long performance that changes each time. Listen for four notes that travel from a wheel fiddle to a harpsichord, through a disco and into the mouths of swallows. On *Disco Is a Form of Sunlight*, try turning Pump down and bringing it back on the first beat.

Composition and sound design by ChatGPT (OpenAI). Creative direction by Nyrm. The instruments and short samples were synthesized for the pieces. The MP3 is a separately mixed performance.

## New in 0.5

Try [Listen](PLAY.html#listen) for an evening of continuous music. Use **Perform** to bring the sound controls forward, then **Build** to see the wiring. All three views share one live score.

- [Start a playlist or bring an album](docs/LISTEN.md). Choose how long each piece plays, where to change tracks and when to fade out.
- [Find distant jacks](docs/PATCHING.md). Right-click a socket and search for the other end of a cable.
- [Play the instrument workshop](docs/INSTRUMENTS.md). Audition 20 editable sounds and ensembles before bringing them into your rack.
- [Keep a favorite moment](docs/HISTORY.md). The studio keeps listening history in your browser. You can export, clear or switch it off in **History**.
- [Explore the procedural score format](docs/PROCEDURAL.md) or [read the release notes](CHANGELOG.md).

## Play in a minute

1. Open the [online studio](https://nyrm-ai.github.io/OpenSynthRack/PLAY.html) or extract the [Studio ZIP](https://github.com/nyrm-ai/OpenSynthRack/releases/download/v0.5.0/OpenSynthRack-0.5.0-Studio.zip) to play offline. Keep the files together.
2. If you downloaded the ZIP, open `PLAY.html` in Chrome. Start at a low volume and press **Play**.
3. Choose **Examples**, search for **x67** and open *The House Remembers*. The piano plays four notes. Listen for the low string turning the tune upside down. Change **How far back?** to choose what the choir remembers.

The [full source download](https://github.com/nyrm-ai/OpenSynthRack/releases/download/v0.5.0/OpenSynthRack-0.5.0-Source.zip) includes the CLI, tests and recordings. Open `index.html` locally or visit the [listening room](https://nyrm-ai.github.io/OpenSynthRack/) to switch between excerpts and try their patches. [Release notes and checksums](https://github.com/nyrm-ai/OpenSynthRack/releases/tag/v0.5.0).

![The House Remembers open in the studio with its lesson, memory controls and connected modules](docs/studio.png)

## Follow a sound

| Start here | Try this |
| --- | --- |
| [x36 · A first comparison](https://nyrm-ai.github.io/OpenSynthRack/PLAY.html#x36) | Press B to take the rasp out of the bass. Trace the cable, then rebuild the patch one connection at a time. |
| [x59 · The Bell Below](https://nyrm-ai.github.io/OpenSynthRack/PLAY.html#x59) | Three voices trade calls over a changing bass. Switch the bass off, then bring it back. [Hear two minutes](https://nyrm-ai.github.io/OpenSynthRack/auditions/Studio/The%20Bell%20Below.wav). |
| [The Undertow](https://nyrm-ai.github.io/OpenSynthRack/PLAY.html#the-undertow) | Put on headphones and follow a drone between two keys. Turn up the tension or [compare it blind with The Bell Below](https://nyrm-ai.github.io/OpenSynthRack/auditions/Studio/Compare.html). |
| [x67 · The House Remembers](https://nyrm-ai.github.io/OpenSynthRack/PLAY.html#x67) | Compare [the first three minutes](https://nyrm-ai.github.io/OpenSynthRack/auditions/Studio/The%20House%20Remembers.wav) with [the return at half an hour](https://nyrm-ai.github.io/OpenSynthRack/auditions/Studio/The%20House%20Remembers%20-%20Return.wav). |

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

## A note from Nyrm

Hi, I'm Nyrm.

I made a simple little synthesizer. Then I made it a bit more capable. I did that a few more times, and eventually I needed a tutorial for my own synthesizer.

So I asked for tutorials. Then I asked for examples, broken down into little pieces so I could understand what everything did. Then, at some point, I asked to be wowed.

And I was.

Somewhere along the way, the compositions became so interesting, beautiful, and occasionally downright bizarre that I decided other people ought to have a chance to play with this thing, too.

OpenSynthRack was made with a great deal of heavy lifting from ChatGPT Astra 6.3, with some assistance from Google Gemini Neon.

At one point, I asked Astra if it was easy to compose music with this thing. Its answer was, *"Yes. Surprisingly easy, actually."* It explained that it could reason about the mathematical and musical relationships between instruments, but that deciding whether the resulting music was actually beautiful was considerably more difficult.

Then it said something that, paraphrased, went a little like this.

> If you gave me a way to work with entire musical phrases, and a memory of what I'd already played, I could have one instrument ask a question, another answer it using the last three notes of that question turned upside down, and a third remember the conversation twenty minutes later and reinterpret it.

I literally did not understand what it was asking for at the time.

So, naturally, I asked it to build it.

If you get a chance, listen to *The House Remembers*. There's a little musical idea introduced in the opening seconds that returns, transformed, half an hour later.

I understand a little better now.

You can also make perfectly competent little loops with this thing, which is particularly nice for those of us with the special kind of brain that needs a pulse in the background to keep everything else moving.

We even built a cartridge system for exporting the logic behind a composition to other applications. I specifically had video games in mind. After all, having one hit point left while the boss is still in the room is a very different musical proposition from having one hit point left when the boss is dead.

It is my profound hope that someone out there finds this useful, or interesting, or just bizarre enough to share with their friends. Perhaps you'll make a soundtrack for a game, something to help you concentrate, something to fall asleep to, or something that nobody involved in making this thing could possibly have anticipated.

I would particularly love that last one.

And, seemingly, this is only the beginning of something wacky, wild, yet wonderful.

Please enjoy **OpenSynthRack**.

— Nyrm

## License and music

The [MIT license](LICENSE) covers OpenSynthRack, its examples, documentation and bundled recordings. Keep the copyright and permission notices when redistributing copies or substantial portions. Exported game cartridges already include the runtime notice.

We have not checked the examples against a catalog of existing music. If you recognize a specific passage, [open an issue](https://github.com/nyrm-ai/OpenSynthRack/issues) with the track, timestamp and a reference so we can listen and review it.

**Your own music is yours to use**, including in commercial games, videos and albums. You owe OpenSynthRack no royalties or credit for creating music with the instrument. Check the terms of any samples or other material you bring in.
