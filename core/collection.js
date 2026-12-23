// Shared by the browser and CLI. Inputs are local data, never executable plug-ins.
'use strict';
const Collection=(()=>{
  const text=(v,max=120)=>typeof v==='string'?v.trim().slice(0,max):'';
  const clamp=(v,min,max,otherwise)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):otherwise;
  const tags=v=>Array.isArray(v)?v.slice(0,32).map(t=>text(t,60)).filter(Boolean):[];
  const clean=p=>typeof p==='string'&&p.length<=600&&!/[\\:\x00-\x1f]/.test(p)&&p.split('/').every(x=>x&&!x.startsWith('.'));
  const scoreFile=/\.(opensynthrack|stillwell)\.json$/i;
  function metadata(o={}){
    const out={};
    for(const k of ['id','version','composer','composerId','key','mode','transition','profile'])if(text(o[k]))out[k]=text(o[k]);
    for(const k of ['notes','instructions','description','credits'])if(text(o[k]))out[k]=text(o[k],2400);
    if(o.tags)out.tags=tags(o.tags);
    for(const k of ['brightness','energy','density','tension','warmth'])if(Number.isFinite(o[k]))out[k]=clamp(o[k],0,1);
    for(const [k,min,max] of [['seconds',5,86400],['weight',0,100],['fade',0,30],['exitBars',1,128]]){
      if(Number.isFinite(o[k]))out[k]=clamp(o[k],min,max);
    }
    return out;
  }
  async function scan(entries,Project,Library){
    const files=new Map(),manifests=new Map(),warnings=[],albums=new Map(),ids=new Set();
    const warn=msg=>{if(warnings.length<50)warnings.push(msg)};
    let bytes=0;
    for(const f of entries){
      const p=f.path;
      if(!clean(p)||!/(?:\.opensynthrack\.json|\.stillwell\.json|^album\.json|\/album\.json|\.(png|jpe?g|webp))$/i.test(p))continue;
      if(files.has(p)){warn('Repeated path '+p);continue}
      if(files.size>=1024||bytes+f.size>128*1024*1024){warn('Collection limit reached. Try a smaller folder.');break}
      if(f.size>Project.limits.bytes){warn('Too large '+p);continue}
      bytes+=f.size;files.set(p,f);
    }
    for(const [p,file] of files)if(/(^|\/)album\.json$/i.test(p)){
      try{
        if(file.size>262144)throw Error('Manifest exceeds 256 KiB');
        const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
        if(!data||typeof data!=='object'||Array.isArray(data)||(data.format??1)!==1)throw Error('Unsupported manifest');
        const root=p.slice(0,-10),order=new Map();
        if(data.tracks&&!Array.isArray(data.tracks))throw Error('Expected a track list');
        for(const item of data.tracks||[]){
          const t=typeof item==='string'?{file:item}:item;
          if(!clean(t?.file)||!files.has(root+t.file)||!scoreFile.test(t.file)){warn('Missing or invalid track in '+p);continue}
          order.set(root+t.file,{...metadata(t),order:order.size});
        }
        const cover=clean(data.cover)&&/\.(png|jpe?g|webp)$/i.test(data.cover)&&files.get(root+data.cover);
        if(data.cover&&(!cover||cover.size>4*1024*1024))warn('Cover unavailable in '+p);
        manifests.set(root,{...metadata(data),title:text(data.title),order,
          cover:cover&&cover.size<=4194304?await cover.dataURL?.():undefined});
      }catch(e){warn(p+' — '+e.message)}
    }
    for(const p of Array.from(files.keys()).filter(n=>scoreFile.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){
      try{
        const score=Project.parse((await files.get(p).text()).replace(/^\uFEFF/,''),Library);
        if(score.kind)throw Error('Use the instrument shelf for bundles');
        delete score.study; // an imported score cannot impersonate a built-in lesson
        let root=p.slice(0,p.lastIndexOf('/')+1),m=manifests.get(root);
        if(!m&&/Scores\/$/i.test(root)){root=root.slice(0,-7);m=manifests.get(root)}
        if(!m)m={};
        const folder=root.slice(0,-1)||'Loose tracks',title=m.title||folder.split('/').pop();
        const albumId=m.id||folder;
        if(!albums.has(root)){
          if(Array.from(albums.values()).some(a=>a.id===albumId))throw Error('Duplicate album id '+albumId);
          albums.set(root,{...metadata(m),id:albumId,title,folder,cover:m.cover,tracks:[]});
        }
        const t=m.order?.get(p)||{},id='music/'+encodeURIComponent(albumId)+'/'+encodeURIComponent(t.id||p.slice(root.length));
        if(ids.has(id))throw Error('Duplicate track id');
        ids.add(id);
        const meta={...metadata(m),...t};
        albums.get(root).tracks.push({...meta,id,albumId,album:title,folder,composer:meta.composer||'',title:score.name,file:p,score});
      }catch(e){warn(p+' — '+e.message)}
    }
    for(const a of albums.values())a.tracks.sort((a,b)=>(a.order??Infinity)-(b.order??Infinity));
    return {albums:[...albums.values()],warnings};
  }
  function profile(score,which,seed){
    const rules=score.profiles?.[which];
    if(!rules)return score;
    const p={...score,seed:rules.seed||(which==='canonical'?score.seed:seed)};
    let n=p.seed;
    for(const key of ['bpm','intensity','swing'])if(rules[key]){
      const [a,b]=rules[key];n=(Math.imul(n,1664525)+1013904223)>>>0;
      p[key]=a+(b-a)*n/4294967296;
    }
    return p;
  }
  function settings(s={}){
    const pick=(v,options)=>options.includes(v)?v:options[0];
    return {order:pick(s.order,['sequence','shuffle','weighted','related','calm','explore']),
      repeat:pick(s.repeat,['all','off','one','album']),transition:pick(s.transition,['blend','dip','cut','artist']),
      profile:pick(s.profile,['artist','canonical','living','unbound']),
      min:clamp(s.min,5,86400,360),max:clamp(s.max,5,86400,720),total:clamp(s.total,0,604800,3600),
      bars:Math.floor(clamp(s.bars,0,128,4)),fade:clamp(s.fade,0,30,6),artistDuration:!!s.artistDuration};
  }
  function playlist(obj){
    if(!obj||obj.format!==1||!text(obj.name)||!Array.isArray(obj.tracks)||obj.tracks.length>1024||
       !obj.tracks.every(id=>typeof id==='string'&&id.length>0&&id.length<4096))throw Error('Invalid OpenSynthRack playlist');
    return {format:1,name:text(obj.name),tracks:obj.tracks.slice(),settings:settings(obj.settings||{})};
  }
  function select(items,i,played,opt,progress=0,random=Math.random){
    const current=items[i];
    if(!current)return -1;
    if(opt.repeat==='one')return i;
    let candidates=items.map((_,j)=>j).filter(j=>opt.repeat!=='album'||items[j].albumId===current.albumId);
    if(opt.order==='sequence')return candidates.find(j=>j>i)??(opt.repeat==='off'?-1:candidates[0]);
    const fresh=candidates.filter(j=>!played.includes(j));
    if(fresh.length)candidates=fresh;
    else if(opt.repeat==='off')return -1;
    else{
      const recent=played.slice(-Math.min(4,candidates.length-1));
      candidates=candidates.filter(j=>!recent.includes(j));
      if(!candidates.length)return i;
    }
    const weights=candidates.map(j=>{
      const t=items[j],energy=t.energy??clamp((t.score.bpm-50)/120,0,1,.5);
      if(opt.order==='weighted')return t.weight??1;
      if(opt.order==='calm')return Math.exp(-7*Math.abs(energy-(1-progress)*.8));
      if(opt.order==='explore')return .05+(1+(t.tension??.5)*progress*4)/(1+Number(t.albumId===current.albumId)*4);
      if(opt.order!=='related')return 1;
      let distance=Math.abs(t.score.bpm-current.score.bpm)/40;
      for(const key of ['energy','density','brightness','tension','warmth'])distance+=Math.abs((t[key]??.5)-(current[key]??.5));
      if(t.key&&current.key&&t.key!==current.key)distance+=1;
      if(t.mode&&current.mode&&t.mode!==current.mode)distance+=.4;
      return Math.exp(-distance)*(1+(t.tags||[]).filter(k=>(current.tags||[]).includes(k)).length);
    });
    let roll=random()*weights.reduce((a,b)=>a+b,0);
    for(let j=0;j<candidates.length;j++)if((roll-=weights[j])<0)return candidates[j];
    return candidates[0];
  }
  return {scan,settings,playlist,select,profile,metadata,clean};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Collection;
