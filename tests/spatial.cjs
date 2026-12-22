// Run from the project directory: node tests/spatial.cjs
// Pure Node. Never requests an audio device and never starts a browser.
"use strict";
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const assert = require("node:assert/strict");
require("../core/speakers.js");
const source = fs.readFileSync(path.join(__dirname,"../core/spatial.js"),"utf8");
const factory = vm.runInNewContext(source+"\nspatial");
const modules = vm.runInNewContext("("+factory.toString()+")()");
const sr = 48000;
const close = (v,n,tol=1e-6)=>assert(Math.abs(v-n) < tol, v+" != "+n);
const layout = (mode,capacity=8,opts={})=>Speakers.resolve({mode,...opts},capacity);
const audio = {
  sampleRate:sr,
  createBuffer(channels,n,rate) {
    assert.equal(rate,sr);
    const arrays = Array.from({length:channels},()=>new Float32Array(n));
    return {arrays,getChannelData:j=>arrays[j]};
  },
  createBufferSource() {return {};}
};
function voice(type,room,values={},inputs={}) {
  const spec=modules[type], tick=spec.create(sr,1);
  const p=Object.fromEntries(Object.entries(spec.knobs).map(([k,v])=>[k,v[4]]));
  const i=Object.fromEntries(Object.keys(spec.ins).map(k=>[k,0]));
  Object.assign(p,values); Object.assign(i,inputs);
  const c={layout:room,bus:new Float64Array(room.count),connected:{},frame:0};
  for (const name of Object.keys(inputs)) c.connected[name]=true;
  const o={};
  return {i,p,c,run(n=1){
    for(let j=0;j<n;j++){c.bus.fill(0);tick(i,p,o,c);c.frame++;}
    return c.bus;
  },add(){tick(i,p,o,c);}};
}
const sizes={mono:1,stereo:2,headphones:2,"2.1":3,quad:4,"5.1":6,"7.1":8,custom:4};
let channelChecks=0, layouts=0;
for(const [mode,size] of Object.entries(sizes)) {
  for(let max=1;max<=8;max++) {
    const room=layout(mode,max);
    assert.equal(room.fallback,max<size);
    assert.equal(room.count,max<size?Math.min(max,2):size);
    assert.equal(room.map.length,room.labels.length);
    assert.equal(room.map.length,room.positions.length);
    assert.deepEqual(JSON.parse(JSON.stringify(room)),room);
    layouts++;
  }
  const reversed = Array.from({length:size},(_,j)=>7-j);
  const room=layout(mode,8,{map:reversed});
  assert.deepEqual(room.map,reversed);
  assert.equal(room.count,8);
  for(const [slot,index] of room.map.entries()) {
    const a=voice("direct",room,{channel:slot+1,level:1},{in:.25});
    const bus=a.run(2048);
    for(let j=0;j<8;j++) close(bus[j],j===index?.25:0);
    const {arrays}=Speakers.tone(audio,room,index).buffer;
    assert.equal(arrays.length,8);
    for(const [j,samples] of arrays.entries()) {
      close(samples[0],0); close(samples.at(-1),0);
      assert.equal(samples.length,.48*sr);
      let peak=0;
      for (const v of samples) peak=Math.max(peak,Math.abs(v));
      if (j===index) assert(peak>.039 && peak<=.040001);
      else close(peak,0);
    }
    channelChecks++;
  }
  const v=voice("pan",room,{level:1,distance:0},{in:1});
  let maxDelta=0, previous=v.run(1024).slice();
  for(let j=0;j<8192;j++) {
    v.i.x=Math.cos(j*.002); v.i.y=Math.sin(j*.003);
    v.i.distance=.4+.3*Math.sin(j*.001);
    v.i.level=.45*Math.sin(j*.01);
    const bus=v.run();
    for(let k=0;k<bus.length;k++) {
      assert(Number.isFinite(bus[k]));
      maxDelta=Math.max(maxDelta,Math.abs(bus[k]-previous[k]));
    }
    previous.set(bus);
  }
  assert(maxDelta<.015, mode+" pan jump "+maxDelta);
}
assert.throws(()=>Speakers.tone(audio,layout("mono"),2),RangeError);
assert.deepEqual(layout("quad",8,{map:[0,0,-1,3]}).map,[0,1,2,3]);
assert.deepEqual(layout("stereo",2,{map:[3,4]}).map,[0,1]);
assert(layout("stereo",2,{map:[3,4]}).remapped);
assert.equal(layout("__proto__").mode,"stereo");
assert.equal(layout("headphones",2,{binaural:false}).binaural,false);
assert.equal(layout("headphones").binaural,true);
assert.equal(layout("custom",8,{customCount:1000}).count,8);
assert.deepEqual(layout("custom",8,{positions:[[NaN,7],[8,-2]]}).positions.slice(0,2),[[-1,1],[1,-1]]);
assert.deepEqual(Speakers.load().mode,"stereo"); // no localStorage
assert(!Speakers.save(null));
const memory=new Map();
globalThis.localStorage={getItem:key=>memory.get(key),setItem:(key,v)=>memory.set(key,v)};
assert(Speakers.save({mode:"quad",map:[0,1,5,4]}));
assert.deepEqual(Speakers.load().map,[0,1,5,4]);
delete globalThis.localStorage;

