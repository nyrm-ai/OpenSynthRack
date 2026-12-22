// Eight listening studies. All sound sources, control signals and output
// assignments are ordinary patch cables. No external recordings are required.
function spaceStudies({start,shelf,add,line,macro,finish}) {
  const r = null;

  start(44,"Across the table",94,.09,.72);
  shelf("A low question");
  add("time","clock","Eighth notes",{division:1});
  line("ask","Question","time.tick",[45,r,52,57, r,r,r,r, 48,r,55,59, r,r,r,r]);
  add("wood","pluck","Low strings",{decay:2.6,color:.26},{pitch:"ask.pitch",gate:"ask.gate"});
  add("left","direct","Left seat",{channel:1,level:.65},{in:"wood.out"});
  shelf("A bright reply");
  line("answer","Reply","time.tick",[r,r,r,r, 64,r,62,60, r,r,r,r, 67,64,r,[62,.67]]);
  add("cup","sampler","Porcelain",{length:.48,position:.02},{pitch:"answer.pitch",gate:"answer.gate"});
  add("right","direct","Right seat",{channel:2,level:.58},{in:"cup.out"});
  macro("right","channel","Reply speaker");
  macro("wood","decay","String tail");
  finish({
    listen:"Three low plucks speak from the left, then a little bell answers from the right.",
    why:"Direct Out sends a sound to one numbered speaker. In stereo the first two numbers mean left and right. Each player rests while the other starts a phrase, so you can follow the conversation even if you listen in mono.",
    term:["Call and response","One musical phrase leaves a gap that a second phrase answers."],
    wire:["cup.out","right.in","This cable carries the bell alone to the second speaker."],
    try:["right","channel",1,"Move the reply to speaker 1. Both players now take turns in the same seat."]
  });

  start(45,"A room of strings",73,0,.78);
  shelf("Slow chord changes");
  add("time","clock","Bar pulse",{division:0});
  line("roots","Moving roots","time.bar",[48,53,46,53, 48,51,44,46]);
  add("breath","slow","String swell",{rate:.039,depth:.4,phase:.03});
  add("strings","chord","Major ninths",{root:48,chord:3,bloom:.74},{cv:"roots.pitch",swell:"breath.out"});
  shelf("Two moving copies");
  add("bow","chorus","Chorus",{rate:.24,depth:.66,blend:.48},{in:"strings.out"});
  add("out","output","Room width",{width:1.08,level:.84},{left:"bow.left",right:"bow.right"});
  macro("out","width","Width");
  macro("bow","depth","Chorus motion");
  macro("strings","bloom","Upper strings");
  finish({
    listen:"Hold your attention on the low note as a fine shimmer spreads to either side.",
    why:"The chorus adds a slightly delayed copy to each side of the chord. Those delays change at different times, so the two speakers play subtly different sounds. Width controls how much of that difference reaches your ears.",
    term:["Stereo width","How far a sound seems to spread across the space between the speakers."],
    wire:["bow.right","out.right","The second chorus copy gives the right speaker its own small changes in timing."],
    try:["out","width",0,"Bring Width to zero. The chord gathers in the middle and the gentle wobble remains."]
  });

  start(46,"Pendulum dance",96,.06,.71);
  shelf("A steady center");
  add("time","clock","Dance pulse",{division:1});
  add("steps","euclid","Footsteps",{length:8,hits:2},{clock:"time.tick"});
  add("kick","kick","Soft drum",{tune:-2,decay:.4,color:.22},{gate:"steps.gate"});
  add("out","output","Center drum",{level:.58},{left:"kick.out"});
  shelf("One sweep per bar");
  line("dance","Dancing line","time.tick",[50,57,r,62, 65,64,57,r, 48,r,55,60, 64,[67,.58,.72],62,57]);
  add("picks","pluck","Short strings",{decay:1.55,color:.57},{pitch:"dance.pitch",gate:"dance.gate",vel:"dance.accent"});
  add("arc","lfo","Pendulum",{rate:.4,depth:.86,phase:.75},{reset:"time.bar"});
  add("place","pan","String position",{distance:.03,level:.85},{in:"picks.out",x:"arc.out"});
  macro("arc","depth","Swing width");
  macro("picks","decay","Ring time");
  finish({
    listen:"The strings travel from left to right and back while the drum stays in the middle.",
    why:"At 96 beats per minute a bar takes two and a half seconds. The low frequency oscillator completes one sweep in that time and the bar pulse puts it back at the left edge. The drum has its own output, giving you a fixed point to hear the motion against.",
    term:["Auto-pan","Moving a sound between speakers automatically with a repeating control signal."],
    wire:["arc.out","place.x","The changing control signal steers every ringing string sideways together."],
    try:["arc","depth",0,"Stop the sweep. The strings now land directly over the drum."]
  });

  start(47,"Wind at the window",68,0,.85);
  shelf("Behind the glass");
  add("gust","slow","Gusts",{rate:.063,depth:.69,phase:.05});
  add("air","noise","Soft hiss",{color:.36,level:.86});
  add("vent","filter","Air through a gap",{mode:2,cutoff:1480,q:1.3,depth:1.43},{in:"air.out",cv:"gust.out"});
  add("wind","pan","Window",{x:-.37,y:.5,distance:.1,level:.94},{in:"vent.out"});
  shelf("Inside the room");
  add("time","clock","Slow beats",{division:0});
  line("song","Bell phrase","time.tick",[65,r,62,60, r,57,r,r, 62,64,r,69, r,r,65,r]);
  add("bell","sampler","Reversed bell",{mode:2,length:.49,position:.02},{pitch:"song.pitch",gate:"song.gate"});
  add("warm","chord","Still chord",{root:38,chord:0,bloom:.4});
  shelf("Close voices");
  add("pair","mix","Bell and strings",{a:.61,b:.56},{a:"bell.out",b:"warm.out"});
  add("inside","pan","Indoor voices",{x:.19,distance:.05,level:.9},{in:"pair.sum"});
  macro("wind","distance","Wind distance");
  macro("vent","cutoff","Window tone");
  macro("bell","length","Bell swell");
  finish({
    listen:"A ribbon of wind rises and falls to the left of a chord and a soft backwards bell.",
    why:"A band-pass filter picks a moving band of pitches out of the hiss. The panner makes distant sounds quieter and takes away some treble. Giving the wind its own panner lets you push it further away while the bell stays within reach.",
    term:["Distance cue","A change in volume or brightness that helps us judge how far away a sound might be."],
    wire:["vent.out","wind.in","Only the filtered wind reaches this panner, so Distance leaves the indoor voices alone."],
    try:["wind","distance",.96,"Move the wind away. Listen for the fine hiss to fade as the bell comes into focus."]
  });

  start(48,"A bell on the water",109,.12,.68);
  shelf("Jump on each strike");
  add("time","clock","Skipping pulse",{division:1});
  line("stones","Stone skips","time.tick",[67,r,62,64, r,r,69,67, r,62,r,[71,.7], r]);
  add("chime","sampler","Small bell",{length:.71,position:.015},{pitch:"stones.pitch",gate:"stones.gate"});
  add("spot","hold","New position",{depth:.96,slew:.007},{clock:"stones.gate"});
  add("skip","pan","Bell landing",{distance:.035,level:.82},{in:"chime.out",x:"spot.out"});
  shelf("Notes under the water");
  line("ripples","Low ripples","time.half",[43,r,50,55, 40,47,r,52]);
  add("bass","pluck","Low harp",{decay:3.8,color:.23},{pitch:"ripples.pitch",gate:"ripples.gate"});
  add("delay","echo","Ripple echo",{seconds:.413,feedback:.39,wet:.24,hall:.59},{in:"bass.out"});
  add("out","output","Wide water",{level:.79},{left:"delay.left",right:"delay.right"});
  macro("spot","slew","Travel time");
  macro("spot","depth","Jump width");
  finish({
    listen:"Each high bell lands in a new spot and hangs there until the next strike.",
    why:"A single gate starts the bell and asks Sample and Hold for a new random position. The module holds that position through the rests. A short travel time keeps each note in one place, while a long one lets you hear it slide across the water.",
    term:["Slew","A control that smooths a jump into a gradual change."],
    wire:["stones.gate","spot.clock","This pulse picks a fresh position only when the row actually plays a note."],
    try:["spot","slew",.68,"Stretch the travel time. The bell drifts toward each new spot and may turn back before it gets there."]
  });

  start(49,"Threads of brass",61,0,.8);
  shelf("One bell, many pieces");
  add("time","clock","Slow pulse",{division:0});
  line("tune","Long notes","time.half",[57,60,64,67, 65,62,60,55, 57,60,62]);
  add("scan","slow","Bell scan",{rate:.032,depth:.12,phase:.56});
  add("grains","granular","Bell fragments",{position:.17,size:.31,spray:.19},
    {pitch:"tune.pitch",positionCV:"scan.out"});
  add("near","pan","Brass thread",{x:-.27,distance:.015,level:.99},{in:"grains.out"});
  shelf("A sustained foundation");
  line("roots","Bass steps","time.bar",[45,41,48,43, 45,41,38,43]);
  add("open","chord","Bare fifths",{root:48,chord:1,bloom:.47},{cv:"roots.pitch"});
  add("velvet","filter","Soft edges",{cutoff:480,q:.71},{in:"open.out"});
  add("low","pan","Bass position",{x:.17,distance:.03,level:.57},{in:"velvet.out"});
  macro("grains","size","Grain length");
  macro("grains","spray","Scatter");
  macro("scan","depth","Scan range");
  finish({
    listen:"Above the steady low strings, a flickering brass tone changes note every two beats.",
    why:"Granular cloud keeps playing short, overlapping pieces of the built-in bell. Each piece starts in a slightly different place. Longer pieces let a clear pitch ring out, while short ones make the little changes between pieces easier to hear.",
    term:["Grain","A tiny slice of sound that fades in and out so it can overlap its neighbors."],
    wire:["scan.out","grains.positionCV","This slow wave moves the starting points between the bright strike and the softer tail of the bell."],
    try:["grains","size",.024,"Cut the grains to 24 milliseconds. Listen for a rougher edge around the same tune."]
  });

  start(50,"Opposite shores",82,.03,.69);
  shelf("Two halves of a circle");
  add("time","clock","Beat marks",{division:0});
  add("x","lfo","Side to side",{rate:.103,depth:.88,phase:.75});
  add("y","lfo","Front to back",{rate:.103,depth:.82});
  add("mirror","atten","Reverse X",{amount:-1},{in:"x.out"});
  add("rear","atten","Reverse Y",{amount:-1},{in:"y.out"});
  shelf("A high reed");
  line("song","Reed song","time.tick",[63,65,67,r, 70,67,65,63, r,62,60,r]);
  add("reed","osc","Reed",{wave:5,color:.16},{pitch:"song.pitch"});
  add("breath","env","Breath",{attack:.091,decay:.33,sustain:.56,release:.68},{gate:"song.gate"});
  add("voice","pan","Reed position",{level:0,distance:.115},
    {in:"reed.out",x:"x.out",y:"y.out",level:"breath.out"});
  shelf("A lower answer");
  line("reply","Bass answer","time.half",[48,43,46,51, 41,43,46]);
  add("lute","pluck","Deep lute",{color:.43,decay:5.4},{pitch:"reply.pitch",gate:"reply.gate"});
  add("string","pan","Lute position",{distance:.015,level:.93},{in:"lute.out",x:"mirror.out",y:"rear.out"});
  macro("mirror","amount","Lute direction");
  macro("breath","release","Reed tail");
  finish({
    listen:"A reed and a deep plucked string trade sides, passing each other in the middle.",
    why:"Two slow waves steer the reed sideways and front to back. They run at the same speed, a quarter turn apart. Reversing both waves puts the lute on the opposite side of the circle. In stereo, follow the left and right motion as the two parts cross.",
    term:["Inversion","Flipping the sign of a control signal so that a move to the right becomes a move to the left."],
    wire:["mirror.out","string.x","The inverted wave sends the lute left whenever the reed moves right."],
    try:["mirror","amount",1,"Give both voices the same sideways motion. They now cross from speaker to speaker together."]
  });

  // One bar each of Dm9, Bbmaj9, Fmaj9, Am9, Dm9, Gm9, Bbmaj9, Cmaj9.
  // Give the third and seventh their own fader for the listening experiment.
  start(51,"A sky full of strings",70,.05,.65);
  shelf("The low strings");
  add("time","clock","Conductor",{division:1});
  line("bass","Eight roots","time.bar",[50,46,53,45, 50,43,46,48]);
  add("swell","slow","Long bow",{rate:.017,depth:.51,phase:.04});
  add("bed","chord","Roots and fifths",{root:48,chord:1,bloom:.59},{cv:"bass.pitch",swell:"swell.out"});
  add("floor","pan","Low strings",{x:0,y:.76,distance:.04,level:.64},{in:"bed.out"});

  shelf("Two inner voices");
  line("thirds","Thirds","time.bar",[53,50,57,60, 53,58,50,52]);
  line("sevenths","Sevenths","time.bar",[60,57,64,55, 60,53,57,59]);
  add("color","slow","Changing bow",{rate:.031,depth:.14,phase:.67});
  add("viola","table","Viola",{scan:.26,warp:.05},{pitch:"thirds.pitch",scanCV:"color.out"});
  add("horn","fm","Soft horn",{ratio:2,index:.16},{pitch:"sevenths.pitch",indexCV:"color.out"});

  shelf("The inner pair in stereo");
  add("choir","mix","Inner harmony",{a:.43,b:.34},{a:"viola.out",b:"horn.out"});
  add("silk","chorus","String section",{rate:.13,depth:.49,blend:.36},{in:"choir.sum"});
  add("middle","output","Inner voices",{level:.57,width:1.03},{left:"silk.left",right:"silk.right"});

  shelf("A ninth in motion");
  line("ninths","Ninths","time.bar",[64,60,67,59, 64,57,60,62]);
  add("high","granular","Glass harmonics",{size:.28,position:.19,spray:.14},{pitch:"ninths.pitch",positionCV:"color.out"});
  add("drift","slow","Long crossing",{rate:.029,depth:.82,phase:.81});
  add("circle","slow","High arc",{rate:.029,depth:.82,phase:.06});
  add("sky","pan","Glass position",{distance:.07,level:.72},{in:"high.out",x:"drift.out",y:"circle.out"});

  shelf("Harp passing by");
  line("melody","Thirteen steps","time.tick",[57,r,64,69, r,67,[62,.67,.77],r, 60,64,r,[69,.53,.68],r]);
  add("harp","pluck","Harp",{color:.46,decay:3.45},{gate:"melody.gate",pitch:"melody.pitch",vel:"melody.accent"});
  add("flight","lfo","Harp crossing",{rate:.071,depth:.79,phase:.23});
  add("hand","pan","Harp position",{level:.59,distance:.05},{in:"harp.out",x:"flight.out"});

  shelf("Shared echoes");
  add("send","mix","Room send",{a:.19,b:.32,c:.51},{a:"bed.out",b:"high.out",c:"harp.out"});
  add("hall","echo","High gallery",{seconds:.643,feedback:.49,wet:.69,hall:.86},{in:"send.sum"});
  add("roof","output","Gallery return",{level:.59,width:1.14},{left:"hall.left",right:"hall.right"});
  macro("middle","level","Inner voices");
  macro("sky","level","Ninths");
  macro("flight","rate","Harp speed");
  finish({
    listen:"A wandering harp passes above deep strings as two softer voices change the color of each chord.",
    why:"The low strings play roots and fifths. The viola and horn supply the thirds and sevenths that give each chord its major or minor character. A high ninth drifts across the room while the harp repeats every thirteen steps, meeting a different part of the harmony on each pass.",
    term:["Voicing","The way the notes of a chord are shared between high, middle and low parts."],
    wire:["choir.sum","silk.in","The viola and horn travel together through the chorus so one fader can lift both inner notes out of the chord."],
    try:["middle","level",0,"Take out the inner pair. The wide gaps between the low strings and the moving glass notes come into focus."]
  });
}
