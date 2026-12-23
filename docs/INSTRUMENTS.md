# Instrument workshop

Open [the studio](../PLAY.html), then choose **Instruments**. Start with the volume low. Each sound in the workshop is a little collection of normal OpenSynthRack modules. You can take it apart, play a different phrase through it or give one of its controls a new job.

## Hear one change

1. Search for **bowed warm** and select **Cedar Viola**. Press **Audition**. A short melody loops. If your live rack is playing, the preview plays alongside it. Stop the main rack first to hear the viola alone.
2. Switch to **B**. Push **Pressure** to the right. Listen for the slightly grainier start and the movement in each long note. Compare **A** with **B**. Both started with the same sound. Each side keeps its own undo and redo history.
3. Choose **Held** and **Low octave**. Keep the same setup as you switch sides. Changing sides or changing the phrase restarts the little player so you can compare the opening notes.
4. Lock **Wood**, choose **Gentle** and press **Vary**. The voice changes but the amount of wood stays still. Undo and reuse the same seed, starting settings, pin order, locks and amount to get the same variation. Locks protect against variation and still allow manual changes. Variation skips whole-number controls and switches.
5. Try **Pin another control**. Bring out a hidden setting and change it without opening the whole rack. The × beside a pin removes the shortcut. All internal cables remain in place.
6. Press **Save variant**. Name it, enter any author credit and tags, then **Keep in My instruments**. Use **Export file** for a portable copy. Workshop edits are temporary until you save, export or insert them.

**Copy to other side** replaces the other side with your current sound and takes you there. Undo on that side to recover its previous settings. Audition uses a separate live audio engine and closes with the workshop. The workshop does not change your running patch until you explicitly insert a sound or apply its pins.

## Bring it into a piece

- **Insert with phrase** adds the sound, its little repeating score and an output to the selected shelf. Try this in a new project first. It uses your project tempo, level and seed. In a playing rack the new output will join the existing mix.
- **Insert voice** adds the instrument alone. Open **How to patch it** to see the exact connections. Plug a Phrasebook into a Phrase player. Send **Notes** to the listed music inputs, or use **Pitch**, **Gate** and **Accent** for instruments that accept separate signals. One output can feed several inputs. Connect the final audio jack or stereo pair to a mixer or Stereo Out.
- **Apply pins** appears when the current project contains a matching instance. Pick the shelf and first module ID. This copies the exposed settings on the selected side into the existing modules while leaving cables and unpinned settings alone. Undo in the main rack reverses it. The match requires the same contiguous module order, types, names, shelf and internal wiring. If you reorganize a voice, use the normal module controls instead.

The insertions are independent. The saved project contains its own modules, connections, pins and any embedded samples. Editing or removing a library entry later leaves the piece intact.

## Keep a sound you found

Use the module menu to pin your favorite controls. Choose **Sub-rack** in Build, check every module that belongs to the sound, then **Finish** and **Save instrument**. The file includes all cables between selected modules. Connections to the rest of the project are left open so you can use a different player, effect or mixer next time. Save the modules that create and shape the sound. Leave the original score and speakers outside your selection if you want to play new notes through it.

A **module preset** recalls settings on one module. An **instrument** may connect many modules. An **ensemble** combines several voices, often with a common space. The latter two use the same editable sub-rack file.

**Import files** accepts instrument JSON. **Import folder** looks through the chosen folder for files ending in `.opensynthrack.instrument.json` or `.stillwell.instrument.json`. One batch accepts up to 128 instruments and 40 MB total, with a 20 MB per-file ceiling. Malformed files are skipped. Duplicate names are permitted. The workshop keeps copies in this browser's local storage. If the browser runs out of room, keep your files and reimport them next session. **Open** in the normal studio also imports a single instrument and immediately inserts it.

The workshop infers connections from the exposed jacks. It can lend a loose effect a piano to process. For complex custom patches, the automatic preview can be silent or incomplete. Select **Insert voice** and wire those by hand. Only the first two exposed stereo returns selected for the preview or the last available mono return are monitored, unless the instrument already has its own output.

## A listening tour

All twenty starting instruments use original synthesis with built-in modules. They contain no recordings. The names describe the sound the designer was aiming for. Try these in pairs.

