'use strict';
// Node authoring helper. Exports ordinary, validated OpenSynthRack racks.
const {loadEngine}=require('./opensynthrack.cjs');
const fs=require('node:fs'),path=require('node:path');
const {Library,Project}=loadEngine();
function midi(n){
  if(n===null||typeof n==='number')return n;
  if(Array.isArray(n))return n.map(midi);
  const m=/^([A-G])([#b]?)(-?\d+)$/.exec(n);
  if(!m)throw Error('Expected a note such as F#3 or Bb4, got '+n);
  return (+m[3]+1)*12+'C D EF G A B'.indexOf(m[1])+(m[2]==='#'?1:m[2]?-1:0);
}
function compose({name='New score',tempo=80,seed=1,master=.8}={}){
  const p={version:2,name,bpm:tempo,seed,master,shelves:[{id:'main',name:'Score'}],modules:[],cables:[],macros:[]};
  const types={preparedPiano:'piano',bowedString:'bowed',formantChoir:'choir'};
  const transformations=['original','invert','reverse','augment','diminish','fragment','ending','mutation','ornament','reharmonize'];
  function add(type,label,params={},inputs={},data={}){
    if(!Object.hasOwn(Library,type))throw Error('Unknown instrument '+type);
    const id='m'+(p.modules.length+1);
    p.modules.push({...data,id,type,name:label,shelf:p.shelves.at(-1).id,params});
    for(const [port,source] of Object.entries(inputs))p.cables.push([source,id+'.'+port]);
    return id;
  }
  function play(source,label,type,settings){
    const reader=add('player',label+' player',settings.player,{in:source});
    const sound=add(type,label,settings.params,{in:reader+'.notes'});
    add('output',label+' level',{level:settings.level??.52},{left:sound+'.out'});
    return sound;
  }
  function instrument(type,settings={}){
    type=types[type]||type;
    if(Library[type]?.ins.in!=='music'||Library[type]?.outs.out!=='audio')throw Error('Choose a music instrument, e.g. piano.');
    const label=settings.name||Library[type].name;
    return {
      play(phrase){
        if(this.source)throw Error('Use another instrument for a second part.');
        this.source=phrase;this.id=play(phrase,label,type,settings);return this;
      },
      respondTo(other,{transform=[],delay=[0,0],probability=1,after=true,shift=0}={}){
        if(!other.source)throw Error('Give the first voice a phrase before answering.');
        let source=other.source;
        const [lo,hi]=Array.isArray(delay)?delay:[delay,delay];
        source=add('respond',label+' answer',{chance:probability,wait:lo,jitter:hi-lo,after:+after},{in:source})+'.out';
        for(const op of transform){
          const style=transformations.indexOf(op);
          if(style<0)throw Error('Unknown transformation '+op);
          source=add('transform',op,{style},{in:source})+'.out';
        }
        if(shift)source=add('transform','Shift',{style:0,shift},{in:source})+'.out';
        return this.play(source);
      }
    };
  }
  return {
    add,instrument,
    shelf(name){p.shelves.push({id:'s'+p.shelves.length,name})},
    wire(from,to){p.cables.push([from,to])},
    pin(id,key,name){p.macros.push({id,key,name})},
    phrase(name,{notes,rhythm=[],velocity=[],hold=[],pause=0}){
      const steps=notes.map((note,j)=>[midi(note),rhythm[j]??1,velocity[j]??.8,hold[j]??.82]);
      return add('book',name,{pause},{},{pages:[{name,steps}]})+'.page';
    },
    project(){return Project.normalize(p,Library)},
    export(file){const score=this.project();fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});fs.writeFileSync(file,JSON.stringify(score,null,2)+'\n');return score}
  };
}
module.exports={compose};
