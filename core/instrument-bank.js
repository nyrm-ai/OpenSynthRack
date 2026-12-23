// Shared by the studio and CLI. Every sound is an editable v2 sub-rack.
'use strict';
function instrumentBank(Project,Library){
  const stock=[];
  const phrases={
    dance:[[62,.5],[69,.25],[72,.25],[74,.5],[72,.25],[69,.25],[67,.5],[65,.5],[64,.75],[60,.25],
      [62,.75],[65,.25],[69,.5],[67,.25],[65,.25],[64,.5],[60,.5],[62,1]],
    pluck:[[50,.5],[57,.25],[62,.25],[65,.5],[69,.25],[64,.25],[62,.25],[57,.25],[60,.5],[64,.5],[67,.5],
      [53,.5],[60,.5],[65,.25],[67,.25],[72,.5],[69,.5],[64,.5],[62,1]],
    bass:[[38,.75],[45,.25],[50,.25],[null,.25],[48,.5],[45,.25],[43,.5],[41,.25],[38,.75],[36,.25],
      [34,.5],[41,.25],[46,.25],[48,.75],[45,.25],[40,.5],[41,.25],[43,.25],[37,.5],[33,.5]],
    bow:[[55,1],[62,1.5],[60,.5],[58,1],[57,2],[53,.75],[55,.25],[57,1]],
    bells:[[74,1.5],[81,.5],[79,.75],[76,.25],[72,1],[77,.75],[74,.25],[69,1.5],[72,.5],[74,1]],
    choir:[[[50,57,65],3],[[48,55,64],1],[[46,53,62],2],[[45,52,61],2],
      [[50,57,65],3],[[53,60,67],1],[[55,62,69],2],[[50,57,64],2]],
    drums:[[60,.5],[60,.25],[60,.25],[60,.75],[60,.25],[60,.5],[60,.25],[60,.25],[60,.25],[60,.25],[60,.5]],
    scale:[60,62,63,65,67,69,70,72].map(n=>[n,.5]),long:[[60,4],[67,4]]
  };
  const node=(id,type,name,params,inputs)=>({id,type,name,params,inputs});
  const out=(id,type,name,params,source)=>node(id,type,name,params,{in:source});
  const sum=(a,b,first,second,c,third=0)=>node('mix','mix','Balance',{a:first,b:second,c:third},{a,b,...(c?{c}:{})});
  const tape=(src,wear,wow)=>out('tape','tapeDeck','Tape head',{wear,wow,blend:.84},src);
  const room=(src,hall,wet=.04,seconds=.31)=>out('room','echo','Room',{hall,wet,seconds,feedback:.22},src);
  const shine=(src,depth,blend)=>out('cho','chorus','Double',{depth,blend,rate:.27},src);
  const warmth=(src,amount,tone)=>out('tube','tube','Valve',{warmth:amount,tone,bias:.3,blend:.71},src);
  const hit=(attack,decay,sustain,release)=>node('env','env','Shape',{attack,decay,sustain,release});
  const gate=(src,gain=1)=>node('amp','vca','Key gate',{gain},{in:src,level:'env.out'});
  const string=(id,name,decay,color,tune=0)=>node(id,'pluck',name,{decay,color,tune});
  const voice=(id,type,name,color,tail,touch,tune=0)=>node(id,type,name,{color,tail,touch,tune});
  function sound(name,family,role,tags,range,phrase,level,articulation,description,parts,pins,ensemble=false){
    const id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    const modules=parts.map(({inputs,...m})=>m);
    const cables=parts.flatMap(m=>Object.entries(m.inputs||{}).map(([pin,src])=>[src,m.id+'.'+pin]));
    const macros=Object.entries(pins).map(([target,name])=>{const [id,key]=target.split('.');return {id,key,name}});
    const instrument={version:1,id,kind:ensemble?'ensemble':'instrument',family,role,tags:tags.split(' '),range,
      phrase,level,articulation,description,author:'OpenSynthRack · Original synthesis'};
    stock.push(Project.bundle({version:2,kind:'subrack',name,modules,cables,macros,instrument},Library));
  }

  sound('Village Hurdy Gurdy','Strings','lead','bowed warm acoustic medieval wheel hurdy-gurdy',[50,79],'dance',.89,
    'Play notes in D over the fixed wheel drone.','Push the crank to bring a rough, rattling edge out of the held fifth.',[
      voice('fiddle','bowed','Wheel fiddle',.85,.45,.85),
      node('home','atten','Drone key',{offset:0}),
      node('reed','osc','Dog bridge',{wave:5,color:.62,tune:-10},{pitch:'home.out'}),
      node('fifth','osc','Open fifth',{wave:2,color:.79,tune:-3},{pitch:'home.out'}),
      node('wheel','lfo','Crank',{rate:3.2,wave:1,depth:.17}),
      node('dog','vca','Bridge rattle',{gain:1.21,bias:.27},{in:'reed.out',level:'wheel.out'}),
      sum('fiddle.out','dog.out',.89,.63,'fifth.out',.14),
      out('box','body','Pearwood',{root:50,ring:.64,color:.52,blend:.25},'mix.sum'),room('box.out',.17)
    ],{'wheel.rate':'Crank','mix.b':'Rattle','mix.c':'Open fifth','fiddle.touch':'Pressure','box.blend':'Wood'});
  sound('Double Quill','Keys','lead','harpsichord bright acoustic baroque plucked',[43,84],'pluck',.76,
    'Play broken chords and short runs.','A sharp octave string snaps above the lower one. Try the upper manual alone.',[
      string('low','Long string',2.8,.87),string('high','Short string',1.62,.99,12),
      voice('key','piano','Key noise',.79,.41,.87),
      sum('low.out','high.out',.54,.46,'key.out',.61),
      out('box','sympathy','Open courses',{root:50,ring:1.21,color:.73,blend:.21},'mix.sum'),room('box.out',.24)
    ],{'mix.b':'Upper manual','mix.c':'Key noise','low.decay':'Release','box.blend':'Resonance'});
  sound('Limewood Lute','Strings','lead','lute acoustic medieval plucked soft warm',[43,74],'pluck',.82,
    'Pick one note at a time, varying the accent.','Two courses ring together with a hollow glow around D.',[
      string('first','Gut',1.8,.38),string('pair','Companion',1.36,.63),
      sum('first.out','pair.out',.62,.32),
      out('box','body','Limewood',{root:50,ring:1.4,color:.35,blend:.32},'mix.sum'),
      shine('box.out',.13,.23)
    ],{'first.color':'Plectrum','first.decay':'Ring','mix.b':'Second course','box.blend':'Wood'});
  sound('Cedar Viola','Strings','lead','viola acoustic bowed warm chamber',[48,79],'bow',.92,
    'Give the bow at least half a beat.','A dark string with a lightly singing body. Raise pressure for grit and tremolo.',[
      voice('bow','bowed','Viola',.38,1.1,.57),
      out('box','body','Cedar',{root:48,ring:1.66,color:.42,blend:.26},'bow.out'),room('box.out',.32)
    ],{'bow.touch':'Pressure','bow.color':'Rosin','bow.tail':'Lift','box.blend':'Wood'});
  sound('Winter Consort','Strings','pad','ensemble strings cello chamber acoustic bowed warm',[48,75],'choir',.58,
    'Hold three-note chords and listen for the low octave.','Independent bow banks trail each other through a shared hall. Turn up the choir for a third layer.',[
      voice('viola','bowed','Upper desk',.54,1.93,.41),
      voice('cello','bowed','Lower desk',.34,2.7,.73,-12),
      voice('alto','choir','Alto voices',.32,3.6,.28),
      sum('viola.out','cello.out',.65,.42,'alto.out',.27),room('mix.sum',.54,.08,.45)
    ],{'mix.a':'Violas','mix.b':'Cellos','mix.c':'Altos','room.hall':'Hall'},true);
  sound('Boxwood Recorder','Woodwinds','lead','flute recorder acoustic medieval breath hollow',[60,88],'dance',.74,
    'Separate runs with little breaths.','An airy wooden pipe with a distant reply. Bring the tongue forward for a dry chiff.',[
      voice('pipe','breath','Recorder',.59,.42,.66),
      voice('tip','piano','Tongue',.27,.13,.49),
      sum('pipe.out','tip.out',.96,.13),room('mix.sum',.25,.14,.29)
    ],{'pipe.touch':'Air','tip.touch':'Tongue','pipe.color':'Hollow','room.wet':'Reply'});
  sound('Bellows Organ','Keys','pad','organ pipe church baroque layered',[43,81],'choir',.57,
    'Hold chords and change stops as they sound.','A flute stop and a high pipe share an octave-down reed. The room supplies the release.',[
      voice('pipe','breath','Flute stop',.27,.46,.04),
      voice('reed','bowed','Reed stop',.51,.61,.16,-12),
      voice('top','breath','Four foot',.54,.38,.07,12),
      sum('pipe.out','reed.out',.63,.52,'top.out',.28),room('mix.sum',.61,.06,.33)
    ],{'mix.a':'Flute','mix.b':'Reed','mix.c':'Four foot','room.hall':'Nave'},true);
  sound('Gable Choir','Voices','pad','choir choral vowel warm voices slow',[43,72],'choir',.66,
    'Leave two beats for vowels to open.','A close row of singers. Slide the vowel and listen to each new syllable in the next chord.',[
      voice('voice','choir','Singers',.32,2.65,.52),
      shine('voice.out',.34,.31),room('cho.out',.64,.11,.52)
    ],{'voice.color':'Vowel','voice.touch':'Mouth','voice.tail':'Breath','room.hall':'Vault'});
  sound('Walkabout','Bass','bass','upright bass acoustic plucked warm woody',[29,55],'bass',.87,
    'Use short accented pickups.','A low gut string with a hammer-soft attack. Bring up the floorboard to feel each step.',[
      string('gut','Gut string',1.15,.32),
      voice('finger','piano','Fingerboard',.22,.7,.24),
      sum('gut.out','finger.out',.71,.44),
      out('body','body','Floorboard',{root:38,ring:.75,color:.23,blend:.25},'mix.sum'),warmth('body.out',.22,.44)
    ],{'gut.decay':'Sustain','gut.color':'Finger','mix.b':'Knock','body.blend':'Floorboard'});
  sound('Oil Slick','Bass','bass','electronic elastic synth funk dark bass squelch',[28,56],'bass',.67,
    'Let adjacent pitches overlap the filter tail.','A resonant low-pass sweeps down over a square bass. Listen for the bounce on short notes.',[
      node('reed','osc','Pulse',{wave:3,color:.54}),node('sub','osc','Round',{wave:0,color:.16}),
      sum('reed.out','sub.out',.83,.32),hit(.009,.19,.26,.081),
      node('lad','ladder','Spring',{cutoff:178,res:.46,drive:.47,depth:3.6},{in:'mix.sum',env:'env.out'}),
      gate('lad.out',1.65),warmth('amp.out',.36,.53)
    ],{'lad.cutoff':'Throat','lad.res':'Squawk','env.decay':'Bounce','mix.b':'Round'});
  sound('Tin Whistle FM','Synthesizers','lead','fm bright glass syncopated electronic',[55,86],'dance',.6,
    'Use staccato gates for a chirp.','A metallic chirp opens into a much purer whistle as the modulation falls away.',[
      hit(.007,.105,.29,.156),
      node('bend','atten','Bite',{amount:.42},{in:'env.out'}),
      node('reed','fm','Whistle',{ratio:3,index:.08},{indexCV:'bend.out'}),
      gate('reed.out'),room('amp.out',.17,.27,.34)
    ],{'reed.index':'Edge','bend.amount':'Bite','env.decay':'Chirp','room.wet':'Echo'});
  sound('Signal Fire','Synthesizers','lead','analog lead bright thick brass dance',[45,82],'dance',.62,
    'Hold one key, then try a fast call.','A small brass section of shifting saws. The filter settles as the player runs out of air.',[
      node('saws','supersaw','Unison',{spread:.27,body:.36}),hit(.033,.33,.61,.21),
      node('cut','filter','Mouth',{cutoff:896,q:1.32,depth:2.37},{in:'saws.out',env:'env.out'}),
      gate('cut.out',1.32),room('amp.out',.24,.17,.27)
    ],{'saws.spread':'Detuning','cut.cutoff':'Brilliance','env.attack':'Breath','room.hall':'Distance'});
  sound('Sea Glass','Percussion','bells','glass bells bright inharmonic fm',[57,92],'bells',.74,
    'Strike one glass and leave a long gap.','An uneven FM ratio rings into a glass bowl. The double bounce picks out a second rhythm.',[
      node('glass','fm','Glass',{ratio:2.71,index:.18}),hit(.004,.52,.09,1.32),
      gate('glass.out'),
      out('rim','modal','Bowl',{root:74,ring:2.19,color:.82,blend:.21},'amp.out'),
      room('rim.out',.4,.24,.27)
    ],{'glass.index':'Strike','rim.blend':'Bowl','env.release':'Tail','room.wet':'Bounce'});
  sound('Foundry Noon','Percussion','bells','bells bronze metal industrial dark',[47,81],'bells',.59,
    'Leave a beat between strokes.','A low steel plate hides behind a pitched hammer. Turn up bronze until the note almost disappears.',[
      node('plate','metal','Plate',{tune:-16,decay:2.49,color:.52}),
      voice('strike','piano','Hammer',.72,4.58,.94,-12),
      sum('plate.out','strike.out',.52,.57),
      out('bowl','modal','Casting',{root:50,ring:3.8,blend:.25,color:.66},'mix.sum'),room('bowl.out',.49)
    ],{'mix.a':'Bronze','plate.decay':'Ring','strike.touch':'Hammer','room.hall':'Tower'});
  sound('Brushwire','Percussion','drums','hats ticks percussion dance bright',[55,67],'drums',.89,
    'Use accents and rests.','A tight hat and a short, dry snare. Vary how much of the wire comes through.',[
      node('brim','hat','Hat',{decay:.083,color:.77}),
      node('snare','snare','Wire',{tune:7,decay:.08,color:.89}),
      sum('brim.out','snare.out',.94,.21),
      room('mix.sum',.11,.13,.187)
    ],{'brim.decay':'Open','brim.color':'Brass','mix.b':'Wire','room.wet':'Shuffle'});
  sound('Carry Drum','Percussion','drums','kick tom round deep drum dance',[50,67],'drums',.55,
    'Accent the start of each group.','A kick supplies the weight under a taut second skin. Turn the tube up for a hard edge.',[
      node('skin','tom','Skin',{tune:-3,color:.48,decay:.46}),
      node('thump','kick','Thump',{tune:-2,color:.42,decay:.31}),
      sum('skin.out','thump.out',.55,.63),warmth('mix.sum',.44,.46)
    ],{'mix.a':'Skin','mix.b':'Thump','skin.decay':'Shell','tube.warmth':'Drive'});
  sound('Film of Snow','Experimental','pad','choir tape cinematic soft evolving',[46,75],'choir',.7,
    'Sustain open chords and listen for a voice above them.','A tape choir smears onto a shifting octave halo. Try a high register and a short hold.',[
      voice('voice','choir','Whisper',.72,3.8,.84),
      tape('voice.out',.39,.6),
      out('mist','shimmer','Halo',{decay:.54,lift:.54,tone:.43,blend:.35},'tape.out')
    ],{'voice.color':'Vowel','tape.wow':'Flutter','mist.lift':'Octave','mist.blend':'Halo'});
  sound('The Clock Keeps Singing','Experimental','keys','piano tape dreamy acoustic mechanical',[43,83],'pluck',.72,
    'Try a slow run with plenty of space.','A music box turns unevenly. Behind the winding key, a choir hangs on to every note.',[
      voice('box','piano','Key',.67,2.19,.86),
      voice('choir','choir','Lost voices',.41,3.25,.54),
      sum('box.out','choir.out',.78,.55),tape('mix.sum',.35,.47)
    ],{'box.touch':'Tin','mix.b':'Voices','tape.wow':'Winding key','tape.wear':'Age'},true);


  sound('Slide Rule','Bass','bass','fretless funk sliding warm synth bass',[28,58],'bass',.52,
    'Play single notes with a short gap.','The finger slides into the next pitch while a quick, bright attack gives away the new note.',[
      node('reach','hold','Finger',{slew:.028}),
      node('skin','fm','Neck',{ratio:2,index:.075},{pitch:'reach.out',indexCV:'click.out'}),
      node('click','atten','Nail',{amount:.31},{in:'env.out'}),
      hit(.015,.19,.39,.14),gate('skin.out',1.28),warmth('amp.out',.34,.42)
    ],{'reach.slew':'Glide','click.amount':'Nail','env.decay':'Pluck','tube.warmth':'Belly'});
  sound('Signal from the Well','Experimental','lead','glass radio clockwork metallic synthetic wavetable',[38,76],'dance',.82,
    'Give short notes room to turn over.','A slow dial scans different harmonics while a steel bowl catches a few of them and sends them back.',[
      node('dial','lfo','Dial',{wave:0,rate:.23,depth:.39}),
      node('radio','table','Receiver',{scan:.5,warp:.47},{scanCV:'dial.out'}),
      hit(.005,.21,.2,.51),gate('radio.out'),
      out('rim','modal','Well',{root:50,ring:3.3,color:.84,blend:.29},'amp.out'),
      room('rim.out',.42,.36,.283)
    ],{'dial.rate':'Scan speed','radio.warp':'Interference','rim.blend':'Steel','room.wet':'Second voice'});
  function inspect(bundle){
    const m=bundle.modules, used=new Set(bundle.cables.map(p=>p[1])), feeds=new Set(bundle.cables.map(p=>p[0].split('.')[0]));
    const player={notes:[],pitch:[],gate:[],accent:[],page:[]},inputs=[],outputs=[];
    let cost=0,monitor=false;
    const meta=bundle.instrument||{version:1,id:bundle.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+/,'')||'local',
      kind:'instrument',family:'My instruments',role:'custom',tags:[...new Set(m.map(x=>x.type))].slice(0,24),
      range:[0,127],phrase:'dance',level:.47,articulation:'Try the short phrase. Open the rack to wire any unusual inputs.',
      description:'A saved set of modules with internal cables and pinned controls.',author:'Unspecified'};
    for(const mod of m){
      const spec=Library[mod.type];
      cost+=['choir','bowed','piano','breath','shimmer','freeze','granular'].includes(mod.type)?4:
        ['tube','echo','supersaw','pluck','ladder','table','hall'].includes(mod.type)?2:1;
      for(const [pin,type] of Object.entries(spec.ins)){
        const port=mod.id+'.'+pin;
        if(used.has(port))continue;
        inputs.push({port,type});
        if(type==='music'&&pin==='in')player[mod.type==='player'?'page':'notes'].push(port);
        if(type==='gate'&&(pin==='gate'||mod.type==='hold'&&pin==='clock'))player.gate.push(port);
        if(type==='cv'&&(pin==='pitch'||mod.type==='hold'&&pin==='in')&&!['modal','sympathy','body'].includes(mod.type))player.pitch.push(port);
        if(type==='cv'&&(pin==='vel'||pin==='accent'))player.accent.push(port);
      }
      if(['output','pan','direct'].includes(mod.type))monitor=true;
      if(!feeds.has(mod.id))for(const [pin,type] of Object.entries(spec.outs)){
        outputs.push({port:mod.id+'.'+pin,type});
      }
    }
    const audio=outputs.filter(p=>p.type==='audio').map(p=>p.port);
    const preferred=audio.filter(p=>p.endsWith('.left')||p.endsWith('.right'));
    const listen=monitor?[]:preferred.length?preferred.slice(-2):audio.slice(-1);
    const controls=bundle.macros.map(({id,key,name})=>{
      const mod=m.find(x=>x.id===id);
      return {name,parameter:id+'.'+key,value:mod.params[key],spec:Library[mod.type].knobs[key]};
    });
    return {...meta,name:bundle.name,cost:cost<=6?'light':cost<=12?'medium':'heavy',modules:m.length,
      cables:bundle.cables.length,controls,inputs,outputs,player,listen,monitor};
  }

  // Build a small, ordinary project for auditioning or continued editing. Never mutate the library.
  function demo(bundle,options={}){
    const info=inspect(bundle);
    if(!info.monitor&&!info.listen.length)throw Error('This sub-rack needs an audio destination. Insert it and patch it by hand.');
    const phrase=options.phrase??(Object.hasOwn(phrases,info.phrase)?info.phrase:'dance');
    if(!Object.hasOwn(phrases,phrase))throw Error('Unknown phrase. Choose '+Object.keys(phrases).join(', ')+'.');
    const bpm=options.bpm??({drums:120,choir:76,pluck:95,bass:103,dance:110}[phrase]||86);
    const steps=phrases[phrase].map(([pitch,beats],j)=>[pitch,beats,[.92,.5,.75,.56,.79,.6,.65,.58][j%8],.95]);
    const shift=options.shift??0,touch=options.touch??(phrase==='drums'?.37:.9);
    const ids=new Set(bundle.modules.map(m=>m.id));
    const unique=base=>{let id=base;while(ids.has(id))id+='_';ids.add(id);return id};
    const book=unique('phrase'),keys=unique('keys'),monitor=unique('listen');
    const modules=[],cables=bundle.cables.slice();
    // Loose effects get a temporary piano, so a saved filter can be heard on its own.
    const effectInput=info.inputs.find(p=>p.type==='audio');
    const needsSource=effectInput&&!bundle.modules.some(m=>['Sources','Drums'].includes(Library[m.type].category));
    if(needsSource||Object.values(info.player).some(a=>a.length)){
      modules.push({id:book,type:'book',name:'Try another tune',pages:[{name:phrase,steps}]},
        {id:keys,type:'player',name:'Hands',params:{shift,touch}});
      cables.push([book+'.page',keys+'.in']);
      if(needsSource){
        const source=unique('testTone');
        modules.push({id:source,type:'piano',name:'Test piano'});
        cables.push([keys+'.notes',source+'.in'],[source+'.out',effectInput.port]);
      }
      for(const [pin,dest] of Object.entries(info.player))for(const port of dest){
        cables.push([(pin==='page'?book:keys)+'.'+pin,port]);
      }
    }
    modules.push(...bundle.modules);
    if(info.listen.length){
      modules.push({id:monitor,type:'output',name:'Listen',params:{level:.83}});
      info.listen.forEach((port,j)=>cables.push([port,monitor+(j?'.right':'.left')]));
    }
    return Project.normalize({version:2,name:bundle.name,description:info.description+' '+info.articulation,
      bpm,seed:options.seed??38537,master:info.level,modules,cables,macros:bundle.macros},Library);
  }
  function matches(bundle,text){
    const t=inspect(bundle);
    const haystack=[t.name,t.id,t.family,t.kind,t.role,t.author,t.description,...t.tags,...bundle.modules.map(m=>m.type)].join(' ').toLowerCase();
    return text.toLowerCase().trim().split(/[\s,]+/).every(word=>haystack.includes(word));
  }
  function vary(bundle,locks,seed,amount=.15){
    let state=seed>>>0;
    const copy=Project.bundle(bundle,Library);
    for(const pin of copy.macros){
      if(locks.has(pin.id+'.'+pin.key))continue;
      const m=copy.modules.find(x=>x.id===pin.id),[,lo,hi,step,,,log]=Library[m.type].knobs[pin.key];
      if(Array.isArray(lo)||step===1)continue;
      const draw=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
      const delta=amount*(draw()-draw()),from=m.params[pin.key];
      const next=log&&lo>0?from*(hi/lo)**delta:from+(hi-lo)*delta;
      m.params[pin.key]=Math.min(hi,Math.max(lo,+(Math.round(next/step)*step).toFixed(6)));
    }
    return copy;
  }
  // A matching inserted graph must still have its names, order, types and internal wiring.
  // Do not guess after structural edits. External connections and unpinned controls are independent.
  function instances(project,bundle){
    const matches=[];
    for(let start=0;start<=project.modules.length-bundle.modules.length;start++){
      const first=project.modules[start];
      if(!bundle.modules.every((m,i)=>{
        const other=project.modules[start+i];
        return m.name===other.name&&m.type===other.type&&first.shelf===other.shelf;
      }))continue;
      const ids=new Map(bundle.modules.map((m,i)=>[m.id,project.modules[start+i].id]));
      const mapped=port=>{const [id,key]=port.split('.');return ids.get(id)+'.'+key};
      const actual=new Set(ids.values());
      const wires=project.cables.filter(pair=>pair.every(p=>actual.has(p.split('.')[0])));
      if(wires.length!==bundle.cables.length)continue;
      const outputs=new Map(wires.map(([from,to])=>[to,from]));
      if(bundle.cables.some(([from,to])=>outputs.get(mapped(to))!==mapped(from)))continue;
      const shelf=project.shelves.find(s=>s.id===first.shelf);
      matches.push({label:shelf.name+' · '+first.id,ids});
    }
    return matches;
  }
  return {stock,inspect,demo,matches,vary,instances,phrases:Object.keys(phrases)};
}
if(typeof module!=='undefined'&&module.exports)module.exports=instrumentBank;