| Sounds | Listen for |
| --- | --- |
| Village Hurdy Gurdy and Boxwood Recorder | A low D and its fifth stay put while the wheel turns. The recorder has a little tap at the start of each breath. |
| Double Quill and Limewood Lute | The bright upper string of a harpsichord against two softer plucks at the same pitch. |
| Cedar Viola and Winter Consort | A single bow grows into an ensemble with a lower string and a singing upper layer. |
| Bellows Organ and Gable Choir | Pull individual pipe stops in and out, then shape a vowel. |
| Walkabout and Slide Rule | One bass snaps back like a plucked upright. The other slides between pitches like a fretless neck. |
| Oil Slick and Signal Fire | Two different ways for a filter to bounce back after the attack. |
| Sea Glass and Foundry Noon | A bright, slightly uneven chime against a low hammer and plate. |
| Brushwire and Carry Drum | A hat with snare wire behind it, then the weight of a second drumskin. |
| Tin Whistle FM and Signal from the Well | A sharp chirp against a slow turn through different waves. |
| Film of Snow and The Clock Keeps Singing | Wavering voices above a chord, then a music box with a choir inside. |

## Compose from the command line

Run these in the source edition using Node.js 22 or newer. Each command returns JSON. Add `--compact` for one line.

```sh
node opensynthrack.cjs instruments list
node opensynthrack.cjs instruments find --tags bowed,warm
node opensynthrack.cjs instruments find --role bass --character funk
node opensynthrack.cjs instruments find --kind ensemble
node opensynthrack.cjs instruments inspect slide-rule
node opensynthrack.cjs instruments audition slide-rule --seconds 8 --out bass.wav
node opensynthrack.cjs instruments new double-quill --phrase pluck --bpm 108 --out tune.opensynthrack.json
node opensynthrack.cjs instruments export sea-glass --out glass.opensynthrack.instrument.json
node opensynthrack.cjs instruments insert glass.opensynthrack.instrument.json --into tune.opensynthrack.json --out duet.opensynthrack.json
```

- **list** and **find** search the built-in bank. Add `--dir Instruments` to include nested instrument files. Check `skipped` for file errors. Search terms are matched together, with exact filters available for `--role`, `--family` and `--kind`. Use a full path to distinguish duplicate IDs or names.
- **inspect** returns the whole graph, the recommended MIDI range, exposed jacks, control ranges and available audition phrases. Its `player` map groups input jacks by the Phrase player output that drives them. The `page` group connects directly to a Phrasebook. Route `listen` to your stereo output. `monitor` is true if the voice has an output module of its own.
- **new** creates a complete playable project. **audition** renders its stereo, 48 kHz, 16-bit WAV. Both take `--phrase`, `--bpm`, `--seed`, `--shift` in semitones from −36 to 36 and `--touch` from 0 to 1 for note length. Auditions take `--seconds` from 0.1 to 180. File-writing commands replace the named output. Give each take its own filename.
- **export** writes just the instrument. **insert** copies its components to the first shelf or the shelf ID given by `--shelf`. It leaves external jacks open. Use the returned `remap`, `player` and `listen` to wire the new IDs. To complete the duet above, patch the existing player's pitch and gate to the new targets and the glass returns to a new Stereo Out. Keep levels low while combining outputs.

### Portable data

The [version 2 sub-rack](FORMAT.md) gains an optional `instrument` object. Old sub-racks open without it. No JavaScript, file paths or executable instructions are stored in this object.

| Field | Contract |
| --- | --- |
| version, id, kind | Version 1, a lowercase ASCII letter or digit followed by up to 95 lowercase letters, digits or hyphens, and either `instrument` or `ensemble` |
| family, role, tags | Family and role up to 96 characters each, then up to 24 labels of at most 48 characters |
| range, phrase, level | Ascending pair of MIDI integers 0–127, preview phrase name up to 96 characters and preview master level 0.01–1 |
| articulation, description, author | Plain text up to 256, 512 and 160 characters respectively |

Unknown preview phrase names fall back to the dance phrase. If the entire metadata block is absent, generic labels are inferred. The graph and its validated module definitions determine the actual ports and controls. The load label is a rough estimate based on module types and counts. Measure a complete project on the intended device before relying on its performance.
