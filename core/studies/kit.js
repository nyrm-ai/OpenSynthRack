'use strict';
// Every example is a normal editable Project. Lesson text is curated locally,
// keyed by a short stable identifier which also survives a named project save.
const StudyKit=(()=>{
  const groups=[
    [1,8,'Percussion'],[9,16,'Polyphony'],[17,22,'Mixing mixers'],
    [23,35,'Single effects'],[36,43,'Signal chains'],[44,51,'Space & texture'],
    [52,59,'v3 Studio'],[60,67,'Composition']
  ];
  function build(lib,authors,opts={}){
    const prefix=opts.prefix||'x',max=opts.max||67,requireModule=!!opts.requireModule;
    const list=[],seen=new Set();
    let p=null,n,code,shelfId;
    const expect=(test,reason)=>{if(!test)throw Error((code||'Study')+' · '+reason)};
    const text=s=>typeof s==='string'&&!!s.trim();
    function start(index,title,bpm=96,swing=0,master=.72){
      expect(!p,'Finish the previous study first');
      n=index;code=prefix+String(n).padStart(2,'0');
      expect(Number.isInteger(n)&&n>0&&n<=max&&!seen.has(code)&&text(title),'Invalid number or title');
      seen.add(code);shelfId=null;
      p={version:2,name:code+' · '+title,study:code,description:'',seed:(prefix==='y'?91237:52137)+7919*n,bpm,swing,master,
        intensity:.5,shelves:[],modules:[],cables:[],macros:[]};
      return p;
    }
    function shelf(name){
      shelfId='s'+(p.shelves.length+1);p.shelves.push({id:shelfId,name});return shelfId;
    }
    function add(id,type,name,params={},inputs={},extra={}){
      expect(lib[type],'Missing module type '+type);
      if(!shelfId)shelf('Main');
      const m={id,type,name,shelf:shelfId,params:{...params},...extra};
      p.modules.push(m);
      for(const [key,source] of Object.entries(inputs))p.cables.push([source,id+'.'+key]);
      return m;
    }
    function line(id,name,clock,score,gate=.6,extraInputs={},fill=0){
      expect(score.length&&score.length<=16,'Use 1–16 notes');
      const steps=Array(16).fill(null),chance=Array(16).fill(1),accents=Array(16).fill(1);
      score.forEach((x,i)=>{
        if(Array.isArray(x))[steps[i],chance[i]=1,accents[i]=1]=x;
        else steps[i]=x;
      });
      return add(id,'seq',name,{length:score.length,gate,fill},{clock,...extraInputs},{steps,chance,accents});
    }
    function macro(id,key,name){p.macros.push({id,key,name})}
    function finish(lesson){
      const {listen,why,term,wire,try:trial,module:modType}=lesson;
      expect([listen,why,...term,wire[2],trial[3]].every(text),'Missing lesson text');
      expect(p.cables.some(([s,d])=>s===wire[0]&&d===wire[1]),'Trace target missing '+wire.slice(0,2));
      p.description=listen;
      const project=Project.normalize(p,lib);
      if(requireModule){
        expect(modType&&lib[modType],'Missing module type tag for basic demo');
        expect(project.modules.some(m=>m.type===modType),'Demo does not include module '+modType);
      }
      const [id,key,to]=trial,m=project.modules.find(x=>x.id===id);
      expect(m&&m.name,'Missing experiment module '+id);
      const knob=lib[m.type].knobs[key];
      if(key==='bypass')expect(to===true&&!m.bypass,'Invalid bypass test');
      else{
        expect(knob&&m.params[key]!==to,'No audible parameter change for '+id+'.'+key);
        const probe=structuredClone(project);
        probe.modules.find(x=>x.id===id).params[key]=to;
        Project.normalize(probe,lib);
      }
      const topic=prefix==='y'?'Module basics':groups.find(([lo,hi])=>n>=lo&&n<=hi)[2];
      list.push({code,kind:prefix==='y'?'basic':'example',module:modType||null,topic,project,listen,why,term,wire,trial});p=null;
    }
    const kit={lib,start,shelf,add,line,macro,finish};
    for(const author of authors){author(kit);expect(!p,'Unfinished example')}
    return list.sort((a,b)=>a.code.localeCompare(b.code));
  }
  function buildBasics(lib,authors){
    return build(lib,authors,{prefix:'y',max:99,requireModule:true});
  }
  return {groups,build,buildBasics};
})();
