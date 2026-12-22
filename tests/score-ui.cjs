'use strict';
const browser=require('./browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
browser(async({evaluate:E,click,errors,profile})=>{
  const check=async s=>assert(await E('!!('+s+')'),s);
  async function until(s){
    for(let j=0;j<120;j++){if(await E('!!('+s+')'))return;await wait(50)}
    throw Error('Timeout: '+s+' '+await E('$("#notice").textContent')+' '+JSON.stringify(errors));
  }
  await click('#learn');await check('$$("[data-course]").length===13');
  await click('[data-course="0"]');await click('#tutorialDoStep');
  await until('lastStatus?.running&&lastStatus.peak>0');
  for(let j=0;j<13;j++){
    if(j)await E('Tutorials.course('+j+')');
    await check('Tutorials.active.stepIndex===1');
    await click('#tutorialDoStep');
    await check('Tutorials.active.stepIndex===2&&$("#coach").textContent.includes("Your turn")');
  }
  for(let j=0;j<4;j++){
    await E('document.querySelectorAll(".moodChoice")['+j+'].click()');
    await check('getModule("home").bypass&&getModule("endNote").bypass&&getModule("balance").params.a>0');
  }
  await E('Tutorials.course(10)');await click('#tutorialDoStep');
  await E('Array.from(document.querySelectorAll("#coach button")).find(b=>b.textContent==="Rebuild the rack").click()');
  await click('#dialog .danger');await check('lesson.path.length===51&&project.cables.length===0');
  await E('Tutorials.stop();Studies.open("x67")');
  await until('lastStatus?.running&&lastStatus.frame>15000&&!lastStatus.fault');
  await click('#mod-ink .editScore');
  await check('$$(".scoreGrid input").length===16');
  await E('let n=$(".scoreGrid input");n.value="F#4 A4";n.dispatchEvent(new Event("input"))');
  await click('.applyScore');
  await check('getModule("ink").pages[0].steps[0][0].join()==="66,69"');
  await click('#undo');
  await check('getModule("ink").pages[0].steps[0][0][0]===62');
  await E('window.savedPage=StudioTools.saveModulePreset(getModule("ink"),"First");window.savedScore=StudioTools.captureSnapshot("Entry")');
  await E('getModule("ink").pages[0].name="Changed";StudioTools.applyModulePreset(getModule("ink"),savedPage)');
  await check('getModule("ink").pages[0].name==="At the gate"');
  await E('getModule("wear").rules="x = 0";StudioTools.applySnapshot(savedScore)');
  await check('getModule("wear").rules.includes("danger")');
  await click('#mod-wear .editScore');
  await E('$(".scoreText").value="x = window.test"');await click('.applyScore');
  await check('$("#dialog").open&&$("#dialog .error").textContent.length');
  await click('#dialog .close');
  await E('Studies.open("x67")');await wait(700);
  await click('#mod-album .inspectMemory');await until('$("#dialog").textContent.includes("Keep in Phrasebook")');
  await E('Array.from(document.querySelectorAll("#dialog button")).find(b=>b.textContent==="Keep in Phrasebook").click()');
  await check('getModule("ink").pages.length===7');
  await click('#catchBtn');
  await until('$("#dialog").textContent.includes("Save note history")');
  await E('Array.from($$("#dialog button")).find(b=>b.textContent.includes("Save last")).click()');
  await click('.saveMoment');await until('$(".restoreMoment")');
  await click('.saveBranch');await click('#dialog .close');
  await E('paramSet("near","a",.11)');await click('#catchBtn');await click('.loadBranch');
  await check('getModule("near").params.a===1');
  await click('#catchBtn');await click('.restoreMoment');
  await until('!Score.seeking&&lastStatus?.running&&lastStatus.peak>.001');
  const wav=fs.readdirSync(profile).find(f=>f.endsWith('catch.wav'));
  assert(wav&&fs.statSync(path.join(profile,wav)).size>5000);
  await click('#stop');
  assert.deepEqual(errors,[]);console.log('13 challenges, phrase edit/undo, formula rejection, memory, WAV, branch and bookmark passed');
}).catch(e=>{console.error(e);process.exitCode=1});
