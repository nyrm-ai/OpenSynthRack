// OpenSynthRack · The panel, offline render and a future game share this transport.
// No DOM in the module factories or sample loop. Load the factories before this file.
'use strict';
function moduleLibrary(){
  return {...sources(),...patterns(),...effects(),...spatial(),...musicModules(),...acoustic()};
}
const Library=moduleLibrary();
function discoverStems(project,lib,opts={}){
  const includeMaster=opts.includeMaster!==false;
  const maxChannels=opts.maxChannels??Infinity;
  const stems=[];
  const seen=new Set();
  const byId=new Map(project.modules.map(m=>[m.id,m]));
  const srcFor=new Map(project.cables.map(([a,b])=>[b,a]));
  const push=s=>{
    if(stems.length>=maxChannels)return;
    const key=s.kind==='master'?'M:'+s.ch:s.kind==='in'?'I:'+s.nodeId+'.'+s.port:'O:'+s.nodeId+'.'+s.port;
    if(seen.has(key))return;
    seen.add(key);stems.push(s);
  };
  if(includeMaster){
    push({kind:'master',ch:0,label:'Master Mix (Left)'});
    push({kind:'master',ch:1,label:'Master Mix (Right)'});
  }
  // 1. Every output sink branch (stereo pair or mono)
  for(const m of project.modules){
    if(m.bypass)continue;
    if(m.type==='output'){
      const hasL=srcFor.has(m.id+'.left'),hasR=srcFor.has(m.id+'.right');
      if(hasL&&hasR){
        push({kind:'in',nodeId:m.id,port:'left',gainKey:'level',label:m.name+' (Left)'});
        push({kind:'in',nodeId:m.id,port:'right',gainKey:'level',label:m.name+' (Right)'});
      }else if(hasL){
        push({kind:'in',nodeId:m.id,port:'left',gainKey:'level',label:m.name+' (Mono)'});
      }else if(hasR){
        push({kind:'in',nodeId:m.id,port:'right',gainKey:'level',label:m.name+' (Mono)'});
      }
    }else if((m.type==='pan'||m.type==='direct')&&srcFor.has(m.id+'.in')){
      push({kind:'in',nodeId:m.id,port:'in',gainKey:'level',label:m.name});
    }
  }
  // 2. Every wired Mixer input (individual voice stems post-fader!)
  for(const m of project.modules){
    if(m.bypass||m.type!=='mix')continue;
    for(const ch of ['a','b','c','d']){
      const src=srcFor.get(m.id+'.'+ch);
      if(!src)continue;
      const [upId]=src.split('.');
      const up=byId.get(upId);
      const label=(up?up.name:upId)+' ('+m.name+' '+ch.toUpperCase()+')';
      push({kind:'in',nodeId:m.id,port:ch,gainKey:ch,label});
    }
  }
  // 3. If the rack has no mixers and few stems, also capture dry audio sources so post-processing has dry + wet
  if(stems.length<=4){
    for(const m of project.modules){
      if(m.bypass)continue;
      const spec=lib[m.type];
      if(!spec||!['Sources','Drums'].includes(spec.category))continue;
      if(spec.outs.out==='audio')push({kind:'out',nodeId:m.id,port:'out',label:m.name+' (Dry)'});
    }
  }
  return stems;
}
function sampleStem(graph,stem){
  if(stem.kind==='master')return stem.ch<graph.bus.length?graph.bus[stem.ch]:0;
  const n=graph.ids.get(stem.nodeId);
  if(!n)return 0;
  let v=stem.kind==='in'?(n.i[stem.port]||0):(n.o[stem.port]||0);
  if(stem.gainKey&&Number.isFinite(n.params[stem.gainKey]))v*=n.params[stem.gainKey];
  if(!Number.isFinite(v))return 0;
  return .78*Math.tanh(v*graph.master/.78);
}
function encodeMultiWAV(channels,sr,chunks,comment=''){
  let totalFrames=0;
  for(const c of chunks)totalFrames+=c.length/channels;
  const dataBytes=totalFrames*channels*2;
  const infoText=comment?comment+'\0':'';
  const infoBytes=infoText?new TextEncoder().encode(infoText):null;
  const infoPad=infoBytes?(infoBytes.length&1):0;
  const listChunkSize=infoBytes?(4+8+infoBytes.length+infoPad):0; // 'INFO' + 'ICMT' + len + data + pad
  const headerBytes=44+(listChunkSize?8+listChunkSize:0);
  const buf=new ArrayBuffer(headerBytes+dataBytes);
  const v=new DataView(buf),u8=new Uint8Array(buf);
  const word=(o,s)=>{for(let j=0;j<s.length;j++)v.setUint8(o+j,s.charCodeAt(j))};
  const i16=(o,x)=>v.setInt16(o,x,true),i32=(o,x)=>v.setUint32(o,x,true);
  word(0,'RIFF');i32(4,headerBytes+dataBytes-8);word(8,'WAVE');
  word(12,'fmt ');i32(16,16);i16(20,1);i16(22,channels);i32(24,sr);
  i32(28,sr*channels*2);i16(32,channels*2);i16(34,16);
  let off=36;
  if(infoBytes){
    word(off,'LIST');i32(off+4,listChunkSize);word(off+8,'INFO');
    word(off+12,'ICMT');i32(off+16,infoBytes.length);
    u8.set(infoBytes,off+20);
    off+=8+listChunkSize;
  }
  word(off,'data');i32(off+4,dataBytes);off+=8;
  for(const c of chunks){
    const src=new Uint8Array(c.buffer,c.byteOffset,c.byteLength);
    u8.set(src,off);off+=src.byteLength;
  }
  return buf;
}
function formatTrackSheet(projectName,stems,sr){
  const lines=['OpenSynthRack Multi-Track Recording: '+projectName,'Sample rate: '+sr+' Hz · 16-bit PCM · '+stems.length+' channels',
    'Tip for Audacity: File -> Import -> Audio (or drag this .wav straight in). Each channel loads as its own aligned track.',''];
  stems.forEach((s,i)=>lines.push('Channel '+String(i+1).padStart(2,' ')+' : '+s.label));
  return lines.join('\n');
}
function prepareGraph(project,layout,cache=null){
  const p=Project.normalize(project,Library);
  const order=Project.order(p,Library);
  const incoming=new Map();
  for(const m of p.modules)if(m.pcm){
    // UI-only reordering and cable edits must not retrigger long samples.
    if(cache?.get(m.id)===m.pcm)m.keepPCM=true;
    else m.sample=Project.decode(m.pcm);
    incoming.set(m.id,m.pcm);
    delete m.pcm;
  }
  if(cache){cache.clear();for(const [id,text] of incoming)cache.set(id,text)}
  return {p,order,layout};
}

