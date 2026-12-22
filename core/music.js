// Music cables carry a borrowed phrase for one sample. Retaining consumers copy
// it into fixed storage. Times are quarter-note beats, pitches are MIDI floats.
function musicModules(){
  'use strict';
  const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const rand=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pct=(name,v)=>[name,0,1,.01,v,'%'];
  const shift=['Shift',-36,36,1,0,'st'];
  const cv='cv',gate='gate',M='music';
  const line={in:M},out={out:M};
  const hints={
    'Page number':'Choose the tune that starts on the next pass. The list wraps around.',
    'Rest after':'Leave this many beats before the next page. Try four for a full bar of space.',
    Shift:'Move the entire line up or down. Twelve keys make one octave.',
    Speed:'Two plays twice as fast. Half speed stretches each note to double its length.',
    Hold:'Turn down for short, separate notes. The next step still starts on time.',
    Change:'Try Invert to turn a rise into a fall, or Reverse to start at the far end.',
    'Opening steps':'In Opening mode, keep only this many steps, counting rests too.',
    Pages:'Set how many pages to visit. In Musical memory, changing this clears the collection.',
    Order:'Cycle goes in order. Walk chooses a neighboring page each time.',
    Bars:'Count groups of four beats before moving on. A Clock cable takes over the timing.',
    'Collect bars':'Set zero for complete pages. For individual notes, collect up to eight bars at once.',
    'Pages ago':'Zero calls the latest page. One reaches back to the page before it.',
    Keep:'Choose which ideas survive. Most heard favors the tune with the most visits.',
    'Minimum age':'Skip pages heard more recently than this many seconds ago.',
    'Forget after':'Ignore pages older than this many seconds. Zero keeps them available.',
    Wait:'Count this many beats before playing the saved idea.',
    Which:'Keep the first page forever or update it as each new one arrives.',
    Chance:'Turn up for more frequent changes. Zero leaves the choice to any connected control.',
    Size:'Count the largest number of keys a changed note can jump.',
    Fade:'Allow more seconds before a repeated page feels new again.',
    'Starting level':'Set the signal for a tune that has never appeared before.',
    'Listen for':'Choose the part of a phrase that cues the next instrument.',
    Beats:'Count beats for one note, a long hold or the pause after a phrase.',
    Delay:'Leave this many beats of space before the answer.',
    From:'Begin counting at the opening or the end. A Cue cable sets its own starting time.',
    'Extra wait':'Allow up to this many extra beats of unpredictable hesitation.',
    Turns:'Take turns, favor one voice, or hear both answers together.',
    'Favor first':'In Weighted mode, raise the chance of the first voice taking a turn.',
    Role:'Try Contradict to move the opposite way, or Complete to steal the ending.',
    Home:'Pick the note the other pitches gather around.',
    Scale:'Choose a family of notes. Try Phrygian for a close, uneasy second note.',
    Wander:'Turn up for more jumps out of the written chord order.',
    Spread:'Lift every second chord tone to open space in the middle.',
    Travel:'Limit how many keys a voice can move at each change. Zero freezes its pitch.',
    'Common notes':'Keep a shared note at the same height when the next chord arrives.',
    Crossing:'Keep the voices ordered from low to high, or allow them to pass each other.',
    'Other key':'Move the borrowed scale by this many keys from home.',
    Recipe:'Choose the pool of restful and tense notes. My intervals lets you edit both.',
    Friction:'Raise the chance of each note moving to a tense interval.',
    Ending:'Settle the last note, leave it hanging or turn sharply away from home.',
    'Time scale':'Two makes movements twice as long. Half makes them pass twice as fast.',
    Intensity:'Increase how strongly the main Intensity slider lifts or lowers movement levels.',
    'Ease in':'Take this many beats to reach the next set of levels.'
  };
  function spec(name,about,patch,ins,outs,knobs,create,extra={}){
    return {name,about,patch,category:'Composition',ins,outs,knobs,create,...extra,
      tips:Object.fromEntries(Object.entries(knobs).map(([k,v])=>[k,hints[v[0]]||about]))};
  }
  function pool(n=64){
    return {name:'Live',span:0,size:0,steps:Array.from({length:n},()=>({
      count:0,notes:new Float64Array(6),beats:1,vel:.8,hold:.8
    }))};
  }
  function copyStep(d,s){
    d.count=s.count;d.beats=s.beats;d.vel=s.vel;d.hold=s.hold;
    for(let k=0;k<s.count;k++)d.notes[k]=s.notes[k];
  }
  function copy(d,s){
    d.size=s.size;d.name=s.name;d.span=s.span;
    for(let j=0;j<s.size;j++)copyStep(d.steps[j],s.steps[j]);
    return d;
  }
  function hash(q){
    let h=17;
    for(let j=0;j<q.size;j++){
      const s=q.steps[j];h=Math.imul(h,31)+Math.round(96*s.beats);
      for(let k=0;k<s.count;k++)h=Math.imul(h,31)+Math.round(100*s.notes[k]);
    }
    return h>>>0;
  }
  const scales=[[0,2,3,5,7,8,10],[0,2,4,5,7,9,11],[0,2,3,5,7,9,10],[0,1,3,5,7,8,10],
    [0,2,4,6,7,9,11],[0,2,4,5,7,9,10],[0,1,3,5,6,8,10],[0,2,3,5,7,8,11],[0,3,5,7,10],[0,2,4,6,8,10]];
  function fit(note,root,scale){
    let best=note,dist=Infinity;
    for(let k=0;k<scale.length;k++){
      const base=root+scale[k],x=base+12*Math.round((note-base)/12);
      if(Math.abs(x-note)<dist){best=x;dist=Math.abs(x-note)}
    }
    return best;
  }
  const modes=['Minor','Major','Dorian','Phrygian','Lydian','Mixolydian','Locrian','Harmonic minor','Pentatonic','Whole tone','My scale'];
  const tune={root:['Home',24,84,1,60,'note'],mode:['Scale',modes,0]};
  const defaultBook=[
    {name:'Knock',steps:[[60,1],[67,.5],[63,.5],[62,1],[null,1]]},
    {name:'Open',steps:[[[55,62,70],1.5],[65,.5],[63,2]]},
    {name:'Hush',steps:[[72,.5],[70,.5],[67,1],[null,2]]}
  ];
  // @only book
  function normalizeBook(raw){
    const num=(v,lo,hi)=>{if(!Number.isFinite(v)||v<lo||v>hi)throw Error('Check pitch (0–127), beats (1/64–64), strength and hold (0–1).');return v};
    if(!Array.isArray(raw)||!raw.length||raw.length>32)throw Error('Use 1–32 named phrases.');
    return raw.map(q=>{
      if(!q||typeof q.name!=='string'||!q.name.trim()||q.name.length>64||!Array.isArray(q.steps)||!q.steps.length||q.steps.length>64)throw Error('Give each phrase a name and 1–64 steps.');
      return {name:q.name,steps:q.steps.map(row=>{
        if(!Array.isArray(row)||row.length<2||row.length>4)throw Error('Use [note, beats, strength, hold] for each step.');
        const [n,b,v=.8,h=.85]=row;
        const notes=Array.isArray(n)?n:n===null?[]:[n];
        if(notes.length>6)throw Error('Use at most six notes together.');
        return [notes.map(x=>num(x,0,127)),num(b,1/64,64),num(v,0,1),num(h,.01,1)];
      })};
    });
  }
  function buildBook(raw){
    return raw.map(q=>{
      const r=pool(q.steps.length);r.name=q.name;r.size=q.steps.length;
      for(let j=0;j<r.size;j++){
        const [notes,beats,vel,hold]=q.steps[j],s=r.steps[j];
        s.count=notes.length;s.notes.set(notes);s.beats=beats;s.vel=vel;s.hold=hold;r.span+=beats;
      }
      return r;
    });
  }
  // @only transform variation relation center borrow tension leading cadence
  const relationShift=[0,7,1,12,0,-12,0,0,5],relationMode=[0,0,1,5,6,3,2,0,4];
  const open=[0,4,7],rough=[1,6,11],bare=[1,6],endings=[[0,7],[2,5],bare];
  function rewrite(kind){
    return (sr,seed)=>{
      const q=pool(),draw=rand(seed),last=new Float64Array(6),used=new Uint8Array(6);
      const chord=kind==='center'?pool(1):null;
      let previous=0;
      return (i,p,o,c,m)=>{
        o.out=0;
        const root=(p.root??60)+12*(i.key||0);
        if(kind==='center'){
          const scale=scales[p.mode]||m.scale;
          o.home=(root-60)/12;o.third=(root-60+(scale[2]??scale[1]??scale[0]))/12;
          o.chord=0;
          if(i.in){
            const s=chord.steps[0];
            chord.name=i.in.name;chord.size=1;chord.span=s.beats=i.in.span;
            s.count=Math.min(3,Math.ceil(scale.length/2));
            for(let k=0;k<s.count;k++)s.notes[k]=clip(root+scale[2*k],0,127);
            o.chord=chord;
          }
        }
        if(!i.in)return;
        const src=i.in;
        let mode=p.style||0,offset=p.shift||0,scale=scales[p.mode]||m.scale||scales[0];
        if(kind==='relation'){
          if(mode===7&&i.busy)return;
          offset+=relationShift[mode];
          mode=relationMode[mode];
        }
        let final=src.size-1;while(final>0&&!src.steps[final].count)final--;
        const size=src.size,from=mode===6?Math.max(0,size-3):0;
        const end=mode===5?Math.min(size,p.take||2):size;
        let pivot=60;
        for(let j=0;j<size;j++)if(src.steps[j].count){pivot=src.steps[j].notes[0];break}
        q.size=0;q.span=0;q.name=src.name;
        const rub=clip((p.amount||0)+(i.push||0));
        let tense=0,total=0;
        const borrowed=kind==='borrow'&&draw()<rub;
        for(let j=from;j<end&&q.size<64;j++){
          const s=q.steps[q.size++];copyStep(s,src.steps[mode===2?size-1-j:j]);
          s.beats=clip(s.beats*(mode===3?2:mode===4?.5:1),1/64,128);
          // Match common tones first, then let the nearest free voice move.
          if(kind==='leading'&&previous){
            used.fill(0);
            for(let pass=0;pass<2;pass++)for(let k=0;k<Math.min(previous,s.count);k++){
              if(used[k]===2)continue;
              let best=-1,distance=Infinity;
              for(let a=0;a<s.count;a++)if(!used[a]){
                const delta=Math.abs((s.notes[a]+offset-last[k])-12*Math.round((s.notes[a]+offset-last[k])/12));
                if(delta<distance){best=a;distance=delta}
              }
              if(best<0||(!pass&&(!p.preserve||distance>.001)))continue;
              const n=s.notes[best];s.notes[best]=s.notes[k];s.notes[k]=n;used[k]=2;
            }
          }
          for(let k=0;k<s.count;k++){
            let n=s.notes[k]+offset;
            if(mode===1)n=2*pivot-s.notes[k]+offset;
            if(mode===7&&draw()<.5)n+=draw()<.5?-2:2;
            if(mode===9||kind==='center')n=fit(n,root,scale);
            if(kind==='variation'&&draw()<rub)n+=Math.round((2*draw()-1)*p.range);
            if(borrowed)n=fit(n,root+p.other,scales[p.mode]);
            if(kind==='leading'&&k<previous){
              const drift=12*Math.round((last[k]-n)/12);
              n+=drift;if(p.preserve&&Math.abs(n-last[k])<.51)n=last[k];
              n=clip(n,last[k]-p.travel,last[k]+p.travel);
            }
            if(kind==='tension'){
              const stable=fit(n,root,p.color===2?m.intervals[0]:p.color?scales[0]:open);
              const unsettled=fit(n,root,p.color===2?m.intervals[1]:p.color?rough:bare);
              if(Math.abs(n-unsettled)<Math.abs(n-stable))tense++;
              total++;n=draw()<rub?unsettled:stable;
            }
            if(kind==='cadence'&&j===final)n=fit(n,root,endings[p.styleEnd]);
            s.notes[k]=clip(n,0,127);last[k]=s.notes[k];
          }
          if(kind==='leading'&&s.count){
            previous=s.count;
            if(!p.cross)for(let k=1;k<s.count;k++){
              const value=s.notes[k];let a=k;
              while(a>0&&s.notes[a-1]>value){s.notes[a]=last[a]=s.notes[a-1];a--}
              s.notes[a]=last[a]=value;
            }
          }
          q.span+=s.beats;
          if(mode===8&&s.count&&s.beats>=.125&&q.size+end-j<=64){
            const t=q.steps[q.size++];copyStep(t,s);s.beats*=.25;t.beats*=.75;
            s.notes[0]=clip(s.notes[0]+2,0,127);s.vel*=.6;
          }
        }
        if(kind==='tension'){o.level=rub;o.heard=total?tense/total:0}
        o.out=q;
      };
    };
  }
  // @only shared
  return {
    // @only book
    book:spec('Phrasebook','Write a little tune or chord and let it repeat. Each page can tell a different story.',
      'Connect Page to Phrase player. Turn Page number or plug in a Phrase selector.',{trigger:gate,choose:cv},{page:M,start:gate},
      {page:['Page number',1,32,1,1],pause:['Rest after',0,64,.125,0,'beats']},(sr,seed,m)=>{
        const pages=buildBook(m.pages);let next=-1,was=false;
        return (i,p,o,c)=>{
          o.page=0;o.start=0;
          if(next<0)next=c.beat;
          if(c.connected.trigger?i.trigger&&!was:c.beat>=next){
            c.step=(p.page-1+Math.round(clip(i.choose)*31))%pages.length;
            o.page=pages[c.step];o.start=1;
            next=(c.connected.trigger?c.beat:next)+o.page.span+p.pause;
          }
          was=i.trigger;
        };
      },{fields:{pages:[defaultBook,normalizeBook]}}),
    // @only player
    player:spec('Phrase player','Hear one step at a time. Lengthen a note, shift the tune up or slow the whole phrase down.',
      'Page into In, Notes to a piano. Pitch and Gate also play older instruments.',line,{notes:M,pitch:cv,gate,accent:cv,done:gate},
      {shift,speed:['Speed',.125,4,.125,1],touch:pct('Hold',1)},()=>{
        const q=pool(),note=pool(1),s=note.steps[0];note.size=1;
        let j=0,next=0,off=-1,playing=false,pitch=0,accent=0;
        return (i,p,o,c)=>{
          o.done=0;o.notes=0;
          if(playing&&j>=q.size&&c.beat>=next-1e-8){o.done=1;playing=false}
          if(i.in){copy(q,i.in);j=0;next=c.beat;playing=true}
          if(playing&&c.beat>=next-1e-8){
            c.step=j;copyStep(s,q.steps[j++]);note.name=q.name;
            s.beats/=p.speed;s.hold*=p.touch;note.span=s.beats;
            for(let k=0;k<s.count;k++)s.notes[k]=clip(s.notes[k]+p.shift,0,127);
            if(s.count){o.notes=note;pitch=(s.notes[0]-60)/12;accent=s.vel}
            off=s.count?next+s.beats*Math.min(.998,s.hold):-1;next+=s.beats;
          }
          o.pitch=pitch;o.accent=accent;o.gate=+(c.beat<off);
        };
      }),
    // @only transform
    transform:spec('Phrase transformer','Turn the tune upside down, run it backward or borrow just its opening.',
      'Place between Phrasebook and Phrase player. Compare a copy on a second instrument.',line,out,
      {style:['Change',['Original','Invert','Reverse','Double time span','Half time span','Opening','Ending','Mutate','Grace notes','Fit to minor'],1],shift,take:['Opening steps',1,64,1,2]},rewrite('transform')),
    // @only selector
    selector:spec('Phrase selector','Turn pages in order or surprise yourself. The same seed repeats the choices.',
      'Connect Choose to Phrasebook Choose. Match Pages to your book.',{clock:gate,novelty:cv},{choose:cv},
      {pages:['Pages',1,32,1,3],style:['Order',['Cycle','Random','Avoid repeats','Walk'],0],bars:['Bars',1,256,1,1]},(sr,seed)=>{
        const draw=rand(seed);let was=false,last=-1,j=-1;
        return (i,p,o,c)=>{
          const n=p.pages,b=Math.floor(c.bar/p.bars);
          if(c.connected.clock?i.clock&&!was:b!==last){
            const style=i.novelty>.6?2:p.style;
            j=(j<0?0:style===0?j+1:style===1?Math.floor(draw()*n):style===2?j+1+Math.floor(draw()*(n-1)):j+(draw()<.5?1:n-1))%n;
            c.step=j;last=b;
          }
          was=i.clock;o.choose=Math.max(j,0)/31;
        };
      }),
    // @only memory
    memory:spec('Musical memory','Keep a small collection of tunes. Pick an older one to hear how the music has changed.',
      'Store marks a section, Read calls a page back. Set Collect bars above zero for individual notes from a player. Use zero for whole pages.',
      {in:M,store:gate,read:gate},{out:M,full:cv},
      {bars:['Collect bars',0,8,1,0],capacity:['Pages',1,32,1,8],back:['Pages ago',0,31,1,1],policy:['Keep',['Recent','First','Most heard','First per section'],0],age:['Minimum age',0,3600,.5,0,'s'],forget:['Forget after',0,7200,.5,0,'s']},()=>{
        const bank=Array.from({length:32},()=>pool()),times=new Float64Array(32),ids=new Uint32Array(32),hits=new Uint32Array(32);
        let count=0,head=0,held=pool(),store=false,read=false,armed=true,limit=0;
        const window=pool();let start=-1;
        return (i,p,o,c)=>{
          o.out=0;
          if(!c.pages){c.pages=bank;c.times=times}
          if(limit!==p.capacity){
            if(limit){count=head=0;ids.fill(0);hits.fill(0);for(let k=0;k<32;k++)bank[k].size=0}
            limit=p.capacity;
          }
          // Collect timed player/bridge notes in bar windows. Zero keeps whole incoming pages.
          let arrived=i.in;
          if(p.bars){
            arrived=0;
            if(start>=0&&c.beat>=start+4*p.bars-1e-8){
              if(window.size){
                window.span=4*p.bars;window.steps[window.size-1].beats=Math.max(1/64,window.span-window.steps[window.size-1].beats);
                arrived=copy(held,window);window.size=0;
              }
              start=-1;
            }
            if(i.in&&window.size<64){
              if(start<0)start=c.beat;
              const at=c.beat-start;
              if(window.size){
                const last=window.steps[window.size-1];last.beats=clip(at-last.beats,1/64,64);
              }
              const s=window.steps[window.size++];copyStep(s,i.in.steps[0]);s.beats=at;
            }
          }else if(i.in)copy(held,i.in);
          if(i.store&&!store)armed=true;
          const keep=p.policy===3?armed&&arrived:c.connected.store?i.store&&!store:arrived;
          if(held.size&&keep&&!(p.policy===1&&count)){
            armed=false;
            const id=hash(held);
            let slot=head%p.capacity;
            if(p.policy===2)for(let j=0;j<count;j++)if(ids[j]===id){slot=j;break}
            if(!hits[slot]||ids[slot]!==id||p.policy!==2){hits[slot]=0;head=(head+1)%p.capacity;count=Math.min(count+1,p.capacity)}
            copy(bank[slot],held);ids[slot]=id;hits[slot]++;times[slot]=c.frame;c.step=slot;
          }
          if(c.connected.read?i.read&&!read:arrived){
            let best=-1,skip=Math.min(count-1,p.back);
            for(let j=0;j<count;j++){
              const k=(head+31*p.capacity-1-j)%p.capacity;
              const age=(c.frame-times[k])/c.sr;
              if(!bank[k].size||age<p.age||(p.forget&&age>p.forget))continue;
              if(p.policy===2){if(best<0||hits[k]>hits[best])best=k}
              else if(skip--<=0){best=k;break}
            }
            if(best>=0)o.out=bank[best];
          }
          store=i.store;read=i.read;o.full=count/p.capacity;
        };
      }),
    // @only recall
    recall:spec('Recall','Bring back the first or latest idea after a wait. Make the wait minutes long for a distant echo.',
      'Send a page from Memory to In. Connect Out to a second player.',{in:M,cue:gate},out,
      {wait:['Wait',0,3600,.125,1,'beats'],keep:['Which',['First','Latest'],0],shift},()=>{
        const q=pool(),r=pool();let next=-1,was=false;
        return (i,p,o,c)=>{
          o.out=0;
          if(i.in&&(!q.size||p.keep))copy(q,i.in);
          if(q.size&&next<0&&(c.connected.cue?i.cue&&!was:i.in))next=c.beat+p.wait;
          if(next>=0&&c.beat>=next){
            copy(r,q);for(let j=0;j<r.size;j++)for(let k=0;k<r.steps[j].count;k++)r.steps[j].notes[k]=clip(r.steps[j].notes[k]+p.shift,0,127);
            o.out=r;next=-1;
          }
          was=i.cue;
        };
      }),
    // @only variation
    variation:spec('Variation','Nudge some notes away from the original. Raise Size for wilder leaps.',
      'Feed a remembered page to In and send Out to a player.',{in:M,push:cv},out,{amount:pct('Chance',.4),range:['Size',1,12,1,3]},rewrite('variation')),
    // @only familiarity
    familiarity:spec('Familiarity','Notice a tune returning. Repeats close together make a stronger signal.',
      'Connect Out to the brightness of a filter. Frequency tells you how much of the recent collection matches this tune.',line,{out:cv,again:gate,frequency:cv},
      {fade:['Fade',.1,1800,.1,30,'s'],bias:pct('Starting level',.1)},sr=>{
        const ids=new Uint32Array(32),times=new Float64Array(32);let j=0,n=0,start=-1;
        return(i,p,o,c)=>{
          o.again=0;
          if(i.in){
            const h=hash(i.in);start=-1;let matches=0;
            for(let k=0;k<n;k++)if(ids[k]===h){start=Math.max(start,times[k]);matches++}
            o.frequency=n?matches/n:0;
            o.again=+(start>=0);ids[j]=h;times[j]=c.frame;j=(j+1)%32;n=Math.min(32,n+1);
          }
          o.out=start<0?p.bias:clip(p.bias+(1-p.bias)*(1-(c.frame-start)/(p.fade*sr)));
        };
      }),
    // @only listener
    listener:spec('Phrase listener','Notice a beginning, a long note or a silence and use it to cue another sound.',
      'Send a whole page to In. Connect Cue to a drum or responder.',line,{cue:gate,busy:gate},
      {when:['Listen for',['Beginning','Ending','Silence','Long note'],1],wait:['Beats',.125,16,.125,1]},()=>{
        let end=-1,cue=-1;
        return(i,p,o,c)=>{
          o.cue=+(cue>=0&&c.beat>=cue-1e-8);if(o.cue)cue=-1;
          if(i.in){
            end=c.beat+i.in.span;
            if(p.when===0)o.cue=1;
            if(p.when===1)cue=end;
            if(p.when===2)cue=end+p.wait;
            if(p.when===3){
              let t=c.beat;
              for(let j=0;j<i.in.size;j++){
                const s=i.in.steps[j];
                if(s.count&&s.beats*s.hold>=p.wait){cue=t+p.wait;break}
                t+=s.beats;
              }
            }
          }
          o.busy=+(c.beat<end);
        };
      }),
    // @only respond
    respond:spec('Responder','Wait for an opening before replying. Lower Chance to leave some questions hanging.',
      'Send the question to In, then Out to a player. A Cue cable chooses when to reply.',
      {in:M,cue:gate,urge:cv},out,{wait:['Delay',0,64,.125,.5,'beats'],chance:pct('Chance',1),after:['From',['Start','End'],1],jitter:['Extra wait',0,8,.125,0]},(sr,seed)=>{
        const draw=rand(seed),held=pool(),queue=Array.from({length:8},()=>pool()),times=new Float64Array(8).fill(-1);
        let was=false;
        return(i,p,o,c)=>{
          o.out=0;
          const cue=c.connected.cue?i.cue&&!was:i.in;
          if(i.in&&(!cue||!held.size||!c.connected.cue))copy(held,i.in);
          if(cue&&held.size&&draw()<clip(p.chance+i.urge)){
            for(let j=0;j<8;j++)if(times[j]<0){
              times[j]=c.beat+(p.after&&!c.connected.cue?held.span:0)+p.wait+p.jitter*draw();
              copy(queue[j],held);break;
            }
          }
          if(i.in&&c.connected.cue&&cue)copy(held,i.in);
          for(let j=0;j<8;j++)if(times[j]>=0&&c.beat>=times[j]-1e-8){o.out=queue[j];times[j]=-1;break}
          was=i.cue;
        };
      }),
    // @only turns
    turns:spec('Turn manager','Let two voices take turns, sometimes together. Listen for the space between entrances.',
      'Send A and B to separate players. Busy can tell another instrument to wait.',{in:M,busy:gate},{a:M,b:M},
      {mode:['Turns',['Alternate','Weighted','Together','First only','Second only'],0],chance:pct('Favor first',.5)},(sr,seed)=>{
        const draw=rand(seed);let side=0;
        return(i,p,o)=>{
          o.a=o.b=0;
          if(i.in&&!i.busy){
            const a=p.mode===0?!side:p.mode===1?draw()<p.chance:p.mode!==4;
            if(a)o.a=i.in;if(!a||p.mode===2)o.b=i.in;side=1-side;
          }
        };
      }),
    // @only relation
    relation:spec('Relationship','Make another voice agree with the tune, contradict its direction or steal a fragment.',
      'Split a page between a player and this box. Send Out to another player. Avoid listens to Busy.',{in:M,busy:gate},out,
      {style:['Role',['Imitate','Harmonize','Contradict','Interrupt','Complete','Shadow','Echo backward','Avoid','Lead'],1],shift},rewrite('relation')),
    // @only center
    center:spec('Harmonic center','Pull nearby notes into a chosen scale. Use different home notes on two copies for competing keys.',
      'Feed a tune to In. Key moves the home note. Chord gives a player the first, third and fifth scale notes together. My scale accepts fractional semitones.',{in:M,key:cv},{out:M,chord:M,home:cv,third:cv},tune,rewrite('center'),
      {fields:{scale:[[0,2,3,5,7,8,10],values=>{
        if(!Array.isArray(values)||values.length<1||values.length>48||!values.every(v=>Number.isFinite(v)&&v>=0&&v<12))throw Error('Use 1 to 48 scale positions from 0 up to but excluding 12 semitones.');
        return [...values];
      }]}}),
    // @only progress
    progress:spec('Progression','Walk through a set of chords. Wander occasionally jumps to a different destination.',
      'Connect Chord to a player or Key to Harmonic center. Clock advances one chord.',
      {clock:gate,push:cv},{chord:M,key:cv,change:gate},
      {bars:['Bars',1,128,1,2],root:tune.root,wander:pct('Wander',0),width:['Spread',0,12,1,0]},(sr,seed)=>{
        const q=pool(1),s=q.steps[0],draw=rand(seed);q.size=1;q.name='Progression';
        let j=-1,b=-1,was=false;
        return(i,p,o,c,m)=>{
          const t=Math.floor(c.bar/p.bars);
          o.chord=0;o.change=0;
          if(c.connected.clock?i.clock&&!was:t!==b){
            const rows=m.chords;
            j=j>=0&&draw()<clip(p.wander+i.push)?Math.floor(draw()*rows.length):(j+1)%rows.length;
            b=t;c.step=j;
            const notes=rows[j];s.count=notes.length;
            for(let k=0;k<s.count;k++)s.notes[k]=clip(notes[k]+p.root+(k%2?p.width:0),0,127);
            s.beats=q.span=4*p.bars;o.chord=q;o.change=1;
          }
          o.key=(s.notes[0]-60)/12;was=i.clock;
        };
      },{fields:{chords:[[[0,3,7,14],[-5,-2,2,10],[-2,2,5,9],[3,7,10,14]],rows=>{
        if(!Array.isArray(rows)||!rows.length||rows.length>64||!rows.every(r=>Array.isArray(r)&&r.length&&r.length<=6&&r.every(v=>Number.isFinite(v)&&Math.abs(v)<=48)))throw Error('Use 1–64 chords of 1–6 intervals within four octaves.');
        return rows.map(r=>r.slice());
      }]}}),
    // @only leading
    leading:spec('Voice leading','Keep each chord tone close to its last pitch. Small steps let one note move while its neighbors stay.',
      'Place between Progression and a player. Lower Travel to limit leaps.',line,out,
      {travel:['Travel',0,24,1,5],preserve:['Common notes',['Move','Keep'],1],cross:['Crossing',['Keep order','Allow'],1],shift},rewrite('leading')),
    // @only borrow
    borrow:spec('Borrowed harmony','Sometimes let a neighboring key color a familiar tune.',
      'Feed a tune to In. Raise Chance to hear the other scale more often.',{in:M,key:cv,push:cv},out,
      {root:tune.root,mode:['Scale',modes.slice(0,-1),3],other:['Other key',-12,12,1,3],amount:pct('Chance',.65)},rewrite('borrow')),
    // @only tension
    tension:spec('Tension','Turn sweet intervals into close, uneasy ones. This is one recipe for friction, so trust your ears.',
      'Connect Danger to Push for more friction when enemies approach. Heard measures how many incoming notes lean toward tense intervals.',{in:M,key:cv,push:cv},{out:M,level:cv,heard:cv},
      {root:tune.root,color:['Recipe',['Open','Minor','My intervals'],1],amount:pct('Friction',.3)},rewrite('tension'),
      {fields:{intervals:[[[0,4,7],[1,6,11]],rows=>{
        if(!Array.isArray(rows)||rows.length!==2||!rows.every(r=>Array.isArray(r)&&r.length&&r.length<=48&&r.every(v=>Number.isFinite(v)&&v>=0&&v<12)))throw Error('Give two rows of 1–48 intervals from 0 up to but excluding 12.');
        return rows.map(r=>r.slice());
      }]}}),
    // @only cadence
    cadence:spec('Cadence','Steer the last step home or leave it sounding like a question.',
      'Connect just before the player. End the phrase on a note rather than a rest.',{in:M,key:cv},out,
      {root:tune.root,styleEnd:['Ending',['Home','Suspended','Interrupted'],0]},rewrite('cadence')),
    // @only conductor
    conductor:spec('Conductor','Guide a long performance through movements. Each one has its own pace, mood and possible successors.',
      'Send Activity to a volume control and Novelty to Phrase selector. A connected Cue waits for a musical boundary.',
      {cue:gate,pressure:cv},{activity:cv,novelty:cv,tension:cv,color:cv,width:cv,density:cv,recall:gate,change:gate,resolve:gate},
      {scale:['Time scale',.01,16,.01,1],follow:pct('Intensity',.5),fade:['Ease in',0,128,.25,2,'beats']},(sr,seed)=>{
        const draw=rand(seed),keys=['activity','novelty','tension','color','width','density'],base=new Float64Array(6);
        let j=-1,next=0,start=0,was=false;
        return(i,p,o,c,m)=>{
          const rows=m.movements;
          o.change=o.recall=o.resolve=0;
          if(j<0||(c.beat>=next&&(!c.connected.cue||i.cue&&!was))){
            if(j<0)j=0;
            else{
              const w=rows[j].weights;let total=0;
              for(let k=0;k<w.length;k++)total+=w[k];
              let r=draw()*total;j=(j+1)%rows.length;
              for(let k=0;k<w.length;k++)if((r-=w[k])<0){j=k;break}
            }
            const row=rows[j];start=c.beat;
            next=start+4*Math.max(1,Math.round(p.scale*(row.min+draw()*(row.max-row.min))));
            for(let k=0;k<6;k++)base[k]=c.frame?o[keys[k]]:row[keys[k]];
            c.step=j;o.change=1;o.recall=+(draw()<row.recall);o.resolve=+(draw()<row.resolve);
          }
          was=i.cue;
          const t=p.fade?clip((c.beat-start)/p.fade):1;
          for(let k=0;k<6;k++){
            const key=keys[k],target=clip(rows[j][key]+p.follow*(c.intensity-.5)+i.pressure);
            o[key]=base[k]+(target-base[k])*t;
          }
        };
      },{fields:{movements:[[{name:'Arrival',min:4,max:8,activity:.35},{name:'Disturbance',min:3,max:6,activity:.9,recall:1}],rows=>{
        if(!Array.isArray(rows)||!rows.length||rows.length>24)throw Error('Use 1–24 movements.');
        return rows.map((r,j)=>{
          if(!r||typeof r.name!=='string'||!r.name.trim()||r.name.length>64||!Number.isInteger(r.min)||!Number.isInteger(r.max)||r.min<1||r.max<r.min||r.max>4096)throw Error('Name each movement and set min and max bars from 1–4096.');
          const x={name:r.name,min:r.min,max:r.max};
          for(const key of ['activity','novelty','tension','color','width','density','recall','resolve']){
            const v=r[key]??r.activity??.5;
            if(!Number.isFinite(v)||v<0||v>1)throw Error('Use movement levels from 0 to 1.');
            x[key]=v;
          }
          x.weights=r.weights??rows.map((_,k)=>+(k===(j+1)%rows.length));
          if(!Array.isArray(x.weights)||x.weights.length!==rows.length||!x.weights.every(v=>Number.isFinite(v)&&v>=0&&v<=100))throw Error('Give each possible destination a weight from 0 to 100.');
          x.weights=x.weights.slice();return x;
        });
      }]}}),
    // @only bridge
    bridge:spec('Note bridge','Teach a violet cable the pitches and timing of an older sequencer.',
      'Send Pitch and Gate in. Connect Notes to a player or to Musical memory.',{pitch:cv,gate,accent:cv},{notes:M},
      {shift,beats:['Beats',.0625,8,.0625,.5]},()=>{
        const q=pool(1);q.size=q.steps[0].count=1;let was=false;
        return(i,p,o,c)=>{
          o.notes=0;
          if(i.gate&&!was){
            const s=q.steps[0];s.notes[0]=clip(60+12*i.pitch+p.shift,0,127);
            s.beats=q.span=p.beats;s.vel=c.connected.accent?clip(i.accent):.8;o.notes=q;
          }
          was=i.gate;
        };
      }),
    // @only formula
    formula:expressions()
    // @only shared
  };
}
