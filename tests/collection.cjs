'use strict';
const assert=require('node:assert/strict'),C=require('../core/collection.js');
const env=require('../opensynthrack.cjs').loadEngine();
const {Project,Library,factory,Speakers,prepareGraph,PerformanceEngine}=env;
const track={...factory[1],profiles:{canonical:{seed:2},living:{intensity:[.2,.5]},unbound:{swing:[0,.45]}}};
const file=(path,data)=>({path,size:1024,text:async()=>JSON.stringify(data)});
async function test(){
  const row=n=>file('Nested/Concert/'+n+'.opensynthrack.json',track);
  const {albums,warnings}=await C.scan([row(10),row(2),row(7),file('Nested/Concert/album.json',{
    title:'A set',id:'set',composer:'Artist',tracks:[{file:'7.opensynthrack.json',weight:2},'../bad.json']}),
    file('Nested/Concert/junk.opensynthrack.json',{kind:'unsupported'}),file('../no.opensynthrack.json',track),
    file('More/05.opensynthrack.json',track),file('More/album.json',{format:5})],Project,Library);
  assert.equal(warnings.length,3);assert.equal(albums.length,2);
  const songs=albums.find(a=>a.id==='set').tracks;
  assert.deepEqual(songs.map(t=>t.file.split('/').at(-1).split('.')[0]),['7','2','10']);
  assert.equal(new Set(songs.map(t=>t.id)).size,3);
  assert.equal(songs[0].composer,'Artist');
  assert.equal(C.profile(factory[1],'living',33),factory[1]);
  assert.deepEqual(C.profile(track,'living',23),C.profile(track,'living',23));
  assert.equal(C.profile(track,'canonical',99).seed,2);
  assert.throws(()=>Project.normalize({...track,profiles:{living:{intensity:[0,2]}}},Library));
  assert.throws(()=>C.playlist({format:2,name:'test',tracks:[]}));
  for(const order of ['sequence','shuffle','weighted','related','calm','explore']){
    const opt=C.settings({order,repeat:'off'}),played=[0];
    for(let n=0;n<2;n++)played.push(C.select(songs,played.at(-1),played,opt,.2,()=>.2));
    assert.equal(new Set(played).size,3);assert.equal(C.select(songs,played.at(-1),played,opt),-1);
  }
  const plan=()=>prepareGraph(factory[1],Speakers.resolve({mode:'stereo'},2));
  const sr=48000,engine=new PerformanceEngine(sr,plan()),out=[new Float32Array(128),new Float32Array(128)];
  function render(blocks){
    let peak=0;
    for(let i=0;i<blocks;i++){
      engine.process(out);
      for(const ch of out)for(const s of ch){assert(Number.isFinite(s)&&Math.abs(s)<=.98);peak=Math.max(peak,Math.abs(s))}
    }
    return peak;
  }
  render(80);engine.message({type:'hold',value:true});render(6);const start=engine.graph.frame;
  assert.equal(render(12),0);assert.equal(engine.graph.frame,start);
  engine.message({type:'hold',value:false});
  for(let i=0;i<25;i++){
    engine.message({type:'load',plan:plan(),mix:.08});
    assert(engine.tail);assert(render(36)>.001);assert(!engine.tail&&!engine.swap);
  }
  engine.message({type:'load',plan:plan(),dip:.06});assert(!engine.tail);render(50);assert(!engine.swap);
  engine.message({type:'finish',seconds:.06});render(30);
  assert.equal(engine.status().running,false);assert.equal(render(2),0);
  console.log('Portable albums, ordering, constraints, seeded profiles, shuffle, pause, 25 bounded overlaps, single rack and end fade passed.');
}
test().catch(e=>{console.error(e);process.exitCode=1});
