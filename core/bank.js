// Factory projects use the same editable graphs as saved sessions. No hidden voices.
function factoryBank(lib) {
  const bank = [], R = null;
  let project, row;

  function start(name, description, seed, bpm, swing, master) {
    project = {version:2, name, description, seed, bpm, swing, intensity:.5,
      master, shelves:[], modules:[], cables:[], macros:[]};
    bank.push(project);
  }
  function shelf(name) {
    row = "s" + (1 + project.shelves.length);
    project.shelves.push({id:row, name});
  }
  function add(id, type, name, params = {}, inputs = {}, data = {}) {
    const defaults = {};
    for (const [key,spec] of Object.entries(lib[type].knobs)) {
      defaults[key] = spec[Array.isArray(spec[1]) ? 2 : 4];
    }
    project.modules.push({id, type, name, shelf:row, bypass:false, collapsed:false,
      params:{...defaults,...params}, ...data});
    for (const [input, source] of Object.entries(inputs)) {
      project.cables.push([source, id+"."+input]);
    }
  }
  function macro(id, key, name) { project.macros.push({id,key,name}); }

  // R holds the previous pitch with no gate. Tuples are [MIDI, probability, accent].
  function line(id, name, clock, score, gate = .6, extra = {}, fill = 0) {
    const steps = Array(16).fill(null), chance = Array(16).fill(1), accents = Array(16).fill(1);
    score.forEach((note, n) => {
      if (Array.isArray(note)) [steps[n],chance[n]=1,accents[n]=1] = note;
      else steps[n] = note;
    });
    add(id,"seq",name,{length:score.length, gate, fill},{clock,...extra},{steps,chance,accents});
  }
  function arrangement(name, fade, follow, rows) {
    const scenes = rows.map(([name,bars,level,density,color,transpose,weights]) =>
      ({name,bars,level,density,color,transpose,weights}));
    add("arc","arrange",name,{fade,follow},{},{scenes});
  }
  function stereo(src, width = 1, level = .9) {
    add("out","output","Stereo out",{level,width},{left:src+".left",right:src+".right"});
  }

  // The bass moves once every two bars. The bow answers in half
  // notes over that bass line. Bells turn every 13 beats.
  start("The Second Lift",
    "A bowed line over shifting open fifths. Raise Intensity to bring the high strings out of the fog.",
    82917, 64, 0, .82);
  shelf("Scene & harmony");
  add("time","clock","Conductor",{division:0});
  arrangement("Lift scenes", 2, .74, [
    // Section, bars, high strings, density, colour, transposition, next-section weights.
    ["Dock",       8, .64,.64,.24,  0, [0,5,2,0,0,0]],
    ["Airlock",   12, .44,.40,.40, -5, [0,0,3,5,0,0]],
    ["Glass",      6, .74,.84,.61,  0, [0,2,0,5,2,0]],
    ["Ascent",    10, .82,.90,.80,  7, [0,0,1,0,6,2]],
    ["Parallax",   8, .55,.52,.34,  0, [1,0,4,0,0,5]],
    ["Deep space",12, .21,.32,.10,-12, [5,4,0,0,0,0]]
  ]);
  line("bass","Open fifths","time.bar",[
    50,R,46,R, 53,R,48,[45,.34], 50,R,45,R, 43,R,48,[52,.40]
  ]);

  shelf("Low strings");
  add("tide","slow","Deep tide",{rate:.0023,depth:.39,phase:.12,wave:0});
  add("floor","chord","Five strings",{root:48,chord:1,bloom:.64},{cv:"bass.pitch",swell:"tide.out"});
  add("breath","slow","Long breath",{rate:.013,depth:.86,phase:.05,wave:0});
  add("body","filter","Resonant body",{cutoff:460,q:.77,depth:1.1,mode:0},
    {in:"floor.out",cv:"breath.out"});
  line("bow","Cello melody","time.half",[
    53,R,[57,.85],R, 55,R,52,[55,.35], 53,R,60,R, 57,R,55,52
  ],.79);

  shelf("Cello & harp");
  add("reed","osc","Bowed reed",{wave:5,color:.22},{pitch:"bow.pitch",colorCV:"arc.color"});
  add("swell","env","Bow pressure",{attack:.58,decay:1.5,sustain:.63,release:4.7},{gate:"bow.gate"});
  add("cello","vca","Cello level",{gain:.85},{in:"reed.out",level:"swell.out"});
  line("reply","Glass notes","time.tick",[
    R,69,R,[72,.42,.62], R,R,62,R, [67,.85,.76],R,R,[65,.66,.8],R
  ],.58,{density:"arc.density",transpose:"arc.pitch"});
  add("harp","pluck","Harp",{decay:4.3,color:.37},
    {pitch:"reply.pitch",gate:"reply.gate",vel:"reply.accent"});

  shelf("Distant chamber");
  add("halo","vca","Harp swell",{gain:1.63},{in:"harp.out",level:"arc.level"});
  add("sum","mix","Ensemble",{a:.86,b:.52,c:.92,d:0},{a:"body.out",b:"cello.out",c:"halo.out"});
  add("glow","shimmer","Overtones",{lift:.45,decay:.56,tone:.47,blend:.23},{in:"sum.sum"});
  add("air","echo","Glass chamber",{seconds:.703,feedback:.5,wet:.33,hall:.89},{in:"glow.out"});
  stereo("air",1.17);
  macro("body","cutoff","Body");
  macro("harp","decay","Harp tail");
  macro("glow","blend","Overtones");
  macro("air","hall","Chamber");

  // One envelope opens both the VCA and the filter on every note.
  start("Beginner Rack",
    "Follow the wires from Clock to Notes. Turn Cutoff to brighten the pluck, then lengthen Release.",
    4621, 96, .08, .88);
  shelf("1  Play the notes");
  add("time","clock","Clock",{division:1});
  line("notes","Notes","time.tick",[
    48,R,55,60, R,64,R,55, 50,R,57,[62,.72], R,67,64,R
  ],.48);
  add("env","env","Envelope",{attack:.008,decay:.26,sustain:.32,release:.45},{gate:"notes.gate"});
  shelf("2  Shape the sound");
  add("tone","osc","Oscillator",{wave:2,color:.66},{pitch:"notes.pitch"});
  add("filter","filter","Filter",{cutoff:720,q:.96,depth:1,mode:0},{in:"tone.out",env:"env.out"});
  add("vca","vca","Amplifier",{gain:1.04},{in:"filter.out",level:"env.out"});
  add("air","echo","Echo",{seconds:.469,feedback:.31,wet:.23,hall:.47},{in:"vca.out"});
  stereo("air");
  macro("filter","cutoff","Cutoff");
  macro("env","release","Release");
  macro("notes","gate","Gate length");
  macro("air","wet","Echo");

  // A-C-D-E-G fits C maj9, G maj9 and F maj9 with no altered notes.
  // Each accepted bell strike samples a new pitch and holds it through the tail.
  start("Generative Ambient",
    "Bell grains float under a pentatonic melody. Raise Scatter to loosen the texture, or change the scale.",
    198771, 73, .07, .89);
  shelf("Changing light");
  add("time","clock","Pulse",{division:1});
  arrangement("Sky", 1.5, .61, [
    ["Lilac",     3,.64,.75,.31, 0,[0,6,4,0]],
    ["Gold",      4,.82,.83,.58, 5,[2,0,3,4]],
    ["Blue",      3,.56,.42,.12,-5,[5,2,0,3]],
    ["Daybreak",  6,.94,.67,.79, 0,[0,2,6,0]]
  ]);
  add("tide","slow","Swell",{rate:.048,phase:.57,depth:.79});
  add("bed","chord","Major ninth",{root:48,chord:3,bloom:.74},{cv:"arc.pitch",swell:"tide.out"});
  add("drift","chaos","Currents",{rate:.078,depth:.56});
  add("dust","granular","Bell grains",{tune:-12,position:.31,size:.25,spray:.26},
    {pitch:"arc.pitch",positionCV:"drift.y"});

  shelf("Chance melody");
  add("pulse","euclid","Five in thirteen",{hits:5,length:13,rotate:0},
    {clock:"time.tick",density:"arc.density"});
  add("dice","hold","Sample & hold",{depth:.67,slew:0},{clock:"pulse.gate"});
  add("scale","quant","A pentatonic",{root:9,scale:4},{in:"dice.out"});
  add("scaleCV","atten","Soft touch",{amount:.25,offset:0},{in:"drift.x"});
  add("key","sampler","Bell strike",{tune:12,position:.06,length:.84,mode:0},
    {pitch:"scale.out",gate:"pulse.gate",positionCV:"scaleCV.out"});

  shelf("Rainbow");
  add("veil","vca","Grain level",{gain:1.63},{in:"dust.out",level:"arc.level"});
  add("sum","mix","Bell & sky",{a:.75,b:.73,c:.79,d:0},{a:"bed.out",b:"veil.out",c:"key.out"});
  add("wash","chorus","Ripple",{rate:.09,depth:.32,blend:.21},{in:"sum.sum",cv:"arc.color"});
  add("air","echo","Rain",{seconds:.616,feedback:.58,wet:.38,hall:.93},{in:"wash.out"});
  stereo("air",1.12);
  macro("dust","spray","Scatter");
  macro("pulse","hits","Strikes");
  macro("wash","blend","Ripple");
  macro("air","feedback","Repeats");

  // The kick and snare stay recognizable while ghost notes, open hats,
  // occasional turnarounds and the bass register vary independently.
  start("Rhythm Workshop",
    "A swung break with a rubbery bass. Listen for fourth-bar fills and the open hat cutting off at the next closed hit.",
    25976, 103, .25, .78);
  shelf("Groove");
  add("time","clock","Sixteenths",{division:2});
  arrangement("Breakbeat", .5, .68, [
    ["Pocket",     8,.82,.86,.23, 0,[0,4,4,0]],
    ["Cutaway",    4,.63,.57,.44, 5,[1,0,5,0]],
    ["Lift",       8,.95,.98,.71, 0,[2,1,0,4]],
    ["Turnaround", 4,.73,.67,.58,-2,[4,1,2,0]]
  ]);
  line("foot","Kick pattern","time.tick",[
    60,R,R,[60,.62,.66], R,R,[60,1,.81],R, 60,R,[60,.6,.75],R, R,R,[60,.33,.72],R
  ],.44,{},.32);

  shelf("Backbeat");
  line("hand","Snare pattern","time.tick",[
    R,R,R,R, 60,R,R,[60,.36,.29], R,[60,.45,.23],R,R, 60,[60,.21,.31],R,R
  ],.39,{},.56);
  add("thud","kick","Round kick",{tune:-2,decay:.38,color:.48},{gate:"foot.gate",vel:"foot.accent"});
  add("snr","snare","Dry snare",{tune:-1,decay:.24,color:.48},{gate:"hand.gate",vel:"hand.accent"});
  add("kit","mix","Drum bus",{a:.89,b:.77,c:.55,d:.62},
    {a:"thud.out",b:"snr.out",c:"hat.out",d:"open.out"});

  shelf("Hat interplay");
  add("skip","euclid","Closed hits",{length:16,hits:9,rotate:0},
    {clock:"time.tick",density:"arc.density"});
  add("off","divide","Offbeat",{divisor:4,offset:2},{clock:"time.tick"});
  add("coin","prob","Open chance",{chance:.48},{clock:"off.gate",density:"arc.density"});
  add("hat","hat","Closed hat",{tune:-3,decay:.09,color:.4},{gate:"skip.gate",vel:"arc.level"});
  add("open","openhat","Open hat",{tune:-2,decay:.42,color:.37},
    {gate:"coin.gate",choke:"skip.gate",vel:"arc.level"});

  shelf("Bass line");
  line("bass","Syncopation","time.tick",[
    36,R,[55,.7,.59],R, R,36,R,[46,.8,.8], R,51,R,43, R,[34,.6],36,[48,.28,.63]
  ],.61,{transpose:"arc.pitch",density:"arc.density"});
  add("string","pluck","Short string",{decay:.73,color:.71},
    {pitch:"bass.pitch",gate:"bass.gate",vel:"bass.accent"});
  add("rubber","filter","Rubber",{cutoff:520,q:1.41,depth:1.86,mode:0},
    {in:"string.out",cv:"arc.color"});
  add("sum","mix","Drums & bass",{a:.77,b:1,c:0,d:0},{a:"kit.sum",b:"rubber.out"});
  shelf("Control room");
  add("tape","tape","Reel",{heat:.37,wow:.07,age:.12,blend:.9},{in:"sum.sum"});
  add("air","echo","Short room",{seconds:.218,feedback:.19,wet:.1,hall:.23},{in:"tape.out"});
  stereo("air");
  macro("hand","fill","Snare fill");
  macro("coin","chance","Open hat");
  macro("string","decay","Bass tail");
  macro("tape","heat","Tape heat");

  // Two strings a fifth apart share a preamp so the pedal distorts their
  // combined waveform. The drums join AFTER the cabinet filter.
  start("Red Relay",
    "An E power riff with a half-time backbeat. Bypass the Overdrive pedal to hear the two raw strings.",
    71534, 91, .06, .82);
  shelf("Power riff");
  add("time","clock","Pick clock",{division:2});
  arrangement("Relay", .75, .71, [
    ["Engine",    8,.80,.94,.31, 0,[0,3,5,0]],
    ["Break",     4,.55,.59,.14, 3,[1,0,5,0]],
    ["High beam", 8,.98,.98,.93, 5,[1,1,0,5]],
    ["Bridge",    4,.73,.73,.59,-2,[5,1,1,0]]
  ]);
  line("riff","Low E","time.half",[
    40,R,40,[43,.8,.76], R,45,R,40, 40,R,50,47, R,[43,.63,.72],40,R
  ],.76,{transpose:"arc.pitch",density:"arc.density"});

  shelf("Strings");
  add("root","supersaw","Sixth string",{tune:0,spread:.13,body:.44},{pitch:"riff.pitch"});
  add("fifth","osc","Fifth above",{wave:2,tune:7,color:.16},{pitch:"riff.pitch"});
  add("pick","mix","Pickup",{a:.69,b:.46,c:0,d:0},{a:"root.out",b:"fifth.out"});
  add("env","env","Palm mute",{attack:.006,decay:.17,sustain:.49,release:.076},{gate:"riff.gate"});
  add("amp","vca","Preamp",{gain:1.52},{in:"pick.sum",level:"env.out"});

  shelf("Pedalboard");
  add("drive","drive","Overdrive",{gain:.73,tone:.63,blend:.91,trim:-7.9},{in:"amp.out",cv:"arc.color"});
  add("cab","filter","Cabinet",{cutoff:2700,q:.89,mode:0,depth:.59},{in:"drive.out",cv:"arc.level"});
  add("air","echo","Slapback",{seconds:.132,feedback:.25,wet:.17,hall:.29},{in:"cab.out"});
  stereo("air",1.07,.86);

  shelf("Warehouse kit");
  add("thud","kick","Foot pedal",{tune:-2,decay:.29,color:.57},{gate:"riff.gate",vel:"riff.accent"});
  add("back","divide","Backbeat",{divisor:16,offset:8},{clock:"time.tick"});
  add("snr","snare","Steel snare",{decay:.36,tune:-2,color:.63},{gate:"back.gate",vel:"arc.level"});
  add("skip","euclid","Chain rhythm",{length:16,hits:7,rotate:2},
    {clock:"time.tick",density:"arc.density"});
  add("top","metal","Chain",{tune:-7,decay:.11,color:.37},{gate:"skip.gate",vel:"arc.level"});
  shelf("Drum return");
  add("kit","mix","Drum bus",{a:.56,b:.67,c:.3,d:0},{a:"thud.out",b:"snr.out",c:"top.out"});
  add("drumroom","echo","Stone walls",{seconds:.33,feedback:.16,wet:.08,hall:.32},{in:"kit.sum"});
  add("drums","output","Kit out",{width:1,level:.74},{left:"drumroom.left",right:"drumroom.right"});
  macro("drive","gain","Drive");
  macro("drive","tone","Tone");
  macro("drive","blend","Blend");
  macro("env","release","Let ring");

  // Lock both oscillators to a common pitch so the ring modulator produces
  // pitched sidebands even when the wavetable sweeps and the mod index rises.
  start("Experimental Laboratory",
    "A wavetable strikes a moving FM carrier. Raise Ring for metallic harmonics, then freeze a slice of the sound.",
    471722, 81, .14, .9);
  shelf("Seven against eleven");
  add("time","clock","Clock",{division:1});
  add("pulse","euclid","Five strikes",{length:11,hits:5,rotate:0},{clock:"time.tick"});
  add("dice","hold","Bar change",{depth:.5,slew:0},{clock:"time.bar"});
  add("fifths","quant","Open intervals",{root:0,scale:7},{in:"dice.out"});
  line("chime","Seven pitches","pulse.gate",[57,52,[55,.83],60,50,[64,.8],45],.6,{transpose:"fifths.out"});

  shelf("Cross modulation");
  add("walk","chaos","Wander",{rate:.16,depth:.39});
  add("bell","table","Bell table",{tune:0,scan:.28,warp:.33},{pitch:"chime.pitch",scanCV:"walk.x"});
  add("carrier","fm","FM carrier",{tune:12,ratio:2,index:.16},{pitch:"chime.pitch",indexCV:"walk.y"});
  add("ring","ring","Ring",{blend:.4},{in:"bell.out",carrier:"carrier.out"});
  add("env","env","Mallet",{attack:.006,decay:.61,sustain:.21,release:.56},{gate:"chime.gate"});
  add("amp","vca","Damping",{gain:1.89},{in:"ring.out",level:"env.out"});

  shelf("Resonator");
  add("cavity","comb","A resonator",{hz:220,feedback:.75,damp:.53,blend:.38},{in:"amp.out"});
  add("ice","freeze","Freeze",{hold:0,drift:.23,blend:.54},{in:"cavity.out"});
  add("air","echo","Vault",{seconds:.556,feedback:.48,wet:.33,hall:.72},{in:"ice.out"});
  stereo("air",1.08);
  macro("ring","blend","Ring");
  macro("bell","warp","Warp");
  macro("cavity","feedback","Resonance");
  macro("ice","hold","Freeze");

  // Two panners feed the room bus directly. Their independent rates gradually
  // change the orbit. A low stereo bed anchors the image between the fronts.
  start("Surround Studio",
    "Plucks and bells trace two paths around a still chord. Try headphones or a speaker layout, then vary the panner rates.",
    377342, 76, .05, .82);
  shelf("Flight paths");
  add("time","clock","Beacon",{division:1});
  add("east","lfo","East & west",{rate:.071,phase:0,depth:.91,wave:0});
  add("north","lfo","Front & back",{rate:.071,phase:.25,depth:.91,wave:0});
  add("arc","lfo","Counterpoint",{rate:.037,phase:.5,depth:.88,wave:0});
  add("range","slow","Approach",{rate:.023,phase:.74,depth:.13,wave:0});

  shelf("Passing left");
  line("rise","Rising notes","time.tick",[
    50,R,57,64, R,[69,.7,.72],R,62, R,57,[64,.6],R,R
  ]);
  add("harp","pluck","Harp",{decay:2.7,color:.61},{pitch:"rise.pitch",gate:"rise.gate",vel:"rise.accent"});
  add("orbit","pan","Circle",{distance:.08,level:.85},{in:"harp.out",x:"east.out",y:"north.out"});

  shelf("Passing right");
  line("fall","Answer","time.half",[R,69,R,64,[62,.64],R,57,R,[67,.78],R,62]);
  add("bell","sampler","Distant bell",{position:.03,length:.98,tune:0,mode:0},
    {pitch:"fall.pitch",gate:"fall.gate"});
  add("loop","pan","Figure eight",{distance:.16,level:.83},
    {in:"bell.out",x:"arc.out",y:"east.out",distance:"range.out"});

  shelf("Front ambience");
  add("bed","chord","Suspension",{root:38,chord:2,bloom:.63});
  add("sum","mix","Room send",{a:.67,b:.19,c:.18,d:0},{a:"bed.out",b:"harp.out",c:"bell.out"});
  add("air","echo","Balcony",{seconds:.592,feedback:.54,wet:.43,hall:.87},{in:"sum.sum"});
  stereo("air",1.2,.91);
  macro("east","rate","Circle X");
  macro("north","rate","Circle Y");
  macro("arc","rate","Bell speed");
  macro("orbit","distance","Harp distance");

  start("Empty Rack",
    "Start with a chord and a Stereo Out. Patch its audio jack to Left, press Play, then try adding a filter.",
    96032, 96, 0, .55);
  shelf("My first row");

  // --- OpenSynthRack Showpiece: Two-Key Binaural Polyphonic Nocturne ---
  // Foreboding harmonic drone oscillating between D minor/Phrygian and F minor
  // with 4.5 Hz theta binaural beats. Three polyphonic tiers trade discordant
  // call-and-response across coprime lengths (11, 13, 5/13) and asymmetric
  // Markov chapters (7, 11, 9, 13, 8, 12 bars) so it stays fresh for hours.
  start("The Undertow",
    "Binaural two-key nocturne. A foreboding drone drifts between D minor and F minor while three polyphonic voices trade discordant call-and-response phrases for hours without repeating. Headphones recommended.",
    418273, 62, .04, .82);
  shelf("Two-key pulse & tide");
  add("time","clock","Nocturne clock",{division:1});
  arrangement("Undertow arc", 3, .68, [
    // Section, bars, level, density, color, transpose, next-section weights
    ["Submerge",      7, .46,.42,.18,  0, [0,5,3,0,1,0]],
    ["Cross-current",11, .68,.66,.44,  0, [1,0,5,4,0,1]],
    ["Fracture",      9, .82,.84,.74,  3, [0,2,0,5,4,1]],
    ["Abyssal bell", 13, .58,.54,.32, -2, [3,2,1,0,5,3]],
    ["Counter-key",   8, .88,.90,.86,  3, [0,1,3,2,0,5]],
    ["Still water",  12, .34,.30,.10,  0, [6,4,0,2,0,0]]
  ]);
  add("keyTide","slow","Key drift",{rate:.0117,depth:.92,phase:.08,wave:0});
  add("breath","slow","Deep breath",{rate:.0068,depth:.85,phase:.37,wave:0});
  add("drift","chaos","Restless dark",{rate:.064,depth:.62});
  add("dread","state","Dread state",{source:0,amount:.38,curve:1,glide:1.8,threshold:.62,sync:0});
  add("morphBlend","cvmix","Key morph mix",{a:.72,b:.45,c:.35,d:0,offset:.1},
    {a:"keyTide.out",b:"arc.color",c:"dread.out"});
  add("toneBlend","cvmix","Tone motion",{a:.65,b:.48,c:.55,d:0,offset:-.15},
    {a:"breath.out",b:"drift.x",c:"dread.out"});

  shelf("Binaural two-key drone");
  add("drone","harmony","Two-key drone",{rootA:38,rootB:41,voicing:1,morph:.25,binaural:4.5,bloom:.56},
    {morphCV:"morphBlend.out",swell:"breath.out"});
  add("ladL","ladder","Left dark filter",{cutoff:440,res:.34,drive:.42,depth:1.35},
    {in:"drone.left",cv:"toneBlend.out"});
  add("ladR","ladder","Right dark filter",{cutoff:470,res:.31,drive:.38,depth:1.25},
    {in:"drone.right",cv:"toneBlend.out"});
  add("warmL","tube","Left tube",{warmth:.54,bias:.42,tone:.52,blend:.85},{in:"ladL.out"});
  add("warmR","tube","Right tube",{warmth:.54,bias:.42,tone:.52,blend:.85},{in:"ladR.out"});
  add("droneOut","output","Binaural bed",{level:.74,width:1.08},{left:"warmL.out",right:"warmR.out"});

  shelf("Tier 1 · Low call (D Phrygian)");
  add("split","prob","Call / Response",{chance:.52},{clock:"time.half",density:"arc.density"});
  line("callSeq","Low call (11)","split.gate",[
    50,R,51,[57,.78,.72], R,53,[56,.62,.68], R,48,[51,.55,.6], R
  ],.72,{density:"arc.density"},.28);
  add("callVoice","table","Dark reed",{tune:0,scan:.38,warp:.24},{pitch:"callSeq.pitch",scanCV:"drift.y"});
  add("callEnv","env","Slow bow",{attack:.14,decay:1.2,sustain:.45,release:2.8},{gate:"callSeq.gate"});
  add("callFlt","ladder","Call filter",{cutoff:680,res:.42,drive:.34,depth:1.4},
    {in:"callVoice.out",env:"callEnv.out",cv:"arc.color"});
  add("callAmp","vca","Call level",{gain:.92},{in:"callFlt.out",level:"callEnv.out"});

  shelf("Tier 2 · Mid answer (F minor discord)");
  line("ansSeq","Answer (13)","split.skip",[
    65,R,[68,.84,.74],63, R,[72,.68,.82],R,67, [64,.52,.65],R,60,[68,.72,.6], R
  ],.58,{density:"arc.density"},.35);
  add("ansHarp","pluck","Glass harp",{tune:0,decay:3.4,color:.44},
    {pitch:"ansSeq.pitch",gate:"ansSeq.gate",vel:"ansSeq.accent"});
  add("ansBell","fm","Shadow chime",{tune:0,ratio:2.71,index:.24},{pitch:"ansSeq.pitch",indexCV:"drift.out"});
  add("ansEnv","env","Chime tail",{attack:.012,decay:.9,sustain:.12,release:2.1},{gate:"ansSeq.gate"});
  add("ansAmp","vca","Chime level",{gain:.62},{in:"ansBell.out",level:"ansEnv.out"});

  shelf("Tier 3 · Borrowed-key ghost & space");
  add("ghostPulse","euclid","Ghost pulse (5/13)",{length:13,hits:5,rotate:3},
    {clock:"time.half",density:"arc.density"});
  add("ghostRev","sampler","Reversed bell",{tune:12,position:.04,length:.82,mode:2},
    {pitch:"drone.key",gate:"ghostPulse.gate"});
  add("ghostChop","chop","Ghost dropouts",{drop:.42,pattern:0,gate:.62,edge:.018,blend:.86},
    {in:"ghostRev.out",clock:"time.tick",cv:"dread.out"});
  add("voiceMix","mix","Polyphonic mix",{a:.68,b:.78,c:.42,d:.56},
    {a:"callAmp.out",b:"ansHarp.out",c:"ansAmp.out",d:"ghostChop.out"});
  add("shim","shimmer","Upper halo",{lift:.44,decay:.64,tone:.42,blend:.26},{in:"voiceMix.sum",cv:"arc.color"});
  add("vault","echo","Stone cavern",{seconds:.725,feedback:.54,wet:.36,hall:.88},{in:"shim.out"});
  stereo("vault",1.18,.86);

  macro("drone","binaural","Binaural Hz");
  macro("drone","morph","Key A ↔ B");
  macro("dread","amount","Dread / Tension");
  macro("split","chance","Call ↔ Answer");
  macro("ghostChop","drop","Ghost dropouts");
  macro("vault","hall","Cavern");
  return bank;
}
