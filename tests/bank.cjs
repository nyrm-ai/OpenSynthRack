// Run with node tests/bank.cjs. Add --long for a 3-minute uninterrupted flagship render.
// In-memory DSP only. No browser, audio device, recording or file exports.
'use strict';
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const assert = require('node:assert/strict');
const scripts = ['space','core/sources','core/effects','core/expressions','core/music','core/acoustic','core/patterns','core/spatial',
  'core/project','core/speakers','core/host','core/bank'];
const code = scripts.map(path => readFileSync(join(__dirname,'..',path+'.js'),'utf8')).join('\n');
const {Project,Library,Speakers,prepareGraph,PerformanceEngine,bank} =
  new Function(code+'\nreturn {Project,Library,Speakers,prepareGraph,PerformanceEngine,bank:factoryBank(Library)}')();

const rate = 48000, layout = Speakers.resolve({mode:'stereo'},2);
const db = power => 10*Math.log10(power);
const required = ['The Second Lift','Beginner Rack','Generative Ambient','Rhythm Workshop',
  'Red Relay','Experimental Laboratory','Surround Studio','Empty Rack'];
const byName = new Map(bank.map(p=>[p.name,p]));
for (const name of required) assert.ok(byName.has(name),name);
assert.equal(bank.length,byName.size,'duplicate factory name');

function inspect(p) {
  const copy = Project.normalize(JSON.parse(JSON.stringify(p)),Library);
  assert.deepEqual(p,copy,p.name+' must be a complete project');
  assert.equal(new Set(p.modules.map(m=>m.name)).size,p.modules.length,p.name+' module labels');
  if (p.name==='Empty Rack') {
    assert.equal(p.modules.length+p.cables.length,0);
    return;
  }
  assert.ok(p.macros.length>0,p.name+' has performance controls');
  const used = new Set(p.modules.filter(m=>['pan','direct','output'].includes(m.type)).map(m=>m.id));
  for (const id of Project.order(copy,Library).reverse()) {
    assert.ok(used.has(id),p.name+' has disconnected module '+id);
    for (const [source,target] of p.cables) {
      if (target.split('.')[0]===id) used.add(source.split('.')[0]);
    }
  }
  for (const m of copy.modules.filter(m=>m.type==='arrange')) {
    // No unreachable sections or dead ends in a factory progression.
    for (let first=0; first<m.scenes.length; first++) {
      const reachable = new Set([first]);
      for (const idx of reachable) {
        m.scenes[idx].weights.forEach((weight,n)=>{if(weight>0) reachable.add(n)});
      }
      assert.equal(reachable.size,m.scenes.length,p.name+' trapped scene '+first);
    }
  }
}

function render(p,seconds,reference) {
  const engine = new PerformanceEngine(rate,prepareGraph(p,layout));
  const frames = seconds*rate;
  const channels = [new Float32Array(128),new Float32Array(128)];
  const saved = p.name==='Red Relay' && !reference ? new Float32Array(frames*2) : null;
  let sum=0, side=0, delta=0, peak=0, first=0;
  const scenes = new Set();
  const sceneID = p.modules.find(m=>m.type==='arrange')?.id;
  for (let frame=0;frame<frames;frame+=128) {
    engine.process(channels);
    if (sceneID) scenes.add(engine.graph.ids.get(sceneID).c.step);
    for (let j=0;j<128;j++) {
      const l=channels[0][j], r=channels[1][j], pos=2*(frame+j);
      sum+=l*l+r*r;
      side+=(l-r)**2;
      peak=Math.max(peak,Math.abs(l),Math.abs(r));
      if (saved) {saved[pos]=l; saved[pos+1]=r}
      if (reference) delta+=(l-reference[pos])**2+(r-reference[pos+1])**2;
    }
    if (frame+128===rate) first=sum;
  }
  const status=engine.status();
  assert.equal(status.frame,frames);
  assert.ok(Math.abs(status.beat-seconds*p.bpm/60)<.00001,p.name+' transport');
  assert.ok(!status.fault && Number.isFinite(sum) && peak<=.780001,p.name+' ceiling');
  if (p.name==='Empty Rack') {
    assert.equal(sum,0);
    console.log('Empty Rack is silent');
    return;
  }
  const rms=db(sum/(2*frames));
  assert.ok(first>0 && side>0,p.name+' stereo signal from the first second');
  assert.ok(rms>-30 && rms<-15,p.name+' level '+rms);
  if (seconds>=180) assert.ok(scenes.size>=3,p.name+' section changes');
  const title=reference?'Red Relay bypassed':p.name;
  console.log(title,seconds+'s',rms.toFixed(2)+' RMS dBFS',db(peak*peak).toFixed(2)+' peak dBFS',
    sceneID?'sections reached '+scenes.size:'');
  return {rms,saved,delta:delta/sum};
}

const levels=[];
for (const p of bank) {
  inspect(p);
  const seconds = p.name==='Empty Rack' ? 1 :
    p.name==='The Second Lift' && process.argv.includes('--long') ? 180 : 20;
  const run=render(p,seconds);
  if (run) levels.push(run.rms);
  if (p.name==='Red Relay') {
    const dry=structuredClone(p);
    dry.modules.find(m=>m.type==='drive').bypass=true;
    const comparison=render(dry,seconds,run.saved);
    assert.ok(Math.abs(run.rms-comparison.rms)<2,'level-match the pedal');
    assert.ok(comparison.delta>.1,'drive should change the waveform');
  }
}
assert.ok(Math.max(...levels)-Math.min(...levels)<5,'balance presets against each other');
