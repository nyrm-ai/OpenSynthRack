'use strict';
const fs=require('node:fs'),path=require('node:path');
const instrumentBank=require('./core/instrument-bank.js');
module.exports=function instruments(argv,env){
  const {Project,Library}=env,bank=instrumentBank(Project,Library);
  const args=[],options=Object.create(null);
  const fields=['tags','character','family','role','kind','out','seconds','phrase','shift','touch','bpm','seed','into','shelf','dir'];
  for(let i=0;i<argv.length;i++){
    const a=argv[i];
    if(!a.startsWith('--')){args.push(a);continue}
    if(a==='--compact'){options.compact=true;continue}
    const [key,...rest]=a.slice(2).split('=');
    if(!fields.includes(key))throw Error('Unknown instrument option '+a);
    const value=rest.length?rest.join('='):argv[++i];
    if(!value||value.startsWith('--'))throw Error('Expected a value for --'+key);
    options[key]=value;
  }
  const print=o=>console.log(JSON.stringify(o,null,options.compact?0:2));
  const read=file=>{
    const stat=fs.statSync(file);
    if(!stat.isFile()||stat.size>Project.limits.bytes)throw Error('Expected a file up to 20 MB.');
    return Project.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),Library);
  };
  const asVoice=f=>{
    const b=read(f);if(b.kind!=='subrack')throw Error('Expected a v2 instrument file.');return b;
  };
  const catalog=bank.stock.map(bundle=>({bundle}));
  const skipped=[];
  function scan(dir,base=''){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      const file=path.join(dir,entry.name),key=base+entry.name;
      if(entry.name.startsWith('.'))continue;
      if(entry.isDirectory())scan(file,key+'/');
      if(entry.isFile()&&/\.(opensynthrack|stillwell)\.instrument\.json$/i.test(key)){
        try{catalog.push({bundle:asVoice(file),source:key})}catch(e){skipped.push({source:key,error:e.message})}
      }
    }
  }
  if(options.dir)scan(options.dir);
  const [action='list',target]=args;
  if(['list','find'].includes(action)){
    const terms=[...args.slice(1),options.character,options.tags].filter(Boolean).join(' ');
    const items=[];
    for(const {bundle,source} of catalog){
      const t=bank.inspect(bundle);
      if(['family','role','kind'].some(k=>options[k]&&t[k].toLowerCase()!==options[k].toLowerCase()))continue;
      if(!bank.matches(bundle,terms))continue;
      const {id,name,kind,family,role,tags,range,cost,description,articulation}=t;
      items.push({id,name,kind,family,role,tags,range,cost,description,articulation,source});
    }
    return print({count:items.length,instruments:items,skipped});
  }
  if(!target||args.length>2)throw Error('Provide one instrument ID, name or sub-rack file.');
  const key=target.toLowerCase();
  const matches=catalog.filter(({bundle:b,source})=>[bank.inspect(b).id,b.name,source].some(s=>s?.toLowerCase()===key));
  if(matches.length>1)throw Error('Several sounds match. Use the full instrument file path.');
  const b=matches[0]?.bundle||(/\.json$/i.test(target)?asVoice(target):null);
  if(!b)throw Error('Unknown instrument. Run instruments list to see available IDs.');
  if(action==='inspect')return print({...bank.inspect(b),phrases:bank.phrases,graph:b});
  const save=(data,summary={})=>{
    if(!options.out)throw Error('Provide --out <file>.');
    fs.writeFileSync(options.out,data);
    print({ok:true,name:b.name,out:options.out,...summary});
  };
  if(action==='export')return save(Project.stringify(b,Library));
  if(action==='insert'){
    if(!options.into)throw Error('Provide --into <project> and --out <new project>.');
    const project=read(options.into);
    if(project.kind)throw Error('Insert requires a project as the destination.');
    const inserted=Project.insert(project,b,Library,options.shelf);
    const remap=Object.fromEntries(b.modules.map((m,i)=>[m.id,inserted[i].id]));
    const port=s=>{const [id,pin]=s.split('.');return remap[id]+'.'+pin};
    const {player,listen}=bank.inspect(b);
    return save(Project.stringify(project,Library),{remap,
      player:Object.fromEntries(Object.entries(player).map(([name,ports])=>[name,ports.map(port)])),listen:listen.map(port)});
  }
  if(!['new','audition'].includes(action))throw Error('Choose list, find, inspect, export, new, insert or audition.');
  const settings={phrase:options.phrase};
  for(const k of ['shift','touch','seed','bpm'])if(options[k]!==undefined)settings[k]=Number(options[k]);
  const p=bank.demo(b,settings);
  if(action==='new')return save(Project.stringify(p,Library));
  const seconds=Number(options.seconds||8);
  if(!options.out||!Number.isFinite(seconds)||seconds<.1||seconds>180)throw Error('Provide --out <file.wav> and 0.1 to 180 seconds.');
  const plan=env.prepareGraph(p,env.Speakers.resolve({mode:'stereo'},2));
  return save(Buffer.from(env.stereoPCM(plan,seconds,48000)),{seconds,sr:48000,channels:2});
};
