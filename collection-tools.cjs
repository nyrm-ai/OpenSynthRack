'use strict';
const fs=require('node:fs'),path=require('node:path'),collection=require('./core/collection.js');
function walk(folder,base=folder,level=0,out=[]){
  if(level>16||!fs.existsSync(folder))return out;
  for(const f of fs.readdirSync(folder,{withFileTypes:true})){
    if(f.name.startsWith('.')||f.isSymbolicLink())continue;
    const file=path.join(folder,f.name);
    if(f.isDirectory())walk(file,base,level+1,out);
    else if(f.isFile())out.push({path:path.relative(base,file).split(path.sep).join('/'),
      size:fs.statSync(file).size,text:()=>fs.readFileSync(file,'utf8')});
  }
  return out;
}
async function list(cmd,dir,env){
  const files=walk(dir);
  if(cmd==='playlists'){
    const playlists=[],warnings=[];
    for(const f of files.filter(f=>f.path.endsWith('.playlist.json'))){
      try{
        if(f.size>1000000)throw Error('Too large');
        playlists.push({...collection.playlist(JSON.parse(f.text())),file:f.path});
      }catch(e){warnings.push(f.path+' — '+e.message)}
    }
    return {playlists,warnings};
  }
  const {albums,warnings}=await collection.scan(files,env.Project,env.Library);
  const slim=({score,...t})=>({...t,bpm:score.bpm,seed:score.seed,profiles:Object.keys(score.profiles||{})});
  if(cmd==='albums')return {albums:albums.map(a=>({...a,tracks:a.tracks.map(slim)})),warnings};
  return {factory:env.factory.map(p=>p.name),examples:env.examples.map(s=>s.code),tracks:albums.flatMap(a=>a.tracks.map(slim)),warnings};
}
module.exports=list;
