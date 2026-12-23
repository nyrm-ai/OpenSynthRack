'use strict';
// Only plain validated scores enter the editor. Stored imports are local to this origin.
const MusicLibrary=(()=>{
  let records=[],installed=[],database,served=[],imports=[],volatile=[];
  const byId=new Map();
  let ready;
  const online=()=>location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
  function record(p,index){
    const a=albumTracks.get(p);
    const id=a?.id||(a?'local/'+a.title+'/'+a.number:p.study||'factory/'+p.name);
    return {id,index,score:p,title:p.name,album:a?.title||(p.study?'Examples':'Factory'),composer:'',albumId:a?.title||(p.study?'examples':'factory'),...a?.info};
  }
  function currentTrack(){
    const t=current>=0?records.find(t=>t.index===current):null;
    return t||{id:project.study||'project/'+project.name,score:project,title:project.name,album:'My projects',composer:''};
  }
  function update(){
    const selected=projects[current];
    const before=projects.filter(p=>!installed.includes(p));
    for(const p of installed)albumTracks.delete(p);
    installed=[];
    const offset=before.findIndex(p=>p.study);
    const seen=new Set(before.map(p=>albumTracks.get(p)?.info?.albumId).filter(Boolean));
    for(const albums of [volatile,imports,served])for(const a of albums){
      if(seen.has(a.id))continue;
      seen.add(a.id);
      a.tracks.forEach((info,j)=>{
        const p=info.score;
        installed.push(p);
        albumTracks.set(p,{title:a.title,number:String(j+1).padStart(2,'0'),id:info.id,info:{...info,art:a.cover,liner:a.description||a.notes,credits:a.credits}});
      });
    }
    projects=before.slice(0,offset).concat(installed,before.slice(offset));
    projects.forEach((p,i)=>{const s=Studies.byCode(p.study);if(s)s.position=i});
    current=projects.indexOf(selected);
    records=projects.map(record);
    byId.clear();for(const r of records)byId.set(r.id,r);
    if(project)projectHeader();
    document.dispatchEvent(new Event('osr-library'));
  }
  function transaction(mode,fn){
    return new Promise((resolve,reject)=>{
      const tx=database.transaction('albums',mode),store=tx.objectStore('albums'),req=fn(store);
      tx.oncomplete=()=>resolve(req?.result);tx.onabort=()=>reject(tx.error);
    });
  }
  async function load(replaced){
    if(!database)return;
    const data=await transaction('readonly',o=>o.getAll());
    const prior=new Map(imports.map(a=>[a.id,a]));
    imports=[];
    for(const album of data){
      if(prior.has(album.id)&&!replaced?.has(album.id)){imports.push(prior.get(album.id));continue}
      try{
        if(!Array.isArray(album.tracks)||!album.id)continue;
        for(const t of album.tracks)t.score=Project.normalize(t.score,Library);
        imports.push(album);
      }catch(e){notify('One stored album could not load. Import the original again.',true)}
    }
    update();
  }
  function image(path,data){
    const ext=path.toLowerCase().split('.').pop();
    return 'data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+data;
  }
  async function refresh(){
    if(!online())return [];
    const response=await fetch('/_music',{headers:{'X-OpenSynthRack':'library'},cache:'no-store'});
    if(!response.ok||!response.headers.get('content-type')?.startsWith('application/json'))return [];
    const data=await response.json(),entries=data.filter(f=>!f.error).map(f=>({...f,text:()=>f.text,dataURL:()=>image(f.path,f.art)}));
    const out=await Collection.scan(entries,Project,Library);
    served=out.albums.map(a=>served.find(x=>x.id===a.id&&JSON.stringify(x)===JSON.stringify(a))||a);update();
    return [...out.warnings,...data.filter(f=>f.error).map(f=>f.path+' — '+f.error)];
  }
  function asEntry(file,path){
    return {path:path.replace(/^Music\//i,''),size:file.size,text:()=>file.text(),dataURL:()=>new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onerror=()=>reject(reader.error);
      reader.onload=()=>resolve(image(path,reader.result.split(',')[1]));reader.readAsDataURL(file);
    })};
  }
  async function drop(transfer){
    const roots=Array.from(transfer.items,x=>x.webkitGetAsEntry?.()).filter(Boolean),files=[];
    async function visit(node,base){
      if(node.name.startsWith('.')||files.length>=1024||base.length>600)return;
      if(node.isFile){
        const f=await new Promise((ok,no)=>node.file(ok,no));files.push(asEntry(f,base+node.name));return;
      }
      const reader=node.createReader();
      for(;;){
        const batch=await new Promise((ok,no)=>reader.readEntries(ok,no));
        if(!batch.length)break;
        for(const child of batch)await visit(child,base+node.name+'/');
      }
    }
    for(const root of roots)await visit(root,'');
    return collect(files);
  }
  async function collect(entries){
    const result=await Collection.scan(entries,Project,Library);
    if(!result.albums.length)throw Error(result.warnings[0]||'Choose a folder containing .opensynthrack.json scores.');
    await ready;
    const ids=new Set(result.albums.map(a=>a.id));
    if([...imports,...volatile,...served].some(a=>ids.has(a.id))&&!confirm('Replace albums with matching IDs in this browser? Files on disk stay unchanged.'))return null;
    try{
      await transaction('readwrite',o=>{for(const a of result.albums)o.put(a)});
      volatile=volatile.filter(a=>!ids.has(a.id));
      await load(ids);
    }catch(e){
      result.warnings.push(e.message);
      volatile=[...result.albums,...volatile.filter(a=>!ids.has(a.id))];
      result.warnings.push('Browser storage unavailable. This import will last for this tab only.');update();
    }
    return result;
  }
  async function remove(id){
    if(database)await transaction('readwrite',o=>o.delete(id));
    volatile=volatile.filter(a=>a.id!==id);imports=imports.filter(a=>a.id!==id);update();
  }
  async function hydrate(){
    update();
    try{
      database=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('OpenSynthRack-library',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('albums',{keyPath:'id'});
        req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      });
      await load();
    }catch(e){notify('Stored music could not be loaded. '+e.message,true)}
    try{
      const warnings=await refresh();
      if(warnings.length)notify(warnings[0],true);
    }catch{notify('Local music folder unavailable. Use Listen to import directly.')}
  }
  function init(){return ready??=hydrate()}
  return {init,update,refresh,collect,drop,remove,asEntry,currentTrack,online,byId,
    get records(){return records},get editable(){return [...volatile,...imports]}};
})();
