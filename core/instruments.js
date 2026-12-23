'use strict';
// The workshop has its own audio context. It never changes the transport, the current score or its undo stack on audition.
const InstrumentShelf=(()=>{
  let bank,closePreview=null;
  function init(){
    if(bank)return;
    bank=instrumentBank(Project,Library);
    window.addEventListener('pagehide',()=>closePreview?.());
  }
  function open(){
    init();closePreview?.();
    const body=popup('Instrument workshop',true);
    modal.classList.add('instrumentDialog');
    const stage=el('div','iwStage'), detail=el('section','iwDetail'), browse=el('section','iwBrowse');
    const search=input(''),list=el('div','iwList'),status=el('p','iwStatus');
    const controls=el('div','iwControls'),play=button('▶  Audition',toggle,'primary');
    const name=el('h3'),category=el('div','iwCategory'),about=el('p'),tips=el('p');
    const pitch=dropdown([[-12,'Low octave'],[0,'Written'],[12,'High octave']],0,restart);
    const hold=dropdown([['auto','Natural'],[.24,'Short'],[.99,'Held']],'auto',restart);
    const phrase=dropdown(bank.phrases.map(p=>[p,p[0].toUpperCase()+p.slice(1)]),'dance',restart);
    const family=dropdown([['','All families']], '', renderList);
    const folder=el('input'),files=el('input'),message=el('p','iwReport');
    stage.append(browse,detail);body.append(stage);browse.append(search,family,list,message);
    search.type='search';search.id='iwSearch';search.placeholder='Name, sound or role';search.setAttribute('aria-label','Find a sound');
    family.setAttribute('aria-label','Instrument family');list.setAttribute('aria-label','Matching instruments');
    folder.type=files.type='file';folder.webkitdirectory=true;files.accept='.json';
    folder.multiple=files.multiple=folder.hidden=files.hidden=true;
    folder.onchange=()=>importSounds(folder);files.onchange=()=>importSounds(files);
    browse.append(row(button('Import files',()=>files.click(),'small'),button('Import folder',()=>folder.click(),'small')),files,folder);
    let rack=null,playing=false,turn=0,revision=0,selected,sides,side=0,query='',locks=new Set();
    const scratch=new Map();
    const current=()=>sides[side].bundle;
    const edit=()=>sides[side];
    const indicator=el('span','iwIndicator'),star=button('Save variant',()=>{saveBox.open=true;variant.focus()});
    const a=button('A',()=>chooseSide(0),'small'),b=button('B',()=>chooseSide(1),'small');
    const undo=button('Undo',()=>restore('past','future'),'small'),redo=button('Redo',()=>restore('future','past'),'small');
    const seed=input('307');seed.type='number';seed.min='1';seed.max='4294967295';seed.title='Variation seed';
    const amount=dropdown([[.06,'Subtle'],[.18,'Gentle'],[.38,'Bold']],.18,()=>{});
    const vary=button('Vary',()=>{
      if(!seed.checkValidity()||!seed.value){seed.reportValidity();return}
      const next=bank.vary(current(),locks,+seed.value,+amount.value);
      if(next.modules.every((m,i)=>JSON.stringify(m.params)===JSON.stringify(current().modules[i].params))){
        say('No change. Unlock a continuous control or increase the amount.');return;
      }
      const n=+seed.value;
      change(next);seed.value=String((n%4294967295)+1);
      say('Side '+(side?'B':'A')+' varied with seed '+n+'. Undo and enter that seed to repeat.');
    });
    const add=button('Insert voice',()=>insert(false)),withPhrase=button('Insert with phrase',()=>insert(true));
    const saveBox=el('details','iwSave'),variant=input(''),creator=input(''),tags=input('',220);
    const routing=el('details','iwRouting'),routeText=el('div');
    routing.append(el('summary','','How to patch it'),routeText);
    const pinChoose=dropdown([],'',()=>{});
    const pinAdd=button('Pin',()=>{
      const [id,key]=pinChoose.value.split('.');
      if(!key)return;
      const next=Project.bundle(current(),Library),m=next.modules.find(m=>m.id===id);
      next.macros.push({id,key,name:(m.name+' · '+Library[m.type].knobs[key][0]).slice(0,96)});
      change(Project.bundle(next,Library));
    },'small');
    const extra=el('details','iwPins');extra.append(el('summary','','Pin another control'),row(pinChoose,pinAdd));
    pinChoose.setAttribute('aria-label','Available parameters');
    const actions=row(add,withPhrase,star);
    const target=dropdown([], '',()=>{}),apply=button('Apply pins',applyPins,'small');
    target.setAttribute('aria-label','Matching instrument in current project');
    apply.title='Recall the current side on this matching instrument. External cables stay in place.';
    const recall=row(el('span','','In your rack'),target,apply);recall.classList.add('iwRecall');
    actions.classList.add('iwActions');
    saveBox.append(el('summary','','Name and save'),field('Variant name',variant),row(field('Author',creator),field('Tags, separated by commas',tags)),
      row(button('Keep in My instruments',()=>save(false),'primary'),button('Export file',()=>save(true))));
    play.id='iwPlay';a.id='iwA';b.id='iwB';add.id='iwInsert';withPhrase.id='iwPhrase';vary.id='iwVary';variant.id='iwName';
    status.setAttribute('role','status');message.setAttribute('role','status');
    const top=row(play,indicator,el('span','push'),a,b,button('Copy to other side',copy,'small'));
    const choices=row(field('Loop',phrase),field('Register',pitch),field('Hold',hold));choices.classList.add('iwChoices');
    const mutations=row(field('Amount',amount),field('Seed',seed),vary,el('span','push'),undo,redo);mutations.classList.add('iwMutations');
    detail.append(category,name,about,top,choices,controls,mutations,extra,routing,tips,status,recall,actions,saveBox);
    search.oninput=()=>{query=search.value;renderList()};
    search.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
    function say(text,error=false){status.textContent=text;status.classList.toggle('error',error)}
    function listEntries(){return [...bundles,...bank.stock]}
    function groups(){
      const prev=family.value;
      family.replaceChildren(new Option('All families',''),new Option('My instruments','@saved'));
      const names=[...new Set(listEntries().map(x=>bank.inspect(x).family))].sort();
      for(const f of names)family.add(new Option(f,f));
      family.value=names.includes(prev)||prev==='@saved'?prev:'';
    }
    function renderList(){
      list.replaceChildren();
      for(const item of listEntries()){
        const info=bank.inspect(item),personal=bundles.includes(item);
        if(family.value&&(family.value==='@saved'?!personal:family.value!==info.family))continue;
        if(!bank.matches(item,query))continue;
        const line=button('',()=>select(item),'iwItem');
        line.setAttribute('aria-pressed',String(item===selected));line.dataset.sound=info.id;
        line.append(el('strong','',item.name),el('small','',(personal?'Saved · ':'')+info.family+' · '+info.role));
        list.append(line);
      }
      if(!list.children.length)list.append(el('p','','No matches. Try warm, lead or percussion.'));
    }
    function select(item){
      if(selected===item)return;
      if(selected)scratch.set(selected,{side,sides,locks});
      selected=item;
      const existing=scratch.get(item);
      side=existing?.side||0;locks=existing?.locks||new Set();
      sides=existing?.sides||[0,1].map(()=>({bundle:Project.bundle(item,Library),past:[],future:[]}));
      const instances=bank.instances(project,item);
      target.replaceChildren(...instances.map((match,i)=>new Option(match.label,i)));
      recall.hidden=!instances.length;
      const meta=bank.inspect(item);
      phrase.value=bank.phrases.includes(meta.phrase)?meta.phrase:'dance';
      category.textContent=[meta.family,meta.kind,meta.modules+' modules',meta.cost+' load'].join('  ·  ');
      name.textContent=item.name;about.textContent=meta.description;
      variant.value=item.name.slice(0,85)+' variation';creator.value='';tags.value=meta.tags.join(', ');
      saveBox.open=extra.open=false;tips.textContent=meta.articulation;
      routeText.replaceChildren();
      const mappings={page:'Phrasebook · Page',notes:'Player · Notes',pitch:'Player · Pitch',accent:'Player · Accent',gate:'Player · Gate'};
      const label=port=>{const [id,pin]=port.split('.');return item.modules.find(m=>m.id===id).name+' · '+pin};
      for(const [key,ports] of Object.entries(meta.player))if(ports.length)routeText.append(el('p','',mappings[key]+' → '+ports.map(label).join(', ')));
      if(meta.listen.length)routeText.append(el('p','',meta.listen.map(label).join(', ')+' → Stereo Out'));
      const range=meta.range.map(noteName).join(' – ');
      routeText.append(el('p','',range+'  ·  '+meta.author),el('p','',meta.tags.join(' · ')));

      say('Dial in A, then try B. Lock a pin to protect it when varying.');
      refreshControls();renderList();detail.scrollTop=0;restart();
    }
    function preview(){
      const options={phrase:phrase.value,shift:Number(pitch.value)};
      if(hold.value!=='auto')options.touch=Number(hold.value);
      return bank.demo(current(),options);
    }
    function showPlaying(){
      play.textContent=playing?'■  Stop':'▶  Audition';play.setAttribute('aria-pressed',String(playing));
      indicator.textContent=playing?(live.running?'With live rack':'Looping'):'';
    }
    function stopPreview(){
      turn++;playing=false;showPlaying();
      const old=rack;rack=null;
      if(old){old.stop();setTimeout(()=>old.dispose(),75)}
    }
    function restart(){
      revision++;
      if(!playing)return;
      try{if(rack.running)rack.set(preview(),true)}
      catch(e){stopPreview();say(e.message,true)}
    }
    async function toggle(){
      if(playing){stopPreview();return}
      const token=++turn,from=revision;
      try{
        const demo=preview();
        const player=rack=new LiveRack(null,text=>{if(turn===token){stopPreview();say(text,true)}});
        playing=true;showPlaying();
        if(await player.start(demo)&&turn===token&&revision!==from)player.set(preview(),true);
      }catch(e){if(turn===token){stopPreview();say(e.message,true)}}
    }
    function rememberSide(previous){
      const x=edit();x.past.push(previous);if(x.past.length>24)x.past.shift();x.future.length=0;
      syncHistory();
    }
    function syncHistory(){undo.disabled=!edit().past.length;redo.disabled=!edit().future.length}
    function change(next){
      rememberSide(current());edit().bundle=next;refreshControls();restart();
    }
    function restore(from,to){
      const x=edit();if(!x[from].length)return;
      x[to].push(x.bundle);x.bundle=x[from].pop();refreshControls();restart();
    }
    function copy(){
      const next=Project.bundle(current(),Library);side=1-side;change(next);
      say('Copied. Change the sound on this side, then compare A and B.');
    }
    function chooseSide(index){
      if(index===side)return;
      side=index;refreshControls();restart();
    }
    function refreshControls(){
      controls.replaceChildren();syncHistory();
      a.setAttribute('aria-pressed',String(!side));b.setAttribute('aria-pressed',String(!!side));
      const bundle=current(),known=new Set();apply.disabled=!bundle.macros.length;
      for(const pin of bundle.macros){
        const m=bundle.modules.find(x=>x.id===pin.id),knob=Library[m.type].knobs[pin.key];
        const key=pin.id+'.'+pin.key,lock=button('Lock',()=>{if(locks.has(key))locks.delete(key);else locks.add(key);paint()},'small iwLock');
        known.add(key);
        const remove=button('×',()=>{
          const next=Project.bundle(bundle,Library);
          next.macros=next.macros.filter(x=>x.id!==pin.id||x.key!==pin.key);change(next);
        },'icon');
        remove.title='Remove pin '+pin.name;remove.setAttribute('aria-label',remove.title);
        lock.setAttribute('aria-label','Lock '+pin.name+' during variation');
        const label=el('span','',pin.name),value=el('output'),line=el('div','iwControl');
        const [,lo,hi,step,,,log]=knob;
        const discrete=Array.isArray(lo);
        const field=discrete?dropdown(lo.map((s,i)=>[i,s]),m.params[pin.key],()=>{}):el('input');
        field.setAttribute('aria-label',pin.name);
        if(!discrete){
          field.type='range';
          field.min=log?0:lo;field.max=log?1:hi;field.step=log?.001:step;
          field.value=log?Math.log(m.params[pin.key]/lo)/Math.log(hi/lo):m.params[pin.key];
        }
        function paint(){
          value.textContent=discrete?'':format(knob,m.params[pin.key]);
          lock.textContent=locks.has(key)?'Locked':'Lock';
          lock.setAttribute('aria-pressed',String(locks.has(key)));field.setAttribute('aria-valuetext',format(knob,m.params[pin.key]));
        }
        let previous;
        field.oninput=()=>{
          previous??=Project.bundle(bundle,Library);
          const raw=Number(field.value);
          const v=log?Math.max(lo,Math.min(hi,+(lo*(hi/lo)**raw).toFixed(6))):raw;
          m.params[pin.key]=v;revision++;paint();
          if(rack?.running)rack.param(pin.id,pin.key,v);
        };
        field.onchange=()=>{
          if(previous){rememberSide(previous);previous=null}
        };
        paint();line.append(label,field,value,lock,remove);controls.append(line);
      }
      if(!known.size)controls.append(el('p','','Pin a knob below to make it available in the workshop.'));
      pinChoose.replaceChildren();
      for(const m of bundle.modules)for(const [key,spec] of Object.entries(Library[m.type].knobs)){
        if(!known.has(m.id+'.'+key))pinChoose.add(new Option(m.name+' · '+spec[0],m.id+'.'+key));
      }
      pinAdd.disabled=!pinChoose.options.length;
    }
    function applyPins(){
      const picked=current(),match=bank.instances(project,picked)[+target.value];
      if(!match||match.label!==target.selectedOptions[0]?.text){say('The rack has changed. Please reopen the workshop.',true);return}
      stopPreview();closeDialog();
      transact(()=>{
        for(const pin of picked.macros){
          const m=picked.modules.find(m=>m.id===pin.id);
          getModule(match.ids.get(pin.id)).params[pin.key]=m.params[pin.key];
        }
      },'wire','Applied '+picked.macros.length+' pins to '+match.label+'. Undo restores the previous values.');
    }
    function insert(complete){
      try{
        const p=complete?preview():null;
        const bundle=p?Project.extract(p,p.modules.map(m=>m.id),p.name):current();
        stopPreview();closeDialog();installBundle(bundle);
      }catch(e){say(e.message,true)}
    }
    function save(file){
      try{
        const x=current(),info=bank.inspect(x);
        const {version,kind,family,role,range,phrase:defaultPhrase,level,articulation,description,author}=info;
        const instrument={version,kind,family,role,range,phrase:phrase.value||defaultPhrase,level,articulation,description,
          tags:tags.value.split(',').map(t=>t.trim()).filter(Boolean),author:creator.value.trim()||author,id:'custom-'+crypto.randomUUID()};
        const kept=Project.bundle({...x,name:variant.value.trim(),instrument},Library);
        if(file){saveJSON(kept);say('Download requested. Open the instrument file to reuse it.');return}
        const saved=storeBundle(kept);groups();renderList();
        say(saved?'Stored in My instruments. Export a file to keep a portable copy.':'Available for this session only. Export a file to keep it.',!saved);
      }catch(e){say(e.message,true)}
    }
    async function importSounds(source){
      let count=0,skipped=0,bytes=0;const accepted=[];
      const picked=Array.from(source.files);source.value='';
      for(const f of picked){
        if(source===folder&&!/\.(?:opensynthrack|stillwell)\.instrument\.json$/i.test(f.name))continue;
        if(!modal.open||!stage.isConnected)return;
        try{
          if(count>=128||f.size>Project.limits.bytes||bytes+f.size>40e6)throw Error('Batch exceeds limits');
          const b=Project.parse(await f.text(),Library);
          if(!modal.open||!stage.isConnected)return;
          if(b.kind!=='subrack')throw Error('Expected an instrument');
          bytes+=f.size;accepted.push(b);count++;
        }catch{skipped++}
      }
      let stored=true;
      if(count){
        bundles.push(...accepted);
        try{localStorage.setItem(bundleKey,JSON.stringify(bundles))}catch{stored=false}
        renderCatalog();groups();family.value='@saved';query=search.value='';select(accepted[0]);
      }
      message.textContent=count+' imported · '+skipped+' skipped.'+(stored?'':' Session only.');
    }
    closePreview=stopPreview;
    const cleanup=()=>{
      if(modal.open&&stage.isConnected)return;
      modal.removeEventListener('close',cleanup);stopPreview();if(closePreview===stopPreview)closePreview=null;
    };
    modal.addEventListener('close',cleanup);
    groups();select(bank.stock[0]);search.focus();
  }
  return {init,open};
})();
