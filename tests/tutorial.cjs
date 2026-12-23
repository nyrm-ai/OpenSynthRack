'use strict';
// Offline UI test against the same local file the musician opens.
const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
browser(async({evaluate:E,click,resize,reload,send,errors,profile})=>{
  const check=async s=>assert(await E('Boolean('+s+')'),s);
  async function until(s){
    for(let i=0;i<85;i++){if(await E('Boolean('+s+')'))return;await sleep(60)}
    throw Error('Timed out '+s);
  }
  async function search(word){
    await E('$("#findStudy").value='+JSON.stringify(word)+';$("#findStudy").dispatchEvent(new Event("input"))');
  }
  try{
    await check('location.protocol==="file:"&&!navigator.onLine&&projects.length===76+albumTracks.size&&Studies.size===67');
    const firstStudy=await E('9+albumTracks.size');
    const codes=Array.from({length:67},(_,j)=>'x'+String(j+1).padStart(2,'0'));
    assert.deepEqual(await E('Array.from($("#preset").options).slice('+firstStudy+').map(o=>o.text.slice(0,3))'),codes);
    await click('#learn');await click('#guidedBank');
    await check('$$(".studyRow").length===67');
    await click('[data-group="Single effects"]');await check('$$(".studyRow").length===13');
    await search('wavefolding');await check('$$(".studyRow").length===1&&$(".studyRow").dataset.code==="x26"');
    await click('[data-group=""]');await search('backbeat snare');await click('[data-code="x01"]');
    await check('project.study==="x01"&&!$("#studyNotes").hidden&&!dirty');
    await click('#studyB');await until('lastStatus?.running&&lastStatus.peak>.001');
    await check('getModule("foot").params.length===8&&!dirty&&Studies.preview');
    await click('#studyA');await check('getModule("foot").params.length===16&&!Studies.preview');
    await click('#studyFind');await check('$(".studyControl").dataset.param==="foot.length"');
    await click('#coach .line:last-child button:last-child');
    await click('#cableMode');await click('#cableMode');await click('#studyWire');
    await until('Studies.tracing&&$$(".traced").length===2&&$$("#wires g").length===1');
    await click('#coach .line:last-child button:nth-child(2)');
    await click('#coach .line:last-child button:last-child');
    await click('#cableMode');await click('#notesToggle');await check('$("#studyNotes").hidden');
    await click('#notesToggle');await click('#studyBuild');
    await check('lesson.path.length===11&&project.cables.length===0&&$$(".teach").length===2');
    const first=await E('lesson.path[0].slice(0,2)');
    for(const key of first)await click('[data-port="'+key+'"]');
    await check('project.cables.length===1');
    for(let n=1;n<11;n++)await click('#coach .primary');
    await check('project.cables.length===11&&!$("#studyNotes").hidden');
    await click('#coach .primary');await check('!lesson&&$("#coach").hidden');
    await until('lastStatus.peak>.001');
    await click('#studyB');await click('#save');await E('$("#fileName").value="Kit experiment"');await click('#saveFile');
    const f=path.join(profile,'Kit experiment.opensynthrack.json');
    for(let i=0;i<70&&!fs.existsSync(f);i++)await sleep(70);
    const data=JSON.parse(fs.readFileSync(f,'utf8'));
    assert.equal(data.study,'x01');assert.equal(data.modules.find(m=>m.id==='foot').params.length,8);
    await reload();
    const {root}=await send('DOM.getDocument');
    const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#loadFile'});
    await send('DOM.setFileInputFiles',{nodeId,files:[f]});
    await until('project.name==="Kit experiment"&&Studies.get()?.code==="x01"&&!$("#studyNotes").hidden');
    assert.deepEqual(await E('project'),data);
    await E('remember();paramSet("foot","length",12)');
    await click('#studyB');await click('#studyA');await click('#studyMine');
    await check('getModule("foot").params.length===12&&dirty');
    await click('#next');await check('$("#dialog").open');await click('#dialog .danger');
    await check('!dirty&&!Studies.get()&&$("#studyNotes").hidden');
    console.log('file, search, playback, A/B, trace, guided jacks, save, reload, custom setting passed');
    let connections=0;
    for(const [n,code] of codes.entries()){
      const j=n+firstStudy;
      await E('switchProject(projects['+j+'],'+j+')');
      await check('project.study==="'+code+'"&&!$("#studyWire").disabled&&$("#studyNotes").innerText.includes(Studies.get().term[0])');
      await E('$("#studyFind").click()');
      await check('$(".studyControl")&& !$(".studyControl").classList.contains("module")');
      await E('$("#studyWire").click()');
      await check('$$(".traced").length===2&&$("#coach").textContent.includes(Studies.get().wire[2])');
      await E('$("#coach .small").click();$("#studyB").click()');
      await check('Studies.preview&&!dirty&&$("#studyB").ariaPressed==="true"');
      await sleep(140);
      await until('lastStatus?.running&&!lastStatus.fault&&lastStatus.peak>.00001');
      await E('$("#studyA").click()');
      await check('!Studies.preview&&!dirty&&$("#studyA").ariaPressed==="true"&&JSON.stringify(project)===JSON.stringify(Studies.get().project)');
      await sleep(130);await until('lastStatus?.running&&!lastStatus.fault&&lastStatus.peak>.00001');
      const count=await E(`(()=>{
        const original=Studies.get().project, n=original.cables.length;
        $("#studyBuild").click();
        if(project.cables.length||lesson.path.length!==n)throw Error('wrong size');
        for(let j=0;j<n;j++){
          if($$(".teach").length!==2||!$("#coach p").textContent.trim())throw Error("missing hint "+j);
          $("#coach .primary").click();
          if(project.cables.length!==j+1)throw Error("wire "+j+" failed");
        }
        if(!$("#coach").textContent.includes("Patch complete")||$("#studyNotes").hidden)throw Error("completion");
        $("#coach .primary").click();
        const pairs=p=>p.cables.map(pair=>pair.join("->")).sort().join(",");
        if(pairs(project)!==pairs(original))throw Error('different connections');
        return n;
      })()`);
      connections+=count;
      if((n+1)%10===0)console.log(code,connections);
    }
    await click('#stop');await E('location.hash="x36"');await reload();
    await check('project.study==="x36"&&!live.running');
    await E('location.hash="missing"');await reload();await check('current===0&&!live.running');
    await resize(390,844,true);
    await click('#examples');await search('x51');await click('[data-code="x51"]');
    await check('document.documentElement.scrollWidth<=innerWidth&&project.study==="x51"');
    const tap=async selector=>{
      const p=await E('(()=>{const e=$("'+selector+'");e.scrollIntoView({block:"center"});const b=e.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}})()');
      for(const type of ['touchStart','touchEnd'])await send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[p]:[]});
      await sleep(120);
    };
    await tap('#studyB');await until('Studies.preview&&lastStatus?.peak>.001');await tap('#studyA');
    await check('!Studies.preview&&getModule("middle").params.level===.57');
    await tap('#studyWire');await check('Studies.tracing&&$$(".traced").length===2');
    assert.deepEqual(errors,[]);
    console.log({guided:codes.length,connections,AB:codes.length,touch:'390 x 844',errors});
  }catch(e){
    console.log(errors,await E('[project?.name, $("#notice")?.textContent,$("#coach")?.textContent, lastStatus?.peak, $("#dialog")?.open]'));throw e;
  }
}).catch(e=>{console.error(e);process.exitCode=1});
