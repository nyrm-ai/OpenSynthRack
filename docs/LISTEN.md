# Give the music an evening

Open [Listen](../PLAY.html#listen). Start at a low volume. Press a song title for one performance. Its rack runs until you stop it. To hear a set instead, choose a collection and **Play selection**. The built-in Empty Rack is a silent starting point and is skipped when making a queue.

## Three ways to try it

1. **A short tour.** Search for "drone", choose **Timing & order**, set both track lengths to 30 seconds and the session to 3 minutes. Choose Shuffle, a 3 second crossfade and Next bar. Apply and press Play selection. Listen for the previous harmony under the new opening.
2. **Wind down for an hour.** Clear the queue. Use the + next to a few favorites, then set lengths to 360 and 720 seconds, the session to 60 minutes, order to Wind down and repeat to Queue. Choose Play queue. This works best when the composer supplied energy scores. Otherwise the player estimates energy from tempo.
3. **An hour per piece.** Set both track lengths to 3600 seconds and the session to zero for no time limit. Choose In order, turn off suggested track durations and select Repeat off to stop after one pass. To stay with one track and restart it every hour, choose Repeat track.

The timing settings apply to the next session. **Playlists** saves the queue and its settings in this browser. Export JSON for use on another machine. A playlist is a list of stable score IDs and does not contain audio or project data. Bring the originating music folders too. Unavailable tracks appear as missing and are skipped. A new **Play selection** replaces your working queue, so save a named copy first.

Use the arrows to move queued songs. Changing the running queue keeps the current track playing when it remains in the list. Removing it or clearing the queue leaves the current song playing on its own. Previous revisits a track you actually heard. Skip moves forward using the selected order.

**Pause** holds the musical clock. **Mute** lets the music continue quietly. Neither counts as active listening. The listening volume slider affects monitoring across songs and workspaces. It leaves the score, recording and exports alone. Double-click it to return to full monitor level. Select **History** to inspect or disable [local listening records](HISTORY.md).

## Change the sound

Choose **Perform** while the music plays. The large sliders come from the composer's pinned controls. Open an instrument below to reach the rest of its knobs. Try **Snapshots** before changing several settings. Use **Build** to see the wiring and pin a control through a module's ••• menu. Switching views leaves the same live rack running.

Editing a score or starting a recording ends automatic changes to protect the current work. Save the score before restarting a queue. Wait for a crossfade to finish before recording individual stems. **Catch** can preserve a short stereo excerpt of the transition.

## Add an album

Select **Folders…** and drop a folder into the marked area or click **Choose folder**. Include the scores, optional album.json and optional cover picture. The browser stores a local copy in IndexedDB. Reimport to update it. **Forget** removes the browser copy without deleting your files. Storage limits, private browsing and moving the studio may make local data unavailable. Keep the original files.

For automatic discovery with the optional Python launcher, create a Music folder beside PLAY.html and place your album folders inside. Start the launcher and open the local studio. Use **Folders… → Refresh Music folder** to rescan after changes. Direct opening from disk requires explicit folder access. The hosted studio cannot browse your local directories. Imported scores appear in both Listen and the project picker.

A folder of scores works without any manifest. Names with numbers sort naturally. Nested folders form albums, with an optional Scores subfolder for the music. For example, an album called Late Train might contain album.json, cover.jpg and a Scores folder holding the two files below.

```json
{
  "format": 1,
  "id": "late-train",
  "title": "Late Train",
  "composer": "River",
  "composerId": "river",
  "credits": "Music and cover by River",
  "description": "The platform is empty. The station lights hum.",
  "cover": "cover.jpg",
  "tags": ["night", "strings"],
  "tracks": [
    {
      "file": "Scores/01 - Station.opensynthrack.json",
      "id": "station",
      "version": "1.0",
      "notes": "The low string answers the second bell.",
      "instructions": "Turn Distance down to bring it nearer.",
      "key": "D",
      "mode": "Dorian",
      "energy": 0.35,
      "seconds": 420,
      "exitBars": 4,
      "transition": "blend",
      "fade": 8,
      "weight": 2
    },
    "Scores/02 - Arrival.opensynthrack.json"
  ]
}
```

Use relative paths with forward slashes. Keep an ID unique and stable even if the display title changes. Without IDs the folder and filenames identify a song. Reimport the same folder level to retain those identifiers. The manifest orders the listed tracks first. Other scores follow in filename order. Malformed scores are skipped with warnings. Cover art can be local JPEG, PNG or WebP, up to 4 MiB. The scan accepts up to 1,024 files and 128 MiB of data. Ignore hidden directories and keep unrelated files out of the music folder.

## How a set changes

- **In order** follows the list. **Shuffle** avoids recently played entries. **Weighted** uses each track's weight from 0 to 100. Positive weights favor earlier selection. A zero can still play after other choices run out.
- **Similar sounds** favors nearby tempos, matching key and mode, shared tags and similar musical characteristics. **Explore** favors changes of album and increasing tension. These are selection heuristics, not key detection or live beat matching.
- A composer can provide energy, tension, density, brightness and warmth from zero to one at album or track level. A track overrides album defaults. Suggested durations are seconds. An artist transition can be blend, dip or cut. The dip option fades out before starting the incoming graph and works well on slower devices.
- Crossfade lets the outgoing score continue under the new performance. Gain follows an equal-power curve with extra headroom in the middle. There are at most two synthesis graphs for the player. Quick switch uses the studio's short safety ramp. The requested fade length is limited to 40% of the incoming duration and at most 30 seconds.
- **Change at** allows a short wait for a four-beat bar or a group of bars. A declared exitBars value sets the suggested phrase grid. Time limit bypasses that wait. The wait is bounded to 24 seconds or 30% of a track, whichever is less. The session limit takes precedence. The player uses worklet clock reports, so a backgrounded or busy browser may begin a change late. Keep the tab open and prevent device sleep for extended listening.

## Give a composition three performances

In Build, select **Save → Playback profiles**. Choose **Fresh seeds only** to keep the controls fixed. For a wider range, choose **Fresh seeds and bounded controls** and set how far tempo, swing and intensity may move from the current values. Living uses up to half that distance. Unbound uses up to the full distance. Canonical remembers the saved seed. Save the file into an album and import that folder. Try the profiles from **Timing & order**. If you leave the selection alone, Save preserves authored profiles.

The score's optional profiles object is independent of the album. For example, add this field at the top level of a version 2 project.

```json
"profiles": {
  "canonical": { "seed": 2718 },
  "living": { "intensity": [0.42, 0.62] },
  "unbound": { "intensity": [0.2, 0.9], "bpm": [76, 104], "swing": [0, 0.2] }
}
```

In a queue, **Canonical** uses the reference seed and any fixed ranges. **Living** and **Unbound** draw a fresh seed unless specified, then use that seed to choose within the authored ranges. Choose narrower ranges for Living and reserve adventurous settings for Unbound. Tempo stays between 40 and 200, swing between 0 and 0.48, and intensity between 0 and 1. The manifest field profile selects a default for As written. Scores without profiles retain their saved sound. Opening a score in Build loads the original settings.

Playlists use format 1 with name, tracks and settings. A song ID in this example is music/late-train/station. Use [the CLI](AGENT-COMPOSING.md) to discover identifiers. The playlist controls which performances to start. Save a [receipt](HISTORY.md) for the particular take that made you stop and listen.
