// OpenSynthRack · original oscillators, resonators, sample players and percussion.
// Self-contained so the host can serialize this same function to AudioWorklet.
function sources() {
  'use strict';
  const tau = 2 * Math.PI, c4 = 440 * 2 ** (-9 / 12);
  const clamp = (x, lo = 0, hi = 1) => x < lo ? lo : x > hi ? hi : x;
  const frac = x => x - Math.floor(x);
  const pct = (label, value) => [label, 0, 1, .01, value, '%'];
  const tuning = () => ['Tune', -24, 24, 1, 0, 'st'];
  const colour = (value = .45) => pct('Colour', value);
  const velocity = (i, c) => c.connected.vel ? clamp(i.vel) : 1;
  const step = (i, p, sr) => clamp(c4 / sr * 2 ** (i.pitch + p.tune / 12), 8 / sr, .38);
  // Leave ordinary levels untouched. Ease overlapping strikes into the last
  // 20% of headroom, with matching slope on either side of the transition.
  const peak = x => x > .8 ? 1 - .04/(x-.6) : x < -.8 ? -1 - .04/(x+.6) : x;
  const fadeTail = (x, mul) => Math.abs(x) > 1e-10 ? x*mul : 0;
  function random(seed) {
    let n = seed || 1;
    return () => {
      n ^= n << 13;
      n ^= n >>> 17;
      n ^= n << 5;
      return n / 2147483648;
    };
  }
  // Interpolated sine lookup in cycles. The extra point joins the ends.
  const sines = new Float64Array(4097);
  for (let j = 0; j < 4096; j++) sines[j] = Math.sin(tau * j / 4096);
  function sine(t) {
    const x = frac(t) * 4096, n = x | 0;
    return sines[n] + (sines[n + 1] - sines[n]) * (x - n);
  }
  // Two-sample polynomial correction at saw and pulse discontinuities.
  function blep(t, dt) {
    if (t < dt) { const a = 1 - t / dt; return -a * a; }
    if (t > 1 - dt) { const a = 1 + (t - 1) / dt; return a * a; }
    return 0;
  }
  const saw = (t, dt) => 2 * t - 1 - blep(t, dt);
  function triangle(t, dt) {
    const a = Math.abs(t - .5);
    const tip = Math.max(0, 1 - a / dt), base = Math.max(0, 1 - (.5 - a) / dt);
    return 1 - 4 * a + (4 / 3) * dt * (base * base * base - tip * tip * tip);
  }
  const partial = (t, dt, k) => sine(t * k) * clamp((.48 - dt * k) * 10);
  function shape(w, t, dt, v) {
    switch (w) {
      case 0: return .43 * (sine(t) + .34 * v * partial(t, dt, 2));
      case 1: return .49 * ((1 - .55 * v) * triangle(t, dt) - .55 * v * sine(t + .25));
      case 2: return .51 * (v * saw(t, dt) - (1 - v) * .82 * sine(t));
      case 3: {
        const width = .5 - .38 * v;
        // Subtract the changing mean to keep pulse-width modulation centred.
        const y = (t < width ? 2 : 0) - 2 * width + blep(t, dt) - blep(frac(t - width), dt);
        return .34 * y;
      }
      case 4: return .36 * (sine(t) + (.13 + .27 * v) * partial(t, dt, 2)
        + v * (.42 * partial(t, dt, 5) + .23 * partial(t, dt, 8)));
      default: return .39 * (sine(t) + (.2 + .34 * v) * partial(t, dt, 3)
        + v * (.26 * partial(t, dt, 5) + .15 * partial(t, dt, 7)));
    }
  }
  // @only osc
  const osc = {
    name: 'Analog VCO', category: 'Sources',
    about: 'A continuous pitched tone. Choose the wave, then listen for changes in its overtones.',
    patch: 'Send pitch from a sequencer and route Out through a filter and a gated VCA.',
    ins: {pitch:'cv', colorCV:'cv'}, outs: {out:'audio'},
    knobs: {wave:['Wave',['Sine','Triangle','Saw','Pulse','Glass','Reed'],2], tune:tuning(), color:colour(.65)},
    tips: {color:'Adds overtones to sine, glass or reed, rounds the triangle, sharpens the saw or narrows the pulse.'},
    create(sr) {
      let t = 0, wave = -1, old = 0, fade = 1;
      return (i,p,o) => {
        const dt = step(i,p,sr), v = clamp(p.color + i.colorCV);
        if (wave !== p.wave) {
          if (wave !== -1) { old = wave; fade = 0; }
          wave = p.wave;
        }
        let y = shape(wave,t,dt,v);
        if (fade < 1) {
          y = y * fade + (1 - fade) * shape(old,t,dt,v);
          fade += 200 / sr;
        }
        o.out = y;
        t = frac(t + dt);
      };
    }
  };
  // @only fm
  const fm = {
    name: 'FM pair', category: 'Sources',
    about: 'One sine bends the phase of a second. Whole ratios ring clearly. Fractions add clang and shimmer.',
    patch: 'Send an envelope to Index CV and the same envelope to a VCA. Try Ratio 3 for a bell attack.',
    ins: {pitch:'cv', indexCV:'cv'}, outs: {out:'audio'},
    knobs: {tune:tuning(), ratio:['Ratio',.25,8,.01,2,'×'], index:pct('Index',.34)},
    tips: {ratio:'Modulator frequency divided by the note frequency. Try 1, 2, 3 or 2.71.', index:'Raise to add sidebands. High notes automatically use a gentler amount.'},
    create(sr) {
      let a = 0, b = 0, dc = 0;
      const hp = 1 - Math.exp(-tau * 8 / sr);
      return (i,p,o) => {
        const dt = step(i,p,sr), mod = dt * p.ratio, v = clamp(p.index + i.indexCV);
        const depth = Math.min(7.5 * v * v, Math.max(0, (.44 - dt) / mod - 1));
        const y = .43 * sine(a + depth / tau * sine(b));
        dc += hp * (y - dc);
        o.out = y - dc;
        a = frac(a + dt);
        b = frac(b + mod);
      };
    }
  };

  // Five original spectra. Each octave has a progressively shorter partial list.
  // @only table
  let waves;
  function makeTables() {
    const result = [];
    for (let max = 1; max <= 32; max *= 2) {
      const bank = Array.from({length:5}, () => new Float32Array(1025));
      for (let k = 1; k <= max; k++) {
        const odd = k % 2, bright = 1 / k;
        const amp = [
          k === 1 ? 1 : 0,
          odd * bright ** 1.35,
          bright,
          k === 1 ? .8 : (.04 + .54 * Math.exp(-.46 * (k-5)**2) + .24 * Math.exp(-.26 * (k-11)**2)) * (odd ? 1 : -.75),
          k === 1 ? .76 : k === 2 ? .25 : k === 6 ? -.47 : k === 9 ? .37 : k === 16 ? .22 : 0
        ];
        for (let j = 0; j < 1024; j++) {
          const y = sines[(4 * j * k) & 4095];
          for (let f = 0; f < 5; f++) bank[f][j] += y * amp[f];
        }
      }
      result.push(bank);
    }
    return result;
  }
  function readWave(bank, frame, mix, pos, mu) {
    const a = bank[frame], b = bank[frame + 1];
    const x = a[pos] + (a[pos+1] - a[pos]) * mu;
    return x + mix * (b[pos] + (b[pos+1] - b[pos]) * mu - x);
  }
  // @only table
  const table = {
    name: 'Wavetable', category: 'Sources',
    about: 'Move between pure, hollow, bright, vocal and chime-like single-cycle waves. Warp bends the shape.',
    patch: 'Run a slow LFO through an attenuator to Scan CV. Try a long envelope on the VCA.',
    ins: {pitch:'cv', scanCV:'cv'}, outs: {out:'audio'},
    knobs: {tune:tuning(), scan:pct('Scan',.49), warp:pct('Warp',.12)},
    tips: {scan:'Blend adjacent waveforms across five positions.',warp:'Bend each half-cycle to reveal different overtones.'},
    create(sr) {
      const banks = waves || (waves = makeTables());
      let t = 0;
      return (i,p,o) => {
        const dt = step(i,p,sr), scan = 4 * clamp(p.scan + i.scanCV);
        const f = Math.min(3, scan | 0), mix = scan - f;
        const warp = p.warp * clamp((.2 - dt) * 10);
        const u = 1024 * frac(t + .06 * warp * sine(2*t)), j = u | 0;
        const limit = .45 / (dt * (1 + .8 * warp));
        let octave = 0, n = 1;
        while (octave < 5 && n * 2 <= limit) { n *= 2; octave++; }
        const high = readWave(banks[octave], f, mix, j, u-j);
        if (octave && limit < 2*n) {
          const low = readWave(banks[octave-1], f, mix, j, u-j);
          o.out = .36 * (low + (limit/n - 1) * (high-low));
        } else o.out = .36 * high;
        t = frac(t + dt);
      };
    }
  };
  // @only supersaw
  const supersaw = {
    name:'Supersaw', category:'Sources',
    about:'Seven saw oscillators breathe against one another. Body adds a triangle one octave below.',
    patch:'Patch through a low-pass filter. Raise Spread for a thick chorus, or keep it near zero for a slow drift.',
    ins:{pitch:'cv', spreadCV:'cv'}, outs:{out:'audio'},
    knobs:{tune:tuning(), spread:pct('Spread',.38), body:pct('Body',.23)},
    create(sr,seed) {
      const rand = random(seed), phase = new Float64Array(7);
      const offset = [0,-.97,.89,-.53,.49,-.19,.22];
      for (let j = 1; j < 7; j++) phase[j] = .5 + .48 * rand();
      let sub = 0;
      return (i,p,o) => {
        const dt = step(i,p,sr), spread = clamp(p.spread + i.spreadCV);
        const detune = .023 * spread * spread;
        let y = 0;
        for (let j = 0; j < 7; j++) {
          const inc = dt * (1 + offset[j] * detune);
          y += (j ? .102 : .22) * saw(phase[j],inc);
          phase[j] = frac(phase[j] + inc);
        }
        o.out = (1 - p.body * .44) * y + .39 * p.body * triangle(sub,dt*.5);
        sub = frac(sub + dt*.5);
      };
    }
  };

  // @only chord
  const chord = {
    name:'Chord drone', category:'Sources',
    about:'Five sustained notes with slow individual swells and slight detuning. CV shifts the whole chord in octaves.',
    patch:'Send a slow LFO to Swell. Use a spare sequencer pitch output at CV to move the chord.',
    ins:{cv:'cv', swell:'cv'}, outs:{out:'audio'},
    knobs:{root:['Root',24,72,1,38,'note'], chord:['Voicing',['Minor 9','Open 5','Sus 2','Major 9'],0], bloom:pct('Bloom',.55)},
    tips:{root:'The bass note before transposition.',bloom:'Opens the higher notes, detunes the pairs and brings out their upper harmonics.'},
    create(sr,seed) {
      const intervals = [[0,7,15,22,26],[0,7,12,19,24],[0,7,14,19,24],[0,7,16,23,26]];
      const ratios = intervals.map(v => v.map(k => 2 ** (k/12)));
      const rand = random(seed), amp = [.176,.123,.104,.088,.077];
      const a = new Float64Array(5), b = new Float64Array(5), lfo = new Float64Array(5);
      const curRatio = new Float64Array(5);
      const ratioEase = 1 - Math.exp(-1 / (.025 * sr));
      let initChord = -1;
      for (let j = 0; j < 5; j++) {
        a[j] = frac(rand());
        b[j] = frac(a[j] + .17 * rand());
        lfo[j] = frac(rand());
      }
      return (i,p,o) => {
        const root = c4 * 2 ** ((p.root - 60) / 12 + i.cv) / sr;
        const notes = ratios[p.chord], swell = clamp(i.swell,-1,1), bloom = clamp(p.bloom + .35 * swell);
        if (initChord === -1) {
          initChord = p.chord;
          for (let j = 0; j < 5; j++) curRatio[j] = notes[j];
        }
        let sum = 0;
        for (let j = 0; j < 5; j++) {
          curRatio[j] += (notes[j] - curRatio[j]) * ratioEase;
          const dt = clamp(root * curRatio[j], 8/sr, .38);
          const motion = sine(lfo[j]), detune = (.0008 + .00028*j) * (.22 + bloom) * (1 + .15 * motion);
          const base = .68 * sine(a[j]) + .32 * sine(b[j]);
          const light = bloom * (.25 * partial(b[j],dt,2) + .14 * partial(a[j],dt,3));
          sum += amp[j] * (1 + .12 * motion) * (j < 2 ? 1 : .51 + .64 * bloom) * (base + light);
          a[j] = frac(a[j] + dt);
          b[j] = frac(b[j] + dt * (1 + (j%2 ? -detune : detune)));
          lfo[j] = frac(lfo[j] + (.037 + .0185 * j + .0031*j*j) / sr);
        }
        o.out = peak(sum * (1 + .37 * swell));
      };
    }
  };
  // @only noise
  const noise = {
    name:'Noise', category:'Sources',
    about:'Blend a low rumble into a soft hiss, white noise or a thin spray of treble.',
    patch:'Use a short envelope and a VCA for percussion. Try a slow filter sweep for wind.',
    ins:{colorCV:'cv'}, outs:{out:'audio'},
    knobs:{color:colour(.43),level:pct('Level',.56)},
    create(sr,seed) {
      const rand = random(seed), k1 = 1 - Math.exp(-tau * 130 / sr), k2 = 1 - Math.exp(-tau * 1800 / sr);
      const lowGain = Math.sqrt((2-k1)/k1), midGain = Math.sqrt((2-k2)/k2);
      let low = 0, mid = 0, last = 0;
      return (i,p,o) => {
        const x = rand(), v = clamp(p.color + i.colorCV) * 3;
        low += k1 * (x - low);
        mid += k2 * (x - mid);
        const dark = low * lowGain, soft = .28 * dark + .52 * mid * midGain + .4 * x;
        const y = v < 1 ? dark + v*(soft-dark) : v < 2 ? soft + (v-1)*(x-soft) : x + (v-2)*(.71*(x-last)-x);
        last = x;
        o.out = peak(.32 * p.level * y);
      };
    }
  };
  // @only pluck
  const pluck = {
    name:'Plucked string', category:'Sources',
    about:'Each gate excites a string. Four strings can keep ringing as the next notes begin.',
    patch:'Connect pitch and gate from a note row. Velocity CV changes the force of each strike.',
    ins:{pitch:'cv',gate:'gate',vel:'cv'}, outs:{out:'audio'},
    knobs:{tune:tuning(),decay:['Decay',.1,10,.01,2.7,'s',true],color:colour(.6)},
    tips:{color:'Brighter strings keep more pick noise and lose less treble on every trip around the string.',decay:'Approximate ring time. High notes naturally damp faster.'},
    create(sr,seed) {
      const rand = random(seed);
      // A fractional-delay Karplus-Strong loop, excited over just one period.
      // Write the first turn in place instead of filling a buffer at the trigger.
      const strings = Array.from({length:4}, () => ({
        ring:new Float32Array(Math.ceil(sr/16)), life:0, x:0, last:0, index:0,
        period:0, ap:0, z:0, gain:0, loss:0, damp:0, bright:0, fresh:false, y:0
      }));
      let next = 0, high = false, tail = 0, dc = 0;
      const release = Math.exp(-900 / sr), hp = 1 - Math.exp(-tau * 12 / sr);
      return (i,p,o,c) => {
        if (i.gate && !high) {
          const v = strings[next];
          next = (next + 1) % strings.length;
          tail += v.y;
          const period = sr / clamp(c4 * 2 ** (i.pitch + p.tune/12), 16, sr*.14);
          v.damp = .47 - .45 * p.color;
          const delay = period - v.damp;
          v.period = Math.floor(delay);
          v.ap = (1 - frac(delay)) / (1 + frac(delay));
          v.loss = Math.exp(-6.908 * period / (sr * p.decay));
          v.gain = .43 * velocity(i,c);
          v.bright = p.color;
          v.life = Math.ceil(sr * p.decay * 1.25);
          v.index = v.x = v.last = v.z = 0;
          v.fresh = true;
        }
        high = i.gate > .5;
        let sum = tail;
        tail = fadeTail(tail,release);
        for (let j = 0; j < strings.length; j++) {
          const v = strings[j];
          if (!v.life) { v.y = 0; continue; }
          let y;
          if (v.fresh) {
            const t = v.index / v.period;
            const bend = t < .27 ? t/.27 : (1-t)/.73;
            y = v.gain * (.65 * sine(t) + .38 * (2*bend - 1) + .44 * v.bright * rand());
            y *= Math.min(1, t*18, (1-t)*18);
          } else {
            const x = v.ring[v.index];
            v.z = v.x + v.ap * (x - v.z);
            v.x = x;
            y = v.loss * (v.z + (v.last - v.z) * v.damp);
            v.last = v.z;
          }
          v.ring[v.index] = v.y = y;
          if (++v.index === v.period) { v.index = 0; v.fresh = false; }
          v.life--;
          sum += y;
        }
        dc += hp * (sum - dc);
        o.out = peak((sum - dc) / (1 + .34 * Math.abs(sum - dc)));
      };
    }
  };

  // The sample players use signed mono 48 kHz PCM supplied by the host.
  // A locally synthesized C4 bell keeps them playable before the first import.
  // @only sampler granular
  let bell;
  function fallback() {
    if (bell) return bell;
    bell = new Int16Array(72000);
    let volume = 1, ring = 1;
    const fade = Math.exp(-2/48000), decay = Math.exp(-5/48000);
    for (let j = 0; j < bell.length; j++) {
      const t = j * c4 / 48000;
      const y = .52 * sine(t) + .182 * sine(2.004*t) + .14 * sine(3.011*t)
              + ring * (.11 * sine(5.42*t) + .08 * sine(8.16*t));
      bell[j] = Math.round(29000 * y * volume * Math.min(1, j/160, (bell.length-j)/1900));
      volume *= fade;
      ring *= decay;
    }
    return bell;
  }
  const playbackRate = (i,p,sr) => clamp(2 ** (i.pitch + p.tune/12), .015625, 16) * 48000 / sr;
  function sampleAt(data,pos) {
    const k = Math.floor(pos);
    if (k >= data.length-1) return data[data.length-1] / 32768;
    const a = data[k], b = data[k+1];
    return (a + (b-a)*(pos-k)) / 32768;
  }
  // @only sampler
  const sampler = {
    name:'Sampler', category:'Sources',
    about:'Every rising gate plays a slice of the imported sound or a built-in bell. Loop repeats while the gate stays high.',
    patch:'Send gates from a rhythm row. Connect Pitch for melody or modulate Position CV to cut up a recording.',
    ins:{pitch:'cv',gate:'gate',positionCV:'cv'}, outs:{out:'audio'},
    knobs:{tune:tuning(), position:pct('Position',0), length:['Length',.01,1,.01,1,'%'], mode:['Play',['One shot','Loop','Reverse'],0]},
    tips:{position:'Start point in the file, sampled at each trigger.', length:'Fraction of the whole file. The slice stops at the end.',mode:'With no gate cable playback starts once. Loop continues automatically.'},
    create(sr) {
      const builtIn = fallback(), fade = Math.exp(-950/sr);
      let data, lo = 0, width = 0, overlap = 0, cursor = 0, mode = 0, age = 0;
      let high = false, active = false, tail = 0, last = 0;
      return (i,p,o,c,m) => {
        const pcm = m && m.sample && m.sample.length ? m.sample : builtIn;
        const gate = !c.connected.gate || i.gate > .5;
        if (pcm !== data || (!c.connected.gate && p.mode !== mode)) {
          data = pcm;
          high = false;
          active = false;
          tail = last;
        }
        if (gate && !high) {
          tail = last;
          lo = Math.round(clamp(p.position + i.positionCV) * (data.length-1));
          width = Math.min(data.length-lo, Math.max(1,Math.round(p.length*data.length)));
          mode = p.mode;
          overlap = Math.min(240, Math.floor(width*.25));
          cursor = age = 0;
          active = true;
        }
        high = gate;
        if (mode === 1 && !gate && active) { tail = last; active = false; }
        let y = tail;
        tail = fadeTail(tail,fade);
        if (active) {
          const rate = playbackRate(i,p,sr);
          const pos = mode === 2 ? Math.max(0,width - 1 - cursor) : cursor;
          let x = sampleAt(data,lo+pos);
          if (mode === 1) {
            if (cursor >= width - overlap && overlap > 0) {
              const q = cursor - width + overlap;
              x += (sampleAt(data, lo + q) - x) * (q/overlap);
            }
          } else x *= Math.min(1,(width - cursor)/(rate * .002 * sr));
          y += .78 * Math.min(1,age/(sr*.001)) * x;
          age++;
          cursor += rate;
          if (cursor >= width) {
            if (mode === 1) cursor = overlap + (cursor-width) % (width-overlap);
            else active = false;
          }
        }
        o.out = last = peak(y);
      };
    }
  };
  // @only granular
  const granular = {
    name:'Granular cloud', category:'Sources',
    about:'Overlapping grains turn one sound into a moving texture. With no sample loaded the source is a C4 bell.',
    patch:'Leave Gate empty for a continuous cloud. Use a very slow LFO on Position CV and a sequence on Pitch.',
    ins:{pitch:'cv',gate:'gate',positionCV:'cv'}, outs:{out:'audio'},
    knobs:{tune:tuning(),position:pct('Position',.23),size:['Size',.02,.5,.001,.18,'s',true],spray:pct('Spray',.23)},
    tips:{size:'Duration of each grain. Larger grains reveal more of the original note.',spray:'Scatter grains around Position. Small amounts keep a stable texture.'},
    create(sr,seed) {
      const rand = random(seed), builtIn = fallback(), fade = 1 - Math.exp(-240 / sr);
      const grains = Array.from({length:6}, () => ({age:0, length:0, start:0, rate:0, data:null, y:0}));
      const release = Math.exp(-1100/sr);
      let countdown = 0, next = 0, env = 0, tail = 0;
      return (i,p,o,c,m) => {
        const gate = !c.connected.gate || i.gate > .5;
        env += fade * ((gate ? 1 : 0) - env);
        if (!gate) {
          countdown = 0;
          if (env < 1e-7) {
            if (env > 0) {
              for (let j = 0; j < grains.length; j++) grains[j].length = grains[j].y = 0;
              env = tail = 0;
            }
            o.out = 0;
            return;
          }
        }
        if (gate && countdown-- <= 0) {
          const g = grains[next];
          next = (next + 1) % grains.length;
          if (g.age < g.length) tail += g.y;
          g.data = m && m.sample && m.sample.length ? m.sample : builtIn;
          const pos = clamp(p.position + i.positionCV + .47*p.spray*rand());
          g.rate = playbackRate(i,p,sr);
          g.age = 0;
          g.length = Math.round(p.size * sr);
          g.start = pos * (g.data.length-1);
          countdown = g.length * .25 * (1 + .08*rand());
        }
        let sum = tail;
        tail = fadeTail(tail,release);
        for (let j = 0; j < grains.length; j++) {
          const g = grains[j];
          if (g.age >= g.length) continue;
          const n = g.data.length;
          let at = g.start + g.age*g.rate;
          if (at >= n) at %= n;
          const edge = Math.min(1, (at + .5) / 64, (n - at) / 64);
          const win = .5 - .5 * sine(g.age/g.length + .25);
          g.y = sampleAt(g.data, at) * win * edge;
          sum += g.y;
          g.age++;
        }
        o.out = peak(.46 * sum * env);
      };
    }
  };

  // Two overlapping hits per instrument. Pitch, velocity and timbre are latched
  // on a rising edge so a following sequencer rest cannot bend a ringing hit.
  // @only kick snare hat openhat tom metal
  function drum(type,name,base,seconds,bright,about,patch) {
    const open = type === 'openhat', hats = open || type === 'hat';
    const ins = {gate:'gate',vel:'cv',pitch:'cv'};
    if (open) ins.choke = 'gate';
    return {
      name, category:'Drums', about, patch, ins, outs:{out:'audio'},
      knobs:{tune:tuning(),decay:['Decay',.02,3,.001,seconds,'s',true],color:colour(bright)},
      tips:{tune:'Transpose in semitones. Pitch CV adds one octave per volt.',decay:'Time to fall by about 40 dB.',color:'Shape the brightness and attack. New values apply on the next hit.'},
      create(sr,seed) {
        const rand = random(seed);
        const voices = Array.from({length:2}, () => ({
          env:0,loss:0,phase:0,age:0,dt:0,bend:0,hiss:0,snap:0,level:0,colour:0,y:0
        }));
        const fast = Math.exp(-1/(.005*sr)), pitchDrop = Math.exp(-1/(.019*sr));
        const damper = Math.exp(-1/(.004*sr)), antiPop = Math.exp(-1000/sr);
        const hp = 1 - Math.exp(-tau * (hats ? 5300 : 1450) / sr);
        let high = false, next = 0, tail = 0;
        return (i,p,o,c) => {
          const choke = open && i.choke > .5;
          if (i.gate && !high && !choke) {
            const v = voices[next];
            next ^= 1;
            tail += v.y;
            v.env = v.bend = v.snap = 1;
            v.hiss = v.phase = v.age = v.y = 0;
            v.level = velocity(i,c);
            v.colour = p.color;
            v.loss = Math.exp(-4.60517 / (p.decay * sr));
            v.dt = clamp(base / sr * 2 ** (i.pitch + p.tune/12), 12/sr, hats ? .092 : .028);
          }
          high = i.gate > .5;
          let sum = tail;
          tail = fadeTail(tail,antiPop);
          for (let j = 0; j < 2; j++) {
            const v = voices[j];
            if (v.env < .0001) { v.y = 0; continue; }
            if (choke) v.loss = Math.min(damper,v.loss);
            const a = v.phase, b = v.bend, z = v.colour, snap = v.snap;
            const noise = rand();
            v.hiss += hp * (noise - v.hiss);
            const air = noise - v.hiss;
            let y;
            if (type === 'kick') {
              const shell = sine(a + .085*z*b*sine(2*a));
              y = .73 * shell + snap * (.035 + .16*z) * air;
              v.phase += v.dt * (1 + (1.1 + 2.3*z)*b*b + 2*z*snap);
            } else if (type === 'snare') {
              const shell = .32*sine(a) + .205*sine(1.738*a);
              const wire = (.25 + .42*z)*air + .16*noise;
              y = shell * (.31 + .69*v.env) + wire * (1 - .35*snap);
              v.phase += v.dt * (1 + .37*b);
            } else if (hats) {
              // Inharmonic, ring-modulated metal plus a high-passed noise wash.
              const bell = sine(2.876*a) * sine(.967*a) + sine(3.59*a) * sine(.525*a);
              const wash = (.27 + .56*z) * air + .061 * noise;
              y = (open ? .76 : .92) * (wash + (.06 + .12*z) * bell);
              v.phase += v.dt;
            } else if (type === 'tom') {
              const skin = .52*sine(a) + .24*v.env*sine(1.593*a) + .15*z*sine(2.16*a);
              y = skin + snap * (.03 + .32*z)*air;
              v.phase += v.dt * (1 + (.07 + .32*z)*b);
            } else {
              const plate = .29*sine(a) + .23*sine(2.317*a) + .17*sine(3.846*a);
              const scrape = sine(5.72*a + (.04 + .32*z) * v.env * sine(2.91*a));
              y = plate + (.09 + .21*z)*scrape*v.env + (.12+.43*z)*air*b;
              v.phase += v.dt * (1 + .084*snap);
            }
            v.y = y * v.level * v.env * Math.min(1,v.age / (sr*.00036));
            v.age++;
            v.env *= v.loss;
            v.bend *= pitchDrop;
            v.snap *= fast;
            sum += v.y;
          }
          o.out = peak(sum);
        };
      }
    };
  }
  // @only harmony
  const harmony = {
    name:'Evolving chord', category:'Sources',
    about:'A lush stereo five-note drone that smoothly glides between two musical keys (Key A and Key B) and can add gentle binaural beats between left and right ears.',
    patch:'Connect Left and Right to Stereo Out. Send a Long cycle LFO into Morph CV to drift slowly between keys, and patch Key out to a melody or sampler so it borrows the shifting root.',
    ins:{morphCV:'cv', swell:'cv', cv:'cv'},
    outs:{out:'audio', left:'audio', right:'audio', key:'cv'},
    knobs:{
      rootA:['Key A',24,72,1,38,'note'],
      rootB:['Key B',24,72,1,41,'note'],
      voicing:['Mood',['Dark Minor 9','Phrygian Dread','Open Fifths','Lydian Glass','Tritone Fog'],0],
      morph:['A ↔ B',0,1,.01,0,'%'],
      binaural:['Binaural',0,14,.1,4.5,'Hz'],
      bloom:pct('Bloom',.58)
    },
    tips:{
      rootA:'The first home key of the drone.',
      rootB:'The second key the drone drifts toward as A ↔ B rises.',
      voicing:'The chord recipe — Dark Minor 9 and Phrygian Dread feel moody and cinematic; Lydian Glass feels luminous.',
      morph:'Blend smoothly from Key A (0%) to Key B (100%). Morph CV adds automatic motion.',
      binaural:'Subtle frequency difference in Hz between left and right ears. Best heard on headphones (try 4–7 Hz).',
      bloom:'Opens the upper chord notes and brings out warm harmonics.'
    },
    create(sr,seed) {
      const voicings = [
        [0, 7, 15, 22, 26], // Dark Minor 9
        [0, 7, 13, 19, 25], // Phrygian Dread (minor 2nd rub)
        [0, 7, 12, 19, 24], // Open Fifths
        [0, 7, 16, 18, 23], // Lydian Glass (#4 shimmer)
        [0, 6, 12, 19, 25]  // Tritone Fog
      ];
      const rand = random(seed), amp = [.19,.13,.11,.092,.08];
      const pL = new Float64Array(5), pR = new Float64Array(5), lfo = new Float64Array(5);
      const curNote = new Float64Array(5);
      const voiceLag = [1, .72, .54, .41, .33].map(s => 1 - Math.exp(-1 / (.06 * s * sr)));
      let init = false;
      for (let j = 0; j < 5; j++) {
        pL[j] = frac(rand());
        pR[j] = frac(pL[j] + .21 * rand());
        lfo[j] = frac(rand());
      }
      return (i,p,o) => {
        const m = clamp(p.morph + .5 * i.morphCV);
        const swell = clamp(i.swell, -1, 1);
        const bloom = clamp(p.bloom + .35 * swell);
        const chord = voicings[p.voicing] || voicings[0];
        const rootMidi = p.rootA + (p.rootB - p.rootA) * m + 12 * i.cv;
        if (!init) {
          init = true;
          for (let j = 0; j < 5; j++) curNote[j] = rootMidi + chord[j];
        }
        let sumL = 0, sumR = 0;
        const binHz = p.binaural;
        for (let j = 0; j < 5; j++) {
          const targetMidi = rootMidi + chord[j];
          curNote[j] += (targetMidi - curNote[j]) * voiceLag[j];
          const hz = c4 * 2 ** ((curNote[j] - 60) / 12);
          const motion = sine(lfo[j]);
          const drift = (.0006 + .00022 * j) * (.25 + bloom) * (1 + .18 * motion);
          const binOffset = binHz > 0 ? binHz * (j === 0 ? .5 : (.32 + .08 * j)) : 0;
          const dtL = clamp((hz * (1 - drift) - binOffset) / sr, 8 / sr, .38);
          const dtR = clamp((hz * (1 + drift) + binOffset) / sr, 8 / sr, .38);
          const bodyL = sine(pL[j]) + bloom * (.26 * partial(pL[j], dtL, 2) + .14 * partial(pL[j], dtL, 3));
          const bodyR = sine(pR[j]) + bloom * (.26 * partial(pR[j], dtR, 2) + .14 * partial(pR[j], dtR, 3));
          const w = amp[j] * (1 + .14 * motion) * (j < 2 ? 1 : .48 + .66 * bloom);
          sumL += w * bodyL;
          sumR += w * bodyR;
          pL[j] = frac(pL[j] + dtL);
          pR[j] = frac(pR[j] + dtR);
          lfo[j] = frac(lfo[j] + (.029 + .014 * j + .0027 * j * j) / sr);
        }
        const gain = 1 + .34 * swell;
        const l = peak(sumL * gain), r = peak(sumR * gain);
        o.left = l;
        o.right = r;
        o.out = .5 * (l + r);
        o.key = (curNote[0] - 60) / 12;
      };
    }
  };
  // @only shared
  return {
    // @only osc
    osc,
    // @only fm
    fm,
    // @only table
    table,
    // @only supersaw
    supersaw,
    // @only pluck
    pluck,
    // @only chord
    chord,
    // @only harmony
    harmony,
    // @only noise
    noise,
    // @only sampler
    sampler,
    // @only granular
    granular,
    // @only kick
    kick:drum('kick','Kick',49,.55,.47,
      'A deep sine sweeps down to a low G. Colour adds a harder beater and more pitch drop.',
      'Patch a quarter-note gate into Gate and send Out to the mixer.'),
    // @only snare
    snare:drum('snare','Snare',182,.28,.57,
      'Two pitched drum head modes meet a spray of snare wire noise.',
      'Trigger beats two and four. Patch accents into Vel for quieter ghost notes.'),
    // @only hat
    hat:drum('hat','Closed hat',2621,.076,.59,
      'A short metallic tick with a bright noise attack.',
      'Use an eighth-note gate. Split it to Choke on the open hat to stop its tail.'),
    // @only openhat
    openhat:drum('openhat','Open hat',2479,.68,.64,
      'A longer cymbal wash. A pulse at Choke quickly damps any ringing hit.',
      'Use offbeat triggers here and send the closed hat trigger to Choke.'),
    // @only tom
    tom:drum('tom','Floor tom',101,.57,.45,
      'A descending drum head pitch with quieter modes that ring above it.',
      'Use a sparse gate pattern. Patch a sequencer into Pitch for tuned tom fills.'),
    // @only metal
    metal:drum('metal','Steel plate',311,1.15,.58,
      'A struck sheet of metal. Inharmonic ringing and a brief scraping attack give it an industrial sound.',
      'Send occasional gates, lower Tune by twelve semitones and add a dark echo.')
  // @only shared
  };
}
