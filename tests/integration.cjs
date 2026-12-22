'use strict';
const browser=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const guide=fs.readFileSync(path.join(__dirname,'../docs/INTEGRATION.md'),'utf8');
const example=guide.split('```js')[1].split('```')[0];
browser(async({evaluate:E,click,errors})=>{
  await E('(()=>{'+example+`
    music.status=m=>window.report=m
    window.controlHost=x=>{setIntensity(x);setBodyFrequency(320+1150*x)}
    window.hostState=()=>[cue.intensity,cue.modules.find(m=>m.id==="body").params.cutoff,window.report]
    window.finishHost=()=>music.dispose()
    document.querySelector('#play').onclick=startMusic
  })()`);
  await click('#play');
  const tick=()=>new Promise(r=>setTimeout(r,300));
  for(let i=0;i<20&&!await E('!!window.report');i++)await tick();
  let frame=0;
  for(const level of [0,.5,1]){
    await E('controlHost('+level+')');await tick();
    const [x,f,m]=await E('hostState()');
    assert.equal(x,level);assert.equal(f,320+1150*level);
    assert(m.running&&m.peak>0&&m.frame>frame&&!m.fault);
    frame=m.frame;console.log({x,f,frame,peak:m.peak});
  }
  await E('finishHost()');assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
