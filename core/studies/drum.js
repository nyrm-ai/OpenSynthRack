// Percussion studies. Every row, accent and drum is part of the editable patch.
function drumStudies({start,shelf,add,line,macro,finish}) {
  const r = null;
  const tap = (level,note=60) => [note,1,level];
  function mix(parts,room) {
    shelf('Drum mix');
    const levels = {a:0,b:0,c:0,d:0}, inputs = {};
    parts.forEach(([name,level],n)=>{
      const channel = 'abcd'[n];
      levels[channel] = level;
      inputs[channel] = name+'.out';
    });
    add('kit','mix','Kit balance',levels,inputs);
    if (room) {
      add('air','echo','Room sound',room,{in:'kit.sum'});
      add('out','output','Speakers',{level:.8},{left:'air.left',right:'air.right'});
    } else {
      add('out','output','Speakers',{level:.96},{left:'kit.sum'});
    }
  }

  start(1,'Two and four',96,0,.76);
  shelf('One bar');
  add('clk','clock','Sixteenths',{division:2});
  line('foot','Kick steps','clk.tick',[
    60,r,r,r, r,r,tap(.78),r, 60,r,tap(.84),tap(.58), r,r,r,r
  ]);
  line('hand','Snare steps','clk.tick',[
    r,r,r,r, 60,r,r,tap(.24), r,r,r,r, 60,r,r,tap(.3)
  ]);
  shelf('Three players');
  add('low','kick','Bass drum',{tune:1,decay:.52,color:.53},{gate:'foot.gate',vel:'foot.accent'});
  add('snap','snare','Snare',{decay:.24,color:.46},{gate:'hand.gate',vel:'hand.accent'});
  add('tick','hat','Timekeeper',{tune:-3,decay:.068,color:.41},{gate:'clk.half'});
  mix([['low',.89],['snap',.65],['tick',.38]]);
  macro('foot','length','Kick steps');
  macro('snap','decay','Snare tail');
  finish({
    listen:'Count four beats with the snare on two and four, then catch the two quick kicks before four.',
    why:'The clock sends four pulses per beat. Kick steps and Snare steps read the same sixteen places, so you can move one foot without moving either hand. The snare hits hard on steps five and thirteen. Two much softer taps lead back into the bass drum.',
    term:['Backbeat','A strong accent on beats two and four of a four-beat bar.'],
    wire:['foot.gate','low.gate','Each active step sends a fresh strike to the bass drum, including the close pair on steps eleven and twelve.'],
    try:['foot','length',8,'Repeat just the first half of the kick row. The quick double disappears while the snare keeps its place.']
  });

  start(2,'Clay and copper',116,0,.7);
  shelf('Eight places');
  add('clk','clock','Eighth notes',{division:1});
  add('five','euclid','Five taps',{hits:5,length:8},{clock:'clk.tick'});
  add('three','euclid','Three chimes',{hits:3,length:8,rotate:3},{clock:'clk.tick'});
  shelf('Two surfaces and a pulse');
  add('clay','tom','Clay drum',{tune:6,decay:.27,color:.29},{gate:'five.gate'});
  add('brass','metal','Copper bowl',{tune:5,decay:.43,color:.35},{gate:'three.gate'});
  add('low','kick','Bare foot',{tune:1,decay:.35,color:.17},{gate:'clk.half'});
  mix([['clay',.69],['brass',.49],['low',.74]],{seconds:.129,feedback:.11,wet:.055,hall:.31});
  macro('three','rotate','Chime position');
  macro('five','hits','Drum count');
  finish({
    listen:'The hollow drum and bright bowl take turns filling every eighth note over a steady foot.',
    why:'The drum spreads five hits over eight slots. The bowl fits its three hits into the gaps by starting its pattern three slots later. Each player has an uneven part, yet together these two players strike every slot exactly once.',
    term:['Euclidean rhythm','A pattern that spreads a chosen number of hits as evenly as possible around a loop.'],
    wire:['three.gate','brass.gate','The rotated pattern strikes the bowl on the second, fourth and seventh slots of each bar.'],
    try:['three','rotate',2,'Move the bowl one slot earlier. All three chimes now land with the drum, leaving gaps in the upper rhythm.']
  });

  start(3,'Seven steps home',108,.06,.72);
  shelf('Different lengths');
  add('clk','clock','Eighth notes',{division:1});
  line('floor','Four beats','clk.tick',[60,r,r,tap(.46),60,r,r,r]);
  line('turn','Seven steps','clk.tick',[tap(.95,62),r,tap(.64,67),r,tap(.76,65),tap(.51,60),r]);
  shelf('Drum circle');
  add('low','kick','Ground beat',{tune:-2,decay:.55,color:.28},{gate:'floor.gate',vel:'floor.accent'});
  add('skin','tom','Singing tom',{tune:3,decay:.47,color:.48},{gate:'turn.gate',vel:'turn.accent',pitch:'turn.pitch'});
  add('bell','metal','Bar marker',{tune:10,decay:.76,color:.18},{gate:'clk.bar'});
  add('hands','divide','Two and four',{divisor:4,offset:2},{clock:'clk.tick'});
  add('snap','snare','Soft snare',{decay:.15,color:.31},{gate:'hands.gate'});
  mix([['low',.82],['skin',.71],['bell',.29],['snap',.43]],{seconds:.278,feedback:.18,wet:.07,hall:.34});
  macro('turn','length','Tom steps');
  macro('skin','tune','Tom tuning');
  finish({
    listen:'A little tom melody keeps crossing the bar line while the high bell marks every downbeat.',
    why:'The kick repeats after eight eighth notes. The tom takes seven, so its first strike comes around one step earlier in each new pass. Count seven rings of the bell after the opening one to hear both rows start together again.',
    term:['Polymeter','Parts share a pulse while grouping those pulses into different repeating lengths.'],
    wire:['turn.pitch','skin.pitch','The tom takes a new tuning from each played step, making the seven-step shape easy to follow.'],
    try:['turn','length',4,'Shorten the tom row to four steps. Its two pitches now fall in the same places every bar.']
  });

  start(4,'Heavy every third',88,.08,.78);
  shelf('A moving accent');
  add('clk','clock','Sixteenths',{division:2});
  line('touch','Three touches','clk.tick',[60,tap(.19),tap(.43)]);
  line('foot','Low pattern','clk.tick',[
    60,r,r,tap(.52), r,r,60,r, r,r,r,tap(.72), r,r,60,r
  ]);
  shelf('Half time');
  add('back','divide','Beat three',{divisor:16,offset:8},{clock:'clk.tick'});
  add('low','kick','Deep kick',{tune:-2,decay:.66,color:.34},{gate:'foot.gate',vel:'foot.accent'});
  add('snap','snare','Loose snare',{tune:-3,decay:.46,color:.49},{gate:'back.gate'});
  add('top','hat','Brushed hat',{tune:-4,decay:.127,color:.7},{gate:'clk.tick',vel:'touch.accent'});
  mix([['low',.9],['snap',.7],['top',.62]]);
  macro('touch','length','Accent cycle');
  macro('top','decay','Hat length');
  finish({
    listen:'Follow the loudest ticks of the hat as they move across a slow, heavy snare beat.',
    why:'The clock strikes the hat on every sixteenth. Three touches cycles through a hard, soft and medium stroke. Sixteen steps leave one stroke over at the end of the bar, so the strongest tick keeps changing its position against the kick.',
    term:['Accent','A note played with extra emphasis. Here the velocity input sets how hard each strike sounds.'],
    wire:['touch.accent','top.vel','The hat reads the force of each stroke independently of the clock cable that starts it.'],
    try:['touch','length',2,'Alternate just the hard and soft strokes. The strong ticks line up with every eighth note.']
  });

  start(5,'Pass the mallet',112,0,.75);
  shelf('One part for two players');
  add('clk','clock','Sixteenths',{division:2});
  line('notes','Mallet part','clk.tick',[
    60,r,tap(.64,67),tap(.87,65), r,tap(.56,62),60,r, tap(.92,67),r,tap(.71,65),r
  ],.4);
  add('choice','prob','Choose a hand',{chance:.48},{clock:'notes.gate'});
  shelf('Three beats');
  add('down','divide','Twelve steps',{divisor:12},{clock:'clk.tick'});
  add('low','kick','First beat',{tune:2,decay:.67,color:.21},{gate:'down.gate'});
  add('tick','hat','Soft hat',{tune:2,decay:.086,color:.24},{gate:'clk.half'});
  add('left','tom','Drum head',{tune:0,decay:.4,color:.37},{gate:'choice.gate',pitch:'notes.pitch',vel:'notes.accent'});
  add('right','metal','Steel bar',{tune:-5,decay:.45,color:.41},{gate:'choice.skip',pitch:'notes.pitch',vel:'notes.accent'});
  mix([['low',.83],['tick',.26],['left',.8],['right',.69]],{seconds:.201,feedback:.1,wet:.065,hall:.29});
  macro('choice','chance','Tom chance');
  macro('right','decay','Steel ring');
  finish({
    listen:'The same three-beat phrase comes back in a different mixture of woody taps and ringing steel.',
    why:'Mallet part writes one rhythm with a few changes of pitch. Choose a hand sends each hit to the drum or the steel bar. Every strike has a home, so the phrase stays intact even as its sound changes from one pass to the next.',
    term:['Probability gate','A gate router that makes a fresh random choice for each incoming pulse.'],
    wire:['choice.skip','right.gate','The steel bar catches every strike that the probability gate sends past the drum.'],
    try:['choice','chance',1,'Give the entire phrase to the tom. The steel drops out and you can hear the repeating tune on one surface.']
  });

  start(6,'The late train',102,.37,.74);
  shelf('Straight and swung');
  add('clk','clock','Sixteenths',{division:2});
  add('late','divide','Late strokes',{divisor:2,offset:1},{clock:'clk.tick'});
  shelf('Two steady parts');
  line('foot','Engine','clk.half',[60,r,tap(.49),60, r,60,r,tap(.63)]);
  line('hand','Backbeat','clk.half',[r,r,60,r, r,r,60,r]);
  shelf('Rail rhythm');
  add('low','kick','Engine drum',{tune:1,decay:.38,color:.51},{gate:'foot.gate',vel:'foot.accent'});
  add('snap','snare','Dry snare',{tune:3,decay:.19,color:.58},{gate:'hand.gate'});
  add('rail','metal','Rail joint',{tune:-6,decay:.105,color:.31},{gate:'clk.half'});
  add('top','hat','Late hat',{tune:1,decay:.098,color:.68},{gate:'late.gate'});
  mix([['low',.91],['snap',.56],['rail',.38],['top',.55]]);
  macro('late','offset','Hat position');
  macro('rail','tune','Rail pitch');
  finish({
    listen:'A short metal knock and a hiss make a lopsided train rhythm over a steady backbeat.',
    why:'Half marks straight eighth notes on the rail. Swing delays the second sixteenth in each pair, and Late strokes picks just those delayed pulses for the hat. Each long wait ends with a quick hiss just before the next knock.',
    term:['Swing','Delaying alternate subdivisions creates a long and short pair without changing the length of the beat.'],
    wire:['late.gate','top.gate','The divider selects the late member of each swung pair to start the hi-hat.'],
    try:['late','offset',0,'Take the first pulse of every pair. The hiss now lands on top of the metal knock and the lopsided feel disappears.']
  });

  start(7,'Closing time',123,.015,.74);
  shelf('Hands and pedal');
  add('clk','clock','Eighth notes',{division:1});
  add('open','divide','Lift the pedal',{divisor:2,offset:1},{clock:'clk.tick'});
  add('close','divide','Press the pedal',{divisor:2,offset:0},{clock:'clk.tick'});
  line('hand','Snare part','clk.tick',[r,r,60,r, r,tap(.22),60,r]);
  shelf('Four on the floor');
  add('low','kick','House kick',{tune:1,decay:.42,color:.61},{gate:'clk.half'});
  add('snap','snare','Bright snare',{tune:4,decay:.21,color:.52},{gate:'hand.gate',vel:'hand.accent'});
  add('shut','hat','Closed hat',{tune:-2,decay:.056,color:.48},{gate:'close.gate'});
  add('wash','openhat','Open hat',{tune:-2,decay:1.26,color:.58},{gate:'open.gate',choke:'close.gate'});
  mix([['low',.85],['snap',.56],['shut',.38],['wash',.4]]);
  macro('close','offset','Pedal position');
  macro('wash','decay','Open ring');
  finish({
    listen:'Each long offbeat splash cuts off as the kick and closed hat land together.',
    why:'A real hi-hat has two cymbals on one stand. Pressing the pedal brings them together and stops the ringing. Here the closed hat and the choke input share a pulse, so the open hat clears a space for the next kick even with a long decay.',
    term:['Choke','A trigger that quickly damps a ringing sound, like a hand closing around a cymbal.'],
    wire:['close.gate','wash.choke','Each pedal pulse damps the open hat about a quarter of a second after its strike.'],
    try:['close','offset',1,'Close the hats exactly when they would open. A short tick replaces each offbeat splash.']
  });

  start(8,'Across the cistern',75,.04,.73);
  shelf('A four-bar tune');
  add('clk','clock','Sixteenths',{division:2});
  line('root','Bar pitch','clk.bar',[60,55,58,53]);
  shelf('Call and response');
  line('call','High call','clk.tick',[
    60,r,r,tap(.79,67), r,tap(.57,65),r,r, r,r,r,r, r,r,r,r
  ],.4,{transpose:'root.pitch'});
  line('reply','Low reply','clk.tick',[
    r,r,r,r, r,r,r,r, 60,r,tap(.64,62),r, tap(.82,55),r,r,r
  ],.4,{transpose:'root.pitch'});
  shelf('Tuned skins');
  add('floor','kick','Low pulse',{tune:3,decay:.97,color:.15},{gate:'root.gate',pitch:'root.pitch'});
  add('high','tom','High tom',{tune:10,decay:.92,color:.26},{gate:'call.gate',pitch:'call.pitch',vel:'call.accent'});
  add('low','tom','Low tom',{tune:0,decay:1.1,color:.37},{gate:'reply.gate',pitch:'reply.pitch',vel:'reply.accent'});
  add('plate','metal','Distant gong',{tune:-7,decay:1.87,color:.21},{gate:'clk.bar',pitch:'root.pitch'});
  mix([['floor',.67],['high',.63],['low',.77],['plate',.27]],{seconds:.6,feedback:.32,wet:.24,hall:.69});
  macro('call','tune','Call pitch');
  macro('high','decay','High skin');
  macro('air','wet','Returning echo');
  finish({
    listen:'A high drum calls across the room and a low drum answers as both shift pitch every bar.',
    why:'The high tom speaks in the first half of the bar and the low tom answers in the second. Bar pitch moves both parts together once per bar. The echo returns after three sixteenths, letting the first player linger in the gaps of the reply.',
    term:['Transposition','Moving every note of a phrase by the same musical interval keeps its shape in a new register.'],
    wire:['root.pitch','reply.transpose','This cable makes the low answer follow the same four-bar pitch changes as the high call.'],
    try:['call','tune',-12,'Drop the opening phrase an octave. The two drums now play in much the same range while the answer stays put.']
  });
}
