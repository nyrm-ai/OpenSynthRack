# Contributing to OpenSynthRack

A three-note example that makes a difficult idea audible is a useful contribution. So is a reproducible bug report. Include your operating system and browser, the example or a minimal saved patch, the steps to reproduce, and what you heard. Check for personal audio in project files before sharing them.

## Develop locally

Open [PLAY.html](PLAY.html) in Chrome. For live input see [the local launcher instructions](README.md#make-it-yours). There is no install or bundling step. Use Node.js 22+ for tests and the CLI.

| Command | Coverage |
| --- | --- |
| `node tools/test.cjs` | Project import, DSP, glossary and demo rules, CLI, cartridges, composing, release files and generated materials |
| `node tools/test.cjs --browser` | Studio interaction, workshops, all guided builds, listening room and browser WAV export |
| `node tools/test.cjs --full` | Both groups plus musical examples, the factory bank and longer audio tests |

The browser checks launch their own muted, offline Chrome with a temporary profile. Set `CHROME_PATH` to your Chrome or Chromium executable if discovery fails. Exact WAV comparisons use the shipped reference files. Investigate any differences before replacing audio. See [validation notes](docs/VALIDATION.md).

## Music and teaching

- Start with [composing](docs/COMPOSITION.md) and [authoring a lesson](core/studies/AUTHORING.md). Use a short listening cue, a clear A/B change and a cable a beginner can trace. Include the seed and a time to listen for the change.
- If adding an example, run `node tests/example-guide.cjs` to update the catalog. If changing listening room recordings, update their durations and run `node tools/peaks.cjs` to refresh the waveform display.
- Use original material you can share under the [MIT license](LICENSE). Describe the source of any samples, code or other third-party work and include required notices. Check that all embedded audio can be redistributed.

## Code

Follow the [module contract](core/CONTRACT.md) and [project rules](AGENTS.md). Keep rendering independent of the UI. Include a small regression test and describe any audible changes. For a new module, include a glossary entry where needed, a single-module comparison, and an explanation of what to listen for.

By contributing, you agree to make your contribution available under this project’s MIT license.

## Preparing a release

Keep private collections outside tracked source. Detach any locally installed album script from PLAY.html before preparing a release. Test with a fresh profile and check both ZIPs for private files. The release tool refuses an attached local catalog.

Update the version in `package.json`, the studio and listening room headers and `START-HERE.txt`. Run the full tests. From a clean commit, run `node tools/release.cjs` with Git on PATH. It writes two versioned ZIPs and `SHA256SUMS` under `dist/`. The Studio archive has the full playable instrument, lessons and editable scores. The source archive adds the CLI, tests, reference recordings, documentation and listening room.

Extract both into fresh folders and open PLAY.html in each. Open index.html in the source archive to try the excerpts. The source tree is also a static site with index.html at its root. No deployment or package publication runs automatically.
