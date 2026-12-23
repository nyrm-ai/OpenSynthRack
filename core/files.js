'use strict';
const recoveryKey='opensynthrack.recovery.v2',bundleKey='opensynthrack.instruments.v2';
let bundles=[],recoveryTimer,readyForRecovery=false,loadToModule=null;
try{for(const raw of JSON.parse((localStorage.getItem(bundleKey) ?? localStorage.getItem('stillwell.instruments.v2'))||'[]'))bundles.push(Project.bundle(raw,Library))}catch{}
function stash(){
  if(!readyForRecovery||!dirty)return;
  try{localStorage.setItem(recoveryKey,JSON.stringify(project))}
  catch{$('#projectTag').textContent='Edited · Save to disk'}
}
function scheduleRecovery(){
  clearTimeout(recoveryTimer);
  recoveryTimer=setTimeout(stash,900);
}
function downloadFile(blob,name){
  const url=URL.createObjectURL(blob),a=el('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function fileName(title,extension){
  const stem=title.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').replace(/[. ]+$/,'').replace(/\.(?:opensynthrack|stillwell)(\.instrument)?\.json$/i,'');
  return (stem||'OpenSynthRack')+extension;
}
function saveJSON(data){
  const isBundle=data.kind==='subrack';
  downloadFile(new Blob([Project.stringify(data,Library)],{type:'application/json'}),
    fileName(data.name,isBundle?'.opensynthrack.instrument.json':'.opensynthrack.json'));
}
function askToReplace(fn){
  if(!dirty){fn();return}
  projectHeader();
  const body=popup('Keep your changes?');
  body.append(el('p','','Save a named project file before leaving '+project.name+' or discard your unsaved edits.'),
    row(button('Cancel',closeDialog),button('Discard',()=>{closeDialog();fn()},'danger'),button('Save first',()=>saveDialog(fn),'primary')));
}
function saveDialog(after){
  const body=popup('Save project'),name=input(project.name),desc=input(project.description,1000),msg=el('p','error');
  const details=el('details','profileChoices');
  const profiles=dropdown([['keep',project.profiles?'Keep authored profiles':'Keep current settings'],
    ['seed','Fresh seeds only'],['ranges','Fresh seeds and bounded controls'],['off','Remove profiles']],'keep',renderProfiles);
  profiles.id='saveProfiles';
  const ranges=el('div','fieldGrid');
  const inputs={};
  for(const [key,title,lo,hi,delta] of [['bpm','Tempo',40,200,6],['swing','Swing',0,.48,.04],['intensity','Intensity',0,1,.16]]){
    const x=el('input');
    x.type='number';x.min=0;x.max=hi-lo;x.step='any';x.value=delta;
    inputs[key]={x,lo,hi};
    ranges.append(field(title+' ±',x));
  }
  function renderProfiles(){ranges.hidden=profiles.value!=='ranges'}
  details.append(el('summary','','Playback profiles'),profiles,
    el('p','','Canonical keeps this take’s starting settings. Living draws a fresh seed with half the allowed variation. Unbound can use the full range.'),ranges);
  renderProfiles();
  function commit(){
    try{
      const candidate={...project,name:name.value.trim(),description:desc.value};
      if(profiles.value==='off')delete candidate.profiles;
      if(['ranges','seed'].includes(profiles.value)){
        candidate.profiles={canonical:{seed:project.seed},living:{},unbound:{}};
        if(profiles.value==='ranges')for(const [key,{x,lo,hi}] of Object.entries(inputs)){
          if(!x.value||!x.validity.valid)throw Error('Check the '+key+' range.');
          for(const [kind,factor] of [['living',.5],['unbound',1]]){
            const delta=factor*x.valueAsNumber;
            candidate.profiles[kind][key]=[Math.max(lo,project[key]-delta),Math.min(hi,project[key]+delta)];
          }
        }
      }
      const next=Project.normalize(candidate,Library);
      saveJSON(next);Studies.adopt();project.name=next.name;project.description=next.description;
      if(next.profiles)project.profiles=next.profiles;else delete project.profiles;
      stash();clearTimeout(recoveryTimer);dirty=false;current=-1;projectHeader();closeDialog();
      notify('Download requested · '+fileName(next.name,'.opensynthrack.json')+'. Check your browser downloads.');
      if(typeof after==='function')after();
    }catch(e){msg.textContent=e.message}
  }
  const save=button('Save file',commit,'primary');save.id='saveFile';name.id='fileName';
  body.append(field('Project name',name),field('Notes',desc),el('p','','The file includes all shelves, controls, cables, sequences, arrangement, seed and imported sounds. Device settings stay on this computer.'),details,msg,row(button('Cancel',closeDialog),save));
  name.onkeydown=e=>{if(e.key==='Enter')commit()};name.focus();name.select();
}
function openExtras(){
  const body=popup('Project tools');
  const seed=el('input');seed.type='number';seed.min=1;seed.max=4294967295;seed.value=project.seed;
  const dice=button('Shuffle',()=>seed.value=1+Math.floor(Math.random()*4294967295));
  const set=button('Set seed',()=>{
    if(!Number.isInteger(+seed.value)||+seed.value<1||+seed.value>4294967295){seed.reportValidity();return}
    closeDialog();transact(()=>project.seed=+seed.value,'restart','Seed set. Press Play from the beginning to repeat the sequence.');
  });set.id='setSeed';seed.id='seed';
  const restore=button('Recover edits',()=>{
    try{
      const data=Project.parse((localStorage.getItem(recoveryKey) ?? localStorage.getItem('stillwell.recovery.v2'))||'',Library);
      closeDialog();askToReplace(()=>switchProject(data,-1,true));
    }catch(e){notify('No recoverable project in this browser.',true);closeDialog()}
  });
  const seconds=dropdown([15,30,60,120,180].map(n=>[n,n+' seconds']),30,()=>{});
  const render=button('Export stereo WAV',async()=>{
    const captured=capture();render.disabled=multi.disabled=true;status.textContent='Rendering stereo WAV locally…';
    try{
      const bytes=await exportAudio(captured,+seconds.value);
      downloadFile(new Blob([bytes],{type:'audio/wav'}),fileName(captured.name,'.wav'));
      status.textContent='Stereo WAV download requested.';notify(status.textContent);
    }catch(e){status.textContent=e.message;fail(e)}
    finally{render.disabled=multi.disabled=false}
  },'primary');render.id='wav';
  const stemsPreview=discoverStems(project,Library);
  const multi=button('Export multi-track WAV ('+stemsPreview.length+'ch · Audacity)',async()=>{
    const captured=capture();render.disabled=multi.disabled=true;status.textContent='Rendering '+stemsPreview.length+'-channel Audacity WAV locally…';
    try{
      const res=await exportMultiTrack(captured,+seconds.value);
      const outName=fileName(captured.name,' ('+res.stems.length+'ch).wav');
      downloadFile(new Blob([res.bytes],{type:'audio/wav'}),outName);
      showRecordingSheet(captured.name,outName,res);
    }catch(e){status.textContent=e.message;fail(e)}
    finally{render.disabled=multi.disabled=false}
  });multi.id='wavMulti';
  const status=el('p');
  body.append(row(button('Save As…',()=>saveDialog()),restore),el('p','','Recovery keeps one local draft when storage allows. Save a file for a portable copy.'),
    field('Performance seed',seed),row(dice,set),el('p','','Use the same seed and wiring to replay the same sequence from the start. Changing seed restarts a playing rack.'),
    el('h3','','Audition & multi-track export (Audacity-ready)'),
    el('p','','48 kHz 16-bit PCM WAV with a short end fade. Multi-track puts the Master stereo mix on channels 1–2 plus every separate voice and output stem on its own channel so you can remix in Audacity.'),
    row(seconds,render,multi),status,
    ...(window.showDirectoryPicker ? [button('Long recording to folder…',recordToFolder),
      el('p','','Choose a folder for continuous recording in numbered 64 MiB WAV parts. Press Rec or Stop to save the last part. Keep this rack open until saving finishes.')] :
      [el('p','','Quick recording stops at 128 MiB. Open in desktop Chrome for long recordings to a folder.')]),
    el('h3','','Game music cartridge (stripped-down headless JS)'),
    el('p','','Export this composition without any UI, knobs, or unused modules — just a tiny standalone script your game drives with music.update({ hp, enemies, boss }).'),
    row(button('Test & export Game Cartridge…',()=>openCartridgeDialog(),'primary')));
  try{
    const legacy=JSON.parse(localStorage.getItem('stillwell.patches.v1')||'[]');
    if(legacy.length){
      const pick=dropdown(legacy.map((s,j)=>[j,s.name]),0,()=>{});
      body.append(el('h3','','Classic patches'),row(pick,button('Import',()=>{
        try{const p=Project.normalize(legacy[+pick.value],Library);closeDialog();askToReplace(()=>switchProject(p,-1,true))}
        catch(e){status.textContent=e.message}
      })));
    }
  }catch{}
}
function installBundle(b){
  let targets;
  if(transact(()=>{targets=Project.insert(project,b,Library,focusShelf)},'wire',b.name+' added with new independent modules.')){
    if(innerWidth<801)toggleLibrary(false);reveal(targets[0].id);
  }
}
function storeBundle(b){
  bundles.push(b);let saved=true;
  try{localStorage.setItem(bundleKey,JSON.stringify(bundles))}catch{saved=false}
  renderCatalog();return saved;
}
function groupBar(){
  $('#selectGroup').textContent=grouping?'Finish ('+selection.size+')':'Sub-rack';
  document.body.classList.toggle('grouping',grouping);
  if(grouping)notify('Check modules to keep together, then choose Finish. Internal cables and pinned knobs are included.');
}
function selectBundle(){
  if(!grouping){grouping=true;selection.clear();refresh();groupBar();return}
  function cancel(){closeDialog();grouping=false;selection.clear();refresh()}
  if(!selection.size){cancel();return}
  const body=popup('Save a sub-rack'),name=input('My instrument'),msg=el('p','error');
  const commit=button('Save instrument',()=>{
    try{
      const b=Project.extract(project,Array.from(selection),name.value.trim());
      saveJSON(b);const local=storeBundle(b);cancel();
      notify(local?'Instrument added to the library. A portable file was requested.':'Instrument available for this session. Keep the downloaded file.');
    }catch(e){msg.textContent=e.message}
  },'primary');commit.id='saveBundle';
  body.append(el('p','',selection.size+' modules. Cables leading outside the selection will be left unconnected.'),
    field('Instrument name',name),msg,row(button('Cancel selection',cancel),commit));name.focus();name.select();
}
function showInstruments(list,search){
  if(!bundles.length)return;
  const group=el('details');group.open=true;group.dataset.category='instruments';group.style.setProperty('--accent','#a1ecd0');
  group.append(el('summary','','My instruments'));
  for(const [j,b] of bundles.entries()){
    if(search&&!b.name.toLowerCase().includes(search))continue;
    const add=button(b.name,()=>installBundle(b),'addModule');add.dataset.instrument=j;
    const menu=button('•••',()=>{
      const box=popup(b.name);
      box.append(el('p','',b.modules.length+' modules and '+b.cables.length+' internal cables.'),
        row(button('Export copy',()=>saveJSON(b)),button('Forget locally',()=>{
          bundles.splice(j,1);
          try{localStorage.setItem(bundleKey,JSON.stringify(bundles))}catch{}
          renderCatalog();closeDialog()
        },'danger')));
    },'icon');
    group.append(row(add,menu));
  }
  if(group.children.length>1)list.prepend(group);
}
async function openProject(file){
  if(!file)return;
  try{
    if(file.size>Project.limits.bytes)throw Error('This file exceeds the project limit of 20 MB.');
    const data=Project.parse(await file.text(),Library);
    if(data.kind==='subrack'){
      storeBundle(data);installBundle(data);return;
    }
    askToReplace(()=>{switchProject(data);notify('Opened '+data.name+'.')});
  }catch(e){fail(e)}
}
function loadSample(id){loadToModule=id;$('#sampleFile').click()}
async function readSample(file){
  if(!file)return;
  const target=getModule(loadToModule);
  try{
    if(file.size>32*1024*1024)throw Error('Please use a short audio file up to 32 MB.');
    notify('Decoding '+file.name+'…');
    const ctx=new OfflineAudioContext(1,1,48000);
    const audio=await ctx.decodeAudioData(await file.arrayBuffer());
    if(audio.duration>30)throw Error('Use a sample of 30 seconds or less.');
    if(getModule(loadToModule)!==target)throw Error('Please select the sample again after editing the rack.');
    const mono=new Float32Array(audio.length);
    for(let ch=0;ch<audio.numberOfChannels;ch++){
      const samples=audio.getChannelData(ch);
      for(let n=0;n<mono.length;n++)mono[n]+=samples[n]/audio.numberOfChannels;
    }
    const pcm=Project.encode(mono);
    transact(()=>{target.pcm=pcm;target.sampleName=file.name},'wire','Embedded '+file.name+' in the project.');
  }catch(e){fail(e)}
}
function showRecordingSheet(title,wavFileName,res){
  const body=popup('Multi-track WAV ready ('+res.stems.length+' channels)',true);
  body.append(
    el('p','','Downloaded '+wavFileName+' ('+(res.bytes.byteLength/1048576).toFixed(2)+' MB, '+res.sr+' Hz PCM16). Drag it straight into Audacity to edit each voice on its own aligned track!'),
    el('pre','trackSheet',res.trackSheet),
    row(
      button('Download track list (.txt)',()=>{
        downloadFile(new Blob([res.trackSheet+'\n'],{type:'text/plain'}),fileName(title,'.tracks.txt'));
      }),
      button('Done',closeDialog,'primary')
    )
  );
  notify('Downloaded '+wavFileName+' ('+res.stems.length+' channels).');
}
function openCartridgeDialog(){
  const captured=capture();
  const compiled=Cartridge.compile(captured,Library);
  const body=popup('Game Music Cartridge · '+captured.name,true);
  body.append(
    el('p','','Stripped down to '+compiled.usedModules.length+' audio modules ('+(compiled.bytes/1024).toFixed(1)+' KB total, zero UI, zero external files). Your game simply passes plain state like { hp, enemies, boss } and the cartridge smoothly transforms the music.'),
    el('h3','','Test compound game states live on this rack')
  );
  const hp=el('input');hp.type='range';hp.min=0;hp.max=100;hp.value=100;hp.id='cartHp';
  const hpOut=el('output','','100%');
  const en=el('input');en.type='range';en.min=0;en.max=5;en.value=0;en.id='cartEnemies';
  const enOut=el('output','','0');
  const boss=el('input');boss.type='checkbox';boss.id='cartBoss';
  const readout=el('pre','trackSheet','');readout.id='cartReadout';
  function applySim(){
    hpOut.textContent=hp.value+'%';enOut.textContent=en.value;
    const gs={hp:+hp.value/100,enemies:+en.value,boss:boss.checked};
    const mapped=Cartridge.evaluateGameState(gs,captured,compiled.endpoints);
    readout.textContent='Active mood: '+mapped.mood+'\nGame input:  '+JSON.stringify(gs)+'\nMapped targets:\n'+JSON.stringify(mapped,null,2);
    if(live.running){
      live.param(null,'intensity',mapped.intensity);
      for(const [k,v] of Object.entries(mapped.state))live.setState(k,v);
      for(const [tok,v] of Object.entries(mapped.params)){
        const [id,key]=tok.split('.');live.param(id,key,v);
      }
    }
  }
  const setSim=(h,e,b)=>{hp.value=h;en.value=e;boss.checked=b;if(!live.running)play().then(applySim);else applySim()};
  hp.oninput=en.oninput=boss.onchange=applySim;
  const presetsRow=row(
    button('Exploration',()=>setSim(100,0,false),'small'),
    button('Boss Battle',()=>setSim(80,3,true),'small'),
    button('Low HP + Boss!',()=>setSim(18,3,true),'small'),
    button('Low HP + Cleared',()=>setSim(18,0,false),'small')
  );
  const dlCart=button('Download '+compiled.fileName,()=>{
    downloadFile(new Blob([compiled.code],{type:'text/javascript'}),compiled.fileName);
    notify('Downloaded standalone game cartridge '+compiled.fileName+' ('+(compiled.bytes/1024).toFixed(1)+' KB).');
  },'primary');dlCart.id='downloadCartridge';
  const dlDemo=button('Download test page (.html)',()=>{
    const html=Cartridge.makeDemoHTML(compiled.fileName,captured.name);
    downloadFile(new Blob([html],{type:'text/html'}),fileName(captured.name,'-game-test.html'));
  });
  const bossLbl=el('label','basicsToggle');bossLbl.append(boss,document.createTextNode('Boss present'));
  body.append(
    field('Player HP',row(hp,hpOut)),
    field('Nearby enemies',row(en,enOut)),
    bossLbl,
    presetsRow,
    readout,
    row(dlCart,dlDemo,button('Close',closeDialog))
  );
  applySim();
}
