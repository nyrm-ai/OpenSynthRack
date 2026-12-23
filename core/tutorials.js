'use strict';
// Build-from-scratch interactive workshops: start from an EMPTY rack, pick each
// module from the library with optional "Compare alternatives" pop-outs, place
// it on a shelf, wire it step by step, press Play to hear milestones, and layer effects.
const Tutorials = (() => {
  const comparisons = {
    clocks: {
      title: 'Why Clock? Comparing OpenSynthRack’s timing tools',
      intro: 'Modular racks do not have a hidden timeline running behind every box — you choose how time flows. Here is when you would reach for each timing module:',
      items: [
        ['Clock (what we are adding)', 'The simplest master drummer. It turns global Tempo into steady quarter-, eighth-, or sixteenth-note pulses, plus bar pulses every 4 beats. Almost every rhythmic patch starts here.'],
        ['Clock divider', 'Slows an existing Clock down (for example, letting only 1 out of every 4 or 7 pulses through). Great for bass changes or polyrhythms, but it needs a Clock feeding it first.'],
        ['Euclidean rhythm', 'Takes a Clock and automatically spreads a chosen number of drum hits evenly around a loop (like 5 hits in 8 steps). Amazing for instant grooves — still needs a Clock driving it.'],
        ['Probability gate', 'Flips a weighted coin on each incoming pulse, sending hits down either a main path or a skip path for spontaneous call-and-response.'],
        ['Step sequencer', 'Plays a row of up to 16 chosen notes and rests one pulse at a time. Needs a Clock to tell it when to step forward.'],
        ['Scene arranger', 'Acts like a song conductor over long stretches (8–32 bars at a time), shifting overall volume, brightness, density, and key across sections.']
      ]
    },
    drums: {
      title: 'Choosing a first sound: Drums & percussion',
      intro: 'Each drum box in OpenSynthRack triggers its own self-contained hit the moment a coral Gate pulse arrives — no separate volume envelope needed:',
      items: [
        ['Kick (what we are adding)', 'Deep, warm heartbeat thump. Easy to hear immediately so you can verify your Clock is working.'],
        ['Snare', 'Pitched drum head plus crisp rattling wires — ideal on beats 2 and 4.'],
        ['Closed hat & Open hat', 'Bright metallic cymbal ticks and longer washes. Patching Closed hat’s rhythm into Open hat’s Choke socket makes it snap shut like a real hi-hat pedal.'],
        ['Floor tom & Steel plate', 'Deep resonant tom fills and clangy metallic strikes for cinematic or industrial accents.']
      ]
    },
    outputs: {
      title: 'Getting sound to your speakers: Output boxes',
      intro: 'Every sound in a modular rack stays silent until its amber Audio cable reaches one of these three output boxes:',
      items: [
        ['Stereo Out (what we are adding)', 'The everyday standard. Plugging just one cable into Left plays evenly in both speakers; plugging Left and Right gives true stereo width.'],
        ['Spatial Pan', 'Places a single mono voice anywhere around a 2D room (left, right, front, back, close, far) — great for surround setups or binaural headphones.'],
        ['Direct Out', 'Sends a voice straight to one specific numbered speaker channel (like sending sub bass strictly to a subwoofer).']
      ]
    },
    melody: {
      title: 'Choosing a melodic sound maker',
      intro: 'OpenSynthRack offers several ways to turn pitch cables into musical notes:',
      items: [
        ['Plucked string (what we are adding)', 'Triggers and fades out naturally like a harp or guitar on every gate — super beginner-friendly because you do not need a separate envelope and VCA just to get distinct notes.'],
        ['Analog VCO / Wavetable / Supersaw', 'Continuous sound makers that hum forever until you shape them with an ADSR envelope and Amplifier (VCA). Incredible control over how notes swell and bite.'],
        ['FM pair', 'Great for bells, chimes, electric pianos, and shimmering metallic tones.'],
        ['Sampler & Granular cloud', 'Play back recorded sounds (or the built-in bell) forward, looped, reversed, or scattered into an ambient cloud.']
      ]
    },
    space: {
      title: 'Choosing an effect to bring your rack to life',
      intro: 'Effects reshape raw sounds into finished instruments. Here are the main families:',
      items: [
        ['Echo + hall (what we are adding)', 'Bouncing left/right repeats plus a smooth room space — instantly turns dry notes into a lush stereo environment.'],
        ['Shimmer reverb', 'Adds a dreamy, octave-higher halo behind quiet notes for cinematic ambient tails.'],
        ['Resonant filter & Vintage ladder', 'Sculpt harsh brightness into warm, singing tones (Vintage ladder is steeper and creamier).'],
        ['Overdrive, Fuzz & Tube warmth', 'Add grit or gentle analog glow — Tube warmth is velvety and subtle, Overdrive is guitar-amp crunch, Fuzz is heavy vintage snarl.'],
        ['Rhythm chopper', 'Carves clock-synced rhythmic dropouts and stutters into loops, reversed bells, or drones.']
      ]
    },
    samplers: {
      title: 'Sampler vs. Granular cloud',
      intro: 'Both boxes play the built-in bell by default, load audio files from disk, and let you record live audio with the ● Record… button:',
      items: [
        ['Sampler (what we are adding)', 'Plays a clear slice of your recording whenever a gate arrives — forward, looping, or in Reverse (which turns a struck bell into a dramatic backward swell!).'],
        ['Granular cloud', 'Breaks a recording into dozens of tiny overlapping slivers that drift into an endless misty cloud — great when you want texture instead of a distinct rhythm.']
      ]
    },
    drones: {
      title: 'Chord drone vs. Evolving chord',
      intro: 'Both modules sing a full five-note chord with no sequencer required:',
      items: [
        ['Evolving chord (what we are adding)', 'Glides smoothly between two different keys (Key A ↔ Key B), creates true stereo binaural beats between your ears, and sends its current Key out on a blue CV cable so other voices can follow it.'],
        ['Chord drone', 'A lighter mono five-note pad with four classic voicings — great for a simple stable background bed.']
      ]
    },
    filters: {
      title: 'Resonant filter vs. Vintage ladder',
      intro: 'Both shape brightness by removing high frequencies above Cutoff:',
      items: [
        ['Vintage ladder (what we are adding)', 'A steeper 4-stage low-pass filter with warm internal Drive and singing Resonance — ideal for deep, creamy drones and analog bass.'],
        ['Resonant filter', 'A clean, flexible 2-stage filter that can switch between Low-pass, High-pass, Band-pass, and Notch shapes.']
      ]
    },
    adaptive: {
      title: 'Scene arranger vs. State mapper vs. Intensity',
      intro: 'OpenSynthRack gives you three complementary ways to make music adapt over time:',
      items: [
        ['State mapper (what we are adding)', 'Reads a live named variable (Tension, Danger, Health, Focus — testable right on the panel or sent by a game) and shapes it with curves, smooth gliding, beat sync, and a non-flickering threshold switch.'],
        ['Scene arranger', 'Moves autonomously through numbered song sections (like Drift → Rise → Fall) using weighted probabilities after a set number of bars.'],
        ['Global Intensity', 'One top-bar slider (0–100%) that nudges arrangements and any State mapper set to Intensity.']
      ]
    }
  };

  const workshops = [
    {
      id: 'scratch-first',
      title: 'Build your first rack from scratch',
      subtitle: 'Empty rack → Clock → Hear the pulse → Add melody → Mix → Add space',
      bpm: 102,
      steps: [
        {
          kind: 'add', type: 'clock', alias: 'clk', compare: 'clocks',
          heading: '1. Start with a timekeeper (Clock)',
          why: 'Every rhythmic patch starts with something that counts the beat. Open the Module library on the left, look under Sequencing, and add a Clock onto the shelf. It will send steady coral pulses that keep every other box in time.'
        },
        {
          kind: 'add', type: 'kick', alias: 'bd', compare: 'drums',
          heading: '2. Add a Kick drum so we can hear the pulse',
          why: 'A Clock is silent by itself — it only sends timing signals. Add a Kick drum (under Drums) so each pulse strikes a deep bass drum we can immediately hear.'
        },
        {
          kind: 'add', type: 'output', alias: 'out', compare: 'outputs',
          heading: '3. Add Stereo Out to connect to your speakers',
          why: 'In modular synthesis, sound stays inside the boxes until it reaches an output module. Add Stereo Out (under Mix & space) onto your shelf.'
        },
        {
          kind: 'wire', from: ['clk', 'tick'], to: ['bd', 'gate'],
          heading: '4. Connect the Clock pulse to the Kick drum',
          why: 'Tap Clock’s filled coral tick socket, then tap Kick’s hollow gate socket (or click Patch it). Coral cables carry timing — each tick now tells the Kick drum when to strike.'
        },
        {
          kind: 'wire', from: ['bd', 'out'], to: ['out', 'left'],
          heading: '5. Send the Kick drum to your speakers',
          why: 'Connect Kick’s amber audio out to Stereo Out’s left input. Whenever only one input of Stereo Out is plugged in, OpenSynthRack automatically centers that sound in both speakers.'
        },
        {
          kind: 'play',
          heading: '6. Press Play — hear your first pulse!',
          why: 'Press Play at the top! You just assembled a working drum pulse from a completely empty board. Leave it playing while we build a melody on top of it.'
        },
        {
          kind: 'add', type: 'seq', alias: 'seq', compare: 'clocks',
          heading: '7. Add a Step sequencer for a melody',
          why: 'Now we want real musical notes. Add a Step sequencer (under Sequencing). Each clock tick will step through its 16 note slots one by one.'
        },
        {
          kind: 'add', type: 'pluck', alias: 'str', compare: 'melody',
          heading: '8. Add a Plucked string to play those notes',
          why: 'A Step sequencer sends instructions (which note and when), not sound. Add Plucked string (under Sources) — it rings out naturally like a harp on every gate.'
        },
        {
          kind: 'wire', from: ['clk', 'tick'], to: ['seq', 'clock'],
          heading: '9. Sync the Step sequencer to your Clock',
          why: 'One sending socket can feed as many destinations as you want! Plug Clock tick into Step sequencer clock so your melody marches in lockstep with the kick.'
        },
        {
          kind: 'wire', from: ['seq', 'pitch'], to: ['str', 'pitch'],
          heading: '10. Connect Pitch (which note to play)',
          why: 'Modular synths separate WHICH note plays from WHEN it plays. This blue CV cable carries the note pitches from the sequencer into the string.'
        },
        {
          kind: 'wire', from: ['seq', 'gate'], to: ['str', 'gate'],
          heading: '11. Connect Gate (when to pluck the string)',
          why: 'This coral Gate cable actually plucks the string on every non-rest step. Try tapping any light on the Step sequencer later to add rests without stopping playback!'
        },
        {
          kind: 'add', type: 'mix', alias: 'mx',
          heading: '12. Add a Mixer to combine drums and melody',
          why: 'Each input jack only accepts one cable, so we need a Mixer (under Mix & space) to blend our Kick drum and Plucked string together with separate volume knobs.'
        },
        {
          kind: 'wire', from: ['bd', 'out'], to: ['mx', 'a'],
          heading: '13. Plug the Kick into Mixer channel A',
          why: 'Move the Kick drum into channel A of the Mixer so it gets its own volume dial.'
        },
        {
          kind: 'wire', from: ['str', 'out'], to: ['mx', 'b'],
          heading: '14. Plug the Plucked string into Mixer channel B',
          why: 'Now both voices are blended inside the Mixer! Next, let’s send that mix through an effect before reaching the speakers.'
        },
        {
          kind: 'add', type: 'echo', alias: 'ech', compare: 'space',
          heading: '15. Add Echo + hall for depth and stereo space',
          why: 'Dry sounds feel flat right against your face. Add Echo + hall (under Mix & space) to add bouncing left/right repeats and a spacious room tail.'
        },
        {
          kind: 'wire', from: ['mx', 'sum'], to: ['ech', 'in'],
          heading: '16. Feed the mixed instrument into Echo + hall',
          why: 'Send the Mixer’s combined sum into Echo + hall so both the kick and harp share the same room.'
        },
        {
          kind: 'wire', from: ['ech', 'left'], to: ['out', 'left'],
          heading: '17. Connect Echo Left → Stereo Out Left',
          why: 'Notice plugging into Stereo Out Left cleanly replaces the old Kick cable automatically.'
        },
        {
          kind: 'wire', from: ['ech', 'right'], to: ['out', 'right'],
          heading: '18. Connect Echo Right → Stereo Out Right',
          why: 'With both Left and Right plugged in, you now hear true stereo echoes bouncing across the room. You just built a complete modular studio rack from scratch!'
        }
      ]
    },
    {
      id: 'scratch-sample-dropouts',
      title: 'Reversed samples, live recording & timed dropouts',
      subtitle: 'Empty rack → Clock → Sampler (Reverse + Record) → Rhythm Chopper → Echo',
      bpm: 104,
      steps: [
        {
          kind: 'add', type: 'clock', alias: 'clk', compare: 'clocks',
          heading: '1. Start with a Clock',
          why: 'Add a Clock (Sequencing). We’ll use its slow bar pulse to trigger a big reversed sound, and its fast tick pulse to slice rhythmic dropouts into it.'
        },
        {
          kind: 'add', type: 'sampler', alias: 'smp', compare: 'samplers',
          heading: '2. Add a Sampler (your bell & live recorder)',
          why: 'Add Sampler (Sources). It comes with a built-in bell right away — and once running locally via Start-OpenSynthRack.bat, its ● Record… button lets you record directly from a microphone, instrument interface, or DAW!'
        },
        {
          kind: 'param', alias: 'smp', key: 'mode', value: 2,
          heading: '3. Flip Sampler Play mode to Reverse',
          why: 'Change Play from One shot to Reverse. Playing a struck sound backward turns the fading tail into a hypnotic, swelling crescendo.'
        },
        {
          kind: 'add', type: 'chop', alias: 'chp', compare: 'space',
          heading: '4. Add Rhythm chopper for timed dropouts',
          why: 'Add Rhythm chopper (Effects). This slices smooth, click-free silent gaps into your reversed sample in exact time with the beat.'
        },
        {
          kind: 'add', type: 'echo', alias: 'ech', compare: 'space',
          heading: '5. Add Echo + hall to catch the chopped fragments',
          why: 'Echo + hall turns each chopped fragment into floating left/right ripples that overlap across the silent dropouts.'
        },
        {
          kind: 'add', type: 'output', alias: 'out', compare: 'outputs',
          heading: '6. Add Stereo Out',
          why: 'Add Stereo Out (Mix & space) so we can hear our stereo echoes.'
        },
        {
          kind: 'wire', from: ['clk', 'bar'], to: ['smp', 'gate'],
          heading: '7. Trigger the reversed sample every bar',
          why: 'Connect Clock bar → Sampler gate so a fresh backward swell launches cleanly every 4 beats.'
        },
        {
          kind: 'wire', from: ['clk', 'tick'], to: ['chp', 'clock'],
          heading: '8. Sync Rhythm chopper to the fast ticks',
          why: 'Connect Clock tick → Rhythm chopper clock so every dropout lands tightly on the sixteenth-note grid.'
        },
        {
          kind: 'wire', from: ['smp', 'out'], to: ['chp', 'in'],
          heading: '9. Run Sampler audio through Rhythm chopper',
          why: 'Now the unbroken reversed swell gets sliced with rhythmic dropouts.'
        },
        {
          kind: 'wire', from: ['chp', 'out'], to: ['ech', 'in'],
          heading: '10. Send chopped audio into Echo + hall',
          why: 'Each surviving slice now bounces around the hall.'
        },
        {
          kind: 'wire', from: ['ech', 'left'], to: ['out', 'left'],
          heading: '11. Wire Echo Left → Stereo Out Left',
          why: 'Connect the left stereo echo return.'
        },
        {
          kind: 'wire', from: ['ech', 'right'], to: ['out', 'right'],
          heading: '12. Wire Echo Right → Stereo Out Right',
          why: 'Connect the right stereo echo return.'
        },
        {
          kind: 'play',
          heading: '13. Press Play & experiment!',
          why: 'Press Play to hear the reversed bell sliced by timed dropouts! Try turning Dropout, Style, or Softness on Rhythm chopper — or click ● Record… on Sampler to capture your own voice or instrument.'
        }
      ]
    },
    {
      id: 'scratch-evolving-drone',
      title: 'Two-key binaural drone & Control Blending',
      subtitle: 'Empty rack → Evolving chord → Vintage ladder → Tube warmth → Blended LFO + Chaos',
      bpm: 72,
      steps: [
        {
          kind: 'add', type: 'harmony', alias: 'drm', compare: 'drones',
          heading: '1. Add Evolving chord (two keys + binaural beats)',
          why: 'Add Evolving chord (Sources). It sings a rich five-note stereo drone that can glide smoothly between Key A (D minor) and Key B (F minor), with a gentle 4.5 Hz binaural shimmer between left and right ears.'
        },
        {
          kind: 'add', type: 'ladder', alias: 'lad', compare: 'filters',
          heading: '2. Add Vintage ladder filter for warm depth',
          why: 'Add Vintage ladder (Effects) to sculpt the drone with creamy 4-stage analog warmth.'
        },
        {
          kind: 'add', type: 'tube', alias: 'tb', compare: 'space',
          heading: '3. Add Tube warmth for analog glow',
          why: 'Add Tube warmth (Effects) after the filter to round peaks with subtle, velvety glow.'
        },
        {
          kind: 'add', type: 'output', alias: 'out', compare: 'outputs',
          heading: '4. Add Stereo Out',
          why: 'Add Stereo Out (Mix & space). We’ll feed our filtered left signal and direct right binaural channel (or stereo pair) to preserve wide depth.'
        },
        {
          kind: 'wire', from: ['drm', 'left'], to: ['lad', 'in'],
          heading: '5. Run Evolving chord Left through Vintage ladder',
          why: 'Send the left ear of the drone through the warm ladder filter.'
        },
        {
          kind: 'wire', from: ['lad', 'out'], to: ['tb', 'in'],
          heading: '6. Warm the filtered drone through Tube warmth',
          why: 'Stacking Tube warmth after Vintage ladder adds rich studio weight.'
        },
        {
          kind: 'wire', from: ['tb', 'out'], to: ['out', 'left'],
          heading: '7. Send Tube warmth to Stereo Out Left',
          why: 'Connect the warm filtered side to Left.'
        },
        {
          kind: 'wire', from: ['drm', 'right'], to: ['out', 'right'],
          heading: '8. Send Evolving chord Right to Stereo Out Right',
          why: 'Keeping Right on its own path preserves the binaural beat difference between ears AND gives an organic left/right tonal contrast!'
        },
        {
          kind: 'play',
          heading: '9. Press Play to hear the binaural drone',
          why: 'Put on headphones if you have them and press Play! Now let’s make it evolve on its own forever using two movements blended together.'
        },
        {
          kind: 'add', type: 'slow', alias: 'slw',
          heading: '10. Add a Long cycle LFO (slow tide)',
          why: 'Add Long cycle LFO (Modulation). This creates a slow wave spanning minutes so the harmony breathes gradually instead of looping quickly.'
        },
        {
          kind: 'add', type: 'chaos', alias: 'chs',
          heading: '11. Add Chaotic motion (living unpredictability)',
          why: 'Add Chaotic motion (Modulation). Unlike a repeating wave, Chaos wanders organically so the soundscape never repeats the exact same way twice.'
        },
        {
          kind: 'add', type: 'cvmix', alias: 'cmx',
          heading: '12. Add Control blender to combine both motions',
          why: 'Since Vintage ladder only has one CV socket, add Control blender (Utilities) to mix the slow tide and the chaotic wander onto one cable!'
        },
        {
          kind: 'wire', from: ['slw', 'out'], to: ['drm', 'morphCV'],
          heading: '13. Let the slow tide glide Key A ↔ Key B',
          why: 'Plug Long cycle LFO into Evolving chord’s morph input so the entire drone slowly drifts between D minor and F minor.'
        },
        {
          kind: 'wire', from: ['slw', 'out'], to: ['cmx', 'a'],
          heading: '14. Send the slow tide into Control blender A',
          why: 'One LFO can feed multiple places at once! Send a copy into Control blender channel A.'
        },
        {
          kind: 'wire', from: ['chs', 'x'], to: ['cmx', 'b'],
          heading: '15. Send Chaotic motion into Control blender B',
          why: 'Now Control blender is combining slow predictability with unpredictable wandering.'
        },
        {
          kind: 'wire', from: ['cmx', 'out'], to: ['lad', 'cv'],
          heading: '16. Steer Vintage ladder with the blended motion',
          why: 'Listen as your drone slowly shifts keys while the filter breathes with a blend of slow tides and living chaos.'
        }
      ]
    },
    {
      id: 'scratch-adaptive-state',
      title: 'Game-state adaptive music, Snapshots & Explore/Vary',
      subtitle: 'Empty rack → Drone + Filter → State Mapper (live Danger slider) → Snapshots',
      bpm: 88,
      steps: [
        {
          kind: 'add', type: 'harmony', alias: 'drm', compare: 'drones',
          heading: '1. Start with Evolving chord',
          why: 'Add Evolving chord (Sources). It gives us an atmospheric bed that can shift from calm to ominous on command.'
        },
        {
          kind: 'add', type: 'ladder', alias: 'lad', compare: 'filters',
          heading: '2. Add Vintage ladder filter',
          why: 'Add Vintage ladder (Effects) so our game state can open the tone from muffled calm into tense urgency.'
        },
        {
          kind: 'add', type: 'output', alias: 'out', compare: 'outputs',
          heading: '3. Add Stereo Out',
          why: 'Add Stereo Out (Mix & space).'
        },
        {
          kind: 'add', type: 'state', alias: 'st', compare: 'adaptive',
          heading: '4. Add State mapper (your game/performance bridge)',
          why: 'Add State mapper (Modulation). A game can publish live values like Danger or Health — and OpenSynthRack gives you a live test slider right on this box so you can perform with it today!'
        },
        {
          kind: 'param', alias: 'st', key: 'source', value: 2,
          heading: '5. Switch Signal to Danger',
          why: 'Set Signal to Danger. Notice a live DANGER slider immediately appears on the module so you can slide danger up and down while listening.'
        },
        {
          kind: 'wire', from: ['drm', 'out'], to: ['lad', 'in'],
          heading: '6. Send the chord into Vintage ladder',
          why: 'Connect Evolving chord out → Vintage ladder in.'
        },
        {
          kind: 'wire', from: ['lad', 'out'], to: ['out', 'left'],
          heading: '7. Send Vintage ladder to Stereo Out',
          why: 'Connect Vintage ladder out → Stereo Out left.'
        },
        {
          kind: 'wire', from: ['st', 'out'], to: ['lad', 'cv'],
          heading: '8. Let Danger steer filter brightness smoothly',
          why: 'Connect State mapper out → Vintage ladder cv. Because State mapper has built-in Glide, raising or lowering Danger eases the sound smoothly instead of jumping.'
        },
        {
          kind: 'wire', from: ['st', 'out'], to: ['drm', 'morphCV'],
          heading: '9. Let Danger also shift the musical key!',
          why: 'Split State mapper out to Evolving chord’s morph input too. Now one single Danger signal shifts both brightness AND musical key at once.'
        },
        {
          kind: 'play',
          heading: '10. Press Play and drag the DANGER slider!',
          why: 'Press Play and listen for the starting note. We will use one slider to change both pitch and brightness, then save two versions to compare.'
        }
      ]
    }
  ];

  const [, samples, drone, game] = workshops;
  samples.steps.push(
    {kind:'record', heading:'Make the swell yours', why:'With headphones on, open the Sampler recorder. Record one short clap, stop, preview it and choose Use. Wait four beats for the next swell. No input handy? Keep the bell.'},
    {kind:'param',alias:'smp',key:'mode',value:0,heading:'Which end has the sharp edge?',why:'Set Play to One shot. Listen through a whole bar. The sharp attack comes first now. Predict what happens when you reverse it.'},
    {kind:'param',alias:'smp',key:'mode',value:2,heading:'Put the attack last',why:'Choose Reverse again. Try lowering Dropout toward zero to hear the uninterrupted swell, then turn it back up.'}
  );
  drone.steps.splice(12,0,
    {kind:'param',alias:'drm',key:'morph',value:.5,heading:'Make room on both sides',why:'Set A ↔ B to 50%. The wave can now push halfway in either direction, all the way to D and F.'},
    {kind:'param',alias:'slw',key:'rate',value:.05,heading:'Speed up the tide for a moment',why:'Set Rate to 0.05 Hz. Once connected, a round trip will take twenty seconds. Listen for the two turning points.'}
  );
  drone.steps.push({kind:'param',alias:'slw',key:'rate',value:.003,heading:'Stretch the same journey',why:'After hearing a full trip, return Rate to 0.003 Hz. The same two keys now take over five minutes to visit and return.'});
  game.steps.push(
    {kind:'danger',heading:'Find the quiet room',why:'Push Danger up briefly, then move its test slider below 20%. Listen as the chord settles. Leave the ordinary filter knobs alone.',test:v=>v<.2},
    {kind:'save',heading:'Remember the quiet room',why:'Open Snapshots, name this Quiet and save. Close the dialog. The snapshot remembers the test sliders too.'},
    {kind:'danger',heading:'Bring the threat closer',why:'Raise Danger above 80%. Which changes first to your ear, brightness or pitch?',test:v=>v>.8},
    {kind:'save',heading:'Remember the threat',why:'Save another snapshot named Threat. Close the dialog and let the sound settle.'},
    {kind:'recall',heading:'Return to safety',why:'Recall your Quiet snapshot. Watch Danger fall and listen for the glide. All your cables stay in place.'},
    {kind:'vary',heading:'Make one small surprise',why:'Open Explore / Vary. Select Vintage ladder only, choose Subtle and press Vary now. Close the dialog. What changed about the sound?'},
    {kind:'undo',heading:'Can you hear the difference?',why:'Press Undo once. Compare the original tone with the variation. After the workshop, try Redo to keep the change.'}
  );
  for(const w of workshops)w.steps.forEach(s=>s.heading=s.heading.replace(/^\d+\. /,''));

  // Each comparison starts with the original score. The learner can use
  // the real knobs or the coach and can always hear the original again.
  const courses=[
    ['Why two notes belong together','x60','AppleRead','shift',7,'Listen to the distance between the piano and the bird. Move the piano up seven keys.','Try six keys instead. Does the space feel steadier or more unsettled?'],
    ['Make a melody memorable','x60','path','pages',1,'Hum the first four notes. Keep just the first page and wait for it to return.','Open two pages. Change the last note of the second one in Edit phrases. How much can you change and still recognize the call?'],
    ['Change the meaning of a melody','x59','bed','level',0,'Wait for the change at fourteen seconds. Then silence the foundation.','Bring the bass back halfway. Listen for the same high note feeling different over E and G.'],
    ['A polite conversation','x63','chairs','mode',2,'The guests take turns. Make them both speak at once.','Return to Alternate. Open Third guest and choose Shadow. Which guest now seems impatient?'],
    ['Make something unsettling','x65','warning','amount',1,'Listen to the steady bow. Raise danger until the piano starts rubbing against it.','Back down until only one unexpected note stands out. Leave some room for the ear to settle.'],
    ['Delay a goodbye','x61','endNote','styleEnd',1,'Hum the note you expect at the end. Leave the phrase suspended instead.','Slow Tempo to sixty beats per minute. Does the same ending feel sadder? Try Home for contrast.'],
    ['Make the room enormous','x64','room','hall',1,'Separate the hammer hit from the ringing behind it. Lengthen the hall.','Lower the piano by twelve keys, then remove the steel latch. Which change made the space feel larger?'],
    ['Teach a tune to remember','x62','keep','back',2,'Listen for at least three pages. Ask the bow to remember two pages ago.','Use Inspect memories on Three letters. Hear one entry and keep it in your Phrasebook.'],
    ['Write a game rule','x65','warning','amount',.85,'The slider rehearses a threat. Push it high and listen through the next phrase.','Reset it. In Edit rules try x = 1 - hp. Open the game tester. Compare a wounded player with a healthy one.'],
    ['Make a piece that wanders','x66','sky','scale',4,'Notice when the choir enters. Stretch each movement to four times its length.','In Edit movements give Mist two possible destinations. Wait through three changes. Can you predict the fourth?'],
    ['Rebuild The Bell Below','x59','near','a',0,'Take away the knock on the near side. Which instruments still seem to answer it?','Restore the knock. Rebuild all 51 cables, then give the high string a different length.'],
    ['Find the hidden singer','x67','album','back',0,'At about forty-two seconds, a voice enters upstairs. Ask it to sing the most recent page next time.','Try one page back. In Catch, save a few seconds of the choir. Can you locate its source in the piano part?'],
    ['One tune, four feelings','x61','balance','a',0,'Turn off the choir. Sing along with the four piano notes until you can predict the last one.','Try each feeling for four bars. The piano always plays C, B, G, F. Which ending feels safest? Edit one chord in Night walk to make your own fifth version.']
  ];
  function course(j){
    const [title,code,alias,key,value,why,challenge]=courses[j];
    if(j===12){
      // Keep the piano identical across all four accompaniments.
      const p=structuredClone(Studies.byCode(code).project);
      for(const m of p.modules)if(m.id==='home'||m.id==='endNote')m.bypass=true;
      p.name='One tune, four feelings';switchProject(p);
    }else Studies.open(code);
    const m=getModule(alias),original=m.params[key],label=m.name+' · '+Library[m.type].knobs[key][0];
    const steps=[
      {kind:'play',heading:title,why:'Start the music and listen through one exchange. '+why},
      {kind:'param',alias,key,value,heading:label+' → '+format(Library[m.type].knobs[key],value),why},
      {kind:'listen',heading:'Your turn',why:challenge,alias,key,value,original}
    ];
    active={session:Symbol(),workshop:{title,steps,course:j},aliases:{[alias]:alias},stepIndex:0};
    sync();
  }

  function checkpoint(){
    return active && {...active,aliases:{...active.aliases}};
  }
  function restore(saved){
    if(active && saved && active.session===saved.session && active.workshop.steps[active.stepIndex]?.kind!=='undo')
      active={...saved,aliases:{...saved.aliases}};
  }
  function signal(kind,value){
    if(!active)return;
    const step=active.workshop.steps[active.stepIndex];
    if(step?.kind!==kind || (step.test && !step.test(value)))return;
    if(kind==='save'&&!active.quiet)active.quiet=value;
    if(kind==='recall'&&value!==active.quiet)return;
    active.stepIndex++;sync();
  }

  let active = null; // { workshop, stepIndex, aliases: { alias -> moduleId } }

  function openCompare(key) {
    const info = comparisons[key];
    if (!info) return;
    const body = popup(info.title, true);
    const intro = el('p', '');
    if (typeof Glossary !== 'undefined') Glossary.renderText(info.intro, intro);
    else intro.textContent = info.intro;
    body.append(intro);
    for (const [heading, desc] of info.items) {
      const box = el('div', 'compareCard');
      box.append(el('strong', '', heading));
      const p = el('p', 'mini');
      if (typeof Glossary !== 'undefined') Glossary.renderText(desc, p);
      else p.textContent = desc;
      box.append(p);
      body.append(box);
    }
    body.append(row(button('Got it — back to workshop', closeDialog, 'primary')));
  }

  function clearMarks() {
    $$('.teach,.teachAdd,.studyControl').forEach(n => n.classList.remove('teach', 'teachAdd', 'studyControl'));
  }

  function stop() {
    active = null;
    clearMarks();
    if (!lesson && !Studies.tracing) $('#coach').hidden = true;
  }

  function start(workshopId) {
    const ws = workshops.find(w => w.id === workshopId);
    if (!ws) return;
    const empty = {
      version: 2,
      name: ws.title,
      bpm: ws.bpm,
      master: .76,
      description: 'Interactive build-from-scratch workshop: ' + ws.subtitle,
      shelves: [{ id: 'main', name: 'My rack' }],
      modules: [],
      cables: [],
      macros: []
    };
    switchProject(empty, -1);
    active = { session:Symbol(), workshop: ws, stepIndex: 0, aliases: {} };
    render();
  }

  function stepSatisfied(step) {
    if (!active) return false;
    if (step.kind === 'add') {
      if (active.aliases[step.alias] && getModule(active.aliases[step.alias])) return true;
      const usedIds = new Set(Object.values(active.aliases));
      const found = project.modules.find(m => m.type === step.type && !usedIds.has(m.id));
      if (found) { active.aliases[step.alias] = found.id; return true; }
      return false;
    }
    if (step.kind === 'wire') {
      const srcId = active.aliases[step.from[0]], dstId = active.aliases[step.to[0]];
      if (!srcId || !dstId) return false;
      const s = srcId + '.' + step.from[1], d = dstId + '.' + step.to[1];
      return project.cables.some(([a, b]) => a === s && b === d);
    }
    if (step.kind === 'param') {
      const id = active.aliases[step.alias];
      const m = id && getModule(id);
      return !!m && m.params[step.key] === step.value;
    }
    if (step.kind === 'record') return !!getModule(active.aliases.smp)?.pcm;
    if (step.kind === 'play') return !!live.running;
    return false;
  }

  function sync() {
    if (!active) return;
    // A manual removal can invalidate the module IDs used by later steps.
    for(let i=0;i<active.stepIndex;i++){
      const s=active.workshop.steps[i];
      if(s.kind==='add'&&!getModule(active.aliases[s.alias])){
        delete active.aliases[s.alias];active.stepIndex=i;break;
      }
    }
    while (active.stepIndex < active.workshop.steps.length && stepSatisfied(active.workshop.steps[active.stepIndex])) {
      active.stepIndex++;
    }
    render();
  }

  function render() {
    if (!active) return;
    clearMarks();
    const coach = $('#coach');
    coach.replaceChildren();
    coach.hidden = false;
    const steps = active.workshop.steps;
    if (active.stepIndex >= steps.length && active.challenge) {
      const {clk,seq,bd}=active.aliases;
      const connected=(src,dst)=>project.cables.some(([a,b])=>a===src&&b===dst);
      const input=seq+'.clock';
      const quiet=!project.cables.some(([,b])=>b===input);
      if(quiet)active.unplugged=true;
      const solved=active.unplugged&&connected(clk+'.half',input)&&connected(clk+'.tick',bd+'.gate');
      coach.append(row(el('strong','grow',solved?'Solved · Two speeds, one clock':'Solo challenge · Change the pace'),button('Done',stop,'primary')),
        el('p','',solved?'The drum still gets every tick. The melody now takes one step for every two drum hits. Try changing the notes without losing that pulse.':
          !active.unplugged?'Predict which sound will stop. Tap the clock input on the Step sequencer to pull its cable. Wait for the last pluck to fade.':
          'Keep the drum on every tick. Can you reconnect the melody so it advances once every two drum hits?'));
      if(active.unplugged&&!solved)coach.append(button('Hint',()=>notify('Connect Half on the Clock to clock on the Step sequencer.')));
      return;
    }
    if (active.stepIndex >= steps.length) {
      coach.append(
        row(el('small', 'grow', 'Workshop complete · ' + active.workshop.title), button('Done', stop, 'primary')),
        el('strong', '', 'You built this instrument from an empty rack!'),
        el('p', '', active.workshop===workshops[0] ? 'Ready to try without highlighted sockets? Keep the drum steady while you slow the melody down.' : 'Save this rack, then change one thing by ear. Can you recreate the original sound without Undo?')
      );
      if(active.workshop===workshops[0])coach.append(button('Try the solo challenge',()=>{active.challenge=true;render()}));
      return;
    }
    const step = steps[active.stepIndex];
    const head = row(
      el('small', 'grow', 'Step ' + (active.stepIndex + 1) + ' of ' + steps.length + ' · ' + active.workshop.title),
      button('Exit', stop, 'small')
    );
    const titleEl = el('strong', '', step.heading);
    const whyEl = el('p', '');
    if (typeof Glossary !== 'undefined') Glossary.renderText(step.why, whyEl);
    else whyEl.textContent = step.why;
    coach.append(head, titleEl, whyEl);

    const actions = [];
    if (step.compare && comparisons[step.compare]) {
      const cmp = button('Why this one? Compare…', () => openCompare(step.compare), 'small');
      cmp.id = 'tutorialCompare';
      actions.push(cmp);
    }

    if (step.kind === 'add') {
      if (!document.body.classList.contains('libOpen')) toggleLibrary(true);
      const spec = Library[step.type];
      const group = document.querySelector('#catalog details[data-category="' + spec.category + '"]');
      if (group) group.open = true;
      const btn = document.querySelector('#catalog [data-add="' + step.type + '"]');
      if (btn) {
        btn.classList.add('teachAdd');
        actions.push(button('Show in library', () => btn.scrollIntoView({ block: 'center' }), 'small'));
      }
      const doIt = button('+ Add ' + spec.name, () => {
        addModule(step.type);
        sync();
      }, 'primary');
      doIt.id = 'tutorialDoStep';
      actions.push(doIt);
    } else if (step.kind === 'wire') {
      const src = active.aliases[step.from[0]] + '.' + step.from[1];
      const dst = active.aliases[step.to[0]] + '.' + step.to[1];
      for (const k of [src, dst]) document.querySelector('[data-port="' + k + '"]')?.classList.add('teach');
      const locate = k => {
        const jack=document.querySelector('[data-port="' + k + '"]');
        RackNav.expand(jack);jack?.scrollIntoView({ block: 'center', inline: 'center' });
      };
      actions.push(
        button('Find send', () => locate(src), 'small'),
        button('Find input', () => locate(dst), 'small'),
        (() => { const b = button('Patch it', () => { wire(src, dst); sync(); }, 'primary'); b.id = 'tutorialDoStep'; return b; })()
      );
    } else if (step.kind === 'param') {
      const id = active.aliases[step.alias];
      const target = document.querySelector('[data-param="' + id + '.' + step.key + '"]');
      if (target) target.classList.add('studyControl');
      const doIt = button('Set it for me', () => {
        remember();
        paramSet(id, step.key, step.value);
        sync();
      }, 'primary');
      doIt.id = 'tutorialDoStep';
      actions.push(doIt);
    } else if (step.kind === 'play') {
      const doIt = button('▶ Press Play', async () => { await play(); sync(); }, 'primary');
      doIt.id = 'tutorialDoStep';
      actions.push(doIt, button('Skip →', () => { active.stepIndex++; sync(); }, 'small'));
    }

    if(step.kind==='listen'){
      const change=v=>{remember();paramSet(step.alias,step.key,v)};
      actions.push(button('Original',()=>change(step.original)),button('Changed',()=>change(step.value)));
      if(active.workshop.course===12){
        const colors=[
          ['Comfort',[[0,4,7,11],[-3,0,4,7],[-7,-3,0,4],[-5,-1,2,5]],.38,3.1],
          ['Threat',[[-12,-5,1],[-11,-5,0],[-12,-6,1],[-11,-5,-1]],.82,6],
          ['Longing',[[-3,0,4,7],[-8,-5,-1,2],[-7,-3,0,4],[-10,-7,-3,0]],.26,5],
          ['Triumph',[[0,7,16],[-2,5,14],[5,12,21],[0,7,16]],.7,2]
        ];
        for(const [title,chords,color,tail] of colors)actions.push(button(title,()=>transact(()=>{
          getModule('road').chords=chords;
          Object.assign(getModule('Candles').params,{color,tail});
          getModule('balance').params.a=step.original;
        },'restart',title+' · Listen for four bars.'),'small moodChoice'));
      }else actions.push(button('Rebuild the rack',()=>Studies.rebuild(courses[active.workshop.course][1]),active.workshop.course===10?'primary':'small'));
      actions.push(button('Done',stop,'small'));
    }
    if(step.kind==='record'){
      actions.push(button('Record a sound',()=>Recorder.open(active.aliases.smp),'primary'),
        button('Keep the bell',()=>signal('record'),'small'));
    }
    if(['save','recall'].includes(step.kind))actions.push(button('Snapshots',StudioTools.openSnapshotsDialog,'primary'));
    if(step.kind==='vary')actions.push(button('Explore / Vary',StudioTools.openVaryDialog,'primary'));
    if(step.kind==='undo')actions.push(button('Undo variation',()=>$('#undo').click(),'primary'));
    if(step.kind==='danger')actions.push(button('Find Danger',()=>$('.stateTest')?.scrollIntoView({block:'center'})));
    coach.append(row(...actions));
  }

  return Object.freeze({
    workshops: Object.freeze(workshops.map(w => ({ id: w.id, title: w.title, subtitle: w.subtitle, count: w.steps.length }))),
    start, stop, sync, openCompare, checkpoint, restore, signal, courses, course,
    get active() { return active; }
  });
})();
