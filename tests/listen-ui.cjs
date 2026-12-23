'use strict';
const browser=require('./browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
browser(async({evaluate:E,errors,click,reload,resize,send,profile})=>{
  const until=async(expr,ms=7000)=>{
    for(let i=0;i<ms/60;i++){if(await E('!!('+expr+')'))return;await wait(60)}
    throw Error(expr+' '+JSON.stringify(await E('[project.name,live.running,lastStatus?.frame,Deck.job?.trackTime,$("#notice").textContent]'))+' '+errors);
  };
  const folder=path.join(profile,'Test album');fs.mkdirSync(folder);
  fs.writeFileSync(path.join(folder,'album.json'),JSON.stringify({title:'Listen test',composer:'Artist',tracks:['2.opensynthrack.json','1.opensynthrack.json']}));
  for(const n of [1,2]){
    const score=await E('projects[1]');score.name='Take '+n;
    score.profiles={living:{intensity:[.2,.3]}};
    fs.writeFileSync(path.join(folder,n+'.opensynthrack.json'),JSON.stringify(score));
  }
  assert(await E('$("#pause").disabled&&$("#pause").offsetWidth>0'));
  await click('#play');await until('lastStatus?.frame>5000');
  await click('#pause');await until('lastStatus.held');
  assert(await E('$("#pause").textContent==="Resume"'));
  const holdFrame=await E('lastStatus.frame');await wait(220);
  assert.equal(await E('lastStatus.frame'),holdFrame);
  await click('[data-view="perform"]');await click('#pause');await until('lastStatus.frame>'+holdFrame);
  await click('#stop');await until('$("#pause").disabled&&$("#pause").textContent==="Pause"');
  await click('[data-view="build"]');
  await click('#save');
  await click('.profileChoices summary');
  await E('$("#saveProfiles").value="ranges";$("#saveProfiles").dispatchEvent(new Event("change"))');
  await click('#saveFile');
  assert(await E('project.profiles.canonical.seed===project.seed&&project.profiles.living.bpm[1]===project.bpm+3'));
  await click('[data-view="listen"]');await click('#folders');
  const {root}=await send('DOM.getDocument');
  const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#musicFiles'});
  await send('DOM.setFileInputFiles',{nodeId,files:[folder]});
  await until('$("#matches").textContent==="2 tracks"');
  await click('#dialog .close');await click('#queueFolder');await reload();
  await click('[data-view="listen"]');await until('$("#queueList button")?.textContent==="Take 2"');
  await click('#configureQueue');
  for(const [k,v] of Object.entries({min:5,max:5,fade:1,bars:0,profile:'living',total:.16})){
    await E('(()=>{const b=$("#option-'+k+'");b.value='+JSON.stringify(v)+';b.dispatchEvent(new Event(b.tagName==="SELECT"?"change":"input"))})()');
  }
  await click('#dialog .primary');
  await click('#savedQueues');await click('#dialog .primary');
  await click('#beginQueue');
  await until('live.running&&lastStatus?.frame>23000');
  assert(await E('Deck.job.exit===0&&project.name==="Take 2"&&project.intensity>=.2&&project.intensity<=.3'));
  await E('$("#listenLevel").value=55;$("#listenLevel").dispatchEvent(new Event("input"))');
  await wait(120);assert(await E('!dirty&&!!Deck.job&&live.monitor.gain.value<.6'));
  await click('#lpPause');await until('lastStatus.held');await wait(140);
  const paused=await E('lastStatus.frame');await wait(280);assert.equal(await E('lastStatus.frame'),paused);
  await click('#lpPause');await click('[data-view="perform"]');await until('lastStatus.frame>'+paused);
  await click('[data-view="build"]');await click('[data-view="listen"]');
  await until('project.name==="Take 1"&&lastStatus.mixing',8200);
  assert(await E('lastStatus.peak>0&&!lastStatus.fault'));
  await until('!live.running',7500);
  const plays=await E('ListeningHistory.data({query:"Listen test"}).plays');
  assert.equal(plays.length,2);assert.equal(plays[0].reason,'complete');assert.equal(plays[0].selection,'automatic');
  assert(plays[1].elapsedMs-plays[1].activeMs>200);
  await click('#beginQueue');await until('live.running&&lastStatus?.running');
  await click('#lpNext');await until('project.name==="Take 1"');
  await E('remember();paramSet(null,"master",.54)');
  await until('!Deck.job&&live.running&&dirty');
  await click('#stop');
  for(const width of [320,390,800,1366]){
    await resize(width,850);assert(await E('document.documentElement.scrollWidth<=innerWidth'),width+'px');
  }
  assert.deepEqual(errors,[]);console.log('Folder selection, stored queue, performance mode, pause, profiles, real crossfade, sleep timer, listening time, skip and edit protection passed.');
}).catch(e=>{console.error(e);process.exitCode=1});
