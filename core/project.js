// OpenSynthRack v2 project data. No audio context, DOM, storage or running DSP state.
const Project = (() => {
  'use strict';
  const limits = Object.freeze({
    modules:256, shelves:64, cables:4096, macros:2048, seconds:30,
    totalSeconds:120, sampleRate:48000, bytes:20000000
  });
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const value = (o,k,fallback) => own(o,k) ? o[k] : fallback;
  function check(ok,message) { if(!ok) throw new Error(message); }
  function record(o,label) {
    check(o && typeof o==='object' && !Array.isArray(o) && !ArrayBuffer.isView(o), 'Expected '+label+'.');
    return o;
  }
  function list(a,label,max,min=0) {
    check(Array.isArray(a) && a.length>=min && a.length<=max,
      label+' must have '+(min===max?min:min+' to '+max)+' entries.');
    return a;
  }
  function number(n,min,max,label,integer=false) {
    check(Number.isFinite(n) && n>=min && n<=max && (!integer||Number.isInteger(n)),
      label+' must be '+(integer?'an integer ':'')+'between '+min+' and '+max+'.');
    return n;
  }
  function flag(o,k) {
    const b=value(o,k,false);
    check(typeof b==='boolean',k+' must be true or false.');
    return b;
  }
  function label(s,max=96) {
    check(typeof s==='string' && s.length<=max && s.trim() && !/[\x00-\x1f\x7f]/.test(s),
      'Use a name of 1 to '+max+' characters.');
    return s;
  }
  function ident(id) {
    check(typeof id==='string' && /^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(id) &&
      !own(Object.prototype,id), 'Invalid or reserved identifier.');
    return id;
  }
  function definition(lib,type) {
    check(own(lib,ident(type)), 'Unknown module type '+type+'.');
    return lib[type];
  }

  // Canonical base64 only. Check byte count and padding before decoding or allocating.
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const digits=new Uint8Array(128);
  for(let i=0;i<64;i++) digits[alphabet.charCodeAt(i)]=i;
  const maxSamples=limits.seconds*limits.sampleRate;
  function pcmLength(s) {
    check(typeof s==='string' && s.length>0 && s.length%4===0 &&
      s.length<=4*Math.ceil(maxSamples*2/3),'Expected up to 30 seconds of base64 PCM16 audio.');
    const pad=s.endsWith('==')?2:s.endsWith('=')?1:0, bytes=s.length*3/4-pad;
    const invalid=s.search(/[^A-Za-z0-9+/]/);
    check(bytes%2===0 && invalid===(pad?s.length-pad:-1) &&
      (digits[s.charCodeAt(s.length-pad-1)] & ((1<<(2*pad))-1))===0,
      'Invalid base64 or incomplete PCM16 audio.');
    return bytes/2;
  }
  function decode(s) {
    const out=new Int16Array(pcmLength(s)), bytes=new DataView(out.buffer);
    for(let i=0,j=0;i<s.length;i+=4) {
      const v=digits[s.charCodeAt(i)]<<18 | digits[s.charCodeAt(i+1)]<<12 |
              digits[s.charCodeAt(i+2)]<<6 | digits[s.charCodeAt(i+3)];
      bytes.setUint8(j++,v>>16);
      if(j<bytes.byteLength) bytes.setUint8(j++,v>>8);
      if(j<bytes.byteLength) bytes.setUint8(j++,v);
    }
    // The file is little endian even on big-endian hosts.
    if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1) {
      for(let i=0;i<out.length;i++) out[i]=bytes.getInt16(2*i,true);
    }
    return out;
  }
  function encode(input) {
    const kind=Object.prototype.toString.call(input), floats=kind==='[object Float32Array]';
    check(ArrayBuffer.isView(input) && (floats||kind==='[object Int16Array]') &&
      input.length>=1 && input.length<=maxSamples, 'Use 1 frame to 30 seconds of mono 48 kHz PCM.');
    const bytes=new DataView(new ArrayBuffer(input.length*2));
    for(let i=0;i<input.length;i++) {
      const n=input[i];
      check(Number.isFinite(n),'Audio contains a non-finite sample.');
      bytes.setInt16(2*i,floats?Math.max(-32768,Math.min(32767,Math.round(n*32768))):n,true);
    }
    const blocks=[], n=bytes.byteLength;
    let part='';
    for(let i=0;i<n;i+=3) {
      const v=bytes.getUint8(i)<<16 | (i+1<n?bytes.getUint8(i+1)<<8:0) | (i+2<n?bytes.getUint8(i+2):0);
      part+=alphabet[v>>18]+alphabet[v>>12&63]+(i+1<n?alphabet[v>>6&63]:'=')+(i+2<n?alphabet[v&63]:'=');
      if(part.length>=8192){blocks.push(part);part=''}
    }
    blocks.push(part);
    return blocks.join('');
  }

  function row(values,key,low=0,high=127) {
    return Array.from(list(values,key,16,16), n=>key==='steps' ?
      (n===null?null:number(n,low,high,'MIDI note',true)) : number(n,0,1,key));
  }
  function scenes(values) {
    const n=list(values,'Arrangement',8,1).length;
    return Array.from(values,(s,i)=>{
      record(s,'a scene');
      return {
        name:label(value(s,'name','Section '+(i+1))),
        bars:number(s.bars,1,256,'Section length',true),
        level:number(s.level,0,1,'Section level'),
        density:number(s.density,0,1,'Section density'),
        color:number(s.color,0,1,'Section color'),
        transpose:number(s.transpose,-24,24,'Section transpose',true),
        weights:Array.from(list(s.weights,'Transition weights',n,n),v=>number(v,0,100,'Transition weight'))
      };
    });
  }
  function moduleData(raw,lib,shelf) {
    record(raw,'a module');
    const id=ident(raw.id), type=ident(raw.type), def=definition(lib,type);
    const controls=record(value(raw,'params',{}),'controls for '+id), params={};
    for(const key of Object.keys(controls)) check(own(def.knobs,key),'Unknown control '+id+'.'+key+'.');
    for(const [key,spec] of Object.entries(def.knobs)) {
      const [,low,high,step,initial]=spec, k=id+'.'+key;
      params[key]=Array.isArray(low) ?
        number(value(controls,key,high),0,low.length-1,k,true) :
        number(value(controls,key,initial),low,high,k,step===1);
    }
    const m={id,type,name:label(value(raw,'name',def.name)),params,
      bypass:flag(raw,'bypass'),collapsed:flag(raw,'collapsed'),shelf:ident(value(raw,'shelf',shelf))};
    if(def.fields){
      m.schema=1;
      check(!own(raw,'schema')||raw.schema===1,'Unsupported score version.');
      for(const [key,[initial,validate]] of Object.entries(def.fields))m[key]=validate(value(raw,key,initial));
    }
    if(type==='seq') {
      for(const key of ['steps','chance','accents']) m[key]=row(value(raw,key,def[key]),key);
    } else check(!['steps','chance','accents'].some(k=>own(raw,k)),'Note rows belong to a sequencer.');
    if(type==='arrange') m.scenes=scenes(value(raw,'scenes',def.scenes));
    else check(!own(raw,'scenes'),'Sections belong to an arranger.');
    if(own(raw,'pcm')) {
      check(type==='sampler'||type==='granular','Only samplers and granular modules accept audio.');
      m.pcm=raw.pcm;
      m.sampleName=label(value(raw,'sampleName','Imported audio'),255);
    } else check(!own(raw,'sampleName'),'Sample name without audio.');
    return m;
  }

  // Validate signal direction and type before sorting, including disconnected islands.
  function order(p,lib) {
    const defs=new Map(), upstream=new Map(), occupied=new Set();
    for(const m of list(p.modules,'Modules',limits.modules)) {
      record(m,'a module');
      const id=ident(m.id);
      check(!defs.has(id),'Duplicate module ID '+id+'.');
      defs.set(id,definition(lib,m.type));
      upstream.set(id,[]);
    }
    function jack(endpoint,side) {
      check(typeof endpoint==='string' && endpoint.length<=129,'A jack must be module.port.');
      const parts=endpoint.split('.');
      check(parts.length===2,'A jack must be module.port.');
      const [id,pin]=parts, ports=defs.get(id)?.[side];
      check(ports && own(ports,pin),'Connect an output to an input. Check '+endpoint+'.');
      return [id,ports[pin]];
    }
    for(const pair of list(p.cables,'Cables',limits.cables)) {
      const [src,dst]=list(pair,'Cable',2,2);
      const [from,a]=jack(src,'outs'), [to,b]=jack(dst,'ins');
      check(a===b,'Match the jack types (audio, CV, gate or music).');
      check(!occupied.has(dst),'Only one cable per input. Unplug '+dst+' first.');
      occupied.add(dst);
      upstream.get(to).push(from);
    }
    const visiting=new Set(), seen=new Set(), sorted=[];
    function visit(id) {
      if(seen.has(id)) return;
      check(!visiting.has(id),'External feedback is disabled. Use the echo feedback control.');
      visiting.add(id);
      upstream.get(id).forEach(visit);
      visiting.delete(id);
      seen.add(id);
      sorted.push(id);
    }
    for(const id of defs.keys()) visit(id);
    return sorted;
  }

  function bindings(modules,raw,lib) {
    const byId=new Map(modules.map(m=>[m.id,m])), seen=new Set();
    return Array.from(list(raw,'Macros',limits.macros),binding=>{
      record(binding,'a macro binding');
      const id=ident(binding.id), key=ident(binding.key), m=byId.get(id), target=id+'.'+key;
      check(m && own(m.params,key),'Missing macro target '+target+'.');
      check(!seen.has(target),'Duplicate macro target '+target+'.');
      seen.add(target);
      const title=own(binding,'name')?binding.name:lib?.[m.type]?.knobs[key]?.[0]??key;
      return {id,key,name:label(title)};
    });
  }
  function checkTotals(modules,cables,macros) {
    list(modules,'Modules',limits.modules);
    list(cables,'Cables',limits.cables);
    list(macros,'Macros',limits.macros);
    let count=0;
    for(const m of modules) if(own(m,'pcm')) {
      count+=pcmLength(m.pcm);
      check(count<=limits.totalSeconds*limits.sampleRate, 'Project audio exceeds 120 seconds.');
    }
  }
  // Optional performance choices. A plain project always opens at its saved settings.
  function profiles(raw) {
    record(raw,'playback profiles');
    const choices={};
    for(const [key,entry] of Object.entries(raw)){
      check(['canonical','living','unbound'].includes(key),'Unknown playback profile.');
      record(entry,'a playback profile');
      const settings={};
      if(own(entry,'seed'))settings.seed=number(entry.seed,1,4294967295,'Profile seed',true);
      for(const [name,lo,hi] of [['intensity',0,1],['swing',0,.48],['bpm',40,200]]){
        if(!own(entry,name))continue;
        const range=list(entry[name],name,2,2);
        const low=number(range[0],lo,hi,name);
        settings[name]=[low,number(range[1],low,hi,name)];
        check(key!=='canonical'||range[0]===range[1],'A reference performance needs fixed values.');
      }
      choices[key]=settings;
    }
    return choices;
  }
  function normalize(raw,lib) {
    record(raw,'an OpenSynthRack project');
    if(raw.version===1) raw=migrate(raw);
    check(raw.version===2 && (!own(raw,'kind')||raw.kind==='project'),'Expected an OpenSynthRack v2 project or v1 patch.');
    const description=value(raw,'description','');
    check(typeof description==='string' && description.length<=1000,'Use up to 1000 characters for the description.');
    const ids=new Set();
    const shelves=Array.from(list(value(raw,'shelves',[{id:'main',name:'Main'}]),'Shelves',limits.shelves,1),s=>{
      record(s,'a shelf');
      const id=ident(s.id);
      check(!ids.has(id),'Duplicate shelf ID '+id+'.');
      ids.add(id);
      return {id,name:label(value(s,'name',id))};
    });
    const modules=Array.from(list(value(raw,'modules',[]),'Modules',limits.modules),entry=>{
      const m=moduleData(entry,lib,shelves[0].id);
      check(ids.has(m.shelf),'Missing shelf for '+m.id+'.');
      return m;
    });
    const cables=value(raw,'cables',[]);
    order({modules,cables},lib);
    const macros=bindings(modules,value(raw,'macros',[]),lib);
    checkTotals(modules,cables,macros);
    // Only an identifier can link a save to the local, read-only lesson catalog (xNN musical examples or yNN module basics).
    if(own(raw,'study'))check(typeof raw.study==='string'&&/^[xy][0-9]{2}$/.test(raw.study),'Invalid study identifier.');
    return {version:2,name:label(value(raw,'name','Untitled')),description,
      ...(own(raw,'study')?{study:raw.study}:{}),
      ...(own(raw,'profiles')?{profiles:profiles(raw.profiles)}:{}),
      seed:number(value(raw,'seed',1),1,4294967295,'Seed',true),
      bpm:number(value(raw,'bpm',90),40,200,'Tempo'),
      swing:number(value(raw,'swing',0),0,.48,'Swing'),
      intensity:number(value(raw,'intensity',.5),0,1,'Intensity'),
      master:number(value(raw,'master',.55),0,1,'Master level'),
      shelves,modules,cables:cables.map(([a,b])=>[a,b]),macros};
  }

  function fresh(used,type) {
    const stem=type.slice(0,58);
    let n=1;
    while(used.has(stem+n)) n++;
    used.add(stem+n);
    return stem+n;
  }
  function destination(p,shelfId) {
    const shelf=shelfId===undefined?p.shelves[0].id:ident(shelfId);
    check(p.shelves.some(s=>s.id===shelf),'Select an existing shelf.');
    return shelf;
  }
  function add(p,lib,type,shelfId) {
    check(p.modules.length<limits.modules,'The rack already holds 256 modules.');
    const id=fresh(new Set(p.modules.map(m=>m.id)),ident(type));
    const m=moduleData({id,type},lib,destination(p,shelfId));
    p.modules.push(m);
    return m;
  }

  // Subracks use a single virtual shelf and never retain a connection to the original project.
  function extract(p,ids,name,macros) {
    const selected=new Set(ids);
    const modules=p.modules.filter(m=>selected.has(m.id)).map(m=>{
      // Share immutable PCM strings. Only controls and musical arrays need copies.
      const copy={...m,shelf:'main',params:{...m.params}};
      if(m.type==='seq') for(const key of ['steps','chance','accents']) copy[key]=m[key].slice();
      if(m.type==='arrange') copy.scenes=scenes(m.scenes);
      if(m.schema)for(const key of ['pages','rules','movements','scale','chords','intervals'])if(own(m,key))copy[key]=structuredClone(m[key]);
      return copy;
    });
    check(modules.length && modules.length===selected.size,'Select existing modules for the subrack.');
    const cables=p.cables.filter(pair=>pair.every(x=>selected.has(x.split('.')[0]))).map(pair=>pair.slice());
    const targets=macros===undefined?(p.macros||[]).filter(b=>selected.has(b.id)):macros;
    return {version:2,kind:'subrack',name:label(name),modules,cables,macros:bindings(modules,targets)};
  }
  function bundle(raw,lib) {
    record(raw,'a subrack');
    check(raw.version===2 && raw.kind==='subrack','Expected an OpenSynthRack v2 subrack.');
    const modules=Array.from(list(raw.modules,'Subrack modules',limits.modules,1),m=>{
      record(m,'a module');
      return {...m,shelf:'main'};
    });
    const p=normalize({version:2,name:raw.name,modules,cables:raw.cables,macros:value(raw,'macros',[])},lib);
    const b={version:2,kind:'subrack',name:p.name,modules:p.modules,cables:p.cables,macros:p.macros};
    // Descriptive data only. Graph wiring and exposed jacks come from the validated modules.
    if(own(raw,'instrument')){
      const t=record(raw.instrument,'instrument metadata');
      check(t.version===1,'Unsupported instrument metadata version.');
      check(t.kind==='instrument'||t.kind==='ensemble','Choose an instrument or an ensemble.');
      check(typeof t.id==='string'&&/^[a-z0-9][a-z0-9-]{0,95}$/.test(t.id),'Invalid instrument ID.');
      const range=list(t.range,'MIDI range',2,2).map(n=>number(n,0,127,'MIDI note',true));
      check(range[0]<=range[1],'The low note must come first.');
      b.instrument={version:1,id:t.id,kind:t.kind,family:label(t.family),role:label(t.role),
        tags:list(t.tags,'Instrument tags',24).map(tag=>label(tag,48)),range,phrase:label(t.phrase),
        level:number(t.level,.01,1,'Audition level'),articulation:label(t.articulation,256),
        description:label(t.description,512),author:label(t.author,160)};
    }
    return b;
  }
  function insert(p,raw,lib,shelfId) {
    const shelf=destination(p,shelfId), b=bundle(raw,lib);
    const used=new Set([...p.modules,...b.modules].map(m=>m.id)), remap=new Map();
    for(const m of b.modules) {
      const id=fresh(used,m.type);
      remap.set(m.id,id);
      m.id=id;
      m.shelf=shelf;
    }
    const cables=b.cables.map(pair=>pair.map(x=>{
      const [id,key]=x.split('.');
      return remap.get(id)+'.'+key;
    }));
    const macros=b.macros.map(x=>({...x,id:remap.get(x.id)}));
    // Both graphs are valid and disjoint. Check combined bounds before committing any edits.
    checkTotals([...p.modules,...b.modules],[...p.cables,...cables],[...(p.macros||[]),...macros]);
    p.modules.push(...b.modules);
    p.cables.push(...cables);
    (p.macros??=[]).push(...macros);
    return b.modules;
  }

  // Convert the fixed v1 panel into editable modules. Keep this independent of classic/rack.js.
  function migrate(p) {
    const k=record(p.knobs,'v1 knobs'), rows=record(p.steps,'v1 note rows');
    const read=(key,min=0,max=1,int=false)=>number(k[key],min,max,'v1 '+key,int);
    const name=label(p.name,64);
    check(typeof p.description==='string' && p.description.length<=300,'Invalid v1 description.');
    const modules=[], cables=[];
    const put=(id,type,params,extra={})=>modules.push({id,type,params,...extra});
    const rate=read('rate',.006,4);
    put('time','clock',{division:read('division',0,2,true)});
    put('wave','lfo',{rate,wave:0,depth:1,phase:0});
    put('tide','lfo',{rate:rate*.317,wave:0,depth:1,phase:0});
    for(const t of ['a','b']) {
      const suffix=' '+t.toUpperCase();
      put('seq'+t,'seq',{length:read('len'+t,1,16,true),gate:read('gate'+t,.06,.96)},
        {name:'Line'+suffix,steps:row(rows[t],'steps',24,92)});
      put('osc'+t,'osc',{wave:read('wave'+t,0,5,true),tune:read('tune'+t,-24,24,true),color:read('color'+t)},
        {name:'Oscillator'+suffix});
      put('env'+t,'env',{attack:read('attack'+t,.003,2.5),decay:read('decay'+t,.015,3),
        sustain:read('sustain'+t),release:read('release'+t,.012,5)},{name:'Envelope'+suffix});
      put('amp'+t,'vca',{gain:1,bias:0},{name:'VCA'+suffix});
    }
    put('tone','filter',{mode:0,cutoff:read('cutoff',50,14000,true),q:read('q',.55,4),depth:read('depth',-3,3)});
    put('bed','chord',{root:read('root',29,62,true),chord:read('chord',0,3,true),bloom:read('bloom')});
    put('drive','drive',{gain:read('gain'),tone:read('tone'),blend:read('blend'),trim:read('trim',-18,6)},
      {bypass:read('pedal',0,1,true)===0});
    put('mix','mix',{a:read('mixa'),b:read('mixb'),c:read('mixc')});
    put('space','echo',{seconds:read('seconds',.06,.95),feedback:read('feedback',0,.78),wet:read('wet'),hall:read('hall')});
    put('out','output',{level:1,width:1});
    read('wander'); // The new sequencer plays the written notes without the hidden v1 variation.
    const outputs=new Set(('time.tick time.half time.wave time.tide seqa.pitch seqa.gate seqb.pitch seqb.gate '+
      'osca.out oscb.out enva.out envb.out ampa.out ampb.out tone.out bed.out drive.out mix.out space.out').split(' '));
    const inputs=new Set(('seqa.clock seqb.clock osca.pitch oscb.pitch enva.gate envb.gate ampa.in ampa.level '+
      'ampb.in ampb.level tone.in tone.cv tone.env bed.cv drive.in mix.a mix.b mix.bed space.in out.in').split(' '));
    const names={'time.wave':'wave.out','time.tide':'tide.out','bed.cv':'bed.swell',
      'mix.bed':'mix.c','mix.out':'mix.sum','out.in':'out.left'};
    for(const pair of list(p.cables,'v1 cables',64)) {
      const [a,b]=list(pair,'v1 cable',2,2);
      check(outputs.has(a) && inputs.has(b),'Invalid v1 cable.');
      if(a==='space.out' && b==='out.in') cables.push(['space.left','out.left'],['space.right','out.right']);
      else cables.push([names[a]||a,names[b]||b]);
    }
    return {version:2,name,description:p.description,bpm:read('bpm',42,170,true),master:read('master'),modules,cables};
  }

  function bounded(text) {
    check(typeof text==='string' && text.length<=limits.bytes,'Use a JSON file up to 20 MB.');
    if(text.length>limits.bytes/3) {
      let bytes=0;
      for(const ch of text) {
        const code=ch.codePointAt(0);
        bytes+=code<128?1:code<2048?2:code<65536?3:4;
        check(bytes<=limits.bytes,'Use a JSON file up to 20 MB.');
      }
    }
    return text;
  }
  function validated(raw,lib) {
    return raw?.kind==='subrack'?bundle(raw,lib):normalize(raw,lib);
  }
  function stringify(raw,lib) {
    return bounded(JSON.stringify(validated(raw,lib)));
  }
  function parse(text,lib) {
    let raw;
    bounded(text);
    try {raw=JSON.parse(text)} catch {throw new Error('Invalid project JSON.')}
    return validated(raw,lib);
  }
  return Object.freeze({limits,profiles,normalize,order,add,extract,bundle,insert,encode,decode,stringify,parse});
})();
