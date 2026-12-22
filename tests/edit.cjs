'use strict';
const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const wait=n=>new Promise(r=>setTimeout(r,n));
browser(async({click,evaluate:E,send,errors,reload})=>{
  const check=async condition=>assert(await E('Boolean('+condition+')'),condition);
  const clickText=label=>E('Array.from(document.querySelectorAll("#dialog button")).find(e=>e.textContent==='+JSON.stringify(label)+').click()');
  const at=sel=>E(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  const mouse=(type,p,buttons)=>send('Input.dispatchMouseEvent',{type,...p,button:'left',buttons,clickCount:1});
  async function drag(a,b){
    const from=await at(a),to=await at(b);
    await mouse('mouseMoved',from,0);await mouse('mousePressed',from,1);
    for(let i=1;i<=12;i++){
      await mouse('mouseMoved',{x:from.x+(to.x-from.x)*i/12,y:from.y+(to.y-from.y)*i/12},1);await wait(15);
    }
    await mouse('mouseReleased',to,0);await wait(80)
  }
  for(const [j,n] of [[1,7],[2,3]]){
    await click('#learn');await click('[data-lesson="'+j+'"]');
    await check('lesson.path.length==='+n);
    for(let i=0;i<n;i++)await click('#coach .primary');
    await check('project.cables.length==='+n);
    await click('#coach .primary');await click('#play');await wait(650);
    await check('lastStatus?.frame>1000&&!lastStatus.fault&&lastStatus.peak>0');
    await click('#stop');console.log('Lesson',j,await E('project.name'));await reload()
  }
  await click('#new');
  await drag('[data-add="osc"]','.emptyShelf');
  await check('project.modules.length===1');
  await click('[data-add="fm"]');
  await drag('#mod-fm1 .modHead strong','#mod-osc1');
  await check('project.modules[0].type==="fm"');
  await click('#mod-fm1 .menu');await clickText('Pin');await click('#dialog .close');
  await check('project.macros.length===1');
  await click('#mod-osc1 .menu');await clickText('Remove');await check('project.modules.length===1');
  await click('#undo');await check('project.modules.length===2');
  console.log('Library drag, reorder, pin, remove and undo passed');
  await reload();await click('#mod-arc .modBody button');await clickText('+ Section');
  await clickText('Apply arrangement');await check('getModule("arc").scenes.length===7');
  await click('#extras');await E('document.querySelector("#seed").value="73573"');await click('#setSeed');
  await check('project.seed===73573');await wait(1000);await reload();await click('#extras');await clickText('Recover edits');
  await check('project.seed===73573&&getModule("arc").scenes.length===7');
  await click('#speakers');await wait(300);await click('.sw-row button');await check('!!live.testing');
  await click('#dialog .close');await wait(150);await check('!live.testing');
  await click('#zoomIn');await check('zoom>1');await click('#zoom');await check('zoom===1');
  await click('#play');await wait(420);await check('lastStatus?.peak>0');
  await click('#stop');assert.deepEqual(errors,[]);
  console.log('Arrangement, seed recovery, speaker test source, zoom, playback passed.');
}).catch(e=>{console.error(e);process.exitCode=1});
