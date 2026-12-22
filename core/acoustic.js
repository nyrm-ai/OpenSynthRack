// Bounded banks of damped and driven partials. No sampled instruments.
function acoustic(){
  const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1);
  const pct=(s,x)=>[s,0,1,.01,x,'%'];
  const audio='audio',cv='cv';
  function instrument(kind,name,about){
    return {name,category:'Sources',about,patch:'Connect Notes from Phrase player to In, then Out to a mixer. Try a chord and listen as the notes overlap.',
      ins:{in:'music',swell:cv},outs:{out:audio},knobs:{tune:['Tune',-24,24,1,0,'st'],color:pct('Color',.42),tail:['Tail',.08,18,.01,3,'s',true],touch:pct('Touch',.54)},
      tips:{color:'Open up the higher tones.',tail:'How long the note hangs in the air.',touch:about,tune:'Shift every note by the same distance.'},
      create(sr,seed){
        const draw=random(seed),tau=2*Math.PI/sr,piano=kind===0,bow=kind===1,reed=kind===2;
        const voices=Array.from({length:12},()=>({age:0,off:0,env:0,strength:0,
          x:new Float64Array(6),y:new Float64Array(6),a:new Float64Array(6),b:new Float64Array(6),gain:new Float64Array(6),loss:new Float64Array(6)}));
        let index=0,air=0,lfo=0;
        const attack=1-Math.exp(-1/(sr*(piano?.002:bow?.19:reed?.064:.45)));
        return(i,p,o,c)=>{
          if(i.in){
            const s=i.in.steps[0];
            for(let j=0;j<s.count;j++){
              let v=voices[index];index=(index+1)%voices.length;
              const f=clip(440*2**((s.notes[j]+p.tune-69)/12),17,sr*.36);
              v.age=1;v.env=0;v.off=c.beat+s.hold*s.beats;
              v.strength=s.vel*(piano?.355:.235)/Math.sqrt(s.count);
              for(let k=0;k<6;k++){
                const harmonic=k+1;
                let hz=f*harmonic;
                if(piano)hz*=1+p.touch*.00047*k*k;
                if(!piano&&!bow&&!reed&&k===5)hz=f*(1+.009*p.touch);
                if(piano&&k===5)hz=f*(2.005+p.touch*.09);
                v.a[k]=Math.cos(hz*tau);v.b[k]=Math.sin(hz*tau);
                v.x[k]=0;v.y[k]=1;
                let g=k?(.18+1.3*p.color)/harmonic:1;
                if(piano&&k===5)g=.44*p.touch;
                if(piano&&k>0&&k<5)g*=1.65;
                if(bow)g*=k===1?1.22:1;
                if(reed&&k%2)g*=.17;
                if(kind===3){
                  const d=(hz-(360+540*p.color))/215,e=(hz-(1050+1220*p.touch))/340;
                  g=k===5?.35:.42*g+(.57/(1+d*d)+.24/(1+e*e));
                }
                v.gain[k]=hz<sr*.425?g:0;
                v.loss[k]=Math.exp(-(piano?6.8+k*2.35:5)/(sr*p.tail));
              }
            }
          }
          let sum=0;lfo+=tau*4.74;if(lfo>6.284)lfo-=6.2831853;
          const noise=draw();air+=.09*(noise-air);
          const motion=bow?.003*p.touch*Math.sin(lfo):0;
          for(let j=0;j<12;j++){
            const v=voices[j];if(!v.age)continue;
            const released=c.beat>=v.off;
            if(!released||piano)v.env+=(1-v.env)*attack;
            else v.env*=v.loss[0];
            if((released&&v.env<.0001)||v.age>sr*60){v.age=0;continue}
            let tone=0;
            for(let k=0;k<6;k++){
              let x=v.x[k],y=v.y[k];
              const a=v.a[k],b=v.b[k],z=x*a+y*b;
              v.y[k]=y*a-x*b;v.x[k]=z;
              tone+=z*v.gain[k];
              if(piano)v.gain[k]*=v.loss[k];
            }
            if(piano){
              if(v.gain[0]<.0001)v.age=0;
              else if(v.age<sr*.016)tone+=noise*.51*p.touch*(1-v.age/(sr*.016));
            }
            if(bow)tone=Math.tanh(tone*(.85+p.touch*.62)+air*p.touch*.13)*(1+motion*32);
            if(reed)tone+=p.touch*air*.36;
            if(v.age) v.age++;
            sum+=v.strength*v.env*tone;
          }
          o.out=Math.tanh(sum*clip(1+i.swell,0,2));
        };
      }};
  }
  function resonator(name,about,ratios){
    return {name,category:'Effects',about,patch:'Run a pluck or a drum into In. Listen to the ringing after the hit. Try sending a melody to Pitch.',
      ins:{in:audio,pitch:cv},outs:{out:audio},
      knobs:{root:['Home',24,84,1,48,'note'],ring:['Ring',.1,20,.01,3,'s',true],color:pct('Brightness',.55),blend:pct('Blend',.54)},
      tips:{root:'Tune the lowest ringing tone.',ring:'Let the sound fade for more seconds.',color:'Let higher tones ring through.',blend:'Turn up to hear more of the room.'},
      create(sr){
        const n=ratios.length,x=new Float64Array(n),y=new Float64Array(n),a=new Float64Array(n),b=new Float64Array(n);
        let count=0,last=-1,time=-1;
        return(i,p,o)=>{
          if((count++&31)===0){
            const pitch=p.root+12*i.pitch;
            if(last!==pitch||time!==p.ring){
              last=pitch;time=p.ring;
              for(let j=0;j<n;j++){
                const hz=440*2**((pitch-69)/12)*ratios[j],t=6.283185307*hz/sr;
                const r=hz<sr*.42?Math.exp(-(6.91+j)/(sr*p.ring)):0;
                a[j]=r*Math.cos(t);b[j]=r*Math.sin(t);
              }
            }
          }
          let sum=0;
          for(let j=0;j<n;j++){
            const u=x[j]*a[j]-y[j]*b[j]+i.in;
            y[j]=x[j]*b[j]+y[j]*a[j];x[j]=u;
            sum+=y[j]/(1+j*(1.2-p.color));
          }
          o.out=i.in*(1-p.blend)+p.blend*.38*Math.tanh(sum*58/sr);
        };
      }};
  }
  return {
    // @only piano
    piano:instrument(0,'Prepared piano','Hear a soft hammer and a crooked metallic after-ring. Touch brings the metal closer.'),
    // @only bowed
    bowed:instrument(1,'Bowed string','A slow pull starts a rough, singing note. Touch adds pressure and a trace of scraping.'),
    // @only breath
    breath:instrument(2,'Breath','A hollow pipe with a soft rush of air. Touch mixes more breath into the note.'),
    // @only choir
    choir:instrument(3,'Formant choir','A group of vowel-like voices. Color and Touch change the shape of the mouth.'),
    // @only body
    body:resonator('Resonant body','Give a short sound a hollow wooden chest. Tune the chest to the melody.',[1,1.51,2.26,2.79,3.41,4.19]),
    // @only modal
    modal:resonator('Modal resonator','Strike an imaginary bowl with any sound. Its unevenly spaced tones keep ringing.',[1,2.706,4.112,5.43,6.81,8.22]),
    // @only sympathy
    sympathy:resonator('Sympathetic strings','A bank of open strings sings along when the right notes pass nearby.',[1,1.498,2.003,2.379,2.997,4.006,4.495]),
    // @only tapeDeck
    tapeDeck:{name:'Tape machine',category:'Effects',about:'Listen to the pitch waver and the edges soften as the tape wears.',
      patch:'Put between a mixer and your speakers. Try slow chords so you can hear the pitch move.',
      ins:{in:audio,cv},outs:{out:audio},knobs:{wear:pct('Wear',.28),wow:pct('Wobble',.35),blend:pct('Blend',1)},
      tips:{wear:'Soften high notes and squeeze loud peaks.',wow:'Turn up to bend sustained notes.',blend:'Mix the original back in.'},
      create(sr){
        const buf=new Float64Array(Math.ceil(sr*.06));let pos=0,t=0,low=0;
        return(i,p,o)=>{
          t+=1/sr;buf[pos]=i.in;
          const delay=sr*(.021+p.wow*(.004*Math.sin(2.13*t)+.00024*Math.sin(36*t)));
          const at=(pos+buf.length-delay)%buf.length,j=Math.floor(at),f=at-j;
          const wet=buf[j]*(1-f)+buf[(j+1)%buf.length]*f;
          if(++pos===buf.length)pos=0;
          const w=clip(p.wear+i.cv);
          low+=clip(42000/(sr*(1+w*10)))*(wet-low);
          o.out=i.in*(1-p.blend)+p.blend*Math.tanh(low*(1+3*w))/(1+1.8*w);
        };
      }}
    // @only shared
  };
}
