'use strict';
// Single-module "what does this box do?" demos (y01–y47+).
// Every module in Library MUST have one minimal, beginner-friendly demo here
// showing either with-vs-without (bypass) or a clear A-vs-B setting contrast.
function basicStudies({ lib, start, shelf, add, line, macro, finish }) {
  const R = null;

  // --- SOURCES (y01–y09) ---
  start(1, 'Analog VCO', 100, 0, .74);
  shelf('Tone maker');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Four notes', 'clk.tick', [48, 55, 51, 58], .72);
  add('osc', 'osc', 'Analog VCO', { wave: 2, color: .78 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Note shape', { attack: .008, decay: .18, sustain: .5, release: .14 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.1 }, { in: 'osc.out', level: 'env.out' });
  add('out', 'output', 'Speakers', { level: .8 }, { left: 'vca.out' });
  macro('osc', 'wave', 'Wave shape');
  finish({
    module: 'osc',
    listen: 'A simple four-note bass line showing how the basic wave shape changes a sound’s personality.',
    why: 'An Analog VCO is a raw sound maker that hums continuously. Switching its Wave changes the basic texture from a bright buzz (Saw) to a pure hum (Sine) before any effects touch it.',
    term: ['Oscillator', 'A continuous tone generator — the raw starting voice of a synthesizer.'],
    wire: ['osc.out', 'vca.in', 'The oscillator’s steady tone goes into the amplifier so each note can be shaped cleanly.'],
    try: ['osc', 'wave', 0, 'Switch from bright, buzzy Saw to smooth, pure Sine.']
  });

  start(2, 'FM pair', 96, 0, .74);
  shelf('Bell maker');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Melody', 'clk.tick', [60, R, 67, R, 64, R, 62, R], .5);
  add('fm', 'fm', 'FM pair', { ratio: 3, index: .08 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Pluck shape', { attack: .004, decay: .35, sustain: .12, release: .3 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.2 }, { in: 'fm.out', level: 'env.out' });
  add('out', 'output', 'Speakers', { level: .8 }, { left: 'vca.out' });
  macro('fm', 'index', 'Bell clang');
  finish({
    module: 'fm',
    listen: 'Four gentle notes that can turn into ringing metallic bells with one dial.',
    why: 'FM pair uses one hidden wave to rapidly bend the pitch of another. Low Index sounds soft and flute-like; raising Index adds bright, bell-like overtones.',
    term: ['FM', 'Using one wave to bend another wave quickly, creating bells, chimes, and metallic sounds.'],
    wire: ['seq.pitch', 'fm.pitch', 'Pitch tells both waves inside the FM pair which musical note to play together.'],
    try: ['fm', 'index', .85, 'Raise Index to hear the soft note bloom into a bright, clangy bell.']
  });

  start(3, 'Wavetable', 88, 0, .74);
  shelf('Morphing wave');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  line('seq', 'Slow notes', 'clk.tick', [48, 53, 55, 50], .85);
  add('wt', 'table', 'Wavetable', { scan: 0, warp: .15 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Shape', { attack: .02, decay: .3, sustain: .65, release: .2 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.2 }, { in: 'wt.out', level: 'env.out' });
  add('out', 'output', 'Speakers', { level: .8 }, { left: 'vca.out' });
  macro('wt', 'scan', 'Wave scan');
  finish({
    module: 'table',
    listen: 'Slow sustained notes that morph from pure and round into a bright chime.',
    why: 'Wavetable holds five different sound shapes in a row. Turning Scan glides smoothly between pure, hollow, bright, vocal, and bell-like textures on the exact same note.',
    term: ['Wavetable', 'A collection of sound shapes you can sweep through smoothly while a note plays.'],
    wire: ['wt.out', 'vca.in', 'The morphed wave travels from Wavetable into the volume amplifier.'],
    try: ['wt', 'scan', .95, 'Sweep Scan from the smooth first wave all the way to the chime-like fifth wave.']
  });

  start(4, 'Supersaw', 84, 0, .74);
  shelf('Thick choir');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  line('seq', 'Bass notes', 'clk.tick', [45, 45, 48, 43], .88);
  add('ss', 'supersaw', 'Supersaw', { spread: 0, body: .2 }, { pitch: 'seq.pitch' });
  add('flt', 'filter', 'Soften edge', { cutoff: 2600, q: .7 }, { in: 'ss.out' });
  add('env', 'env', 'Shape', { attack: .02, decay: .2, sustain: .75, release: .2 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.1 }, { in: 'flt.out', level: 'env.out' });
  add('out', 'output', 'Speakers', { level: .78 }, { left: 'vca.out' });
  macro('ss', 'spread', 'Spread');
  finish({
    module: 'supersaw',
    listen: 'A single buzzy bass line that expands into a rich, shimmering stack of seven voices.',
    why: 'Supersaw runs seven buzzy waves side by side. At 0% Spread they line up tightly; turning Spread up pulls them slightly apart so they shimmer like a big synth pad.',
    term: ['Supersaw', 'Seven slightly detuned saw waves layered together for a thick, lush sound.'],
    wire: ['ss.out', 'flt.in', 'The combined seven-voice sound goes through a gentle filter before the amplifier.'],
    try: ['ss', 'spread', .85, 'Raise Spread from 0% to 85% to hear one flat buzz open into a thick shimmering swarm.']
  });

  start(5, 'Plucked string', 98, 0, .76);
  shelf('String voice');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Arpeggio', 'clk.tick', [50, 57, 62, 65, 62, 57], .5);
  add('str', 'pluck', 'Plucked string', { decay: 2.2, color: .12 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('out', 'output', 'Speakers', { level: .85 }, { left: 'str.out' });
  macro('str', 'color', 'String brightness');
  finish({
    module: 'pluck',
    listen: 'Six plucked notes ringing naturally like a harp or guitar, with no extra amplifier needed.',
    why: 'Plucked string simulates a real vibrating string and fades out on its own. Low Colour sounds like a warm muted thumb pluck; high Colour sounds like a bright metal pick.',
    term: ['Plucked string', 'A physical-style string model that triggers on each gate and rings out naturally.'],
    wire: ['seq.gate', 'str.gate', 'Each gate pulse plucks one of four ringing strings inside the module.'],
    try: ['str', 'color', .92, 'Raise Colour from 12% to 92% to swap a soft thumb pluck for a crisp, bright pick.']
  });

  start(6, 'Chord drone', 80, 0, .76);
  shelf('Sustained chord');
  add('bed', 'chord', 'Chord drone', { root: 48, chord: 0, bloom: .62 });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'bed.out' });
  macro('bed', 'chord', 'Chord mood');
  finish({
    module: 'chord',
    listen: 'Five softly breathing notes playing a whole chord all by themselves — just two boxes total.',
    why: 'Chord drone builds a full, evolving five-note harmony without needing a clock or sequencer. Changing Voicing immediately shifts the emotional color of the room.',
    term: ['Voicing', 'Which notes are stacked together to form a chord’s mood.'],
    wire: ['bed.out', 'out.left', 'One cable sends the five-note chord straight to both front speakers.'],
    try: ['bed', 'chord', 3, 'Switch from misty Minor 9 to warm, bright Major 9.']
  });

  start(7, 'Noise', 104, 0, .74);
  shelf('Texture');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('nz', 'noise', 'Noise', { color: .06, level: .85 });
  add('env', 'env', 'Puff shape', { attack: .01, decay: .22, sustain: 0, release: .1 }, { gate: 'clk.tick' });
  add('vca', 'vca', 'Volume', { gain: 1.2 }, { in: 'nz.out', level: 'env.out' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'vca.out' });
  macro('nz', 'color', 'Noise shade');
  finish({
    module: 'noise',
    listen: 'Rhythmic puffs of unpitched static shifting from low ocean rumble to crisp bright hiss.',
    why: 'Noise has no musical note at all — just pure texture. Turning Colour sweeps it from deep thunderous rumble up to airy spray, useful for wind and percussion.',
    term: ['Noise', 'Unpitched static sound used for drums, wind, ocean waves, and grit.'],
    wire: ['nz.out', 'vca.in', 'The continuous noise feeds the amplifier, which opens briefly on every clock tick.'],
    try: ['nz', 'color', .94, 'Turn Colour up to 94% to change deep low rumble into bright airy hiss.']
  });

  start(8, 'Sampler', 86, 0, .78);
  shelf('Sample player');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  add('smp', 'sampler', 'Sampler', { tune: 0, position: .02, length: .75, mode: 0 }, { gate: 'clk.half' });
  add('out', 'output', 'Speakers', { level: .85 }, { left: 'smp.out' });
  macro('smp', 'mode', 'Play direction');
  finish({
    module: 'sampler',
    listen: 'A recorded bell struck every two beats — then flipped completely backward.',
    why: 'Sampler plays back any imported audio clip (or its built-in bell) whenever a gate arrives. Switching Play from One shot to Reverse sucks the tail backward into a dramatic swell.',
    term: ['Sampler', 'Plays back a recorded audio clip on command, forward, looped, or in reverse.'],
    wire: ['clk.half', 'smp.gate', 'Every second beat sends a trigger to start the bell slice from the beginning.'],
    try: ['smp', 'mode', 2, 'Switch Play from One shot to Reverse to hear the bell swoop backward.']
  });

  start(9, 'Granular cloud', 80, 0, .78);
  shelf('Cloud texture');
  add('grn', 'granular', 'Granular cloud', { tune: -5, position: .18, size: .14, spray: .04 });
  add('out', 'output', 'Speakers', { level: .85 }, { left: 'grn.out' });
  macro('grn', 'spray', 'Grain scatter');
  finish({
    module: 'granular',
    listen: 'Tiny overlapping slices of a bell turning into a drifting, misty texture.',
    why: 'Granular cloud replays many short fragments of a recording at once. Low Spray stays focused on one spot; high Spray scatters fragments across the recording for a hazy cloud.',
    term: ['Granular', 'Chopping a sound into many tiny overlapping slivers to turn it into an ambient cloud.'],
    wire: ['grn.out', 'out.left', 'With no gate connected, Granular cloud streams continuously to the speakers.'],
    try: ['grn', 'spray', .9, 'Raise Spray to 90% to dissolve the steady hum into a scattered shimmering cloud.']
  });

  // --- DRUMS (y10–y15) ---
  start(10, 'Kick', 112, 0, .78);
  shelf('Bass drum');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  add('bd', 'kick', 'Kick', { tune: 0, decay: .45, color: .08 }, { gate: 'clk.tick' });
  add('out', 'output', 'Speakers', { level: .85 }, { left: 'bd.out' });
  macro('bd', 'color', 'Beater punch');
  finish({
    module: 'kick',
    listen: 'A steady heartbeat bass drum shifting from a soft thud to a sharp, punchy hit.',
    why: 'Kick creates its thump by sweeping a low tone rapidly downward. Raising Colour adds a sharper beater click and a stronger pitch drop so it cuts through a mix.',
    term: ['Trigger', 'A brief pulse that strikes a drum once on its starting edge.'],
    wire: ['clk.tick', 'bd.gate', 'Each quarter-note pulse triggers one bass drum hit.'],
    try: ['bd', 'color', .92, 'Raise Colour to 92% for a much punchier attack and deeper pitch sweep.']
  });

  start(11, 'Snare', 110, 0, .78);
  shelf('Snare drum');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  add('sd', 'snare', 'Snare', { tune: 0, decay: .26, color: .08 }, { gate: 'clk.half' });
  add('out', 'output', 'Speakers', { level: .85 }, { left: 'sd.out' });
  macro('sd', 'color', 'Snare wires');
  finish({
    module: 'snare',
    listen: 'A steady snare hit comparing a muted drum head against crisp rattling snare wires.',
    why: 'Snare blends two pitched drum-head tones with a burst of bright noise. Low Colour highlights the wooden body; high Colour brings out the crisp buzz of metal wires.',
    term: ['Snare', 'A percussive mix of pitched drum body plus a burst of bright noise.'],
    wire: ['clk.half', 'sd.gate', 'Half pulses strike the snare on every other beat.'],
    try: ['sd', 'color', .94, 'Raise Colour to 94% to bring up the crisp rattle of the snare wires.']
  });

  start(12, 'Closed hat', 112, 0, .78);
  shelf('Hi-hat');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('hh', 'hat', 'Closed hat', { tune: 0, decay: .035, color: .65 }, { gate: 'clk.tick' });
  add('out', 'output', 'Speakers', { level: .85 }, { left: 'hh.out' });
  macro('hh', 'decay', 'Hat length');
  finish({
    module: 'hat',
    listen: 'A quick eighth-note cymbal tick lengthening into a looser metallic sizzle.',
    why: 'Closed hat mixes metallic bell overtones with high-pitched air. Short Decay gives a tight, crisp tick; longer Decay lets each hit splash out.',
    term: ['Decay', 'How quickly a drum or note fades away after being struck.'],
    wire: ['clk.tick', 'hh.gate', 'Eighth-note clock ticks strike the closed hat twice per beat.'],
    try: ['hh', 'decay', .42, 'Lengthen Decay to hear the tight tick open into a splashy sizzle.']
  });

  start(13, 'Open hat', 110, 0, .78);
  shelf('Cymbal wash');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('off', 'divide', 'Offbeat', { divisor: 4, offset: 2 }, { clock: 'clk.tick' });
  add('oh', 'openhat', 'Open hat', { tune: 0, decay: .14, color: .64 }, { gate: 'off.gate' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'oh.out' });
  macro('oh', 'decay', 'Wash length');
  finish({
    module: 'openhat',
    listen: 'An offbeat cymbal hit swelling from a quick splash into a long shimmering wash.',
    why: 'Open hat rings much longer than a closed hat, and includes a Choke input so a closed hat can silence it like a drummer stepping on the hi-hat pedal.',
    term: ['Gate', 'An on/off pulse that starts the cymbal wash (or silences it at the Choke input).'],
    wire: ['off.gate', 'oh.gate', 'The divided clock triggers the open hat on the offbeat.'],
    try: ['oh', 'decay', 1.4, 'Raise Decay to 1.4 seconds for a long, ringing cymbal wash.']
  });

  start(14, 'Floor tom', 106, 0, .78);
  shelf('Tom drum');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('pat', 'euclid', 'Tom groove', { length: 8, hits: 3, rotate: 0 }, { clock: 'clk.tick' });
  add('tm', 'tom', 'Floor tom', { tune: -10, decay: .52, color: .48 }, { gate: 'pat.gate' });
  add('out', 'output', 'Speakers', { level: .85 }, { left: 'tm.out' });
  macro('tm', 'tune', 'Drum tuning');
  finish({
    module: 'tom',
    listen: 'Three roomy drum strikes jumping from a deep booming floor tom up to a high bongo-like tap.',
    why: 'Floor tom has a clear musical pitch that drops gently as it rings. Turning Tune shifts the drum’s size from deep and booming to small and tight.',
    term: ['Semitone', 'One musical step on a keyboard — 12 semitones shift the drum by a full octave.'],
    wire: ['pat.gate', 'tm.gate', 'The three-hit Euclidean rhythm triggers the floor tom.'],
    try: ['tm', 'tune', 10, 'Raise Tune from −10 st to +10 st to turn a big floor tom into a tight high drum.']
  });

  start(15, 'Steel plate', 96, 0, .78);
  shelf('Metallic hit');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  add('mtl', 'metal', 'Steel plate', { tune: -4, decay: .95, color: .1 }, { gate: 'clk.half' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'mtl.out' });
  macro('mtl', 'color', 'Scrape & ring');
  finish({
    module: 'metal',
    listen: 'Slow strikes on a sheet of metal shifting from a hollow bell to a harsh industrial clang.',
    why: 'Steel plate combines unevenly spaced metallic resonances with a brief scraping attack. Raising Colour brings out brighter, rougher scrape and clang.',
    term: ['Overtones', 'Unevenly spaced higher frequencies that make metal sound clangy instead of flute-like.'],
    wire: ['clk.half', 'mtl.gate', 'Every second beat strikes the steel plate.'],
    try: ['mtl', 'color', .95, 'Raise Colour to 95% to hear the hollow gong turn into a bright scraping clang.']
  });

  // --- SEQUENCING (y16–y21) ---
  start(16, 'Clock', 100, 0, .78);
  shelf('Timekeeper');
  add('clk', 'clock', 'Clock', { division: 0 });
  add('bd', 'kick', 'Pulse drum', { decay: .24, color: .45 }, { gate: 'clk.tick' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'bd.out' });
  macro('clk', 'division', 'Speed division');
  finish({
    module: 'clock',
    listen: 'A single kick drum marking time, then suddenly subdividing four times faster.',
    why: 'Clock turns the global Tempo into steady pulses. Changing Division picks whether each beat fires one (Quarter), two (Eighth), or four (Sixteenth) pulses.',
    term: ['Clock', 'The timekeeper that sends steady pulses to drive sequencers and drums in sync.'],
    wire: ['clk.tick', 'bd.gate', 'Clock ticks fire the kick drum directly so you can hear the raw pulse rate.'],
    try: ['clk', 'division', 2, 'Switch Division from Quarter to Sixteenth to feel the pulse quadruple in speed.']
  });

  start(17, 'Step sequencer', 108, 0, .78);
  shelf('Note row');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Step sequencer', 'clk.tick', [48, 52, 55, 60, 64, 60, 55, 52], .6);
  add('str', 'pluck', 'String', { decay: 1.2, color: .6 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'str.out' });
  macro('seq', 'length', 'Pattern length');
  finish({
    module: 'seq',
    listen: 'An eight-note rising-and-falling tune that wraps early when you shorten its Length.',
    why: 'Step sequencer steps through up to 16 note slots one clock pulse at a time. Changing Length loops a shorter slice of the same melody without erasing the later notes.',
    term: ['Step sequencer', 'A row of numbered slots that plays notes and rests one clock pulse at a time.'],
    wire: ['seq.pitch', 'str.pitch', 'Pitch tells the string which note to play; a separate gate cable actually plucks it.'],
    try: ['seq', 'length', 5, 'Shorten Length from 8 to 5 so the melody loops early with an asymmetric bounce.']
  });

  start(18, 'Euclidean rhythm', 112, 0, .78);
  shelf('Auto-groove');
  add('clk', 'clock', 'Beat clock', { division: 2 });
  add('euc', 'euclid', 'Euclidean rhythm', { length: 16, hits: 4, rotate: 0 }, { clock: 'clk.tick' });
  add('bd', 'kick', 'Drum', { decay: .28, color: .5 }, { gate: 'euc.gate' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'bd.out' });
  macro('euc', 'hits', 'Hit count');
  finish({
    module: 'euclid',
    listen: 'Four evenly spaced drum hits morphing instantly into a bouncy seven-hit syncopated groove.',
    why: 'Euclidean rhythm spreads any number of hits as evenly as possible across a loop of steps — turning a single dial creates instant musical rhythms.',
    term: ['Euclidean rhythm', 'Automatically spacing a chosen number of drum hits as evenly as possible around a loop.'],
    wire: ['euc.gate', 'bd.gate', 'Only the chosen steps pass a pulse through to strike the drum.'],
    try: ['euc', 'hits', 7, 'Change Hits from 4 to 7 to hear an even march turn into a dancing groove.']
  });

  start(19, 'Clock divider', 116, 0, .78);
  shelf('Slower pulse');
  add('clk', 'clock', 'Fast clock', { division: 2 });
  add('div', 'divide', 'Clock divider', { divisor: 4, offset: 0 }, { clock: 'clk.tick' });
  add('hh', 'hat', 'Fast tick', { decay: .04, color: .55 }, { gate: 'clk.tick' });
  add('bd', 'kick', 'Slow anchor', { decay: .35, color: .45 }, { gate: 'div.gate' });
  add('mx', 'mix', 'Balance', { a: .32, b: .85 }, { a: 'hh.out', b: 'bd.out' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'mx.sum' });
  macro('div', 'divisor', 'Divide by');
  finish({
    module: 'divide',
    listen: 'Fast hi-hat ticks with a slower kick drum underneath — then change how many ticks the kick waits.',
    why: 'Clock divider lets one pulse pass out of every N incoming ticks. Divide by 4 puts a kick on every steady beat; Divide by 7 makes the kick drift across the hats.',
    term: ['Clock divider', 'Passes only every Nth clock pulse so slower parts stay locked to a fast clock.'],
    wire: ['clk.tick', 'div.clock', 'The fast sixteenth-note stream is counted here and slowed down for the kick.'],
    try: ['div', 'divisor', 7, 'Change Divide by from 4 to 7 so the kick lands on shifting offbeats against the hats.']
  });

  start(20, 'Probability gate', 114, 0, .78);
  shelf('Coin flip');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('prb', 'prob', 'Probability gate', { chance: .95 }, { clock: 'clk.tick' });
  add('bd', 'kick', 'Main path', { decay: .3, color: .45 }, { gate: 'prb.gate' });
  add('sd', 'snare', 'Skip path', { decay: .22, color: .65 }, { gate: 'prb.skip' });
  add('mx', 'mix', 'Drums', { a: .75, b: .72 }, { a: 'bd.out', b: 'sd.out' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'mx.sum' });
  macro('prb', 'chance', 'Main chance');
  finish({
    module: 'prob',
    listen: 'A coin-flip router that sends each beat to either the kick drum (main) or the snare (skip).',
    why: 'Probability gate flips a weighted coin on every incoming pulse. High Chance favors the main gate output (kick); low Chance sends most hits down the skip output (snare).',
    term: ['Probability', 'Controlled randomness that decides how often a pulse takes the main path vs. the alternate path.'],
    wire: ['prb.skip', 'sd.gate', 'Whenever the coin flip misses the main output, the pulse routes to the snare instead.'],
    try: ['prb', 'chance', .15, 'Lower Chance from 95% to 15% to hear the snare take over from the kick.']
  });

  start(21, 'Scene arranger', 120, 0, .78);
  shelf('Song sections');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('arc', 'arrange', 'Scene arranger', { fade: .25, follow: 0 }, { clock: 'clk.tick' }, {
    scenes: [
      { name: 'Calm', bars: 1, level: .38, density: .55, color: .18, transpose: 0, weights: [0, 10] },
      { name: 'Lift', bars: 1, level: .82, density: .95, color: .85, transpose: 7, weights: [10, 0] }
    ]
  });
  add('str', 'pluck', 'Lead', { decay: 1.4, color: .5 }, { pitch: 'arc.pitch', gate: 'arc.gate', vel: 'arc.level' });
  add('flt', 'filter', 'Brightness', { cutoff: 520, q: .9, depth: 2.5 }, { in: 'str.out', cv: 'arc.color' });
  add('out', 'output', 'Speakers', { level: .86 }, { left: 'flt.out' });
  macro('arc', 'follow', 'Intensity follow');
  // Set project intensity high in a clean way? Wait: StudyKit defaults intensity to 0.5,
  // so changing follow alone at intensity=0.5 wouldn't change amount = (0.5 - 0.5)*follow = 0!
  // Instead compare Fade 0.25 bars (snappy transitions) vs Fade 0 vs... wait: at 120 BPM,
  // 1 bar = 2 seconds, so 6 seconds covers Calm -> Lift -> Calm!
  // Let's compare `fade: 0` (hard instant section jump) vs `fade: 2` (slowly eases across the whole bar)!
  finish({
    module: 'arrange',
    listen: 'Two one-bar song sections (Calm and Lift) alternating back and forth in pitch, brightness, and volume.',
    why: 'Scene arranger acts like a conductor moving between sections of a piece. Fade controls whether volume and brightness snap abruptly at each section change or glide smoothly.',
    term: ['Scene arranger', 'Moves a piece through musical sections over time, shifting level, density, brightness, and key.'],
    wire: ['arc.pitch', 'str.pitch', 'Each new section transposes the plucked notes up a fifth and back down on the bar line.'],
    try: ['arc', 'fade', 1, 'Lengthen Fade from a quarter bar to a full bar so each section glides in gently instead of snapping.']
  });

  // --- MODULATION (y22–y26) ---
  start(22, 'Sample and hold', 104, 0, .76);
  shelf('Stepped motion');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('sh', 'hold', 'Sample and hold', { slew: 0, depth: .75 }, { clock: 'clk.tick' });
  add('osc', 'osc', 'Tone', { wave: 1, color: .35 }, { pitch: 'sh.out' });
  add('out', 'output', 'Speakers', { level: .72 }, { left: 'osc.out' });
  macro('sh', 'slew', 'Glide (Slew)');
  finish({
    module: 'hold',
    listen: 'Random stepped pitches jumping crisply on every beat — then melting into smooth sliding glides.',
    why: 'With nothing plugged into its input, Sample and hold picks a new repeatable random voltage on every clock pulse. Raising Slew smooths the sudden jumps into continuous glides.',
    term: ['Sample and hold', 'Freezes a control value at each clock pulse and holds it steady until the next pulse.'],
    wire: ['sh.out', 'osc.pitch', 'Each stepped voltage steers the oscillator straight to a new pitch.'],
    try: ['sh', 'slew', .35, 'Turn Slew up to 350 ms to hear sharp pitch jumps turn into smooth swooping slides.']
  });

  start(23, 'LFO', 96, 0, .74);
  shelf('Auto-wiggle');
  add('lfo', 'lfo', 'LFO', { rate: 1.8, wave: 0, depth: 0, phase: 0 });
  add('osc', 'osc', 'Buzzy tone', { wave: 2, tune: -12, color: .85 });
  add('flt', 'filter', 'Tone filter', { cutoff: 420, q: 2.2, depth: 2.6 }, { in: 'osc.out', cv: 'lfo.out' });
  add('out', 'output', 'Speakers', { level: .74 }, { left: 'flt.out' });
  macro('lfo', 'depth', 'Wiggle depth');
  finish({
    module: 'lfo',
    listen: 'A steady low buzz that comes alive with a rhythmic wah-wah sweep once the LFO turns up.',
    why: 'An LFO is a slow, silent wave that turns knobs for you automatically. At 0% Depth it does nothing; turning Depth up sweeps the filter open and closed almost twice every second.',
    term: ['LFO', 'A slow repeating wave used to automatically sweep tone, pitch, or movement.'],
    wire: ['lfo.out', 'flt.cv', 'This blue CV cable wiggles the filter’s Cutoff dial up and down automatically.'],
    try: ['lfo', 'depth', .92, 'Raise Depth from 0% to 92% to let the LFO sweep the filter open and shut.']
  });

  start(24, 'Long cycle LFO', 90, 0, .76);
  shelf('Slow breath');
  add('slw', 'slow', 'Long cycle LFO', { rate: .1, wave: 0, depth: 0, phase: .25 });
  add('bed', 'chord', 'Chord drone', { root: 45, chord: 1, bloom: .45 }, { swell: 'slw.out' });
  add('out', 'output', 'Speakers', { level: .8 }, { left: 'bed.out' });
  macro('slw', 'depth', 'Swell depth');
  finish({
    module: 'slow',
    listen: 'A calm chord drone that begins to slowly rise and fall like deep breathing.',
    why: 'Long cycle LFO works just like an LFO, but can move as slowly as once every few hours for drifting ambient music. Here it runs at its fastest speed (10 seconds per cycle) so you can hear the swell right away.',
    term: ['Long cycle LFO', 'An ultra-slow control wave designed for gradual changes over minutes or hours.'],
    wire: ['slw.out', 'bed.swell', 'The slow wave gently lifts and lowers the upper notes of the chord drone.'],
    try: ['slw', 'depth', 1, 'Raise Depth from 0% to 100% to hear the chord begin to breathe and swell.']
  });

  start(25, 'Chaotic motion', 92, 0, .74);
  shelf('Living drift');
  add('chs', 'chaos', 'Chaotic motion', { rate: 1.4, depth: 0 });
  add('osc', 'osc', 'Steady buzz', { wave: 2, tune: -12, color: .82 });
  add('flt', 'filter', 'Filter', { cutoff: 500, q: 2.4, depth: 2.8 }, { in: 'osc.out', cv: 'chs.x' });
  add('out', 'output', 'Speakers', { level: .74 }, { left: 'flt.out' });
  macro('chs', 'depth', 'Wander depth');
  finish({
    module: 'chaos',
    listen: 'A flat drone that starts wandering organically with unpredictable swells and dips.',
    why: 'Unlike a regular repeating LFO, Chaotic motion produces three linked wandering signals that never quite repeat — giving sustained sounds a living, restless feel.',
    term: ['Chaotic motion', 'A wandering, non-repeating control signal that adds organic movement to any knob.'],
    wire: ['chs.x', 'flt.cv', 'One of the three wandering outputs steers the filter’s brightness.'],
    try: ['chs', 'depth', .95, 'Raise Depth from 0% to 95% to hear the flat drone start breathing unpredictably.']
  });

  start(26, 'ADSR envelope', 100, 0, .76);
  shelf('Note shaper');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  line('seq', 'Notes', 'clk.tick', [48, 55, 51, 58], .55);
  add('osc', 'osc', 'Tone', { wave: 2, color: .55 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'ADSR envelope', { attack: .005, decay: .14, sustain: .25, release: .12 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.15 }, { in: 'osc.out', level: 'env.out' });
  add('out', 'output', 'Speakers', { level: .8 }, { left: 'vca.out' });
  macro('env', 'attack', 'Attack time');
  finish({
    module: 'env',
    listen: 'Crisp, snappy notes turning into soft, slow-swelling bowed tones.',
    why: 'ADSR envelope draws the volume shape of each note when a gate arrives. Short Attack starts instantly like a pluck; long Attack fades each note in smoothly like a violin bow.',
    term: ['ADSR', 'Attack, Decay, Sustain, Release — the four stages that shape how a note starts, holds, and fades out.'],
    wire: ['env.out', 'vca.level', 'The envelope opens and closes the amplifier on every note.'],
    try: ['env', 'attack', .42, 'Raise Attack to 420 ms so every snappy note swells in gently instead.']
  });

  // --- UTILITIES (y27–y30) ---
  start(27, 'Scale quantizer', 112, 0, .78);
  shelf('In-key snapper');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('sh', 'hold', 'Random pitch', { slew: 0, depth: .85 }, { clock: 'clk.tick' });
  add('qnt', 'quant', 'Scale quantizer', { root: 0, scale: 0 }, { in: 'sh.out' });
  add('str', 'pluck', 'String', { decay: 1.1, color: .55 }, { pitch: 'qnt.out', gate: 'clk.tick' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'str.out' });
  macro('qnt', 'scale', 'Musical scale');
  finish({
    module: 'quant',
    listen: 'Wild, anything-goes random notes snapping neatly into a pleasant pentatonic melody.',
    why: 'Scale quantizer acts like musical auto-tune for control cables. Chromatic allows every half-step; switching to Minor pentatonic rounds every random jump into notes that harmonize effortlessly.',
    term: ['Scale quantizer', 'Rounds any raw pitch signal onto the nearest note of a chosen musical scale.'],
    wire: ['sh.out', 'qnt.in', 'Raw random voltages enter the quantizer and leave as clean in-key notes.'],
    try: ['qnt', 'scale', 4, 'Switch Scale from Chromatic to Minor pentatonic and hear the random jumps turn melodic.']
  });

  start(28, 'Sequential switch', 108, 0, .78);
  shelf('Signal switcher');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('low', 'atten', 'Low note', { amount: 0, offset: -.5 });
  add('hi', 'atten', 'High note', { amount: 0, offset: .58 });
  add('sw', 'switch4', 'Sequential switch', { length: 1 }, { clock: 'clk.half', a: 'low.out', b: 'hi.out' });
  add('str', 'pluck', 'String', { decay: .9, color: .55 }, { pitch: 'sw.out', gate: 'clk.tick' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'str.out' });
  macro('sw', 'length', 'Inputs used');
  finish({
    module: 'switch4',
    listen: 'A single repeated low note that starts trading back and forth with a high note.',
    why: 'Sequential switch steps through up to four control inputs (A, B, C, D) on each clock pulse. With Length 1 it stays parked on A; with Length 2 it alternates between A and B.',
    term: ['Sequential switch', 'Takes turns passing one of up to four control inputs each time a clock pulse arrives.'],
    wire: ['sw.out', 'str.pitch', 'Whichever input is currently selected steers the pitch of the plucked string.'],
    try: ['sw', 'length', 2, 'Change Length from 1 to 2 so the switch alternates between the low note and the high note.']
  });

  start(29, 'Amplifier (VCA)', 104, 0, .76);
  shelf('Volume faucet');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('osc', 'osc', 'Steady tone', { wave: 1, tune: -5, color: .4 });
  add('env', 'env', 'Short shape', { attack: .006, decay: .14, sustain: 0, release: .08 }, { gate: 'clk.tick' });
  add('vca', 'vca', 'Amplifier (VCA)', { gain: 1.1, bias: 0 }, { in: 'osc.out', level: 'env.out' });
  add('out', 'output', 'Speakers', { level: .8 }, { left: 'vca.out' });
  macro('vca', 'bias', 'Manual opening (Bias)');
  finish({
    module: 'vca',
    listen: 'Clean, pulsing notes that blend into a continuous hum when you prop the amplifier open.',
    why: 'An oscillator never stops humming; the VCA acts like a volume faucet that opens only when a control signal arrives. Turning up Bias props the faucet open manually.',
    term: ['VCA', 'A voltage-controlled volume faucet that turns a continuous sound into separate notes.'],
    wire: ['env.out', 'vca.level', 'The envelope opens the VCA briefly on each beat, then closes it to silence.'],
    try: ['vca', 'bias', .8, 'Raise Bias to 80% to prop the faucet open and hear the continuous tone underneath.']
  });

  start(30, 'Attenuverter', 96, 0, .74);
  shelf('CV dimmer');
  add('lfo', 'lfo', 'LFO', { rate: 1.5, wave: 2, depth: 1, phase: 0 });
  add('att', 'atten', 'Attenuverter', { amount: 1.4, offset: 0 }, { in: 'lfo.out' });
  add('osc', 'osc', 'Buzz', { wave: 2, tune: -12, color: .85 });
  add('flt', 'filter', 'Filter', { cutoff: 520, q: 1.8, depth: 2 }, { in: 'osc.out', cv: 'att.out' });
  add('out', 'output', 'Speakers', { level: .74 }, { left: 'flt.out' });
  macro('att', 'amount', 'Scale & flip');
  finish({
    module: 'atten',
    listen: 'A filter repeatedly rising from dark to bright — then flipping upside down to fall from bright to dark.',
    why: 'Attenuverter scales a control signal’s size and can invert it with negative numbers. Positive Amount makes a rising wave open the filter; negative Amount turns that exact same rise into a fall.',
    term: ['Attenuverter', 'Scales a control signal smaller, bigger, or upside down, and can shift its center with Offset.'],
    wire: ['att.out', 'flt.cv', 'The scaled (or flipped) LFO motion controls the filter’s cutoff frequency.'],
    try: ['att', 'amount', -1.4, 'Flip Amount from +1.4 to −1.4 to hear the rising sweeps reverse into falling plucks.']
  });

  // --- EFFECTS (y31–y41: ALL with vs. without via bypass!) ---
  start(31, 'Resonant filter', 102, 0, .76);
  shelf('Tone sculptor');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Bass riff', 'clk.tick', [36, 36, 43, 41, 36, R, 39, 43], .7);
  add('osc', 'osc', 'Raw saw', { wave: 2, color: .92 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Shape', { attack: .006, decay: .22, sustain: .45, release: .14 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.1 }, { in: 'osc.out', level: 'env.out' });
  add('flt', 'filter', 'Resonant filter', { cutoff: 340, q: 3.2, mode: 0 }, { in: 'vca.out' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'flt.out' });
  macro('flt', 'cutoff', 'Cutoff');
  finish({
    module: 'filter',
    listen: 'A warm, rounded bass line — bypass the filter to hear the harsh raw buzz underneath.',
    why: 'Resonant filter shaves off upper frequencies above Cutoff while Q adds focus right at the edge. It is the single most common way to make a raw oscillator sound warm and musical.',
    term: ['Cutoff', 'The frequency edge where a filter begins rolling off brightness.'],
    wire: ['vca.out', 'flt.in', 'The raw buzzy bass enters the filter so its harsh treble can be sculpted away.'],
    try: ['flt', 'bypass', true, 'Bypass Resonant filter to compare the sculpted warmth against the raw buzzy saw.']
  });

  start(32, 'Overdrive', 100, 0, .76);
  shelf('Warm grit');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Riff', 'clk.tick', [40, R, 40, 43, R, 45, 43, R], .72);
  add('osc', 'osc', 'Bass', { wave: 1, color: .25 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Shape', { attack: .006, decay: .2, sustain: .55, release: .12 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.25 }, { in: 'osc.out', level: 'env.out' });
  add('drv', 'drive', 'Overdrive', { gain: .78, tone: .62, blend: .92, trim: -6.5 }, { in: 'vca.out' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'drv.out' });
  macro('drv', 'gain', 'Drive');
  finish({
    module: 'drive',
    listen: 'A crunchy guitar-amp bass riff — bypass Overdrive to hear how clean and polite the original sound is.',
    why: 'Overdrive pushes the signal gently past its clean headroom so peaks round off into warm, gritty harmonics.',
    term: ['Overdrive', 'Warm soft-clipping distortion inspired by a pushed guitar pedal.'],
    wire: ['vca.out', 'drv.in', 'Sending the shaped voice into Overdrive makes loud attacks crunch harder than quiet tails.'],
    try: ['drv', 'bypass', true, 'Bypass Overdrive to hear the clean, soft bass voice underneath.']
  });

  start(33, 'Fuzz', 98, 0, .76);
  shelf('Heavy snarl');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Riff', 'clk.tick', [38, R, 41, R, 43, 41, 38, R], .75);
  add('osc', 'osc', 'Bass', { wave: 1, color: .2 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Shape', { attack: .006, decay: .24, sustain: .5, release: .14 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.2 }, { in: 'osc.out', level: 'env.out' });
  add('fz', 'fuzz', 'Fuzz', { gain: .74, bias: .62, tone: .6, blend: .95 }, { in: 'vca.out' });
  add('out', 'output', 'Speakers', { level: .8 }, { left: 'fz.out' });
  macro('fz', 'bias', 'Fuzz bias');
  finish({
    module: 'fuzz',
    listen: 'A thick, snarling vintage fuzz bass — bypass Fuzz to hear the gentle triangle wave underneath.',
    why: 'Fuzz clips much harder and more unevenly than Overdrive, giving notes a raw, spitting, wooly edge.',
    term: ['Fuzz', 'Heavy, lopsided vintage distortion that turns smooth tones into a thick buzz.'],
    wire: ['vca.out', 'fz.in', 'The clean voice feeds straight into the fuzz circuit.'],
    try: ['fz', 'bypass', true, 'Bypass Fuzz to compare the snarling fuzz box against the clean original tone.']
  });

  start(34, 'Wavefolder', 96, 0, .76);
  shelf('Harmonic folder');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Line', 'clk.tick', [48, 55, 53, 58], .75);
  add('osc', 'osc', 'Pure sine', { wave: 0, color: 0 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Shape', { attack: .01, decay: .28, sustain: .45, release: .2 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.15 }, { in: 'osc.out', level: 'env.out' });
  add('fld', 'folder', 'Wavefolder', { fold: .72, bias: .25, blend: .92 }, { in: 'vca.out' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'fld.out' });
  macro('fld', 'fold', 'Fold amount');
  finish({
    module: 'folder',
    listen: 'Rich, buzzing synth harmonics built from a completely plain sine wave — bypass to hear the plain sine.',
    why: 'Wavefolder bends tall wave peaks back inward rather than flattening them, turning even the simplest pure wave into complex, lively overtones.',
    term: ['Wavefolder', 'Folds loud wave peaks back on themselves to create bright, animated synth harmonics.'],
    wire: ['vca.out', 'fld.in', 'A plain sine wave enters Wavefolder and emerges full of rich overtones.'],
    try: ['fld', 'bypass', true, 'Bypass Wavefolder to hear the plain, uncolored sine wave underneath.']
  });

  start(35, 'Ring modulator', 92, 0, .76);
  shelf('Metallic multiply');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  line('seq', 'Slow notes', 'clk.tick', [52, 55, 59, 57], .82);
  add('osc', 'osc', 'Smooth tone', { wave: 0, color: .15 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Shape', { attack: .015, decay: .3, sustain: .6, release: .22 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.1 }, { in: 'osc.out', level: 'env.out' });
  add('rng', 'ring', 'Ring modulator', { hz: 310, blend: .9 }, { in: 'vca.out' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'rng.out' });
  macro('rng', 'hz', 'Carrier pitch');
  finish({
    module: 'ring',
    listen: 'Eerie bell-like metallic tones — bypass Ring modulator to hear the ordinary smooth melody underneath.',
    why: 'Ring modulator multiplies your sound by a second wave (its built-in Carrier), replacing the original pitch with haunting metallic sum-and-difference tones.',
    term: ['Ring modulator', 'Multiplies two sounds together to produce robotic, sci-fi, or bell-like harmonics.'],
    wire: ['vca.out', 'rng.in', 'The smooth melody is multiplied by the ring modulator’s internal 310 Hz sine.'],
    try: ['rng', 'bypass', true, 'Bypass Ring modulator to reveal the simple smooth melody hiding inside.']
  });

  start(36, 'Bit crusher', 112, 0, .78);
  shelf('Retro grit');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('bd', 'kick', 'Kick', { decay: .32, color: .45 }, { gate: 'clk.half' });
  add('sd', 'snare', 'Snare', { decay: .22, color: .55 }, { gate: 'clk.tick' });
  add('mx', 'mix', 'Beat', { a: .8, b: .5 }, { a: 'bd.out', b: 'sd.out' });
  add('cr', 'crush', 'Bit crusher', { bits: 4, rate: 2600, blend: .92 }, { in: 'mx.sum' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'cr.out' });
  macro('cr', 'rate', 'Sample rate');
  finish({
    module: 'crush',
    listen: 'A crunchy, lo-fi retro video-game drum beat — bypass Bit crusher to hear the clean modern drums.',
    why: 'Bit crusher lowers both the loudness steps (Bits) and how often the sound updates (Rate), creating nostalgic, gritty digital crunch.',
    term: ['Bit crusher', 'Reduces digital resolution on purpose for crunchy, retro video-game grit.'],
    wire: ['mx.sum', 'cr.in', 'The mixed drum beat passes through the crusher before reaching the speakers.'],
    try: ['cr', 'bypass', true, 'Bypass Bit crusher to hear how clean and smooth the original drums actually are.']
  });

  start(37, 'Tape', 84, 0, .78);
  shelf('Warm wobble');
  add('bed', 'chord', 'Chord drone', { root: 48, chord: 3, bloom: .78 });
  add('tp', 'tape', 'Tape', { heat: .85, wow: .85, age: .78, blend: 1 }, { in: 'bed.out' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'tp.out' });
  macro('tp', 'wow', 'Pitch wobble');
  finish({
    module: 'tape',
    listen: 'A warm, gently wobbling old-cassette chord — bypass Tape to hear the crisp, rock-steady digital chord.',
    why: 'Tape softens harsh highs (Age), warms peaks (Heat), and lets pitch drift gently (Wow) like an aging magnetic tape deck.',
    term: ['Tape', 'Adds vintage warmth, soft treble roll-off, and gentle pitch wobble (Wow).'],
    wire: ['bed.out', 'tp.in', 'The steady chord flows through the tape deck before reaching the output.'],
    try: ['tp', 'bypass', true, 'Bypass Tape to hear the bright, rock-steady chord without warmth or wobble.']
  });

  start(38, 'Stereo chorus', 94, 0, .76);
  shelf('Wide shimmer');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  line('seq', 'Melody', 'clk.tick', [55, 60, 62, 57], .8);
  add('osc', 'osc', 'Single voice', { wave: 2, color: .5 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Shape', { attack: .015, decay: .25, sustain: .6, release: .2 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.05 }, { in: 'osc.out', level: 'env.out' });
  add('chr', 'chorus', 'Stereo chorus', { rate: 1.1, depth: .9, blend: .65 }, { in: 'vca.out' });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'chr.left', right: 'chr.right' });
  macro('chr', 'depth', 'Chorus depth');
  finish({
    module: 'chorus',
    listen: 'A wide, shimmering stereo synth line — bypass Stereo chorus to hear it collapse into one dry center voice.',
    why: 'Stereo chorus sends two gently swaying delayed copies to the left and right speakers, making one mono oscillator feel wide and doubled.',
    term: ['Stereo chorus', 'Adds two gently moving left/right copies so a single voice sounds wide and lush.'],
    wire: ['chr.right', 'out.right', 'Left and right outputs carry differently swaying copies to create stereo width.'],
    try: ['chr', 'bypass', true, 'Bypass Stereo chorus to compare the wide stereo shimmer against one plain dry voice.']
  });

  start(39, 'Phaser', 86, 0, .76);
  shelf('Swirling notches');
  add('osc', 'osc', 'Bright drone', { wave: 2, tune: -12, color: .92 });
  add('phs', 'phaser', 'Phaser', { rate: .65, feedback: .78, depth: .92, blend: .55 }, { in: 'osc.out' });
  add('out', 'output', 'Speakers', { level: .74 }, { left: 'phs.out' });
  macro('phs', 'rate', 'Sweep speed');
  finish({
    module: 'phaser',
    listen: 'A swirling, jet-plane swoosh sweeping through a steady buzz — bypass Phaser to hear the plain flat buzz.',
    why: 'Phaser shifts the timing of different frequencies and mixes them back with the original, carving moving hollow notches across the sound.',
    term: ['Phaser', 'Carves moving notches through a sound for a classic swirling, spacey sweep.'],
    wire: ['osc.out', 'phs.in', 'A bright steady buzz gives the phaser plenty of overtones to carve notches out of.'],
    try: ['phs', 'bypass', true, 'Bypass Phaser to hear the completely flat buzz underneath the swirl.']
  });

  start(40, 'Comb resonator', 106, 0, .78);
  shelf('Ringing tube');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('nz', 'noise', 'Noise burst', { color: .7, level: .9 });
  add('env', 'env', 'Short tap', { attack: .002, decay: .045, sustain: 0, release: .02 }, { gate: 'clk.tick' });
  add('vca', 'vca', 'Tap volume', { gain: 1.3 }, { in: 'nz.out', level: 'env.out' });
  add('cmb', 'comb', 'Comb resonator', { hz: 220, feedback: .91, damp: .25, blend: .95 }, { in: 'vca.out' });
  add('out', 'output', 'Speakers', { level: .86 }, { left: 'cmb.out' });
  macro('cmb', 'hz', 'Ring pitch');
  finish({
    module: 'comb',
    listen: 'Plain bursts of static turning into a ringing metallic musical note — bypass to hear just dry hiss.',
    why: 'Comb resonator is a tiny, tuned echo loop. When brief bursts of noise enter it, it rings at the Tune frequency like a plucked wire or hollow pipe.',
    term: ['Comb resonator', 'A super-short tuned echo that makes even unpitched noise ring like a musical string.'],
    wire: ['vca.out', 'cmb.in', 'Short noise puffs excite the comb resonator so it rings at 220 Hz (musical A).'],
    try: ['cmb', 'bypass', true, 'Bypass Comb resonator to hear that the source is only plain, unpitched noise puffs.']
  });

  start(41, 'Spectral freeze', 98, 0, .78);
  shelf('Frozen pad');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Plucks', 'clk.tick', [57, R, 64, R, 60, R, 67, R], .5);
  add('str', 'pluck', 'Plucked string', { decay: 1.6, color: .62 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('frz', 'freeze', 'Spectral freeze', { hold: 1, drift: .38, blend: .92 }, { in: 'str.out' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'frz.out' });
  macro('frz', 'hold', 'Freeze switch');
  finish({
    module: 'freeze',
    listen: 'A plucked note caught midair and held as an endless, shimmering pad — bypass to hear ordinary plucks.',
    why: 'Spectral freeze captures the strongest frequencies present the moment Hold turns on and sustains them indefinitely, with Drift adding gentle slow beating.',
    term: ['Spectral freeze', 'Captures a snapshot of a sound’s frequencies and sustains it like an endless pad.'],
    wire: ['str.out', 'frz.in', 'The first plucked note feeds Spectral freeze, which immediately locks onto its frequencies.'],
    try: ['frz', 'bypass', true, 'Bypass Spectral freeze to return to the ordinary separate plucks.']
  });

  // --- MIX & SPACE (y42–y47) ---
  start(42, 'Mixer', 108, 0, .78);
  shelf('Four-channel blend');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('bd', 'kick', 'Channel A · Kick', { decay: .32, color: .48 }, { gate: 'clk.half' });
  line('seq', 'Melody', 'clk.tick', [60, 64, 67, 72], .5);
  add('str', 'pluck', 'Channel B · Harp', { decay: 1.2, color: .6 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('mx', 'mix', 'Mixer', { a: .78, b: .76, c: 0, d: 0 }, { a: 'bd.out', b: 'str.out' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'mx.sum' });
  macro('mx', 'b', 'Harp volume');
  finish({
    module: 'mix',
    listen: 'A kick drum and a harp playing together — turn Channel B down to remove the harp while the drum stays.',
    why: 'Mixer lets up to four separate audio cables share one path, giving each voice its own volume dial.',
    term: ['Mixer', 'Combines up to four audio sounds into one stream with an individual volume knob for each.'],
    wire: ['str.out', 'mx.b', 'The harp enters channel B so its volume can be balanced independently from the kick on A.'],
    try: ['mx', 'b', 0, 'Turn channel B down to 0% to mute the harp while the kick drum keeps playing.']
  });

  start(43, 'Echo + hall', 96, 0, .78);
  shelf('Space & repeats');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  line('seq', 'Sparse notes', 'clk.tick', [57, R, 64, R, 60, R, 62, R], .45);
  add('str', 'pluck', 'Pluck', { decay: .9, color: .58 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('ech', 'echo', 'Echo + hall', { seconds: .39, feedback: .62, wet: .48, hall: .78 }, { in: 'str.out' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'ech.left', right: 'ech.right' });
  macro('ech', 'hall', 'Hall size');
  finish({
    module: 'echo',
    listen: 'Sparse plucks bouncing left and right inside a spacious hall — bypass Echo + hall to hear how dry they start.',
    why: 'Echo + hall combines ping-ponging stereo repeats with a smooth diffuse hall reverb so simple notes fill the room.',
    term: ['Echo', 'Repeating, fading copies of a sound; Hall blends them into a smooth room space.'],
    wire: ['str.out', 'ech.in', 'Dry plucks enter Echo + hall and emerge as a wide stereo pair of echoes and reverb.'],
    try: ['ech', 'bypass', true, 'Bypass Echo + hall to strip away the repeats and hall, leaving close-up dry plucks.']
  });

  start(44, 'Shimmer reverb', 88, 0, .78);
  shelf('Octave cloud');
  add('clk', 'clock', 'Beat clock', { division: 0 });
  line('seq', 'Sparse notes', 'clk.tick', [50, R, 57, R, 62, R, 55, R], .5);
  add('str', 'pluck', 'Pluck', { decay: 1.4, color: .5 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('shm', 'shimmer', 'Shimmer reverb', { lift: .82, decay: .82, tone: .65, blend: .62 }, { in: 'str.out' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'shm.left', right: 'shm.right' });
  macro('shm', 'lift', 'Octave lift');
  finish({
    module: 'shimmer',
    listen: 'Soft plucks followed by a glowing, octave-higher halo — bypass Shimmer reverb to hear just the bare plucks.',
    why: 'Shimmer reverb feeds an octave-up copy back into a lush room reverb, turning sparse notes into a floating choir-like cloud.',
    term: ['Shimmer reverb', 'A lush reverb that lifts its fading tail up by an octave for a glowing ambient halo.'],
    wire: ['str.out', 'shm.in', 'Each pluck sparks a bright octave-up reverb tail across left and right speakers.'],
    try: ['shm', 'bypass', true, 'Bypass Shimmer reverb to hear the bare dry plucks without the glowing halo.']
  });

  start(45, 'Stereo Out', 96, 0, .78);
  shelf('Stereo width');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Arpeggio', 'clk.tick', [52, 59, 64, 67], .65);
  add('str', 'pluck', 'Pluck', { decay: 1.5, color: .62 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('chr', 'chorus', 'Wide pair', { rate: .7, depth: .85, blend: .72 }, { in: 'str.out' });
  add('out', 'output', 'Stereo Out', { level: .84, width: 1.9 }, { left: 'chr.left', right: 'chr.right' });
  macro('out', 'width', 'Stereo width');
  finish({
    module: 'output',
    listen: 'An extra-wide stereo arpeggio that pulls tightly into the dead center when Width drops to 0%.',
    why: 'Stereo Out delivers left and right cables to your speakers. Width controls how far apart those two channels spread — 0% folds stereo down to centered mono.',
    term: ['Stereo', 'Separate left and right speaker channels that give music width and spaciousness.'],
    wire: ['chr.right', 'out.right', 'Having distinct signals on Left and Right lets the Width control spread or narrow the image.'],
    try: ['out', 'width', 0, 'Turn Width from 190% down to 0% to collapse the wide stereo image into centered mono.']
  });

  start(46, 'Spatial Pan', 102, 0, .78);
  shelf('Room placement');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Notes', 'clk.tick', [55, 62, 59, 67], .55);
  add('str', 'pluck', 'Pluck', { decay: 1.2, color: .58 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('pan', 'pan', 'Spatial Pan', { x: -.95, y: .2, distance: .05, level: .88 }, { in: 'str.out' });
  macro('pan', 'x', 'Left / right');
  finish({
    module: 'pan',
    listen: 'A plucked pattern sitting on the far left — flip X to send it jumping across to the far right.',
    why: 'Spatial Pan places a mono voice anywhere around you (left/right, front/back, near/far) and sends straight to your speaker or headphone setup without needing Stereo Out.',
    term: ['Spatial Pan', 'Moves a single sound around the room — left, right, front, back, and distance.'],
    wire: ['str.out', 'pan.in', 'Spatial Pan takes a mono sound and distributes it directly to your speakers.'],
    try: ['pan', 'x', .95, 'Move X from −0.95 (left) to +0.95 (right) to throw the sound across to the other side.']
  });

  start(47, 'Direct Out', 102, 0, .78);
  shelf('Single speaker');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Bass notes', 'clk.tick', [45, 52, 48, 55], .6);
  add('str', 'pluck', 'Pluck', { decay: 1.1, color: .5 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('dir', 'direct', 'Direct Out', { channel: 1, level: .88 }, { in: 'str.out' });
  macro('dir', 'channel', 'Speaker channel');
  finish({
    module: 'direct',
    listen: 'A voice routed straight to Speaker 1 (Left) — switch Channel to jump it exclusively to Speaker 2 (Right).',
    why: 'Direct Out bypasses panning and sends one sound straight to one numbered speaker in your current speaker setup (great for dedicated subwoofers or surround speakers).',
    term: ['Direct Out', 'Sends one audio cable directly to a single numbered speaker channel.'],
    wire: ['str.out', 'dir.in', 'Direct Out routes this voice straight to the selected speaker number.'],
    try: ['dir', 'channel', 2, 'Switch Channel from 1 (Left) to 2 (Right) to send the sound exclusively to the right speaker.']
  });

  // --- v3 MODULES (y48–y53) ---
  start(48, 'Rhythm chopper', 108, 0, .78);
  shelf('Timed dropouts');
  add('clk', 'clock', 'Beat clock', { division: 2 });
  add('smp', 'sampler', 'Reversed bell', { tune: 0, position: .02, length: .85, mode: 2 }, { gate: 'clk.bar' });
  add('chp', 'chop', 'Rhythm chopper', { drop: .55, pattern: 0, gate: .45, edge: .012, blend: 1 }, { in: 'smp.out', clock: 'clk.tick' });
  add('out', 'output', 'Speakers', { level: .88 }, { left: 'chp.out' });
  macro('chp', 'drop', 'Dropout amount');
  finish({
    module: 'chop',
    listen: 'A swooping reversed bell sliced by rhythmic dropouts — bypass Rhythm chopper to hear the smooth unbroken swell.',
    why: 'Rhythm chopper cuts soft-edged gaps in time with the clock, turning any sustained sample or drone into a syncopated groove without harsh clicks.',
    term: ['Rhythm chopper', 'Carves rhythmic dropouts and stutters into a sound in time with the beat.'],
    wire: ['smp.out', 'chp.in', 'The reversed bell flows through Rhythm chopper where clock pulses slice rhythmic gaps into it.'],
    try: ['chp', 'bypass', true, 'Bypass Rhythm chopper to hear the unbroken reversed bell underneath.']
  });

  start(49, 'Control blender', 98, 0, .76);
  shelf('Blended motion');
  add('lfo1', 'lfo', 'Slow wave', { rate: .35, wave: 0, depth: .8 });
  add('lfo2', 'lfo', 'Fast flutter', { rate: 3.6, wave: 0, depth: .75 });
  add('mix', 'cvmix', 'Control blender', { a: 1, b: 0, offset: 0 }, { a: 'lfo1.out', b: 'lfo2.out' });
  add('osc', 'osc', 'Buzzy tone', { wave: 2, tune: -12, color: .85 });
  add('flt', 'filter', 'Filter', { cutoff: 520, q: 2.2, depth: 2.2 }, { in: 'osc.out', cv: 'mix.out' });
  add('out', 'output', 'Speakers', { level: .74 }, { left: 'flt.out' });
  macro('mix', 'b', 'Add fast flutter');
  finish({
    module: 'cvmix',
    listen: 'A slow filter sweep that gains a fast fluttering ripple layered on top of the exact same knob.',
    why: 'Each blue CV socket accepts only one cable. Control blender combines up to four control cables first so slow and fast motions can move the same filter together.',
    term: ['Control blender', 'Combines up to four blue control cables into one blended movement.'],
    wire: ['mix.out', 'flt.cv', 'Both LFOs share this single cable into the filter once blended together.'],
    try: ['mix', 'b', 1.1, 'Raise B from 0 to 1.1× to blend the fast flutter right on top of the slow sweep.']
  });

  start(50, 'Evolving chord', 80, 0, .78);
  shelf('Two-key drone');
  add('drm', 'harmony', 'Evolving chord', { rootA: 38, rootB: 41, voicing: 0, morph: 0, binaural: 5, bloom: .62 });
  add('out', 'output', 'Speakers', { level: .82 }, { left: 'drm.left', right: 'drm.right' });
  macro('drm', 'morph', 'Key A ↔ B');
  finish({
    module: 'harmony',
    listen: 'A deep, wide stereo chord drone with gentle binaural shimmer — slide A ↔ B to glide into a second key.',
    why: 'Evolving chord smoothly voice-leads five notes from Key A (D minor) into Key B (F minor) while adding a subtle left/right binaural beat you can feel on headphones.',
    term: ['Binaural beats', 'A gentle frequency offset between left and right ears that creates a warm, hypnotic pulse on headphones.'],
    wire: ['drm.right', 'out.right', 'Using both Left and Right preserves the stereo binaural offset between your ears.'],
    try: ['drm', 'morph', 1, 'Glide A ↔ B from 0% (D minor) to 100% (F minor) and hear the harmony shift smoothly.']
  });

  start(51, 'Vintage ladder', 100, 0, .76);
  shelf('Warm 4-pole filter');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Bass', 'clk.tick', [36, 36, 43, 41, 36, R, 39, 43], .72);
  add('osc', 'osc', 'Raw saw', { wave: 2, color: .92 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Shape', { attack: .006, decay: .22, sustain: .5, release: .14 }, { gate: 'seq.gate' });
  add('vca', 'vca', 'Volume', { gain: 1.1 }, { in: 'osc.out', level: 'env.out' });
  add('lad', 'ladder', 'Vintage ladder', { cutoff: 420, res: .68, drive: .55, depth: 1.5 }, { in: 'vca.out', env: 'env.out' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'lad.out' });
  macro('lad', 'res', 'Resonance');
  finish({
    module: 'ladder',
    listen: 'A creamy, singing analog-style synth bass — bypass Vintage ladder to hear the raw buzzy oscillator.',
    why: 'Vintage ladder filters highs twice as steeply as Resonant filter and adds gentle internal saturation, giving bass lines a thick, singing analog character.',
    term: ['Vintage ladder', 'A steep four-stage low-pass filter with warm internal drive and singing resonance.'],
    wire: ['vca.out', 'lad.in', 'The raw bass enters Vintage ladder where drive and resonance sculpt it into a creamy synth voice.'],
    try: ['lad', 'bypass', true, 'Bypass Vintage ladder to compare the creamy analog sculpt against the raw sawtooth.']
  });

  start(52, 'Tube warmth', 84, 0, .78);
  shelf('Analog glow');
  add('bed', 'chord', 'Chord drone', { root: 45, chord: 0, bloom: .65 });
  add('tb', 'tube', 'Tube warmth', { warmth: .82, bias: .72, tone: .58, blend: 1 }, { in: 'bed.out' });
  add('out', 'output', 'Speakers', { level: .84 }, { left: 'tb.out' });
  macro('tb', 'warmth', 'Tube warmth');
  finish({
    module: 'tube',
    listen: 'A chord bathed in rich, velvety tube saturation — bypass Tube warmth to hear the cleaner digital chord.',
    why: 'Tube warmth gently rounds peaks and introduces smooth even harmonics like a glowing studio tube amplifier, adding body without harsh distortion.',
    term: ['Tube warmth', 'Silky analog-style saturation that adds rich harmonic glow without heavy grit.'],
    wire: ['bed.out', 'tb.in', 'The chord passes through Tube warmth to pick up gentle harmonic richness and weight.'],
    try: ['tb', 'bypass', true, 'Bypass Tube warmth to compare the glowing analog body against the clean original chord.']
  });

  start(53, 'State mapper', 102, 0, .76);
  shelf('Adaptive control');
  add('st', 'state', 'State mapper', { source: 0, amount: .15, curve: 1, glide: .2, threshold: .55, sync: 0 });
  add('osc', 'osc', 'Drone', { wave: 2, tune: -12, color: .85 });
  add('flt', 'filter', 'Tone', { cutoff: 260, q: 2.2, depth: 3.4 }, { in: 'osc.out', cv: 'st.out' });
  add('out', 'output', 'Speakers', { level: .78 }, { left: 'flt.out' });
  macro('st', 'amount', 'State level');
  finish({
    module: 'state',
    listen: 'A dark, tense drone that opens up smoothly into bright urgency as the state signal rises.',
    why: 'State mapper translates a live performance or game variable (like Tension, Danger, or Health) through a chosen curve and smooth glide so the music responds naturally without abrupt jumps.',
    term: ['State mapper', 'Converts a live game or performance value into smooth musical control signals and threshold switches.'],
    wire: ['st.out', 'flt.cv', 'The smoothed curve from State mapper opens and darkens the filter’s brightness.'],
    try: ['st', 'amount', .92, 'Raise Level from 15% to 92% to hear the smooth S-curve open the filter into bright urgency.']
  });

  // Every row has a real before/after knob. Keep the dry path short enough
  // to hear the difference within the first four seconds.
  const lessons=[
    ['book','page',2,'Turn the page. The second tune begins with three notes at once.'],
    ['player','speed',2,'Double the speed. Notice the silence before the page starts again.'],
    ['transform','style',2,'Trade the upside-down tune for one played from the end.'],
    ['selector','pages',1,'Stay on the first page. Can you hear the missing answer?'],
    ['memory','back',0,'Read the newest page instead of the previous one. Now the second page arrives immediately.'],
    ['recall','wait',.125,'Move the remembered tune almost onto the first beat.'],
    ['variation','range',12,'Allow a much larger jump when a note changes.'],
    ['familiarity','bias',1,'Let even the first hearing open the filter wide.'],
    ['listener','when',0,'Strike the drum at the beginning instead of after a long note.'],
    ['respond','wait',1,'Wait a full beat before speaking.'],
    ['turns','mode',2,'Let both voices sing every page instead of taking turns.'],
    ['relation','style',2,'Turn the answer upside down instead of following a fifth above.'],
    ['center','root',61,'Move home up one key. Listen for the notes that have to move.'],
    ['progress','root',53,'Move every chord down while keeping the distances within it.'],
    ['leading','travel',0,'Freeze each voice at its first pitch and listen for the missing change.'],
    ['borrow','other',6,'Borrow from a more distant key. Listen for a different ending.'],
    ['tension','amount',1,'Push the tune toward notes that rub against home.'],
    ['cadence','styleEnd',2,'Interrupt the ending. Does it feel as if another note is due?'],
    ['conductor','scale',8,'Slow the change of mood so the quiet opening lasts.'],
    ['bridge','shift',12,'Move the old sequencer up an octave on its way into the piano.'],
    ['formula','threshold',.85,'Move the dividing line. The rule now chooses the muffled sound.'],
    ['piano','touch',1,'Bring out the metal hiding behind the hammer strike.'],
    ['bowed','color',1,'Bring the upper tones forward and listen for the rough edge.'],
    ['breath','touch',1,'Bring up the air moving around the pipe tone.'],
    ['choir','color',1,'Change the shape of the vowels without changing the words of the tune.'],
    ['body','blend',0,'Remove the hollow wooden chest and hear just the strike.'],
    ['modal','blend',0,'Take the bowl away. Notice the loss of the long metallic ring.'],
    ['sympathy','blend',0,'Damp the surrounding strings so only the piano remains.'],
    ['tapeDeck','wow',1,'Bend the pitch as if the tape were moving unevenly.']
  ];
  for(const [j,[type,key,value,hint]] of lessons.entries()){
    const spec=lib[type],id='focus';
    const project=start(54+j,spec.name,132,0,.79);shelf('Listen for one change');
    const changing=type==='memory'||type==='selector';
    const source=type==='book'?id:'page';
    const focus=(params={},ins={},data={})=>add(id,type,spec.name,params,ins,data);
    let wire,signal='page.page',sound='voice.out';
    if(type==='bridge'){
      add('pulse','clock','Pulse',{division:1});
      add('row','seq','Old tune',{},{clock:'pulse.tick'});
      focus({},{pitch:'row.pitch',gate:'row.gate'});signal=id+'.notes';
    }else if(type==='progress'||type==='leading'){
      add(type==='progress'?id:'ch','progress','Changing chords',{bars:1,root:60});
      if(type==='leading')focus({},{in:'ch.chord'});
      signal=type==='progress'?id+'.chord':id+'.out';
    }else{
      if(changing)add(type==='selector'?id:'pick','selector','Turn pages',{bars:1,pages:2});
      const inputs=changing?{choose:(type==='selector'?id:'pick')+'.choose'}:{};
      const data=type==='cadence'?{pages:[{name:'Ask',steps:[[60,1],[67,1],[63,1],[62,1]]}]}:{};
      add(source,'book','Little tune',{},inputs,data);signal=source+'.page';
      if(['memory','recall','transform','variation','respond','relation','center','borrow','tension','cadence'].includes(type)){
        const params={variation:{amount:1},respond:{after:0,wait:.125},borrow:{amount:1,other:0},tension:{amount:0},center:{mode:1}};
        focus(params[type],{in:signal});signal=id+'.out';
      }
    }
    if(type==='listener'){
      focus({when:3,wait:.75},{in:signal});add('voice','kick','Time marker',{},{gate:'focus.cue'});
    }else{
      if(type==='turns'){focus({},{in:signal});signal=id+'.a'}
      const player=type==='player'?id:'play';
      add(player,'player','Read the page',{},{in:signal});
      const voice=['piano','bowed','breath','choir'].includes(type);
      add(voice?id:'voice',voice?type:'piano','First voice',voice?{color:.15,touch:.1}:{},{in:player+'.notes'});
      if(voice)sound=id+'.out';
      if(type==='turns'){
        add('second','player','Reply',{shift:7},{in:'focus.b'});
        add('air','breath','Air',{},{in:'second.notes'});
        add('duet','mix','Duet',{a:.8,b:.8},{a:sound,b:'air.out'});sound='duet.sum';
      }
      if(['familiarity','formula','conductor'].includes(type)){
        if(type==='familiarity')focus({},{in:signal});
        if(type==='formula')focus({}, {},{rules:'x = choose(0.6 > threshold, 1, 0)'});
        if(type==='conductor')focus({fade:.25},{},{movements:[{name:'Hush',min:1,max:1,activity:.06},{name:'Wake',min:1,max:1,activity:1}]});
        add('shade','filter','Curtain',{cutoff:165,depth:4},{in:sound,cv:'focus.'+({formula:'x',conductor:'activity',familiarity:'out'})[type]});sound='shade.out';
      }
      if(['body','modal','sympathy','tapeDeck'].includes(type)){
        focus(type==='tapeDeck'?{wow:0}:{blend:.85},{in:sound});sound='focus.out';
      }
    }
    add('exit','output','Stereo out',{level:.85},{left:sound});
    const pair=project.cables.find(([src])=>src.startsWith('focus.'));
    finish({module:type,listen:spec.about,why:spec.patch,term:[spec.name,spec.about],
      wire:[...pair,'Follow this cable from '+spec.name+'. '+spec.patch],try:[id,key,value,hint]});
  }
}
