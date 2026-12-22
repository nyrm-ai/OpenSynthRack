// Transport and modulation for OpenSynthRack. Keep everything in this factory:
// the same code is serialized into the worklet and used in offline renders.
function patterns() {
  'use strict';
  const unit = x => Math.min(1, Math.max(0, x));
  const smooth = x => x * x * (3 - 2 * x);
  const density = (i,c) => c.connected.density ? unit(i.density) : 1;
  const chance = new Array(16).fill(1);
  const accents = new Array(16).fill(1);
  const steps = [48,null,55,null,58,55,null,51, 48,null,62,60,null,55,null,51];
  const scenes = [
    {name:'Drift',bars:12,level:.52,density:.48,color:.27,transpose:0,weights:[0,8,2]},
    {name:'Rise',bars:8,level:.84,density:.93,color:.78,transpose:5,weights:[2,1,7]},
    {name:'Fall',bars:8,level:.65,density:.60,color:.42,transpose:-5,weights:[7,3,0]}
  ];

  // Mulberry32. Give different decisions their own random stream so that
  // changing a drum gate cannot change the order of sections in a score.
  function random(seed) {
    let a = seed | 0;
    return function draw() {
      a = (a + 0x6d2b79f5) | 0;
      let b = Math.imul(a ^ (a >>> 15), 1 | a);
      b ^= b + Math.imul(b ^ (b >>> 7), 61 | b);
      return ((b ^ (b >>> 14)) >>> 0) / 4294967296;
    };
  }

  // A period is in quarter notes. Also propagate the *following* period:
  // under swing a divider needs their sum, not twice the current period.
  function periods(c, previous, count) {
    const src = c.upstream && c.upstream.clock;
    const d = src && src.c;
    const interval = previous >= 0 ? c.beat - previous : .25;
    let a = d && d[src.port + 'Period'];
    const b = d && d[src.port + 'Next'];
    if (!(a > 0)) a = interval > 0 ? interval : .25;
    const second = b > 0 ? b : a;
    const pairs = (count >> 1) * (a + second);
    c.gatePeriod = pairs + ((count & 1) ? a : 0);
    c.gateNext = pairs + ((count & 1) ? second : 0);
  }

  function counter(euclidean) {
    return function create(sr,seed) {
      const draw = random(seed);
      let wasHigh = false, wasReset = false, pos = -1, pass = false, previous = -1;
      return (i,p,o,c) => {
        const reset = i.reset > .5, high = i.clock > .5;
        if (reset && !wasReset) { pos = -1; pass = false; }
        if (high && !wasHigh) {
          const n = euclidean ? p.length : p.divisor;
          pos = (pos + 1) % n;
          const k = ((pos - (euclidean ? p.rotate : p.offset)) % n + n) % n;
          const hits = euclidean ? Math.min(n,p.hits) : 1;
          pass = (k * hits) % n < hits;
          if (euclidean) pass = pass && draw() < density(i,c);
          periods(c,previous,euclidean ? 1 : n);
          previous = c.beat;
        }
        c.step = pos;
        o.gate = +(high && pass);
        wasHigh = high; wasReset = reset;
      };
    };
  }

  function lfo(slow) {
    return {
      name:slow ? 'Long cycle LFO' : 'LFO',category:'Modulation',
      about:slow ? 'Slow movement over minutes or hours. Divide one by the rate in Hz to get the length of a cycle in seconds.' :
        'A repeating control signal above and below zero. Use it for vibrato or moving tone.',
      patch:slow ? 'Patch out into filter CV. At 0.005 Hz the filter breathes once every 200 seconds.' :
        'Patch out into filter CV. Send a gate to reset to line up the wave with a phrase.',
      ins:{reset:'gate'},outs:{out:'cv'},
      knobs:{
        rate:slow ? ['Rate',.0001,.1,.0001,.003,'Hz',true] : ['Rate',.001,30,.001,.16,'Hz',true],
        wave:['Wave',['Sine','Triangle','Saw','Square'],0],
        depth:['Depth',0,1,.01,1,'%'],phase:['Phase',0,1,.01,0,'%']
      },
      tips:{phase:'Offset the wave by part of one cycle. A quarter cycle puts a sine at its peak.'},
      create(sr) {
        let phase = 0, wasReset = false;
        return (i,p,o) => {
          const reset = i.reset > .5;
          if (reset && !wasReset) phase = 0;
          wasReset = reset;
          let t = phase + p.phase;
          t -= Math.floor(t);
          const wave = p.wave === 0 ? Math.sin(2*Math.PI*t) :
            p.wave === 1 ? 1 - 4*Math.abs(t-.5) : p.wave === 2 ? t*2 - 1 : t < .5 ? 1 : -1;
          o.out = wave*p.depth;
          phase += p.rate/sr;
          if (phase >= 1) phase -= 1;
        };
      }
    };
  }

  const scales = [
    [0,1,2,3,4,5,6,7,8,9,10,11],[0,2,4,5,7,9,11],[0,2,3,5,7,8,10],
    [0,2,3,5,7,9,10],[0,3,5,7,10],[0,2,4,6,8,10],[0,1,3,5,7,8,10],[0,7]
  ];

  // @only shared
  return {
    // @only clock
    clock:{
      name:'Clock',category:'Sequencing',
      about:'Turns the transport into short pulses. Swing delays alternate ticks without moving the downbeat.',
      patch:'Patch tick to a sequencer clock, half to a slower row and bar to a reset input.',
      ins:{},outs:{tick:'gate',half:'gate',bar:'gate'},
      knobs:{division:['Division',['Quarter','Eighth','Sixteenth'],2]},
      tips:{division:'Play 1, 2 or 4 ticks per beat. Half sends one pulse every two ticks.'},
      create(sr) {
        const width = Math.max(1,Math.round(sr*.005));
        let last = -1, lastBar = -1, division = -1, tickEnd = 0, halfEnd = 0, barEnd = 0;
        return (i,p,o,c) => {
          const rate = 1 << p.division;
          const grid = c.beat*rate;
          const pair = 2*Math.floor(grid*.5);
          const odd = grid-pair >= 1+c.swing;
          const count = odd ? pair+1 : pair;
          // Adding a clock or changing its division in mid-phrase should
          // wait for the next grid edge. Frame zero still plays immediately.
          if (division !== p.division) {
            const earlier = (c.beat-c.bpm/(60*sr))*rate;
            const start = 2*Math.floor(earlier*.5);
            last = earlier-start >= 1+c.swing ? start+1 : start;
            if (division === -1) lastBar = Math.floor(earlier/(4*rate));
            division = p.division;
          }
          if (count > last) {
            last = count;
            tickEnd = c.frame+width;
            if (!odd) halfEnd = c.frame+width;
            const swing = odd ? -c.swing : c.swing;
            c.tickPeriod = (1+swing)/rate;
            c.tickNext = (1-swing)/rate;
            c.halfNext = c.halfPeriod = 2/rate;
          }
          if (lastBar !== c.bar) {
            lastBar = c.bar;
            barEnd = c.frame+width;
            c.barNext = c.barPeriod = 4;
          }
          o.tick = +(c.frame < tickEnd);
          o.half = +(c.frame < halfEnd);
          o.bar = +(c.frame < barEnd);
        };
      }
    },
    // @only seq
    seq:{
      name:'Step sequencer',category:'Sequencing',
      about:'Each clock pulse reads one note or rest. The pitch and accent hold through rests. The gate starts each played note.',
      patch:'Clock tick to clock, pitch to an oscillator, gate to an envelope. Patch scene density here to thin a line.',
      ins:{clock:'gate',reset:'gate',density:'cv',transpose:'cv'},
      outs:{pitch:'cv',gate:'gate',accent:'cv'},steps,chance,accents,
      knobs:{
        length:['Length',1,16,1,16],gate:['Gate',.02,.98,.01,.6,'%'],
        tune:['Tune',-24,24,1,0,'st'],fill:['Fill',0,1,.01,0,'%']
      },
      tips:{
        length:'The row repeats after this many steps. Try 13 against another row of 16.',
        gate:'How much of the step the note holds. Shorter gates leave room for release.',
        tune:'Shift future notes by semitones. Transpose CV adds one octave per volt.',
        fill:'On every fourth pass, a rest in either of the last two steps can repeat the last pitch. This sets the chance per rest.'
      },
      create(sr,seed) {
        const draw = random(seed), embellish = random(seed ^ 0xc97a13a5);
        let wasHigh = false, wasReset = false, pos = -1, cycle = 0, previous = -1;
        let pitch = 0, accent = 1, hasNote = false, until = -1, open = false, linked = false;
        return (i,p,o,c,m) => {
          const high = i.clock > .5, reset = i.reset > .5;
          if (linked && !c.connected.clock) until = -1;
          linked = !!c.connected.clock;
          if (reset && !wasReset) { pos = -1; cycle = 0; until = -1; }
          const edge = high && !wasHigh;
          if (edge) {
            periods(c,previous,1);
            previous = c.beat;
            if (++pos >= p.length) { pos = 0; cycle++; }
            const note = (m.steps || steps)[pos];
            const fill = note == null && hasNote && (cycle & 3) === 3 &&
              pos >= p.length-2 && embellish() < p.fill;
            const roll = draw();
            const hit = (note != null || fill) && roll < density(i,c)*(m.chance || chance)[pos];
            if (hit) {
              if (!fill) pitch = (note - 60 + p.tune)/12 + i.transpose;
              accent = (m.accents || accents)[pos];
              hasNote = true;
              until = c.beat + p.gate*c.gatePeriod;
            } else until = -1;
          }
          // A faster replacement clock can arrive while a note is high.
          // Reserve one sample of low gate so the next attack is audible.
          open = c.beat < until && !(edge && open);
          c.step = pos;
          o.pitch = pitch; o.accent = accent; o.gate = +open;
          wasHigh = high; wasReset = reset;
        };
      }
    },
    // @only euclid
    euclid:{
      name:'Euclidean rhythm',category:'Sequencing',
      about:'Spreads hits evenly across a repeating number of steps. Density CV can randomly leave some hits out.',
      patch:'Clock tick to clock, gate to a drum. Try five hits over eight steps, then turn Rotate.',
      ins:{clock:'gate',reset:'gate',density:'cv'},outs:{gate:'gate'},
      knobs:{length:['Steps',1,32,1,8],hits:['Hits',0,32,1,5],rotate:['Rotate',0,31,1,0]},
      tips:{hits:'A value above the number of steps plays every step.',rotate:'Shift the first hit this many steps later.'},
      create:counter(true)
    },
    // @only divide
    divide:{
      name:'Clock divider',category:'Sequencing',
      about:'Passes the first pulse of each group. Offset chooses a different pulse in the group.',
      patch:'Patch clock bar to clock. Divide by 4 to advance a chord sequencer every four bars.',
      ins:{clock:'gate',reset:'gate'},outs:{gate:'gate'},
      knobs:{divisor:['Divide by',1,64,1,4],offset:['Offset',0,63,1,0]},
      create:counter(false)
    },
    // @only prob
    prob:{
      name:'Probability gate',category:'Sequencing',
      about:'Routes each whole gate to one of two outputs. Density CV multiplies the chance of the main gate.',
      patch:'Feed clock pulses into clock. Send gate to a drum and skip to a contrasting sound.',
      ins:{clock:'gate',density:'cv'},outs:{gate:'gate',skip:'gate'},
      knobs:{chance:['Chance',0,1,.01,.68,'%']},
      create(sr,seed) {
        const draw = random(seed);
        let wasHigh = false, pass = false, previous = -1;
        return (i,p,o,c) => {
          const high = i.clock > .5;
          if (high && !wasHigh) {
            pass = draw() < p.chance*density(i,c);
            periods(c,previous,1);
            c.skipPeriod = c.gatePeriod; c.skipNext = c.gateNext;
            previous = c.beat;
          }
          wasHigh = high;
          o.gate = +(high && pass); o.skip = +(high && !pass);
        };
      }
    },
    // @only arrange
    arrange:{
      name:'Scene arranger',category:'Sequencing',
      about:'Moves between sections after a set number of bars. Weights set the relative chances of going to each section next. An empty row advances in order.',
      patch:'Connect density and pitch to a sequencer’s density and transpose. Try color on filter CV and level on a drone VCA. Change pulses at each section start.',
      ins:{clock:'gate'},outs:{gate:'gate',change:'gate',level:'cv',density:'cv',color:'cv',pitch:'cv'},
      scenes,
      knobs:{fade:['Fade',0,16,.25,2,'bars'],follow:['Follow',0,1,.01,.6,'%']},
      tips:{
        fade:'Ease into the new level, density and color over this many bars. Pitch changes on the downbeat.',
        follow:'Sets how strongly global intensity changes level, density and color. The middle setting of intensity is neutral.'
      },
      create(sr,seed) {
        const choose = random(seed), draw = random(seed ^ 0x37f18dc3);
        const pulse = Math.max(1,Math.round(.005*sr));
        const ease = 1-Math.exp(-1/(.015*sr));
        let index = -1, bar = -1, start = 0, changeEnd = 0, wasHigh = false, pass = false, previous = -1;
        let level = 0, density = 0, color = 0, fromLevel = 0, fromDensity = 0, fromColor = 0, amount = 0;
        return (i,p,o,c,m) => {
          const list = m.scenes && m.scenes.length ? m.scenes : scenes;
          if (index < 0 || index >= list.length) {
            index = 0; start = c.bar;
            fromLevel = list[0].level; fromDensity = list[0].density; fromColor = list[0].color;
            amount = (c.intensity-.5)*p.follow;
            changeEnd = c.frame+pulse;
          }
          if (bar !== c.bar) {
            bar = c.bar;
            if (bar-start >= list[index].bars) {
              const weights = list[index].weights;
              let total = 0;
              for (let j=0;j<list.length;j++) total += weights[j];
              let r = choose()*total;
              let next = (index+1)%list.length;
              for (let j=0;j<list.length;j++) {
                r -= weights[j];
                if (r < 0) { next = j; break; }
              }
              index = next; start = bar; changeEnd = c.frame+pulse;
              fromLevel = level; fromDensity = density; fromColor = color;
            }
          }
          const scene = list[index];
          const span = Math.min(p.fade,scene.bars)*4;
          const t = span > 0 ? smooth(unit((c.beat-4*start)/span)) : 1;
          level = fromLevel+(scene.level-fromLevel)*t;
          density = fromDensity+(scene.density-fromDensity)*t;
          color = fromColor+(scene.color-fromColor)*t;
          amount += ((c.intensity-.5)*p.follow-amount)*ease;
          o.level = unit(level*(1+.8*amount));
          o.density = unit(density*(1+amount));
          o.color = unit(color+amount);
          o.pitch = scene.transpose/12;
          o.change = +(c.frame < changeEnd);
          c.changeNext = c.changePeriod = scene.bars*4;
          c.step = index;
          const high = i.clock > .5;
          if (high && !wasHigh) {
            pass = draw() < o.density;
            periods(c,previous,1); previous = c.beat;
          }
          o.gate = +(high && pass);
          wasHigh = high;
        };
      }
    },
    // @only quant
    quant:{
      name:'Scale quantizer',category:'Utilities',
      about:'Rounds a pitch voltage to the nearest allowed note, repeating the scale in every octave.',
      patch:'Send sample and hold into in, then connect out to oscillator pitch. Set a key and scale.',
      ins:{in:'cv'},outs:{out:'cv'},
      knobs:{
        root:['Key',['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'],0],
        scale:['Scale',['Chromatic','Major','Minor','Dorian','Minor pentatonic','Whole tone','Phrygian','Fifths'],2]
      },
      create() {
        return (i,p,o) => {
          const row = scales[p.scale];
          const note = 12*i.in-p.root;
          const octave = Math.floor(note/12);
          const chroma = note-12*octave;
          let nearest = 12;
          for (let j=0;j<row.length;j++) {
            const next = j+1 < row.length ? row[j+1] : 12;
            if (chroma < (row[j]+next)*.5) { nearest = row[j]; break; }
          }
          o.out = octave+(p.root+nearest)/12;
        };
      }
    },
    // @only hold
    hold:{
      name:'Sample and hold',category:'Modulation',
      about:'Freezes a control signal at each pulse. Without a signal at in, it samples a seeded random value between minus one and one.',
      patch:'Patch clock half to clock, out to a scale quantizer and its output to pitch. Add slew to soften the changes.',
      ins:{clock:'gate',in:'cv'},outs:{out:'cv'},
      knobs:{slew:['Slew',0,5,.001,0,'s'],depth:['Depth',0,1,.01,1,'%']},
      tips:{slew:'Time to move about two thirds of the way to the sampled value. Zero is immediate.'},
      create(sr,seed) {
        const draw = random(seed);
        let wasHigh = false, value = 0, target = 0, last = -1, rate = 1;
        return (i,p,o,c) => {
          const high = i.clock > .5;
          if (high && !wasHigh) target = c.connected.in ? i.in : draw()*2-1;
          wasHigh = high;
          if (last !== p.slew) {
            last = p.slew;
            rate = last > 0 ? 1-Math.exp(-1/(sr*last)) : 1;
          }
          value += (target-value)*rate;
          o.out = p.depth*value;
        };
      }
    },
    // @only switch4
    switch4:{
      name:'Sequential switch',category:'Utilities',
      about:'Selects one of four control inputs in order. Each pulse selects the next one. Reset sends the next pulse back to A.',
      patch:'Connect two different sequences to A and B, set Length to 2, then use bar pulses to alternate between them.',
      ins:{clock:'gate',reset:'gate',a:'cv',b:'cv',c:'cv',d:'cv'},outs:{out:'cv'},
      knobs:{length:['Length',1,4,1,4]},
      create() {
        let wasReset = false, wasHigh = false, pos = -1;
        return (i,p,o,c) => {
          const high = i.clock > .5, reset = i.reset > .5;
          if (reset && !wasReset) pos = -1;
          if (high && !wasHigh) pos = (pos+1)%p.length;
          wasHigh = high; wasReset = reset;
          c.step = pos;
          o.out = pos < 1 ? i.a : pos === 1 ? i.b : pos === 2 ? i.c : i.d;
        };
      }
    },
    // @only lfo
    lfo:lfo(false),
    // @only slow
    slow:lfo(true),
    // @only chaos
    chaos:{
      name:'Chaotic motion',category:'Modulation',
      about:'A Lorenz system produces three related, wandering control signals. Rate sets their approximate pace.',
      patch:'Use X to open a filter while Y moves the sound across the speakers. Sample out on a clock for new pitch ideas.',
      ins:{},outs:{out:'cv',x:'cv',y:'cv'},
      knobs:{rate:['Rate',.001,4,.001,.11,'Hz',true],depth:['Depth',0,1,.01,.65,'%']},
      create(sr,seed) {
        const draw = random(seed);
        let x = 3+draw()*5, y = 4+draw()*7, z = 18+draw()*8;
        // Midpoint integration. Interpolate between points so modulation is
        // continuous even at low rates. Cap the integration step for stability.
        const size = Math.min(32, Math.max(1,Math.floor(sr/1000)));
        let left = 0, a = x, b = y, d = z, dx = 0, dy = 0, dz = 0;
        return (i,p,o) => {
          if (left === 0) {
            const h = Math.min(.004,.7*p.rate*size/sr);
            const u = x+h*5*(y-x), v = y+h*.5*(x*(28-z)-y), w = z+h*.5*(x*y-8*z/3);
            a = x; b = y; d = z;
            x += h*10*(v-u);
            y += h*(u*(28-w)-v);
            z += h*(u*v-8*w/3);
            dx = (x-a)/size; dy = (y-b)/size; dz = (z-d)/size;
            left = size;
          }
          a += dx; b += dy; d += dz; left--;
          o.x = p.depth*Math.max(-1,Math.min(1,a/21));
          o.y = p.depth*Math.max(-1,Math.min(1,b/28));
          o.out = p.depth*Math.max(-1,Math.min(1,(d-24)/27));
        };
      }
    },
    // @only env
    env:{
      name:'ADSR envelope',category:'Modulation',
      about:'Attack rises to full level. Decay falls to sustain. Releasing the gate fades out from the current value, even halfway through an attack.',
      patch:'Connect a sequencer gate to gate. Take out to VCA level and a second cable to filter CV for matching brightness.',
      ins:{gate:'gate'},outs:{out:'cv'},
      knobs:{
        attack:['Attack',.001,10,.001,.012,'s',true],decay:['Decay',.001,10,.001,.27,'s',true],
        sustain:['Sustain',0,1,.01,.42,'%'],release:['Release',.001,20,.001,.52,'s',true]
      },
      tips:{attack:'Try 5 ms for a pluck or 2 seconds for a swelling chord.',sustain:'Level held after the decay until the gate ends.'},
      create(sr) {
        let value = 0, start = 0, stage = 0, t = 0, wasHigh = false;
        return (i,p,o) => {
          const high = i.gate > .5;
          if (high !== wasHigh) {
            start = value; t = 0; stage = high ? 1 : 4; wasHigh = high;
          }
          // Integrate phase rather than dividing the elapsed time by the
          // changing knobs. Retrigger from the current level without a jump.
          if (stage === 1) {
            t = Math.min(1,t+1/(sr*p.attack));
            value = start+(1-start)*t*(2-t);
            if (t >= 1) { stage = 2; t = 0; }
          } else if (stage === 2) {
            t = Math.min(1,t+1/(sr*p.decay));
            const k = 1-t;
            value = p.sustain+(1-p.sustain)*k*k*k;
            if (t >= 1) stage = 3;
          } else if (stage === 3) value = p.sustain;
          else if (stage === 4) {
            t = Math.min(1,t+1/(sr*p.release));
            const k = 1-t;
            value = start*k*k*k;
            if (t >= 1) { stage = 0; value = 0; }
          }
          o.out = value;
        };
      }
    },
    // @only vca
    vca:{
      name:'Amplifier (VCA)',category:'Utilities',
      about:'Multiplies the audio by a level signal. The amplifier stays closed until a positive control arrives or you turn up Bias.',
      patch:'Patch an oscillator to in and an envelope to level. Connect out to your mixer. For continuous sound, raise Bias.',
      ins:{in:'audio',level:'cv'},outs:{out:'audio'},
      knobs:{gain:['Gain',0,2,.01,1,'×'],bias:['Bias',0,1,.01,0,'%']},
      tips:{gain:'Output trim after the level control. At 1×, full level passes the original volume.',bias:'Manual opening added to the level voltage.'},
      create(sr) {
        const ease = 1-Math.exp(-1/(sr*.00065));
        let level = 0;
        return (i,p,o) => {
          level += (unit(i.level+p.bias)-level)*ease;
          if (level < 1e-12) level = 0;
          o.out = i.in*level*p.gain;
        };
      }
    },
    // @only atten
    atten:{
      name:'Attenuverter',category:'Utilities',
      about:'Scales a control signal, can turn it upside down, then adds an offset. With no input it supplies a steady voltage.',
      patch:'Patch an LFO into in. Set Amount and Offset to 0.5 to turn a bipolar signal into a 0 to 1 level control.',
      ins:{in:'cv'},outs:{out:'cv'},
      knobs:{amount:['Amount',-2,2,.01,1,'×'],offset:['Offset',-1,1,.01,0,'V']},
      tips:{amount:'Negative values reverse the direction of motion.',offset:'Shift the center up or down. For pitch, one volt equals one octave.'},
      create() { return (i,p,o) => { o.out = i.in*p.amount+p.offset; }; }
    },
    // @only cvmix
    cvmix:{
      name:'Control blender',category:'Utilities',
      about:'Combines up to four blue control cables into one output so multiple movements can steer the same knob together.',
      patch:'Plug a slow LFO into A and Chaotic motion into B, then send Out to a filter CV socket. Negative dials flip a movement upside down.',
      ins:{a:'cv',b:'cv',c:'cv',d:'cv'},outs:{out:'cv'},
      knobs:{
        a:['A',-2,2,.01,1,'×'],b:['B',-2,2,.01,.5,'×'],
        c:['C',-2,2,.01,0,'×'],d:['D',-2,2,.01,0,'×'],
        offset:['Offset',-1,1,.01,0,'V']
      },
      tips:{
        a:'How strongly input A moves the combined output. Negative numbers flip it upside down.',
        b:'How strongly input B adds to the mix.',
        offset:'Steady baseline added to the blended control signals.'
      },
      create() {
        return (i,p,o) => {
          const sum = i.a*p.a + i.b*p.b + i.c*p.c + i.d*p.d + p.offset;
          o.out = sum < -4 ? -4 : sum > 4 ? 4 : sum;
        };
      }
    },
    // @only state
    state:{
      name:'State mapper',category:'Modulation',
      about:'Turns a game or performance signal (like Tension, Danger, or Health) into a smooth control curve and an on/off threshold switch.',
      patch:'Send Out to a filter, chopper, or overdrive CV, and Gate to trigger an extra layer when danger crosses the threshold. Optional Clock syncs changes to the beat.',
      ins:{in:'cv',clock:'gate'},outs:{out:'cv',gate:'gate'},
      knobs:{
        source:['Signal',['Manual / CV','Tension','Danger','Health','Focus','Intensity'],0],
        amount:['Level',0,1,.01,.5,'%'],
        curve:['Shape',['Linear','Smooth S','Gentle rise','Inverted','Stepped'],0],
        glide:['Glide',0,6,.01,.35,'s'],
        threshold:['Switch at',.05,.95,.01,.55,'%'],
        sync:['Timing',['Free','On clock'],0]
      },
      tips:{
        source:'Choose which live game variable to read, or Manual / CV to use the Level knob and In jack directly.',
        amount:'Manual control when Signal is Manual / CV, or an offset when testing.',
        curve:'Reshapes how the signal responds — Inverted makes low health raise musical urgency.',
        glide:'How smoothly changes ease in and out so music never snaps abruptly.',
        threshold:'Where the Gate output flips on (with built-in hysteresis so it will not flicker).',
        sync:'On clock waits for the next beat pulse before adopting a new state value.'
      },
      create(sr) {
        const names = [null,'tension','danger','health','focus'];
        let latched = .5, current = .5, gateOn = false, wasHigh = false, lastGlide = -1, rate = 1, init = false;
        function shape(x, kind) {
          if (kind === 1) return smooth(x);
          if (kind === 2) return x * x;
          if (kind === 3) return 1 - x;
          if (kind === 4) return Math.round(x * 4) / 4;
          return x;
        }
        return (i,p,o,c) => {
          let raw;
          if (p.source === 0) raw = unit(p.amount + i.in);
          else if (p.source === 5) raw = unit(c.intensity + i.in);
          else {
            const key = names[p.source];
            const val = c.state && Number.isFinite(c.state[key]) ? c.state[key] : p.amount;
            raw = unit(val + i.in);
          }
          const shaped = shape(raw, p.curve);
          const high = i.clock > .5;
          if (!init) { latched = current = shaped; gateOn = shaped >= p.threshold; init = true; }
          if (p.sync === 1 && c.connected.clock) {
            if (high && !wasHigh) latched = shaped;
          } else {
            latched = shaped;
          }
          wasHigh = high;
          if (lastGlide !== p.glide) {
            lastGlide = p.glide;
            rate = lastGlide > 0 ? 1 - Math.exp(-1 / (sr * lastGlide)) : 1;
          }
          current += (latched - current) * rate;
          const hyst = .06;
          if (!gateOn && current >= p.threshold + hyst * .5) gateOn = true;
          else if (gateOn && current <= p.threshold - hyst * .5) gateOn = false;
          o.out = current;
          o.gate = +gateOn;
        };
      }
    }
  // @only shared
  };
}
