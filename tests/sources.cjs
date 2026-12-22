// Run with node tests/sources.cjs. No audio device or browser is opened.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const code = fs.readFileSync(path.join(__dirname,'../core/sources.js'),'utf8');
const factory = Function(code + '\nreturn sources;')();
const modules = Function('return (' + factory.toString() + ')()')(); // worklet round trip
const sr = 48000, c4 = 440 * 2**(-9/12);
function voice(type, params={}, inputs={}, sample=null, rate=sr) {
  const spec = modules[type], tick = spec.create(rate,3571);
  const p = Object.fromEntries(Object.entries(spec.knobs).map(([k,a]) => [k,Array.isArray(a[1]) ? a[2] : a[4]]));
  const i = Object.fromEntries(Object.keys(spec.ins).map(k=>[k,0]));
  const c = {frame:0, sr:rate, connected:Object.fromEntries(Object.keys(inputs).map(k=>[k,true]))};
  const m = {type, params:p, sample}, o = {out:NaN};
  Object.assign(p,params);
  Object.assign(i,inputs);
  function next() { tick(i,p,o,c,m); c.frame++; return o.out; }
  return {next,p,i,m,render:n=>Float64Array.from({length:n},next)};
}
const rms = a => Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);
const peak = a => a.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
function amplitude(a,hz) {
  let x=0,y=0;
  for (let j=0;j<a.length;j++) {
    const t=2*Math.PI*hz*j/sr;
    x+=a[j]*Math.cos(t);
    y+=a[j]*Math.sin(t);
  }
  return Math.hypot(x,y)*2/a.length;
}

assert.equal(Object.keys(modules).length,16);
assert.equal(modules.harmony.outs.key,'cv');
let worst=0;
for (const [id,spec] of Object.entries(modules)) {
  assert.equal(spec.outs.out,'audio');
  const inp=spec.ins.gate ? {gate:1} : {};
  const sound=voice(id,{},inp).render(sr/2);
  assert(rms(sound)>.003 && peak(sound)<=1,id+' default level');
  assert.deepEqual(voice(id,{},inp).render(512),sound.slice(0,512),id+' seed');
  if (spec.ins.vel) {
    assert.equal(peak(voice(id,{},{}).render(4096)),0,id+' missing gate');
    assert.equal(peak(voice(id,{},{gate:1,vel:0}).render(4096)),0,id+' zero velocity');
  }
  // Hard control changes, CV extremes and overlapping long drum tails.
  for (const rate of [44100,48000,96000]) {
    const v=voice(id,{},inp,null,rate);
    let at=0;
    for (let k=0;k<18;k++) {
      for (const [key,a] of Object.entries(spec.knobs)) {
        v.p[key]=Array.isArray(a[1]) ? k%a[1].length : a[1 + ((at++ + k)&1)];
      }
      for (const key of Object.keys(spec.ins)) if(spec.ins[key]==='cv') v.i[key]=(k%5)-2;
      v.i.gate=1;
      const hit=peak(v.render(819));
      v.i.gate=0;
      const rest=peak(v.render(341));
      worst=Math.max(worst,hit,rest);
      assert(worst<=1,id+' invalid extreme at '+rate);
    }
  }
}
console.log('All 16 sources • deterministic, audible, stressed at 44.1 / 48 / 96 kHz • max',worst.toFixed(5));

for (let wave=0;wave<6;wave++) {
  const a=voice('osc',{wave,tune:-12},{pitch:1}).render(24000);
  assert(amplitude(a,c4)>.16,'C4 wave '+wave);
}
for (const tune of [-24,-12,0,12,24]) {
  const hz=c4*2**(tune/12);
  const a=voice('pluck',{tune},{gate:1}).render(24000).slice(4800);
  assert(amplitude(a,hz)>.07 && amplitude(a,hz)>3*amplitude(a,hz*2**(1/12)),'string tune '+tune);
}
const drone=voice('chord',{root:48,chord:0},{cv:1}).render(sr);
for (const st of [0,7,15,22,26]) assert(amplitude(drone,c4*2**(st/12))>.02,'minor 9 interval '+st);
const classic=voice('fm',{index:0}).render(sr/2), bright=voice('fm',{index:.7}).render(sr/2);
assert(amplitude(classic,c4)>.4 && amplitude(bright,c4*3)>.06,'FM index sidebands');

const count=4096, cycles=271;
function residual(a) {
  const total=rms(a)**2;
  let signal=0;
  for(let k=1;k*cycles<count/2;k++) signal+=.5*amplitude(a,k*cycles*sr/count)**2;
  return 10*Math.log10(1-signal/total);
}
const anti=residual(voice('osc',{wave:2,color:1},{pitch:Math.log2(sr*cycles/count/c4)}).render(count));
const raw=residual(Float64Array.from({length:count},(_,j)=>2*(j*cycles/count%1)-1));
assert(anti<raw-12,'saw alias energy');
console.log('Pitch and FM passed • 3176 Hz saw non-harmonic residual',anti.toFixed(2),'dB vs',raw.toFixed(2),'dB raw');

const pcm=Int16Array.from({length:48000},(_,j)=>23000*Math.sin(2*Math.PI*440*j/sr));
const imported=voice('sampler',{},{pitch:1},pcm,44100).render(22050);
const crossings=imported.reduce((n,x,k)=>n+(x>0&&imported[k-1]<=0),0);
assert(Math.abs(crossings-440)<=1,'48 kHz file transposes at 44.1 kHz');
const ramp=Int16Array.from({length:1200},(_,j)=>50*j-30000);
const loop=voice('sampler',{mode:1},{gate:1},ramp);
const repeated=loop.render(12000);
const jump=peak(repeated.slice(1).map((x,j)=>x-repeated[j]));
assert(jump < .02 && rms(repeated.slice(-800))>.12,'slice loop seam');
loop.i.gate=0;
assert(peak(loop.render(1200).slice(-50))<1e-7,'loop gate release');
const reverse=voice('sampler',{mode:2},{gate:1},ramp).render(2400);
assert(reverse[200]>.2 && reverse[999]<-.2 && peak(reverse.slice(1200))===0,'one reverse pass');
for (const id of ['sampler','granular']) {
  for(const n of [1,2,5,127]) {
    const v=voice(id,{mode:1,tune:24},{pitch:3},new Int16Array(n).fill(32767));
    assert(peak(v.render(13001))<=1,id+' short PCM '+n);
  }
}
const cloud=voice('granular',{size:.5},{gate:1},pcm);
assert(rms(cloud.render(sr/2))>.03,'PCM grains');
cloud.i.gate=0;
assert(peak(cloud.render(9600).slice(-2400))===0,'grain release');
cloud.i.gate=1;
cloud.m.sample=new Int16Array(512);
assert(peak(cloud.render(6000))===0,'no stale grains after gate release');
const cymbal=voice('openhat',{},{gate:1,choke:0});
assert(rms(cymbal.render(2400))>.05,'hat attack');
cymbal.i.choke=1;
assert(peak(cymbal.render(3600).slice(-600))===0,'hat choke');
console.log('Sampler, granular release, short PCM and hat choke passed • loop max delta',jump.toFixed(5));
