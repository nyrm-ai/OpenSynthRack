'use strict';
let lesson=null;
function moduleHelp(type,instance){
  const spec=Library[type],body=popup(spec.name);
  const back=()=>moduleHelp(type,instance);
  const plain=(text,parent)=>{
    if(typeof Glossary!=='undefined')Glossary.renderText(text,parent,{onBack:back});
    else parent.append(document.createTextNode(text));
    return parent;
  };
  body.append(el('small','',spec.category),plain(spec.about,el('p','')));
  const basic=typeof Studies!=='undefined'?Studies.forModule(type):null;
  const topActions=[];
  if(basic){
    const hear=button('▶ Hear what it does ('+basic.code+')',()=>{
      closeDialog();askToReplace(()=>Studies.open(basic.code,true));
    },'primary');
    hear.id='hearModuleBasic';
    topActions.push(hear);
  }
  if(typeof Glossary!=='undefined'){
    topActions.push(button('Glossary',()=>Glossary.browse(back),'small'));
  }
  if(topActions.length)body.append(row(...topActions));
  body.append(el('h3','','How to connect'),plain(spec.patch,el('p','')));
  for(const [label,ports] of [['Receive',spec.ins],['Send',spec.outs]]){
    const r=el('div','line');if(!Object.keys(ports).length)continue;
    r.append(el('strong','',label));
    for(const [key,kind] of Object.entries(ports)){
      const entry=button(key+' · '+kind,()=>{
        if(typeof Glossary!=='undefined')Glossary.show(kind,back);
      },'pinLabel '+kind);
      entry.title='Click to learn what a '+kind+' cable does';
      r.append(entry);
    }
    body.append(r);
  }
  for(const [key,k] of Object.entries(spec.knobs)){
    const label=el('strong','',k[0]),line=el('p','mini');
    line.append(label,document.createTextNode('   '));
    plain(spec.tips?.[key]||(Array.isArray(k[1])?k[1].join(' / '):format(k,k[1])+' to '+format(k,k[2])),line);
    body.append(line);
  }
  if(instance){
    const wires=project.cables.filter(c=>c.some(key=>key.split('.')[0]===instance.id));
    body.append(el('h3','','This patch'));
    for(const [a,b] of wires)body.append(el('p','mini',portText(a)+' → '+portText(b)));
    if(!wires.length)body.append(el('p','mini','No cables yet.'));
    body.append(button(instance.bypass?'Enable and listen':'Bypass and compare',()=>{
      closeDialog();transact(()=>instance.bypass=!instance.bypass);
    }));
  }else body.append(button('Add to rack',()=>{closeDialog();addModule(type)},'primary'));
}
function guide(){
  const body=popup('Learn to patch',true);
  const browse=button('Browse '+Studies.size+' examples',()=>Studies.browse(''),'primary');browse.id='guidedBank';
  const basicsBtn=button('Module basics (y01–y'+String(Studies.basicsSize).padStart(2,'0')+')',()=>Studies.browse('__basics__'));basicsBtn.id='basicsBank';
  const glossBtn=button('Plain-English Glossary',()=>Glossary.browse(guide));glossBtn.id='openGlossary';
  body.append(el('p','','Open a numbered example to listen, follow its cables and try a change. Use Module basics to hear what any single box does by itself, or open the Glossary for plain-English definitions of every audio word.'),
    row(browse,basicsBtn,glossBtn));
  if(typeof Tutorials!=='undefined'){
    body.append(el('h3','','Build from scratch (interactive workshops)'),
      el('p','','Start with a completely empty rack. Step by step, pick each box from the library (with optional comparisons explaining why we chose it), wire it up, and hear your instrument come alive.'));
    for(const ws of Tutorials.workshops){
      const b=button('',()=>{closeDialog();askToReplace(()=>Tutorials.start(ws.id))},'studyRow workshopRow');
      b.dataset.workshop=ws.id;
      const info=el('span','studySummary');
      info.append(el('strong','',ws.title),el('span','',ws.subtitle));
      b.append(info,el('small','',ws.count+' steps'));
      body.append(b);
    }
  }
  body.append(el('h3','','Learning to compose'),el('p','','Take a short listening challenge. Change one thing, compare with the original, then try a variation of your own.'));
  for(const [j,[title,code]] of Tutorials.courses.entries()){
    const b=button((j+1)+' · '+title+'  /  '+code,()=>{closeDialog();askToReplace(()=>Tutorials.course(j))},'studyRow');
    b.dataset.course=j;body.append(b);
  }
  body.append(el('h3','','Quick cable practice'));
  body.append(el('p','','Practice wiring with the modules already placed on the shelf:'),
    row(...['First melody','Drum machine','Moving sound'].map((name,j)=>{
      const b=button(name,()=>{closeDialog();askToReplace(()=>beginLesson(j))},'');b.dataset.lesson=j;return b
    })),el('h3','','Four kinds of cable'));
  for(const [kind,text] of [['music','A violet cable carries a tune, a chord or a single note. Put Phrase player between a Phrasebook and a prepared piano.'],['audio','Audio carries the actual sound between a sound maker, effects and an output.'],['cv','CV acts like an invisible moving hand turning knobs for you. Add 1 to pitch CV to jump up one octave. Keep amounts small for gentle movement.'],['gate','A gate is an on/off switch that stays on while a note is held. A trigger is a brief tap. Each clock pulse moves a pattern one step forward.']]){
    const p=el('p');
    const tag=button(kind.toUpperCase(),()=>Glossary.show(kind,guide),'pinLabel '+kind);
    p.append(tag,document.createTextNode('  '));
    Glossary.renderText(text,p,{exclude:kind,onBack:guide});
    body.append(p);
  }
  body.append(el('h3','','Use the rack'),el('p','','Tap a filled sending jack and a matching hollow input, or drag. A sender can feed many inputs. A connected input accepts a replacement, or tap it to unplug. The Cables button changes visibility. Hover a jack during playback to read its signal.'),
    el('p','','Drag a knob up for more, hold Shift for precision, or use the arrow keys. Double-click to reset. On a step, tap the note to choose pitch, chance and accent. Tap the light below to skip it. Set unequal lengths for overlapping rhythms.'),
    el('p','','Use ? on any module for its connections. Drag a module by its name or use ••• to move, bypass, duplicate, rename or pin controls. Select Sub-rack to keep a group as one reusable instrument.'),
    el('h3','','Longer pieces'),el('p','','Open The Second Lift and edit Lift scenes. Probability weights choose the following section. Play with Intensity. Choose ••• beside Save to change the seed, recover local edits or render a WAV.'),
    el('p','mini','For a deeper guide see README.md, docs/MODULES.md and docs/GENERATIVE.md in the project folder.'));
}
function beginLesson(index){
  const beginner=structuredClone(projects.find(p=>p.name==='Beginner Rack'));
  const demo={version:2,name:'Drum machine',bpm:103,master:.48,modules:[],cables:[],description:'A guided build. Follow the highlighted jacks.'};
  function add(id,type,params={}){demo.modules.push({id,type,params})}
  let path;
  if(index===0){
    beginner.name='First melody';beginner.cables=[];beginner.master=.56;
    beginner.description='Follow the highlighted jacks to build a melodic voice from scratch.';
    path=[
      ['time.tick','notes.clock','A pulse from Clock advances the pattern by one step.'],
      ['notes.pitch','tone.pitch','Pitch tells the oscillator which note to play.'],
      ['notes.gate','env.gate','Gate tells the envelope when a note starts and ends.'],
      ['tone.out','filter.in','The oscillator makes a steady buzz. The filter shapes its high frequencies.'],
      ['filter.out','vca.in','Feed the filtered sound to the amplifier.'],
      ['env.out','vca.level','Open the amplifier with the envelope. This turns a continuous sound into separate notes.'],
      ['env.out','filter.env','Split the same envelope to make the attack brighter than the tail.'],
      ['vca.out','air.in','Add stereo space and repeats after the notes.'],
      ['air.left','out.left','Send the left return to the speakers. Press Play to hear it.'],
      ['air.right','out.right','Add the right return. Listen for the echoes moving.']
    ];
  }else if(index===1){
    add('time','clock',{division:2});add('pulses','euclid',{length:16,hits:4});add('bass','kick');
    add('offbeat','euclid',{length:15,hits:7,rotate:2});add('hats','hat');add('mixer','mix',{a:.7,b:.34});add('out','output');
    path=[['time.tick','pulses.clock','Start a sixteen-step cycle. Four hits evenly spaced make a steady beat.'],
      ['pulses.gate','bass.gate','Trigger the kick drum. Its own envelope controls pitch and decay.'],
      ['bass.out','mixer.a','Put the kick on channel A.'],['mixer.sum','out.left','Press Play. A single cable is heard in both front speakers.'],
      ['time.tick','offbeat.clock','Share the clock with a fifteen-step rhythm. The accents will shift against the kick.'],
      ['offbeat.gate','hats.gate','Each pulse strikes a hi-hat.'],['hats.out','mixer.b','Bring the hats into channel B. Try changing Hits or Rotate.']];
  }else{
    demo.name='Moving sound';add('bed','chord',{root:45});add('orbit','lfo',{rate:.11});add('tide','slow',{rate:.024});add('room','pan',{level:.65});
    path=[['bed.out','room.in','Spatial Pan sends directly to the selected speakers. Press Play to hear the chord.'],
      ['orbit.out','room.x','Sweep from left to right. Try slowing Rate.'],
      ['tide.out','room.y','The slower signal moves the chord forward and back. Compare the headphone setting.']];
  }
  switchProject(index===0?beginner:demo);
  lesson={path};advanceLesson();
}
function exitLesson(){
  if(lesson?.study)Studies.settled();
  lesson=null;$('#coach').hidden=true;
  $$('.teach').forEach(n=>n.classList.remove('teach'));
}
function advanceLesson(){
  if(!lesson)return;
  const coach=$('#coach'),path=lesson.path;
  const j=path.findIndex(([s,d])=>!project.cables.some(([a,b])=>s===a&&d===b));
  $$('.teach').forEach(n=>n.classList.remove('teach'));
  coach.replaceChildren();coach.hidden=false;
  if(j<0){
    Studies.settled();
    coach.append(el('strong','','Patch complete'),el('p','','Press Play and experiment. Save a copy to keep your instrument.'),button('Done',exitLesson,'primary'));return;
  }
  const [s,d,info]=path[j];
  if(!portInfo(s)||!portInfo(d)){exitLesson();return}
  const locate=key=>{
    const node=document.querySelector('[data-port="'+key+'"]');
    RackNav.expand(node);node?.scrollIntoView({block:'center',inline:'center'});
  };
  for(const key of [s,d])document.querySelector('[data-port="'+key+'"]')?.classList.add('teach');
  coach.append(row(el('small','grow','Patch '+(j+1)+' of '+path.length),button('Exit',exitLesson,'small')),
    el('strong','',portText(s)+' → '+portText(d)),el('p','',info),
    row(button('Find send',()=>locate(s)),button('Find input',()=>locate(d)),button('Patch it',()=>wire(s,d),'primary')));
}
