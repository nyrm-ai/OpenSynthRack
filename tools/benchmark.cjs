'use strict';
// Repeatable, offline format audit. Isolate each score in a fresh Node process.
const path=require('node:path'),{execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto'),{describe}=require('./manifest.cjs');
const root=path.resolve(__dirname,'..'),version=require('../package.json').version;
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const cases=['Beginner Rack','x13 + PCM','The Undertow','x67'];
const sr=48000,block=128;
const round=n=>Number(n.toFixed(3));
const envForTest=()=>require('../opensynthrack.cjs').loadEngine();
function fixture(name,env){
  const {factory,examples,Project,Library}=env;
  let p;
  if(name==='x13 + PCM'){
    p=structuredClone(examples.find(s=>s.code==='x13').project);
    // One synthesized second, never an imported or personal clip.
    const bell=Int16Array.from({length:sr},(_,i)=>Math.round(20000*Math.sin(2*Math.PI*523.25*i/sr)*Math.exp(-6*i/sr)));
    const sampler=p.modules.find(m=>m.type==='sampler');
    sampler.pcm=Project.encode(bell);sampler.sampleName='Benchmark sine bell';
    p.name=name;
  }else if(name==='x67')p=examples.find(s=>s.code==='x67').project;
  else p=factory.find(s=>s.name===name);
  return Project.normalize(p,Library);
}
function measure(index,seconds){
  const env=envForTest(),p=fixture(cases[index],env);
  const build=()=>new env.PerformanceEngine(sr,env.prepareGraph(p,env.Speakers.resolve({mode:'stereo'},2)));
  const out=[new Float32Array(block),new Float32Array(block)];
  const warm=build();
  for(let n=0;n<sr*2;n+=block)warm.process(out);
  const engine=build();
  let peakRSS=process.memoryUsage.rss(),maxHeap=0;
  const start=process.cpuUsage(),t=performance.now();
  for(let n=0;n<seconds*sr;n+=block){
    engine.process(out);
    if((n+block)%sr===0){
      const m=process.memoryUsage();peakRSS=Math.max(peakRSS,m.rss);maxHeap=Math.max(maxHeap,m.heapUsed);
    }
  }
  const elapsed=performance.now()-t,cpu=process.cpuUsage(start),status=engine.status();
  if(status.fault||status.frame!==seconds*sr||!(status.peak>0&&status.peak<=1))throw Error('Invalid signal in '+p.name);
  const manifest=describe(p,env,version);
  return {fixture:cases[index],seed:p.seed,name:p.name,modules:p.modules.length,cables:p.cables.length,
    rawBytes:manifest.normalizedBytes,gzipBytes:manifest.gzipBytes,
    embeddedPCMBytes:manifest.embedded.reduce((n,a)=>n+a.pcmBytes,0),
    embeddedBase64Bytes:manifest.embedded.reduce((n,a)=>n+a.encodedBytes,0),
    externalAssetBytes:0,
    requiredModules:manifest.runtime.moduleTypes,scoreSha256:manifest.normalizedSha256,
    wallMs:round(elapsed),processCpuMs:round((cpu.user+cpu.system)/1000),
    cpuMsPerSecond:round((cpu.user+cpu.system)/(1000*seconds)),
    maxSampledRssMiB:round(peakRSS/1048576),maxSampledHeapUsedMiB:round(maxHeap/1048576),
    peak:round(status.peak)};
}
// Serialize this function for Chrome to compare the same normalized score,
// playback engine, observation points and WAV encoder in both hosts.
function preview(text,{Project,Library,Speakers,prepareGraph,PerformanceEngine,stereoPCM}){
  const p=Project.parse(text,Library),layout=Speakers.resolve({mode:'stereo'},2);
  const engine=new PerformanceEngine(48000,prepareGraph(p,layout)),events=[];
  engine.graph.noteSink=(id,s,c,o)=>events.push([id,c.frame,s?Array.from(s.notes.slice(0,s.count)):[60+o.pitch*12],s?s.vel:o.accent]);
  const out=[new Float32Array(128),new Float32Array(128)];
  for(let i=0;i<96000;i+=128)engine.process(out);
  if(engine.graph.fault)throw Error('Invalid preview');
  const bytes=new Uint8Array(stereoPCM(prepareGraph(p,layout),2,48000));
  let binary='';
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return {events,wav:btoa(binary)};
}
function compare(first,second){
  const a=Buffer.from(first.wav,'base64'),b=Buffer.from(second.wav,'base64');
  if(a.length!==b.length||a.length!==384044)throw Error('Unexpected WAV length');
  let differences=0,maxDelta=0;
  for(let i=44;i<a.length;i+=2){
    const d=Math.abs(a.readInt16LE(i)-b.readInt16LE(i));
    if(d){differences++;maxDelta=Math.max(maxDelta,d)}
  }
  return {eventsEqual:JSON.stringify(first.events)===JSON.stringify(second.events),wavEqual:a.equals(b),
    differingSamples:differences,maxPcm16Delta:maxDelta};
}
async function run(seconds,chrome){
  const env=envForTest(),engine=Buffer.from(env.engineSource(),'utf8');
  const details={schema:1,version,node:process.version,platform:process.platform,arch:process.arch,
    sampleRate:sr,blockFrames:block,secondsPerCase:seconds,dspSha256:sha256(engine),dspBytes:engine.length,
    stereoPcm16WavBytes:Object.fromEntries([15,180,600,3600].map(d=>[d,44+4*sr*d])),cases:[]};
  const previews=[];
  for(const [i,name] of cases.entries()){
    const data=JSON.parse(execFileSync(process.execPath,[__filename,'--probe',String(i),String(seconds)],{encoding:'utf8'}));
    const text=env.Project.stringify(fixture(name,env),env.Library);
    const a=preview(text,env),b=preview(text,env);
    data.preview={seconds:2,events:a.events.length,wavSha256:sha256(Buffer.from(a.wav,'base64')),nodeRepeat:compare(a,b)};
    if(!data.preview.nodeRepeat.eventsEqual||!data.preview.nodeRepeat.wavEqual)throw Error('Seeded preview differed for '+name);
    details.cases.push(data);previews.push({text,a});
  }
  if(chrome)await require(path.join(root,'tests/browser.cjs'))(async({evaluate,errors})=>{
    details.chrome=await evaluate('navigator.userAgent.match(/Chrome\\/[\\d.]+/)?.[0]||"Chrome"');
    for(const [i,{text,a}] of previews.entries()){
      const other=await evaluate('('+preview.toString()+')('+JSON.stringify(text)+',{Project,Library,Speakers,prepareGraph,PerformanceEngine,stereoPCM})');
      details.cases[i].preview.chrome=compare(a,other);
    }
    if(errors.length)throw Error(errors.join('\n'));
  });
  return details;
}
async function main(args){
  if(args[0]==='--probe'){
    const i=Number(args[1]),seconds=Number(args[2]);
    if(!cases[i]||!Number.isInteger(seconds)||seconds<1||seconds>180)throw Error('Invalid probe');
    return measure(i,seconds);
  }
  let seconds=15,chrome=false;
  for(let i=0;i<args.length;i++){
    if(args[i]==='--chrome')chrome=true;
    else if(args[i]==='--seconds')seconds=Number(args[++i]);
    else throw Error('Usage: node tools/benchmark.cjs [--seconds 1..180] [--chrome]');
  }
  if(!Number.isInteger(seconds)||seconds<1||seconds>180)throw Error('Choose 1–180 whole seconds.');
  return run(seconds,chrome);
}
if(require.main===module)main(process.argv.slice(2)).then(data=>console.log(JSON.stringify(data,null,2))).catch(e=>{console.error(e.stack);process.exitCode=1});
