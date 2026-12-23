'use strict';
// Local transport observations and explicit discoveries. No worklet, network or device identifiers.
const ListeningHistory=(()=>{
  const version=1, engineVersion='0.5.0', setting='opensynthrack.history.enabled.v1';
  const ratings=new Map(), plays=new Map(), moments=new Map(), pending=new Set();
  let db,ready,enabled=true,session,clock,previous=null,lastInteraction=-Infinity,warning='';
  const uid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
  const stamp=()=>new Date().toISOString();
  const now=()=>performance.now();
  const limited=(s,n=160)=>String(s??'').slice(0,n);
  const unique=values=>[...new Set(values.filter(Boolean))];
  const newest=(a,b)=>b.started.localeCompare(a.started);
  const changed=()=>document.dispatchEvent(new Event('opensynthrack:rating'));
  function warn(message){
    warning=message;
    const status=document.getElementById('historyWarning');
    if(status)status.textContent=warning;
  }
  // Keep the large replay plans separate. Opening the statistics view never reads samples.
  function transaction(stores,mode,job){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(stores,mode);
      tx.onabort=()=>reject(tx.error||new Error('Could not update local storage.'));
      const req=job(key=>tx.objectStore(key));
      tx.oncomplete=()=>resolve(req?.result);
    });
  }
  const read=(name,id)=>transaction([name],'readonly',table=>
    id===undefined?table(name).getAll():table(name).get(id));
  function track(promise){
    pending.add(promise);
    promise.finally(()=>pending.delete(promise)).catch(()=>{});
    return promise;
  }
  function write(stores,job){
    const commit=()=>db?transaction(stores,'readwrite',job):Promise.reject();
    return track((db?commit():init().then(commit)).then(()=>true,()=>{
      warn('Storage unavailable or full. Recent changes may last only in this tab. Export anything you want to keep.');
      return false;
    }));
  }
  const put=(name,item)=>write([name],table=>table(name).put(item));
  async function hydrate(){
    try{
      db=await new Promise((resolve,reject)=>{
        const request=indexedDB.open('opensynthrack-listening',version);
        request.onupgradeneeded=()=>{
          for(const name of ['plays','ratings','moments','plans'])request.result.createObjectStore(name,{keyPath:'id'});
        };
        request.onerror=()=>reject(request.error);
        request.onsuccess=()=>resolve(request.result);
      });
      db.onversionchange=()=>{db.close();db=null;warn('Storage changed in another tab. Reload to reconnect.')};
      const tasks=[['ratings',ratings],['moments',moments],['plays',plays]];
      await Promise.all(tasks.map(async([name,map])=>{
        for(const item of await read(name))if(!map.has(item.id))map.set(item.id,item);
      }));
    }catch{
      warn('Browser storage is unavailable. Your listening record will last only in this tab.');
    }
    document.dispatchEvent(new Event('opensynthrack:history-ready'));
  }
  function init(){
    if(ready)return ready;
    try{enabled=localStorage.getItem(setting)!=='0'}catch{enabled=false}
    ready=hydrate();
    live.onHistoryMessage=message=>{
      if(!session)return;
      const {type,id,key,value,name,data}=message;
      if(type==='param')adjust(id,key,value);
      if(type==='mute')mute(value);
      if(type==='hold')pause(value);
      if(type==='state')event('external',{key:limited(name,64),value});
      if(type==='patch'){
        const changes={};
        for(const [k,v] of Object.entries(data||{})){
          if(typeof v==='boolean'||typeof v==='number')changes[k]=v;
          if(k==='params')changes.params={...v};
          if(['steps','chance','accents'].includes(k)&&Array.isArray(v))changes[k]=v.slice(0,64);
        }
        event('patch',{id,changes});
      }
      if(type==='wire')event('rewire');
    };
    const interact=()=>{tick();lastInteraction=now()};
    // Intentionally ignore keys, pointer locations and text.
    for(const key of ['pointerdown','keydown'])document.addEventListener(key,interact,{capture:true,passive:true});
    document.addEventListener('visibilitychange',()=>{tick();if(session){clock.hidden=document.hidden;checkpoint()}});
    window.addEventListener('pagehide',()=>end('closed'));
    window.addEventListener('storage',e=>{if(e.key===setting)setEnabled(e.newValue!=='0',false)});
    setInterval(()=>{if(session){tick();checkpoint()}},15000);
    return ready;
  }
  function setEnabled(value,save=true){
    if(!value)end('disabled');
    enabled=!!value;
    if(save)try{localStorage.setItem(setting,enabled?'1':'0')}catch{warn('The collection setting could not be saved.')};
  }
  async function hash(score){
    const data=new TextEncoder().encode(JSON.stringify(score));
    return 'sha256:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
  }
  function metadata(meta){
    const title=limited(meta.title||meta.score?.name||'Untitled');
    const album=limited(meta.album),composer=limited(meta.composer);
    return {trackId:limited(meta.id||title,1024),title,album,composer,
      albumId:limited(meta.albumId||album,1024),composerId:limited(meta.composerId||composer,1024),
      compositionVersion:limited(meta.version||meta.score?.version||'',80),
      tags:unique(Array.isArray(meta.trackTags||meta.tags)?(meta.trackTags||meta.tags).map(t=>limited(t,64)):[]).slice(0,64)};
  }
  function start(meta={}){
    init();end('switch');
    if(!enabled)return;
    const score=meta.score||project, details=metadata({...meta,score});
    const selection=limited(meta.selection||'manual',40);
    const manual=['manual','replay','restart','bookmark'].includes(selection);
    const row=session={id:uid(),...details,engineVersion,contentHash:null,seed:score.seed,
      mode:limited(meta.mode||'Build'),playlist:limited(meta.playlist),transition:limited(meta.transition),
      profile:limited(meta.profile),selection,manual,
      replay:manual&&(selection==='replay'||selection==='restart'||details.trackId===previous),
      instruments:unique((score.modules||[]).filter(m=>['Sources','Drums'].includes(Library[m.type]?.category))
        .map(m=>limited(m.name))),initialState:live.state(),
      started:stamp(),stopped:null,elapsedMs:0,playbackMs:0,activeMs:0,engagedMs:0,
      runsMs:[],events:[],droppedEvents:0,rating:ratings.get(details.trackId)?.value||0};
    if(manual)lastInteraction=now();
    clock={last:now(),hidden:document.hidden,paused:!!meta.paused,muted:!!live.muted,run:0};
    if(clock.muted)event('mute',{value:true});
    if(clock.paused)event('pause',{value:true});
    checkpoint();
    // Preserve the start state before the first live edit. Never resurrect a deleted row.
    track(hash(score).then(digest=>{
      row.contentHash=digest;
      const stored=plays.get(row.id);
      if(stored){stored.contentHash=digest;return put('plays',stored)}
    }).catch(()=>warn('This browser could not calculate the score fingerprint.')));
  }
  function tick(){
    if(!session)return;
    const next=now(),dt=Math.max(0,next-clock.last);
    session.elapsedMs+=dt;
    if(!clock.paused){
      session.playbackMs+=dt;
      if(!clock.muted){
        session.activeMs+=dt;
        clock.run+=dt;
        if(!clock.hidden)session.engagedMs+=Math.max(0,Math.min(next,lastInteraction+60000)-clock.last);
      }
    }
    clock.last=next;
  }
  function snapshot(){
    const runs=clock.run?[...session.runsMs,clock.run]:session.runsMs;
    const item={...session,runsMs:runs.map(Math.round),events:session.events.slice(),updated:stamp()};
    for(const key of ['elapsedMs','playbackMs','activeMs','engagedMs'])item[key]=Math.round(item[key]);
    return item;
  }
  function checkpoint(){
    const item=snapshot();
    plays.set(item.id,item);
    put('plays',item);
  }
  function end(reason='stop'){
    if(!session)return;
    tick();session.stopped=stamp();session.reason=limited(reason,40);
    previous=session.trackId;checkpoint();session=null;clock=null;
  }
  function event(type,details={}){
    if(!session)return;
    tick();
    if(session.events.length>=1024){session.droppedEvents++;return}
    session.events.push({type,ms:Math.round(session.elapsedMs),...details});
  }
  const adjust=(id,key,value)=>event('parameter',{id,key,value});
  function toggle(name,value){
    if(!session||clock[name]===!!value)return;
    event(name==='muted'?'mute':'pause',{value:!!value});
    if(clock.run){session.runsMs.push(clock.run);clock.run=0}
    clock[name]=!!value;checkpoint();
  }
  const pause=on=>toggle('paused',on),mute=on=>toggle('muted',on);
  function recent(){return unique([...plays.values()].sort(newest).map(p=>p.trackId))}
  function isFavorite(id){return ratings.get(String(id))?.value===1}
  function rate(id,value,meta={}){
    id=String(id);
    const current=session?.trackId===id;
    const info=current?session:ratings.get(id)||[...plays.values()].find(p=>p.trackId===id);
    const details=metadata({title:info?.title||id,album:info?.album,albumId:info?.albumId,composer:info?.composer,composerId:info?.composerId,trackTags:info?.tags,...meta,id});
    if(value){
      const item={...details,id,value,started:stamp()};
      ratings.set(id,item);put('ratings',item);
    }else{
      ratings.delete(id);write(['ratings'],table=>table('ratings').delete(id));
    }
    if(current){
      event('rating',{value});session.rating=value;checkpoint();
      if(value===1&&live.running&&!clock.paused)Score.bookmark('Favorite · '+session.title,false);
    }
    changed();return value;
  }
  function favorite(id,on=!isFavorite(id),meta){return rate(id,on?1:0,meta)===1}

  // A receipt is an explicit save. IndexedDB structured clone preserves Float64 and PCM data.
  async function keepMoment(take){
    const {id,name,parent,frame,rate,states,project:score}=take;
    const context=session&&{id:session.trackId,title:session.title,composer:session.composer,
      album:session.album,albumId:session.albumId,version:session.compositionVersion,
      trackTags:session.tags,profile:session.profile};
    const details=metadata({...context,score});
    const item={id,name,parent,frame,rate,...details,engineVersion,version,started:stamp(),
      seed:score.seed,channels:take.origin.layout.count,profile:context?.profile,sessionId:session?.id,clip:!!take.clip};
    if(session){event('bookmark',{receiptId:id});checkpoint()}
    const plan={id,origin:take.origin,project:score,journal:take.journal,states,bytes:take.bytes,clip:take.clip};
    // Start the disk write immediately. Never rely on an unload handler to store a large plan.
    moments.set(id,item);
    const ok=await write(['plans','moments'],table=>{
      table('plans').put(plan);table('moments').put(item);
    });
    if(!ok){
      moments.delete(id);
      notify('This bookmark only lasts in Catch this tab. Browser storage is unavailable or full.',true);
    }else if(moments.has(id)){
      try{
        const digest=await hash(score);
        if(moments.has(id)){item.contentHash=digest;await put('moments',item)}
      }catch{warn('The receipt was saved without a score fingerprint.')}
    }
    return ok;
  }
  async function bundle(item){
    const payload=await read('plans',item.id);
    if(!payload)throw Error('This moment is no longer stored. Reopen History.');
    return {...payload,...item,clip:payload.clip};
  }
  function exportReceipt(take){
    const info={...take,format:'opensynthrack.performance',encoding:'Native arrays encoded as little-endian base64',
      dependencies:{engine:take.engineVersion,project:take.project.version,
        modules:unique([take.origin.p,take.project,...take.journal.filter(e=>e.msg.plan).map(e=>e.msg.plan.p)]
          .flatMap(p=>p.modules.map(m=>m.type)))},
      recovery:'Rebuild events from origin and journal. Audio depends on engine, sample rate, output layout and device.'};
    const json=JSON.stringify(info,(_,v)=>{
      if(v instanceof ArrayBuffer)v=new Uint8Array(v);
      if(!ArrayBuffer.isView(v))return v;
      const bytes=new Uint8Array(v.buffer,v.byteOffset,v.byteLength),parts=[];
      for(let i=0;i<bytes.length;i+=24576)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
      return {array:v.constructor.name,base64:parts.join('')};
    });
    downloadFile(new Blob([json],{type:'application/json'}),fileName(take.name,'.opensynthrack.receipt.json'));
  }
  function returnTo(take,branch){
    const go=async()=>{
      if(live.recording||Score.seeking)return notify('Finish the recording or the current return first.');
      try{
        await Score.restoreMoment(take,branch);
      }catch(e){fail(e)}
    };
    closeDialog();askToReplace(go);
  }
  function summarize(rows){
    const durations=rows.flatMap(p=>p.runsMs).filter(n=>n>0).sort((a,b)=>a-b);
    const n=durations.length,manual=rows.filter(p=>p.manual);
    const count=rows.length;
    const eligible=rows.filter(p=>['stop','skip','switch','manual','restart'].includes(p.reason));
    const favs=new Map();
    for(const p of rows)if(isFavorite(p.trackId))favs.set(p.trackId,p);
    const group=(list,field)=>{
      const totals=new Map();
      for(const p of list){
        for(const label of Array.isArray(p[field])?p[field]:[p[field]||'Unknown']){
          const key=({title:p.trackId,album:p.albumId,composer:p.composerId})[field]||label;
          const t=totals.get(key)||{key,label,count:0,ms:0};
          t.count++;t.ms+=p.activeMs;totals.set(key,t);
        }
      }
      return Array.from(totals.values()).sort((a,b)=>b.ms-a.ms||b.count-a.count);
    };
    const total=key=>rows.reduce((a,b)=>a+b[key],0);
    const tracks=group(rows,'title');
    return {count,activeMs:total('activeMs'),playbackMs:total('playbackMs'),engagedMs:total('engagedMs'),
      meanMs:n?durations.reduce((a,b)=>a+b,0)/n:0,
      medianMs:n?(durations[(n-1)>>1]+durations[n>>1])/2:0,
      replays:manual.filter(p=>p.replay).length,manual:manual.length,
      early:eligible.filter(p=>p.activeMs<30000).length,eligible:eligible.length,
      mostPlayed:[...tracks].sort((a,b)=>b.count-a.count||b.ms-a.ms),tracks,
      albums:group(rows,'album'),composers:group(rows,'composer'),
      instruments:group(favs.values(),'instruments'),tags:group(favs.values(),'tags')};
  }
  function filter({period=0,query=''}={}){
    const min=Date.now()-period*86400000;
    const tokens=query.trim().toLowerCase().split(/\s+/);
    const matching=map=>Array.from(map.values()).filter(item=>{
      if(period&&Date.parse(item.started)<min)return false;
      const text=[item.title,item.name,item.composer,item.album,item.playlist,item.reason,item.selection,
        item.profile,...item.tags,...(item.instruments||[])].join(' ').toLowerCase();
      return tokens.every(t=>text.includes(t));
    }).sort(newest);
    if(session){tick();plays.set(session.id,snapshot())}
    return {version,exported:stamp(),plays:matching(plays),ratings:matching(ratings),moments:matching(moments)};
  }
  function csv(rows){
    const cell=v=>{
      let s=v==null?'':typeof v==='object'?JSON.stringify(v):String(v);
      if(typeof v==='string'&&/^[\s]*[=+@-]/.test(s))s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    };
    const columns=unique(rows.flatMap(row=>Object.keys(row)));
    return [columns,...rows.map(row=>columns.map(c=>row[c]))].map(r=>r.map(cell).join(',')).join('\r\n');
  }
  function saveExport(data,format,section){
    const asCsv=format==='csv';
    const output=asCsv?csv(data[section]):JSON.stringify(data,null,2);
    downloadFile(new Blob([output],{type:asCsv?'text/csv;charset=utf-8':'application/json'}),
      'opensynthrack-'+(asCsv?section:'history')+'.'+format);
  }
  async function remove(data){
    const {plays:rows=[],moments:marks=[],ratings:stars=[]}=data;
    for(const x of rows){
      if(session?.id===x.id){session=clock=null}
      if(previous===x.trackId)previous=null;
      plays.delete(x.id);
    }
    for(const x of stars)ratings.delete(x.id);
    for(const x of marks){moments.delete(x.id);Score.forgetMoment(x.id)}
    if(stars.length)changed();
    return write(['plays','ratings','moments','plans'],table=>{
      for(const x of rows)table('plays').delete(x.id);
      for(const x of stars)table('ratings').delete(x.id);
      for(const x of marks){table('moments').delete(x.id);table('plans').delete(x.id)}
    });
  }
  function duration(ms){
    const sec=Math.floor(ms/1000),h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);
    if(ms>0&&ms<1000)return '<1s';
    return (h?h+'h ':'')+(h||m?m+'m ':'')+sec%60+'s';
  }
  const timestamp=item=>new Date(item.started).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  const ratio=(n,total)=>total?Math.round(100*n/total)+'% · '+n+'/'+total:'—';
  function stats(rows,target){
    const s=summarize(rows),grid=el('div','lhSummary');
    for(const [label,value] of [
      ['Active time',duration(s.activeMs)],['Recent interaction',duration(s.engagedMs)],
      ['Mean uninterrupted',duration(s.meanMs)],['Median uninterrupted',duration(s.medianMs)],
      ['Voluntary replay',ratio(s.replays,s.manual)],['Early exits',ratio(s.early,s.eligible)]]){
      const cell=el('section');
      cell.append(el('span','',label),el('strong','',value));grid.append(cell);
    }
    const detail=el('details','lhDefinition');
    detail.append(el('summary','','What the numbers mean'),el('p','',
      'Active time excludes pause and mute. Recent interaction counts active time in this visible tab within one minute of a click or key press. Time alone says nothing about taste. A replay is a manual return to the previous piece or an explicit replay. An early exit is a stop, skip or manual change within 30 active seconds, among sessions ended that way. Instrument and tag counts use distinct favorited pieces in this period.'));
    target.append(grid,detail);
    const choices=[['mostPlayed','Most played'],['tracks','Time by composition'],['albums','Time by album'],
      ['composers','Time by composer'],['instruments','In favorites · instruments'],['tags','In favorites · traits']];
    const list=el('div','lhRank');
    function show(key){
      list.replaceChildren();
      const items=s[key],counts=['mostPlayed','tags','instruments'].includes(key);
      const metric=counts?'count':'ms';
      if(!items.length)list.append(el('p','','Nothing to rank yet.'));
      for(const item of items){
        const line=el('div'),bar=el('i');
        bar.style.width=(100*item[metric]/Math.max(1,items[0][metric]))+'%';
        const label=el('span','',item.label);label.title=item.key;
        line.append(bar,label,el('small','',item.count+' ×'+(['tags','instruments'].includes(key)?'':' · '+duration(item.ms))));
        list.append(line);
      }
    }
    const select=dropdown(choices,'mostPlayed',show);
    select.setAttribute('aria-label','Compare listening totals');
    target.append(row(select),list);show('mostPlayed');
  }

  function open(initial='stats'){
    let tab=typeof initial==='string'?initial:'stats',limit=30;
    const body=popup('Listening history',true),panel=el('div','listeningHistory');
    const search=input('',100);search.type='search';search.placeholder='Title, composer, tag…';search.id='historySearch';
    search.setAttribute('aria-label','Filter history');
    const period=dropdown([[0,'All time'],[1,'Last 24 hours'],[7,'Last week'],[30,'Last 30 days'],[365,'Last year']],0,()=>render());
    period.setAttribute('aria-label','Time period');
    const settings=el('label','lhSetting'),box=el('input');box.type='checkbox';box.checked=enabled;box.id='historyEnabled';
    box.onchange=()=>{setEnabled(box.checked);render()};
    settings.append(box,document.createTextNode('Remember plays'));
    const nav=el('div','lhNav'),content=el('div'),footer=el('div'),note=el('p','error',warning);
    note.id='historyWarning';note.setAttribute('role','status');
    for(const [value,name] of [['stats','Overview'],['plays','Plays'],['ratings','Ratings'],['moments','Moments']]){
      const item=button(name,()=>{limit=30;tab=value;render()});
      item.dataset.history=value;nav.append(item);
    }
    const intro=el('p','','Private to this browser. Switching off history stops future play logs. Your ratings and bookmarks remain until you delete them.');
    panel.append(nav,row(search,period),content,footer,settings,intro,note);
    body.append(panel);search.oninput=()=>{limit=30;render()};
    const options=()=>({period:+period.value,query:search.value});
    function deleting(items,message){
      const bar=el('div','lhConfirm');
      const cancel=()=>bar.remove();
      bar.append(el('p','',message),row(button('Cancel',cancel),button('Delete permanently',async()=>{
        cancel();await remove(items);render();
      },'danger')));
      panel.querySelector('.lhConfirm')?.remove();footer.prepend(bar);
      bar.scrollIntoView({block:'nearest'});bar.querySelector('button').focus();
    }
    function ratingButtons(item,r){
      const id=item.trackId,value=ratings.get(id)?.value;
      for(const [next,label] of [[1,'Favorite'],[-1,'Dislike']]){
        const choose=button(label,()=>{rate(id,value===next?0:next);render()},'small');
        choose.setAttribute('aria-pressed',value===next);r.append(choose);
      }
    }
    function line(item){
      const entry=el('article','lhEntry'),r=row();
      const title=el('strong','',item.name||item.title);
      const caption=el('small','',[item.name&&item.title,item.album,item.composer,timestamp(item)].filter(Boolean).join(' · '));
      entry.append(title,caption);
      if(tab==='moments'){
        const replay=item.engineVersion===engineVersion&&(!live.ctx||item.rate===live.ctx.sampleRate&&item.channels===live.layout.count);
        const info=el('p','',duration(item.frame/item.rate*1000)+' · '+item.rate+' Hz · '+(replay?'Rebuild events':'Start from score')+
          (item.parent?' · Branch':'')+(item.clip?' · Saved audio':''));
        entry.append(info);
        const action=(text,fn,kind='small')=>button(text,async()=>{
          try{await fn(await bundle(item))}catch(e){note.textContent=e.message}
        },kind);
        const rename=button('Rename',()=>{
          const name=input(item.name,80),fieldRow=row(name,button('Save',async()=>{
            if(!name.value.trim())return;
            item.name=name.value.trim();await put('moments',item);render();
          },'small primary'));
          rename.disabled=true;entry.append(fieldRow);name.focus();name.select();
        },'small');
        r.append(action('Return',x=>returnTo(x,false),'small primary'),
          action('Branch',x=>returnTo(x,true)),rename,action('Receipt JSON',exportReceipt),
          action('Score',take=>saveJSON(take.project)));
        if(item.clip)r.append(action('WAV',take=>downloadFile(new Blob([take.clip],{type:'audio/wav'}),fileName(take.name,'.wav'))));
      }else{
        if(tab==='plays'){
          const text=[duration(item.activeMs)+' active',item.selection,item.mode,item.profile,item.reason||(session?.id===item.id?'playing':'last checkpoint')];
          entry.append(el('p','',text.filter(Boolean).join(' · ')));
        }
        ratingButtons(item,r);
      }
      const type=tab;
      r.append(button('Delete',()=>deleting({[type]:[item]},'Delete this entry from this browser?'),'small danger'));
      entry.append(r);return entry;
    }
    function render(){
      if(!panel.isConnected)return;
      const data=filter(options());
      for(const b of nav.children)b.setAttribute('aria-pressed',tab===b.dataset.history);
      content.replaceChildren();
      if(tab==='stats')stats(data.plays,content);
      else{
        if(tab==='moments')content.append(el('p','',
          'Return rebuilds the events up to this point. The sound can vary by device. With a different engine, sample rate or channel count, open the score from its beginning. Branch starts an editable variation. Only a saved WAV preserves the captured sound exactly.'));
        if(!data[tab].length)content.append(el('p','',tab==='moments'?'Use Catch → Bookmark now while music plays.':'No matching entries.'));
        for(const item of data[tab].slice(0,limit))content.append(line(item));
        if(data[tab].length>limit)content.append(button('Show 30 more',()=>{limit+=30;render()},'small'));
      }
      const section=tab==='stats'?'plays':tab;
      const count=data[section].length;
      const refresh=button('Refresh',()=>render(),'small');
      const json=button('History JSON',()=>saveExport(filter(options()),'json'),'small');
      const download=button(section+' CSV',()=>saveExport(filter(options()),'csv',section),'small');
      const del=button('Delete '+count+' '+section,()=>deleting({[section]:data[section]},
        'Permanently delete '+count+' matching '+section+'? This cannot be undone.'),'small danger');
      del.disabled=download.disabled=!count;
      footer.replaceChildren(row(refresh,json,download,del),
        el('small','','Exports respect your filters. JSON includes plays, ratings and moment details. Export each full receipt separately.'));
      if(!enabled)footer.append(el('p','','History is off. Recording resumes with the next play after you turn it on.'));
    }
    render();init().then(render);
  }
  return {init,start,end,mute,pause,adjust,favorite,isFavorite,recent,open,keepMoment,uid,engineVersion,
    setEnabled,get enabled(){return enabled},
    dislike:(id,on=true)=>rate(id,on?-1:0),isDisliked:id=>ratings.get(String(id))?.value===-1,
    data:filter,summary:opts=>summarize(filter(opts).plays),
    async flush(){await init();if(session){tick();checkpoint()}await Promise.allSettled([...pending])}};
})();