class Instrument {
  constructor(sr,plan,prior=null){
    this.sr=sr;
    this.library=prior?.library||(Instrument.sharedLibrary??=moduleLibrary());
    this.frame=prior?.frame||0;this.beat=prior?.beat||0;
    this.p=plan.p;this.layout=plan.layout;
    this.state=prior?.state?{...prior.state}:{tension:.5,danger:0,health:1,focus:.5,...(plan.state||{})};
    if(plan.state)Object.assign(this.state,plan.state);
    this.bus=new Float64Array(this.layout.count);
    this.dc=new Float64Array(this.bus.length);
    this.hp=1-Math.exp(-6.2831853*16/sr);
    this.master=prior?.master??this.p.master;
    this.smooth=1-Math.exp(-1/(sr*.012));
    this.glide=1-Math.exp(-8/(sr*.012));
    this.nodes=[];this.ids=new Map();
    this.ramps=[];
    const source=new Map(plan.p.cables.map(([a,b])=>[b,a]));
    const byId=new Map(this.p.modules.map(m=>[m.id,m]));
    for(const id of plan.order){
      const m=byId.get(id),spec=this.library[m.type];
      let seed=this.p.seed>>>0;
      for(let j=0;j<id.length;j++)seed=Math.imul(seed^id.charCodeAt(j),16777619)>>>0;
      const old=prior?.ids.get(id);
      if(m.keepPCM&&old?.m.sample)m.sample=old.m.sample;
      const reuse=old&&old.m.type===m.type&&(!spec.fields||Object.keys(spec.fields).every(key=>JSON.stringify(old.m[key])===JSON.stringify(m[key])))&&prior.p.seed===this.p.seed&&m.sample===old.m.sample;
      const run=reuse?old.run:spec.create(sr,seed||1,m);
      const i={},o={},links=[],connected={},upstream={},pass=[];
      for(const name of Object.keys(spec.ins)){
        const wire=source.get(id+'.'+name);i[name]=0;
        if(wire){
          const [up,jack]=wire.split('.');
          links.push({from:this.ids.get(up).o,jack,name});connected[name]=true;upstream[name]={c:this.ids.get(up).c,port:jack};
        }
      }
      for(const name of Object.keys(spec.outs)){
        o[name]=0;
        const input=Object.keys(spec.ins).find(k=>spec.ins[k]===spec.outs[name]);
        pass.push({name,input});
      }
      const c={frame:this.frame,beat:this.beat,bar:Math.floor(this.beat/4),intensity:this.p.intensity,
        swing:this.p.swing,bpm:this.p.bpm,sr,layout:this.layout,bus:this.bus,connected,upstream,state:this.state,step:reuse?old.c.step:-1};
      const n={m,run,i,o,c,links,pass,params:{...m.params},spec};
      this.nodes.push(n);this.ids.set(id,n);
    }
  }
  setState(name,val){
    if(typeof name!=='string'||!name||!Number.isFinite(val))return;
    this.state[name]=Math.max(0,Math.min(name==='enemies'?65535:1,val));
  }
  patchModule(id,data){
    const n=this.ids.get(id);
    if(!n||!data||typeof data!=='object')return;
    if(Array.isArray(data.steps))n.m.steps=data.steps;
    if(Array.isArray(data.chance))n.m.chance=data.chance;
    if(Array.isArray(data.accents))n.m.accents=data.accents;
    if(Array.isArray(data.scenes))n.m.scenes=data.scenes;
    if(typeof data.bypass==='boolean')n.m.bypass=data.bypass;
    if(data.params&&typeof data.params==='object'){
      for(const [k,v] of Object.entries(data.params))this.update(id,k,v);
    }
  }
  update(id,key,val){
    // These messages are generated from validated controls. Reject stale edits after a load.
    if(!Number.isFinite(val))return;
    if(!id){
      if(['bpm','swing','master','intensity'].includes(key))this.p[key]=val;
      return;
    }
    const n=this.ids.get(id),k=n?.spec.knobs[key];
    if(!k)return;
    const discrete=Array.isArray(k[1])||k[3]===1&&!['Hz','ms'].includes(k[5]);
    const before=n.m.params[key];
    n.m.params[key]=val;
    if(discrete){n.params[key]=val;return}
    if(before===n.params[key]&&before!==val&&!this.ramps.some(r=>r.n===n&&r.key===key))this.ramps.push({n,key});
  }
  tick(){
    const bus=this.bus,nodes=this.nodes,p=this.p;
    bus.fill(0);
    if((this.frame&7)===0){
      const list=this.ramps;
      for(let h=list.length-1;h>=0;h--){
        const r=list[h],v=r.n.params[r.key],to=r.n.m.params[r.key];
        if(Math.abs(v-to)<.0000002){r.n.params[r.key]=to;list[h]=list[list.length-1];list.pop()}
        else r.n.params[r.key]=v+(to-v)*this.glide;
      }
    }
    const bar=Math.floor(this.beat*.25);
    for(let j=0;j<nodes.length;j++){
      const n=nodes[j],ctx=n.c;
      ctx.frame=this.frame;ctx.beat=this.beat;ctx.bar=bar;ctx.bpm=p.bpm;ctx.swing=p.swing;ctx.intensity=p.intensity;
      for(let k=0;k<n.links.length;k++){
        const l=n.links[k];
        n.i[l.name]=l.from[l.jack];
      }
      if(n.m.bypass){
        for(let k=0;k<n.pass.length;k++){
          const q=n.pass[k];n.o[q.name]=q.input?n.i[q.input]:0;
        }
      }else n.run(n.i,n.params,n.o,ctx,n.m);
      if(this.noteSink&&n.m.type==='player'&&n.o.notes)this.noteSink(n.m.id,n.o.notes.steps[0],ctx);
      if(this.noteSink&&n.m.type==='seq'){
        if(n.o.gate&&!n.prevGate)this.noteSink(n.m.id,null,ctx,n.o);
        n.prevGate=n.o.gate;
      }
    }
    this.beat+=p.bpm/(60*this.sr);this.frame++;
    this.master+=(p.master-this.master)*this.smooth;
    for(let j=0;j<bus.length;j++){
      let v=bus[j];
      if(!Number.isFinite(v)){this.fault=true;v=0}
      this.dc[j]+=(v-this.dc[j])*this.hp;
      bus[j]=.78*Math.tanh((v-this.dc[j])*this.master/.78);
    }
  }
}

