// Run from the project root with node tests/patterns.cjs. No audio device.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,'..','core',file),'utf8');
const factory = new Function(read('patterns.js')+'\nreturn patterns;')();
// Like the AudioWorklet, run an isolated copy with no outer bindings.
const lib = new Function('return ('+factory.toString()+')();')();
const Project = new Function(read('project.js')+'\nreturn Project;')();
const sr = 48000;
const near = (v,w,e=1e-9) => assert.ok(Math.abs(v-w)<=e, v+' should be within '+e+' of '+w);
function make(type,params={},seed=139) {
  const def = lib[type];
  const p = Project.normalize({version:2,modules:[{id:'test',type,params}]},lib);
  const m = p.modules[0];
  const c = {frame:0,sr,beat:0,bar:0,bpm:120,intensity:.5,swing:0,connected:{},upstream:{}};
  const i = Object.fromEntries(Object.keys(def.ins).map(k=>[k,0])), o = {};
  const run = def.create(sr,seed);
  function tick() { run(i,m.params,o,c,m); }
  function at(beat,clock=0) {
    c.frame = Math.round(beat*sr*60/c.bpm); c.beat = beat; c.bar = Math.floor(beat/4);
    if ('clock' in i) i.clock = clock;
    tick();
    return o;
  }
  return {p:m.params,m,i,o,c,tick,at};
}

for (const [key,def] of Object.entries(lib)) {
  const n = make(key);
  assert(def.name && def.about && def.patch && def.category);
  for (const k in def.outs) assert(!(k in def.ins),key+'.'+k);
  for (let j=0;j<16;j++) {
    for (const k in def.outs) n.o[k] = NaN;
    n.at(j*.125,j%2);
    for (const k in def.outs) {
      assert(Number.isFinite(n.o[k]),key+'.'+k);
      if (def.outs[k]==='gate') assert([0,1].includes(n.o[k]));
    }
  }
}
console.log(Object.keys(lib).length+' module defaults validate and execute from serialized factory');

// Reproduce the host's fractional transport, with exact sample-rate edges.
function timing(bpm,division,swing,divisor) {
  const clock = make('clock',{division}), divider = make('divide',{divisor}), seq = make('seq',{gate:.81});
  const rate = 1<<division, frames = sr*60/bpm, n = 72;
  seq.m.steps.fill(60);
  divider.c.upstream.clock = {c:clock.c,port:'tick'};
  seq.c.upstream.clock = {c:divider.c,port:'gate'};
  const hits = [], halves = [], bars = [], starts = [], ends = [];
  let a = 0, b = 0, d = 0, g = 0, beat = 0;
  const contexts = [clock.c,divider.c,seq.c];
  for (const c of contexts) { c.bpm = bpm; c.swing = swing; }
  const end = Math.round(frames*n/rate);
  for (let f=0;f<end;f++) {
    for (let j=0;j<contexts.length;j++) {
      const c = contexts[j];
      c.frame = f; c.beat = beat; c.bar = Math.floor(beat/4);
    }
    clock.tick();
    divider.i.clock = clock.o.tick; divider.tick();
    seq.i.clock = divider.o.gate; seq.tick();
    if (!a && clock.o.tick) hits.push(f);
    if (!b && clock.o.half) halves.push(f);
    if (!d && clock.o.bar) bars.push(f);
    if (!g && seq.o.gate) starts.push(f);
    if (g && !seq.o.gate) ends.push(f);
    a = clock.o.tick; b = clock.o.half; d = clock.o.bar; g = seq.o.gate;
    beat += 1/frames;
  }
  const time = j => (j+(j%2)*swing)/rate*frames;
  assert.equal(hits.length,n);
  assert.equal(halves.length,n/2);
  assert.equal(bars.length,Math.ceil(n/rate/4));
  assert.equal(starts.length,n/divisor);
  assert.equal(ends.length,starts.length);
  hits.forEach((f,j)=>near(f,time(j),1.001));
  halves.forEach((f,j)=>near(f,time(j*2),1.001));
  bars.forEach((f,j)=>near(f,j*4*frames,1.001));
  starts.forEach((f,j)=>{
    const k = j*divisor;
    near(f,time(k),1.001);
    near(ends[j]-f,.81*(time(k+divisor)-time(k)),1.001);
  });
  console.log('Clock '+bpm+' BPM, swing '+swing+', '+rate+' ticks/beat, divide by '+divisor+
    ' passed '+end+' frames including first gate, downbeats and swing timing');
}
timing(93,2,.34,3);
timing(200,1,.48,1);
timing(121.5,0,0,4);

