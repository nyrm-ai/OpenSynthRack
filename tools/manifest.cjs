'use strict';
// A JSON sidecar for hosts and archival tools. The score itself stays intact.
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {gzipSync}=require('node:zlib');
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const root=path.resolve(__dirname,'..');
function describe(score,env,version){
  const text=env.Project.stringify(score,env.Library);
  const normalized=JSON.parse(text);
  const bytes=Buffer.from(text,'utf8'),runtime=Buffer.from(env.engineSource(),'utf8');
  const assets=[];
  for(const m of normalized.modules){
    if(!m.pcm)continue;
    const pcm=Buffer.from(m.pcm,'base64');
    assets.push({moduleId:m.id,encoding:'s16le',channels:1,sampleRate:48000,
      pcmBytes:pcm.length,encodedBytes:m.pcm.length,sha256:sha256(pcm)});
  }
  return {
    manifestVersion:1,kind:normalized.kind||'project',formatVersion:normalized.version,
    name:normalized.name,seed:normalized.seed,normalizedBytes:bytes.length,
    gzipBytes:gzipSync(bytes,{level:9}).length,normalizedSha256:sha256(bytes),
    runtime:{engine:'OpenSynthRack',version,dspBytes:runtime.length,dspSha256:sha256(runtime),
      moduleTypes:[...new Set(normalized.modules.map(m=>m.type))].sort()},
    modules:normalized.modules.map(m=>({id:m.id,type:m.type,...(m.schema?{schema:m.schema}:{})})),
    embedded:assets,external:[]
  };
}
module.exports={describe};
if(require.main===module)try{
  const file=process.argv[2];
  if(!file||process.argv.length!==3)throw Error('Usage: node tools/manifest.cjs <score.opensynthrack.json | sound.opensynthrack.instrument.json>');
  const env=require(path.join(root,'opensynthrack.cjs')).loadEngine();
  if(fs.statSync(file).size>env.Project.limits.bytes)throw Error('File exceeds the project size limit.');
  const raw=fs.readFileSync(file);
  const score=env.Project.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw),env.Library);
  const data=describe(score,env,require(path.join(root,'package.json')).version);
  console.log(JSON.stringify({...data,fileBytes:raw.length,fileSha256:sha256(raw)},null,2));
}catch(e){console.error(e.message);process.exitCode=1}