const pair=layout("stereo");
const front=voice("output",pair,{level:1},{left:.125,right:.375});
assert.deepEqual([...front.run()],[.125,.375]);
front.add();
assert.deepEqual([...front.c.bus],[.25,.75]);
front.p.width=0;
assert.deepEqual([...front.run()],[.25,.25]);
close(voice("output",layout("mono"),{level:1},{left:.125,right:.375}).run()[0],.25);
for(const pin of ["left","right"]) {
  const single=voice("output",pair,{level:1},{[pin]:.25}).run();
  for(const value of single) close(value,.25*Math.SQRT1_2);
}
const cv=voice("pan",pair,{level:1,distance:0},{in:1,x:-1});
close(cv.run(1024)[0],1);
cv.i.x=1;
close(cv.run(2048)[1],1);
cv.i.distance=1;
close(cv.run(2048)[1],.2);
cv.i.level=-1;
close(cv.run(2048)[1],0);
const custom=layout("custom",8,{positions:[[.42,.28],[0,-1],[0,1],[1,1]],map:[3,0,1,2]});
const atSpeaker=voice("pan",custom,{level:1,distance:0,x:.42,y:.28},{in:1});
close(atSpeaker.run(256)[3],1);
const quad=layout("quad");
const back=voice("pan",quad,{level:1,distance:0,x:-1},{in:1,y:-1});
close(back.run(256)[2],1);
back.c.layout=layout("2.1");
back.c.bus=new Float64Array(3);
close(back.run(2048)[2],.3);
back.c.layout=quad;
back.c.bus=new Float64Array(4);
back.i.y=1;
close(back.run(2048)[0],1);
const folded=voice("direct",layout("quad",2),{channel:3,level:1},{in:1});
close(folded.run()[0],1);
folded.p.channel=4;
assert(folded.run()[0]>.98);
close(folded.run(2048)[1],1);
const nearFar=voice("pan",layout("headphones"),{level:1,distance:0,x:1},{in:1});
const impulse=Array.from({length:100},(_,j)=>{
  nearFar.i.in=+(j===0); return [...nearFar.run()];
});
const firstL=impulse.findIndex(frame=>frame[0]!==0);
const firstR=impulse.findIndex(frame=>frame[1]!==0);
assert.equal(firstL,Math.floor(sr*.00062));assert.equal(firstR,0);
function subRms(hz) {
  const sub=voice("direct",layout("5.1"),{channel:4,level:1},{in:1});
  let sum=0;
  for(let j=0;j<sr;j++){
    sub.i.in=Math.sin(Math.PI*2*hz*j/sr);
    const bus=sub.run();
    if(j>=sr/2) sum+=bus[3]**2;
  }
  return Math.sqrt(sum/(sr/2));
}
const bass=subRms(50), treble=subRms(2000);
assert(bass>.5 && treble<.005);
console.log("Spatial checks passed",JSON.stringify({layouts,channelChecks,lagSamples:firstL-firstR,
  lfe50HzRMS:bass,lfe2000HzRMS:treble}));

// Include the real factory graph on demand. Avoid the UI and audio devices.
if (process.argv.includes("--rack")) {
  const files=["space","core/sources","core/effects","core/patterns","core/spatial",
    "core/project","core/host","core/bank"];
  const source=files.map(name=>fs.readFileSync(path.join(__dirname,"..",name+".js"),"utf8")).join("\n");
  const {Instrument,prepareGraph,bank}=vm.runInThisContext(
    "(()=>{"+source+"\nreturn {Instrument,prepareGraph,bank:factoryBank(Library)}})()");
  const project=bank.find(project=>project.name==="Surround Studio");
  assert(project,"Missing Surround Studio");
  for (const mode of Object.keys(sizes)) {
    const graph=new Instrument(sr,prepareGraph(project,layout(mode)));
    const seconds=mode==="7.1"?16:1, n=sr*seconds;
    const energy=Array(graph.bus.length).fill(0);
    let peak=0;
    for (let j=0;j<n;j++) {
      graph.tick();
      for (let k=0;k<energy.length;k++) {
        const v=graph.bus[k];
        peak=Math.max(peak,Math.abs(v));
        energy[k]+=v*v;
      }
    }
    assert(!graph.fault && peak<=.78 && energy.every(v=>Number.isFinite(v)&&v>0));
    const rms=energy.map(ms=>+Math.sqrt(ms/n).toFixed(5));
    console.log(mode,seconds+"s","peak",peak.toFixed(4),"RMS",JSON.stringify(rms));
  }
}
