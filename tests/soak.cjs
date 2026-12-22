// node tests/soak.cjs — 48 kHz stereo, no playback, recording or audio files.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const files = ['space', ...['sources','expressions','music','acoustic','patterns','effects','spatial','project','speakers','bank','host'].map(f=>'core/'+f)];
const code = files.map(f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8')).join('\n');
const { prepareGraph, engineSource, preset, stereo } = Function(code + `
  return {prepareGraph, engineSource, preset:factoryBank(Library).find(p=>p.name==='The Second Lift'),
    stereo:Speakers.resolve({mode:'stereo'},2)};
`)();
assert(preset && stereo.count===2);
const PerformanceEngine = Function(engineSource()+'\nreturn PerformanceEngine;')();
const sr=48000, block=128, seconds=180, beatFrames=sr*60/preset.bpm;
const channels=[new Float32Array(block),new Float32Array(block)];
const plan=()=>prepareGraph(preset,stereo);
const engine=new PerformanceEngine(sr,plan());
const arc=preset.modules.find(m=>m.type==='arrange');
const framesPerBar=4*beatFrames;
const reference=new Float32Array(2*sr);
const wireReference=new Float32Array(2*sr);
function processBlock(expectedFrame) {
  engine.process(channels);
  const g=engine.graph;
  if(g.fault || g.frame!==expectedFrame || Math.abs(g.beat*beatFrames-expectedFrame)>.01)
    throw Error('Transport or signal fault at '+expectedFrame+', frame='+g.frame+', beat='+g.beat);
}
function take(restart) {
  const hash=createHash('sha256'), sections=[];
  let peak=0,energy=0,minWindow=Infinity,maxWindow=0,silent=0,expectedBar=0;
  const cpu=process.cpuUsage(), wall=performance.now();
  for(let t=0;t<seconds;t++) {
    let sum=0;
    for(let j=0;j<sr;j+=block) {
      const pos=t*sr+j;
      processBlock(pos+block);
      const ix=engine.graph.ids.get(arc.id).c.step;
      if(ix!==sections.at(-1)?.ix) {
        // The current render block contains the scene's first sample.
        const scene=arc.scenes[ix], at=expectedBar*framesPerBar;
        assert(scene && pos<=at+1 && at<=pos+block,'Unexpected scene timing at frame '+pos);
        sections.push({ix,name:scene.name,bar:expectedBar+1,time:at/sr});
        expectedBar+=scene.bars;
      }
      for(let ch=0;ch<2;ch++) {
        const a=channels[ch];
        hash.update(a);
        if(t===1 && !restart) reference.set(a,ch*sr+j);
        for(let k=0;k<block;k++) {
          const x=a[k];
          if(!Number.isFinite(x)) throw Error('Invalid stereo sample at '+(pos+k));
          peak=Math.max(peak,Math.abs(x));
          sum+=x*x;
        }
      }
    }
    const window=Math.sqrt(sum/(2*sr));
    minWindow=Math.min(minWindow,window);
    maxWindow=Math.max(maxWindow,window);
    if(window<1e-5) silent++;
    energy+=sum;
  }
  const elapsed=(performance.now()-wall)/1000, used=process.cpuUsage(cpu);
  const cpuRatio=(used.user+used.system)/(seconds*1e6);
  const rms=Math.sqrt(energy/(2*seconds*sr));
  assert(peak<=.780001 && rms>.001 && silent===0,'Signal range or dropout');
  assert(sections.length>=3 && expectedBar*framesPerBar>=seconds*sr,'Missing scene transitions');
  const digest=hash.digest('hex');
  console.log(JSON.stringify({restart,seconds,sr,channels:2,seed:preset.seed,sections,peak,rms,minWindow,maxWindow,
    silent,beat:engine.graph.beat,elapsed,cpuRatio,wallRatio:elapsed/seconds,digest},null,2));
  return {digest,sections};
}
function stopLoad() {
  engine.message({type:'stop'});
  for(let j=0;j<8;j++) engine.process(channels);
  assert(!engine.status().running && channels.every(a=>a.every(x=>x===0)),'Stop did not fade to silence');
  engine.message({type:'load',plan:plan()});
}
function secondAt(second,store,compare=false) {
  let diff=0,energy=0;
  for(let j=0;j<sr;j+=block) {
    processBlock(second*sr+j+block);
    for(let ch=0;ch<2;ch++) {
      const a=channels[ch];
      if(store && !compare) store.set(a,ch*sr+j);
      for(let k=0;k<block;k++) {
        const x=a[k];
        if(!Number.isFinite(x) || Math.abs(x)>.780001) throw Error('Invalid sample after live edit');
        energy+=x*x;
        // Exclude the entire rewire fade from the difference measurement.
        if(compare && j>=sr*.05) diff+=(x-store[ch*sr+j+k])**2;
      }
    }
  }
  assert(energy>1e-5);
  return Math.sqrt(diff/(2*(sr-Math.ceil(sr*.05/block)*block)));
}

const first=take(false);
secondAt(seconds,wireReference);
stopLoad();
assert.deepEqual(take(true),first,'Seeded restart changed PCM or section order');

// Compare both edits with a matching unedited second at the same transport position.
const edit=structuredClone(preset);
const target=edit.cables.find(w=>w[1]==='body.cv');
assert(target && target[0]==='breath.out');
target[0]='arc.level';
engine.message({type:'wire',plan:prepareGraph(edit,stereo)});
const wireDelta=secondAt(seconds,wireReference,true);
const body=engine.graph.ids.get('body');
assert(!engine.swap && body.c.upstream.cv.c===engine.graph.ids.get('arc').c && wireDelta>.0001);
const wireBeat=engine.graph.beat;
stopLoad();
secondAt(0);
engine.message({type:'param',id:'body',key:'cutoff',value:1700});
const knobDelta=secondAt(1,reference,true);
assert.equal(engine.graph.ids.get('body').params.cutoff,1700);
assert(knobDelta>.0001);
console.log({wireBeat,wireDelta,knobBeat:engine.graph.beat,knobDelta});
console.log('Passed seeded restart, stereo sample equality, transport continuity, live rewire and cutoff change.');
