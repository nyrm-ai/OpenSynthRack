// Signal chains. All comparisons change one control on ordinary, editable modules.
function chainStudies({start,shelf,add,line,macro,finish}) {
  const R = null;

  start(36,'Which pedal goes first?',103,.13,.78);
  shelf('One bass riff');
  add('clk','clock','Sixteenths',{division:2});
  line('riff','Low shuffle','clk.tick',[38,R,38,50,R,41,45,R, 38,R,36,38,R,43,41,R],.74);
  add('osc','osc','Saw bass',{wave:2,color:.88},{pitch:'riff.pitch'});
  add('env','env','Short stroke',{attack:.004,decay:.09,sustain:.63,release:.14},{gate:'riff.gate'});
  add('bass','vca','Picked bass',{gain:1.16},{in:'osc.out',level:'env.out'});

  shelf('Select an order');
  add('order','atten','Drive first',{offset:0});
  add('other','atten','Filter first',{amount:-1,offset:1},{in:'order.out'});
  const lowpass={cutoff:265,q:.93,depth:0};
  const pedal={gain:.67,blend:.94,tone:.73,trim:-6.5};
  shelf('A · Filter then drive');
  add('pre','filter','Muffle first',lowpass,{in:'bass.out'});
  add('edge','drive','New harmonics',pedal,{in:'pre.out'});
  add('va','vca','Route A',{}, {in:'edge.out',level:'other.out'});
  shelf('B · Drive then filter');
  add('hot','drive','Clip first',pedal,{in:'bass.out'});
  add('post','filter','Dark finish',lowpass,{in:'hot.out'});
  add('vb','vca','Route B',{}, {in:'post.out',level:'order.out'});
  shelf('Bass and kick');
  add('foot','divide','Quarter notes',{divisor:4},{clock:'clk.tick'});
  add('kick','kick','Soft kick',{decay:.26,color:.23},{gate:'foot.gate'});
  add('amp','mix','Bass cabinet',{a:.76,b:.84,c:.42},{a:'va.out',b:'vb.out',c:'kick.out'});
  add('out','output','Speakers',{level:.9},{left:'amp.sum'});
  macro('order','offset','Drive first');
  macro('riff','gate','Bass length');
  finish({
    listen:'The bass keeps a gritty edge even though a low-pass filter cuts most of its treble.',
    why:'Two copies of the same bass run through matching pedals in opposite orders. On route A the filter softens the saw, then the drive clips it and creates fresh high harmonics. On route B the filter comes last and trims those harmonics away. The kick stays on a separate path.',
    term:['Harmonics','Tones at whole-number multiples of a note’s frequency. Their levels help distinguish a buzz from a hum.'],
    wire:['pre.out','edge.in','This puts the filter before the drive, so the final bass can still have bite.'],
    try:['order','offset',1,'Switch to route B. Hear how the bass loses its rasp while the kick stays put.']
  });

  start(37,'The echo dances too',120,0,.98);
  shelf('Chords and bells');
  add('clk','clock','Eighths',{division:1});
  line('roots','Open chords','clk.bar',[60,63,58,55,60,58,65,63]);
  add('pad','chord','Soft fifths',{root:45,chord:1,bloom:.42},{cv:'roots.pitch'});
  line('song','Bell call','clk.tick',[69,R,R,76, R,71,69,R, 72,R,R,67, R,64,R,R]);
  add('bell','sampler','Bell strike',{length:.53},{pitch:'song.pitch',gate:'song.gate'});
  shelf('A pulse after the delay');
  add('pair','mix','Duet',{a:1,b:.98},{a:'pad.out',b:'bell.out'});
  add('delay','echo','Dotted echoes',{seconds:.375,wet:.63,feedback:.52,hall:.18},{in:'pair.sum'});
  add('pulse','ring','Eighth-note dip',{hz:4,blend:.5},{in:'delay.out'});
  add('wide','chorus','Stereo finish',{rate:.21,depth:.29,blend:.21},{in:'pulse.out'});
  add('out','output','Speakers',{level:.97},{left:'wide.left',right:'wide.right'});
  macro('pulse','blend','Tremolo');
  macro('delay','feedback','Repeat trail');
  finish({
    listen:'A bell skips across a steady pulse, and even its fading echoes dip with the chords.',
    why:'The delay repeats every three sixteenths. After it, a ring modulator mixes equal parts of the original signal and a copy multiplied by a slow sine. That makes the entire sound rise and fall four times a second, twice per beat at 120 BPM. The final chorus spreads the pulse across both ears.',
    term:['Tremolo','A repeating change in loudness. A slower rate gives each rise and fall more space.'],
    wire:['delay.out','pulse.in','Sending the repeats through the same volume dip makes them pulse together even when they land between beats.'],
    try:['pulse','blend',0,'Take out the tremolo. The chord holds steady and the uneven spacing of the bell echoes comes forward.']
  });

  start(38,'Under the railway bridge',133,.08,.94);
  shelf('Short taps');
  add('clk','clock','Sixteenths',{division:2});
  line('rail','Steel rhythm','clk.tick',[50,R,R,57, R,62,R,60, 57,R,53,R, R,50,R,48],.36);
  add('skin','snare','Stick click',{tune:5,decay:.055,color:.73},{gate:'rail.gate'});
  add('dust','crush','Rough edges',{bits:5,rate:7300,blend:.8},{in:'skin.out'});
  shelf('Pitch from a short echo');
  add('wire','comb','Tuned wire',{hz:261.63,feedback:.92,damp:.12,blend:.94},{in:'dust.out',cv:'rail.pitch'});
  add('drive','drive','Sustain',{gain:.47,blend:.83,tone:.49,trim:-3},{in:'wire.out'});
  add('sweep','phaser','Moving notches',{rate:.26,feedback:.39,depth:.67,blend:.38},{in:'drive.out'});
  shelf('Rumble underneath');
  add('wheels','euclid','Three thuds',{length:16,hits:3},{clock:'clk.tick'});
  add('rumble','tom','Low drum',{tune:-6,decay:.32,color:.27},{gate:'wheels.gate'});
  add('bridge','mix','Metal and wood',{a:.92,b:.62},{a:'sweep.out',b:'rumble.out'});
  add('room','echo','Archway',{seconds:.225,feedback:.36,wet:.26,hall:.44},{in:'bridge.sum'});
  add('out','output','Speakers',{level:.86},{left:'room.left',right:'room.right'});
  macro('wire','feedback','Wire feedback');
  macro('sweep','rate','Sweep speed');
  macro('dust','bits','Resolution');
  finish({
    listen:'A short, dirty snare tap leaves a pitched metallic ring that climbs and drops above a low drum.',
    why:'The crusher makes a coarse burst that excites a comb resonator. Each note sets the length of its tiny delay, and strong feedback keeps sending the burst around until a pitch emerges. Overdrive brings up the fading ring before a phaser sweeps through its harmonics.',
    term:['Comb resonator','A short delay with feedback. Frequencies that reinforce themselves on each trip ring longer than their neighbours.'],
    wire:['dust.out','wire.in','The crushed click supplies a wide range of frequencies for the tuned delay to pick out.'],
    try:['wire','feedback',.12,'Turn the feedback down. The pitched trail shrinks to a click, leaving more space around the low drum.']
  });

  start(39,'A room on a worn reel',76,.04,.82);
  shelf('Glass harp');
  add('clk','clock','Eighths',{division:1});
  line('notes','Harp figure','clk.tick',[52,59,66,R, 71,R,67,59, 48,R,55,62, 64,67,R,R]);
  add('harp','pluck','Harp',{decay:2.35,color:.57},{pitch:'notes.pitch',gate:'notes.gate'});
  shelf('Only the room wavers');
  add('room','shimmer','Octave room',{lift:.65,decay:.82,tone:.69,blend:1},{in:'harp.out'});
  add('reel','tape','Worn reel',{heat:.47,wow:.91,age:.34,blend:1},{in:'room.out'});
  add('drift','chorus','Moving reflections',{rate:.29,depth:.72,blend:.43},{in:'reel.out'});
  shelf('Keep the attack in tune');
  add('left','mix','Left return',{a:.71,b:.95},{a:'harp.out',b:'drift.left'});
  add('right','mix','Right return',{a:.71,b:.95},{a:'harp.out',b:'drift.right'});
  add('out','output','Speakers',{level:.88},{left:'left.sum',right:'right.sum'});
  macro('room','decay','Room decay');
  macro('reel','wow','Tape wobble');
  macro('room','lift','High octave');
  finish({
    listen:'Each pluck starts clearly in the centre, then a wavering high note hangs behind it.',
    why:'The harp reaches both speakers directly. A second cable feeds a fully wet shimmer, so the tape bends only the reflections. Chorus spreads that drifting sound across two mixer returns. Keeping the direct pluck steady helps the ear follow the melody through a long reverb.',
    term:['Parallel processing','Splitting a sound across separate paths and mixing them back together. Each path can have its own effects.'],
    wire:['room.out','reel.in','Only the reverberant sound enters the tape, leaving the direct string in tune.'],
    try:['room','decay',.06,'Shorten the room. The high haze clears between phrases while the dry pluck keeps its natural length.']
  });

  start(40,'Six against four',112,0,.69);
  shelf('Count twice');
  add('clk','clock','Sixteenths',{division:2});
  add('pairs','divide','Every two',{divisor:2},{clock:'clk.tick'});
  add('threes','divide','Every three',{divisor:3},{clock:'pairs.gate'});
  add('feet','divide','Every four',{divisor:4},{clock:'clk.tick'});
  shelf('A crossing melody');
  line('tune','Wooden keys','threes.gate',[57,64,69,67, 60,62,64,55]);
  add('keys','sampler','Soft mallets',{length:.28},{pitch:'tune.pitch',gate:'tune.gate'});
  add('kick','kick','Walking beat',{decay:.36,color:.29},{gate:'feet.gate'});
  add('stick','hat','Eighth ticks',{tune:-5,decay:.066,color:.32},{gate:'pairs.gate'});
  shelf('Small room');
  add('mix','mix','Trio',{a:.74,b:.68,c:.26},{a:'keys.out',b:'kick.out',c:'stick.out'});
  add('room','echo','Room',{wet:0,hall:.3},{in:'mix.sum'});
  add('out','output','Speakers',{level:.91},{left:'room.left',right:'room.right'});
  macro('threes','divisor','Second divider');
  macro('mix','c','Eighth ticks');
  finish({
    listen:'The bell lands with the kick, slips between two kicks, then lands with the kick again.',
    why:'The first divider counts pairs of sixteenths and sends eighths to the hat. The next counts three of those eighths for each bell, so the bell sounds every six original ticks. The kick counts four ticks independently. They meet every twelve ticks, even when that meeting crosses a bar line.',
    term:['Clock division','Passing one pulse from each group. Dividing by two and then by three gives one pulse for every six at the start.'],
    wire:['pairs.gate','threes.clock','The second divider counts the slower eighth notes coming out of the first.'],
    try:['threes','divisor',2,'Count two eighths per bell. The melody now lands on every kick.']
  });

  start(41,'One chair, two drummers',117,.12,.79);
  shelf('Split a rhythm');
  add('clk','clock','Sixteenths',{division:2});
  add('step','divide','Eighths',{divisor:2},{clock:'clk.tick'});
  add('clave','euclid','Five strokes',{length:8,hits:5},{clock:'step.gate'});
  add('coin','prob','Choose a drum',{chance:.58},{clock:'clave.gate'});
  shelf('Two answers');
  add('wood','tom','High tom',{tune:9,decay:.29,color:.38},{gate:'coin.gate'});
  add('tin','metal','Small gong',{tune:4,decay:.26,color:.31},{gate:'coin.skip'});
  add('feet','euclid','Kick pattern',{length:16,hits:3,rotate:2},{clock:'clk.tick'});
  add('kick','kick','Low foot',{decay:.37,color:.32},{gate:'feet.gate'});
  shelf('Swung bass');
  line('walk','Bass steps','clk.tick',[43,R,R,50,R,R,53,R, 43,R,46,R,R,48,R,41]);
  add('bass','pluck','Muted strings',{decay:.82,color:.35},{pitch:'walk.pitch',gate:'walk.gate'});
  add('mix','mix','Band',{a:.64,b:.41,c:.7,d:.82},{a:'wood.out',b:'tin.out',c:'kick.out',d:'bass.out'});
  add('out','output','Speakers',{level:.96},{left:'mix.sum'});
  macro('coin','chance','Tom chance');
  macro('clave','hits','Strokes');
  macro('tin','decay','Gong tail');
  finish({
    listen:'Above the bass, a high tom and a little metal gong trade five strokes per bar.',
    why:'The divider feeds eight pulses per bar to a Euclidean rhythm, which keeps five. Each of those five pulses goes to exactly one drum. The probability gate sends a hit to the tom or passes it through Skip to the gong. Changing the odds changes who plays while the rhythm stays intact.',
    term:['Complementary gates','Two outputs that share the incoming pulses between them. Every pulse appears on one output only.'],
    wire:['coin.skip','tin.gate','The gong gets every stroke that the tom leaves out.'],
    try:['coin','chance',1,'Give all five strokes to the tom. Tap along as the gong disappears and the pattern stays put.']
  });

  start(42,'Three plucks per pitch',104,.06,.81);
  shelf('Count the actual strikes');
  add('clk','clock','Sixteenths',{division:2});
  add('stride','divide','Eighths',{divisor:2},{clock:'clk.tick'});
  add('hits','euclid','Seven of twelve',{length:12,hits:7},{clock:'stride.gate'});
  add('grab','divide','New note every third hit',{divisor:3},{clock:'hits.gate'});
  shelf('Choose a pitch');
  add('path','chaos','Wandering voltage',{rate:2.36,depth:.96});
  add('range','atten','Register',{amount:1.13,offset:.27},{in:'path.x'});
  add('hold','hold','Hold one pitch',{slew:0,depth:1},{in:'range.out',clock:'grab.gate'});
  add('key','quant','D minor pentatonic',{root:2,scale:4},{in:'hold.out'});
  shelf('Strings over a drone');
  add('harp','pluck','Repeated notes',{decay:1.73,color:.53},{pitch:'key.out',gate:'hits.gate'});
  add('tide','slow','Long swell',{rate:.028,depth:.87,phase:.08});
  add('pad','chord','Open D',{root:38,chord:1,bloom:.54},{swell:'tide.out'});
  add('duo','mix','Duo',{a:.88,b:.51},{a:'harp.out',b:'pad.out'});
  add('out','output','Speakers',{level:.98},{left:'duo.sum'});
  macro('grab','divisor','Hits per pitch');
  macro('range','amount','Pitch range');
  macro('path','rate','Motion');
  finish({
    listen:'The strings play unevenly spaced groups of three over a swelling low D.',
    why:'The rhythm sends every hit to the string, but only every third hit reaches Sample and Hold. That pulse takes a reading of a wandering voltage. A quantizer rounds the reading to a D minor pentatonic note. Repeating a pitch gives the ear a pattern to follow even as the next note stays unpredictable.',
    term:['Sample and hold','A circuit that reads a moving signal when a pulse arrives and keeps that value until the next pulse.'],
    wire:['hits.gate','grab.clock','Counting played hits instead of clock ticks keeps the pitch for three strikes, even across gaps.'],
    try:['grab','divisor',1,'Take a fresh reading on every strike. The same rhythm now carries a more restless melody.']
  });

  start(43,'Four players, one string',126,.07,.84);
  shelf('One bar per player');
  add('clk','clock','Sixteenths',{division:2});
  add('pairs','divide','Eighths',{divisor:2},{clock:'clk.tick'});
  add('shape','euclid','Six strokes',{length:8,hits:6},{clock:'pairs.gate'});
  add('scene','arrange','Take turns',{fade:.25,follow:.32},{clock:'shape.gate'},{
    scenes:[
      {name:'Low call',bars:1,level:.89,density:1,color:.16,transpose:0,weights:[0,1,0,0]},
      {name:'High reply',bars:1,level:.67,density:.85,color:.58,transpose:0,weights:[0,0,1,0]},
      {name:'Climb',bars:1,level:.79,density:1,color:.27,transpose:0,weights:[0,0,0,1]},
      {name:'Return',bars:1,level:.74,density:.92,color:.51,transpose:0,weights:[1,0,0,0]}
    ]
  });
  shelf('Call and reply');
  line('low','Low call','shape.gate',[45,52,48,52,55,52]);
  line('high','High reply','shape.gate',[72,71,69,64,67,64]);
  shelf('Climb and return');
  line('up','Climb','shape.gate',[50,53,57,60,64,69]);
  line('down','Return','shape.gate',[71,67,64,59,56,52]);
  shelf('One shared string');
  add('seat','switch4','Whose pitch?',{length:4},{clock:'scene.change',a:'low.pitch',b:'high.pitch',c:'up.pitch',d:'down.pitch'});
  add('solo','pluck','One string',{decay:1.98,color:.48},{pitch:'seat.out',gate:'scene.gate',vel:'scene.level'});
  add('lilt','lfo','Sway',{rate:.14,depth:.31,wave:0});
  add('hall','echo','Gallery',{seconds:.357,wet:.26,feedback:.42,hall:.36},{in:'solo.out',cv:'lilt.out'});
  add('out','output','Speakers',{level:.95},{left:'hall.left',right:'hall.right'});
  macro('seat','length','Players');
  macro('solo','decay','String tail');
  macro('scene','fade','Level fade');
  finish({
    listen:'A low call gets a high reply, then a rising line turns back down, all on the same string.',
    why:'Six strokes per bar advance four note rows together. Each new scene clocks a switch that selects one row for the string. The scene also sets the force of each pluck and occasionally drops a stroke. The other rows keep counting, so a new player always joins at the right spot.',
    term:['Sequential switch','A selector that moves to the next input on each clock pulse. It can change melodies, accents or any other control signal.'],
    wire:['scene.change','seat.clock','One pulse at each scene boundary gives the next melody a whole bar in the spotlight.'],
    try:['seat','length',1,'Keep the switch on the low call from the next scene onward. The accents still change as the scenes pass.']
  });
}
