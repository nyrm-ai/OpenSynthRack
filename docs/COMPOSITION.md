# Composing with OpenSynthRack

## The House Remembers

[Start x67](../PLAY.html#x67) and press **Play**, or [hear the opening three minutes](../auditions/Studio/The%20House%20Remembers.wav). Headphones help separate the rooms. The [editable project](../compositions/The%20House%20Remembers.opensynthrack.json) carries the same music without the lesson.

The piano has six scraps of paper. The first reads **D, A, F, E**. Listen for the long first note and the short second one. The low string answers after the piano finishes, turning the upward jump downward. A few bars later a glint of metal borrows just the beginning.

- **0:04** · Listen below the piano for the bow. Turn **Will they answer?** down, then wait for a new call. A tense room can still coax a reply.
- **0:42** · The choir stretches a page from three calls ago over four bars. In **The room that learns**, choose **Inspect memories** on Old photographs. Listen to one page alone, then change **How far back?** to zero for the next visit.
- **1:02** · The door starts closing. Follow the tails of the sound until all you hear is the low foundation and the rooms ringing.
- **30:00** · The opening call returns an octave higher, at half speed, on a breath instrument. It has waited 1,980 beats at 66 beats per minute. Changing tempo changes the wait. [Hear the return with its surroundings](../auditions/Studio/The%20House%20Remembers%20-%20Return.wav).

The six rooms have weighted exits. They can be revisited in a different order. **Length of stay** changes future movement lengths. **Distance** changes the echo around the nearer instruments. The low foundation has its own stereo path and continues when the other players withdraw. The music keeps running until stopped. These WAVs are excerpts with a short fade at the end.

## Your first exchange

1. Open [The mirrored orchard](../PLAY.html#x60). Hum the piano's opening. Press B to let the bird follow the same shape, then A to turn its jumps upside down again.
2. Find **Windfall → Edit phrases**. Put `C4 G4` in one cell for a chord and a dash in another for a rest. Try **Hear this page**. This is a short piano preview, up to 30 seconds. **Apply score** lets the whole rack play it. Undo works here too.
3. A violet cable can carry a whole page. Follow **Page → In** on the first Phrase player. Its **Notes** cable delivers one step at a time to the prepared piano. The same page travels through the transformer and responder to another player. Try **Opening** with two steps. Let the bird finish your sentence.
4. Choose **Build it step by step** to repatch the example with guided connections. Save first if you want to keep edits. For a challenge, use just a Phrasebook, a Phrase player, a Prepared piano and Stereo Out. Connect Page → In, Notes → In and Out → Left, then add a second player.

Every new page starts its player over. If the last notes of a slowed answer disappear, increase **Rest after**, leave more time between triggers or give overlapping lines separate players. To play an older instrument, take **Pitch**, **Gate** and **Accent** from the player. Pitch follows the first note of each chord. In the other direction, Note bridge turns a pitch and gate into a one-step message.

## Twelve things to try after the first exchange

Open **Learn → Learning to compose** for 13 listening challenges. Each starts from a playable rack. Change the highlighted control, compare the two settings, then try the exercise by ear. The rebuilding option starts the original guided patch. It asks about unsaved edits first.

| Start here | Experiment |
| --- | --- |
| [x60](../PLAY.html#x60) | Hold one page still. How much of the ending can you change before the tune sounds unfamiliar? |
| [x61](../PLAY.html#x61) | Turn Travel down on Small footsteps. Listen for the note that stays in place when the others move. |
| **One tune, four feelings** | Hum C, B, G, F. Try Comfort, Threat, Longing and Triumph for four bars each. These change the choir chords and tone. The piano bypasses the scale and ending modules so its pitches stay fixed. |
| [x62](../PLAY.html#x62) | Ask for a page from two turns ago. Turn off Rain to hear the exact notes the recipient learned. |
| [x63](../PLAY.html#x63) | Let both adults play at once and listen for the child interrupting them. |
| [x64](../PLAY.html#x64) | Remove the metal ring. Which part of the sound tells you the size of the object? |
| [x65](../PLAY.html#x65) | Give Wrong turn your own interval recipe. Try 0 7 in the calm row and 1 6 11 in the tense row. Choose My intervals. |
| [x66](../PLAY.html#x66) | Give Mist two possible exits. More weight makes an exit more likely. A row of zeros moves on in order. |
| [x59](../PLAY.html#x59) | Rebuild The Bell Below. Its 51 connections show how to make a conversation using ordinary clocks and gates. |
| [x67](../PLAY.html#x67) | Press B. Can you still hear the piano in the far room after it leaves the near one? |
| **Catch** | Keep a page, edit just the final note and let a different instrument play it. |
| **Variation tree** | Save two branches from the same parent. Return to the first and borrow just the second one's instrument controls. |

## Memory and a safety net

**Musical memory** stores up to 32 pages. Changing capacity clears the collection. Keep **Collect bars** at zero for full pages. For individual steps from a player or Note bridge, choose one to eight bars. Collection starts on the first note and keeps up to 64 onsets per window. A Store cable chooses when to file the held page. In **First per section**, a Store pulse arms the next arrival. A Read cable requests playback. With neither cable the memory can write and read automatically.

**Pages ago** counts back from the newest page. **Minimum age** and **Forget after** filter playback in seconds. A forgotten page may still be visible until overwritten. **Most heard** favors frequent pitches and rhythms in the collection. **First** protects the first page for this run. To keep one across restarts, inspect the memories, name a page, choose a Phrasebook and select **Keep in Phrasebook**. Save your project.

**Catch** keeps one minute of the first two output channels by default. Choose 15 seconds, one minute or five minutes before you start. Changing duration clears the buffer. The audio comes from the rack itself. It needs no microphone. A download uses whatever duration has filled so far. For a multichannel take use **Rec**.

The note log includes recent Phrase player and Step sequencer events, up to 8,192. Choose a player to recover its last 16 onsets as a page. Gaps are measured in beats. The last step uses its own duration. The note log cannot recover an oscillator, an effect tail or the original mix. Save the WAV as well when the sound matters.

**Bookmark now** saves a moment locally. Catch keeps six recent shortcuts in this tab. Open **Saved moments** to revisit, export, rename or branch [persistent bookmarks](HISTORY.md) across restarts. The engine rebuilds the original performance from the seed and timed edits in silence at up to four times normal speed. Stop cancels. Very long restores take time. A bookmark needs a settled rack and a replay log within 8,192 edits and an estimated 16 MiB. Finish a recording before returning.

**Keep branch** saves the editable rack and live test values. Return to a parent to start another branch. A star helps identify favorites. **Borrow dials** copies settings for the matching modules selected with Sub-rack. The tree keeps the newest 32 entries in this tab. Save a favorite rack to disk before closing. Save and Open start playback from the beginning.

## Give the game a musical rule

Open [A red door](../PLAY.html#x65), then **Adrenaline → Edit rules**. The dropdowns write a line for you. Or replace the rules with this example and apply the score.

```text
wound = 1 - hp
threat = clamp(enemies / 5 + boss * 0.7)
x = wound * threat
y = wound * (1 - threat)
z = choose(elapsedMinutes > 12 and focus < 0.25, 1, 0)
```

X raises harmonic friction when a wounded player is threatened. Y rises as that danger clears. Send Y to a second voice. Try the two Low HP presets in the Game Cartridge tester. To decide once per phrase, patch a player's **Done** to **Clock**. Without a clock, rules run initially and every 128 frames.

Inputs include `a b c d`, `hp` or `health`, `enemies` (count), `boss` (0 or 1), `danger focus tension intensity`, `beat bar seconds elapsedMinutes count threshold`. Count advances on a clock edge. Results `x y z` carry over between evaluations and are limited to ±4 at the sockets. Glide and Max change smooth their motion. Gate listens to X with a dead band around Switch at.

Use one assignment per line, with named intermediate results, arithmetic, comparisons, `and or not`, `abs sin min max pow step clamp smooth chance choose lerp`. Clamp limits values to 0–1. Smooth rounds that curve. Chance takes a probability and makes a seeded draw each evaluation. Choose accepts a condition and two values. Lerp blends from its first value toward its second by the third. The editor accepts a bounded expression language with no scripting or file access.

See the [module reference](MODULES.md), [score format](FORMAT.md) and [authoring and analysis tools](AGENT-COMPOSING.md).
