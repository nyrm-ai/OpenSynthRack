// Each factory patch is an ordinary, editable v1 graph.
const Patches = (() => {
  const cables = [
    ['time.tick','seqa.clock'], ['time.tick','seqb.clock'],
    ['seqa.pitch','osca.pitch'], ['seqa.gate','enva.gate'],
    ['seqb.pitch','oscb.pitch'], ['seqb.gate','envb.gate'],
    ['enva.out','ampa.level'], ['envb.out','ampb.level'],
    ['osca.out','tone.in'], ['time.wave','tone.cv'], ['enva.out','tone.env'],
    ['tone.out','ampa.in'], ['ampa.out','drive.in'], ['drive.out','mix.a'],
    ['oscb.out','ampb.in'], ['ampb.out','mix.b'], ['time.tide','bed.cv'],
    ['bed.out','mix.bed'], ['mix.out','space.in'], ['space.out','out.in']
  ];
  const defaults={
    bpm:64,rate:.022,division:1,lena:16,lenb:13,gatea:.83,gateb:.52,
    wavea:5,tunea:0,colora:.47,waveb:4,tuneb:0,colorb:.61,
    attacka:.19,decaya:.56,sustaina:.64,releasea:2.42,
    attackb:.034,decayb:.62,sustainb:.45,releaseb:2.85,
    cutoff:420,q:.79,depth:1.04,root:38,chord:0,bloom:.59,
    pedal:0,gain:.46,tone:.46,blend:.67,trim:-3,
    mixa:.56,mixb:.40,mixc:.66,seconds:.703,feedback:.53,wet:.37,hall:.9,
    master:.59,wander:.51
  };
  const row = s=>s.split(' ').map(n=>n==='.'?null:Number(n));
  function patch(name,description,a,b,knobs={},redirect={}) {
    return Stillwell.validate({name,description,version:1,steps:{a:row(a),b:row(b)},
      knobs:{...defaults,...knobs}, cables:cables.map(([s,d])=>[redirect[d]||s,d])}).patch;
  }
  return [
    patch('The Second Lift','A slow D minor descent. Glass notes surface above a breathing chord, then drift out of phase.',
      '50 . . . . . 45 . . . 48 . . . . .',
      '. . 64 . . 62 . . . . 57 . . . . .'),
    patch('Switchyard','Clipped bass and a skipping eleven-step reply. Open the low-pass filter for a sharper pulse.',
      '45 . . 45 . 52 . 43 45 . 48 . . 52 . 43',
      '. 64 . . 57 . 59 . . 62 . . . . . .',
      {bpm:112,division:2,lenb:11,gatea:.56,gateb:.38,rate:.081,
       wavea:2,colora:.41,waveb:5,colorb:.54,attacka:.006,decaya:.093,sustaina:.34,releasea:.098,
       attackb:.005,decayb:.137,sustainb:.24,releaseb:.235,cutoff:310,q:1.45,depth:1.1,
       root:45,chord:2,bloom:.34,mixa:.78,mixb:.49,mixc:.23,
       seconds:.201,wet:.24,feedback:.37,hall:.38,master:.55,wander:.38}),
    patch('Red Relay','A low E riff pushed through a hot pedal. Switch to Bypass to hear how much edge the drive adds.',
      '40 . 40 . . 43 . 45 . . 40 . 50 . 47 .',
      '. . . 59 . . . . 64 . . . 62 . . .',
      {bpm:88,division:2,lenb:15,gatea:.76,gateb:.56,rate:.117,wavea:2,colora:.22,waveb:4,colorb:.65,
       attacka:.007,decaya:.145,sustaina:.50,releasea:.128,attackb:.011,decayb:.15,sustainb:.34,releaseb:.61,
       cutoff:190,q:1.18,depth:.75,pedal:1,gain:.92,tone:.68,blend:.98,trim:-8.5,
       root:40,chord:1,bloom:.49,mixa:.71,mixb:.34,mixc:.29,
       seconds:.114,wet:.18,feedback:.25,hall:.43,master:.52,wander:.24}),
    patch('After the Rain','A suspended, sunlit ostinato. The lower line advances at half speed under gently chiming thirds.',
      '48 . 55 . 52 . . 55 . 50 . . 48 . . .',
      '67 . 72 . . 76 . . 74 . 67 . . 64 . .',
      {bpm:78,lenb:15,lena:12,gatea:.62,gateb:.36,rate:.033,wavea:1,colora:.6,waveb:4,colorb:.42,
       attacka:.042,decaya:.46,sustaina:.58,releasea:1.5,attackb:.009,decayb:.35,sustainb:.33,releaseb:1.73,
       cutoff:760,q:.72,depth:.58,root:48,chord:3,bloom:.51,mixa:.54,mixb:.34,mixc:.48,
       seconds:.577,wet:.28,feedback:.44,hall:.74,master:.59,wander:.45},{'seqa.clock':'time.half'})
  ];
})();
