// Eight short pieces. Each pitch, rhythm and instrument remains editable in the rack.
function polyStudies({start,shelf,add,line,macro,finish}) {
  const R = null;
  function shape(id,label,source,gate,attack,decay,sustain,release,gain=1) {
    add(id+'Env','env',label+' shape',{attack,decay,sustain,release},{gate});
    add(id,'vca',label+' level',{gain},{in:source,level:id+'Env.out'});
  }
  function stereo(id,width=1) {
    add('out','output','Stereo out',{level:.9,width},{left:id+'.left',right:id+'.right'});
  }
  function room(seconds,wet,hall,feedback=.24,source='sum.sum',width=1) {
    add('room','echo','Echo & hall',{seconds,feedback,wet,hall},{in:source});
    stereo('room',width);
  }

  start(9,'Two on a seesaw',104,.07,.66);
  shelf('Opposite directions');
  add('clk','clock','Eighth notes',{division:1});
  line('up','Climbing','clk.tick',[60,62,64,67, 69,67,64,62, 60,62,65,69, 72,71,67,65]);
  line('down','Descending','clk.tick',[48,47,45,43, 41,43,45,47, 48,47,45,41, 40,43,47,45],.75);
  shelf('Two players');
  add('harp','pluck','Bright string',{decay:1.35,color:.46},{pitch:'up.pitch',gate:'up.gate'});
  add('wood','osc','Low reed',{wave:5,color:.31},{pitch:'down.pitch'});
  shape('bass','Bass','wood.out','down.gate',.014,.13,.61,.14);
  shelf('Small stage');
  add('sum','mix','String & bass',{a:.68,b:.58},{a:'harp.out',b:'bass.out'});
  add('shine','chorus','Soft chorus',{rate:.34,depth:.21,blend:.16},{in:'sum.sum'});
  stereo('shine');
  macro('harp','tune','String interval');
  macro('down','gate','Bass length');
  finish({
    listen:'The string climbs while the soft bass walks down, then both turn around together.',
    why:'Both players start on C, one octave apart. As the string climbs, the bass drops through B and A to G. The gap between the notes keeps widening and narrowing. Two note rows let you change either path without touching the other.',
    term:['Contrary motion','Two melodies move in opposite directions. The distance between their pitches is an interval.'],
    wire:['down.pitch','wood.pitch','This row makes the reed oscillator walk down while the string climbs.'],
    try:['harp','tune',-12,'Lower the string an octave. The two players now meet on the first C before pulling apart.']
  });

  start(10,'Copycat parade',116,.12,.76);
  const phrase = [72,69,67,R, 69,R,64,67, 64,60,62,64];
  shelf('Two beats apart');
  add('clk','clock','March',{division:1});
  line('lead','First player','clk.tick',[...phrase,R,R,R,R]);
  line('copy','Second player','clk.tick',[R,R,R,R,...phrase],.61);
  shelf('Wood & metal');
  add('leadString','pluck','Picked melody',{decay:1.78,color:.53},{pitch:'lead.pitch',gate:'lead.gate'});
  add('bell','fm','Low bells',{tune:-12,ratio:3,index:.27},{pitch:'copy.pitch'});
  shape('bellAmp','Bell','bell.out','copy.gate',.006,.35,.24,.49);
  shelf('Bandstand');
  add('sum','mix','Duet',{a:.76,b:.66},{a:'leadString.out',b:'bellAmp.out'});
  room(.388,.12,.37,.18);
  macro('bell','tune','Bell octave');
  macro('bell','index','Bell edge');
  finish({
    listen:'A low bell copies every turn of a plucked tune, starting two beats late.',
    why:'The two rows share a tune. Four empty eighth notes delay the second entrance by two beats. The first player saves those rests for the end, leaving the bell to finish alone. An FM oscillator gives the copy a different colour so you can follow both parts.',
    term:['Canon','A second player repeats the first melody after a delay. The two parts overlap.'],
    wire:['copy.gate','bellAmpEnv.gate','The four opening rests keep the bell envelope closed until the tune is already moving.'],
    try:['bell','tune',0,'Lift the bells into the same octave as the string. Follow the repeated tune by its tone alone.']
  });

  start(11,'Pocket brass',119,.21,.72);
  shelf('Roots & upper notes');
  add('clk','clock','Swing',{division:1});
  line('roots','Bass walk','clk.tick',[41,R,48,[52,.67,.62], 45,R,52,R, 38,R,45,[47,.72,.65], 48,R,43,40]);
  line('high','Top line','clk.tick',[69,R,69,R, 69,R,R,69, 69,69,R,69, 67,R,67,R],.63);
  shelf('Inside the chord');
  line('mid','Inside line','clk.tick',[65,R,65,65, 64,R,64,R, 65,R,65,65, 64,64,R,64],.54);
  add('upright','pluck','Upright bass',{color:.53,decay:1.25},{pitch:'roots.pitch',gate:'roots.gate',vel:'roots.accent'});
  shelf('Horn section');
  add('horn','osc','Round horn',{wave:5,color:.32},{pitch:'mid.pitch'});
  shape('midAmp','Horn','horn.out','mid.gate',.037,.19,.59,.13);
  shelf('Upper brass');
  add('brass','table','Brass table',{scan:.44,warp:.13},{pitch:'high.pitch'});
  shape('topAmp','Brass','brass.out','high.gate',.024,.19,.51,.16);
  shelf('Club');
  add('sum','mix','Trio',{a:.82,b:.39,c:.41},{a:'upright.out',b:'midAmp.out',c:'topAmp.out'});
  room(.126,.11,.33,.13);
  macro('sum','a','Walking bass');
  macro('high','gate','Brass length');
  macro('brass','scan','Brass colour');
  finish({
    listen:'A bright A keeps bouncing above the bass as the harmony shifts underneath it.',
    why:'The bass lands on F, A, D and C. Up top, the brass keeps returning to A over the first three roots while the horn moves just one key between F and E. Small moves let the chords flow together even when the bass jumps.',
    term:['Voice leading','The path each individual note takes from one chord to the next.'],
    wire:['mid.pitch','horn.pitch','The inside line shifts the horn between F and E while the brass keeps tapping A.'],
    try:['sum','a',0,'Drop out the bass. Hear how little the horns move when they have the stage to themselves.']
  });

  start(12,'Hopscotch',126,0,.71);
  shelf('Unequal loops');
  add('clk','clock','Pulse',{division:1});
  line('five','Five steps','clk.tick',[50,57,R,55,52]);
  line('seven','Seven steps','clk.tick',[74,R,76,79,R,81,R],.46);
  shelf('Three registers');
  add('pedal','chord','Open strings',{root:38,chord:2,bloom:.36});
  add('hand','pluck','Low string',{decay:1.53,color:.61},{pitch:'five.pitch',gate:'five.gate'});
  add('key','fm','High mallet',{index:.23,ratio:4},{pitch:'seven.pitch'});
  shape('hit','Mallet','key.out','seven.gate',.004,.23,.1,.41);
  shelf('Courtyard');
  add('sum','mix','Three players',{a:.54,b:.71,c:.53},{a:'pedal.out',b:'hand.out',c:'hit.out'});
  room(.357,.18,.51,.33);
  macro('seven','length','High loop');
  macro('hand','decay','String tail');
  finish({
    listen:'Two players start together and keep finding new partners for each note.',
    why:'One pattern lasts five steps, the other seven. Both use the same clock, so the first notes line up again after 35 steps. The low chord stays put, giving your ear a steady sense of home while the accents shift.',
    term:['Polymeter','Different groupings of the same pulse play at once. Each part has its own downbeat.'],
    wire:['clk.tick','seven.clock','The high mallet takes seven of these pulses to return to its first note.'],
    try:['seven','length',5,'Shorten the high row to five steps. Both patterns now start together every time.']
  });

  start(13,'A pocketful of stars',92,.15,.82);
  shelf('Ground bass');
  add('clk','clock','Night walk',{division:1});
  line('low','Bass figure','clk.tick',[45,R,52,55, R,48,43,R, 38,R,45,48, R,43,40,R],.75);
  shelf('Warm bass');
  add('saw','supersaw','Saw ensemble',{body:.29,spread:.21},{pitch:'low.pitch'});
  add('tone','filter','Bass filter',{cutoff:320,q:.91},{in:'saw.out',env:'lowAmpEnv.out'});
  shape('lowAmp','Bass','tone.out','low.gate',.01,.18,.48,.21,1.36);
  shelf('Choose a note');
  add('pulse','euclid','Five taps',{length:8,hits:5,rotate:1},{clock:'clk.tick'});
  add('draw','hold','New pitch',{depth:.77,slew:0},{clock:'pulse.gate'});
  add('scale','quant','A minor pentatonic',{root:9,scale:4},{in:'draw.out'});
  add('bell','sampler','Star bell',{tune:12,position:.04,length:.65},{pitch:'scale.out',gate:'pulse.gate'});
  shelf('Night sky');
  add('sum','mix','Bass & bell',{a:.75,b:.56},{a:'lowAmp.out',b:'bell.out'});
  room(.489,.24,.51,.45);
  macro('scale','scale','Scale');
  macro('draw','depth','Pitch range');
  macro('tone','cutoff','Bass edge');
  finish({
    listen:'The same bass figure comes around with a different shower of little bells each time.',
    why:'Each tap draws a fresh pitch from Sample and Hold. The quantizer nudges it to the nearest A, C, D, E or G. The bass uses the same five notes in a fixed order, so the two players sound related even though only one follows a score.',
    term:['Pentatonic scale','A collection of five notes that repeats in every octave.'],
    wire:['scale.out','bell.pitch','Only pitches from the selected scale reach the bell player.'],
    try:['scale','scale',7,'Keep just A and E. Listen for the bell circling those two notes in different octaves.']
  });

  start(14,'Carousel at dusk',139,0,.68);
  shelf('Three against two');
  add('clk','clock','Carousel',{division:1});
  line('roll','Rolling harp','clk.tick',[64,[67,1,.69],[72,1,.77], 74,[72,1,.65],[67,1,.74],
    65,[69,1,.72],[72,1,.62], 71,[67,1,.69],[62,1,.72]]);
  line('sway','Slow turns','clk.half',[60,55,64,65,62,59],.84);
  shelf('Held bass & harp');
  add('base','osc','Pedal note',{wave:0,tune:-12,color:.53});
  add('wheel','pluck','Carousel harp',{decay:1.63,color:.35},{pitch:'roll.pitch',gate:'roll.gate',vel:'roll.accent'});
  shelf('Slow turns');
  add('wind','osc','Reed',{wave:5,color:.19},{pitch:'sway.pitch'});
  shape('windAmp','Reed','wind.out','sway.gate',.13,.26,.6,.32);
  shelf('Open air');
  add('sum','mix','Carousel trio',{a:.30,b:.76,c:.39},{a:'base.out',b:'wheel.out',c:'windAmp.out'});
  room(.324,.21,.48,.29);
  macro('base','tune','Held note');
  macro('wheel','decay','Harp tail');
  finish({
    listen:'A steady low hum holds the music in place as the harp spins through changing chords.',
    why:'The harp outlines C, F and G above one long bass note. C fits easily under the first two chords. Against G it adds a little tension, so the next C chord feels like coming home. The reed plays in twos against the harp playing in threes.',
    term:['Pedal point','A sustained or repeated pitch that stays in place while the harmony around it changes.'],
    wire:['base.out','sum.a','The oscillator feeds a continuous low C to the mixer even in the gaps between harp notes.'],
    try:['base','tune',-7,'Move the held note up to F. Listen for the F chord halfway round to feel more settled.']
  });

  start(15,'Catch!',109,.17,.75);
  shelf('One tune');
  add('clk','clock','Quick steps',{division:2});
  line('tune','Shared tune','clk.tick',[67,69,72,R, 76,R,72,69, 74,72,R,67, 64,62,64,R],.73);
  add('toss','prob','Coin toss',{chance:.51},{clock:'tune.gate'});
  shelf('Two hands');
  add('pick','pluck','String',{color:.64,decay:.74},{gate:'toss.gate',pitch:'tune.pitch'});
  add('keep','hold','Last horn note',{depth:1,slew:0},{clock:'toss.skip',in:'tune.pitch'});
  add('pipe','osc','Little horn',{wave:3,color:.28},{pitch:'keep.out'});
  shape('horn','Horn','pipe.out','toss.skip',.011,.084,.48,.071,.68);
  shelf('Bass player');
  line('low','Skipping bass','clk.half',[48,R,55,52, 45,52,43,R, 41,48,45,R, 43,R,50,47]);
  add('lowString','pluck','Bass string',{color:.44,decay:1.14},{pitch:'low.pitch',gate:'low.gate'});
  shelf('Relay');
  add('sum','mix','Three parts',{a:.67,b:.58,c:.69},{a:'pick.out',b:'horn.out',c:'lowString.out'});
  room(.206,.096,.28,.12);
  macro('toss','chance','String share');
  macro('pipe','color','Horn colour');
  finish({
    listen:'A quick tune darts between a plucked string and a little horn over a skipping bass.',
    why:'One row holds the whole tune. Coin toss sends each note to the string or the horn. The horn remembers its last pitch until it gets another turn, so its tail stays in tune when the string takes over. The bass plays a separate part below.',
    term:['Hocket','A melody divided between players who take turns sounding its notes.'],
    wire:['toss.skip','hornEnv.gate','Every note the string skips opens the horn envelope instead.'],
    try:['toss','chance',1,'Give every note to the string. The same tune comes through in a single colour.']
  });

  start(16,'Festival of lanterns',108,.1,.74);
  shelf('Changing harmony');
  add('clk','clock','Festival clock',{division:1});
  line('roots','Sixteen bars','clk.bar',[50,53,48,55, 50,57,53,48, 50,55,53,48, 57,53,48,55]);
  add('tide','slow','Swell',{rate:.027,depth:.54,phase:.18});
  add('sky','chord','Five strings',{root:48,chord:2,bloom:.67},{cv:'roots.pitch',swell:'tide.out'});
  shelf('Dancing bass');
  line('bounce','Bass intervals','clk.tick',[48,R,55,[60,.72,.63], R,48,55,R,
    48,[55,.61,.72],60,R, R,55,R,[62,.78,.75]],.6,{transpose:'roots.pitch'});
  add('bass','pluck','Bass pizzicato',{decay:1.27,color:.59},
    {pitch:'bounce.pitch',gate:'bounce.gate',vel:'bounce.accent'});
  shelf('Inner melody');
  line('inner','Countermelody','clk.half',[57,R,60,R, 57,R,55,R, 52,R,55,[57,.5], 50,R,55,R],.91);
  add('choir','supersaw','Strings',{spread:.34,body:.14},{pitch:'inner.pitch'});
  add('velvet','filter','Velvet',{cutoff:820,q:.75,depth:.7},{in:'choir.out',cv:'tide.out'});
  shelf('String phrasing');
  shape('bow','Bow','velvet.out','inner.gate',.19,.38,.72,1.32,1.39);
  shelf('Lantern melody');
  line('high','Thirteen steps','clk.tick',[69,R,72,[74,.84], R,76,R,72, 67,R,64,[69,.58],R],.57);
  add('light','fm','Bell keys',{index:.21,ratio:3},{pitch:'high.pitch'});
  shape('lightAmp','Bell','light.out','high.gate',.007,.37,.19,.58);
  shelf('Lanterns on water');
  add('sum','mix','Festival quartet',{a:.71,b:.65,c:.46,d:.41},
    {a:'sky.out',b:'bass.out',c:'bow.out',d:'lightAmp.out'});
  add('glow','shimmer','Reflections',{lift:.41,decay:.6,tone:.47,blend:.19},{in:'sum.sum'});
  room(.417,.24,.64,.43,'glow.out',1.11);
  macro('sum','a','Five strings');
  macro('velvet','cutoff','Inner brightness');
  macro('glow','blend','Reflections');
  finish({
    listen:'Follow the rising bells, then pick out the slower string melody threading through them.',
    why:'A new five-note chord arrives every bar. Its root also shifts the plucked bass pattern so the two travel together. Between them a slower string melody answers the high bells. The bells loop after thirteen steps and meet a different chord each time they return.',
    term:['Counterpoint','Two or more distinct melodies that make sense on their own and fit together when played at once.'],
    wire:['roots.pitch','bounce.transpose','The bass keeps its rhythmic pattern while each chord moves it to a new starting pitch.'],
    try:['sum','a',0,'Take away the sustained chord. Listen for the bass, strings and bells tracing the harmony by themselves.']
  });
}
