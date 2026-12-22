// One effect per lesson. Each comparison bypasses only that effect.
function effectStudies({start,shelf,add,line,macro,finish}) {
  const R = null;
  function clock(division) {
    shelf('Rhythm');
    add('time','clock','Clock',{division});
  }
  function notes(name,score,gate,division=1) {
    clock(division);
    line('notes',name,'time.tick',score,gate);
  }
  function env(attack,decay,sustain,release) {
    add('env','env','Envelope',{attack,decay,sustain,release},{gate:'notes.gate'});
  }
  function level(source,gain) {
    add('amp','vca','Note level',{gain},{in:source,level:'env.out'});
  }
  function fx(type,name,params,inputs,controls,stereo=false) {
    shelf(name);
    add('fx',type,name,params,inputs);
    add('out','output','Speakers',{level:.9},stereo ? {left:'fx.left',right:'fx.right'} : {left:'fx.out'});
    for(const [key,label] of controls) macro('fx',key,label);
  }

  start(23,'Rubber bass',107,.13,.74);
  notes('Bass riff',[38,R,38,50, R,45,R,41, 38,38,R,53, 48,R,45,R],.62,2);
  shelf('Bass');
  add('saw','osc','Sawtooth',{wave:2,color:.97},{pitch:'notes.pitch'});
  env(.006,.134,.24,.128);
  level('saw.out',1.22);
  fx('filter','Resonant filter',{cutoff:208,q:2.05,depth:1,mode:0},
    {in:'amp.out',env:'env.out'},[['cutoff','Cutoff'],['q','Resonance']]);
  finish({
    listen:'Each bass note starts with a bright vowel and closes down to a low hum.',
    why:'A sawtooth has plenty of bright overtones. The envelope opens the amplifier and lifts the low-pass cutoff two octaves at the same time. As it falls, the filter takes the highs away. Resonance gives that moving edge a little whistle, so even repeated notes seem to speak.',
    term:['Cutoff','The frequency where a filter starts to turn part of the sound down. A low-pass filter softens the highs.'],
    wire:['env.out','fx.env','This second copy of the volume envelope gives every bass hit its own sweep.'],
    try:['fx','bypass',true,'Bypass the filter. The same rhythm now buzzes right through each note.']
  });

  start(24,'Parallel fifths',94,.04,.62);
  notes('Power riff',[40,40,R,47, 50,47,43,40, R,40,52,R, 50,45,43,R],.71);
  shelf('Two strings');
  add('root','osc','Low E',{wave:1,color:.61},{pitch:'notes.pitch'});
  add('fifth','osc','Fifth above',{wave:1,tune:7,color:.45},{pitch:'notes.pitch'});
  add('pick','mix','Pickup',{a:.84,b:.67,c:0,d:0},{a:'root.out',b:'fifth.out'});
  env(.004,.21,.68,.051);
  level('pick.sum',1.22);
  fx('drive','Overdrive',{gain:.72,tone:.54,trim:-4.2,blend:.95},
    {in:'amp.out'},[['gain','Gain'],['tone','Tone'],['blend','Blend']]);
  finish({
    listen:'Two low, smooth notes lock together into the growl of a power chord.',
    why:'The two oscillators stay seven semitones apart. Both push the same pedal, so their peaks run into the clipping curve together. That creates extra tones related to both strings. Tone rounds off the top edge and Trim brings the pedal back near the clean level.',
    term:['Overdrive','The grain and extra harmonics you hear when a gain stage is pushed beyond its clean range.'],
    wire:['amp.out','fx.in','The pedal receives the combined riff, so both pitches shape the distortion.'],
    try:['fx','bypass',true,'Bypass Overdrive. The growl clears and you can pick out the two softer voices.']
  });

  start(25,'Velvet teeth',119,.16,.47);
  notes('Lead line',[57,60,64,R, 67,69,67,64, 63,62,R,60, 57,R,55,52],.57);
  shelf('Lead');
  add('lead','osc','Triangle',{wave:1,color:.16},{pitch:'notes.pitch'});
  env(.008,.16,.34,.089);
  level('lead.out',1.98);
  fx('fuzz','Fuzz',{gain:.44,bias:.79,tone:.43,blend:.81},
    {in:'amp.out'},[['bias','Bias'],['tone','Tone'],['blend','Blend']]);
  finish({
    listen:'A wiry, almost brassy edge hangs on as the little blues figure dies away.',
    why:'Fuzz pushes a rounded triangle wave hard enough to flatten its peaks. Bias moves the signal off center, so one side distorts sooner than the other. Listen near the ends of the notes, where the dying signal slips back through that uneven clipping range.',
    term:['Bias','An offset that changes where the signal sits relative to the two clipping limits.'],
    wire:['amp.out','fx.in','Each note fades on its way into Fuzz, changing the amount of clipping throughout the note.'],
    try:['fx','bypass',true,'Take out Fuzz. The scratchy edge falls away and the notes taper sooner.']
  });

  start(26,'Folding fan',79,0,.41);
  notes('Arch',[48,55,60,64, 67,71,69,64, 62,59,55,52],.87);
  shelf('Pure tone');
  add('sine','osc','Sine',{wave:0,color:0},{pitch:'notes.pitch'});
  env(.096,.25,.27,.26);
  add('foldCV','atten','Fold depth',{amount:.68,offset:0},{in:'env.out'});
  fx('folder','Wavefolder',{fold:.17,bias:.13,blend:.89},
    {in:'sine.out',cv:'foldCV.out'},[['fold','Fold'],['bias','Bias'],['blend','Blend']]);
  finish({
    listen:'A flute-like tone blooms into a bright rasp and curls back on each step of the arpeggio.',
    why:'The oscillator starts with just one frequency. The wavefolder bends its peaks back on themselves, adding overtones. Each gate starts a slow rise in folding, then lets it fall away. The attenuverter sets how far the envelope moves the fold amount.',
    term:['Wavefolding','Turning the peaks of a wave inward as they cross a threshold, making new bends and new harmonics.'],
    wire:['foldCV.out','fx.cv','This scaled envelope makes the tone open up and close down once per note.'],
    try:['fx','bypass',true,'Bypass the folder. The line becomes a steady, bare sine with no raspy swell.']
  });

  start(27,'Twin bells',88,.03,.77);
  notes('Bell scale',[62,R,69,74, 72,69,R,65, 67,69,76,R, 74,69,65,R],.62);
  shelf('Bell');
  add('glass','osc','Bell tone',{wave:0,color:.12},{pitch:'notes.pitch'});
  env(.003,.39,.19,.41);
  level('glass.out',1.38);
  fx('ring','Ring modulator',{hz:146.83,blend:.94},
    {in:'amp.out'},[['hz','Carrier'],['blend','Blend']]);
  finish({
    listen:'Listen for a low answering pitch under the bell. Its distance from the melody keeps changing.',
    why:'The ring modulator multiplies each note by a steady D below the melody. That makes one tone at the sum of the frequencies and another at their difference. The tune moves while that D stays put, so a consonant chime can turn metallic on the very next step.',
    term:['Carrier','The second wave that multiplies the incoming sound. This module supplies a sine when its carrier jack is empty.'],
    wire:['amp.out','fx.in','Each fading note splits into a high and low tone with the same bell-shaped decay.'],
    try:['fx','bypass',true,'Bypass the modulator. Both companion tones disappear, leaving the rounded original melody.']
  });

  start(28,'Pocket arcade',102,.21,.84);
  clock(2);
  line('down','Kick pattern','time.tick',[36,R,R,36, R,R,36,R, 36,R,36,R, R,R,R,36]);
  line('back','Snare pattern','time.tick',[R,R,R,R, 60,R,R,[60,1,.37], R,R,R,R, 60,R,[60,1,.48],R]);
  shelf('Drums');
  add('kick','kick','Kick',{color:.52,decay:.38},{gate:'down.gate'});
  add('snare','snare','Snare',{color:.74,decay:.27},{gate:'back.gate',vel:'back.accent'});
  add('hat','hat','Closed hat',{color:.69,decay:.128},{gate:'time.half'});
  add('kit','mix','Drums',{a:.8,b:.69,c:.52,d:0},{a:'kick.out',b:'snare.out',c:'hat.out'});
  fx('crush','Bit crusher',{bits:5,rate:6300,blend:.91},
    {in:'kit.sum'},[['bits','Bits'],['rate','Rate'],['blend','Blend']]);
  finish({
    listen:'The hi-hat turns grainy and the kick has a little stair-step buzz in its tail.',
    why:'The crusher rounds the whole drum mix to a small number of levels. It also holds each sample for several frames before taking another. Bits changes the steps in the fading kick. Rate changes how the fast, noisy part of each cymbal hit breaks up.',
    term:['Bit depth','How many binary digits describe one sample. Fewer bits leave fewer possible levels for a fading sound.'],
    wire:['kit.sum','fx.in','All three drums hit the same crusher, so the crackle follows the level of the whole groove.'],
    try:['fx','bypass',true,'Bypass the crusher. The hats brighten and the kick fades smoothly again.']
  });

  start(29,'Worn cassette',76,.06,.56);
  notes('Music box',[64,71,76,R, 74,71,66,69, 67,R,71,64, 62,59,64,R],.57);
  shelf('Bell');
  add('key','sampler','Bell sample',{mode:0,length:.73},{gate:'notes.gate',pitch:'notes.pitch'});
  add('flutter','lfo','Slow wear',{rate:.074,depth:.27},{});
  fx('tape','Tape',{heat:.38,wow:.84,age:.57,blend:1},
    {in:'key.out',cv:'flutter.out'},[['wow','Wow'],['heat','Heat'],['age','Age']]);
  finish({
    listen:'A little music box leans in and out of tune, as if the tape were running unevenly.',
    why:'The sampler strikes the same bell at different speeds. Tape adds a second, much smaller change in speed that keeps moving across note boundaries. That wavering stands out on sustained pitches. Heat rounds the peaks and Age softens the bright strike.',
    term:['Wow','A slow fluctuation in playback speed that makes the pitch bend up and down.'],
    wire:['flutter.out','fx.cv','This slow wave deepens the pitch bends for a few seconds, then lets the tape settle.'],
    try:['fx','bypass',true,'Bypass Tape. The bell plays in steadier tune and its attack sounds cleaner.']
  });

  start(30,'Wide windows',72,0,.56);
  notes('Harmony',[60,65,57,55, 60,64,65,55],.95,0);
  shelf('Held chords');
  add('pad','chord','Open fifths',{root:48,chord:1,bloom:.58},{cv:'notes.pitch'});
  env(.07,.41,.82,.32);
  level('pad.out',1.6);
  fx('chorus','Stereo chorus',{rate:.38,depth:.63,blend:.51},
    {in:'amp.out'},[['rate','Rate'],['depth','Depth'],['blend','Blend']],true);
  finish({
    listen:'The held fifths spread to both sides and seem to drift past each other.',
    why:'One chord enters the chorus. Each ear gets a different, slightly delayed copy beside the original. Moving those delays bends the copies just enough to suggest several players. Depth widens each pitch bend and Rate changes how often it turns around.',
    term:['Chorus','A doubling effect made by blending the original with one or more slightly detuned or moving copies.'],
    wire:['fx.right','out.right','The right speaker gets its own moving delay, giving the chord width against the left speaker.'],
    try:['fx','bypass',true,'Bypass Stereo chorus. The chord gathers back into the center, with only its own gentle beating left.']
  });

  start(31,'Turning reeds',96,.11,.72);
  notes('Reed dance',[50,57,60,62, R,60,57,55, 53,57,58,R, 60,57,55,53],.86);
  shelf('Reed');
  add('reed','table','Bright reed',{scan:.64,warp:.16},{pitch:'notes.pitch'});
  env(.016,.12,.63,.18);
  level('reed.out',1.32);
  fx('phaser','Phaser',{rate:.36,depth:.86,feedback:.61,blend:.51},
    {in:'amp.out'},[['rate','Rate'],['feedback','Feedback'],['blend','Blend']]);
  finish({
    listen:'A hollow swish travels up and down through the reed melody, even across its rests.',
    why:'The phaser shifts different frequencies by different amounts in time. When the shifted sound meets the original, some bands cancel. The moving gaps bring out a different part of the reed on each beat. Near half Blend the two paths can cancel most deeply.',
    term:['Notch','A narrow dip in the frequency balance. Moving notches give a phaser its sweeping sound.'],
    wire:['amp.out','fx.in','The same sweep keeps moving while successive reed notes pass through it.'],
    try:['fx','bypass',true,'Bypass Phaser. The hollow motion stops and the bright reed stays in focus.']
  });

  start(32,'Wire harp',104,.09,.96);
  notes('String lengths',[48,55,58,60, R,63,62,58, 55,53,51,50, 48,R,43,46],.58);
  shelf('Excitation');
  add('air','noise','Air burst',{color:.32,level:.94});
  env(.003,.225,.26,.081);
  level('air.out',1.94);
  fx('comb','Comb resonator',{hz:261.63,feedback:.94,damp:.12,blend:.97},
    {in:'amp.out',cv:'notes.pitch'},[['feedback','Feedback'],['damp','Damping'],['blend','Blend']]);
  finish({
    listen:'Short bursts of air turn into a little descending tune with the twang of a wire.',
    why:'The starting sound is noise. A very short echo sends each burst around a loop, reinforcing frequencies that fit its length. The note row changes that length, making a melody from the ringing. Feedback lets the wire ring longer and damping softens the high end.',
    term:['Comb filter','A short delay that reinforces evenly spaced frequencies, giving a row of peaks like the teeth of a comb.'],
    wire:['notes.pitch','fx.cv','The pitch cable tunes the resonator itself. The noise source has no pitch input.'],
    try:['fx','bypass',true,'Bypass the resonator. The melody vanishes and the airy rhythm stays behind.']
  });

  start(33,'Skipping stones',120,0,.86);
  notes('River notes',[57,R,64,R, R,69,R,R, 67,R,62,R, 60,R,55,R],.46);
  shelf('Plucks');
  add('harp','pluck','Short harp',{decay:1.28,color:.61},{pitch:'notes.pitch',gate:'notes.gate'});
  add('lift','vca','Harp level',{bias:1,gain:1.35},{in:'harp.out'});
  fx('echo','Echo + hall',{seconds:.375,feedback:.64,wet:.4,hall:0},
    {in:'lift.out'},[['seconds','Time'],['feedback','Feedback'],['wet','Echo']],true);
  finish({
    listen:'The plucks skip from left to right, dropping extra notes into the gaps in the rhythm.',
    why:'At 120 beats per minute each eighth note lasts 0.25 seconds. The first echo arrives after 0.375 seconds, halfway between two steps. Each repeat crosses to the opposite speaker. The hall is turned down so the spaces between bounces stay easy to hear.',
    term:['Dotted eighth','An eighth note plus half its length. Repeating at this interval puts some echoes off the beat.'],
    wire:['fx.left','out.left','The first bounce lands mostly on the left. Its quieter reply crosses to the right.'],
    try:['fx','bypass',true,'Bypass the delay. The extra rhythm drops away and the plucks return to the center.']
  });

  start(34,'Octave lanterns',68,0,.46);
  notes('Lanterns',[50,57,R,62, 65,R,60,57, 53,60,R,64, 67,R,62,57],.47);
  shelf('Chimes');
  add('chime','fm','Soft mallet',{ratio:2,index:.19},{pitch:'notes.pitch'});
  env(.022,.68,.16,.52);
  level('chime.out',1.43);
  fx('shimmer','Shimmer reverb',{lift:.93,decay:.79,tone:.65,blend:.63},
    {in:'amp.out'},[['lift','Lift'],['decay','Decay'],['blend','Blend']],true);
  finish({
    listen:'A higher, softer voice hangs in the room after each mallet strike.',
    why:'The effect reads a short piece of the sound at twice its original speed. That puts a copy an octave higher. The reverb spreads those lifted notes out over time, so the rests reveal a faint chord built from pitches you heard a moment ago.',
    term:['Octave','The pitch interval you hear when the frequency doubles. The note keeps its name in a higher register.'],
    wire:['amp.out','fx.in','The short mallet notes feed the long room, leaving the lifted sound exposed between strikes.'],
    try:['fx','bypass',true,'Bypass Shimmer reverb. The high trail clears, leaving distinct, short mallet notes.']
  });

  start(35,'A note in amber',83,0,.85);
  // Let the previous pluck die out before the freeze samples a fresh downbeat.
  notes('Picked figure',[52,59,64,R, 66,67,R,R, 48,55,60,R, 62,64,R,R],.43);
  line('pedal','Hold each bar','time.bar',[60],.91);
  shelf('String');
  add('pluck','pluck','Bright string',{decay:.68,color:.78},{pitch:'notes.pitch',gate:'notes.gate'});
  add('lift','vca','String level',{gain:1.46,bias:1},{in:'pluck.out'});
  fx('freeze','Spectral freeze',{hold:0,drift:.26,blend:.62},
    {in:'lift.out',gate:'pedal.gate'},[['drift','Drift'],['blend','Blend']]);
  finish({
    listen:'A single pitch floats under the moving string part, then lifts just before the next bar.',
    why:'A separate one-step row holds a gate high for most of each bar. As that gate rises, Spectral freeze picks out strong frequencies in the string and sustains them. Blend leaves some of the moving melody audible against that held pitch. The low gate lets it go.',
    term:['Spectrum','The collection of frequencies in a sound and the strength of each one. Freeze can sustain up to 24 of its strongest peaks.'],
    wire:['pedal.gate','fx.gate','This long gate holds the captured sound across several much shorter plucks.'],
    try:['fx','bypass',true,'Bypass the freeze. Each pluck fades on its own with no sustained voice underneath.']
  });
}
