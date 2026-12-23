'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const browser=require('./browser.cjs');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const dir=path.join(__dirname,'../auditions/Studio');
fs.mkdirSync(dir,{recursive:true});
browser(async({evaluate:E,click,errors,profile,send,reload})=>{
  // Only public factory projects ship reference WAVs. User albums are tested in the live picker.
  const names=await E('projects.filter(p=>!p.study&&!albumTracks.has(p)).map(p=>p.name)');
  assert.equal(names.length,9);
  for(let i=0;i<names.length;i++){
    if(names[i]==='Empty Rack')continue;
    const seconds=i===0?30:names[i]==='The Undertow'?60:15;
    await E('choose('+i+')');
    await click('#extras');
    await E('document.querySelector("#dialog select").value="'+seconds+'"');
    await click('#wav');
    const filename=names[i]+'.wav',file=path.join(profile,filename);
    for(let n=0;n<1200&&!fs.existsSync(file);n++)await sleep(100);
    assert(fs.existsSync(file),await E('document.querySelector("#dialog").textContent'));
    const bytes=fs.readFileSync(file);
    assert.equal(bytes.readUInt16LE(22),2);assert.equal(bytes.readUInt32LE(24),48000);
    assert.equal(bytes.length,44+48000*4*seconds);
    let rms=0,peak=0;
    for(let j=44;j<bytes.length;j+=2){
      const f=bytes.readInt16LE(j)/32768;assert(Math.abs(f)<=.7801);
      peak=Math.max(peak,Math.abs(f));rms+=f*f;
    }
    rms=Math.sqrt(rms/((bytes.length-44)/2));
    assert(peak>.03&&rms>.015);
    const to=path.join(dir,filename);
    assert(bytes.equals(fs.readFileSync(to)),'Render changed for '+filename);
    console.log(filename,JSON.stringify({peak,rms}));
    await click('#dialog .close');
  }
  // Import the rack's own 15s render as source material, export and reload with PCM.
  await E('choose(2)');
  const gran=await E('project.modules.find(m=>m.type==="granular").id');
  await E('loadToModule='+JSON.stringify(gran));
  const {root}=await send('DOM.getDocument');
  const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#sampleFile'});
  await send('DOM.setFileInputFiles',{nodeId,files:[path.join(dir,names[1]+'.wav')]});
  for(let n=0;n<100&&!await E('getModule(loadToModule).pcm?.length');n++)await sleep(60);
  assert.equal(await E('Project.decode(getModule(loadToModule).pcm).length'),15*48000);
  await click('#play');await sleep(500);assert(await E('lastStatus?.running&&!lastStatus.fault'));
  await click('#stop');await click('#save');await E('document.querySelector("#fileName").value="With PCM"');
  await click('#saveFile');
  const saved=path.join(profile,'With PCM.opensynthrack.json');
  for(let n=0;n<100&&!fs.existsSync(saved);n++)await sleep(80);
  assert(fs.statSync(saved).size>1800000);await reload();
  const doc=await send('DOM.getDocument'),next=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#loadFile'});
  await send('DOM.setFileInputFiles',{nodeId:next.nodeId,files:[saved]});
  for(let n=0;n<100&&!await E('project.name==="With PCM"');n++)await sleep(60);
  assert.equal(await E('Project.decode(getModule('+JSON.stringify(gran)+').pcm).length'),15*48000);
  assert.deepEqual(errors,[]);console.log('Embedded PCM roundtrip passed.');
}).catch(e=>{console.error(e);process.exitCode=1});
