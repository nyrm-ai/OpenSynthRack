'use strict';
// Run with node tests/project.cjs. Reads the same scripts as the page, no audio device.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8');
const scripts=['space','core/sources','core/expressions','core/music','core/acoustic','core/patterns','core/effects','core/spatial',
  'core/project','core/bank','core/host','tests/fixtures/v1-rack','tests/fixtures/v1-presets'];
const {Project:P,Library:lib,factoryBank,Stillwell,Patches,prepareGraph,PerformanceEngine}=
  new Function(scripts.map(read).join('\n')+
    '\nreturn {Project,Library,factoryBank,Stillwell,Patches,prepareGraph,PerformanceEngine}')();
const normalize=p=>P.normalize(p,lib);
const add=(p,type,shelf)=>P.add(p,lib,type,shelf);
const roundTrip=p=>P.parse(P.stringify(p,lib),lib);
const empty=()=>normalize({version:2});
const stereo={mode:'stereo',count:2,map:[0,1],lfe:-1};
const factory=factoryBank(lib);

function checkDefaults() {
  const p=empty();
  const guide=fs.readFileSync(path.join(__dirname,'..','docs','FORMAT.md'),'utf8');
  const example=P.parse(guide.split('```json')[1].split('```')[0],lib);
  assert.deepEqual(roundTrip(example),example);
  assert.equal(p.master,.55);
  assert.equal(p.bpm,90);
  assert.equal(p.shelves[0].id,'main');
  for(const type of Object.keys(lib)) {
    const m=add(p,type);
    assert.equal(m.type,type);
    assert.equal(m.bypass,false);
    assert.equal(m.collapsed,false);
    for(const [key,spec] of Object.entries(lib[type].knobs))
      assert.equal(m.params[key],spec[Array.isArray(spec[1])?2:4],type+'.'+key);
  }
  assert.deepEqual(roundTrip(p),p);
  const seq=add(p,'seq'), arrangement=add(p,'arrange');
  const copy=normalize(p);
  assert.deepEqual(copy,p);
  seq.steps[0]=127;
  seq.accents[0]=.42;
  seq.chance[0]=.33;
  arrangement.scenes[0].weights[0]=88;
  assert.notDeepEqual(copy,p);
  for(const key of ['steps','accents','chance']) {
    assert.notEqual(seq[key],lib.seq[key]);
    assert.deepEqual(copy.modules.find(m=>m.id===seq.id)[key],lib.seq[key]);
  }
  assert.deepEqual(copy.modules.find(m=>m.id===arrangement.id).scenes,lib.arrange.scenes);
  const clip=P.extract(p,[arrangement.id],'Sections');
  clip.modules[0].scenes[0].weights[0]=31;
  assert.equal(arrangement.scenes[0].weights[0],88);
  assert.deepEqual(roundTrip(p),p);
  for(const raw of factory) {
    const v=normalize(raw);
    assert.deepEqual(roundTrip(v),v);
    const sorted=P.order(v,lib);
    for(const [source,target] of v.cables)
      assert.ok(sorted.indexOf(source.split('.')[0]) < sorted.indexOf(target.split('.')[0]));
  }
}
function checkRejects() {
  const p=empty(), types=['osc','clock','drive','mix','seq','arrange'];
  for(const type of types) add(p,type);
  let rejected=0;
  function bad(mutator,why) {
    const q=structuredClone(p);
    mutator(q,...q.modules);
    assert.throws(()=>normalize(q),why);
    rejected++;
  }
  for(const [field,values] of Object.entries({
    version:[0,3,'2'],seed:[-1,0,2**32,1.5],intensity:[NaN,-.1],swing:[.481],bpm:[39,201,'64'],
    master:[-1,null,Infinity],name:['   ','a'.repeat(97)],description:['a'.repeat(1001)],
    shelves:[[],[null],[{id:'a'},{id:'a'}]],modules:[null,Array(257).fill({})],cables:[42,new Array(1)]
  })) for(const x of values) bad(q=>q[field]=x);
  for(const id of ['a.b','__proto__','constructor','toString','x\n','','a'.repeat(65)])
    bad((q,m)=>m.id=id,/identifier/);
  bad((q,m)=>m.shelf='missing',/shelf/);
  bad((q,m)=>m.type='unknown',/Unknown/);
  bad((q,m)=>m.id='mix1',/Duplicate/);
  bad((q,m)=>m.bypass='true',/true or false/);
  bad((q,m)=>m.params.wave=1.5,/integer/);
  bad((q,m)=>m.params.tune=-24.1,/integer/);
  bad((q,m)=>m.params.color=null,/between/);
  bad((q,m)=>m.params=JSON.parse('{"__proto__":0}'),/Unknown control/);
  bad((q,m)=>m.pcm='AAA=',/audio/);
  bad(q=>q.modules[4].steps[0]=128,/MIDI/);
  bad(q=>q.modules[4].steps[0]=12.5,/MIDI/);
  bad(q=>delete q.modules[4].steps[5],/MIDI/);
  bad(q=>q.modules[4].chance.pop(),/16/);
  bad(q=>q.modules[4].accents[0]=-1,/accents/);
  bad(q=>q.modules[5].scenes=[],/Arrangement/);
  bad(q=>q.modules[5].scenes[0].bars=0,/length/);
  bad(q=>q.modules[5].scenes[0].weights[0]=101,/weight/);
  bad(q=>q.modules[5].scenes[0].weights.pop(),/weights/);
  bad(q=>q.macros=[{id:'missing',key:'gain'}],/target/);
  bad(q=>q.macros=[{id:'drive1',key:'nonexistent'}],/target/);
  bad(q=>q.macros=Array(2).fill({id:'drive1',key:'gain'}),/Duplicate/);
  bad(q=>q.cables=[['osc1.out','seq1.clock']],/types/);
  bad(q=>q.cables=[['clock1.tick','osc1.pitch']],/types/);
  bad(q=>q.cables=[['osc1.out','drive1.out']],/output/);
  bad(q=>q.cables=[['bogus.out','drive1.in']],/output/);
  bad(q=>q.cables=[['osc1.constructor','drive1.in']],/output/);
  bad(q=>q.cables=[['osc1.out','drive1.in'],['mix1.sum','drive1.in']],/one cable/);
  bad(q=>q.cables=[['drive1.out','drive1.in']],/feedback/);
  bad(q=>q.cables=[['drive1.out','mix1.a'],['mix1.sum','drive1.in']],/feedback/);
  p.cables=[['osc1.out','mix1.a'],['osc1.out','drive1.in'],['drive1.out','mix1.b']];
  assert.deepEqual(normalize(p),p); // fan-out is legal
  assert.throws(()=>P.parse('not json',lib),/JSON/);
  assert.throws(()=>P.parse(' '.repeat(P.limits.bytes+1),lib),/20 MB/);
  return rejected;
}
function checkBundles() {
  const p=empty();
  p.shelves.push({id:'other',name:'Another row'});
  const clock=add(p,'clock'),seq=add(p,'seq'),osc=add(p,'osc'),mixer=add(p,'mix');
  const sampler=add(p,'sampler');
  sampler.pcm=P.encode(new Int16Array([-32768,0,32767]));
  sampler.sampleName='Short hit';
  seq.steps[0]=60;seq.chance[0]=.29;seq.accents[0]=.72;
  osc.params.color=.23;osc.name='Twin';osc.bypass=true;osc.collapsed=true;
  p.cables=[['clock1.tick','seq1.clock'],['seq1.pitch','osc1.pitch'],['osc1.out','mix1.a']];
  p.macros=[{id:osc.id,key:'color',name:'Glow'},{id:mixer.id,key:'a',name:'A'}];
  const b=P.extract(p,[seq.id,osc.id,sampler.id],'Lead');
  assert.deepEqual(b.cables,[['seq1.pitch','osc1.pitch']]);
  assert.deepEqual(b.macros,[p.macros[0]]);
  assert.notEqual(b.cables[0],p.cables[1]);
  assert.notEqual(b.modules[1].params,osc.params);
  assert.notEqual(b.macros[0],p.macros[0]);
  assert.deepEqual(roundTrip(b),b);
  assert.deepEqual(P.extract(p,[clock.id],'Clock',[{id:clock.id,key:'division',name:'Pulse'}]).macros,
    [{id:clock.id,key:'division',name:'Pulse'}]);
  const next=P.insert(p,b,lib,'other'),more=P.insert(p,b,lib,'other');
  for(const [line,source,clip] of [next,more]) {
    assert.equal(line.shelf,'other');
    assert.equal(source.params.color,.23);
    assert.equal(source.bypass,true);
    assert.equal(source.collapsed,true);
    assert.equal(clip.pcm,sampler.pcm);
    assert.equal(clip.sampleName,sampler.sampleName);
    assert.ok(p.cables.some(([a,c])=>a===line.id+'.pitch'&&c===source.id+'.pitch'));
    assert.ok(p.macros.some(m=>m.id===source.id&&m.key==='color'&&m.name==='Glow'));
  }
  assert.equal(new Set(p.modules.map(m=>m.id)).size,p.modules.length);
  seq.steps[0]=70;
  next[0].steps[0]=71;
  assert.equal(more[0].steps[0],60);
  assert.equal(b.modules[0].steps[0],60);
  assert.deepEqual(roundTrip(p),p);
  const prior=JSON.stringify(p);
  for(const bad of [{...b,version:1},{...b,cables:[['clock1.tick','seq1.clock']]},
    {...b,macros:p.macros},{...b,modules:[b.modules[0],b.modules[0]]}])
    assert.throws(()=>P.insert(p,bad,lib,'other'));
  assert.throws(()=>P.insert(p,b,lib,'missing'));
  assert.throws(()=>P.extract(p,[],'Empty'));
  assert.throws(()=>P.extract(p,[seq.id],'Line',p.macros));
  assert.equal(JSON.stringify(p),prior);
}
function checkPCM() {
  const clipped=P.decode(P.encode(new Float32Array([-2,-1,-.5,0,.5,1,2])));
  assert.deepEqual([...clipped],[-32768,-32768,-16384,0,16384,32767,32767]);
  for(const length of [1,2,3,4,5,6,33,999,8193,48000]) {
    const pcm=Int16Array.from({length},(_,i)=>i*13499-32768);
    const bytes=Buffer.alloc(length*2);
    pcm.forEach((v,i)=>bytes.writeInt16LE(v,2*i));
    const encoded=P.encode(pcm);
    assert.equal(encoded,bytes.toString('base64'));
    assert.deepEqual(P.decode(encoded),pcm);
  }
  for(const s of [null,'','AA','AA==','AAAA','AA#=','AAB=','AAA\n','AAA=AAB=','AAAAA/=='])
    assert.throws(()=>P.decode(s));
  for(const audio of [new Int16Array(0),new Float32Array([NaN]),new Int16Array(1440001),[0]])
    assert.throws(()=>P.encode(audio));
  const p=empty(), sample=add(p,'granular');
  sample.pcm=P.encode(clipped);
  sample.sampleName='Test';
  const graph=prepareGraph(p,stereo);
  assert.deepEqual(graph.p.modules[0].sample,clipped);
  assert.equal(graph.p.modules[0].pcm,undefined);
  assert.deepEqual(roundTrip(p),p);
  const full=empty(), pcm='A'.repeat(3840000);
  for(let i=0;i<4;i++) add(full,'sampler').pcm=pcm;
  assert.equal(normalize(full).modules.length,4);
  const single=P.extract(p,[sample.id],'Over limit');
  assert.throws(()=>P.insert(full,single,lib),/120 seconds/);
  assert.equal(full.modules.length,4);
}
function checkMigration() {
  const peaks={};
  for(const raw of Patches) {
    const before=JSON.stringify(raw), p=P.parse(before,lib);
    const module=id=>p.modules.find(m=>m.id===id);
    assert.equal(p.version,2);
    assert.equal(p.name,raw.name);
    assert.equal(p.master,raw.knobs.master);
    assert.equal(p.bpm,raw.knobs.bpm);
    assert.equal(module('drive').bypass,!raw.knobs.pedal);
    for(const t of ['a','b']) {
      assert.equal(module('osc'+t).params.wave,raw.knobs['wave'+t]);
      assert.deepEqual(module('seq'+t).steps,raw.steps[t]);
      assert.equal(module('seq'+t).params.length,raw.knobs['len'+t]);
    }
    assert.ok(p.cables.some(([s,d])=>s==='tide.out' && d==='bed.swell'));
    assert.ok(p.cables.some(([s,d])=>s==='space.right' && d==='out.right'));
    assert.deepEqual(roundTrip(p),p);
    const engine=new PerformanceEngine(48000,prepareGraph(p,stereo));
    const channels=[new Float32Array(128),new Float32Array(128)];
    for(let frame=0;frame<48000;frame+=128) engine.process(channels);
    const {fault,peak}=engine.status();
    assert.ok(!fault && peak>0.001 && peak<=.78);
    peaks[p.name]=+peak.toFixed(5);
    assert.equal(JSON.stringify(raw),before);
  }
  for(const side of ['min','max']) {
    const knobs=Object.fromEntries(Object.entries(Stillwell.controls).map(([key,c])=>[key,c[side]]));
    const p={...Patches[0],knobs};
    Stillwell.validate(p);
    normalize(p);
  }
  const rerouted=normalize({...Patches[0],cables:[['osca.out','out.in']]});
  assert.deepEqual(rerouted.cables,[['osca.out','out.left']]);
  assert.throws(()=>normalize({...Patches[0],knobs:{}}));
  assert.throws(()=>normalize({...Patches[0],cables:[['time.bar','seqa.clock']]}));
  assert.throws(()=>normalize({...Patches[0],cables:[['mix.out','drive.in'],['drive.out','mix.a']]}),/feedback/);
  return peaks;
}
checkDefaults();
const rejected=checkRejects();
checkBundles();
checkPCM();
console.log({modules:Object.keys(lib).length,factory:factory.length,rejected,legacyPeaks:checkMigration(),
  subracks:'ok',pcm:'ok'});
