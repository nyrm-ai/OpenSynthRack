'use strict';
const Lounge=(()=>{
  const lib=MusicLibrary,history=ListeningHistory,key='opensynthrack.playlists.v1';
  let queuedEntry=false,ids=[],name='My queue',options=Collection.settings(),saved=[],filtered=[],artKey='',query='',scope='all';
  const pad=n=>String(Math.floor(n)).padStart(2,'0');
  const time=s=>s>=3600?Math.floor(s/3600)+':'+pad(s%3600/60)+':'+pad(s%60):Math.floor(s/60)+':'+pad(s%60);
  const modes={sequence:'In order',shuffle:'Shuffle',weighted:'Weighted',related:'Similar sounds',calm:'Wind down',explore:'Explore'};
  const note=msg=>{$('#listenNote').textContent=msg};
  const view=()=>document.body.dataset.view;
  function mode(which){
    if(!['build','perform','listen'].includes(which))return;
    document.body.dataset.view=which;
    for(const b of $$('#views [data-view]'))b.setAttribute('aria-pressed',b.dataset.view===which);
    if(which==='listen')render();
    else if(which==='perform')perform();
    else queueWires();
    window.scrollTo(0,0);
  }
  let visibleProject;
  function perform(){
    if(view()!=='perform'||visibleProject===project)return;
    visibleProject=project;
    const intro=$('#performIntro'),keys=$('#performKeys');
    intro.replaceChildren(el('small','','LIVE CONTROLS'),el('h1','',project.name));
    keys.replaceChildren();
    const pinned=new Set(project.macros.map(m=>m.id+'.'+m.key));
    for(const m of project.modules){
      const knobs=Object.keys(Library[m.type].knobs);
      const available=knobs.filter(k=>!pinned.has(m.id+'.'+k));
      if(!available.length)continue;
      const panel=el('details'),title=el('summary','',m.name);
      panel.open=!pinned.size&&keys.children.length<2;
      title.append(el('small','',Library[m.type].name));
      panel.append(title);
      panel.ontoggle=()=>{
        if(!panel.open||panel.children.length>1||visibleProject!==project)return;
        for(const key of available)panel.append(knob(m,key,true));
      };
      keys.append(panel);
    }
  }
  function paintCover(t){
    const key=t.art||t.id;
    if(key===artKey)return;artKey=key;
    const box=$('#art');box.replaceChildren();
    if(t.art&&/^data:image\/(?:jpeg|webp|png);base64,/.test(t.art)){
      const img=el('img');img.src=t.art;img.alt='Cover of '+t.album;box.append(img);return;
    }
    // A still, seeded print. No network art, animation loop or analyser.
    const canvas=el('canvas'),ctx=canvas.getContext('2d');
    canvas.width=canvas.height=560;
    const seed=Array.from(t.id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
    const hue=seed%360;
    const ink=(h,s,l)=>'hsl('+h+' '+s+'% '+l+'%)';
    ctx.fillStyle=ink(hue,34,15);ctx.fillRect(0,0,560,560);
    ctx.save();ctx.translate(280,280);ctx.rotate((seed%17-8)*.07);
    ctx.fillStyle=ink(hue+160,75,72);ctx.beginPath();ctx.arc(seed%202-100,-86,121,0,Math.PI*2);ctx.fill();
    for(let i=-30;i<84;i++){
      const y=i*7,a=seed%83+36;
      ctx.beginPath();ctx.moveTo(-460,450);
      for(let x=-460;x<=460;x+=4)ctx.lineTo(x,y+Math.sin(x/86+i*.037)*a+Math.cos(x/48+i*.072)*38);
      ctx.lineTo(460,450);
      ctx.fillStyle=ink(hue,34,15);ctx.fill();
      ctx.strokeStyle=ink(hue+i*1.35,53,Math.max(24,78-Math.abs(i)/1.2));ctx.lineWidth=2;ctx.stroke();
    }
    ctx.restore();box.append(canvas);
  }
  function tick(){
    if(view()!=='listen')return;
    const j=Deck.job,elapsed=j?.trackTime||(live.running&&lastStatus?lastStatus.frame/lastStatus.sr:0);
    $('#lpTime').textContent=[time(elapsed)+(j?' / ~'+time(j.length):''),j?(j.opt.total?time(Math.max(0,j.opt.total-j.elapsed))+' left':'Continuous'):queuedEntry?'Queue ready':'Single performance',Deck.ending?'Fading out':lastStatus?.mixing&&live.running?'Crossfade':''].filter(Boolean).join('   ·   ');
    $('#lpProgress').value=j?Math.min(1,elapsed/j.length):0;
  }
  function now(){
    if(view()!=='listen')return;
    const t=lib.currentTrack(),fav=history.isFavorite(t.id);
    paintCover(t);
    $('#lpAlbum').textContent=[t.album,t.composer,t.score.bpm+' BPM',t.key].filter(Boolean).join('   /   ');
    $('#lpTitle').textContent=project.name;
    $('#lpNotes').textContent=[t.notes||t.description||project.description,t.instructions].filter(Boolean).join(' ');
    $('#lpPause').textContent=live.running?(Deck.paused?'Resume':'Pause'):queuedEntry?'Play queue':'Play';
    $('#lpBack').disabled=$('#lpNext').disabled=!Deck.job;
    $('#lpFavorite').textContent=fav?'♥ Saved':'♡ Favorite';
    $('#lpFavorite').setAttribute('aria-pressed',fav);tick();
  }
  function filters(){
    const select=$('#collectionFilter');
    const values=new Map([['all','All music'],['favorites','Favorites'],['recent','Recent'],['examples','Musical examples']]);
    for(const t of lib.records)if(!t.score.study)values.set('album:'+t.albumId,t.folder&&t.folder!==t.album?t.folder+' / '+t.album:t.album);
    for(const t of lib.records)if(t.composer)values.set('artist:'+t.composer,'By '+t.composer);
    select.replaceChildren(...Array.from(values,([id,title])=>new Option(title,id)));
    if(!values.has(scope))scope='all';select.value=scope;
  }
  function list(){
    if(view()!=='listen')return;
    const recent=history.recent();
    const tracks=scope==='recent'?recent.map(id=>lib.byId.get(id)).filter(Boolean):lib.records;
    const words=query.toLowerCase().trim().split(/\s+/);
    filtered=tracks.filter(t=>{
      if(scope==='all'&&t.score.study&&!query)return false;
      if(scope==='examples'&&!t.score.study||scope==='favorites'&&!history.isFavorite(t.id))return false;
      if(scope.startsWith('album:')&&scope!=='album:'+t.albumId||scope.startsWith('artist:')&&scope!=='artist:'+t.composer)return false;
      const hay=[t.album,t.title,t.folder,t.composer,t.key,t.mode,t.score.description,...(t.tags||[])].join(' ').toLowerCase();
      return words.every(w=>hay.includes(w));
    });
    $('#matches').textContent=filtered.length+' tracks';
    const b=$('#songs');b.replaceChildren();
    let group,last;
    for(const t of filtered){
      if(last!==t.albumId){
        group=el('details');group.open=scope!=='all'||t.albumId!=='examples';last=t.albumId;
        const summary=el('summary','',[t.album,t.composer].filter(Boolean).join(' · '));
        group.append(summary);b.append(group);
        if(t.liner||t.credits)group.append(el('p','',[t.liner,t.credits].filter(Boolean).join(' · ')));
      }
      const start=button(t.title,()=>begin([t],0,true),'grow songLink');
      start.setAttribute('aria-current',String(t.index===current));
      start.title=t.file||t.score.description;
      const star=button(history.isFavorite(t.id)?'♥':'♡',()=>history.favorite(t.id,undefined,t),'icon');
      star.setAttribute('aria-label','Favorite '+t.title);
      const add=button('+',()=>append([t]),'icon');
      add.setAttribute('aria-label','Queue '+t.title);
      const line=row(start,el('small','',String(Math.round(t.score.bpm))),star,add);
      group.append(line);
    }
    if(!filtered.length)b.append(el('p','','Nothing here yet. Try All music or import a folder.'));
  }
  function persist(){
    try{localStorage.setItem(key,JSON.stringify({saved,draft:serialize()}))}
    catch{note('Storage unavailable. Export your playlist before closing this tab.')}
  }
  function serialize(){return Collection.playlist({format:1,name,tracks:ids,settings:options})}
  function recall(p){
    ids=p.tracks.slice();options={...p.settings};name=p.name;
    persist();queue();
  }
  function updateQueue(){
    const liveQueue=Deck.job;
    Deck.revise(ids.map(id=>lib.byId.get(id)).filter(Boolean));
    if(liveQueue&&!Deck.job)note('The current song will keep playing. Start a new queue when ready.');
    queue();persist();
  }
  function append(items){
    ids=ids.concat(items.filter(t=>t.title!=='Empty Rack').map(t=>t.id)).slice(0,1024);
    updateQueue();
  }
  function begin(items,i=0,single=false){
    if(!items.length)return note('No playable songs. Add music or reimport the missing folders.');
    if(single){
      askToReplace(()=>{
        if(live.recording||Score.seeking)return note('Finish recording or restoring first.');
        switchProject(items[0].score,items[0].index);
        if(!live.running)play();
      });
    }else{
      Deck.launch(items,i,options,name);
    }
  }
  function playQueue(i=0){
    const valid=ids.map(id=>lib.byId.get(id)).filter(Boolean);
    note('');if(valid.length!==ids.length)note('Unavailable scores skipped. Reimport their folders to bring them back.');
    begin(valid,ids.slice(0,i).filter(id=>lib.byId.has(id)).length);
  }
  function queue(){
    if(view()!=='listen')return;
    const q=$('#queueList');q.replaceChildren();
    $('#queueInfo').textContent=name+' · '+modes[options.order]+' · '+(options.total?time(options.total):'Continuous');
    const move=(i,j)=>{
      if(j>=0&&j<ids.length){const [id]=ids.splice(i,1);ids.splice(j,0,id);updateQueue()}
    };
    ids.forEach((id,i)=>{
      const t=lib.byId.get(id),go=button(t?.title||'Missing · '+id,()=>playQueue(i),'grow songLink');go.disabled=!t;
      const line=row(el('small','',pad(i+1)),go);
      for(const [label,action,tip] of [['↑',()=>move(i,i-1),'Move up'],['↓',()=>move(i,i+1),'Move down'],['×',()=>{ids.splice(i,1);updateQueue()},'Remove']]){
        const b=button(label,action,'icon');b.title=tip;b.setAttribute('aria-label',tip+' '+go.textContent);line.append(b);
      }
      if(Deck.job?.items[Deck.job.i]?.id===id)go.setAttribute('aria-current','true');
      q.append(line);
    });
    if(!ids.length)q.append(el('p','','Add tracks with + or play an entire selection. Set a time for each performance or let the composer choose.'));
    $('#beginQueue').disabled=!ids.length;
    $('#clearQueue').disabled=!ids.length;
  }
  function setup(){
    const body=popup('Timing & order',true),draft={...options},grid=el('div','fieldGrid');
    function choose(label,key,choices){
      const box=dropdown(Object.entries(choices),draft[key],v=>draft[key]=key==='bars'?Number(v):v);box.id='option-'+key;
      grid.append(field(label,box));
    }
    function number(label,key,min,max,scale=1){
      const box=el('input');box.type='number';box.min=min;box.max=max;box.step='any';box.id='option-'+key;
      box.value=draft[key]/scale;box.oninput=()=>draft[key]=box.valueAsNumber*scale;
      grid.append(field(label,box));
    }
    choose('Order','order',modes);
    choose('Repeat','repeat',{all:'Queue',off:'Off',one:'Track',album:'Current album'});
    choose('Performance','profile',{artist:'As written',canonical:'Canonical',living:'Living',unbound:'Unbound'});
    number('Shortest track · seconds','min',5,86400);
    number('Longest track · seconds','max',5,86400);
    number('Session · minutes (0 runs forever)','total',0,10080,60);
    choose('Transition','transition',{blend:'Crossfade',dip:'Fade through silence',cut:'Quick switch',artist:'Artist suggestion'});
    number('Fade · seconds','fade',0,30);
    choose('Change at','bars',{0:'Time limit',1:'Next bar',2:'2 bars',4:'4 bars',8:'8 bars',16:'16 bars'});
    const check=el('input');check.type='checkbox';check.checked=options.artistDuration;
    const msg=el('p','error');
    body.append(el('p','','For a one-hour mix, try 360 to 720 seconds per piece. For hour-long tracks, use 3600 twice and set the session to zero.'),grid,
      row(check,el('span','','Use suggested track durations when available')),
      el('p','','Use Fade through silence on slower devices. Fresh seeds require composer profiles. Editing a rack or recording keeps that performance open and ends automatic changes.'),msg,
      row(button('Apply',()=>{
        if([...grid.querySelectorAll('input')].some(x=>!x.value||!x.validity.valid)||draft.min>draft.max){msg.textContent='Check durations and make sure the shortest track fits the longest.';return}
        options=Collection.settings({...draft,artistDuration:check.checked});persist();queue();closeDialog();
        if(Deck.job)note('Timing saved for the next session. Play queue to restart now.');
      },'primary'),button('Cancel',closeDialog)));
  }
  function playlists(){
    const b=popup('Playlists'),title=input(name),err=el('p','error'),shelf=el('div');
    title.id='playlistName';
    const draw=()=>{
      shelf.replaceChildren();
      for(const p of saved)shelf.append(row(button(p.name+' · '+p.tracks.length,()=>{recall(p);closeDialog()},'grow'),
        button('Delete',()=>{if(confirm('Delete '+p.name+'?')){saved=saved.filter(q=>q!==p);persist();draw()}},'small')));
    };
    const save=exporting=>{
      if(!title.value.trim())return;
      name=title.value.trim();const data=serialize();
      if(exporting)downloadFile(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),fileName(name,'.playlist.json'));
      else saved=[data,...saved.filter(x=>x.name!==name)].slice(0,100);
      persist();queue();closeDialog();
    };
    const file=el('input');file.type='file';file.accept='.json';file.hidden=true;
    file.onchange=async()=>{
      try{
        if(file.files[0].size>1000000)throw Error('Playlist exceeds 1 MB');
        recall(Collection.playlist(JSON.parse(await file.files[0].text())));closeDialog();
      }catch(e){err.textContent=e.message}
    };
    b.append(field('Queue name',title),row(button('Save queue',()=>save(false),'primary'),button('Export JSON',()=>save(true)),button('Import…',()=>file.click())),file,
      el('p','','Saving an existing name replaces it. A playlist remembers order and timing. Share the score folders separately.'),err,shelf);
    draw();
  }
  function folders(){
    const b=popup('Music folders'),note=el('p'),area=el('div','dropAlbum','Drop an album folder here'),files=el('input');
    files.type='file';files.webkitdirectory=true;files.multiple=true;files.hidden=true;files.id='musicFiles';
    async function read(pending){
      try{
        note.textContent='Checking local scores…';
        const result=await pending;
        if(!result){note.textContent='Cancelled.';return}
        scope='album:'+result.albums[0].id;query='';$('#findMusic').value='';render();
        note.textContent='Loaded '+result.albums.length+' album(s). '+result.warnings.join(' • ');draw();
      }catch(e){note.textContent=e.message}
    }
    files.onchange=()=>{read(lib.collect(Array.from(files.files,f=>lib.asEntry(f,f.webkitRelativePath||f.name))));files.value=''};
    area.ondragover=e=>e.preventDefault();
    area.ondrop=e=>{e.preventDefault();read(lib.drop(e.dataTransfer))};
    const list=el('div');
    function draw(){
      list.replaceChildren();
      for(const a of lib.editable)list.append(row(el('span','grow',a.title),button('Forget',async()=>{
        if(!confirm('Remove this browser copy? The original files stay on disk.'))return;
        await lib.remove(a.id);draw();
      },'small')));
    }
    b.append(el('p','','Choose a folder of .opensynthrack.json scores. The browser keeps a copy here. Reimport after you change the files.'),area,files,row(button('Choose folder…',()=>files.click(),'primary'),button('Done',closeDialog)),note,list);
    if(lib.online())b.append(button('Refresh Music folder',async()=>{
      try{const warnings=await lib.refresh();note.textContent=warnings.join(' • ')||'Scanned the local Music folder.'}catch(e){note.textContent=e.message}
    }));
    draw();
  }
  function render(){
    if(view()!=='listen')return;
    filters();now();list();queue();
  }
  function init(){
    try{
      const data=JSON.parse(localStorage.getItem(key)||'{}');
      if(data.saved)saved=data.saved.map(Collection.playlist);
      if(data.draft)recall(Collection.playlist(data.draft));
    }catch{}
    $$('#views [data-view]').forEach(b=>b.onclick=()=>mode(b.dataset.view));
    const volume=$('#listenLevel');
    live.listenLevel=1;
    volume.oninput=()=>{
      live.listenLevel=+volume.value/100;
      $('#monitor output').textContent=volume.value+'%';
      $('#monitor').classList.toggle('reduced',live.listenLevel!==1);
      live.monitor?.gain.setTargetAtTime(live.listenLevel,live.ctx.currentTime,.015);
    };
    volume.ondblclick=()=>{volume.value=100;volume.oninput()};
    $('#instrumentShelf').onclick=()=>InstrumentShelf.open();
    $('#historyBtn').onclick=()=>history.open();
    $('#lpCatch').onclick=Score.open;
    $('#lpFavorite').onclick=()=>{const t=lib.currentTrack();history.favorite(t.id,undefined,t)};
    $('#lpPause').onclick=()=>live.running?Deck.pause():queuedEntry?playQueue():play();
    $('#lpBack').onclick=()=>Deck.skip(-1);
    $('#lpNext').onclick=()=>Deck.skip(1);
    $('#configureQueue').onclick=setup;
    $('#beginQueue').onclick=()=>playQueue();
    $('#clearQueue').onclick=()=>{ids=[];name='My queue';queuedEntry=false;updateQueue();now()};
    $('#savedQueues').onclick=playlists;
    $('#folders').onclick=folders;
    $('#playFolder').onclick=()=>{
      ids=filtered.filter(t=>t.title!=='Empty Rack').map(t=>t.id);name=$('#collectionFilter').selectedOptions[0].textContent;
      queue();persist();playQueue();
    };
    $('#queueFolder').onclick=()=>append(filtered);
    $('#collectionFilter').onchange=e=>{scope=e.target.value;list()};
    $('#findMusic').oninput=e=>{query=e.target.value;list()};
    for(const type of ['osr-library','opensynthrack:history-ready','opensynthrack:rating'])document.addEventListener(type,render);
    document.addEventListener('osr-transport',()=>{queuedEntry=false;now();list();queue()});
    setInterval(tick,500);
    history.init();
    MusicLibrary.init().then(()=>{
      if(location.hash==='#listen')mode('listen');
      if(location.hash.startsWith('#album=')){
        const id=new URLSearchParams(location.hash.slice(1)).get('album');
        const album=lib.records.filter(t=>t.albumId===id);
        if(!album.length)return;
        if(!live.running&&!dirty) switchProject(album[0].score,album[0].index);
        scope='album:'+id;queuedEntry=!live.running&&!dirty;mode('listen');
        ids=album.map(t=>t.id);name=album[0].album;
        options=Collection.settings({min:3600/ids.length,max:3600/ids.length,total:3600,repeat:'off',transition:'artist',artistDuration:true,profile:'living'});
        queue();
      }
    });
  }
  return {init,mode,perform,render};
})();
