'use strict';
const assert=require('node:assert/strict');
const browser=require('./browser.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

browser(async({evaluate:E,click,errors})=>{
  const check=async s=>assert(await E('Boolean('+s+')'),s);
  const step=()=>E('Tutorials.active.stepIndex');
  for(const [index,w] of (await E('Tutorials.workshops')).entries()){
    await E('Tutorials.start('+JSON.stringify(w.id)+')');
    for(let i=0;i<w.count;i++){
      assert.equal(await step(),i,w.id+' at '+i);
      const kind=await E('Tutorials.active.workshop.steps[Tutorials.active.stepIndex].kind');
      if(kind==='record')await click('#coach > :last-child button:last-child');
      else if(kind==='danger'){
        await E('$(".stateTest input").value='+(i===10?.1:.9)+';$(".stateTest input").dispatchEvent(new Event("input"))');
      }else if(kind==='save'){
        await click('#coach .primary');await click('#saveSnapshot');await click('#dialog .close');
      }else if(kind==='recall'){
        await click('#coach .primary');await click('[data-snapshot="1"]');
        await check('live.getState("danger")===.1');
      }else if(kind==='vary'){
        await click('#coach .primary');await click('#varyNow');await click('#dialog .close');
      }else if(kind==='undo')await click('#coach .primary');
      else await click('#tutorialDoStep');
      for(let k=0;k<60&&await step()===i;k++)await wait(50);
      if(index===0&&(i===0||i===16)){
        await click('#undo');assert.equal(await step(),i);
        await click('#redo');assert.equal(await step(),i+1);
      }
    }
    await check('$("#coach").textContent.includes("Workshop complete")');
    if(index===0){
      await click('#coach > button:last-child');
      const {seq,clk}=await E('Tutorials.active.aliases');
      for(const port of [seq+'.clock',clk+'.half',seq+'.clock'])await click('[data-port="'+port+'"]');
      await check('$("#coach").textContent.includes("Solved")');
    }
    if(index===2)await check('getModule(Tutorials.active.aliases.drm).params.morph===.5');
    console.log(w.id,w.count);
    await click('#stop');
  }
  // Simulate a directory handle with short segments. Real worklet, fake disk.
  await E('window.parts=[];window.sink={name:"session",getFileHandle:async name=>({createWritable:async()=>({write:async bytes=>parts.push([name,new DataView(bytes)]),close:async()=>{}})})}');
  await click('#play');await wait(400);
  await E('window.originalChunk=live.acceptChunk;window.received=[];live.acceptChunk=function(c){received.push(c);originalChunk.call(this,c)}');
  await E('toggleRecord(window.sink)');
  await E('live._partLimit=65536');
  await wait(1200);
  await click('#rec');
  for(let i=0;i<50&&await E('!!finishing');i++)await wait(50);
  await check('parts.length>1 && parts.every(([name,v],i)=>name.endsWith(String(i+1).padStart(5,"0")+".wav")&&v.getUint32(4,true)===v.byteLength-8)');
  await check('!live.recording&&!live._recChunks');
  // Verify every captured PCM byte across part boundaries, including the last partial chunk.
  await check(`(()=>{
    const samples=parts.map(([,v])=>{
      const offset=52+v.getUint32(40,true);
      return new Int16Array(v.buffer,offset,v.getUint32(offset-4,true)/2);
    });
    let i=0,j=0;
    for(const chunk of received)for(const sample of chunk){
      if(sample!==samples[i]?.[j++])return false;
      if(j===samples[i].length){i++;j=0}
    }
    return i===samples.length&&j===0;
  })()`);
  console.log('Sample-exact WAV segments',await E('parts.length'));
  await click('#dialog .primary');
  await E('live.acceptChunk=originalChunk;window.writes=0;window.slowSink={name:"slow",getFileHandle:async()=>({createWritable:async()=>({write:async()=>{if(++writes===1)await new Promise(r=>window.releaseWrite=r)},close:async()=>{}})})}');
  await E('toggleRecord(window.slowSink)');
  await E('live._partLimit=32768');
  for(let i=0;i<100&&!await E('!!finishing');i++)await wait(50);
  await check('!!finishing&&take.reason.includes("fell behind")');
  await E('releaseWrite()');
  for(let i=0;i<100&&await E('!!finishing');i++)await wait(50);
  await check('writes===2&&!live.recording&&!live._recChunks&&!finishing');
  assert.deepEqual(errors,[]);
  console.log('Slow sink stopped safely');
}).catch(e=>{console.error(e);process.exitCode=1});
