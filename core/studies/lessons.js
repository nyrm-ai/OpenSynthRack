// The catalog and listening experiments use the real editor and the live transport.
'use strict';
const Studies=(()=>{
  const byCode=new Map(),byModule=new Map(),expanded=new Map();
  const basicsKey='opensynthrack.showBasics.v3';
  let index=[],basics=[],section='',query='',trace=null,preview=null,showBasics=false;
  try{showBasics=(localStorage.getItem(basicsKey) ?? localStorage.getItem('stillwell.showBasics.v3'))==='1'}catch{}
  const get=()=>byCode.get(project?.study);
  const sameWire=(pair,wire)=>pair[0]===wire[0]&&pair[1]===wire[1];
  const validPin=(s,key)=>portInfo(key)?.m.type===s.project.modules.find(m=>m.id===key.split('.')[0])?.type;
  const title=s=>s.project.name.slice(6);
  const tagList=s=>{
    const modules=[...new Set(s.project.modules.map(m=>m.type))];
    return [s.code,s.project.name,s.topic,s.listen,s.why,...s.term,s.wire[2],s.trial[3],
      ...modules.flatMap(t=>[t,Library[t].name,Library[t].category]),...s.project.modules.map(m=>m.name)].join(' ').toLowerCase();
  };
  function init(){
    const lanes=[drumStudies,polyStudies,mixStudies,effectStudies,chainStudies,spaceStudies];
    if(typeof v3Studies==='function')lanes.push(v3Studies);
    index=StudyKit.build(Library,lanes);
    for(const s of index){
      byCode.set(s.code,s);
      s.position=projects.length;projects.push(s.project);
      s.tags=tagList(s);
    }
    if(typeof basicStudies==='function'){
      basics=StudyKit.buildBasics(Library,[basicStudies]);
      for(const s of basics){
        byCode.set(s.code,s);
        if(s.module)byModule.set(s.module,s);
        s.tags=tagList(s);
      }
    }
    $('#examples').textContent='Examples  ·  '+index.length;
    $('#examples').onclick=()=>browse();
    $('#notesToggle').onclick=()=>{
      const s=get();if(!s)return;
      expanded.set(s.code,expanded.get(s.code)===false);render();
    };
  }
  function setShowBasics(on){
    showBasics=!!on;
    try{localStorage.setItem(basicsKey,showBasics?'1':'0')}catch{}
    projectHeader();
  }
  function open(code,autoplay=false){
    const s=byCode.get(code);
    if(!s)return false;
    if(s.position!==undefined)switchProject(projects[s.position],s.position);
    else switchProject(s.project,-1);
    if(autoplay&&!live.running)play();
    return true;
  }
  function options(sel){
    let last,group;
    projects.forEach((p,j)=>{
      const name=byCode.get(p.study)?.topic||albumTracks.get(p)?.title||'Factory';
      if(name!==last){group=el('optgroup');group.label=name;sel.append(group);last=name}
      group.append(new Option(p.name,j));
    });
    if(showBasics&&basics.length){
      const bg=el('optgroup');bg.label='Module basics (yNN)';sel.append(bg);
      for(const s of basics)bg.append(new Option(s.project.name,s.code));
    }
  }
  function browse(initialSection=null){
    if(initialSection!==null)section=initialSection;
    const box=popup('Examples & Module Basics',true);modal.classList.add('examplesDialog');
    const search=el('input');search.type='search';search.id='findStudy';search.value=query;
    search.placeholder='Search by sound, module or plain word…';search.setAttribute('aria-label','Search examples');
    const count=el('small','matchCount'),filter=el('div','studyFilter'),list=el('div','studyList');
    const chooseSection=(name)=>{section=name;renderList()};
    const tabs=[['','All ('+index.length+')'],...StudyKit.groups.map(g=>[g[2],g[2]])];
    if(basics.length)tabs.push(['__basics__','Module basics (y01–y'+String(basics.length).padStart(2,'0')+')']);
    for(const [value,label] of tabs){
      const chip=button(label,()=>chooseSection(value),'small');
      chip.dataset.group=value;filter.append(chip);
    }
    const toggleWrap=el('label','basicsToggle');
    const toggleChk=el('input');toggleChk.type='checkbox';toggleChk.id='toggleBasicsDropdown';toggleChk.checked=showBasics;
    toggleChk.onchange=()=>setShowBasics(toggleChk.checked);
    toggleWrap.append(toggleChk,document.createTextNode('Show yNN module basics in preset dropdown'));
    function renderList(){
      const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const pool=section==='__basics__'?basics:index;
      for(const b of filter.children)b.setAttribute('aria-pressed',b.dataset.group===section);
      list.replaceChildren();let total=0;
      for(const s of pool){
        if(section&&section!=='__basics__'&&section!==s.topic)continue;
        if(words.length&&words.some(word=>!s.tags.includes(word)))continue;
        total++;
        const openRow=button('',()=>{
          closeDialog();
          if(s.position!==undefined)choose(s.position);
          else askToReplace(()=>open(s.code));
        },'studyRow');openRow.dataset.code=s.code;
        openRow.classList.toggle('current',s===get());
        const info=el('span','studySummary');
        info.append(el('strong','',title(s)),el('span','',s.listen));
        const badge=s.kind==='basic'?Library[s.module].category:s.topic;
        openRow.append(el('span','studyCode',s.code),info,el('small','',badge));
        list.append(openRow);
      }
      count.textContent=total+' / '+pool.length;
      if(!total)list.append(el('p','','No examples match that combination.'),button('Clear filters',()=>{section=query=search.value='';renderList()}));
      list.scrollTop=0;
    }
    search.oninput=()=>{query=search.value;renderList()};
    search.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
    box.append(row(search,count),filter,toggleWrap,list);
    renderList();if(innerWidth>800)search.focus();
  }

  function clearFocus(){
    trace=null;
    $$('.traced,.studyControl').forEach(n=>n.classList.remove('traced','studyControl'));
    if(!lesson)$('#coach').hidden=true;
    queueWires();
  }
  function reset(){clearFocus();preview=null}
  function highlight(pair){return trace&&sameWire(pair,trace)}
  function focusStudy(s,mode){
    if(lesson)exitLesson();
    clearFocus();
    const coach=$('#coach');coach.replaceChildren();
    const done=button('Done',clearFocus,'small');
    const back=button('Back to notes',()=>{clearFocus();$('#studyNotes').scrollIntoView({block:'center'})},'small');
    if(mode==='wire'){
      const [src,dst,comment]=s.wire;
      if(!project.cables.some(pair=>sameWire(pair,s.wire)))return;
      trace=s.wire;
      const endpoints=[src,dst].map(key=>document.querySelector('[data-port="'+key+'"]'));
      endpoints.forEach(n=>n?.classList.add('traced'));
      const jump=i=>{RackNav.expand(endpoints[i]);endpoints[i]?.scrollIntoView({block:'center',inline:'center'})};
      coach.append(row(el('small','grow','Follow the cable'),done),el('strong','',portText(src)+' → '+portText(dst)),el('p','',comment),
        row(button('Send',()=>jump(0)),button('Input',()=>jump(1)),back));
      coach.hidden=false;jump(0);queueWires();
    }else{
      const [id,key]=s.trial,card=document.getElementById('mod-'+id);
      if(!card)return;
      const target=card.querySelector('[data-param="'+id+'.'+key+'"]')||
        (key==='bypass'?card.querySelector('.footswitch,.bypassFlag'):null)||card;
      target.classList.add('studyControl');
      coach.append(row(el('small','grow','Find the control'),done),el('strong','',controlLabel(s)),
        el('p','',target===card?'Expand this module with + to reach the control.':s.trial[3]),row(back));
      coach.hidden=false;RackNav.expand(target);target.scrollIntoView({block:'center',inline:'center'});
    }
  }
  function targetInfo(s){
    const [id,key,value]=s.trial,m=getModule(id),base=s.project.modules.find(x=>x.id===id);
    if(!m||m.type!==base?.type)return null;
    const bypass=key==='bypass';
    return {m,key,value,bypass,knob:Library[m.type].knobs[key],
      old:bypass?base.bypass:base.params[key],now:bypass?m.bypass:m.params[key]};
  }
  function controlLabel(s){
    const t=targetInfo(s);if(!t)return 'Control removed';
    if(t.bypass)return t.m.name+' · effect on → bypass';
    return t.m.name+' · '+t.knob[0]+'   '+format(t.knob,t.old)+' → '+format(t.knob,t.value);
  }
  // A/B changes are transient until another edit or a deliberate save. Browsing
  // through untouched examples doesn't create drafts or discard other edits.
  function adopt(){preview=null}
  function compare(s,b){
    const t=targetInfo(s);if(!t)return;
    const before=t.now,desired=b==='mine'?preview.initial:b?t.value:t.old;
    if(before!==desired){
      if(!preview)preview={code:s.code,id:t.m.id,key:t.key,initial:before};
      if(t.bypass)t.m.bypass=desired;
      else t.m.params[t.key]=desired;
      if(t.bypass)live.patch(t.m.id,{bypass:desired});
      else live.param(t.m.id,t.key,desired);
      if(preview.initial===desired)preview=null;
      if(t.bypass)refresh();
      else{
        paint(t.m.id,t.key);if(t.key==='length')paintSteps(t.m);
        if(t.m.type==='pan'){
          const pad=document.querySelector('#mod-'+t.m.id+' .pad');
          if(pad)Speakers.updatePad(pad,t.m);
        }
        render();
      }
    }
    if(!live.running)play();
  }
  function render(){
    const s=get(),area=$('#studyNotes'),toggle=$('#notesToggle');
    area.replaceChildren();toggle.hidden=!s;
    area.hidden=!s||expanded.get(s.code)===false;
    if(!s)return;
    toggle.textContent=area.hidden?'Show lesson':'Hide lesson';
    toggle.setAttribute('aria-expanded',String(!area.hidden));
    if(area.hidden)return;
    const left=el('div','studyRead'),right=el('div','studyHear');
    const whyP=el('p','');
    if(typeof Glossary!=='undefined')Glossary.renderText(s.why,whyP);
    else whyP.textContent=s.why;
    left.append(el('small','eyebrow',s.topic+'  /  Why it works'),whyP);
    const word=el('p','definition');
    const termEntry=typeof Glossary!=='undefined'?Glossary.find(s.term[0]):null;
    if(termEntry){
      const termBtn=button(s.term[0],()=>Glossary.show(termEntry.id),'termLink strongTerm');
      termBtn.title='Click for plain-English glossary card';
      word.append(termBtn,document.createTextNode('  '));
    }else word.append(el('strong','',s.term[0]+'  '));
    if(typeof Glossary!=='undefined')Glossary.renderText(s.term[1],word,{exclude:termEntry?.id});
    else word.append(document.createTextNode(s.term[1]));
    left.append(word);
    const trial=targetInfo(s),label=el('small','eyebrow','Hear the difference');
    const a=button('A · Original',()=>compare(s,false),'small'),b=button('B · Try it',()=>compare(s,true),'small');
    a.id='studyA';b.id='studyB';
    a.setAttribute('aria-pressed',!!trial&&trial.now===trial.old);
    b.setAttribute('aria-pressed',!!trial&&trial.now===trial.value);
    const find=button('Find control',()=>focusStudy(s,'control'),'small');find.id='studyFind';
    const dial=el('div','studyValue',controlLabel(s));
    const experiment=el('p','');
    if(typeof Glossary!=='undefined')Glossary.renderText(s.trial[3],experiment);
    else experiment.textContent=s.trial[3];
    a.disabled=b.disabled=find.disabled=!trial;
    const actions=row(a,b,find);
    a.title='Hear the original setting. Starts playback if stopped.';
    b.title='Hear the experiment. Starts playback if stopped.';
    if(preview&&trial&&preview.initial!==trial.old&&preview.initial!==trial.value){
      const restore=button('My setting',()=>compare(s,'mine'),'small');restore.id='studyMine';
      restore.title='Return to your setting before this comparison.';actions.append(restore);
    }
    right.append(label,experiment,dial,actions);
    const wireOK=project.cables.some(pair=>sameWire(pair,s.wire))&&s.wire.slice(0,2).every(key=>validPin(s,key));
    const wire=button('Trace cable',()=>focusStudy(s,'wire'),'small');
    wire.disabled=!wireOK;wire.id='studyWire';
    const rebuild=button('Build it step by step',()=>askToReplace(()=>rebuildStudy(s)),'small');rebuild.id='studyBuild';
    const foot=el('div','studyFoot');
    foot.append(wire,el('span','grow',wireOK?portText(s.wire[0])+' → '+portText(s.wire[1]):'The example cable is unplugged.'),rebuild);
    area.append(left,right,foot);
  }
  function applyChange(){
    if(!get())return;
    clearFocus();render();
  }
  // Reconnect a known-good reference from its source modules toward the outputs.
  function rebuildStudy(s){
    const reference=structuredClone(s.project);
    const order=Project.order(reference,Library);
    const path=reference.cables.slice().sort((a,b)=>order.indexOf(a[1].split('.')[0])-order.indexOf(b[1].split('.')[0]))
      .map(pair=>[...pair,sameWire(pair,s.wire)?s.wire[2]:wireHint(reference,pair)]);
    reference.cables=[];reference.name=s.code+' · Guided build';
    // Leave the musical listening cue intact when a finished build is saved.
    switchProject(reference);
    expanded.set(s.code,false);render();
    lesson={path,study:s.code};advanceLesson();
  }
  function wireHint(p,[src,dst]){
    const [source,out]=src.split('.'),[dest,pin]=dst.split('.');
    const a=p.modules.find(m=>m.id===source),b=p.modules.find(m=>m.id===dest);
    const type=Library[a.type].outs[out];
    if(type==='music')return 'This violet cable carries notes and timing from '+a.name+' to '+b.name+'. Follow the page to a player, then listen for the instrument it plays.';
    if(type==='gate'){
      if(pin==='choke')return 'Each hit here cuts off a ringing open hat. It sounds like a drummer closing the cymbals with a foot.';
      if(pin==='reset')return 'This pulse sends the pattern back to the start. It keeps the parts meeting at a familiar point.';
      if(pin==='clock'){
        if(b.type==='divide')return 'Listen for a slower pulse inside this beat. The divisor says how many incoming ticks make one group. Offset chooses which tick gets through.';
        if(b.type==='prob')return 'Every tick chooses between two paths. Chance controls how often the first path wins, so both parts share one beat.';
        if(b.type==='hold')return 'This is the signal to take a reading. The module keeps that reading until the next tick, turning a smooth movement into steps.';
        if(b.type==='switch4')return 'Each pulse hands control to the next input. Length decides how many inputs take turns before the first one comes back.';
        if(b.type==='arrange')return 'The arranger counts these pulses as bars. At the end of the section, it picks the next section using the weights you set.';
        if(b.type==='euclid')return 'Every pulse moves one place around a circle. The module spreads the hits as evenly as possible and leaves the other places silent.';
      }
      if(pin==='clock')return 'Each pulse moves '+b.name+' forward once. The gap between pulses sets how fast it moves.';
      if(b.type==='freeze')return 'A pulse tells the freezer when to catch a snapshot of the frequencies it hears.';
      if(b.type==='env')return 'A high gate starts the rise. When it drops, the envelope starts to fade.';
      return 'The rising edge is the moment '+b.name+' starts a new sound. The cable carries timing, not the sound itself.';
    }
    if(type==='cv'){
      if(pin==='pitch'||pin==='transpose')return 'This voltage moves the pitch. A change of one volt means an octave. Timing comes from a different signal.';
      if(pin==='level')return 'This control moves the volume of '+b.name+'. Higher values let more sound through.';
      if(pin==='density')return 'This value controls how many potential events get through. The underlying pulse keeps ticking.';
      if(pin==='vel')return 'This changes the strength of each strike, so the beat can lean on some notes more than others.';
      if(pin==='x'||pin==='y')return 'The changing signal moves the sound '+(pin==='x'?'left and right.':'forward and back. Listen for a change in brightness on stereo speakers.');
      if(b.type==='hold')return 'This is the value to remember. A pulse at the clock input tells the module when to read it.';
      if(b.type==='switch4')return 'This is one of the signals waiting for a turn. The switch passes it along while '+pin.toUpperCase()+' is selected.';
      if(b.type==='atten')return 'Amount scales this movement. Turn it below zero to make a rise into a fall. Offset shifts the whole movement up or down.';
      if(b.type==='chord')return pin==='cv'?'This moves all the notes of the chord by the same distance, so their spacing stays intact.':'This changes the strength of the chord over time, like a player leaning into a note.';
      if(pin==='positionCV')return 'This moves the point where each little piece of the recording begins. The same clip can take on several different tones.';
      if(pin==='scanCV')return 'This sweeps between different wave shapes. The note can change colour while it stays at the same pitch.';
      if(pin==='indexCV')return 'This changes how strongly one wave bends another. A gentle bend sounds rounder. A deep bend brings out bright, ringing tones.';
      if(['folder','tape','echo','comb'].includes(b.type))return 'Here the movement of '+a.name+' changes '+({folder:'how far the wave folds back on itself',tape:'how much the pitch wobbles',echo:'how much of the echo you hear',comb:'the pitch of the ringing string'})[b.type]+' as the music plays.';
      if(b.type==='filter')return 'This moves the point where the filter changes the tone. Listen for the higher frequencies opening up and closing down.';
      if(b.type==='quant')return 'The incoming values can be anywhere between notes. The quantizer rounds them onto the selected scale.';
      return a.name+' acts like a hand on a control. Its changing value moves the '+pin+' input of '+b.name+'.';
    }
    if(['output','pan','direct'].includes(b.type))return 'This brings '+a.name+' to the speakers. '+Library[b.type].about;
    if(b.type==='mix')return 'This sound gets its own volume control on channel '+pin.toUpperCase()+'. Its neighbours can stay at the same level while you change it.';
    if(b.type==='vca')return 'This is the sound the amplifier will turn up or down. A second cable sets its loudness over time.';
    return 'This cable brings sound from '+a.name+' into '+b.name+'. '+Library[b.type].about;
  }
  function settled(){
    if(lesson?.study){expanded.set(lesson.study,true);render()}
  }
  return {init,options,get,browse,open,rebuild(code){const s=byCode.get(code);if(s)askToReplace(()=>rebuildStudy(s))},setShowBasics,reset,highlight,clearFocus,render,applyChange,adopt,settled,
    has:code=>byCode.has(code),byCode:code=>byCode.get(code),forModule:type=>byModule.get(type),
    get tracing(){return !!trace},get size(){return index.length},get basicsSize(){return basics.length},
    get showBasics(){return showBasics},get preview(){return !!preview}};
})();
