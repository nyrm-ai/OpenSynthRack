'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
function el(tag,cls='',value){
  const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;
}
function button(title,fn,cls=''){
  const b=el('button',cls,title);b.type='button';b.onclick=fn;return b;
}
function dropdown(entries,current,fn){
  const e=el('select');
  for(const [value,label] of entries)e.add(new Option(label,value));
  e.value=String(current);e.onchange=()=>fn(e.value);return e;
}
function field(title,control){const l=el('label','field');l.append(el('span','',title),control);return l}
function input(value,max=96){const e=el('input');e.type='text';e.maxLength=max;e.value=value;return e}
function row(...children){const r=el('div','line');r.append(...children);return r}
const modal=$('#dialog');
function closeDialog(){modal.close();live.stopTest()}
function popup(title,wide=false){
  closeDialog();const body=$('#dialogBody');body.replaceChildren();
  modal.className=wide?'wide':'';
  const close=button('×',closeDialog,'close');close.setAttribute('aria-label','Close');
  body.append(close,el('h2','',title));modal.showModal();return body;
}
function notify(s='',error=false){
  const n=$('#notice');n.textContent=s||'Tap two matching jacks to patch. Tap a connected input to unplug. Hover to trace.';
  n.classList.toggle('error',error);
}
function fail(e){notify(e.message||String(e),true)}
const noteName=n=>['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][n%12]+(Math.floor(n/12)-1);
function format(knob,v){
  const unit=knob[5]||'';
  if(Array.isArray(knob[1]))return knob[1][v];
  if(unit==='note')return noteName(v);
  if(unit==='%')return Math.round(v*100)+'%';
  if(unit==='s'&&v<1)return Math.round(v*1000)+' ms';
  if(unit==='Hz'&&v>=1000)return +(v/1000).toFixed(2)+' kHz';
  if(unit==='Hz'&&v<.01&&v>0)return +(1/60/v).toFixed(1)+' min';
  return +v.toFixed(4)+(unit?' '+unit:'');
}
const colors={Composition:'#c3a4ff','Sources':'#a2e7cd','Drums':'#ffac86','Modulation':'#88d7e5','Sequencing':'#e7c08d','Utilities':'#c1b7dd','Effects':'#e4a2bd','Mix & space':'#9cbcf6'};
const globals={bpm:['Tempo',40,200,1,90,'bpm'],swing:['Swing',0,.48,.01,0,'%'],
  intensity:['Intensity',0,1,.01,.5,'%'],master:['Level',0,1,.01,.55,'%']};
let projects=[],current=-1,project,focusShelf,dirty=false,zoom=1,grouping=false,selection=new Set(),watch=null;
// Optional local scripts register before boot. Keep album metadata out of saved scores.
const albumTracks=new Map();
function addLocalAlbum(title,scores,album={}){
  const tracks=scores.map(score=>Project.normalize(score,Library));
  tracks.forEach((track,i)=>{
    const info=album.tracks?.[i]||{};
    albumTracks.set(track,{title,number:String(i+1).padStart(2,'0'),id:info.id,
      info:{...info,art:album.cover,liner:album.description,credits:album.credits}});
  });
}
let beatLED=-1;
let undoStack=[],redoStack=[],controls=new Map(),lastStatus,scopeCache=new Map();
let activePort=null,hoverPort=null,pointerLine=null,wireMode=0,wireFrame;
const live=new LiveRack(statusReport,text=>{Deck.stop('interrupted');setState('Stopped');notify(text,true)});
const getModule=id=>project.modules.find(m=>m.id===id);
const getShelf=id=>project.shelves.find(s=>s.id===id);
function updatePauseButton(){
  const button=$('#pause');
  button.textContent=Deck.paused?'Resume':'Pause';
  button.disabled=!live.running||live.recording||Deck.ending||Score.seeking;
  $('#play').classList.toggle('lit',live.running&&!Deck.paused);
}
document.addEventListener('osr-transport',updatePauseButton);
function setState(text){
  $('#state').textContent=text;$('.status').classList.toggle('on',live.running);
  updatePauseButton();
  $('#mute').textContent=live.muted?'Unmute':'Mute';
  $('#mute').setAttribute('aria-pressed',live.muted);
  if(!live.running){beatLED=-1;$$('.clockface .lit').forEach(b=>b.classList.remove('lit'));$('#bar').textContent='';$('.meter span').style.width='0%';$$('.activeStep').forEach(x=>x.classList.remove('activeStep'));scopeCache.clear()}
}
function statusReport(s){
  lastStatus=s;
  Deck.status(s);
  if(!live.running)return;
  if(s.fault){live.stop();Deck.stop('fault');setState('Stopped');notify('A signal went out of range. Check the current patch.',true);return}
  $('#bar').textContent='Bar '+(1+Math.floor(s.beat/4));
  if(Math.floor(s.beat)!==beatLED){
    beatLED=Math.floor(s.beat);
    $$('.clockface').forEach(c=>Array.from(c.children).slice(1).forEach((b,j)=>b.classList.toggle('lit',j===beatLED%4)));
  }
  const db=20*Math.log10(s.peak+1e-8);
  $('.meter span').style.width=Math.max(0,Math.min(100,(db+54)*100/54))+'%';
  $('.meter').title=s.peak>1e-6?db.toFixed(1)+' dBFS':'Silent';
  for(const [id,v] of Object.entries(s.steps)){
    if(scopeCache.get(id)===v)continue;
    const panel=document.getElementById('mod-'+id);
    if(!panel)continue;
    panel.querySelector('.activeStep')?.classList.remove('activeStep');
    panel.querySelector('[data-step="'+v+'"]')?.classList.add('activeStep');
    const label=panel.querySelector('.sceneName');
    if(label){const m=getModule(id);label.textContent=(m?.scenes||m?.pages||m?.movements)?.[v]?.name||''}
    scopeCache.set(id,v);
  }
  if(watch)$('#trace').textContent=portText(watch)+' · '+s.probe.toFixed(3);
}
function capture(){
  // Large embedded clips remain shared immutable strings in each undo snapshot.
  return {...project,shelves:project.shelves.map(s=>({...s})),modules:project.modules.map(m=>{
    const {pcm,...rest}=m;return pcm?{...structuredClone(rest),pcm}:structuredClone(rest)
  }),cables:project.cables.map(c=>c.slice()),macros:project.macros.map(a=>({...a}))};
}
function mark(){
  RackNav.discardUndo();
  if(!dirty){dirty=true;projectHeader()}
  $('#undo').disabled=!undoStack.length;$('#redo').disabled=!redoStack.length;
  scheduleRecovery();
}
const historyContext=new WeakMap();
function historyEntry(p=capture(),includeStates=false){
  historyContext.set(p,{states:includeStates?live.state():null,coach:typeof Tutorials==='undefined'?null:Tutorials.checkpoint()});
  return p;
}
function remember(prev,includeStates=false){
  Studies.adopt();
  undoStack.push(historyEntry(prev,includeStates));if(undoStack.length>48)undoStack.shift();
  redoStack=[];mark();
}
function transact(edit,audio='wire',message=''){
  const prior=capture();
  try{
    edit();project=Project.normalize(project,Library);liveUpdate(audio);
  }catch(e){project=prior;refresh();fail(e);return false}
  remember(prior);refresh();notify(message);return true;
}
function liveUpdate(audio){if(audio!=='none'&&live.running)live.set(project,audio==='restart')}
function rewind(from,to){
  if(!from.length)return;
  Studies.adopt();
  const context=historyContext.get(from.at(-1));
  to.push(historyEntry(capture(),!!context?.states));project=from.pop();
  if(context){
    if(context.states)live.state(context.states);
    if(typeof Tutorials!=='undefined')Tutorials.restore(context.coach);
  }
  liveUpdate();mark();refresh();notify();
  if(from===undoStack&&typeof Tutorials!=='undefined')Tutorials.signal('undo');
}
function projectHeader(){
  const study=Studies.get(),album=albumTracks.get(projects[current]);
  const preset=current>=0?'Preset '+String(current+1).padStart(2,'0'):'Project';
  const label=album?album.number+' · '+album.title:study?.topic||preset;
  $('#projectTag').textContent=label+(dirty?' · Edited':'');
  $('#description').textContent=project.description||'An open rack. Choose a module from the library to start patching.';
  const sel=$('#preset');sel.replaceChildren();
  const basicListed=current<0&&study?.kind==='basic'&&Studies.showBasics;
  if(current<0&&!basicListed)sel.add(new Option(project.name,'-1'));
  Studies.options(sel);sel.value=basicListed?study.code:String(current);
}
function switchProject(data,index=-1,changed=false,request=null){
  RackNav.reset();
  const next=Project.normalize(data,Library);Score.reset();Score.cancel();
  if(typeof Tutorials!=='undefined'&&Tutorials.active)Tutorials.stop();
  exitLesson();Studies.reset();grouping=false;selection.clear();current=index;project=next;
  dirty=changed;undoStack=[];redoStack=[];focusShelf=project.shelves[0].id;
  const transition=Deck.switching(request);
  if(live.running)live.set(project,true,transition);
  $('#viewport').scrollLeft=0;refresh();notify();window.scrollTo(0,0);
}
function choose(index){
  if(typeof index==='string'&&/^y[0-9]{2}$/.test(index)&&Studies.has(index)){
    askToReplace(()=>Studies.open(index));return;
  }
  const n=+index;
  if(!Number.isInteger(n)||n<0||n>=projects.length)return;
  askToReplace(()=>switchProject(projects[n],n));
}
function paramSet(id,key,v){
  const obj=id?getModule(id).params:project;
  obj[key]=v;
  const trial=Studies.get()?.trial;
  if(id&&trial&&trial[0]===id&&trial[1]===key)Studies.render();
  // Send both continuous and discrete knob edits directly to the live engine
  // so flipping switches or waves never dips the master output.
  live.param(id,key,v);
  paint(id,key);
  if(!id&&key==='bpm')$$('.clockRate').forEach(n=>n.textContent=v+' bpm');
  if(id&&key==='length')paintSteps(getModule(id));
  if(id&&getModule(id)?.type==='state'&&key==='source'){renderShelves();queueWires()}
  if(id&&(key==='x'||key==='y')){
    const pad=document.querySelector('#mod-'+id+' .pad');
    if(pad)Speakers.updatePad(pad,getModule(id));
  }
  mark();
  if(typeof Tutorials!=='undefined')Tutorials.sync();
}
function paint(id,key){
  for(const fn of controls.get(id+'.'+key)||[])fn();
}
function knob(m,key,compact=false,macroName=null){
  const id=m?.id||'',kn=m?Library[m.type].knobs[key]:globals[key];
  const value=()=>id?getModule(id).params[key]:project[key];
  const name=macroName||kn[0],token=id+'.'+key;
  const box=el('div',compact?'inlineKnob':'dial');box.dataset.param=token;
  const label=el('span','',name);box.append(label);
  box.title=m?(Library[m.type].tips?.[key]||m.name+' · '+kn[0]):kn[0];
  const rememberChange=v=>{if(v!==value()){remember();paramSet(id,key,v)}};
  let update;
  if(Array.isArray(kn[1])){
    const s=dropdown(kn[1].map((n,j)=>[j,n]),value(),v=>rememberChange(+v));
    s.setAttribute('aria-label',name);box.append(s);box.classList.add('option');update=()=>s.value=String(value());
  }else{
    const [,min,max,step,def,unit,log]=kn;
    const limit=v=>+Math.max(min,Math.min(max,min+Math.round((v-min)/step)*step)).toFixed(7);
    const from=v=>log&&min>0?Math.log(v/min)/Math.log(max/min):(v-min)/(max-min);
    const to=f=>limit(log&&min>0?min*(max/min)**f:min+f*(max-min));
    const readout=el('output');
    if(compact){
      const slider=el('input');slider.type='range';slider.min=min;slider.max=max;slider.step=step;
      slider.setAttribute('aria-label',name);let saved=false;
      slider.oninput=()=>{if(!saved)remember();saved=true;paramSet(id,key,limit(+slider.value))};
      slider.onchange=slider.onblur=()=>saved=false;
      box.append(slider,readout);
      update=()=>{slider.value=value();readout.textContent=format(kn,value())};
    }else{
      const dial=el('div','rotor');dial.append(el('i'));dial.tabIndex=0;dial.setAttribute('role','slider');
      dial.setAttribute('aria-label',name);dial.setAttribute('aria-valuemin',min);dial.setAttribute('aria-valuemax',max);
      box.append(dial,readout);
      update=()=>{
        dial.style.setProperty('--turn',from(value())*270+'deg');readout.textContent=format(kn,value());
        dial.setAttribute('aria-valuenow',value());dial.setAttribute('aria-valuetext',readout.textContent)
      };
      let drag;
      box.onpointerdown=e=>{
        if(e.button!==0)return;
        box.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,f:from(value()),saved:false};
        dial.focus({preventScroll:true});box.classList.add('dragging');
      };
      box.onpointermove=e=>{
        if(!drag||!box.hasPointerCapture(e.pointerId))return;
        drag.f=Math.max(0,Math.min(1,drag.f+(drag.y-e.clientY+.46*(e.clientX-drag.x))/(e.shiftKey?1100:145)));
        drag.x=e.clientX;drag.y=e.clientY;
        const v=to(drag.f);
        if(v===value())return;
        if(!drag.saved){remember();drag.saved=true}
        paramSet(id,key,v);
      };
      box.onlostpointercapture=()=>{drag=null;box.classList.remove('dragging')};
      dial.onkeydown=e=>{
        const n=e.shiftKey?step:log?Math.max(step,value()*.05):Math.max(step,(max-min)/100);
        const v={ArrowLeft:value()-n,ArrowRight:value()+n,ArrowDown:value()-n,ArrowUp:value()+n,Home:min,End:max}[e.key];
        if(v!==undefined){e.preventDefault();rememberChange(limit(v))}
      };
    }
    box.ondblclick=()=>rememberChange(def);
  }
  if(!controls.has(token))controls.set(token,[]);
  controls.get(token).push(update);update();return box;
}
function paintSteps(m){
  const card=document.getElementById('mod-'+m.id);if(!card||m.type!=='seq')return;
  card.querySelectorAll('[data-step]').forEach(cell=>{
    const n=+cell.dataset.step;cell.classList.toggle('rest',m.steps[n]===null);
    cell.classList.toggle('unused',n>=m.params.length);
    cell.firstChild.textContent=m.steps[n]===null?'·':noteName(m.steps[n]);
    cell.lastChild.style.setProperty('--chance',m.chance[n]*100+'%');
    cell.lastChild.setAttribute('aria-pressed',m.steps[n]!==null)
  });
}
function steps(m){
  const cells=el('div','steps');
  for(let n=0;n<16;n++){
    const cell=el('div','step');cell.dataset.step=n;
    const pitch=button('',()=>editStep(m.id,n)),gate=button('',()=>{
      const current=getModule(m.id),on=current.steps[n]!==null;
      const previous=current.steps.slice(0,n).filter(k=>k!==null).at(-1);
      remember();current.steps[n]=on?null:previous??current.steps.find(k=>k!==null)??60;
      paintSteps(current);live.patch(current.id,{steps:current.steps.slice()});
    });
    pitch.title='Edit step '+(n+1);gate.title='Toggle step '+(n+1);gate.setAttribute('aria-label',gate.title);
    cell.append(pitch,gate);cells.append(cell);
  }
  return cells;
}
function editStep(id,n){
  const m=getModule(id),body=popup(m.name+' · Step '+(n+1));
  const note=dropdown([['rest','Rest'],...Array.from({length:128},(_,i)=>[i,noteName(i)])],m.steps[n]??'rest',()=>{});
  const sliders=[];
  for(const [label,v] of [['Probability',m.chance[n]],['Accent',m.accents[n]]]){
    const s=el('input');s.type='range';s.min=0;s.max=100;s.value=Math.round(100*v);
    const out=el('output');s.oninput=()=>out.textContent=s.value+'%';s.oninput();
    body.append(field(label,row(s,out)));sliders.push(s);
  }
  body.append(field('Note',note),row(button('Rest',()=>{note.value='rest';commit()}),button('Apply',commit,'primary')));
  function commit(){
    remember();m.steps[n]=note.value==='rest'?null:+note.value;
    m.chance[n]=sliders[0].value/100;m.accents[n]=sliders[1].value/100;
    paintSteps(m);live.patch(m.id,{steps:m.steps.slice(),chance:m.chance.slice(),accents:m.accents.slice()});closeDialog();
  }
}
function editScenes(m){
  let scenes=structuredClone(m.scenes),index=0;
  function render(){
    const body=popup('Arrangement · '+m.name,true),s=scenes[index];
    const scene=dropdown(scenes.map((a,i)=>[i,(i+1)+' · '+a.name]),index,v=>{index=+v;render()});
    const add=button('+ Section',()=>{
      scenes.forEach(a=>a.weights.push(0));
      scenes.push({...s,name:'Section '+(scenes.length+1),weights:scenes.map(()=>0).concat(0)});
      index=scenes.length-1;render()
    });
    add.disabled=scenes.length>=8;
    const del=button('Remove',()=>{scenes.splice(index,1);scenes.forEach(a=>a.weights.splice(index,1));index=0;render()});del.disabled=scenes.length<2;
    body.append(row(scene,add,del));
    const title=input(s.name,48);title.oninput=()=>s.name=title.value;
    body.append(field('Section name',title));
    const grid=el('div','fieldGrid');
    function number(object,key,label,min,max,step){
      const c=el('input');c.type='number';Object.assign(c,{min,max,step,value:object[key]});
      c.oninput=()=>object[key]=+c.value;grid.append(field(label,c));
    }
    for(const key of ['level','density','color'])number(s,key,key,0,1,.01);
    number(s,'bars','Bars',1,256,1);number(s,'transpose','Semitones',-24,24,1);
    body.append(grid,el('h3','','Where to next?'),el('p','','Relative weights choose the next section. Use zeros everywhere to move in order. A larger weight makes a destination more likely.'));
    const weights=el('div','fieldGrid');body.append(weights);
    scenes.forEach((a,j)=>{number(s.weights,j,a.name,0,100,1);weights.append(grid.lastChild)});
    const msg=el('p','error');
    body.append(msg,button('Apply arrangement',()=>{
      const test=capture();test.modules.find(k=>k.id===m.id).scenes=scenes;
      try{Project.normalize(test,Library)}catch(e){msg.textContent=e.message;return}
      closeDialog();transact(()=>getModule(m.id).scenes=scenes,'restart','Arrangement saved. Timeline restarted.');
    },'primary'));
  }
  render();
}

