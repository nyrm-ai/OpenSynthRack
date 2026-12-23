'use strict';
const browser=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
browser(async({evaluate:E,click,errors,send,resize,reload,profile})=>{
  const results={};
  async function until(expr){
    const start=Date.now();
    while(!await E('Boolean('+expr+')')){
      if(Date.now()-start>5500)throw Error('Timeout '+expr+' '+await E('JSON.stringify([lastStatus,$("#notice").textContent])'));
      await sleep(60);
    }
  }
  async function check(expr){assert(await E('Boolean('+expr+')'),expr)}
  const jack=k=>'[data-port="'+k+'"]';
  const change=(css,v)=>E(`(()=>{const x=document.querySelector('${css}');x.value=${JSON.stringify(v)};x.dispatchEvent(new Event("change",{bubbles:true}))})()`);
  const choose=n=>change('#preset',n);
  const point=async css=>{
    await E(`document.querySelector('${css}').scrollIntoView({block:'center',inline:'center'})`);
    return await E(`(()=>{const r=document.querySelector('${css}').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  };
  async function drag(css,dx,dy){
    const p=await point(css);
    const mouse=(type,x,y,buttons)=>send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons,clickCount:1});
    await mouse('mousePressed',p.x,p.y,1);
    for(let i=1;i<=6;i++)await mouse('mouseMoved',p.x+dx*i/6,p.y+dy*i/6,1);
    await mouse('mouseReleased',p.x+dx,p.y+dy,0);
  }
  async function saved(name){
    const file=path.join(profile,name);
    for(let i=0;i<100&&!fs.existsSync(file);i++)await sleep(75);
    assert(fs.existsSync(file),'Missing saved file '+name+' '+fs.readdirSync(profile).filter(f=>f.includes('opensynthrack')));
    return fs.readFileSync(file);
  }
  async function attach(id,file){
    const {root}=await send('DOM.getDocument');
    const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:id});
    await send('DOM.setFileInputFiles',{nodeId,files:[file]});
  }
  try{
    await until('projects.length===76+albumTracks.size && Studies.size===67');
    await check('$("#preset").firstElementChild.label==="Factory" && $("#preset").firstElementChild.children.length===9');
    assert.deepEqual(await E('Array.from($("#preset").options).slice(9,9+albumTracks.size).map(o=>[o.parentElement.label,o.text])'),
      await E('Array.from(albumTracks,([p,album])=>[album.title,p.name])'));
    results.browser=await E('[location.href,navigator.onLine,navigator.userAgent]');
    await check('location.protocol==="file:"&&!navigator.onLine&&Object.keys(Library).length===82');
    await click('#play');await until('lastStatus?.peak>.01&&lastStatus.frame>12000');
    results.presets={};
    const presetCount = await E('projects.filter(p=>!p.study).length');
    for(let j=0;j<presetCount;j++){
      if(j){await choose(j);await sleep(320)}
      await until('lastStatus.running&&!lastStatus.fault');
      const name=await E('project.name');
      await check('current==='+j+' && project.name===projects[current].name');
      if(name!=='Empty Rack')await until('lastStatus.peak>.00001');else await until('lastStatus.peak===0');
      results.presets[name]=await E('lastStatus.peak');
    }
    await choose(1);await sleep(450);
    await click(jack('out.left'));await click(jack('out.right'));
    await until('lastStatus.peak<1e-7');await click(jack('air.left'));await click(jack('out.left'));
    await until('lastStatus.peak>.01');
    await click(jack('air.right'));await click(jack('out.right'));
    await click(jack('env.out'));await click(jack('notes.clock'));await check('$("#notice").textContent.includes("Match")');
    await click(jack('air.out'));await click(jack('filter.in'));await check('$("#notice").textContent.includes("feedback")');
    const frame=await E('lastStatus.frame');
    await drag('[data-param="filter.cutoff"].dial',0,-35);
    await check('getModule("filter").params.cutoff>1000');
    await click('#undo');await check('getModule("filter").params.cutoff===720');
    await click('#redo');await check('getModule("filter").params.cutoff>1000');
    await check('lastStatus.frame>'+frame);
    await click('#mute');await until('lastStatus.muted&&lastStatus.peak===0');
    await click('#mute');await until('!lastStatus.muted&&lastStatus.peak>.001');
    await click('#stop');await until('!lastStatus.running');
    await click('#play');await until('lastStatus?.running&&lastStatus.peak>.001&&lastStatus.beat<1');
    await click('#stop');
    results.live='all presets, repatch, cycle rejection, knob / undo / redo, mute, restart';
    await click('#mod-notes [data-step="1"] button');
    await change('#dialog select','64');await click('#dialog .line:last-child .primary');
    await check('getModule("notes").steps[1]===64');
    await click('#addShelf');await click('#createShelf');
    await click('[data-add="osc"]');
    await check('project.shelves.length===3&&getModule("osc1").shelf===project.shelves[2].id');
    await click('#mod-osc1 .menu');
    await E('Array.from(document.querySelectorAll("#dialog button")).find(b=>b.textContent==="Duplicate").click()');
    await check('project.modules.filter(m=>m.type==="osc").length===3');
    const copy=await E('project.modules.at(-1).id');
    await drag('#mod-'+copy+' .rotor',0,-28);
    await check('getModule("osc1").params.tune!==getModule("'+copy+'").params.tune');
    await click('#selectGroup');await click('#mod-filter input[type=checkbox]');await click('#mod-vca input[type=checkbox]');
    await click('#selectGroup');await click('#saveBundle');
    const group=JSON.parse(await saved('My instrument.opensynthrack.instrument.json'));
    assert.equal(group.modules.length,2);assert.equal(group.cables.length,1);
    await click('[data-instrument="0"]');
    await check('project.modules.length===12&&project.cables.length===11');
    await click('#save');await E('document.querySelector("#fileName").value="Test motion"');await click('#saveFile');
    const file='Test motion.opensynthrack.json',data=JSON.parse(await saved(file));
    assert.equal(data.name,'Test motion');assert.equal(data.modules.length,12);
    await reload();await until('bundles.length===1');
    await attach('#loadFile',path.join(profile,file));await until('project.name==="Test motion"');
    assert.deepEqual(await E('project'),data);
    results.files='Saved named download, sub-rack, reload and actual file import';
    await click('#speakers');await until('document.querySelector(".sw-top select")');
    await change('.sw-top select','7.1');await check('live.capacity>=8||live.layout.fallback');
    results.layout=await E('[live.capacity,live.layout.requested,live.layout.mode]');
    await change('.sw-top select','headphones');await check('live.layout.mode==="headphones"');
    await click('#dialog .close');
    await click('#learn');await click('[data-lesson="0"]');
    await check('project.cables.length===0&&document.querySelectorAll(".teach").length===2');
    for(let j=0;j<10;j++)await click('#coach .primary');
    await check('project.cables.length===10');
    await click('#coach .primary');await click('#play');await until('lastStatus?.running&&lastStatus.peak>.001');
    await click('#stop');await reload();await until('live.layout.mode==="headphones"');
    await choose(6);await drag('.sw-pan',38,15);
    await check('dirty');await click('#undo');await reload();
    await resize(390,844,true);await sleep(220);
    await check('document.documentElement.scrollWidth<=innerWidth&&!document.body.classList.contains("libOpen")');
    await choose(1);
    const touch=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
    async function tap(s){const p=await point(s);await touch('touchStart',p);await touch('touchEnd');await sleep(80)}
    await tap(jack('vca.level'));await check('project.cables.length===9');
    await tap(jack('env.out'));await tap(jack('vca.level'));await check('project.cables.length===10');
    const p=await point('#mod-filter .rotor');await touch('touchStart',p);await touch('touchMove',{x:p.x,y:p.y-45});await touch('touchEnd');await sleep(80);
    await check('getModule("filter").params.cutoff>1000');
    results.touch='390px emulated, patch and dial';results.lessons='First melody complete';
    assert.deepEqual(errors,[]);console.log(JSON.stringify(results));
  }catch(e){console.log(results,errors,await E('[document.querySelector("#notice").textContent,project?.name,document.querySelector("#dialog").open,document.querySelector("#dialog").textContent.slice(0,160)]'));throw e}
}).catch(e=>{console.error(e);process.exitCode=1});
