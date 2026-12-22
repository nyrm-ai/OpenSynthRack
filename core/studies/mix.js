// Six ways to route a group of sounds through a second mixer.
function mixStudies({start,shelf,add,line,macro,finish}){
  const R=null;

  start(17,'The backbeat drops out',102,.14,.78);
  shelf('Swing and backbeat');
  add('clk','clock','Swung eighths',{division:1});
  add('steps','euclid','Three kicks',{length:8,hits:3},{clock:'clk.tick'});
  add('back','divide','Beats two and four',{divisor:4,offset:2},{clock:'clk.tick'});
  shelf('Drum kit');
  add('kick','kick','Round kick',{tune:2,decay:.48,color:.28},{gate:'steps.gate'});
  add('snare','snare','Dry snare',{decay:.23,color:.53},{gate:'back.gate'});
  add('hat','hat','Small hat',{decay:.089,color:.41},{gate:'clk.tick'});
  add('kit','mix','Drums',{a:.74,b:.46,c:.32},{a:'kick.out',b:'snare.out',c:'hat.out'});
  shelf('A minor');
  line('riff','Two-bar riff','clk.tick',[57,R,64,67,R,69,[71,.7,.71],67,64,60,R,59,57,R,52,55]);
  add('pluck','pluck','Picked strings',{decay:1.85,color:.59},{pitch:'riff.pitch',gate:'riff.gate',vel:'riff.accent'});
  add('pad','chord','Minor ninth',{root:45,chord:0,bloom:.48});
  add('band','mix','Strings and chord',{a:.81,b:.59},{a:'pluck.out',b:'pad.out'});
  shelf('Two groups');
  add('main','mix','Final balance',{a:.75,b:.83},{a:'kit.sum',b:'band.sum'});
  add('out','output','Speakers',{level:.92},{left:'main.sum'});
  macro('main','a','Whole kit');
  macro('main','b','Strings and chord');
  macro('kit','c','Hi-hat');
  finish({
    listen:'The kick skips under a swinging string riff while the snare marks beats two and four.',
    why:'The Drums mixer balances the kick, snare and hat. Its sum occupies one input on Final balance, leaving the strings and chord on their own dial. Pull the kit down for a quiet verse and bring it back with the same balance between the three drums.',
    term:['Submix','Several sounds mixed into one signal so you can adjust the group with one control.'],
    wire:['kit.sum','main.a','All three drums travel down this cable to input A on Final balance.'],
    try:['main','a',0,'Drop the whole kit. Listen for the swing that stays in the picked notes.']
  });

  start(18,'Copper bass',116,.06,.74);
  shelf('Bass line');
  add('clk','clock','Sixteenths',{division:2});
  line('riff','Low E riff','clk.tick',[40,R,40,47,R,43,R,40,38,R,40,R,47,50,47,R],.68);
  shelf('Two bass sounds');
  add('body','table','Hollow bass',{scan:.25,warp:.09},{pitch:'riff.pitch'});
  add('env','env','Short sustain',{attack:.006,decay:.14,sustain:.62,release:.085},{gate:'riff.gate'});
  add('amp','vca','Bass envelope',{}, {in:'body.out',level:'env.out'});
  add('string','pluck','Picked octave',{tune:12,decay:.61,color:.56},{pitch:'riff.pitch',gate:'riff.gate'});
  add('bass','mix','Bass pair',{a:.77,b:.46},{a:'amp.out',b:'string.out'});
  shelf('Clean and driven');
  add('pedal','drive','Parallel pedal',{gain:.82,tone:.48,blend:1,trim:-5.8},{in:'bass.sum'});
  add('beats','divide','Quarter notes',{divisor:4},{clock:'clk.tick'});
  add('kick','kick','Clean kick',{tune:-3,color:.32,decay:.31},{gate:'beats.gate'});
  add('main','mix','Parallel blend',{a:.66,b:.52,c:.38},{a:'bass.sum',b:'pedal.out',c:'kick.out'});
  add('out','output','Speakers',{level:.94},{left:'main.sum'});
  macro('main','b','Pedal return');
  macro('main','a','Clean pair');
  macro('pedal','tone','Pedal tone');
  finish({
    listen:'A raspy edge follows the bass riff, with a clear octave pluck on each attack.',
    why:'Bass pair sends both instruments straight to Parallel blend and also through the overdrive pedal. The clean path keeps the low notes distinct while the driven copy adds a growl. The kick joins at the last mixer so the pedal leaves its attack alone.',
    term:['Parallel processing','Sending a copy through an effect and mixing it back alongside the original sound.'],
    wire:['bass.sum','main.a','This direct path carries the clean bass and its plucked octave past the pedal.'],
    try:['main','b',0,'Fade out the pedal return. The rasp falls away and the clean pair keeps playing.']
  });

  start(19,'Breath through bamboo',82,.025,.74);
  shelf('A seven-beat phrase');
  add('clk','clock','Eighth notes',{division:1});
  line('tune','Bamboo melody','clk.tick',[67,69,70,74,R,72,69,67,R,62,65,67,69,R],.86);
  shelf('Breath and overtones');
  add('hiss','noise','Breath noise',{color:.54,level:.84});
  add('air','filter','Air column',{mode:2,cutoff:2110,q:1.37},{in:'hiss.out'});
  add('reed','osc','Upper reed',{wave:5,tune:12,color:.36},{pitch:'tune.pitch'});
  add('detail','mix','Upper layers',{a:.72,b:.39},{a:'air.out',b:'reed.out'});
  shelf('One instrument');
  add('pure','osc','Sine note',{wave:0,color:.04},{pitch:'tune.pitch'});
  add('flute','mix','Flute tone',{a:.64,b:.69},{a:'pure.out',b:'detail.sum'});
  add('env','env','Breathing',{attack:.044,decay:.19,sustain:.65,release:.2},{gate:'tune.gate'});
  add('amp','vca','Shared envelope',{}, {in:'flute.sum',level:'env.out'});
  shelf('A small room');
  add('room','echo','Stone walls',{seconds:.274,feedback:.23,wet:.16,hall:.49},{in:'amp.out'});
  add('out','output','Speakers',{level:.85},{left:'room.left',right:'room.right'});
  macro('flute','b','Upper layers');
  macro('detail','a','Breath noise');
  macro('detail','b','Reed');
  finish({
    listen:'A little puff of air and a high reed sound start and stop with each round flute note.',
    why:'Upper layers mixes filtered noise with a reed an octave above the melody. Flute tone adds that pair to a simple sine wave. One envelope shapes the volume after both mixers, so even the noise falls silent between phrases as a player might pause for breath.',
    term:['Layering','Combining different sounds on the same notes to give an instrument its tone.'],
    wire:['detail.sum','flute.b','Input B adds the breath and the octave together while input A holds the pure note.'],
    try:['flute','b',0,'Remove both upper layers. The melody becomes a soft whistle with the same phrasing.']
  });

  start(20,'Under the kick',108,0,.79);
  shelf('Four on the floor');
  add('clk','clock','Eighth notes',{division:1});
  add('up','divide','Offbeat',{divisor:2,offset:1},{clock:'clk.tick'});
  add('kick','kick','Floor kick',{tune:1,decay:.44,color:.37},{gate:'clk.half'});
  add('hat','openhat','Loose hat',{decay:.38,color:.45},{gate:'up.gate',choke:'clk.half'});
  add('drums','mix','Steady drums',{a:.69,b:.27},{a:'kick.out',b:'hat.out'});
  shelf('Two sustained voices');
  add('tide','lfo','Slow drift',{rate:.063,depth:.12});
  add('pad','chord','C minor ninth',{root:48,chord:0,bloom:.7},{swell:'tide.out'});
  add('glow','granular','Bell grains',{tune:-5,position:.13,size:.24,spray:.18},{positionCV:'tide.out'});
  add('bed','mix','Sustained pair',{a:.85,b:.72},{a:'pad.out',b:'glow.out'});
  shelf('Make room for the kick');
  add('shape','env','Kick envelope',{attack:.002,decay:.06,sustain:1,release:.62},{gate:'clk.half'});
  add('invert','atten','Invert envelope',{amount:-1,offset:1},{in:'shape.out'});
  add('pump','vca','Group volume',{}, {in:'bed.sum',level:'invert.out'});
  shelf('Bring the drums back');
  add('main','mix','Final balance',{a:.71,b:.92},{a:'drums.sum',b:'pump.out'});
  add('out','output','Speakers',{level:.92},{left:'main.sum'});
  macro('invert','amount','Ducking amount');
  macro('shape','release','Recovery time');
  macro('bed','b','Grain level');
  finish({
    listen:'A glassy chord dips on every kick and swells back up under the open hat.',
    why:'The pulse that plays the kick also starts an envelope. Invert envelope turns each rise into a dip in Group volume, moving the chord and bell grains together. The drum mixer feeds Final balance directly, so the kick has a clear space to land.',
    term:['Ducking','Temporarily lowering one sound to make another easier to hear.'],
    wire:['drums.sum','main.a','The kick and offbeat hat reach the final mixer without passing through the dipping amplifier.'],
    try:['invert','amount',0,'Stop inverting the pulse. The sustained pair stays at full level through each kick.']
  });

  start(21,'A seat in the middle',88,.09,.73);
  shelf('Shared centre');
  add('clk','clock','Swung eighths',{division:1});
  line('low','Walking bass','clk.half',[41,48,52,48,45,48,43,40]);
  add('bass','pluck','Low string',{decay:2.9,color:.32},{pitch:'low.pitch',gate:'low.gate'});
  add('chord','chord','F major ninth',{root:41,chord:3,bloom:.47});
  add('middle','mix','Centre pair',{a:.71,b:.51},{a:'bass.out',b:'chord.out'});
  shelf('Left hand');
  line('first','Picked phrase','clk.tick',[65,R,69,72,R,76,74,R,72,R,67,69,R,R,64,R]);
  add('lead','pluck','Bright string',{decay:1.56,color:.73},{pitch:'first.pitch',gate:'first.gate'});
  add('left','mix','Left speaker',{a:.74,b:.65},{a:'middle.sum',b:'lead.out'});
  shelf('Right hand');
  line('answer','Bell reply','clk.tick',[R,72,R,R,69,R,R,67,R,64,R,65,R]);
  add('bell','sampler','Bell',{length:.74},{pitch:'answer.pitch',gate:'answer.gate'});
  add('right','mix','Right speaker',{a:.74,b:.52},{a:'middle.sum',b:'bell.out'});
  add('out','output','Stereo pair',{level:.84,width:1},{left:'left.sum',right:'right.sum'});
  macro('out','width','Stereo width');
  macro('left','b','Left string');
  macro('right','b','Right bell');
  finish({
    listen:'On headphones a string plays left, a bell replies right and the bass sits between them.',
    why:'Centre pair sends the same bass and chord to both speaker mixers at equal levels. Your ears place that shared sound in the middle. Each side also has its own melody, with a shorter loop on the right so the bell keeps finding new gaps in the string part.',
    term:['Phantom centre','A sound that seems to sit between two speakers when both play the same signal equally.'],
    wire:['middle.sum','right.a','This cable gives the right speaker the same low string and chord that the left speaker receives.'],
    try:['out','width',0,'Fold the mix to mono. On stereo speakers the string and bell move inward to meet the bass.']
  });

  start(22,'Rain over six roofs',68,.03,.76);
  shelf('Weather');
  add('gust','lfo','Wind speed',{rate:.076,depth:.83});
  add('rain','noise','Rainfall',{color:.73,level:.86});
  add('wind','filter','Moving wind',{mode:2,cutoff:1510,q:1.31,depth:1.63},{in:'rain.out',cv:'gust.out'});
  add('rumble','noise','Low thunder',{color:0,level:.49});
  add('weather','mix','Weather',{a:.64,b:.3},{a:'wind.out',b:'rumble.out'});
  shelf('Rain on metal');
  add('clk','clock','Slow eighths',{division:1});
  add('drops','euclid','Three drops',{length:11,hits:3},{clock:'clk.tick'});
  add('bell','sampler','Roof bell',{tune:2,length:.87},{gate:'drops.gate'});
  add('plate','metal','Gutter',{tune:-8,decay:1.62,color:.28},{gate:'clk.bar'});
  add('street','mix','Street',{a:.84,b:.58,c:.28},{a:'weather.sum',b:'bell.out',c:'plate.out'});
  shelf('Inside');
  line('notes','Seven steps','clk.half',[50,57,62,R,64,57,55]);
  add('string','pluck','Nylon string',{decay:3.84,color:.43},{pitch:'notes.pitch',gate:'notes.gate'});
  add('pad','chord','D suspended',{root:38,chord:2,bloom:.63});
  shelf('The window');
  add('window','mix','Window',{a:.74,b:.62,c:.68},{a:'street.sum',b:'string.out',c:'pad.out'});
  add('room','echo','Long room',{seconds:.662,feedback:.33,wet:.17,hall:.52},{in:'window.sum'});
  add('out','output','Speakers',{level:.89},{left:'room.left',right:'room.right'});
  macro('window','a','All street sounds');
  macro('street','a','Rain and thunder');
  macro('weather','a','Rain alone');
  finish({
    listen:'A nylon string plays indoors while rain, low thunder and two metallic sounds gather outside.',
    why:'Weather groups two noise sources. Street takes that pair and adds the bell and metal plate. Window brings those four sounds together with the string and chord. Chaining three mixers gives six sounds a place, and lets you close the window with one dial.',
    term:['Cascading mixers','Connecting the output of one mixer to an input of the next to make room for more sounds.'],
    wire:['street.sum','window.a','This cable carries all four outside sounds to Window, including the pair already mixed in Weather.'],
    try:['window','a',0,'Close the window. As the echoes fade, only the nylon string and suspended chord remain.']
  });
}
