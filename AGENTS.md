# OpenSynthRack contributor notes

Start with [README.md](README.md) and [Contributing](CONTRIBUTING.md). Open the studio directly from PLAY.html. Preserve offline use without accounts, network calls, installation or external runtime dependencies.

## Make every module teachable

- Write the module’s about, patch and tips text for a first-time listener. Explain what changes in the sound and which control to try.
- Define technical terms in [the glossary](core/glossary.js). Link each definition to a working xNN example or yNN demonstration.
- Add a short A/B demonstration for every module type in [basics.js](core/studies/basics.js). Use the smallest patch that makes the change audible. Keep these out of the main preset list by default, accessible from module help and Examples.
- Follow the [authoring guide](core/studies/AUTHORING.md) for musical lessons. Regenerate the written catalog with `node tests/example-guide.cjs` if needed.

## Preserve the instrument

- Read the [module contract](core/CONTRACT.md). DSP factories must serialize into the worklet and run without the DOM. Keep allocations out of per-sample processing. Bound feedback and voices, guard against non-finite values, and keep seeded behavior deterministic.
- Preserve the sound of existing scores and the [project format](docs/FORMAT.md). Test migrations with older files. The two legacy source fixtures are only for compatibility tests.
- The [CLI handbook](docs/AGENT-COMPOSING.md) describes the schema, render tools and game export. Keep generated cartridges self-contained with the license notice intact.
- Run `node tools/test.cjs` and the affected DSP, project and browser tests before committing. Use `node tools/test.cjs --full` before release. Record actual results and limitations. Leave private recordings, browser profiles and personal paths out of commits.
