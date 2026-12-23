'use strict';
// Editing and capture live outside the worklet. Never mutate a running page.
const Score=(()=>{
  const names={pages:'Edit phrases',chords:'Edit chords',scale:'My scale',intervals:'Edit intervals',rules:'Edit rules',movements:'Edit movements'};
  const pageData=q=>({name:q.name,steps:q.steps.slice(0,q.size).map(s=>[Array.from(s.notes.slice(0,s.count)),Math.max(1/64,Math.min(64,s.beats)),s.vel,Math.max(.01,s.hold)])});
  const asNotes=nn=>nn.map(n=>Number.isInteger(n)?noteName(n):String(+n.toFixed(3))).join(' ')||'–';
  function parseNotes(str){
    if(!str.trim()||/^(-|–|rest)$/i.test(str.trim()))return [];
    return str.trim().split(/[ ,]+/).map(t=>{
      const m=/^([A-G])([#♯b]?)(-?\d+)$/i.exec(t);
      if(m)return (+m[3]+1)*12+'C D EF G A B'.indexOf(m[1].toUpperCase())+(!m[2]?0:m[2]==='b'?-1:1);
      return Number(t);
    });
  }
  function number(v,lo,hi,step,on){
    const n=el('input');n.type='number';n.min=lo;n.max=hi;n.step=step;n.value=v;
    n.oninput=()=>on(n.valueAsNumber);return n;
  }
  function applyField(m,key,data,err){
    try{
      const result=Library[m.type].fields[key][1](data);
      if(transact(()=>{getModule(m.id)[key]=result},'wire','Score saved.'))closeDialog();
    }catch(e){err.textContent=e.message}
  }
  function edit(m,key){
    const body=popup(names[key]+' · '+m.name,true),err=el('p','error');
    const data=structuredClone(m[key]);
    const area=el('div','scoreEditor');body.append(area,err);
    const text=el('textarea','scoreText');
    if(key==='pages'){
      let j=0;
      const draw=()=>{
        const q=data[j],name=input(q.name,64);
        name.oninput=()=>q.name=name.value;
        const choose=dropdown(data.map((x,k)=>[k,(k+1)+' · '+x.name]),j,v=>{j=+v;draw()});
        area.replaceChildren(row(choose,button('+ Page',()=>{
          if(data.length>=32)return;
          data.push({name:'Page '+(data.length+1),steps:[[[60],1,.8,.85]]});j=data.length-1;draw();
        }),button('Remove page',()=>{if(data.length>1){data.splice(j,1);j=0;draw()}})),field('Page name',name),
          el('p','','Type a note like D4, several together like D4 A4, or a dash for silence. A beat is one tap of your foot. Strength and hold run from 0 to 1.'));
        const grid=el('div','scoreGrid');
        for(const title of ['Notes','Beats','Strength','Hold',''])grid.append(el('small','',title));
        q.steps.forEach((r,k)=>{
          const pitches=input(asNotes(r[0]),120);pitches.oninput=()=>r[0]=parseNotes(pitches.value);
          grid.append(pitches,number(r[1],1/64,64,1/64,x=>r[1]=x),number(r[2],0,1,.05,x=>r[2]=x),number(r[3],.01,1,.01,x=>r[3]=x),
            button('×',()=>{if(q.steps.length>1){q.steps.splice(k,1);draw()}}));
        });
        area.append(grid,row(button('+ Step',()=>{if(q.steps.length<64){q.steps.push(structuredClone(q.steps.at(-1)));draw()}}),
          button('Hear this page',()=>preview(q,err))));
      };draw();
    }else if(key==='rules'){
      text.value=data;
      const options=['a','b','c','d','danger','health','enemies','boss','focus','tension','intensity','beat','seconds'].map(x=>[x,x]);
      const dest=dropdown([['x','X'],['y','Y'],['z','Z']],'x',()=>{});
      const a=dropdown(options,'danger',()=>{}),b=dropdown(options,'health',()=>{});
      const op=dropdown([['*','times'],['+','plus'],['-','minus'],['>','above'],['low','when low'],['max','larger of']],'low',()=>{});
      area.append(el('p','','Choose two signals. For example, Danger when low Health rises only when both conditions meet. Add a line, then edit it below.'),
        row(dest,a,op,b,button('Add rule',()=>{
          const rhs=op.value==='low'?a.value+' * (1 - '+b.value+')':op.value==='max'?'max('+a.value+', '+b.value+')':a.value+' '+op.value+' '+b.value;
          text.value+='\n'+dest.value+' = clamp('+rhs+')';
        })),text,el('p','','Each line sets a value. X, Y and Z remember their previous values. Try x = smooth(a) or y = choose(hp < 0.3, danger, 0). Use lowercase names.'));
    }else if(key==='movements'){
      let j=0;
      const draw=()=>{
        const r=data[j],name=input(r.name,64);name.oninput=()=>r.name=name.value;
        area.replaceChildren(row(dropdown(data.map((q,k)=>[k,q.name]),j,v=>{j=+v;draw()}),
          button('+ Movement',()=>{
            if(data.length===24)return;
            data.forEach(x=>x.weights.push(1));
            data.push({...r,name:'Movement '+(data.length+1),weights:data.map(()=>1).concat(0)});j=data.length-1;draw();
          }),button('Remove',()=>{if(data.length>1){data.splice(j,1);data.forEach(x=>x.weights.splice(j,1));j=0;draw()}})),field('Name',name));
        const grid=el('div','fieldGrid');
        for(const k of ['min','max','activity','density','color','width','novelty','tension','recall','resolve']){
          const bars=k==='min'||k==='max';
          grid.append(field(bars?k+' bars':k,number(r[k],bars?1:0,bars?4096:1,bars?1:.05,v=>r[k]=v)));
        }
        area.append(grid,el('h3','','Where can the music go next?'),el('p','','Higher numbers make a destination more likely. Zero rules it out. All zeros go to the next movement.'));
        data.forEach((x,k)=>area.append(field(x.name,number(r.weights[k],0,100,1,v=>r.weights[k]=v))));
      };draw();
    }else{
      const chords=key==='chords'||key==='intervals';
      area.append(el('p','',key==='intervals'?'First line for calm notes, second line for tense ones. Count keys above home from 0 to just under 12. Choose My intervals under Recipe to hear them.':chords?'One chord per line. Count keys above or below home. Try 0 3 7 10 for a minor seventh.':'Type the distances from home in semitones, separated by spaces. Try 0 2 3.5 5 7 9 10.5. Select My scale on the module to hear them.'),text);
      text.value=(chords?data:[data]).map(r=>r.join(' ')).join('\n');
    }
    body.append(button('Apply score',()=>{
      const rows=text.value.trim().split(/\n/).map(s=>s.trim().split(/[ ,]+/).map(Number));
      applyField(m,key,key==='rules'?text.value:key==='scale'?rows[0]:key==='chords'?rows:data,err);
    },'primary applyScore'));
  }
  async function preview(q,err){
    try{
      const p={version:2,name:'Listen',bpm:project.bpm,modules:[{id:'q',type:'book',pages:[q],params:{pause:64}},
        {id:'p',type:'player'},{id:'v',type:'piano'},{id:'o',type:'output'}],cables:[['q.page','p.in'],['p.notes','v.in'],['v.out','o.left']]};
      const bytes=await exportAudio(p,Math.min(30,2+q.steps.reduce((n,s)=>n+s[1],0)*60/project.bpm));
      if(!err.isConnected||!modal.open)return;
      const url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})),a=new Audio(url);
      const stop=()=>{a.pause();URL.revokeObjectURL(url)};
      a.onended=stop;modal.addEventListener('close',stop,{once:true});await a.play();
    }catch(e){err.textContent=e.message}
  }
  function controls(m,main){
    for(const key of Object.keys(Library[m.type].fields||{})){
      if(m.pages||m.movements)main.append(el('small','sceneName',(m.pages||m.movements)[0].name));
      main.append(button(names[key],()=>edit(m,key),'small editScore'));
    }
    if(m.type==='memory')main.append(button('Inspect memories',()=>{
      if(!live.running)return notify('Press Play to collect phrases first.');
      live.post({type:'pages',id:m.id});
    },'small inspectMemory'));
  }
  function promote(q,err){
    const name=q.name.trim()||'Discovery';
    const books=project.modules.filter(m=>m.type==='book'&&m.pages.length<32);
    const target=books.find(m=>m.id===q.destination);
    if(transact(()=>{
      const book=target||Project.add(project,Library,'book',focusShelf);
      if(!target)book.pages=[];
      book.pages.push({steps:q.steps,name:name.slice(0,64)});
    },'wire','Added '+name+' to '+(target?.name||'a new Phrasebook')+'. Choose its page number to hear it.'))closeDialog();
    else err.textContent='Could not add this page. Check the number of notes and lengths.';
  }
  function pageRow(q,err){
    const name=input(q.name,64);name.oninput=()=>q.name=name.value;
    const choices=project.modules.filter(m=>m.type==='book'&&m.pages.length<32).map(m=>[m.id,m.name]);
    choices.push(['','New Phrasebook']);q.destination=choices[0][0];
    return row(name,dropdown(choices,q.destination,v=>q.destination=v),button('Hear',()=>preview(q,err)),button('Keep in Phrasebook',()=>promote(q,err),'small'));
  }

  // Circular stereo capture and bounded note history, kept only in this tab.
  let seconds=60,rate=0,ring,pos=0,filled=0,frame=0,events=[],mark=null,armed=false;
  const branches=[],bookmarks=[];let parent=null,serial=0;
  let receiptParent=null;
  function forgetMoment(id){
    const i=bookmarks.findIndex(x=>x.id===id);
    if(i>=0)bookmarks.splice(i,1);
    if(receiptParent?.id===id)receiptParent=null;
  }
  function excerpt(){
    if(!ring||!filled)return null;
    const size=Math.min(filled,rate*2*8),start=(pos+ring.length-size)%ring.length;
    const chunks=[ring.subarray(start,start+size)];
    if(chunks[0].length<size)chunks.push(ring.subarray(0,size-chunks[0].length));
    return encodeMultiWAV(2,rate,chunks);
  }
  function bookmark(name,includeAudio=false){
    if(!live.running||!live.origin||armed||mark)return false;
    mark={id:ListeningHistory.uid(),parent:receiptParent?.origin===live.origin?receiptParent.id:null,name:name.trim().slice(0,80)||'Discovery',
      project:capture(),origin:live.origin,states:live.state(),rate:live.ctx.sampleRate,
      clip:includeAudio?excerpt():null};
    live.post({type:'mark'});return true;
  }
  async function restoreMoment(x,branch=false){
    if(live.recording||armed)throw Error('Finish the recording or return first.');
    if(typeof Deck!=='undefined')Deck.beforeRestore();
    closeDialog();
    armed=true;
    let sent=false;
    try{
      if(!live.running)await live.arm();
      if(!armed)return;
      const next=Project.normalize(x.project,Library);
      if(branch)next.name=next.name.slice(0,84)+' · Branch';
      if((x.engineVersion&&x.engineVersion!==ListeningHistory.engineVersion)||x.rate!==live.ctx.sampleRate||x.origin.layout.count!==live.layout.count){
        live.stop();setState('Stopped');ListeningHistory.end('switch');
        switchProject(next,-1,true);
        notify('Different engine, sample rate or channel count. Press Play to start the saved score from the beginning.');return;
      }
      if(!live.running){
        const muted=live.muted;
        live.muted=true;
        try{if(!await live.start(next)||!armed)return}finally{live.muted=muted}
      }
      remember(undefined,true);project=next;current=-1;live.states={...x.states};live.origin=x.origin;
      Tutorials.stop();exitLesson();Studies.reset();refresh();reset();
      receiptParent={id:x.id,origin:live.origin};
      if(branch)saveBranch(x.name+' · Branch');
      ListeningHistory.start({id:x.trackId||project.name,title:project.name,album:x.album,albumId:x.albumId,
        composer:x.composer,profile:x.profile,trackTags:x.tags,selection:'bookmark',score:project,paused:true});
      live.sampleCache.clear();live.post({type:'restore',plan:x.origin,muted:live.muted,journal:x.journal,frame:x.frame,bytes:x.bytes});
      sent=true;showLayout();setState('Returning');
      notify('Rebuilding the performance. Stop cancels.');return true;
    }finally{
      if(!sent)armed=false;
    }
  }
  function reset(){
    filled=pos=frame=0;events=[];
  }
  function receive(msg){
    if(msg.recent){
      const sr=live.ctx.sampleRate;
      if(rate!==sr||!ring){rate=sr;ring=new Int16Array(rate*2*seconds);reset()}
      if(msg.frame<frame)reset();
      frame=msg.frame;
      const n=Math.min(ring.length-pos,msg.recent.length);
      ring.set(msg.recent.subarray(0,n),pos);
      if(n<msg.recent.length)ring.set(msg.recent.subarray(n));
      pos=(pos+msg.recent.length)%ring.length;filled=Math.min(ring.length,filled+msg.recent.length);
      for(let j=0;j<msg.ids.length;j++){
        const r=msg.notes,k=j*12;
        events.push({id:msg.ids[j],frame:r[k],beat:r[k+1],beats:r[k+2],vel:r[k+3],hold:r[k+4],notes:Array.from(r.slice(k+6,k+6+r[k+5]))});
      }
      while(events.length&&(events[0].frame<frame-rate*seconds||events.length>8192))events.shift();
    }else if(msg.album){
      const b=popup('Musical memory',true),err=el('p','error');b.append(err);
      const pages=msg.pages.map((q,j)=>({q,time:msg.times[j]})).filter(x=>x.q.size).sort((a,b)=>b.time-a.time);
      if(!pages.length)b.append(el('p','','No pages yet. Feed In from a Phrasebook and wait for its next page.'));
      for(const {q,time} of pages){
        b.append(el('small','',Math.floor(time/live.ctx.sampleRate)+' s · '+q.size+' steps'),pageRow(pageData(q),err));
      }
    }else if(msg.marked&&mark){
      if(msg.invalid||mark.origin!==live.origin)notify('Wait for the rack to settle. If the edit history is full, restart playback.',true);
      else{
        bookmarks.unshift({...mark,frame:msg.frame,journal:msg.journal,bytes:msg.bytes});
        ListeningHistory.keepMoment(bookmarks[0]);
        if(bookmarks.length>6)bookmarks.pop();notify('Performance bookmarked at '+(msg.frame/live.ctx.sampleRate).toFixed(1)+' s.');
      }
      mark=null;if(modal.open&&$(".saveMoment"))open();
    }else if(msg.restored){
      armed=false;
      if(!msg.cancelled){
        ListeningHistory.pause(false);setState(live.muted?'Muted':'Playing');
        notify('Back at the bookmark. Try a different ending.');
      }
    }
  }
  function saveBranch(name){
    const entry={id:++serial,parent,name:name||project.name,project:capture(),states:live.state()};
    branches.unshift(entry);parent=entry.id;
    if(branches.length>32)branches.pop();
  }
  function recall(b,merge=false){
    if(live.recording)return notify('Finish recording before changing projects.');
    if(merge){
      const ids=new Set(selection);
      if(!ids.size)return notify('Select the modules to combine using Sub-rack first.');
      transact(()=>{
        for(const m of project.modules)if(ids.has(m.id)){
          const old=b.project.modules.find(x=>x.id===m.id&&x.type===m.type);
          if(old)m.params={...old.params};
        }
      });
    }else{
      remember(undefined,true);project=structuredClone(b.project);live.state(b.states);
      parent=b.id;current=-1;Tutorials.stop();exitLesson();Studies.reset();liveUpdate('restart');refresh();
    }
    closeDialog();
  }
  function open(){
    const b=popup('Catch a moment',true),err=el('p','error'),name=input('Take '+(serial+1),64);
    const span=filled?Math.round(filled/(rate*2)):0;
    b.append(el('p','','The last '+span+' seconds of stereo and recent notes are in this tab. Changing the buffer clears it. Nothing is uploaded.'),err);
    const actions=row(field('Remember',dropdown([[15,'15 seconds'],[60,'1 minute'],[300,'5 minutes']],seconds,v=>{seconds=+v;ring=null;reset();open()})));
    for(const n of [15,60,300])if(n<=seconds)actions.append(button('Save last '+n+' s',()=>{
      if(!filled){err.textContent='Play a few notes first.';return}
      const size=Math.min(n*rate*2,filled),start=(pos+ring.length-size)%ring.length;
      const chunks=[ring.subarray(start,start+size)];
      if(chunks[0].length<size)chunks.push(ring.subarray(0,size-chunks[0].length));
      downloadFile(new Blob([encodeMultiWAV(2,rate,chunks)],{type:'audio/wav'}),fileName(project.name,' - catch.wav'));
    },'small'));
    b.append(actions);
    if(events.length){
      const ids=[...new Set(events.map(x=>x.id))],sel=dropdown(ids.map(id=>[id,getModule(id)?.name||id]),ids[0],()=>render());
      const result=el('div');
      function render(){
        const recent=events.filter(x=>x.id===sel.value).slice(-16);
        const steps=recent.map((e,j)=>[e.notes.map(n=>Math.max(0,Math.min(127,n))),Math.max(1/64,Math.min(64,(recent[j+1]?.beat-e.beat)||e.beats)),e.vel,Math.max(.01,e.hold)]);
        result.replaceChildren(el('p','',steps.map(s=>asNotes(s[0])).join('  ·  ')),pageRow({name:'Caught '+sel.value,steps},err));
      }
      render();
      b.append(row(sel,button('Save note history',()=>downloadFile(new Blob([JSON.stringify({rate,events},null,2)],{type:'application/json'}),'recent-notes.json'))),result);
    }
    const clip=el('input');clip.type='checkbox';clip.id='momentExcerpt';
    const label=el('label','lhSetting');label.append(clip,document.createTextNode('Include the last 8 seconds of captured sound'));
    b.append(el('h3','','Performance bookmarks'),el('p','','Saved on this device with the score, samples and edits. Return reconstructs events at up to four times speed. Long pieces take time. Stop cancels.'),field('Name',name),label,
      row(button('Bookmark now',()=>{
        if(!bookmark(name.value,clip.checked))err.textContent='Start playback and wait for the rack to settle.';
      },'primary saveMoment'),button('Saved moments',()=>ListeningHistory.open('moments'),'savedMoments')));
    for(const x of bookmarks)b.append(button('Return · '+x.name,()=>{
      if(live.recording||!live.running||armed){err.textContent='Play first and finish any recording or return.';return}
      restoreMoment(x).catch(fail);
    },'small restoreMoment'));
    b.append(el('h3','','Variation tree'),el('p','','Save before experimenting. Recall a parent and save again to start a new branch. Star favorites. Select modules with Sub-rack to borrow only those dials. Save your favorite rack to disk before closing.'),button('Keep branch',()=>{saveBranch(name.value);open()},'primary saveBranch'));
    for(const x of branches)b.append(row(button(x.star?'★':'☆',()=>{x.star=!x.star;open()}),
      button((x.parent?'From '+x.parent+' → ':'')+x.id+' · '+x.name,()=>recall(x),'grow loadBranch'),
      button('Borrow dials',()=>{if(!selection.size)err.textContent='Use Sub-rack to select modules first.';else recall(x,true)},'small')));
  }
  live.onScore=receive;
  return {controls,open,reset,bookmark,forgetMoment,restoreMoment,cancel(){armed=false;mark=null},get seeking(){return armed}};
})();
