# Remember a performance

## Find a song again

Open **Listen → History**. The Overview starts with your most played pieces. Change the selector to compare active time by composition, album or composer. Choose **In favorites** to see which instruments or tags occur most often in pieces you have starred. A source can be present in a patch without making a sound. These counts describe its presence, not its loudness.

Use the search box for words in the title, composer, album, playlist, tags, instrument names or playback context. Narrow the period to the past day, week, 30 days or year. Times use the start of each entry. Press **Refresh** to include time elapsed while the dialog was open.

- **Plays** records one visit to a piece. A playlist produces separate visits as it progresses. Click Favorite or Dislike to record a preference. Click again to clear it.
- **Ratings** lists current choices, including stars saved while browsing.
- **Moments** holds performances you explicitly saved. A favorite added while the current piece is playing with history enabled also requests a bookmark. If playback is paused, the rack is changing, or the edit journal is full, the rating can survive without a bookmark.

## Catch something worth keeping

1. Play an evolving piece such as [The House Remembers](../PLAY.html#x67). Wait for a passage you like.
2. Choose **Catch**, type a name under Performance bookmarks and click **Bookmark now**. For an audio keepsake, tick the box first. It saves up to eight seconds leading into that click from the current Catch buffer.
3. After reopening this studio in the same browser profile, choose **Catch → Saved moments** or **Listen → History → Moments**.
4. **Return** reconstructs the lead-in, then continues the performance. Stop cancels the rebuild. Up to four seconds of music are reconstructed per second, so returning to an hour-old moment can take 15 minutes or more.
5. **Branch** opens an editable variation at that point and adds it to the variation tree in this tab. Change something, then bookmark again to save the child as another persistent moment. Save a normal project file to carry the new settings into another studio.

The six recent shortcut buttons in Catch last for this tab. The saved collection in History persists separately. Finish recording before returning. If the worklet rejects a bookmark during a graph change, let the rack settle and try again. If its journal exceeds 8,192 edits or an estimated 16 MiB, save the current score and restart playback before making a new bookmark.

### What comes back

| Capture | Guarantee |
| --- | --- |
| **WAV** | The exact PCM16 bytes captured from the first two output channels in the recent buffer, duplicating mono. It can include a transition. The buffer arrives in blocks and can end slightly before the click. |
| **Return or Branch** | Deterministic event reconstruction uses the original seed, plan, initial controls and edits scheduled at worklet frames. It regenerates musical memory, the conductor and generator state by running the score again. The fade at the return point is new. |
| **Sound after Return** | Approximate across platforms. Speaker routing, device behavior, floating point math, past mute and pause envelopes, and the outgoing half of a crossfade can affect the result. The receipt contains one rack. |
| **Score** | An editable project with the saved settings and samples. A different engine version, sample rate or output channel count opens the score at its beginning instead of seeking. |

**Receipt JSON** exports the local replay data for inspection and archival. It can include large embedded samples, state inputs and the optional audio excerpt. The studio replays receipts from its own browser database. It does not import external worklet plans. For a portable project choose **Score**, and for the actual captured sound choose **WAV**.

## Privacy and deletion

History starts enabled on this browser. Clear **Remember plays** to finish the current log entry and stop automatic logging, including on reload. Re-enable it to start with the next play. Manual bookmarks and explicit ratings remain available. History does not record key values, pointer positions, microphone input, account identifiers or the audio stream. A receipt can contain samples already in your score, and a WAV excerpt is saved only if you request one.

**Delete** removes one entry. To erase a category, clear the search, choose **All time** and use the red button under Plays, Ratings or Moments. Confirm the count. Each category is independent. For example, deleting a rating leaves prior play events and saved moments intact. Delete all three categories to erase the full record. Close any other active studio tabs first. Only this browser profile and storage location are affected. Files you exported remain on disk.

The database lives in browser storage for the current origin. Local file storage varies by browser and location. Moving the studio, using a different browser, clearing site data, storage eviction or private browsing can remove access. If storage is unavailable, plays and ratings can last only in the current tab. A bookmark that fails to save is still available in Catch until you close the tab or replace it. Keep independent copies of important music.

## Reading the numbers

Active time approximates the time the transport was playing unmuted. Muting still advances the score. Pausing, stopping or returning through silent reconstruction contributes no active time. These durations use a monotonic browser clock. The studio cannot measure the device volume, detect headphones, or know whether the listener is in the room.

- **Recent interaction** counts active time while the tab is visible within 60 seconds of a manual selection, pointer press or key press. The remainder is unknown. Listening quietly can look like unattended playback.
- The **mean and median** use the lengths of uninterrupted active runs. A mute or pause splits a run.
- **Voluntary replay** counts explicit manual returns to the preceding track and manual restarts or replays, divided by manual starts. Automatic repeats stay separate.
- **Early exit** counts stops, skips and manual changes before 30 active seconds among plays ended by those actions. Automatic completions, interrupted checkpoints and the current play do not enter the denominator.
- **Most played** counts starts. Neither this nor a long session is proof of musical quality. A deliberate star or dislike is stronger evidence. The studio does not train a model.

## Data specification, version 1

IndexedDB database `opensynthrack-listening` has four stores keyed by `id`. The on/off preference uses `opensynthrack.history.enabled.v1` in local storage. Plays are checkpointed on changes to pause or mute, ratings, bookmarks, tab visibility and every 15 seconds. A crash can leave a row with a null stop time. Treat the last checkpoint as a lower bound.

**History JSON** exports the filtered `plays`, `ratings` and `moments` arrays with `version` and `exported`. Filters apply separately to each array. The CSV button exports the visible category with a header row, quoted UTF-8 cells, CRLF rows, empty cells for null values, and nested arrays and objects encoded as JSON. A leading apostrophe protects spreadsheet cells that resemble formulas. Prefer JSON for lossless analysis.

For SQLite ingestion, make one table per array. Store UTC timestamps as ISO 8601 text, durations and frame positions as integers, booleans as 0 or 1 and nested values as JSON text. Use the identifiers below to join rather than matching titles. A filtered or deleted counterpart may be absent.

| Store | Fields and interpretation |
| --- | --- |
| `plays` | `id` is the visit UUID. `trackId`, `albumId`, `composerId`, `title`, `album`, `composer`, `compositionVersion`, `tags`, `instruments` describe the selection. Composer text is the fallback identifier. Without a declared composition version, the score format version is used. |
| Play identity | `contentHash` is SHA-256 over UTF-8 JSON of the normalized score as played at the start, including the selected performance seed. Null means unavailable or pending. `engineVersion`, `seed`, `initialState`, `mode`, `playlist`, `transition`, `profile` describe this rendition. |
| Play timing | `started`, `updated`, `stopped`, `elapsedMs`, `playbackMs`, `activeMs`, `engagedMs`, `runsMs`. Elapsed includes pauses, playback excludes them, active also excludes mute, engaged is the recent-interaction estimate. Integer rounding can differ by a few milliseconds. |
| Play actions | `selection`, `manual`, `replay`, `reason`, `rating`. `events` contains up to 1,024 changes per play with elapsed `ms`, `type` and event-specific values. Types include parameter, external, patch, rewire, mute, pause, rating and bookmark. A bookmark links to `receiptId`. `droppedEvents` counts excess events. Rewires are markers here. The performance journal carries the full graph changes. |
| `ratings` | One current record per composition, keyed by track identifier. `value` is 1 for favorite or −1 for dislike. Clearing a choice deletes this row. The timestamp is the last choice. |
| `moments` | Receipt UUID, optional `parent` receipt UUID and `sessionId` play UUID, name, track metadata, timestamp, version, engine, seed, score hash at capture, frame, sample rate in Hz (`rate`), channel count and a `clip` flag. |
| `plans` | Same UUID as the moment. The project, original worklet plan, state variables, frame-indexed journal, estimated journal bytes and optional WAV payload live here. These are excluded from general history exports. |

In a receipt export, `format` is `opensynthrack.performance`. The `dependencies` object names the bundled engine version, project format and module types. Versions of the built-in modules travel with the engine. Native buffers are represented by `array` type and `base64` bytes. The journal uses absolute sample frames from the original plan and preserves message order at the same frame.