function portInfo(key){
  if(!key)return null;
  const [id,pin]=key.split('.'),m=getModule(id);
  if(!m)return null;
  const spec=Library[m.type],out=Object.hasOwn(spec.outs,pin);
  return {m,pin,out,type:(out?spec.outs:spec.ins)[pin]};
}
function portText(key){
  const p=portInfo(key);return p?p.m.name+' · '+p.pin:'';
}
function unplugOrSelect(key,shift=false){
  const a=portInfo(activePort),b=portInfo(key);
  if(activePort===key){clearCable();return}
  if(a&&a.out!==b.out){
    const from=a.out?activePort:key,to=a.out?key:activePort;
    RackNav.connect(from,to,shift);return;
  }
  if(!a&&!b.out&&project.cables.some(pair=>pair[1]===key)){
    RackNav.connect(null,key);return
  }
  activePort=key;
  RackNav.hold(b.out&&shift);
}
function wire(src,dst){
  const other=project.cables.filter(c=>c[1]!==dst);
  if(src)other.push([src,dst]);
  try{
    Project.order({...project,cables:other},Library);
    remember();project.cables=other;liveUpdate();drawWires();
    notify(src?portText(src)+' → '+portText(dst):'Unplugged '+portText(dst)+'. Undo restores it.');
    Studies.applyChange();advanceLesson();if(typeof Tutorials!=='undefined')Tutorials.sync();
    return true;
  }catch(e){fail(e)}
}
function clearCable(){
  RackNav.clear();
  Studies.clearFocus();
  activePort=hoverPort=pointerLine=watch=null;
  $('#trace').hidden=true;live.probe(null);notify();queueWires();
}
function jack(m,pin,type,out){
  const key=m.id+'.'+pin;
  const b=button('',e=>{if(e.detail===0)unplugOrSelect(key,e.shiftKey)},'jack '+type+(out?' send':' receive'));
  b.dataset.port=key;
  b.title=m.name+' · '+pin+' ('+type+(out?' output':' input')+')';
  b.setAttribute('aria-label',b.title);
  b.title+=' · Right-click or hold for connections';
  b.setAttribute('aria-haspopup','dialog');
  b.append(el('span','',pin.replace(/CV$/,'').replace('position','pos').replace('transpose','shift')),el('i'));
  b.onpointerenter=e=>{
    if(e.pointerType==='touch')return;
    hoverPort=key;watch=out?key:project.cables.find(c=>c[1]===key)?.[0];
    if(watch&&live.running){live.probe(watch);$('#trace').textContent=portText(watch);$('#trace').hidden=false}
    queueWires();
  };
  b.onpointerleave=()=>{hoverPort=watch=null;$('#trace').hidden=true;live.probe(null);queueWires()};
  let start,timer;
  function menu(){
    clearTimeout(timer);start=null;
    if(b.isConnected&&!modal.open)RackNav.menu(key);
  }
  b.oncontextmenu=e=>{e.preventDefault();if(!pointerLine)menu()};
  b.addEventListener('touchend',e=>{if(modal.open&&e.cancelable)e.preventDefault()},{passive:false});
  b.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    b.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY];
    if(e.pointerType==='touch')timer=setTimeout(menu,550);
  };
  b.onpointermove=e=>{
    if(!start||!b.hasPointerCapture(e.pointerId)||!e.isPrimary)return;
    if(!pointerLine&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<6)return;
    clearTimeout(timer);activePort=key;pointerLine={x:e.clientX,y:e.clientY};queueWires();
  };
  b.onpointerup=e=>{
    if(!start||!e.isPrimary)return;start=null;clearTimeout(timer);
    if(!pointerLine){unplugOrSelect(key,e.shiftKey);return}
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-port]');
    pointerLine=null;
    if(target&&target!==b)unplugOrSelect(target.dataset.port,e.shiftKey);
    else clearCable();
  };
  b.onpointercancel=b.onlostpointercapture=()=>{if(start){clearTimeout(timer);start=null;clearCable()}};
  return b;
}
function queueWires(){
  if(!wireFrame)wireFrame=requestAnimationFrame(()=>{wireFrame=0;drawWires()});
}
function drawWires(){
  RackNav.show();
  const svg=$('#wires'),base=$('#board').getBoundingClientRect(),pos=new Map();
  if(!base.width||!base.height)return;
  svg.setAttribute('viewBox','0 0 '+base.width+' '+base.height);
  const focus=activePort||hoverPort,selected=portInfo(activePort),plugged=new Set(project.cables.flat());
  for(const b of $$('.jack')){
    const k=b.dataset.port,box=b.lastChild.getBoundingClientRect(),panel=b.closest('.module').getBoundingClientRect();
    if(box.width)pos.set(k,{x:box.left+box.width/2-base.left,y:box.top+box.height/2-base.top,
      l:panel.left-base.left-4,r:panel.right-base.left+4,b:panel.bottom-base.top});
    const other=portInfo(k);
    b.classList.toggle('connected',plugged.has(k));
    b.classList.toggle('picked',k===activePort);
    b.classList.toggle('match',!!selected&&other.type===selected.type&&other.out!==selected.out);
  }
  const cold=[],hot=[];
  function path(a,b,type,active,hand=false,index=-1){
    if(!a||!b||!active&&wireMode===2)return;
    if(a.y>b.y&&!hand)[a,b]=[b,a];
    const {x,y}=a,u=b.x,v=b.y,sag=Math.min(47,24+Math.abs(u-x)*.052)*zoom;
    let d;
    if(Math.abs(y-v)<35*zoom||hand)d='M'+x+' '+y+' C'+x+' '+(y+sag)+' '+u+' '+(v+sag)+' '+u+' '+v;
    else{
      const side=Math.max(3,Math.min(base.width-3,(a.x<u?base.width-5:5)))+(type==='gate'?2:type==='cv'?-2:0);
      d='M'+x+' '+y+' C'+x+' '+(a.b+21*zoom)+' '+side+' '+(a.b+15*zoom)+' '+side+' '+(a.b+34*zoom)+
        ' L'+side+' '+(b.b-12*zoom)+' C'+side+' '+(b.b+25*zoom)+' '+u+' '+(v+32*zoom)+' '+u+' '+v;
    }
    (active?hot:cold).push('<g data-cable="'+index+'" class="'+type+'" opacity="'+(active?1:focus||Studies.tracing||traced.size ? .07 : wireMode===1 ? .17 : .64)+'"><path class="cordShade" d="'+d+'"/><path stroke-width="'+(active?3.3:2.5)+'" d="'+d+'"/></g>');
  }
  const traced=new Set($$('.pathJack').map(j=>j.dataset.port));
  for(const [i,[src,dst]] of project.cables.entries()){
    const active=Studies.tracing?Studies.highlight([src,dst]):focus===src||focus===dst||traced.has(src)&&traced.has(dst);
    path(pos.get(src),pos.get(dst),portInfo(src).type,active,false,i);
  }
  if(pointerLine&&selected)path(pos.get(activePort),{x:pointerLine.x-base.left,y:pointerLine.y-base.top},selected.type,true,true);
  svg.innerHTML=cold.join('')+hot.join('');
}
function shelfFocus(id){
  focusShelf=id;$('#target').value=id;
  $$('.shelf').forEach(s=>s.classList.toggle('chosen',s.dataset.shelf===id));
}
function moveModule(id,shelf,before){
  if(id===before)return;
  transact(()=>{
    const m=getModule(id);project.modules.splice(project.modules.indexOf(m),1);m.shelf=shelf;
    if(before)project.modules.splice(project.modules.indexOf(getModule(before)),0,m);
    else project.modules.push(m);
    focusShelf=shelf;
  },'none','Moved to '+getShelf(shelf).name+'.');
}
function dropZone(e,shelf,before){
  e.ondragover=ev=>{if(!ev.dataTransfer.types.includes('application/x-opensynthrack'))return;ev.stopPropagation();ev.preventDefault();e.classList.add('drop')};
  e.ondragleave=ev=>{if(!e.contains(ev.relatedTarget))e.classList.remove('drop')};
  e.ondrop=ev=>{
    ev.preventDefault();ev.stopPropagation();$$('.drop').forEach(n=>n.classList.remove('drop'));
    const data=ev.dataTransfer.getData('application/x-opensynthrack').split(':');
    if(data[0]==='move'&&getModule(data[1]))moveModule(data[1],shelf,before);
    if(data[0]==='add'&&Object.hasOwn(Library,data[1]))addModule(data[1],shelf,before);
  };
}
function dragSource(node,label){
  node.draggable=true;
  node.ondragstart=e=>{e.dataTransfer.setData('application/x-opensynthrack',label)};
  node.ondragend=()=>$$('.drop').forEach(n=>n.classList.remove('drop'));
}
function reveal(id){
  // Finish placing the newly rendered card before the next pointer event.
  const node=document.getElementById('mod-'+id);
  RackNav.expand(node);
  node?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  node?.animate([{outline:'2px solid #a8f7c9'},{outline:'2px solid transparent'}],{duration:1300});
}
function addModule(type,shelf=focusShelf,before){
  let id;
  if(transact(()=>{
    const m=Project.add(project,Library,type,shelf);id=m.id;focusShelf=shelf;
    if(before){project.modules.pop();project.modules.splice(project.modules.indexOf(getModule(before)),0,m)}
  },'wire',Library[type].name+' added. '+Library[type].patch)){
    if(window.innerWidth<=800)toggleLibrary(false);reveal(id);
  }
}
function chooseModule(m){
  if(selection.has(m.id))selection.delete(m.id);else selection.add(m.id);
  document.getElementById('mod-'+m.id).classList.toggle('selected',selection.has(m.id));
  groupBar();
}
function moduleCard(m){
  const spec=Library[m.type],card=el('section','module');card.id='mod-'+m.id;card.dataset.type=m.type;
  card.style.setProperty('--accent',colors[spec.category]);
  card.classList.toggle('bypassed',m.bypass);card.classList.toggle('compact',m.collapsed);
  card.classList.toggle('selected',selection.has(m.id));
  const head=el('div','modHead');
  const handle=el('strong','',m.name);handle.title=spec.name+' · Drag to move';dragSource(handle,'move:'+m.id);
  if(grouping){
    const chk=el('input');chk.type='checkbox';chk.checked=selection.has(m.id);chk.setAttribute('aria-label','Include '+m.name);
    chk.onchange=()=>chooseModule(m);head.append(chk);
  }
  const fold=button(m.collapsed?'+':'−',()=>transact(()=>m.collapsed=!m.collapsed,'none'),'icon');
  fold.title=m.collapsed?'Expand':'Collapse';
  const info=button('?',()=>moduleHelp(m.type,m),'icon');info.title='How to connect '+m.name;
  const menu=button('•••',()=>moduleMenu(m),'icon menu');menu.title='Rename, move, duplicate, bypass, pin or remove';
  head.append(handle,fold,info,menu);card.append(head);
  if(m.bypass)card.append(button('Bypassed · Enable',()=>transact(()=>m.bypass=false),'bypassFlag'));
  const opts=el('div','options'),bank=el('div','rotaries'),main=el('div','modBody');
  const pins=Object.keys(spec.ins).length+Object.keys(spec.outs).length;
  let count=0;
  if(!m.collapsed){
    for(const [key,kn] of Object.entries(spec.knobs)){
      if(Array.isArray(kn[1]))opts.append(knob(m,key));
      else{bank.append(knob(m,key));count++}
    }
    if(m.type==='clock'){
      const count=el('div','clockface');
      count.append(el('output','clockRate',project.bpm+' bpm'));
      for(let t=0;t<4;t++)count.append(el('i'));
      main.append(count);
    }
    const trial=Studies.get()?.trial;
    if(!m.bypass&&(['drive','tape','fuzz','tube','chop'].includes(m.type)||(trial?.[0]===m.id&&trial[1]==='bypass'))){
      const pedal=button('●  Engaged',()=>transact(()=>m.bypass=true),'small footswitch');
      pedal.title='Bypass to compare the clean input';main.append(pedal);
    }
    if(opts.children.length)main.append(opts);
    if(m.type==='pan'){
      const pad=el('div','pad');let changed=false;
      Speakers.pad(pad,m,(key,value)=>{
        if(!changed)remember();changed=true;paramSet(m.id,key,value);
      },()=>changed=false);
      main.append(pad);
    }
    Score.controls(m,main);
    if(m.type==='seq')main.append(steps(m));
    if(m.type==='arrange'){
      const b=button('Edit sections',()=>editScenes(m),'small');
      main.append(row(el('span','sceneName',m.scenes[0].name),b));
    }
    if(['sampler','granular'].includes(m.type)){
      const load=button(m.sampleName?'Replace file':'Load audio…',()=>loadSample(m.id),'small');
      const rec=button('● Record…',()=>{if(typeof Recorder!=='undefined')Recorder.open(m.id)},'small recBtn');
      rec.title='Record live from a microphone, instrument interface, or DAW virtual cable';
      const reset=button('Clear',()=>transact(()=>{delete m.pcm;delete m.sampleName}),'small');reset.disabled=!m.pcm;
      main.append(row(load,rec,reset),el('small','sampleName',m.sampleName||'Built-in bell'));
    }
    if(m.type==='state'){
      const names=[null,'tension','danger','health','focus'];
      const key=names[m.params.source];
      if(key){
        const wrap=el('div','stateTest');
        const lbl=el('small','',key.toUpperCase()+' (live test)');
        const sl=el('input');sl.type='range';sl.min=0;sl.max=1;sl.step=.01;sl.value=live.getState(key);
        const out=el('output','',Math.round(live.getState(key)*100)+'%');
        sl.oninput=()=>{live.setState(key,+sl.value);if(typeof Tutorials!=="undefined")Tutorials.signal(key,+sl.value);out.textContent=Math.round(+sl.value*100)+'%'};
        wrap.append(lbl,row(sl,out));
        main.append(wrap);
      }
    }
    if(count)main.append(bank);
    else if(!main.children.length)main.append(el('p','mini',spec.about));
    card.append(main);
  }
  const strip=el('div','jacks');
  for(const [pin,type] of Object.entries(spec.ins))strip.append(jack(m,pin,type,false));
  for(const [pin,type] of Object.entries(spec.outs))strip.append(jack(m,pin,type,true));
  card.append(strip);
  const width=Math.max(200,Math.min(m.collapsed?0:count,6)*58+20,pins*44+18,m.type==='seq'&&!m.collapsed?425:0);
  card.style.setProperty('--w',width+'px');
  card.onpointerdown=()=>shelfFocus(m.shelf);
  dropZone(card,m.shelf,m.id);
  return card;
}
function moduleMenu(m){
  const spec=Library[m.type],body=popup(m.name);
  const title=input(m.name),choose=dropdown(project.shelves.map(s=>[s.id,s.name]),m.shelf,()=>{});
  const apply=button('Apply',()=>{
    if(!title.value.trim())return;
    closeDialog();transact(()=>{m.name=title.value.trim();m.shelf=choose.value;focusShelf=m.shelf},'none');reveal(m.id);
  },'primary');
  const siblings=project.modules.filter(a=>a.shelf===m.shelf),index=siblings.indexOf(m);
  const left=button('← Earlier',()=>{closeDialog();moveModule(m.id,m.shelf,siblings[index-1].id)});
  const right=button('Later →',()=>{closeDialog();moveModule(m.id,m.shelf,siblings[index+2]?.id)});
  left.disabled=index===0;right.disabled=index===siblings.length-1;
  const copy=button('Duplicate',()=>{
    closeDialog();let dst;
    if(transact(()=>{
      const clone=Project.extract(project,[m.id],m.name,[]);
      [dst]=Project.insert(project,clone,Library,m.shelf);
      dst.name=(m.name.slice(0,89)+' copy');
    },'wire','Independent copy added. Wire its jacks to use it.'))reveal(dst.id);
  });
  const bypass=button(m.bypass?'Enable':'Bypass',()=>{closeDialog();transact(()=>m.bypass=!m.bypass)});
  const del=button('Remove',()=>{
    closeDialog();transact(()=>{
      project.modules=project.modules.filter(x=>x.id!==m.id);project.macros=project.macros.filter(a=>a.id!==m.id);
      project.cables=project.cables.filter(c=>!c.some(k=>k.split('.')[0]===m.id));
    },'wire','Module removed. Undo restores its cables.');
  },'danger');
  body.append(el('small','',spec.name+' / '+m.id),field('Display name',title),field('Shelf',choose),row(left,right,apply),
    row(copy,bypass,del));
  if(typeof StudioTools!=='undefined'){
    body.append(el('h3','','Saved settings (swap without unplugging)'));
    const saveName=input(m.name+' setting',64);
    const savePreset=button('Save setting',()=>{
      try{StudioTools.saveModulePreset(m,saveName.value);moduleMenu(getModule(m.id))}
      catch(e){fail(e)}
    },'small');
    body.append(row(saveName,savePreset));
    const list=StudioTools.listModulePresets(m.type);
    for(const item of list){
      const useBtn=button(item.name+(item.stock?' · starter':''),()=>{
        StudioTools.applyModulePreset(getModule(m.id),item);closeDialog();
      },'small grow');
      const r=row(useBtn);
      if(!item.stock)r.append(button('×',()=>{StudioTools.deleteModulePreset(m.type,item.idx);moduleMenu(getModule(m.id))},'icon danger'));
      body.append(r);
    }
  }
  body.append(el('h3','','Pin to the front panel'));
  for(const [key,kn] of Object.entries(spec.knobs)){
    const pinned=project.macros.find(a=>a.id===m.id&&a.key===key);
    const b=button(pinned?'Unpin':'Pin',()=>{
      const name=(m.name+' · '+kn[0]).slice(0,96);
      transact(()=>{
        if(pinned)project.macros=project.macros.filter(a=>a!==pinned);
        else project.macros.push({id:m.id,key,name});
      },'none');moduleMenu(getModule(m.id));
    },'small');
    body.append(row(el('span','grow',kn[0]),b));
  }
}
function editShelf(s){
  const body=popup('Shelf settings'),name=input(s.name),i=project.shelves.indexOf(s);
  const rename=button('Rename',()=>{if(!name.value.trim())return;closeDialog();transact(()=>s.name=name.value.trim(),'none')},'primary');
  function move(delta){
    closeDialog();transact(()=>{project.shelves.splice(i,1);project.shelves.splice(i+delta,0,s)},'none')
  }
  const up=button('Up',()=>move(-1)),down=button('Down',()=>move(1));
  up.disabled=!i;down.disabled=i===project.shelves.length-1;
  const remove=button('Remove empty shelf',()=>{
    closeDialog();transact(()=>project.shelves.splice(i,1),'none');
  },'danger');
  remove.disabled=project.shelves.length===1||project.modules.some(m=>m.shelf===s.id);
  body.append(field('Shelf name',name),row(up,down,rename),remove);
}
function renderShelves(){
  const parent=$('#shelves');parent.replaceChildren();scopeCache.clear();
  for(const [i,s] of project.shelves.entries()){
    const section=el('div','shelf');section.dataset.shelf=s.id;
    const title=button(s.name,()=>shelfFocus(s.id),'shelfName'),add=button('+ Module',()=>{shelfFocus(s.id);toggleLibrary(true);$('#search').focus({preventScroll:true})},'small');
    const list=project.modules.filter(m=>m.shelf===s.id);
    const header=row(el('small','number',String(i+1).padStart(2,'0')),title,el('small','',list.length+' modules'),el('span','grow'),add,button('•••',()=>editShelf(s),'icon'));
    header.classList.add('shelfTitle');
    const tray=el('div','tray');dropZone(tray,s.id);
    for(const m of list)tray.append(moduleCard(m));
    if(!list.length)tray.append(button('Drop a module here, or tap to browse the library',()=>{shelfFocus(s.id);toggleLibrary(true)},'emptyShelf'));
    section.append(header,tray);parent.append(section);RackNav.shelf(section);
    for(const m of list)if(m.type==='seq')paintSteps(m);
  }
  shelfFocus(focusShelf);
}
function refresh(){
  clearCable();controls.clear();projectHeader();
  if(!getShelf(focusShelf))focusShelf=project.shelves[0].id;
  for(const id of selection)if(!getModule(id))selection.delete(id);
  $('#target').replaceChildren(...project.shelves.map(s=>new Option('Add to · '+s.name,s.id)));
  $('#tempo').replaceChildren(knob(null,'bpm',true),knob(null,'swing',true));
  $('#levels').replaceChildren(knob(null,'intensity',true),knob(null,'master',true));
  $('#macros').replaceChildren(...project.macros.map(b=>knob(getModule(b.id),b.key,true,b.name)));
  $('#undo').disabled=!undoStack.length;$('#redo').disabled=!redoStack.length;
  renderShelves();groupBar();Studies.render();queueWires();Lounge.perform();advanceLesson();if(typeof Tutorials!=='undefined')Tutorials.sync();
}
function toggleLibrary(open){
  document.body.classList.toggle('libOpen',open);$('#libraryToggle').setAttribute('aria-pressed',open);
  if(open)renderCatalog();queueWires();
}
function renderCatalog(){
  const list=$('#catalog'),search=$('#search').value.toLowerCase().trim();
  const open=new Set(Array.from(list.querySelectorAll('details[open]')).map(d=>d.dataset.category));
  const first=!list.children.length;list.replaceChildren();
  for(const category of Object.keys(colors)){
    const entries=Object.entries(Library).filter(([type,s])=>s.category===category&&
      (!search||[category,s.name,type,s.about].join(' ').toLowerCase().includes(search)));
    if(!entries.length)continue;
    const group=el('details');group.dataset.category=category;group.open=!!search||open.has(category)||first&&category==='Sources';
    group.style.setProperty('--accent',colors[category]);
    const h=el('summary','',category);h.append(el('small','',entries.length));group.append(h);
    for(const [type,s] of entries){
      const b=button(s.name,()=>addModule(type),'addModule');b.dataset.add=type;b.title=s.about;
      dragSource(b,'add:'+type);
      const info=button('?',()=>moduleHelp(type),'icon');info.title='Learn about '+s.name;
      group.append(row(b,info));
    }
    list.append(group);
  }
  showInstruments(list,search);
  if(!list.children.length)list.append(el('p','mini','No matches. Try envelope, drum or filter.'));
  $('#total').textContent=Object.keys(Library).length;
}
