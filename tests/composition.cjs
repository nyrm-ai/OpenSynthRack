'use strict';
// Offline musical behavior and a worklet message replay with a mock audio port.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {compose}=require('../compose.cjs');
const {duration,simulate}=require('../score-tools.cjs');
const env=require('../opensynthrack.cjs').loadEngine();
const {Library,Project,Cartridge,Speakers,prepareGraph,stereoPCM}=env;
const plan=p=>prepareGraph(p,Speakers.resolve({mode:'stereo'},2));
const saved=JSON.parse(fs.readFileSync(path.join(__dirname,'../compositions/The House Remembers.opensynthrack.json'),'utf8'));
const house=structuredClone(env.examples.find(x=>x.code==='x67').project);
delete house.study;house.name='The House Remembers';
assert.deepEqual(saved,house);
const bundle=Project.extract(saved,['ink','hands'],'Pages');
bundle.modules.find(m=>m.id==='ink').pages[0].name='Private copy';
assert.equal(saved.modules.find(m=>m.id==='ink').pages[0].name,'At the gate');
const piece=compose({name:'Answer',tempo:120,seed:117});
const question=piece.phrase('Question',{notes:['E3','B3',['F3','A3'],null,'E3'],rhythm:[1.5,.5,1,.25,.75],pause:5});
const cello=piece.instrument('bowedString').play(question);
piece.instrument('preparedPiano').respondTo(cello,{transform:['invert','fragment'],delay:[.5,.5]});
const p=piece.project();
const events=simulate(env,p,20,{},true);
assert.deepEqual(events,simulate(env,p,20,{},true));
assert.equal(events.repeatedPassages,0);
assert.deepEqual(events.events.slice(0,6).map(n=>n.pitches),[[52],[59],[53,57],[52],[52],[45]]);
assert.equal(events.events[4].time,2.25);
assert.equal(duration('45m'),2700);
assert.throws(()=>duration('25h'));
const clips=Buffer.from(stereoPCM(plan(p),2,48000)),later=Buffer.from(stereoPCM({...plan(p),skipFrames:48000},.5,48000));
// Avoid both playback fades.
assert.deepEqual(later.subarray(44+4000,44+72000),clips.subarray(44+192000+4000,44+192000+72000));
const invalid=structuredClone(p);
invalid.modules[0].pages[0].steps[0][0]=[128];
assert.throws(()=>Project.normalize(invalid,Library));
assert.throws(()=>Library.formula.fields.rules[1]('x = window.alert(1)'));
assert.throws(()=>Library.formula.fields.rules[1]('health = 2'));
assert.throws(()=>Library.tension.fields.intervals[1]([[0],[13]]));
// Directly exercise the informational outlets and carried notes.
const probe=Project.normalize({version:2,name:'Windows',bpm:120,modules:[
  {id:'b',type:'book',pages:[{name:'One',steps:[[61,1],[66,1],[60,1],[64,1]]}]},
  {id:'k',type:'center',params:{mode:10},scale:[0,2,3.5,5,7,9,10]},
  {id:'compare',type:'tension',params:{color:2},intervals:[[0,4,7],[1,6,11]]},
  {id:'f',type:'familiarity'},{id:'p',type:'player'},
  {id:'album',type:'memory',params:{bars:1,back:0}},
  {id:'weather',type:'conductor',params:{fade:0},movements:[{name:'Air',min:1,max:1}]}
],cables:[['b.page','k.in'],['b.page','compare.in'],['b.page','f.in'],['b.page','p.in'],['p.notes','album.in']]},Library);
const g=new env.PerformanceEngine(512,plan(probe)).graph;
g.tick();
assert.deepEqual(Array.from(g.ids.get('k').o.chord.steps[0].notes.slice(0,3)),[60,63.5,67]);
assert.equal(g.ids.get('compare').o.heard,.5);
assert.equal(g.ids.get('f').o.frequency,0);
for(let j=0;j<1024;j++)g.tick();
assert.equal(g.ids.get('f').o.frequency,1);
assert.equal(g.ids.get('album').o.out.size,4);
assert.equal(g.ids.get('album').o.out.steps[3].beats,1);
assert(simulate(env,probe,16).similarSections.some(x=>x.similarity===1));
const x65=structuredClone(env.examples.find(x=>x.code==='x65').project);
const rule=x65.modules.find(m=>m.type==='formula');
rule.rules='wound = 1 - hp\nthreat = clamp(enemies / 5 + boss * .7)\nx = wound * threat\ny = wound * (1 - threat)\nz = choose(hp < .3 and enemies > 0, 1, 0)';
rule.params.smooth=0;
function cartridge(p){
  const mod={exports:{}};
  Function('module',Cartridge.compile(p).code)(mod);
  return mod.exports.createHeadless(48000);
}
const rig=cartridge(x65),block=[new Float32Array(128),new Float32Array(128)];
rig.update({hp:.2,boss:true,enemies:3});rig.process(block);
const o=rig.engine.graph.ids.get(rule.id).o;
assert.deepEqual([o.x,o.y,o.z],[.8,0,1]);
rig.update({boss:false,enemies:0});rig.process(block);
assert.deepEqual([o.x,o.y,o.z],[0,.8,0]);
const game=cartridge(saved);
for(let j=0;j<500;j++)game.process(block);
assert(!game.engine.graph.fault&&block[0].some(x=>Math.abs(x)>.001));
// Replay a time-stamped dial change and wiring refresh with active tails.
let Processor,bookmark;
class MockProcessor{
  constructor(){this.port={postMessage:m=>{if(m.marked)bookmark=structuredClone(m)}}}
}
Function('AudioWorkletProcessor','registerProcessor','sampleRate',env.engineSource()+'\n('+env.registerRack.toString()+')()')
  (MockProcessor,(_,T)=>Processor=T,48000);
const node=new Processor({processorOptions:{plan:plan(saved),muted:false,capture:true}});
const send=data=>node.port.onmessage({data:structuredClone(data)});
function run(n){for(let j=0;j<n;j++)node.process([], [block])}
run(87);send({type:'param',id:'near',key:'a',value:.29});run(22);
const patch=structuredClone(saved);patch.modules.find(m=>m.id==='near').params.a=.29;
send({type:'wire',plan:plan(patch)});run(148);send({type:'mark'});
assert(!bookmark.invalid&&bookmark.journal.length===2);
run(15);const reference=structuredClone(block);
send({...bookmark,type:'restore',plan:plan(saved),muted:false});
run(Math.ceil(bookmark.frame/(4*128)));assert.equal(node.engine.graph.frame,bookmark.frame);
run(15);assert.deepEqual(block,reference);
const hour=simulate(env,saved,3600,{},true);
assert.deepEqual(hour.events.filter(e=>e.id==='visitor').map(e=>e.pitches[0]),[74,81,77,76]);
assert(Math.abs(hour.events.find(e=>e.id==='visitor').time-1800)<.01);
assert(hour.sections.length>30&&hour.distinctPhrases>30);
console.log({phrases:hour.phraseCount,distinct:hour.distinctPhrases,sections:hour.sections.length,notes:hour.notes,bookmark:'sample match',lateReturn:'30 min'});
