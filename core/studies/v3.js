'use strict';
// OpenSynthRack musical examples (x52–x59) showcasing Rhythm chopper dropouts,
// Control blender, Evolving dual-key binaural harmony, Vintage ladder, Tube warmth,
// State mapper adaptive music, and two-key polyphonic call-and-response.
function v3Studies({ start, shelf, add, line, macro, finish }) {
  const R = null;

  start(52, 'Reversed bell dropouts', 106, .08, .78);
  shelf('Pulse & reversed sample');
  add('clk', 'clock', 'Beat clock', { division: 2 });
  add('bd', 'kick', 'Anchor kick', { tune: -2, decay: .36, color: .44 }, { gate: 'clk.half' });
  add('smp', 'sampler', 'Reversed bell', { tune: 0, position: .02, length: .86, mode: 2 }, { gate: 'clk.bar' });
  add('chp', 'chop', 'Rhythm chopper', { drop: .54, pattern: 0, gate: .48, edge: .012, blend: .95 },
    { in: 'smp.out', clock: 'clk.tick' });
  shelf('Space');
  add('mx', 'mix', 'Balance', { a: .68, b: .82, c: 0, d: 0 }, { a: 'bd.out', b: 'chp.out' });
  add('ech', 'echo', 'Hall repeats', { seconds: .424, feedback: .48, wet: .34, hall: .66 }, { in: 'mx.sum' });
  add('out', 'output', 'Stereo out', { level: .86 }, { left: 'ech.left', right: 'ech.right' });
  macro('chp', 'drop', 'Dropout chance');
  finish({
    listen: 'A swooping reversed bell carved into rhythmic fragments over a steady kick — bypass Rhythm chopper to hear it smooth out.',
    why: 'Playing a bell backward creates a rising swell. Feeding that swell through Rhythm chopper synced to the fast clock turns it into a pulsing groove with soft, click-free dropouts.',
    term: ['Timed dropout', 'Rhythmically cutting brief silent gaps into a steady sound or sample in time with the beat.'],
    wire: ['clk.tick', 'chp.clock', 'Sixteenth-note ticks drive Rhythm chopper so every dropout lands tightly in the groove.'],
    try: ['chp', 'bypass', true, 'Bypass Rhythm chopper to hear the smooth, unbroken reversed bell underneath.']
  });

  start(53, 'Blended filter tides', 92, .05, .76);
  shelf('Two motions, one knob');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  line('seq', 'Bass ostinato', 'clk.tick', [38, 38, 45, 43, 38, R, 41, 45, 38, 38, 48, 45], .72);
  add('slw', 'lfo', 'Slow tide', { rate: .22, wave: 0, depth: .75 });
  add('chs', 'chaos', 'Living wander', { rate: .9, depth: .9 });
  add('cmx', 'cvmix', 'Control blender', { a: .8, b: .95, offset: .1 }, { a: 'slw.out', b: 'chs.x' });
  shelf('Voice');
  add('ss', 'supersaw', 'Thick saw', { spread: .42, body: .32 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Note shape', { attack: .008, decay: .28, sustain: .48, release: .22 }, { gate: 'seq.gate' });
  add('lad', 'ladder', 'Vintage ladder', { cutoff: 480, res: .56, drive: .44, depth: 1.9 },
    { in: 'ss.out', cv: 'cmx.out', env: 'env.out' });
  add('vca', 'vca', 'Amp', { gain: 1.05 }, { in: 'lad.out', level: 'env.out' });
  add('ech', 'echo', 'Room', { seconds: .489, feedback: .36, wet: .24, hall: .46 }, { in: 'vca.out' });
  add('out', 'output', 'Stereo out', { level: .84 }, { left: 'ech.left', right: 'ech.right' });
  macro('cmx', 'b', 'Chaos blend');
  finish({
    listen: 'A thick synth bass whose filter sweeps predictably while also flickering with organic, living surprises.',
    why: 'Because each CV socket takes only one cable, Control blender combines a regular LFO with unpredictable Chaotic motion first so both shape the same Vintage ladder cutoff together.',
    term: ['Control blender', 'Mixes up to four blue control cables onto one output so multiple motions can steer the same knob.'],
    wire: ['cmx.out', 'lad.cv', 'One blended control cable carries both the slow wave and chaotic flutter into the filter.'],
    try: ['cmx', 'b', 0, 'Turn B down to 0 to mute Chaotic motion and hear how mechanical the regular LFO sounds alone.']
  });

  start(54, 'Two-key binaural horizon', 76, 0, .78);
  shelf('Shifting drone');
  add('drm', 'harmony', 'Evolving chord', { rootA: 38, rootB: 41, voicing: 0, morph: 0, binaural: 5, bloom: .6 }, {});
  add('tbL', 'tube', 'Warm left', { warmth: .5, bias: .4, tone: .58, blend: .82 }, { in: 'drm.left' });
  add('tbR', 'tube', 'Warm right', { warmth: .5, bias: .4, tone: .58, blend: .82 }, { in: 'drm.right' });
  add('bedOut', 'output', 'Binaural drone', { level: .74, width: 1.06 }, { left: 'tbL.out', right: 'tbR.out' });
  shelf('Borrowed-key harp');
  add('clk', 'clock', 'Pulse', { division: 1 });
  line('mel', 'Harp motif', 'clk.tick', [60, R, 67, R, 63, 70, R, 67, R], .55, { transpose: 'drm.key' });
  add('hrp', 'pluck', 'Harp', { tune: 12, decay: 2.8, color: .48 }, { pitch: 'mel.pitch', gate: 'mel.gate' });
  add('shm', 'shimmer', 'Halo', { lift: .38, decay: .52, tone: .5, blend: .24 }, { in: 'hrp.out' });
  add('out', 'output', 'Harp out', { level: .78 }, { left: 'shm.left', right: 'shm.right' });
  macro('drm', 'morph', 'Key A ↔ B');
  finish({
    listen: 'A wide binaural D-minor drone with a harp floating above it — slide A ↔ B and BOTH the drone and harp glide into F minor together.',
    why: 'Evolving chord sends its current root note out of its blue key socket. Patching that into the sequencer’s transpose socket lets the harp borrow whichever key the drone is currently visiting.',
    term: ['Binaural beats', 'A gentle Hz offset between left and right ears that creates a warm pulsing sensation on headphones.'],
    wire: ['drm.key', 'mel.transpose', 'This cable shares the drone’s live root key with the harp sequencer so both shift keys together.'],
    try: ['drm', 'morph', 1, 'Move A ↔ B from 0% (D minor) to 100% (F minor) and hear the entire piece glide into the darker second key.']
  });

  start(55, 'Creamy vintage ladder', 102, .12, .78);
  shelf('Groove');
  add('clk', 'clock', 'Beat clock', { division: 2 });
  add('bd', 'kick', 'Kick', { tune: -2, decay: .34, color: .46 }, { gate: 'clk.half' });
  line('seq', 'Acid bass', 'clk.tick', [36, 36, 48, 39, 36, R, 43, 41, 36, 48, R, 43, 39, R, 41, 36], .62);
  add('osc', 'osc', 'Saw wave', { wave: 2, color: .94 }, { pitch: 'seq.pitch' });
  add('env', 'env', 'Filter snap', { attack: .004, decay: .22, sustain: .18, release: .12 }, { gate: 'seq.gate' });
  add('lad', 'ladder', 'Vintage ladder', { cutoff: 320, res: .74, drive: .56, depth: 2 },
    { in: 'osc.out', env: 'env.out' });
  add('vca', 'vca', 'Amp', { gain: 1.15 }, { in: 'lad.out', level: 'env.out' });
  shelf('Mix');
  add('mx', 'mix', 'Mix', { a: .72, b: .86, c: 0, d: 0 }, { a: 'bd.out', b: 'vca.out' });
  add('ech', 'echo', 'Tight room', { seconds: .294, feedback: .28, wet: .18, hall: .32 }, { in: 'mx.sum' });
  add('out', 'output', 'Stereo out', { level: .84 }, { left: 'ech.left', right: 'ech.right' });
  macro('lad', 'res', 'Singing peak');
  finish({
    listen: 'A bouncy, singing analog bass line over a steady kick — drop Resonance low to hear the liquid squelch disappear.',
    why: 'Vintage ladder uses four warm saturating stages in series, giving a steeper, creamier curve than a standard 2-pole filter while keeping deep bass solid even at high Resonance.',
    term: ['Vintage ladder filter', 'A steep 4-stage analog-style low-pass filter with warm internal drive and singing resonance.'],
    wire: ['env.out', 'lad.env', 'Each note’s envelope kicks the ladder cutoff open and lets it sweep back down with a liquid chirp.'],
    try: ['lad', 'res', .05, 'Drop Resonance from 74% to 5% to compare the singing analog edge against a plain dark bass.']
  });

  start(56, 'Velvet tube glue', 88, .1, .78);
  shelf('Ensemble');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('bed', 'chord', 'Warm pad', { root: 45, chord: 0, bloom: .64 });
  line('seq', 'Melody', 'clk.tick', [57, R, 64, 67, R, 62, 60, R], .55);
  add('str', 'pluck', 'Harp', { decay: 2.1, color: .56 }, { pitch: 'seq.pitch', gate: 'seq.gate' });
  add('bd', 'kick', 'Soft kick', { tune: -3, decay: .4, color: .36 }, { gate: 'clk.half' });
  shelf('Master warmth');
  add('mx', 'mix', 'Ensemble bus', { a: .66, b: .7, c: .68, d: 0 }, { a: 'bed.out', b: 'str.out', c: 'bd.out' });
  add('tb', 'tube', 'Tube warmth', { warmth: .82, bias: .68, tone: .58, blend: .95 }, { in: 'mx.sum' });
  add('ech', 'echo', 'Warm room', { seconds: .511, feedback: .38, wet: .24, hall: .56 }, { in: 'tb.out' });
  add('out', 'output', 'Stereo out', { level: .84 }, { left: 'ech.left', right: 'ech.right' });
  macro('tb', 'warmth', 'Tube warmth');
  finish({
    listen: 'A whole trio (pad, harp, and soft kick) glued together through glowing vacuum-tube warmth — bypass to hear it dry.',
    why: 'Putting Tube warmth after a mixer gently rounds combined peaks and adds silky even harmonics so separate voices feel like they were recorded through the same vintage console.',
    term: ['Tube warmth', 'Gentle, glowing analog saturation that glues separate sounds together without harsh fuzz.'],
    wire: ['mx.sum', 'tb.in', 'All three voices enter Tube warmth together so they interact warmly inside the tube stage.'],
    try: ['tb', 'bypass', true, 'Bypass Tube warmth to compare the rich analog glue against the cleaner digital mix.']
  });

  start(57, 'Adaptive state surge', 96, .06, .78);
  shelf('State control');
  add('clk', 'clock', 'Beat clock', { division: 2 });
  add('st', 'state', 'State mapper', { source: 0, amount: .14, curve: 1, glide: .35, threshold: .55, sync: 0 }, { clock: 'clk.bar' });
  shelf('Adaptive rack');
  add('drm', 'harmony', 'Threat drone', { rootA: 38, rootB: 44, voicing: 1, morph: 0, binaural: 4, bloom: .48 },
    { morphCV: 'st.out', swell: 'st.out' });
  add('lad', 'ladder', 'Tension filter', { cutoff: 260, res: .48, drive: .45, depth: 2.8 }, { in: 'drm.out', cv: 'st.out' });
  add('chp', 'chop', 'Urgency pulse', { drop: .2, pattern: 2, gate: .55, edge: .012, blend: .9 },
    { in: 'lad.out', clock: 'clk.tick', cv: 'st.out' });
  add('bd', 'kick', 'Danger heartbeat', { tune: -2, decay: .32, color: .55 }, { gate: 'clk.half', vel: 'st.out' });
  add('mx', 'mix', 'Score', { a: .82, b: .76, c: 0, d: 0 }, { a: 'chp.out', b: 'bd.out' });
  add('ech', 'echo', 'Chamber', { seconds: .468, feedback: .44, wet: .28, hall: .64 }, { in: 'mx.sum' });
  add('out', 'output', 'Stereo out', { level: .84 }, { left: 'ech.left', right: 'ech.right' });
  macro('st', 'amount', 'Danger level');
  finish({
    listen: 'One single Danger control transforms calm ambient stillness into a pulsing, urgent threat score.',
    why: 'State mapper fans out one game or performance variable to shift key, open the ladder filter, intensify rhythmic dropouts, and bring in the kick drum smoothly — with zero abrupt jumps.',
    term: ['State mapper', 'Translates a live game or performance variable into smoothed musical control curves.'],
    wire: ['st.out', 'chp.cv', 'As the state level rises, Rhythm chopper starts carving urgent stuttering pulses into the drone.'],
    try: ['st', 'amount', .92, 'Raise Danger level from 14% to 92% to hear the entire soundtrack shift from calm to intense urgency.']
  });

  start(58, 'Two-key call and response', 84, .06, .78);
  shelf('Split beat');
  add('clk', 'clock', 'Beat clock', { division: 1 });
  add('sp', 'prob', 'Call / Response', { chance: .52 }, { clock: 'clk.tick' });
  add('drm', 'harmony', 'Oscillating bed', { rootA: 38, rootB: 41, voicing: 0, morph: .45, binaural: 4.5, bloom: .5 });
  shelf('Two conversing keys');
  line('call', 'D-minor call', 'sp.gate', [50, 53, 57, 51, 55, 48, 57], .65);
  add('v1', 'pluck', 'Call harp', { decay: 2.2, color: .52 }, { pitch: 'call.pitch', gate: 'call.gate' });
  line('ans', 'F-minor answer', 'sp.skip', [65, 68, 63, 72, 67, 60, 68, 64, 65], .55);
  add('v2', 'fm', 'Answer bell', { ratio: 3, index: .32 }, { pitch: 'ans.pitch' });
  add('env', 'env', 'Bell shape', { attack: .006, decay: .7, sustain: .1, release: 1.4 }, { gate: 'ans.gate' });
  add('vca', 'vca', 'Bell amp', { gain: .95 }, { in: 'v2.out', level: 'env.out' });
  shelf('Room');
  add('mx', 'mix', 'Ensemble', { a: .56, b: .76, c: .72, d: 0 }, { a: 'drm.out', b: 'v1.out', c: 'vca.out' });
  add('ech', 'echo', 'Hall', { seconds: .535, feedback: .5, wet: .34, hall: .8 }, { in: 'mx.sum' });
  add('out', 'output', 'Stereo out', { level: .84 }, { left: 'ech.left', right: 'ech.right' });
  macro('sp', 'chance', 'Call ↔ Answer');
  finish({
    listen: 'A D-minor harp and an F-minor bell taking turns answering each other over a moody two-key drone.',
    why: 'Probability gate sends every pulse to EITHER the Call (gate) OR the Answer (skip), so the two melodies leave space for one another while their different keys create eerie, coherent tension.',
    term: ['Probability gate', 'Splits incoming pulses between two outputs so two instruments can converse without crowding each other.'],
    wire: ['sp.skip', 'ans.clock', 'Every pulse skipped by the D-minor harp advances the F-minor answer bell instead.'],
    try: ['sp', 'chance', 1, 'Push Call ↔ Answer to 100% so only the D-minor harp speaks and notice how much conversation disappears.']
  });

  start(59, 'The Bell Below', 68, .075, .83).seed = 712953;
  shelf("The doors");
  add("time","clock","Uneven footsteps",{division:1});
  add("arc","arrange","Two rooms",{fade:1.5,follow:.75},{},{scenes:[
    ["Knock",4,.28,.92,.15,0,[0,5,0,3,0,1]],
    ["Someone inside",6,.5,.82,.52,3,[2,0,5,0,1,0]],
    ["Through the wall",5,.76,.6,.84,0,[0,2,0,5,0,3]],
    ["The wrong name",7,.88,.96,.94,3,[1,0,2,0,6,0]],
    ["Wait",3,.14,.32,.08,0,[0,5,0,1,0,3]],
    ["No answer",5,.36,.52,.32,3,[5,0,4,0,3,0]]
  ].map(([name,bars,level,density,color,transpose,weights])=>({name,bars,level,density,color,transpose,weights}))});
  add("tide","slow","Air in the room",{rate:.0073,phase:.66,depth:.7});
  add("wind","chaos","Friction",{rate:.084,depth:.38});
  shelf("Under the floor");
  add("floor","harmony","E + scene shift",{rootA:40,rootB:40,morph:0,voicing:0,binaural:3.2,bloom:.28},{cv:"arc.pitch",swell:"tide.out"});
  add("bed","output","Foundation",{level:.36,width:1},{left:"floor.left",right:"floor.right"});
  shelf("I   Three knocks");
  line("hesitate","Courage","time.bar",[[60,1,1],[60,1,.9],[60,1,.85],[60,1,.65],[60,1,.23],[60,1,.94],[60,1,.78]],.5);
  line("knock","E   B   F to E","time.tick",[52,R,R,59,R,[53,.86,.67],52,R,R,R,R,R,R,[50,.23,.4],R,R],.71,{density:"hesitate.accent"},0);
  add("wood","pluck","Hollow wood",{color:.32,decay:4.8},{pitch:"knock.pitch",gate:"knock.gate",vel:"knock.accent"});
  add("bow","table","Horsehair",{scan:.21,warp:.06,tune:-12},{pitch:"knock.pitch",scanCV:"wind.x"});
  add("pull","env","Draw the bow",{attack:.24,decay:.58,sustain:.57,release:1.45},{gate:"knock.gate"});
  add("body","vca","Cellar",{gain:.61},{in:"bow.out",level:"pull.out"});
  add("dark","ladder","Felt",{cutoff:370,res:.18,drive:.16,depth:1.15},{in:"body.out",cv:"arc.color"});
  shelf("II   Behind the wall");
  line("reply","Bb   A   G to D","time.tick",[R,R,R,R,R,R,R,[70,.52,.46],70,R,69,67,R,[62,.88,.8],R,[66,.36,.42]],.8,{density:"arc.density"},.16);
  add("wire","pluck","Copper wire",{color:.49,decay:5.8},{pitch:"reply.pitch",gate:"reply.gate",vel:"reply.accent"});
  add("glass","fm","Blown glass",{ratio:2.01,index:.15},{pitch:"reply.pitch"});
  add("lips","env","After the strike",{attack:.105,decay:.41,sustain:.34,release:1.62},{gate:"reply.gate"});
  add("answer","vca","Air",{gain:.41},{in:"glass.out",level:"lips.out"});
  shelf("III   The eavesdropper");
  line("borrow","Borrow a fifth","time.bar",[60,60,60,65,60,55,60,60,65,60,60],.5);
  line("stolen","A broken mirror","time.tick",[R,R,[76,.57,.5],R,77,R,R,R,[71,.8,.68],R,74,R, R],.49,{density:"arc.color",transpose:"borrow.pitch"},.13);
  add("star","pluck","Fine silver",{color:.56,decay:6.9},{pitch:"stolen.pitch",gate:"stolen.gate",vel:"stolen.accent"});
  add("halo","shimmer","Ice",{lift:.52,decay:.72,tone:.43,blend:.41},{in:"star.out",cv:"wind.y"});
  shelf("Two sides of the door");
  add("near","mix","Near side",{a:.82,b:.54,c:.27,d:.22},{a:"wood.out",b:"dark.out",c:"answer.out",d:"halo.out"});
  add("far","mix","Far side",{a:.77,b:.39,c:.45,d:.23},{a:"wire.out",b:"answer.out",c:"halo.out",d:"dark.out"});
  add("stone","echo","Stone",{seconds:.662,feedback:.39,wet:.29,hall:.78},{in:"near.sum"});
  add("iron","echo","Iron",{seconds:.441,feedback:.34,wet:.23,hall:.84},{in:"far.sum"});
  add("left","output","At the door",{level:.67,width:.84},{left:"stone.left",right:"stone.right"});
  add("right","output","In the room",{level:.66,width:.92},{left:"iron.right",right:"iron.left"});
  add("doors","output","Across the threshold",{level:.24,width:1},{left:"near.sum",right:"far.sum"});
  macro("floor","binaural","Beating");macro("bed","level","Floor");macro("near","a","Knocks");macro("far","a","Reply");macro("far","c","Silver");macro("stone","hall","Distance");
  finish({
    listen: 'On headphones, listen for three knocks, a falling reply and a high string that slips between them. At fourteen seconds the floor moves.',
    why: 'The low string asks in the first bar and the copper string answers in the second. The bass changes from E to G while the strings keep their notes. Which voice sounds at home now?',
    term: ['Call and response', 'One voice leaves an opening for another to answer. The high string counts thirteen steps, so it interrupts at a different point each time.'],
    wire: ['arc.pitch','floor.cv','Only the floor follows the scene change. Leave the higher strings where they are and listen to the same notes take on a different meaning.'],
    try: ['bed','level',0,'Take the bass away for two exchanges, then bring it back. Can you still hear the room change without it?']
  });


  // Seven small scores for learning by ear. Each player has its own clock
  // within a page, so an answer can run across the next bar.
  function study(index,name,bpm,build,lesson){
    start(index,name,bpm,.03,.86);shelf('The score');
    const sounds=[];
    function voice(id,source,type,shift=0,params={}){
      add(id+'Read','player',id+' timing',{shift},{in:source});
      add(id,type,id,params,{in:id+'Read.notes'});sounds.push(id+'.out');
    }
    build(voice,sounds);
    shelf('The room');
    const ports={};sounds.forEach((s,j)=>ports['abcd'[j]]=s);
    add('balance','mix','Ensemble',{a:.83,b:.68,c:.42,d:.52},ports);
    add('room','echo','Small room',{seconds:.387,hall:.58,wet:.19},{in:'balance.sum'});
    add('end','output','Listen',{level:.92},{left:'room.left',right:'room.right'});
    const [listen,why,term,meaning,from,to,tip,id,key,target,experiment]=lesson;
    macro(id,key,'Try this');
    finish({listen,why,term:[term,meaning],wire:[from,to,tip],try:[id,key,target,experiment]});
  }
  study(60,'The mirrored orchard',104,(voice)=>{
    add('path','selector','Garden path',{pages:3,style:2});
    add('leaf','book','Windfall',{pause:2},{choose:'path.choose'});
    add('flip','transform','In a puddle',{style:1},{in:'leaf.page'});
    add('late','respond','Distant bird',{after:0,wait:1.5},{in:'flip.out'});
    voice('Apple','leaf.page','piano');voice('Thrush','late.out','breath',12);
  },['Follow the piano up. Which way does the pipe go?','Two readers share a tune. The second turns its rises into falls and waits a beat and a half.',
    'Inversion','Each step away from the first pitch goes the opposite way.','flip.out','late.in','Delay the reflection before playing it.',
    'flip','style',0,'Remove the mirror. The two voices now trace the same shape.']);
  study(61,'Lanterns on the sill',87,(voice)=>{
    add('road','progress','Night walk',{root:48,bars:1});
    add('feet','leading','Small footsteps',{travel:4},{in:'road.chord'});
    add('song','book','Lantern',{},{},{pages:[{name:'Light',steps:[[72,1.5],[71,.5],[67,1],[65,1]]}]});
    add('home','center','Local scale',{mode:2},{in:'song.page',key:'road.key'});
    add('endNote','cadence','Last word',{},{in:'home.out',key:'road.key'});
    voice('Candles','feet.out','choir');voice('Moth','endNote.out','piano');
  },['Listen for the top note settling onto a changing chord.','The bass supplies the home note. The final note of the piano line finds that home or a close relative.',
    'Cadence','The gesture that tells us a musical thought has finished.','road.key','endNote.key','Each new chord gives the melody another destination.',
    'endNote','styleEnd',2,'Leave the ending unresolved and wait for the next chord.']);
  study(62,'A letter sent twice',115,(voice,sounds)=>{
    add('turn','selector','By post',{pages:3});add('page','book','Dear friend',{},{choose:'turn.choose'});
    add('keep','memory','Three letters',{back:1},{in:'page.page'});
    add('post','recall','Late delivery',{keep:1,wait:1},{in:'keep.out'});
    add('smudge','variation','Rain',{amount:.22,range:2},{in:'post.out'});
    add('known','familiarity','Known hand',{},{in:'page.page'});
    voice('Writer','page.page','piano');
    add('read','player','Read again',{shift:-12},{in:'smudge.out'});
    add('letter','bowed','Recipient',{},{in:'read.notes',swell:'known.out'});
    add('bal','vca','Quiet reply',{gain:.71,bias:1},{in:'letter.out'});sounds.push('bal.out');
  },['The piano has moved on. The low string still remembers yesterday.','The reply looks back one page and occasionally misreads an interval. Returning pages strengthen the bow.',
    'Recall','Wait, then perform a stored idea.','keep.out','post.in','This is the page selected from the past.',
    'post','wait',.125,'Shorten the wait. Is the answer still one page behind?']);
  study(63,'Table for three',126,(voice,sounds)=>{
    add('ask','book','Tea for two',{pause:2});
    add('chairs','turns','Chairs',{},{in:'ask.page'});
    add('talk','relation','Third guest',{style:3},{in:'ask.page'});
    add('watch','listener','Listen for a held note',{when:3,wait:.5},{in:'ask.page'});
    add('cut','respond','An interruption',{after:0,wait:.125},{in:'talk.out',cue:'watch.cue'});
    voice('Guest','chairs.a','piano');voice('Host','chairs.b','bowed',-12);voice('Child','cut.out','breath');
  },['The high pipe keeps butting in. Count how many notes it steals.','The piano and bow take turns. A long note gives the smallest voice permission to speak.',
    'Interruption','An answer begins before the question finishes.','watch.cue','cut.cue','The listener tells the child when to interrupt.',
    'chairs','mode',2,'Let both adults speak at once. Can you still pick out the child?']);
  study(64,'The locksmith',95,(voice,sounds)=>{
    add('pulse','clock','Pendulum',{division:1});
    line('teeth','Brass teeth','pulse.tick',[50,57,R,65,62,63,69,R,57,50,R,53,64],.54);
    add('link','bridge','Lift the pins',{},{pitch:'teeth.pitch',gate:'teeth.gate'});
    voice('Hammer','link.notes','piano');
    add('box','body','Lock case',{root:50},{in:'Hammer.out'});
    add('steel','modal','Steel latch',{root:57,blend:.7},{in:'box.out'});
    add('loose','sympathy','Loose keys',{root:50,blend:.83},{in:'steel.out'});
    add('reel','tapeDeck','Old reel',{wear:.53,wow:.54},{in:'loose.out'});sounds[0]='reel.out';
  },['Listen to the metal humming between the strikes.','A familiar step row strikes a piano. The case, latch and keys each add a different tail.',
    'Excitation','A brief push starts another object ringing.','box.out','steel.in','The case itself strikes the latch.',
    'steel','blend',0,'Remove the metal ring. What remains of the lock?']);
  study(65,'A red door',103,(voice)=>{
    add('warning','state','Danger rehearsal',{source:0,amount:.1});
    add('rule','formula','Adrenaline',{},{a:'warning.out'},{rules:'x = clamp(a + danger * (1 - hp))'});
    add('tune','book','Old road');
    add('side','borrow','Side street',{amount:.6,other:5},{in:'tune.page'});
    add('risk','tension','Wrong turn',{amount:0},{in:'side.out',push:'rule.x'});
    voice('Runner','risk.out','piano');voice('Shadow','tune.page','bowed',-12);
  },['Keep track of the lower tune as the upper one grows uneasy.','The formula combines your rehearsal dial with live danger and injury. The low voice keeps its bearings.',
    'Harmonic tension','A choice of notes that makes the ear expect a change.','rule.x','risk.push','The rule changes the odds of a tense note on the next page.',
    'warning','amount',1,'Turn up the danger and wait for the next page.']);
  study(66,'Long daylight',112,(voice,sounds)=>{
    add('sky','conductor','Weather',{fade:2},{},{movements:[
      {name:'Mist',min:1,max:1,activity:.19},{name:'Sun',min:2,max:4,activity:.95},{name:'Rain',min:1,max:3,activity:.48}]});
    add('window','book','Window light');voice('Sunbeam','window.page','choir');
    add('blind','vca','Blinds',{gain:1.48},{in:'Sunbeam.out',level:'sky.activity'});sounds[0]='blind.out';
    voice('Drops','window.page','piano',12,{color:.26,tail:3.5});
  },['The choir comes into focus as the weather clears.','Three movements change how close the voices feel without changing their notes.',
    'Movement','A stretch of music with its own behavior and duration.','sky.activity','blind.level','More activity opens the blinds.',
    'sky','scale',6,'Wait for the weather to change. Each movement now lasts six times as long.']);
  // x67. Two bars per breath. A page lasts one bar, the answer occupies the other.
  start(67,'The House Remembers',66,0,.88).seed=625714;
  shelf('I   The stairwell');
  const movements=[
    // name, min/max bars, presence, light, novelty, pressure, chance of summoning the choir, successors
    ['The latch',4,4,.88,.12,.12,.05,0,[0,1,0,0,0,0]],
    ['A foot on the stair',6,8,.84,.49,.25,.16,0,[0,0,5,1,0,0]],
    ['Someone singing upstairs',6,10,.75,.73,.52,.31,1,[0,0,0,3,2,2]],
    ['A door where there was none',5,11,1,.92,.9,.77,.6,[0,0,2,0,5,4]],
    ['Only plaster and air',2,3,0,.04,.16,.01,0,[0,2,0,0,0,6]],
    ['The child returns',8,15,.68,.35,.12,.07,1,[3,1,3,1,0,0]]
  ].map(([name,min,max,activity,color,novelty,tension,recall,weights])=>({name,min,max,activity,color,novelty,tension,recall,weights}));
  add('house','conductor','The six rooms',{fade:5,follow:.42},{},{movements});
  add('keys','progress','Floorboards',{root:60,bars:4,wander:.12},{},{chords:[[0,7,14],[0,3,7],[-3,4,10],[5,12,21],[3,10,17],[-5,2,9],[0,7,15]]});
  add('draft','slow','Through the keyhole',{rate:.009,phase:.64,depth:.72});
  add('cellar','harmony','Under the house',{rootA:38,rootB:38,voicing:0,bloom:.21,binaural:2.8},{cv:'keys.key',swell:'draft.out'});
  // Keep the sub-bass beneath the silences.
  add('foundation','output','The foundation',{level:.31,width:1},{left:'cellar.left',right:'cellar.right'});
  shelf('II   Four ivory keys');
  add('route','selector','Unreliable narrator',{pages:6,bars:2,style:0},{novelty:'house.novelty'});
  const pages=[
    ['At the gate',[[62,1.5,.94],[69,.5,.58],[65,.75,.78],[64,1.25,.65]]],
    ['Waiting',[[[62,57],1.5,.74],[69,.5,.48],[67,.5,.47],[65,1,.72],[null,.5]]],
    ['Behind the door',[[57,.75,.71],[62,.75,.61],[63,.5,.53],[null,.5],[[57,64],1.5,.83]]],
    ['A missing step',[[62,1.5,.87],[null,.5],[65,.75,.55],[64,.5,.47],[60,.75,.46]]],
    ['A name in dust',[[[53,60],1,.66],[64,.5,.52],[65,.5,.63],[69,1,.5],[68,1,.49]]],
    ['The latch',[[69,.5,.67],[70,.5,.48],[65,.75,.68],[64,.75,.61],[62,1.5,.78]]]
  ].map(([name,steps])=>({name,steps}));
  add('ink','book','Six scraps of paper',{pause:4},{choose:'route.choose'},{pages});
  add('blur','variation','Smudged notes',{amount:0,range:2},{in:'ink.page',push:'wear.x'});
  add('wear','formula','Faint alterations',{smooth:1.5},{a:'house.tension'},{rules:'x = a * 0.32 + danger * 0.22'});
  add('hands','player','Ivory hands',{touch:.84},{in:'blur.out'});
  add('ivory','piano','Felt and brass',{color:.55,tail:4.6,touch:.39},{in:'hands.notes'});
  add('felt','pluck','Hammer noise',{decay:1.75,color:.6},{pitch:'hands.pitch',gate:'hands.gate',vel:'hands.accent'});
  add('strings','mix','Double strings',{a:.79,b:.86},{a:'ivory.out',b:'felt.out'});
  add('wood','body','Walnut lid',{root:50,blend:.24,ring:1.9},{in:'strings.sum'});
  shelf('III   Behind the wall');
  add('ear','listener','Wait for the last step',{when:1},{in:'ink.page'});
  add('answer','respond','The tenant',{after:0,wait:.125,chance:.84,jitter:.28},{in:'blur.out',cue:'ear.cue',urge:'house.tension'});
  add('mirror','relation','Contrary motion',{style:2,shift:-12},{in:'answer.out'});
  add('rub','borrow','Borrow a shadow',{root:50,mode:3,other:0,amount:.56},{in:'mirror.out',key:'keys.key'});
  add('elbow','player','Slow bow',{speed:.875,touch:.92},{in:'rub.out'});
  add('cello','bowed','A voice below',{color:.39,tail:2.75,touch:.43},{in:'elbow.notes',swell:'house.color'});
  shelf('IV   The banister');
  add('rails','sympathy','Loose strings',{root:50,blend:1,ring:4.2,color:.75},{in:'wood.out'});
  add('high','transform','Stolen opening',{style:5,take:2,shift:12},{in:'ink.page'});
  add('rattle','respond','A delayed glint',{wait:1.5,jitter:1,chance:.16,after:0},{in:'high.out',urge:'house.color'});
  add('pick','player','A thimble',{speed:1.5},{in:'rattle.out'});
  add('metal','piano','Bent wire',{color:.69,touch:.82,tail:5},{in:'pick.notes'});
  add('bowl','modal','Bell in the roof',{root:74,ring:7.3,blend:.65},{in:'metal.out'});
  shelf('V   The room that learns');
  add('album','memory','Old photographs',{back:3,capacity:16},{in:'ink.page',read:'house.recall'});
  add('ghost','recall','Previously heard',{keep:1,wait:1.75,shift:0},{in:'album.out'});
  add('hymn','player','One long exhale',{speed:.25,touch:.92},{in:'ghost.out'});
  add('voices','choir','Dust in the light',{color:.31,touch:.28,tail:8.5},{in:'hymn.notes'});
  // The opening is deliberately kept outside the revolving album.
  add('keepsake','recall','Thirty years in thirty minutes',{keep:0,wait:1980,shift:12},{in:'ink.page'});
  add('visitor','player','The first call returns',{speed:.5},{in:'keepsake.out'});
  add('flute','breath','An open window',{color:.31,tail:6},{in:'visitor.notes'});
  shelf('VI   Plaster and air');
  add('near','mix','At the threshold',{a:1,b:.41,c:.51,d:.48},{a:'wood.out',b:'cello.out',c:'bowl.out',d:'voices.out'});
  add('away','mix','Across the hall',{a:.35,b:.28,c:.44,d:.58},{a:'wood.out',b:'cello.out',c:'rails.out',d:'voices.out'});
  add('veil','vca','The door closes',{gain:1.15},{in:'near.sum',level:'house.activity'});
  add('old','tapeDeck','Yellowed tape',{wow:.19,wear:.15},{in:'veil.out'});
  add('hall','echo','Stone landing',{seconds:.682,feedback:.37,wet:.22,hall:.83},{in:'old.out'});
  add('behind','vca','Footsteps recede',{gain:1.15},{in:'away.sum',level:'house.activity'});
  add('stair','mix','Staircase',{a:1,b:.62},{a:'behind.out',b:'flute.out'});
  add('wall','body','The building sings',{root:38,ring:8,blend:.46,color:.57},{in:'stair.sum'});
  add('loft','shimmer','Somewhere above',{lift:.43,decay:.77,tone:.46,blend:.51},{in:'wall.out'});
  add('main','output','In the doorway',{level:.88,width:1.1},{left:'hall.left',right:'hall.right'});
  add('rear','output','In the rafters',{level:.74,width:1.15},{left:'loft.right',right:'loft.left'});
  macro('house','scale','Length of stay');macro('answer','chance','Will they answer?');macro('album','back','How far back?');
  macro('near','d','Choir');macro('cellar','binaural','Beating');macro('hall','hall','Distance');
  finish({
    listen:'A piano calls down a stairwell. Wait for the low string to answer. When the choir arrives, which part of the house taught it to sing?',
    why:'The first four notes repeat in disguise. The string reverses their direction. The choir remembers a page from three calls ago and stretches it across four bars.',
    term:['Musical memory','A shelf of phrases saved while a piece plays. Here a movement change opens a photograph and gives it to the choir.'],
    wire:['album.out','ghost.in','The photograph is a complete tune. It waits nearly two beats before someone upstairs sings it.'],
    try:['near','a',0,'Take the close piano away. Listen for its outline in the resonating walls, then bring it back.']
  });
}
