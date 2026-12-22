'use strict';
// Event-only study. Skip oscillators and effects, keeping the real seeded
// composition graph and its ordinary transport. Timing resolution is 1/512 s.
function duration(value){
  const m=/^(\d+(?:\.\d+)?)([smh]?)$/.exec(String(value));
  if(!m)throw Error('Give a duration such as 30, 45m or 1h.');
  const t=Number(m[1])*({s:1,m:60,h:3600}[m[2]]||1);
  if(t>86400)throw Error('Analyze up to 24 hours in one pass.');
  return t;
}
function simulate(env,p,seconds,state={},emit=false){
  const rate=512, plan=env.prepareGraph(p,env.Speakers.resolve({mode:'stereo'},2));
  plan.state=state;
  const g=new env.PerformanceEngine(rate,plan).graph;
  const skipped=n=>Object.values(n.spec.outs).includes('audio')||Object.values(n.spec.ins).includes('audio');
  g.nodes=g.nodes.filter(n=>!skipped(n));
  const voices=g.nodes.filter(n=>n.m.type==='player'||n.m.type==='seq');
  const directors=g.nodes.filter(n=>['arrange','conductor'].includes(n.m.type));
  const events=[],sections=[],counts={},motifs=new Map(),intervals=Array(12).fill(0),active=new Map(),byMinute=Array(Math.ceil(seconds/60)).fill(0);
  // Compare performed notes as well as their page labels. Timings are rounded
  // to 1/48 beat. A four-bar return includes the player's id, rhythm and pitches.
  // Compare the distribution of pitches and beat positions for each player
  // across recent visits to movements. Keep at most 32 profiles per director.
  const similarSections=[];
  function endSection(n){
    if(!n.profile||n.hits<4)return;
    let best=0,match;
    for(const old of n.history){
      let same=0;
      for(const [key,amount] of n.profile)same+=Math.min(amount/n.hits,(old.profile.get(key)||0)/old.hits);
      if(same>best){best=same;match=old.row}
    }
    if(best>=.85&&similarSections.length<32)similarSections.push({director:n.m.id,earlier:match,current:n.row,similarity:round(best)});
    n.history.push({row:n.row,profile:n.profile,hits:n.hits});
    if(n.history.length>32)n.history.shift();
  }
  const passages=new Map(),returns=[],phrases=new Map(),players={},warnings=[];
  let bars=[],group=-1,passageCount=0,repeatCount=0,onsets=0,phraseCount=0,peakPolyphony=0;
  function endGroup(){
    if(!bars.length)return;
    const key=bars.join('|');
    passageCount++;
    if(passages.has(key)){
      repeatCount++;
      if(returns.length<32)returns.push({bar:4*group+1,firstBar:4*passages.get(key)+1});
    }else if(passages.size<16384)passages.set(key,group);
    bars=[];
  }
  for(const n of voices)players[n.m.id]=p.cables.filter(([src])=>src===n.m.id+'.notes'||src===n.m.id+'.pitch')
    .map(([,dst])=>dst.split('.')[0]);
  for(const n of g.nodes)for(const link of n.links)if(!g.nodes.some(x=>x.o===link.from)){
    warnings.push('Audio-dependent input omitted at '+n.m.id+'.'+link.name);
  }
  let notes=0,last=0,longest=0,overlaps=0,closest=0;
  for(const n of voices)counts[n.m.id]=0;
  const round=v=>+v.toFixed(4);
  for(let frame=0;frame<seconds*rate;frame++){
    g.tick();
    const time=frame/rate;
    for(const n of directors)if(n.o.change&&!n.previous){
      const row=(n.m.movements||n.m.scenes)[n.c.step];
      if(!row)continue;
      endSection(n);
      n.row={time:round(time),section:row.name};n.hits=0;n.profile=new Map();n.history??=[];
      if(sections.length<5000)sections.push(n.row);
    }
    for(const n of directors)n.previous=n.o.change;
    for(const n of voices){
      const id=n.m.id;
      if(n.m.type==='player'&&n.i.in&&!n.m.bypass){
        const q=n.i.in;
        let key=id;
        for(let j=0;j<q.size;j++){
          const s=q.steps[j];
          key+='|'+Array.from(s.notes.slice(0,s.count)).map(round).join(',')+'@'+round(s.beats);
        }
        phraseCount++;
        if(phrases.size<16384||phrases.has(key))phrases.set(key,(phrases.get(key)||0)+1);
      }
      let pitches,beats,velocity,name;
      if(n.m.type==='player'){
        const q=n.o.notes;if(!q)continue;
        const s=q.steps[0];pitches=Array.from(s.notes.slice(0,s.count));beats=s.beats*s.hold;velocity=s.vel;name=q.name;
      }else{
        const hit=n.o.gate&&!n.previous;n.previous=n.o.gate;
        if(!hit)continue;
        pitches=[60+n.o.pitch*12];velocity=n.o.accent;name=n.m.name;beats=(n.c.gatePeriod||1)*n.params.gate;
      }
      const minute=Math.floor(time/60);
      byMinute[minute]=(byMinute[minute]||0)+pitches.length;
      const token=id+' / '+name;motifs.set(token,(motifs.get(token)||0)+1);
      const beat=n.c.beat;
      const quant=Math.round(beat*48),idx=Math.floor(quant/(48*16));
      if(idx!==group){endGroup();group=idx}
      bars.push(id+'@'+(quant%768)+'='+pitches.map(round).join(',')+'/'+round(beats));
      onsets++;
      longest=Math.max(longest,time-last);last=time;
      for(const [k,a] of active)if(a.until<=beat)active.delete(k);
      for(const pitch of pitches){
        for(const d of directors)if(d.profile&&d.hits<8192){
          const key=id+'/'+Math.round(pitch)+'/'+(Math.round(beat*4)%16);
          d.profile.set(key,(d.profile.get(key)||0)+1);d.hits++;
        }
        for(const a of active.values()){
          const d=Math.abs(pitch-a.pitch);intervals[Math.round(d)%12]++;
          overlaps++;if(d<2)closest++;
        }
        active.set(notes++,{pitch,until:beat+beats});
      }
      counts[id]+=pitches.length;peakPolyphony=Math.max(peakPolyphony,active.size);
      if(emit&&events.length<100000)events.push({time:round(time),beat:round(beat),id,name,pitches,beats:round(beats),velocity:round(velocity)});
    }
  }
  for(const n of directors)endSection(n);
  // Count only complete four-bar windows in the return report.
  if(g.beat>=(group+1)*16-1e-7)endGroup();
  if(phrases.size===16384||passages.size===16384)warnings.push('Signature limit reached. Diversity counts are lower bounds.');
  for(const [id,n] of Object.entries(counts))if(!n)warnings.push('No note onsets for '+id+' during this interval.');
  if(!voices.length)warnings.push('No Phrase player or Step sequencer. Use inspect for audio-only voices.');
  return {name:p.name,seed:p.seed,seconds,simulationHz:rate,notes,notesPerMinute:round(notes*60/seconds),participation:counts,players,warnings,
    onsets,peakPolyphony,phraseCount,distinctPhrases:phrases.size,mostRepeatedPhraseCount:Math.max(0,...phrases.values()),
    fourBarPassages:passageCount,repeatedPassages:repeatCount,returns,similarSections,
    motifOnsets:Object.fromEntries(motifs),intervals,closePitchOverlap:overlaps?round(closest/overlaps):0,
    longestOnsetGap:round(Math.max(longest,seconds-last)),byMinute,sections,
    ...(emit?{events,truncated:onsets>events.length}:{})};
}
module.exports={duration,simulate};