class PerformanceEngine {
  constructor(sr,plan,muted=false){
    this.sr=sr;this.graph=new Instrument(sr,plan);this.swap=null;
    this.muted=muted;this.started=true;this.fade=0;this.step=1/(sr*.009);
    this.peak=0;this.watch=null;this.watched=0;
    this.rec=null;
    this.tail=null;this.overlap=0;this.hold=false;this.ending=0;this.rise=0;
  }
  message(msg){
    const {type,plan,id,key,value,name,data,stems}=msg;
    if(type==='stop'){this.started=false;this.swap=null;this.hold=false;this.rise=this.ending=0}
    if(type==='hold')this.hold=!!value;
    if(type==='rise'&&this.fade===0)this.rise=1/(this.sr*Math.min(30,Math.max(.009,msg.seconds||0)));
    if(type==='finish'&&this.started){
      this.hold=false;this.ending=1/(this.sr*Math.min(30,Math.max(.009,msg.seconds||0)));
    }
    if(type==='mute')this.muted=!!value;
    if(type==='probe'){this.watch=value;this.watched=0}
    if(type==='recStart'&&Array.isArray(stems)&&stems.length){
      this.rec={stems,chunkFrames:2048,pos:0,buf:new Int16Array(2048*stems.length),ready:[]};
    }
    if(type==='recStop'){
      if(this.rec){
        if(this.rec.pos>0)this.rec.ready.push(this.rec.buf.slice(0,this.rec.pos*this.rec.stems.length));
        this.rec.done=true;
      }
    }
    if(type==='load'||type==='wire'){
      const preserve=type==='wire'&&this.started;
      const prior=this.swap?.graph||this.graph;
      const graph=new Instrument(this.sr,plan,preserve?prior:null);
      if(type==='load')this.ending=0;
      if(!preserve&&this.started&&!this.swap&&!this.tail&&msg.mix>0&&!this.rec){
        // Exactly two graphs, one device clock. Let the old effects ring under the new score.
        this.tail=this.graph;this.tail.noteSink=null;this.graph=graph;
        this.overlap=0;this.mixStep=1/(this.sr*Math.min(30,msg.mix));
      }else{
        this.swap={graph,preserve:preserve&&(!this.swap||this.swap.preserve)};
        if(!preserve)this.rise=msg.dip>0?1/(this.sr*Math.min(15,msg.dip)):0;
      }
      this.started=true;
    }
    if(type==='param')(this.swap?.graph||this.graph).update(id,key,value);
    if(type==='patch')(this.swap?.graph||this.graph).patchModule(id,data);
    if(type==='state'){
      this.graph.setState(name,value);
      this.swap?.graph.setState(name,value);
    }
  }
  process(channels){
    const count=channels[0].length;
    for(let i=0;i<count;i++){
      if(this.fade===0){
        if(this.ending){this.started=false;this.ending=0;this.swap=null}
        if(!this.started||this.swap)this.tail=null;
        if(this.swap){
          if(this.swap.preserve){
            this.swap.graph.frame=this.graph.frame;this.swap.graph.beat=this.graph.beat;
          }
          this.graph=this.swap.graph;this.swap=null;
        }
        if(!this.started||this.hold){
          for(let k=0;k<channels.length;k++)channels[k].fill(0,i);
          return;
        }
      }
      const quiet=this.swap||!this.started||this.muted||this.hold||this.ending;
      const step=this.ending||(this.swap||!quiet?this.rise:0)||this.step;
      this.fade=Math.min(1,Math.max(0,this.fade+(quiet?-step:step)));
      if(this.fade===1&&!quiet)this.rise=0;
      const gain=this.fade*this.fade*(3-2*this.fade);
      const g=this.graph;g.tick();
      if(this.watch){
        const v=g.ids.get(this.watch[0])?.o[this.watch[1]];
        if(typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)>Math.abs(this.watched))this.watched=v;
      }
      if(this.rec&&!this.rec.done){
        const r=this.rec,stems=r.stems,n=stems.length;
        let base=r.pos*n;
        for(let s=0;s<n;s++){
          const x=Math.max(-1,Math.min(1,sampleStem(g,stems[s])*gain));
          r.buf[base+s]=Math.round(x*32767);
        }
        r.pos++;
        if(r.pos>=r.chunkFrames){
          r.ready.push(r.buf);
          r.buf=new Int16Array(r.chunkFrames*n);
          r.pos=0;
        }
      }
      let a=gain,b=0;
      const tail=this.tail;
      if(tail){
        tail.tick();
        this.overlap=Math.min(1,this.overlap+this.mixStep);
        const angle=this.overlap*Math.PI*.5;
        // Equal power with bounded headroom even for two correlated full-scale buses.
        const incoming=Math.sin(angle),outgoing=Math.cos(angle);
        const level=gain*Math.min(1,1.25/(incoming+outgoing));
        a=incoming*level;b=outgoing*level;
        if(this.overlap>=1)this.tail=null;
      }
      for(let k=0;k<channels.length;k++){
        const value=(k<g.bus.length?g.bus[k]:0)*a+(tail&&k<tail.bus.length?tail.bus[k]*b:0);
        channels[k][i]=value;
        this.peak=Math.max(this.peak,Math.abs(value));
      }
    }
  }
  status(){
    const g=this.graph,steps={};
    for(const n of g.nodes)if(n.c.step>=0)steps[n.m.id]=n.c.step;
    const running=this.started||!!this.fade;
    const report={frame:g.frame,beat:g.beat,steps,running,peak:running?this.peak:0,sr:this.sr,
      probe:this.watched,muted:this.muted,fault:!!g.fault,held:this.hold,mixing:!!this.tail};
    this.peak=0;this.watched=0;return report;
  }
}
function registerRack(){
  class Processor extends AudioWorkletProcessor{
    constructor(opts){
      super();
      const {plan,muted}=opts.processorOptions;
      this.capture=!!opts.processorOptions.capture;
      this.engine=new PerformanceEngine(sampleRate,plan,muted);
      this.revision=opts.processorOptions.revision;
      if(opts.processorOptions.rise)this.engine.message({type:'rise',seconds:opts.processorOptions.rise});
      // Keep edits at their actual worklet block boundary for deterministic replay.
      this.journal=[];this.bytes=0;this.replay=null;this.offset=0;
      this.recent=new Int16Array(8192);this.used=0;
      this.events=new Float64Array(12*512);this.eventCount=0;
      this.note=(id,s,c,legacy)=>{
        if(this.eventCount>=512)return;
        const j=12*this.eventCount++,r=this.events;
        this.labels[j/12]=id;
        r[j]=c.frame;r[j+1]=c.beat;r[j+2]=s?s.beats:c.gatePeriod||.5;
        r[j+3]=s?s.vel:legacy.accent;r[j+4]=s?s.hold:.75;r[j+5]=s?s.count:1;
        if(s){for(let k=0;k<s.count;k++)r[j+6+k]=s.notes[k]}
        else r[j+6]=60+legacy.pitch*12;
      };
      this.labels=new Array(512);
      if(this.capture)this.engine.graph.noteSink=this.note;
      this.port.onmessage=e=>{
        const msg=e.data;
        if(msg.type==='load')this.revision=msg.revision;
        if(!this.capture){this.engine.message(msg);return}
        if(msg.type==='mark'){
          this.port.postMessage({marked:true,bytes:this.bytes,frame:this.engine.graph.frame,journal:this.journal,invalid:this.invalid||!!this.engine.swap||!!this.replay});
          return;
        }
        if(msg.type==='pages'){
          const c=this.engine.graph.ids.get(msg.id)?.c;
          this.port.postMessage({album:true,id:msg.id,pages:c?.pages||[],times:c?.times||[]});return;
        }
        if(msg.type==='restore'){
          this.engine=new PerformanceEngine(sampleRate,msg.plan,msg.muted);
          this.replay=msg;this.offset=0;this.used=this.eventCount=0;
          this.journal=msg.journal;this.invalid=false;this.bytes=msg.bytes||0;
          return;
        }
        if(msg.type==='load'){
          if(this.replay)this.port.postMessage({restored:true,cancelled:true});
          this.used=this.eventCount=0;this.journal=[];this.invalid=false;this.bytes=0;this.replay=null;
        }
        if(msg.type==='stop')this.replay=null;
        if(['param','patch','state','wire'].includes(msg.type)&&!this.invalid){
          // Copy mutable project values before the engine takes ownership.
          const entry=msg.type==='wire'?{...msg,plan:{...msg.plan,p:{...msg.plan.p,modules:msg.plan.p.modules.map(m=>({...m,params:{...m.params}}))}}}:msg;
          this.bytes+=msg.type==='wire'?65536+msg.plan.p.modules.reduce((a,m)=>a+(m.sample?.byteLength||0),0):256;
          if(this.bytes>16777216||this.journal.length>=8192)this.invalid=true;
          else this.journal.push({at:this.replay?.frame??(this.engine.swap&&!this.engine.swap.preserve?0:this.engine.graph.frame),msg:entry});
          // Edits made while returning take effect at the destination.
          if(this.replay&&!this.invalid)return;
        }
        this.engine.message(msg);
        if(this.engine.swap)this.engine.swap.graph.noteSink=this.note;
        else if(msg.type==='load')this.engine.graph.noteSink=this.note;
      };
      this.age=0;this.sleeping=false;this.ticks=0;
    }
    process(_inputs,outputs){
      const channels=outputs[0],len=channels[0].length;
      if(this.replay){
        const r=this.replay;
        for(let j=0;j<4&&this.engine.graph.frame<r.frame;j++){
          while(this.offset<r.journal.length&&r.journal[this.offset].at<=this.engine.graph.frame)
            this.engine.message(r.journal[this.offset++].msg);
          const count=Math.min(len,r.frame-this.engine.graph.frame,r.journal[this.offset]?.at-this.engine.graph.frame||len);
          this.engine.process(count===len?channels:channels.map(ch=>ch.subarray(0,count)));
        }
        for(let k=0;k<channels.length;k++)channels[k].fill(0);
        if(this.engine.graph.frame>=r.frame){
          while(this.offset<r.journal.length)this.engine.message(r.journal[this.offset++].msg);
          this.replay=null;this.engine.fade=0;this.engine.graph.noteSink=this.note;
          this.port.postMessage({restored:true});
        }
        return true;
      }
      this.engine.process(channels);this.age+=len;
      if(this.engine.started&&!this.engine.hold)this.ticks+=len;
      if(this.capture&&this.engine.started&&!(this.engine.hold&&this.engine.fade===0)){
        for(let j=0;j<len;j++){
          this.recent[this.used++]=Math.round(channels[0][j]*32767);
          this.recent[this.used++]=Math.round((channels[1]||channels[0])[j]*32767);
          if(this.used===this.recent.length){
            this.port.postMessage({recent:this.recent,frame:this.engine.graph.frame,notes:this.events.slice(0,this.eventCount*12),ids:this.labels.slice(0,this.eventCount)});
            this.used=this.eventCount=0;
          }
        }
      }
      const r=this.engine.rec;
      if(r&&(r.ready.length||r.done)){
        while(r.ready.length){
          const chunk=r.ready.shift();
          this.port.postMessage({recChunk:chunk.buffer},[chunk.buffer]);
        }
        if(r.done){
          this.port.postMessage({recDone:true,sr:sampleRate});
          this.engine.rec=null;
        }
      }
      if(this.age>sampleRate/20){
        const idle=!this.engine.started&&!this.engine.fade;
        if(!idle||!this.sleeping){
          const status=this.engine.status();
          status.revision=this.revision;status.swapping=!!this.engine.swap;status.ticks=this.ticks;
          this.port.postMessage(status);
        }
        this.sleeping=idle;this.age=0;
      }
      return true;
    }
  }
  registerProcessor('opensynthrack-rack-2',Processor);
}
function engineSource(){
  return [Space,expressions,musicModules,acoustic,sources,patterns,effects,spatial,moduleLibrary,sampleStem,encodeMultiWAV,formatTrackSheet,Instrument,PerformanceEngine].map(x=>x.toString()).join('\n');
}
class LiveRack{
  constructor(status,warning,options={}){
    this.status=status||(()=>{});this.warning=warning||(()=>{});
    this.externalContext=options.context||null;
    this.externalDestination=options.destination||null;
    this.workletUrl=options.workletUrl||null;
    this.states={tension:.5,danger:0,health:1,focus:.5};
    this.sampleCache=new Map();this.settings=Speakers.load();this.ctx=null;this.node=null;this.muted=false;
    this.running=false;this.generation=0;this.revision=0;this.testing=null;
  }
  get capacity(){
    const dest=this.externalDestination||this.ctx?.destination;
    return Math.max(1,Math.min(8,dest?.maxChannelCount||dest?.channelCount||2));
  }
  get layout(){return Speakers.resolve(this.settings,this.capacity)}
  async arm(){
    if(!this.ctx||this.ctx.state==='closed'){
      const ctx=this.ctx=this.externalContext||new AudioContext({latencyHint:'interactive'});
      if(!this.externalContext){
        ctx.onstatechange=()=>{
          if(this.ctx===ctx&&this.running&&['suspended','interrupted'].includes(ctx.state)){
            this.stop();this.warning('Audio interrupted. Press Play to restart.');
          }
        };
      }
      if(!ctx.audioWorklet){if(!this.externalContext)await ctx.close();throw Error('AudioWorklet unavailable. Use Chrome or a loopback server.')}
      const url=this.workletUrl||('data:text/javascript;charset=utf-8,'+encodeURIComponent(engineSource()+'\n('+registerRack.toString()+')();'));
      this.ready=ctx.audioWorklet.addModule(url);
    }
    try{
      await Promise.all([this.ready,this.ctx.resume()]);
      this.destination();
    }catch(e){this.dispose();throw e}
  }
  destination(){
    if(this.externalDestination)return;
    const dest=this.ctx.destination;
    dest.channelCountMode='explicit';dest.channelInterpretation='discrete';
    dest.channelCount=this.layout.count;
  }
  async start(project,rise=0){
    const token=++this.generation;
    await this.arm();
    if(token!==this.generation)return false;
    this.sampleCache.clear();
    const plan=prepareGraph(project,this.layout,this.sampleCache);
    plan.state={...this.states};
    if(this.onScore)this.origin=structuredClone(plan);
    const revision=++this.revision;
    if(!this.node){
      this.ticks=0;
      const node=this.node=new AudioWorkletNode(this.ctx,'opensynthrack-rack-2',{
        numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[this.capacity],
        channelInterpretation:'discrete',processorOptions:{plan,muted:this.muted,capture:!!this.onScore,revision,rise}});
      node.port.onmessage=e=>{
        if(this.node!==node)return;
        if(e.data.recent||e.data.marked||e.data.album||e.data.restored){this.onScore?.(e.data);return}
        if(e.data?.recChunk){this.acceptChunk(new Int16Array(e.data.recChunk));return}
        if(e.data?.recDone){
          const done=this._recResolve;this._recResolve=null;
          if(done)done({chunks:this._recChunks||[],sr:e.data.sr||this.ctx?.sampleRate||48000,stems:this._recStems||[]});
          this._recChunks=null;this._recStems=null;
          return;
        }
        this.ticks=e.data.ticks;this.status(e.data);
      };
      node.onprocessorerror=()=>{this.dispose();this.warning('Audio processor stopped. Press Play to reload.')};
      const destination=this.externalDestination||this.ctx.destination;
      if(this.listenLevel!==undefined){
        this.monitor=this.ctx.createGain();
        this.monitor.channelInterpretation='discrete';
        this.monitor.gain.value=this.listenLevel;
        node.connect(this.monitor);this.monitor.connect(destination);
      }else node.connect(destination);
    }else this.post({type:'load',plan,revision,dip:rise});
    this.running=true;return true;
  }
  post(message){this.node?.port.postMessage(message);this.onHistoryMessage?.(message)}
  stop(){this.stopTest();this.generation++;this.running=false;this.post({type:'stop'})}
  mute(value){if(value)this.stopTest();this.muted=!!value;this.post({type:'mute',value:this.muted})}
  probe(port){this.post({type:'probe',value:port?port.split('.'):null})}
  param(id,key,value){if(this.running)this.post({type:'param',id,key,value})}
  patch(id,data){if(this.running)this.post({type:'patch',id,data})}
  setState(name,value){
    if(typeof name!=='string'||!name||!Number.isFinite(value))return;
    const clamped=Math.max(0,Math.min(name==='enemies'?65535:1,value));
    this.states[name]=clamped;
    if(this.running)this.post({type:'state',name,value:clamped});
  }
  state(map){
    if(!map||typeof map!=='object')return {...this.states};
    for(const [k,v] of Object.entries(map))this.setState(k,v);
    return {...this.states};
  }
  getState(name){return this.states[name]??0}
  set(project,restart=false,transition={}){
    if(!this.running)return;
    if(restart)this.sampleCache.clear();
    const plan=prepareGraph(project,this.layout,this.sampleCache);
    plan.state={...this.states};
    if(restart&&this.onScore)this.origin=structuredClone(plan);
    if(restart)this.revision++;
    this.post({type:restart?'load':'wire',plan,revision:this.revision,mix:transition.mix,dip:transition.dip});
  }
  configure(settings,project){
    this.stopTest();this.settings=settings;
    if(this.ctx&&this.ctx.state!=='closed')this.destination();
    this.set(project);
  }
  stopTest(){if(this.testing){this.testing.stop();this.testing.disconnect();this.testing=null}}
  async identify(index,layout){
    if(this.muted)throw Error("Unmute the rack before testing speakers.");
    await this.arm();
    this.stopTest();
    if(index>=this.layout.count||this.layout.count!==layout.count)throw Error('Output changed. Check the current speaker layout.');
    const source=this.testing=Speakers.tone(this.ctx,layout,index);
    source.connect(this.externalDestination||this.ctx.destination);
    source.onended=()=>{source.disconnect();if(this.testing===source)this.testing=null};
    source.start();
  }
  acceptChunk(chunk){
    if(!this._recChunks)return;
    this._recChunks.push(chunk);
    this._recSize+=chunk.byteLength;
    if(this._recSize<this._partLimit||this._stopping)return;
    const options=this._recOptions;
    if(!options.write || this._writing){
      // Keep the current part for finalization if the disk falls behind.
      options.limit?.();
      return;
    }
    const chunks=this._recChunks;
    this._recChunks=[];this._recSize=0;
    const stems=this._recStems,sr=this.ctx.sampleRate;
    const bytes=encodeMultiWAV(stems.length,sr,chunks,formatTrackSheet(options.title,stems,sr));
    this._writing=Promise.resolve().then(()=>options.write(bytes)).catch(error=>{
      options.failure?.(bytes,error);
    }).finally(()=>{this._writing=null});
  }
  startRecording(project,multitrack=true,options={}){
    if(!this.running)throw Error('Press Play before recording.');
    if(this.recording||this._stopping)throw Error('Finish saving the previous take first.');
    const stems=multitrack?discoverStems(project,Library):[
      {kind:'master',ch:0,label:'Master Mix (Left)'},{kind:'master',ch:1,label:'Master Mix (Right)'}
    ];
    this._recOptions=options;this._recSize=0;
    this._partLimit=options.partBytes||(options.write?64:128)*1048576;
    this._recChunks=[];this._recStems=stems;this._recStart=Date.now();
    this.post({type:'recStart',stems});
    return stems;
  }
  stopRecording(projectName='OpenSynthRack'){
    if(this._stopping)return this._stopping;
    if(!this._recStems)return Promise.resolve(null);
    this._stopping=new Promise(resolve=>{
      this._recResolve=({chunks,sr,stems})=>{
        const comment=formatTrackSheet(projectName,stems,sr);
        const bytes=encodeMultiWAV(stems.length,sr,chunks,comment);
        resolve({bytes,stems,sr,trackSheet:comment,empty:!chunks.length});
      };
      this.post({type:'recStop'});
    }).then(async result=>{await this._writing;return result}).finally(()=>{this._stopping=null;this._recOptions=null});
    return this._stopping;
  }
  get recording(){return !!this._recStems}
  dispose(){
    this.sampleCache.clear();this.stopTest();this.node?.disconnect();this.node=null;
    this.monitor?.disconnect();this.monitor=null;
    if(!this.externalContext&&this.ctx&&this.ctx.state!=='closed')this.ctx.close();
    this.ctx=null;
  }
}
function stereoPCM(plan,seconds,sr){
  // Optional exact preroll for CLI excerpts.
  if(!Number.isFinite(seconds)||seconds<.1||seconds>180||![44100,48000].includes(sr)||plan.layout.count!==2)throw Error('Invalid stereo render settings');
  const count=Math.round(sr*seconds),engine=new PerformanceEngine(sr,plan);
  for(let j=0;j<(plan.skipFrames||0);j++)engine.graph.tick();
  const out=[new Float32Array(128),new Float32Array(128)];
  const buf=new ArrayBuffer(44+count*4),v=new DataView(buf);
  const word=(i,s)=>{for(let j=0;j<s.length;j++)v.setUint8(i+j,s.charCodeAt(j))};
  const i16=(i,x)=>v.setInt16(i,x,true),i32=(i,x)=>v.setUint32(i,x,true);
  word(0,'RIFF');i32(4,count*4+36);word(8,'WAVEfmt ');i32(16,16);i16(20,1);i16(22,2);i32(24,sr);
  i32(28,sr*4);i16(32,4);i16(34,16);word(36,'data');i32(40,count*4);
  for(let block=0;block<count;block+=128){
    engine.process(out);
    for(let j=0;j<128&&block+j<count;j++){
      const n=block+j,scale=32767*Math.min(1,(count-1-n)/(sr*Math.min(.7,seconds*.1)));
      i16(44+n*4,Math.round(scale*out[0][j]));i16(46+n*4,Math.round(scale*out[1][j]));
    }
  }
  if(engine.graph.fault)throw Error('Invalid audio signal while rendering');
  return buf;
}
function multiTrackPCM(plan,seconds,sr,stems){
  if(!Number.isFinite(seconds)||seconds<.1||seconds>180||![44100,48000].includes(sr)||!Array.isArray(stems)||!stems.length)throw Error('Invalid multi-track render settings');
  const count=Math.round(sr*seconds),engine=new PerformanceEngine(sr,plan);
  for(let j=0;j<(plan.skipFrames||0);j++)engine.graph.tick();
  const out=[new Float32Array(128),new Float32Array(128)];
  if(count*stems.length*2>512*1048576)throw Error('This render exceeds 512 MiB. Shorten it or use long recording in Project tools.');
  const n=stems.length,interleaved=new Int16Array(count*n);
  const fadeFrames=sr*Math.min(.7,seconds*.1);
  for(let block=0;block<count;block+=128){
    for(let j=0;j<128&&block+j<count;j++){
      engine.graph.tick();
      const idx=block+j,scale=32767*Math.min(1,(count-1-idx)/fadeFrames);
      const base=idx*n;
      for(let s=0;s<n;s++){
        const x=Math.max(-1,Math.min(1,sampleStem(engine.graph,stems[s])));
        interleaved[base+s]=Math.round(scale*x);
      }
    }
  }
  if(engine.graph.fault)throw Error('Invalid audio signal while rendering');
  const comment=formatTrackSheet(plan.p.name||'OpenSynthRack',stems,sr);
  return {bytes:encodeMultiWAV(n,sr,[interleaved],comment),stems,sr,trackSheet:comment};
}
function exportMultiTrack(project,seconds){
  const plan=prepareGraph(project,Speakers.resolve({mode:'stereo'},2));
  const stems=discoverStems(plan.p,Library);
  const code=engineSource()+'\n'+multiTrackPCM.toString()+
    '\nself.onmessage=event=>{const res=multiTrackPCM(event.data.plan,event.data.seconds,48000,event.data.stems);self.postMessage(res,[res.bytes])}';
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  return new Promise((resolve,reject)=>{
    let worker;
    function end(){worker?.terminate();URL.revokeObjectURL(url)}
    try{
      worker=new Worker(url);
      worker.onmessage=e=>{end();resolve(e.data)};
      worker.onerror=e=>{end();reject(Error(e.message||'Could not render multi-track WAV'))};
      worker.postMessage({plan,seconds,stems});
    }catch(e){end();reject(e)}
  });
}
function exportAudio(project,seconds){
  const plan=prepareGraph(project,Speakers.resolve({mode:'stereo'},2));
  const code=engineSource()+'\n'+stereoPCM.toString()+
    '\nself.onmessage=event=>{const bytes=stereoPCM(event.data.plan,event.data.seconds,48000);self.postMessage(bytes,[bytes])}';
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  return new Promise((resolve,reject)=>{
    let worker;
    function end(){worker?.terminate();URL.revokeObjectURL(url)}
    try{
      worker=new Worker(url);
      worker.onmessage=e=>{end();resolve(e.data)};
      worker.onerror=e=>{end();reject(Error(e.message||'Could not render WAV'))};
      worker.postMessage({plan,seconds});
    }catch(e){end();reject(e)}
  });
}
