'use strict';
// Same graph and engine as the rack. Compare equal-length stereo renders from
// identical seeds so uncontrolled musical variation cannot mask a broken trial.
const assert=require('node:assert/strict');
const {load,render,experiment}=require('./preview-study.cjs');
const lib=load(),{studies,Library,Project}=lib;
const names=new Set(),graphs=new Set(),types=new Set(),terms=new Set(),fx=[];
let patches=0,cables=0,peak=0,minRMS=1,maxRMS=0,minDelta=1,latest=0;
const seconds=6;
assert.equal(studies.length,67);
const original=require('../compositions/The Bell Below.opensynthrack.json');
const bell=studies.find(s=>s.code==='x59').project;
for(const key of Object.keys(original))if(!['name','description'].includes(key))
  assert.deepEqual(bell[key],original[key],'x59 drifted from original '+key);
for(const [i,s] of studies.entries()){
  const code='x'+String(i+1).padStart(2,'0'),p=s.project;
  assert.equal(s.code,code);assert.equal(p.study,code);assert(p.name.startsWith(code+' '));
  names.add(p.name.slice(6));terms.add(s.term[0]);
  graphs.add(JSON.stringify([p.modules.map(m=>[m.type,m.params,m.steps]),p.cables]));
  assert.deepEqual(Project.parse(Project.stringify(p,Library),Library),p,code);
  const audible=new Set(p.modules.filter(m=>['output','pan','direct'].includes(m.type)).map(m=>m.id));
  assert(audible.size,code+' needs an output');
  for(const id of [...Project.order(p,Library)].reverse()){
    if(audible.has(id))for(const [src,dst] of p.cables)if(dst.split('.')[0]===id)audible.add(src.split('.')[0]);
  }
  for(const m of p.modules){assert(audible.has(m.id),code+' orphan '+m.name);types.add(m.type)}
  if(s.topic==='Mixing mixers'){
    const mixer=id=>p.modules.find(m=>m.id===id.split('.')[0]).type==='mix';
    assert(p.modules.filter(m=>m.type==='mix').length>=2,code+' needs multiple mixers');
    if(p.cables.some(([a,b])=>mixer(a)&&mixer(b)))patches++;
  }
  if(s.topic==='Single effects'){
    assert.equal(s.trial[1],'bypass');fx.push(p.modules.find(m=>m.id===s.trial[0]).type);
  }
  cables+=p.cables.length;
  const A=render(lib,p,seconds),B=render(lib,experiment(s),seconds);
  for(const r of [A,B]){
    assert(r.peak<=.7801&&r.rms>.0005&&r.first>=0,code+' unexpected audio '+[r.peak,r.rms,r.first]);
    peak=Math.max(peak,r.peak);minRMS=Math.min(minRMS,r.rms);maxRMS=Math.max(maxRMS,r.rms);latest=Math.max(latest,r.first);
  }
  let d=0;
  for(let k=0;k<2;k++)for(let j=0;j<A.data[k].length;j++)d+=(A.data[k][j]-B.data[k][j])**2;
  const diff=Math.sqrt(d/(2*A.data[0].length));
  assert(diff>.0001,code+' no audible contrast '+diff);
  minDelta=Math.min(minDelta,diff);
  console.log(code,'A/B RMS',A.rms.toFixed(4),B.rms.toFixed(4),'difference',diff.toFixed(5));
}
assert.equal(names.size,67);assert.equal(graphs.size,67);
assert.deepEqual(types,new Set(Object.keys(Library)));assert.equal(new Set(fx).size,13);assert(patches);
console.log({studies:graphs.size,types:types.size,terms:terms.size,cables,seconds,peak,minRMS,maxRMS,latest,minDelta});
