'use strict';
function showLayout(){
  const layout=live.layout;
  $('#speakers').textContent=(Speakers.modes[layout.mode]||layout.mode)+(layout.fallback?' *':'')+' ▾';
  $('#speakers').title='Speaker setup'+(layout.fallback?' · Fallback active':'');
}
async function speakersDialog(){
  const body=popup('Speaker setup',true),panel=el('div');
  body.append(panel);panel.textContent='Checking speaker capacity…';
  try{
    await live.arm();showLayout();
    if(!panel.isConnected)return;
    Speakers.mount(panel,{settings:live.settings,maxChannels:live.capacity,
      onChange:settings=>{live.configure(settings,project);showLayout()},
      onTest:(index,layout)=>live.identify(index,layout)});
  }catch(e){panel.textContent=e.message}
}
async function play(){
  if(Deck.paused){Deck.pause();return}
  if(live.running||$('#play').disabled)return;
  $('#play').disabled=true;setState('Starting');
  try{
    if(!await live.start(project,Deck.job?.fade||0))return;
    Deck.start();
    showLayout();setState(live.muted?'Muted':'Playing');
    if(typeof Tutorials!=='undefined')Tutorials.sync();
    const noOutput=!project.modules.some(m=>['pan','output','direct'].includes(m.type)&&!m.bypass);
    if(noOutput)notify('No active output. Add Stereo Out or Spatial Pan and patch a sound into it.');
    else if(live.layout.fallback)notify('Speaker fallback active. Open speaker setup for the available channels.');
    else notify();
  }catch(e){live.stop();Deck.stop('error');setState('Stopped');fail(e)}
  finally{$('#play').disabled=false}
}
let recTimer=0;
function updateRecButton(){
  updatePauseButton();
  const b=$('#rec');if(!b)return;
  if(!live.recording){
    b.textContent='●  Rec';b.setAttribute('aria-pressed','false');b.classList.remove('recording');
    clearInterval(recTimer);recTimer=0;return;
  }
  const sec=Math.floor((Date.now()-(live._recStart||Date.now()))/1000);
  const mm=Math.floor(sec/60),ss=String(sec%60).padStart(2,'0');
  b.textContent='■  '+mm+':'+ss+' ('+(live._recStems?.length||2)+'ch)';
  if(take&&!take.folder)b.textContent+=' · '+Math.floor(live._recSize/1048576)+'/128 MiB';
  b.setAttribute('aria-pressed','true');b.classList.add('recording');
}
let take=null, finishing=null;
async function recordToFolder(){
  if(live.recording||finishing)return notify('Finish the current recording first.');
  try{
    const folder=await window.showDirectoryPicker({mode:'readwrite'});
    if(live.recording||finishing)return;
    closeDialog();
    await toggleRecord(folder);
  }catch(e){if(e.name!=='AbortError')fail(e)}
}
async function finishTake(){
  const t=take,res=await live.stopRecording(t.title);
  updateRecButton();
  if(!res)return;
  if(!t.folder){
    const name=fileName(t.title+' - Live',' ('+res.stems.length+'ch).wav');
    downloadFile(new Blob([res.bytes],{type:'audio/wav'}),name);
    showRecordingSheet(t.title+' - Live',name,res);
  }else{
    if(!res.empty){
      try{await t.write(res.bytes)}catch(e){t.failure(res.bytes,e)}
    }
    const body=popup('Long recording finished',true);
    body.append(el('p','',t.saved+' WAV parts saved in '+t.folder.name+'. Append in number order with no gap.'),
      el('pre','trackSheet',res.trackSheet),button('Done',closeDialog,'primary'));
  }
  if(t.reason)notify(t.reason);
  take=null;
}
async function toggleRecord(folder=null){
  if(!live.recording&&live.running&&(lastStatus?.mixing||lastStatus?.swapping||lastStatus?.revision!==live.revision))return notify('Wait for the track change to finish before recording.');
  if(Deck.paused||Deck.ending)return notify('Resume the performance before recording.');
  if(Score.seeking)return notify('Wait for the bookmark to finish rebuilding.');
  if(finishing)return finishing;
  if(live.recording){
    finishing=finishTake().catch(fail).finally(()=>{finishing=null});
    return finishing;
  }
  if(!live.running){await play();if(!live.running)return}
  try{
    const t={title:project.name,folder,saved:0,part:0};
    t.limit=()=>{
      t.reason=folder?'Disk writes fell behind. Stopped to protect this take.':'Reached the 128 MiB quick take limit. Use Project tools for long recording.';
      toggleRecord();
    };
    if(folder){
      const prefix=fileName(t.title,'')+' - '+crypto.randomUUID();
      t.write=async bytes=>{
        const name=prefix+' - '+String(++t.part).padStart(5,'0')+'.wav';
        const handle=await folder.getFileHandle(name,{create:true});
        const stream=await handle.createWritable();
        try{await stream.write(bytes);await stream.close();t.saved++}
        catch(e){await stream.abort().catch(()=>{});throw e}
      };
      t.failure=(bytes,e)=>{
        t.reason='Folder write failed. Check downloads for unsaved parts. '+e.message;
        downloadFile(new Blob([bytes],{type:'audio/wav'}),prefix+' - recovery '+t.part+'.wav');
        if(!finishing)toggleRecord();
      };
    }
    const stems=live.startRecording(project,true,t);
    take=t;
    updateRecButton();
    recTimer=setInterval(updateRecButton,500);
    notify('Recording '+stems.length+' channels. '+(folder?'Saving numbered parts in '+folder.name:'Quick take stops at 128 MiB. Project tools offers long recording.'));
  }catch(e){fail(e)}
}
async function stop(){
  Score.cancel();
  if(live.recording||finishing)await toggleRecord();
  live.stop();Deck.stop();setState('Stopped');
}
function scale(level){
  zoom=Math.max(.65,Math.min(1.6,+level.toFixed(2)));
  $('#shelves').style.zoom=zoom;$('#zoom').textContent=Math.round(zoom*100)+'%';
  $('#board').style.minWidth=Math.round(Math.max(1,zoom)*100)+'%';queueWires();
}
function shelfDialog(){
  const b=popup('Add a shelf'),name=input('Shelf '+(project.shelves.length+1));
  const add=button('Add shelf',()=>{
    if(!name.value.trim())return;
    let n=1;while(getShelf('shelf'+n))n++;
    const id='shelf'+n;
    closeDialog();if(transact(()=>{project.shelves.push({id,name:name.value.trim()});focusShelf=id},'none')){
      document.querySelector('[data-shelf="'+id+'"]').scrollIntoView({block:'center'});
      notify('New shelf selected. Choose a module from the library.');
    }
  },'primary');add.id='createShelf';
  b.append(field('Name',name),add);name.onkeydown=e=>{if(e.key==='Enter')add.click()};name.focus();name.select();
}
function boot(){
  projects=factoryBank(Library).map(p=>Project.normalize(p,Library));
  projects.push(...albumTracks.keys());
  Studies.init();
  $('#play').onclick=play;$('#pause').onclick=Deck.pause;$('#stop').onclick=stop;
  $('#rec').onclick=()=>toggleRecord();
  $('#mute').onclick=()=>{live.mute(!live.muted);ListeningHistory.mute(live.muted);setState(Deck.paused?'Paused':live.running?(live.muted?'Muted':'Playing'):'Ready')};
  $('#speakers').onclick=speakersDialog;
  modal.addEventListener('close',()=>live.stopTest());
  $('#new').onclick=()=>askToReplace(()=>switchProject({version:2,name:'Untitled'}));
  $('#save').onclick=()=>saveDialog();$('#extras').onclick=openExtras;
  $('#open').onclick=()=>$('#loadFile').click();
  $('#loadFile').onchange=e=>{openProject(e.target.files[0]);e.target.value=''};
  $('#sampleFile').onchange=e=>{readSample(e.target.files[0]);e.target.value=''};
  $('#learn').onclick=()=>{Lounge.mode('build');guide()};
  $('#prev').onclick=()=>choose(current<0?projects.length-1:(current+projects.length-1)%projects.length);
  $('#next').onclick=()=>choose((current+1)%projects.length);
  $('#preset').onchange=e=>choose(e.target.value);
  $('#glossaryBtn').onclick=()=>Glossary.browse();
  $('#undo').onclick=()=>rewind(undoStack,redoStack);
  $('#redo').onclick=()=>rewind(redoStack,undoStack);
  $('#libraryToggle').onclick=()=>toggleLibrary(!document.body.classList.contains('libOpen'));
  $('#dismiss').onclick=()=>toggleLibrary(false);
  $('#addShelf').onclick=shelfDialog;$('#selectGroup').onclick=selectBundle;
  $('#catchBtn').onclick=Score.open;
  $('#snapshotsBtn').onclick=()=>StudioTools.openSnapshotsDialog();
  $('#varyBtn').onclick=()=>StudioTools.openVaryDialog();
  $('#search').oninput=renderCatalog;$('#target').onchange=e=>shelfFocus(e.target.value);
  $('#zoomIn').onclick=()=>scale(zoom+.1);$('#zoomOut').onclick=()=>scale(zoom-.1);$('#zoom').onclick=()=>scale(1);
  $('#cableMode').onclick=()=>{
    wireMode=(wireMode+1)%3;$('#cableMode').textContent='Cables · '+['On','Dim','Off'][wireMode];queueWires();
  };
  const viewport=$('#viewport');
  let pan;
  viewport.onpointerdown=e=>{
    if(e.button!==1&&!(e.button===0&&e.altKey))return;
    if(e.button!==1&&e.target.closest('.dial,.jack,button,input,select,.modHead'))return;
    e.preventDefault();viewport.setPointerCapture(e.pointerId);
    pan={x:e.clientX,y:e.clientY,startX:viewport.scrollLeft,startY:window.scrollY};viewport.classList.add('panning');
  };
  viewport.onpointermove=e=>{
    if(pan){viewport.scrollLeft=pan.startX+pan.x-e.clientX;window.scrollTo(0,pan.startY+pan.y-e.clientY)}
  };
  viewport.onlostpointercapture=()=>{pan=null;viewport.classList.remove('panning')};
  document.addEventListener('keydown',e=>{
    if(modal.open)return;
    if(e.key==='Escape'){clearCable();if(innerWidth<801)toggleLibrary(false);return}
    if(e.target.closest('input,textarea,select'))return;
    if(e.ctrlKey||e.metaKey){
      const key=e.key.toLowerCase();
      if(['z','y','s','o'].includes(key)||(key==='r'&&!e.shiftKey)){
        e.preventDefault();
        $(key==='s'?'#save':key==='o'?'#open':key==='y'||key==='r'||e.shiftKey?'#redo':'#undo').click();
      }
    }else if(e.code==='Space'&&!e.repeat&&!e.target.closest('button,[role="slider"]')){
      e.preventDefault();live.running?stop():play()
    }
  });
  window.addEventListener('pagehide',()=>{stash();live.dispose()});
  window.addEventListener('resize',queueWires);
  matchMedia('(max-width:800px)').addEventListener('change',e=>toggleLibrary(!e.matches));
  new ResizeObserver(queueWires).observe($('#board'));
  const code=location.hash.slice(1).toLowerCase();
  const initial=projects.findIndex(p=>p.study===code || (!p.study && p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')===code));
  if(initial>=0)switchProject(projects[initial],initial);
  else if(Studies.has(code))Studies.open(code);
  else switchProject(projects[0],0);
  toggleLibrary(innerWidth>800);showLayout();readyForRecovery=true;
  notify(Studies.get()?'Press Play to listen. A and B compare one change in this patch.':'Press Play for '+project.name+'. Explore the numbered examples, Module basics, or choose Learn for a guided build.');
}
try{boot();RackNav.init();Lounge.init();if(typeof InstrumentShelf!=='undefined')InstrumentShelf.init()}catch(e){fail(e);console.error(e);throw e}