{
  const q = make('seq',{length:4,fill:1});
  q.m.steps = [48,55,null,null];
  q.m.chance[1] = 0;
  q.m.accents[0] = .62;
  q.c.connected.density = true; q.i.density = 1;
  const fired = [];
  for (let j=0;j<16;j++) {
    q.i.transpose = j%4 === 0 ? 1 : 2;
    if (q.at(j,1).gate) fired.push(j);
    near(q.o.pitch,0);
    if (j<14) near(q.o.accent,.62);
    assert.equal(q.c.step,j%4);
    q.at(j+.8,0);
  }
  assert.deepEqual(fired,[0,4,8,12,14,15]);
  q.i.density = 0;
  assert.equal(q.at(16,1).gate,0);
  q.at(16.8,0);
  q.i.reset = 1; q.i.density = 1;
  assert.equal(q.at(17,1).gate,1);
  assert.equal(q.c.step,0); near(q.o.pitch,1);
}

function pulseSeries(n,count,key='gate') {
  const results = [];
  for (let j=0;j<count;j++) {
    results.push(n.at(j,1)[key]);
    n.at(j+.75,0);
  }
  return results;
}
{
  const e = make('euclid',{length:8,hits:3,rotate:1});
  assert.deepEqual(pulseSeries(e,8),[0,1,0,0,1,0,0,1]);
  e.c.connected.density = true;
  assert.deepEqual(pulseSeries(e,8),Array(8).fill(0));
  const div = make('divide',{divisor:3,offset:1});
  assert.deepEqual(pulseSeries(div,6),[0,1,0,0,1,0]);
  const route = seed => {
    const n = make('prob',{chance:.4},seed);
    let history = '';
    for (let j=0;j<1024;j++) {
      const gate = n.at(j,1).gate;
      assert.equal(n.at(j+.35,1).gate,gate);
      assert.equal(n.o.skip+gate,1);
      n.at(j+.6,0);
      assert.equal(n.o.skip+n.o.gate,0);
      history += gate;
    }
    return history;
  };
  assert.equal(route(71),route(71));
  assert.notEqual(route(71),route(72));
}
console.log('Pitch hold, rests, accents, fills, density, reset, Euclidean hits and seeded probability passed');

{
  const a = make('arrange',{fade:1,follow:1});
  a.m.scenes = [
    {name:'A',bars:1,level:.2,density:0,color:.2,transpose:-12,weights:[0,0]},
    {name:'B',bars:2,level:.8,density:1,color:.6,transpose:12,weights:[1,0]}
  ];
  assert.deepEqual(a.at(0,1),{change:1,level:.2,density:0,color:.2,pitch:-1,gate:0});
  assert.equal(a.at(2).change,0);
  assert.equal(a.at(4).pitch,1);
  assert.equal(a.o.change,1);
  near(a.o.level,.2);
  near(a.at(6).level,.5); near(a.o.density,.5); near(a.o.color,.4);
  near(a.at(8,1).level,.8); near(a.o.gate,1);
  a.c.intensity = 0;
  for (let j=0;j<sr/2;j++) a.tick();
  near(a.o.level,.48); near(a.o.density,.5); near(a.o.color,.1);
  assert.equal(a.at(12).pitch,-1);
  assert.equal(a.c.step,0);

  // Accelerated bar-by-bar checks, independent of the optional trigger input.
  function sections(seed,wireClock) {
    const q = make('arrange',{fade:0},seed);
    q.m.scenes.forEach(s=>{s.bars = 1; s.weights = [3,1,0];});
    let path = '';
    for (let j=0;j<10000;j++) {
      q.at(j*4,wireClock ? 1 : 0);
      assert.equal(q.o.change,1);
      path += q.c.step;
      q.at(j*4+1);
    }
    return path;
  }
  const path = sections(19,false);
  assert.equal(path,sections(19,true));
  assert.notEqual(path,sections(20,true));
  assert(!path.includes('2'));
  const fraction = path.split('1').length/10000-.0001;
  near(fraction,.25,.02);
  console.log('Scene fades, intensity, zero weights, seeded transitions and gate independence passed. Weight 1/4 selected '+(fraction*100).toFixed(2)+'% over 10,000 simulated bars');
}

