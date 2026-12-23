'use strict';
// Playlist timing follows the worklet's musical clock, even in a background tab.
const Deck=(()=>{
  let job=null,held=false,ending=false,context={},lastId=null,idle=true;
  const changed=()=>document.dispatchEvent(new Event('osr-transport'));
  function unpause(){
    if(held){held=false;live.post({type:'hold',value:false});ListeningHistory.pause(false)}
  }
  function pause(){
    if(!live.running||ending||live.recording||Score.seeking)return;
    held=!held;live.post({type:'hold',value:held});ListeningHistory.pause(held);
    setState(held?'Paused':live.muted?'Muted':'Playing');changed();
  }
  function beforeRestore(){
    unpause();job=null;ending=false;context={};ListeningHistory.end('bookmark');
    Lounge.mode('build');changed();
  }
  function start(){
    const t=MusicLibrary.currentTrack(),id=t.id;
    const selection=context.selection||(lastId===id?'restart':'manual');
    ListeningHistory.start({...t,score:project,playlist:job?.name||'',selection,profile:context.profile||'canonical',
      trackTags:t.tags,mode:document.body.dataset.view||'build',transition:context.effect||'direct'});
    lastId=id;context.selection=null;idle=false;changed();
  }
  function stop(reason='stop'){
    ListeningHistory.end(reason);job=null;context={};held=ending=false;idle=true;changed();
  }
  function switching(request){
    if(!request)job=null;
    if(held)unpause();
    ending=false;
    context=request||{};
    if(!live.running){changed();return {}}
    ListeningHistory.end(request?.selection==='automatic'||request?.selection==='repeat'?'complete':'skip');
    setState(live.muted?'Muted':'Playing');start();
    return request?.transition||{};
  }
  function safe(){
    if(Score.seeking||live.recording){notify('Finish the recording or bookmark return first.');return false}
    return true;
  }
  function launch(items,i,settings,name){
    if(!safe()||!items[i])return;
    askToReplace(()=>{
      if(!safe())return;
      job={items:items.slice(),i,played:[],opt:Collection.settings(settings),name,elapsed:0,origin:live.ticks||0,trackTime:0};
      take(i,'manual');
    });
  }
  function take(i,selection){
    const j=job,t=j.items[i],o=j.opt;
    j.i=i;
    j.played.push(i);
    if(j.played.length>j.items.length*2)j.played.splice(0,j.items.length);
    const low=Math.min(o.min,o.max),high=Math.max(o.min,o.max);
    j.length=o.artistDuration&&t.seconds?t.seconds:low+Math.random()*(high-low);
    j.exit=o.bars&&t.exitBars||o.bars;
    j.trackTime=0;j.target=0;
    j.effect=o.transition==='artist'?t.transition||'blend':o.transition;
    j.fade=j.effect==='cut'?0:Math.min(j.length*.4,o.transition==='artist'?(t.fade??o.fade):o.fade);
    const requested=o.profile==='artist'?t.profile||'canonical':o.profile;
    const profile=t.score.profiles?.[requested]?requested:'canonical';
    const data=Collection.profile(t.score,profile,crypto.getRandomValues(new Uint32Array(1))[0]||1);
    const transition=j.effect==='dip'?{dip:j.fade/2}:{mix:j.fade};
    switchProject(data,projects.indexOf(t.score),false,{selection,profile,effect:j.effect,transition});
    if(!live.running)play();
    changed();
  }
  function skip(direction){
    if(!job||ending||!safe())return;
    askToReplace(()=>{
      if(!job)return;
      if(direction<0){
        job.played.pop();
        return take(job.played.pop()??job.i,'replay');
      }
      const next=Collection.select(job.items,job.i,job.played,{...job.opt,repeat:job.opt.repeat==='one'?'all':job.opt.repeat},progress());
      if(next<0)finish();else take(next,'skip');
    });
  }
  function revise(items){
    if(!job||ending)return;
    const at=items.findIndex(t=>t.id===job.items[job.i].id);
    if(at<0){
      job=null;changed();return;
    }
    const played=job.played.map(k=>items.findIndex(t=>t.id===job.items[k].id)).filter(i=>i>=0);
    job={...job,items:items.slice(),i:at,played};
  }
  function progress(){return Math.min(1,job.opt.total?job.elapsed/job.opt.total:(job.played.length-1)/Math.max(1,job.items.length-1))}
  function finish(){
    if(ending)return;
    ending=true;
    live.post({type:'finish',seconds:Math.min(job.fade,job.opt.total?Math.max(0,job.opt.total-job.elapsed):job.fade)});
    changed();
  }
  function status(s){
    if(!live.running){if(!idle)stop('interrupted');return}
    if(ending){
      if(!s.running){live.stop();stop('complete');setState('Stopped')}
      return;
    }
    const j=job;
    if(!j||held||Score.seeking||s.fault)return;
    if(s.revision!==live.revision||s.swapping)return;
    if(dirty||live.recording||j.items[j.i].score!==projects[current]){
      job=null;changed();notify('Automatic changes stopped. Your current performance stays open.');return;
    }
    j.trackTime=s.frame/s.sr;
    j.elapsed=Math.max(0,(s.ticks-j.origin)/s.sr);
    if(j.opt.total&&j.elapsed>=j.opt.total-j.fade)return finish();
    if(j.trackTime<j.length||s.mixing)return;
    if(j.exit&&!j.target)j.target=Math.ceil((s.beat-.12)/(j.exit*4))*j.exit*4;
    if(j.exit&&s.beat<j.target&&j.trackTime<j.length+Math.min(24,j.length*.3))return;
    if(modal.open&&!modal.matches('.instrumentDialog')&&!modal.querySelector('.listeningHistory'))return;
    const next=Collection.select(j.items,j.i,j.played,j.opt,progress());
    if(next<0)return finish();
    take(next,j.i===next?'repeat':'automatic');
  }
  return {start,stop,pause,launch,skip,status,beforeRestore,switching,revise,
    get job(){return job},get paused(){return held},get ending(){return ending}};
})();
