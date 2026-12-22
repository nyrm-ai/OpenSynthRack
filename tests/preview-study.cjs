'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const lanes=['drum','poly','mix','effect','chain','space','v3'];
function load(which=lanes){
  const names=which.map(s=>{assert(lanes.includes(s));return s+'Studies'});
  const files=['space','core/sources','core/effects','core/expressions','core/music','core/acoustic','core/patterns','core/spatial','core/speakers',
    'core/project','core/host','core/studies/kit',...which.map(s=>'core/studies/'+s)];
  const code=files.map(s=>fs.readFileSync(path.join(__dirname,'..',s+'.js'),'utf8')).join('\n');
  return Function(code+'\nreturn {Library, Project, Speakers, prepareGraph, PerformanceEngine, stereoPCM, engineSource, studies:StudyKit.build(Library,['+names.join(',')+'])}')();
}
function render(lib,p,seconds,sr=48000){
  const plan=lib.prepareGraph(p,lib.Speakers.resolve({mode:'stereo'},2));
  const engine=new lib.PerformanceEngine(sr,plan);
  const data=[new Float32Array(Math.round(seconds*sr)),new Float32Array(Math.round(seconds*sr))];
  engine.process(data);
  assert(!engine.graph.fault,p.name+' signal fault');
  let peak=0,sum=0,first=-1;
  for(let i=0;i<data[0].length;i++)for(const x of [data[0][i],data[1][i]]){
    if(first<0&&Math.abs(x)>.002)first=i/sr;
    peak=Math.max(peak,Math.abs(x));sum+=x*x;
  }
  return {data,peak,rms:Math.sqrt(sum/(2*data[0].length)),first};
}
function experiment(item){
  const p=structuredClone(item.project),[id,key,value]=item.trial,m=p.modules.find(m=>m.id===id);
  if(key==='bypass')m.bypass=value;else m.params[key]=value;
  return p;
}
module.exports={load,render,experiment,lanes};
if(require.main===module){
  const arg=process.argv[2],seconds=+(process.argv[3]||5),lib=load(arg&&arg!=='all'?[arg]:lanes);
  for(const item of lib.studies){
    const p=item.project,A=render(lib,p,seconds);
    let b='';
    if(process.argv.includes('--ab')){
      const B=render(lib,experiment(item),seconds);
      let d=0;for(let k=0;k<2;k++)for(let j=0;j<A.data[k].length;j++)d+=(A.data[k][j]-B.data[k][j])**2;
      b=' B '+B.rms.toFixed(4)+' delta '+Math.sqrt(d/(2*A.data[0].length)).toFixed(5)
    }
    console.log(p.name,'peak',A.peak.toFixed(3),'rms',A.rms.toFixed(4),'first',A.first.toFixed(2),b);
  }
}