{
  const q = make('quant',{root:2,scale:2});  // D minor, including pitches below C4.
  for (let j=-240;j<=240;j++) {
    q.i.in = j/48; q.tick();
    const semitone = Math.round(12*q.o.out);
    near(semitone/12,q.o.out);
    assert([0,2,4,5,7,9,10].includes((semitone%12+12)%12));
    assert(Math.abs(q.o.out-q.i.in)<=1/12+1e-9);
  }
  const h = make('hold');
  h.c.connected.in = true; h.i.in = .45;
  near(h.at(0,1).out,.45);
  h.i.in = -.32;
  near(h.at(.25,1).out,.45); near(h.at(.5).out,.45);
  near(h.at(1,1).out,-.32);
  h.p.slew = .01; h.i.in = 1; h.at(2); h.i.clock = 1;
  for (let j=0;j<480;j++) h.tick();
  near(h.o.out,1-1.32/Math.E);
  const s = make('switch4');
  Object.assign(s.i,{a:.25,b:.5,c:.75,d:1});
  assert.deepEqual(pulseSeries(s,5,'out'),[.25,.5,.75,1,.25]);
  const att = make('atten',{amount:-.5,offset:.5});
  att.i.in = 1; att.tick(); near(att.o.out,0);
  att.i.in = -1; att.tick(); near(att.o.out,1);
}

{
  for (const type of ['lfo','slow']) {
    const rate = type === 'lfo' ? 8 : .1;
    const l = make(type,{rate,depth:.8});
    for (let j=0;j<sr/(4*rate);j++) l.tick();
    l.tick(); near(l.o.out,.8);
    l.i.reset = 1; l.tick(); near(l.o.out,0);
  }
  const x = make('chaos',{rate:4}), y = make('chaos',{rate:4});
  let low = 1, high = -1, prev = 0, jump = 0;
  for (let j=0;j<sr*12;j++) {
    x.tick(); y.tick();
    if (j) jump = Math.max(jump,Math.abs(x.o.out-prev));
    prev = x.o.out;
    if (j%64 === 0) {
      assert.deepEqual(x.o,y.o);
      for (const z in x.o) assert(Math.abs(x.o[z])<=.65);
      low = Math.min(low,x.o.out); high = Math.max(high,x.o.out);
    }
  }
  assert(high-low>.5 && jump<.002);
}
console.log('Quantized pitch, sample and hold, slew, switch, attenuverter, LFO reset and deterministic bounded chaos passed');

{
  const env = make('env',{attack:.1,decay:.1,sustain:.6,release:.2});
  const advance = count => { for (let j=0;j<count;j++) env.tick(); };
  env.i.gate = 1; advance(2400); near(env.o.out,.75);
  env.i.gate = 0; advance(4800); near(env.o.out,.75/8);
  env.i.gate = 1; env.tick();
  assert(env.o.out>.75/8 && env.o.out-.75/8<.001);
  advance(4799); near(env.o.out,1);
  advance(6400); near(env.o.out,.6);
  env.i.gate = 0; advance(9602); near(env.o.out,0);
  const amp = make('vca');
  amp.i.in = -.7; amp.tick(); near(amp.o.out,0);
  amp.i.level = 1; amp.tick(); assert(Math.abs(amp.o.out)<.03);
  for (let j=0;j<1200;j++) amp.tick();
  near(amp.o.out,-.7);
  amp.i.level = -.4; amp.p.bias = .65;
  for (let j=0;j<1200;j++) amp.tick();
  near(amp.o.out,-.175);
}
console.log('ADSR early release and retrigger, closed VCA, ramp and bias passed');

