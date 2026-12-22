// Stillwell v1 — the public patch format, panel metadata and graph compiler.
const Stillwell = (() => {
  'use strict';
  const parts = {}, controls = {}, ports = {};
  function part(id, name, ins, outs, hint) {
    const item = parts[id] = {id,name,ins:[],outs:[],knobs:[],hint};
    for (const [side,list] of [['ins',ins],['outs',outs]]) {
      for (const token of list.split(' ').filter(Boolean)) {
        const [pin,type,label] = token.split(':');
        const key = id+'.'+pin;
        ports[key] = {key,id,pin,type,label:label||pin,output:side==='outs'};
        item[side].push(key);
      }
    }
    return (...args) => {
      for (const a of args) {
        let [key,label,min,max,step,unit='',log=false] = a;
        let options = Array.isArray(min) ? min : null;
        if(options) {min=0; max=options.length-1; step=1;}
        controls[key]={key,id,label,min,max,step,unit,log,options};
        item.knobs.push(key);
      }
    };
  }
  const ratio = (key,label) => [key,label,0,1,.01,'%'];
  const sec = (key,label,min,max) => [key,label,min,max,.001,'s',true];
  part('time','Clock + LFO','','tick:gate:Clk half:gate:÷2 wave:cv:LFO tide:cv:Slow','Clock pulses advance the two rows. The LFO moves continuously. Slow runs about three times slower.')(
    ['bpm','Tempo',42,170,1,'bpm'],['rate','LFO',.006,4,.001,'Hz',true],['division','Steps',['1/4','1/8','1/16']]);
  for(const t of ['a','b']){
    const letter=t.toUpperCase();
    part('seq'+t,'Line '+letter,'clock:gate:Clk','pitch:cv:Pitch gate:gate:Gate','One clock pulse advances one step. A dim step is a rest. Length sets where this line wraps.')(
      ['len'+t,'Length',1,16,1],['gate'+t,'Gate',.06,.96,.01,'%']);
    part('osc'+t,'Oscillator '+letter,'pitch:cv:V/oct','out:audio:Out','Pitch follows the note row. Tune moves in semitones. Colour adds a shifting second voice or bright harmonics.')(
      ['wave'+t,'Wave',['Sine','Triangle','Saw','Pulse','Glass','Reed']],['tune'+t,'Tune',-24,24,1,'st'],ratio('color'+t,'Colour'));
    part('env'+t,'Envelope '+letter,'gate:gate:Gate','out:cv:Env','A gate starts the envelope. Sustain is a level. Attack, decay and release are times.')(
      sec('attack'+t,'Attack',.003,2.5),sec('decay'+t,'Decay',.015,3),ratio('sustain'+t,'Sustain'),sec('release'+t,'Release',.012,5));
    part('amp'+t,'VCA '+letter,'in:audio:In level:cv:Level','out:audio:Out','The amplifier opens with positive CV. Patch Env into Level to articulate the notes.')();
  }
  part('tone','Low-pass','in:audio:In cv:cv:Cut env:cv:Env','out:audio:Out','Cutoff sets brightness. Q emphasizes the edge. Depth sets how far Cut CV opens or closes the filter. Env adds a two-octave sweep.')(
    ['cutoff','Cutoff',50,14000,1,'Hz',true],['q','Q',.55,4,.01],['depth','Depth',-3,3,.01,'oct']);
  part('bed','Chord','cv:cv:Swell','out:audio:Out','A held chord with slow beating. Swell moves its level and colour. The mixer sets its level against the two lines.')(
    ['chord','Voicing',['Minor 9','Open 5','Sus 2','Major 9']],['root','Root',29,62,1,'note'],ratio('bloom','Bloom'));
  part('drive','Overdrive','in:audio:In','out:audio:Out','Distort one line or the whole mix. Compare the effect with Bypass. Trim compensates its output level.')(
    ['pedal','Pedal',['Bypass','Engaged']],ratio('gain','Gain'),ratio('tone','Tone'),ratio('blend','Blend'),['trim','Trim',-18,6,.1,'dB']);
  part('mix','Mixer','a:audio:A b:audio:B bed:audio:C','out:audio:Sum','Mix three signals. Lower a channel before driving the whole mix if it sounds too dense.')(
    ratio('mixa','A'),ratio('mixb','B'),ratio('mixc','C'));
  part('space','Echo + Hall','in:audio:In','out:audio:Out','Stereo repeats and a diffuse room. Time changes can bend the echo pitch. Feedback is capped inside the module.')(
    sec('seconds','Time',.06,.95),['feedback','Repeat',0,.78,.01,'%'],ratio('wet','Echo'),ratio('hall','Hall'));
  part('out','Output','in:audio:In','','Patch here to hear sound. A gradual ceiling limits the final stereo signal. Lower the level before patching.')(
    ratio('master','Level'),ratio('wander','Variation'));
  const ids = Object.keys(parts);
  const get = (obj,k) => Object.prototype.hasOwnProperty.call(obj,k) ? obj[k] : null;
  function validate(p){
    const bad = s=>{throw new Error(s)};
    if(!p || p.version!==1)bad('Expected a Stillwell version 1 patch.');
    if(typeof p.name!=='string'||!p.name.trim()||p.name.length>64||typeof p.description!=='string'||p.description.length>300)bad('Check the patch name and description.');
    if(!p.knobs||!p.steps||!Array.isArray(p.cables)||p.cables.length>64)bad('Missing or invalid patch data.');
    const k={};
    for(const [key,{min,max,step}] of Object.entries(controls)){
      const v=get(p.knobs,key);
      if(!Number.isFinite(v)||v<min||v>max||(step===1&&!Number.isInteger(v)))bad('Out of range control '+key);
      k[key]=v;
    }
    for(const t of ['a','b']){
      const row=p.steps[t];
      if(!Array.isArray(row)||row.length!==16||Array.from(row).some(n=>n!==null&&(!Number.isInteger(n)||n<24||n>92)))bad('Invalid notes in line '+t);
    }
    const occupied=new Set(), edges=Object.fromEntries(ids.map(id=>[id,[]]));
    for(const pair of p.cables){
      if(!Array.isArray(pair)||pair.length!==2||pair.some(k=>typeof k!=='string'))bad('A cable needs two jacks.');
      const [src,dst]=pair.map(key=>get(ports,key));
      if(!src?.output || !dst || dst.output)bad('Connect an output to an input.');
      if(src.type!==dst.type)bad('Match the jack types (audio, CV or gate).');
      if(occupied.has(dst.key))bad('Only one cable per input.');
      occupied.add(dst.key);
      edges[dst.id].push(src.id);
    }
    const seen=new Set(), visiting=new Set(), order=[];
    function visit(id){
      if(visiting.has(id))bad('External feedback is disabled. Use Repeat in Echo + Hall.');
      if(seen.has(id))return;
      visiting.add(id);
      for(const parent of edges[id])visit(parent);
      visiting.delete(id);seen.add(id);order.push(id);
    }
    ids.forEach(visit);
    return {patch:{version:1,name:p.name,description:p.description,knobs:k,steps:{a:p.steps.a.slice(),b:p.steps.b.slice()},cables:p.cables.map(c=>c.slice())},order};
  }
  function compile(p){
    const {patch,order}=validate(p);
    const inputs=Object.fromEntries(patch.cables.map(([s,d])=>[d,s]));
    const names=['',...ids.flatMap(id=>parts[id].outs)];
    const index=new Map(names.map((name,i)=>[name,i]));
    return {patch,order:order.map(id=>ids.indexOf(id)),ids,
      pins:Object.fromEntries(ids.map(id=>[id,[...parts[id].ins.map(x=>index.get(inputs[x])||0),...parts[id].outs.map(x=>index.get(x))]])),size:names.length};
  }
  const note=n=>['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][n%12]+(Math.floor(n/12)-1);
  return {parts,controls,ports,validate,compile,note};
})();