// Exercise the same graph plan, serialization, transport and port metadata as
// live playback. The only destination here is an in-memory Float32Array.
{
  const code = ['../space.js','sources.js','expressions.js','music.js','acoustic.js','patterns.js','effects.js','project.js',
    'spatial.js','speakers.js','host.js'].map(read).join('\n');
  const host = new Function(code+'\nreturn {engineSource,prepareGraph};')();
  const Engine = new Function(host.engineSource()+'\nreturn PerformanceEngine;')();
  const rack = {
    version:2,name:'Transport check',bpm:150,seed:99674,swing:.21,
    modules:[
      {id:'clk',type:'clock',params:{division:2}},
      {id:'div',type:'divide',params:{divisor:3}},
      {id:'arc',type:'arrange',params:{fade:1},scenes:[
        {name:'One',bars:1,level:.3,color:.4,density:1,transpose:0,weights:[0,5]},
        {name:'Two',bars:1,level:.9,color:.7,density:1,transpose:12,weights:[2,0]}
      ]},
      {id:'notes',type:'seq',params:{gate:.85,length:3},steps:Array(16).fill(60)},
      {id:'tone',type:'osc',params:{wave:0}},
      {id:'env',type:'env',params:{release:.05}},
      {id:'amp',type:'vca'},
      {id:'sink',type:'output'}
    ],
    cables:[['clk.tick','div.clock'],['div.gate','notes.clock'],['arc.pitch','notes.transpose'],
      ['arc.density','notes.density'],['notes.pitch','tone.pitch'],['notes.gate','env.gate'],
      ['env.out','amp.level'],['tone.out','amp.in'],['amp.out','sink.left']]
  };
  const plan = () => host.prepareGraph(rack,Speakers.resolve({mode:'stereo'},2));
  const left = new Float32Array(128), right = new Float32Array(128);
  const buffers = [left,right];
  const pass = () => {
    const engine = new Engine(sr,plan());
    let peak = 0, sum = 0;
    for (let j=0;j<1000;j++) {
      engine.process(buffers);
      for (let k=0;k<128;k++) {
        peak = Math.max(peak,Math.abs(left[k]));
        sum += left[k]*left[k];
      }
      if (j===0) near(engine.graph.ids.get('notes').c.gatePeriod,3.21/4);
    }
    assert.equal(engine.graph.ids.get('arc').c.step,1);
    assert.equal(engine.graph.ids.get('notes').o.pitch,1);
    assert(!engine.graph.fault && peak>.01 && peak<.78);
    return {engine,peak,sum};
  };
  const a = pass(), b = pass();
  assert.equal(a.sum,b.sum);
  assert.equal(a.peak,b.peak);
  // Unplug while a long gate is high. Let the release and DC blocker finish.
  assert.equal(a.engine.graph.ids.get('notes').o.gate,1);
  rack.cables = rack.cables.filter(([,dst])=>dst!=='notes.clock');
  a.engine.message({type:'wire',plan:plan()});
  for (let j=0;j<120;j++) a.engine.process(buffers);
  assert.equal(a.engine.graph.ids.get('notes').o.gate,0);
  assert(left.every(x=>Math.abs(x)<1e-6));
  rack.cables.push(['div.gate','notes.clock']);
  a.engine.message({type:'wire',plan:plan()});
  let peak = 0;
  for (let j=0;j<180;j++) {
    a.engine.process(buffers);
    for (const v of left) peak = Math.max(peak,Math.abs(v));
  }
  assert(peak>.01);
  console.log('Serialized PerformanceEngine passed a deterministic stereo render, section transposition, clock disconnect/repatch. Peak '+a.peak.toFixed(4));
}
