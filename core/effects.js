// Worklet-safe module factory. Space is bundled separately by the host.
function effects() {
  const tau = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x));
  const mix = (a, b, t) => a + t * (b - a);
  const pole = (sr, hz) => 1 - Math.exp(-tau * hz / sr);
  const percent = (name, value) => [name, 0, 1, .01, value, '%'];
  const knobHz = (name, l, h, val, step = .01) => [name, l, h, step, val, 'Hz', true];
  const effect = (spec, stereo = false) => ({
    category: 'Effects',
    outs: stereo ? {out:'audio', left:'audio', right:'audio'} : {out:'audio'},
    ...spec,
    ins: {in:'audio', cv:'cv', ...spec.ins}
  });
  function pair(o, l, r) {
    o.left = l;
    o.right = r;
    o.out = .5 * (l + r);
  }
  // Delay in samples. All readers stay at least two samples behind the writer.
  function delayLine(size) {
    const n = 2 ** Math.ceil(Math.log2(size + 4)), mask = n - 1;
    const line = new Float32Array(n);
    let head = 0;
    return {
      read(d) {
        const j = d | 0, k = head - j;
        return mix(line[k & mask], line[(k - 1) & mask], d - j);
      },
      push(x) {
        line[head] = x;
        head = (head + 1) & mask;
      }
    };
  }

  // Evaluate the mean of the clipping curve over the segment between
  // consecutive input samples. This reduces aliasing at fast transitions.
  function clip(x) {
    return x >= 1 ? 2/3 : x <= -1 ? -2/3 : x * (1 - x*x/3);
  }
  function integral(x) {
    const a = Math.abs(x), sq = a*a;
    return a >= 1 ? a * (2/3) - .25 : sq * (.5 - sq/12);
  }
  function pedal(sr, fuzz) {
    const bassPole = pole(sr, fuzz ? 105 : 245), dcPole = pole(sr, 20);
    const midPole = pole(sr, 740), sagPole = pole(sr, 13);
    let bass = 0, mid = 0, lp = 0, cab = 0, last = 0, area = 0, dc = 0, sag = 0;
    return function tick(i, p, o) {
      const x = i.in, gain = clamp(p.gain + .5*i.cv);
      bass += bassPole * (x - bass);
      const hi = x - (fuzz ? .48 : .78)*bass;
      // Extra bias and supply sag give the fuzz an asymmetric, spitting attack.
      let v, bias = 0;
      if (fuzz) {
        sag += sagPole * (Math.abs(hi) - sag);
        bias = .92 * p.bias;
        v = bias + hi * (5 * 38**gain) / (1 + 2.4*sag);
      } else {
        v = hi * (1.35 * 57**gain);
      }
      const a = integral(v), delta = v - last;
      let y = Math.abs(delta) < 1e-5 ? clip(.5 * (v + last)) : (a - area) / delta;
      area = a;
      last = v;
      if (fuzz) {
        y -= clip(bias);
        y *= sag / (.005 + sag);
      }
      dc += dcPole * (y - dc);
      const k = pole(sr, (fuzz ? 940 : 760) * 11**p.tone);
      lp += k * (y - dc - lp);
      cab += k * (lp - cab);
      mid += midPole * (cab - mid);
      const shaped = fuzz ? .59 * (1.4 * cab - .4 * mid) :
        (cab + .95 * gain * (cab - mid)) * (.98 - .35*gain) * 10**(p.trim / 20);
      o.out = mix(x, shaped, p.blend);
    };
  }

  // @only shared
  const modules = {
    // @only mix
    mix: {
      name:'Mixer', category:'Mix & space',
      about:'Combine four sounds. Each dial sets the level of its matching input.',
      patch:'Connect two voices to A and B. Send Sum to Echo. Start each channel below halfway.',
      ins:{a:'audio', b:'audio', c:'audio', d:'audio'}, outs:{sum:'audio'},
      knobs:{a:percent('A', .4), b:percent('B', .4), c:percent('C', .4), d:percent('D', .4)},
      create() {
        return function tick(i, p, o) {
          o.sum = i.a*p.a + i.b*p.b + i.c*p.c + i.d*p.d;
        };
      }
    },
    // @only filter
    filter: effect({
      name:'Resonant filter',
      about:'Shape brightness. Cutoff sets the edge and Q emphasizes frequencies near it.',
      patch:'Patch a saw into In and a slow LFO into CV. Send an envelope to Env for a bright attack.',
      ins:{env:'cv'},
      knobs:{cutoff:knobHz('Cutoff', 24, 18000, 960), q:['Q', .5, 8, .01, .8],
        depth:['Depth', -4, 4, .01, 1, 'oct'],
        mode:['Mode', ['Low-pass', 'High-pass', 'Band-pass', 'Notch'], 0]},
      tips:{depth:'CV moves the cutoff by this many octaves. Env adds a separate two-octave sweep.',
        mode:'Keep lows, highs or a narrow band, or carve the band out with Notch.'},
      create(sr) {
        // Trapezoidal state-variable filter. Crossfade modes using the same states.
        const slew = pole(sr, 65);
        let z1 = 0, z2 = 0, lo = 0, hi = 0, band = 0, first = true;
        return function tick(i, p, o) {
          const freq = p.cutoff * 2**clamp(p.depth*i.cv + 2*i.env, -9, 9);
          const g = Math.tan(Math.PI * clamp(freq/sr, 12/sr, .44)), k = 1/p.q;
          const bp = (z1 + g * (i.in - z2)) / (1 + g * (g + k));
          const lp = z2 + g * bp, notch = i.in - k*bp, hp = notch - lp;
          z1 = 2*bp - z1;
          z2 = 2*lp - z2;
          const a = first ? 1 : slew;
          first = false;
          lo += a * (+(p.mode === 0) - lo);
          hi += a * (+(p.mode === 1) - hi);
          band += a * (+(p.mode === 2) - band);
          o.out = lo*lp + hi*hp + band*k*bp + (1 - lo - hi - band)*notch;
        };
      }
    }),
    // @only drive
    drive: effect({
      name:'Overdrive',
      about:'A soft-clipping guitar pedal. More gain adds harmonics. CV moves gain by up to half a turn.',
      patch:'Send one bass voice through the pedal before mixing. Match the bypass loudness with Trim.',
      knobs:{gain:percent('Gain', .54), tone:percent('Tone', .55), blend:percent('Blend', .8),
        trim:['Trim', -18, 6, .1, -5, 'dB']},
      tips:{gain:'Boost the input before clipping.', tone:'Open the post-drive treble filter.',
        trim:'Change the wet signal level after clipping. Blend keeps the original dry level.'},
      create(sr) { return pedal(sr, false); }
    }),
    // @only fuzz
    fuzz: effect({
      name:'Fuzz',
      about:'Heavy pedal clipping with a lopsided waveform. Bias shifts the clipping point. CV moves gain.',
      patch:'Patch short bass notes through Fuzz. Turn Bias up to roughen the ends of notes.',
      knobs:{gain:percent('Gain', .59), bias:percent('Bias', .46), tone:percent('Tone', .58),
        blend:percent('Blend', .84)},
      create(sr) { return pedal(sr, true); }
    }),
    // @only folder
    folder: effect({
      name:'Wavefolder',
      about:'Bend tall wave peaks back on themselves to add harmonics. CV raises or lowers the fold amount.',
      patch:'Use a sine or triangle. Send its envelope to CV and listen to the changing overtones.',
      knobs:{fold:percent('Fold', .42), bias:['Bias', -1, 1, .01, 0], blend:percent('Blend', .8)},
      tips:{bias:'Offset the fold to bring out even harmonics.'},
      create(sr) {
        let last = 0, dc = 0;
        const k = pole(sr, 16);
        return function tick(i, p, o) {
          const amount = clamp(p.fold + .5*i.cv);
          const shift = p.bias * 1.4, v = i.in * (2 + 25*amount*amount);
          // Use the same bias at both extremes. A bias change alone is silent.
          const folded = Math.abs(v - last) < 1e-5 ? sin(shift+.5*(v+last)) :
            (cos(shift+last) - cos(shift+v))/(v - last);
          last = v;
          const y = folded - sin(shift);
          dc += k * (y - dc);
          o.out = mix(i.in, .46 * (y - dc), p.blend);
        };
      }
    }),
    // @only ring
    ring: effect({
      name:'Ring modulator',
      about:'Multiply two sounds to hear their sum and difference tones. A built-in sine fills an empty Carrier.',
      patch:'Feed a pad into In. Try 4 Hz for pulsing or 320 Hz for bells. Patch a second oscillator into Carrier.',
      ins:{carrier:'audio'},
      knobs:{hz:knobHz('Carrier', 1, 4000, 137), blend:percent('Blend', .72)},
      tips:{hz:'CV tunes the internal sine at one octave per volt. Patching Carrier replaces this sine.'},
      create(sr) {
        let phase = 0;
        return function tick(i, p, o, c) {
          phase += Math.min(.46, p.hz * 2**clamp(i.cv, -8, 8) / sr);
          if (phase >= 1) phase--;
          const carrier = c.connected.carrier ? i.carrier : sin(tau*phase);
          o.out = mix(i.in, i.in * carrier, p.blend);
        };
      }
    }),
    // @only crush
    crush: effect({
      name:'Bit crusher',
      about:'Quantize the level and hold each sample for longer. CV sweeps the sample rate.',
      patch:'Try a drum loop at 6 bits and 4200 Hz. Blend the grit back into the original beat.',
      knobs:{bits:['Bits', 3, 16, 1, 8], rate:knobHz('Rate', 500, 48000, 9300), blend:percent('Blend', .64)},
      create(sr) {
        let phase = 1, held = 0;
        return function tick(i, p, o) {
          if (phase >= 1) {
            phase--;
            const steps = (1 << (p.bits - 1)) - 1;
            held = Math.round(clamp(i.in, -1, 1) * steps) / steps;
          }
          phase += Math.min(1, p.rate * 2**clamp(2*i.cv, -4, 4) / sr);
          o.out = mix(i.in, held, p.blend);
        };
      }
    }),
    // @only tape
    tape: effect({
      name:'Tape',
      about:'Saturate the signal and let the pitch wander. Age rolls off treble. CV moves the wow amount.',
      patch:'Put this after a chord. Start with low Wow for a gentle pitch drift and raise Heat to round peaks.',
      knobs:{heat:percent('Heat', .42), wow:percent('Wow', .28), age:percent('Age', .4),
        blend:percent('Blend', .92)},
      create(sr, seed) {
        const line = delayLine(.016*sr), bass = pole(sr, 104), k = pole(sr, 11);
        let phase = seed / 4294967296, low = 0, dull = 0, wow = 0;
        return function tick(i, p, o) {
          const x = i.in;
          phase += 1/sr;
          wow += k * (clamp(p.wow + i.cv*.5) - wow);
          const drift = .0021*sin(tau*.57*phase) + .0012*sin(tau*.33*phase + 1.7)
            + .000115*sin(tau*6.8*phase + .46*sin(tau*.4*phase));
          const delayed = line.read(sr*(.007 + wow*wow*drift));
          line.push(x);
          low += bass * (delayed - low);
          const heat = 1 + 7*p.heat*p.heat;
          const sat = Math.tanh(heat * (delayed + .22*p.age*low)) / Math.sqrt(heat);
          dull += pole(sr, 17800 * .068**p.age) * (sat - dull);
          o.out = mix(x, dull, p.blend);
        };
      }
    }),
    // @only chorus
    chorus: effect({
      name:'Stereo chorus',
      about:'Two moving copies widen a sustained sound. CV shifts the speed of the sweep.',
      patch:'Patch a single oscillator to In. Use Left and Right as a pair or Out for a mono mix.',
      knobs:{rate:knobHz('Rate', .02, 6, .33), depth:percent('Depth', .48), blend:percent('Blend', .39)},
      create(sr, seed) {
        const line = delayLine(.032*sr);
        let phase = seed / 4294967296;
        return function tick(i, p, o) {
          phase += p.rate * 2**clamp(i.cv, -2, 2) / sr;
          if (phase >= 1) phase--;
          const d = .0055 * p.depth, x = i.in;
          const l = line.read(sr*(.013 + d*sin(tau*phase)));
          const r = line.read(sr*(.019 + d*sin(tau*phase + 2.35)));
          line.push(x);
          pair(o, mix(x, l, p.blend), mix(x, r, p.blend));
        };
      }
    }, true),
    // @only phaser
    phaser: effect({
      name:'Phaser',
      about:'Six phase shifts carve moving notches when mixed with the original sound. CV moves the sweep center.',
      patch:'Try a bright string or a cymbal. Keep Blend near halfway to hear the deepest notches.',
      knobs:{rate:knobHz('Rate', .02, 8, .17), feedback:percent('Feedback', .42),
        depth:percent('Depth', .72), blend:percent('Blend', .5)},
      create(sr) {
        const mem = new Float64Array(6), slew = pole(sr, 110);
        let phase = 0, last = 0, a = 0;
        return function tick(i, p, o) {
          phase += p.rate/sr;
          if (phase >= 1) phase--;
          const f = 710 * 2**clamp(2.5*p.depth*sin(tau*phase) + 2*i.cv, -4, 4);
          const g = Math.tan(Math.PI * Math.min(.4, f/sr));
          a += slew * ((1-g)/(1+g) - a);
          let x = i.in + .84 * p.feedback * Math.tanh(last);
          for (let n = 0; n < 6; n++) {
            const y = mem[n] - a*x;
            mem[n] = x + a*y;
            x = y;
          }
          last = x;
          o.out = mix(i.in, x, p.blend);
        };
      }
    }),
    // @only comb
    comb: effect({
      name:'Comb resonator',
      about:'A very short echo rings like a string. Negative feedback shifts the resonant series. CV tracks octaves.',
      patch:'Try short noise bursts into In. Patch pitch to CV and set Tune to 261.63 Hz for middle C.',
      knobs:{hz:knobHz('Tune', 30, 2000, 220), feedback:['Feedback', -.94, .94, .01, .78],
        damp:percent('Damping', .38), blend:percent('Blend', .59)},
      tips:{damp:'Darken each repeat. Strong damping can flatten the pitch a little.'},
      create(sr) {
        const line = delayLine(sr/16), k = pole(sr, 145);
        let low = 0, time = 0;
        return function tick(i, p, o) {
          const d = sr/clamp(p.hz * 2**clamp(i.cv, -8, 8), 16, sr*.25);
          time += (time ? k : 1) * (d - time);
          const y = line.read(time);
          low += pole(sr, 18000 * .049**p.damp) * (y - low);
          line.push(i.in + p.feedback * low);
          o.out = mix(i.in, y * Math.sqrt(1-p.feedback*p.feedback), p.blend);
        };
      }
    }),
    // @only echo
    echo: effect({
      name:'Echo + hall', category:'Mix & space',
      about:'Repeats alternate between the ears and fade into a diffuse hall. CV moves the echo blend.',
      patch:'Send the mixer to In. Use Left and Right for stereo or Out for mono. Try 0.375 s at 120 BPM.',
      knobs:{seconds:['Time', .02, 1, .001, .375, 's', true],
        feedback:['Feedback', 0, .87, .01, .42, '%'], wet:percent('Echo', .26), hall:percent('Hall', .34)},
      tips:{seconds:'Moving this dial bends the pitch of repeats.', hall:'Set Echo to zero to hear the hall by itself.'},
      create(sr) {
        const space = new Space(sr);
        return function tick(i, p, o) {
          space.tick(i.in, p.seconds, p.feedback, clamp(p.wet + .5*i.cv), p.hall);
          pair(o, space.left, space.right);
        };
      }
    }, true),
    // @only shimmer
    shimmer: effect({
      name:'Shimmer reverb', category:'Mix & space',
      about:'A long room with an octave-up return. Lift adds the high voice. CV moves Lift.',
      patch:'Feed a soft chord or a pluck into In. Start with Blend low and lift the octave between phrases.',
      knobs:{lift:percent('Lift', .46), decay:percent('Decay', .59), tone:percent('Tone', .54),
        blend:percent('Blend', .28)},
      create(sr) {
        const oct = delayLine(.1*sr), hp = pole(sr, 122), lp = pole(sr, 5300);
        const sizes = [31.13, 43.71, 51.47, 67.93], scatter = [3.13, 7.37, 11.19];
        const lines = sizes.map(ms => delayLine(sr*(ms*.001 + .002)));
        const smear = scatter.map(ms => delayLine(sr*ms*.001));
        const taps = new Float64Array(4);
        let phase = 0, clock = 0, bass = 0, dull = 0, feedback = 0;
        return function tick(i, p, o) {
          // Two Hann-windowed heads read at twice the write rate, half a cycle apart.
          const lift = clamp(p.lift + .5*i.cv);
          const send = i.in + feedback * (.12 + .27*p.decay);
          bass += hp * (send - bass);
          dull += lp * (send - bass - dull);
          const other = phase < .5 ? phase + .5 : phase - .5;
          const high = mix(oct.read(2 + .09*sr*(1-other)), oct.read(2 + .09*sr*(1-phase)),
            .5 - .5*cos(tau*phase));
          oct.push(dull);
          phase += 1/(.09*sr);
          if (phase >= 1) phase--;
          let x = i.in + lift * high;
          for (let n = 0; n < 3; n++) {
            const line = smear[n];
            const y = line.read(sr*scatter[n]*.001) - .66*x;
            line.push(x + .66*y);
            x = y;
          }
          // Unitary four-line feedback network. Damp treble on each pass.
          const damp = pole(sr, 1350 * 8**p.tone);
          clock += 1/sr;
          for (let n = 0; n < 4; n++) {
            const v = lines[n].read(.001*sr*(sizes[n] + .48*sin((1.1+.32*n)*clock + 1.8*n)));
            taps[n] += damp * (v - taps[n]);
          }
          const a = taps[0] + taps[1], b = taps[0] - taps[1];
          const c = taps[2] + taps[3], d = taps[2] - taps[3];
          const g = .5 * (.52 + .435*p.decay), input = .39*x;
          lines[0].push(input + (a+c)*g);
          lines[1].push(-input + (b+d)*g);
          lines[2].push(input + (a-c)*g);
          lines[3].push(input + (b-d)*g);
          feedback = Math.tanh(.5*(a-d));
          const level = .87 - .31*p.decay;
          pair(o, mix(i.in, (a+d)*level, p.blend), mix(i.in, (b-c)*level, p.blend));
        };
      }
    }, true),
    // @only freeze
    freeze: effect({
      name:'Spectral freeze',
      about:'Hold a chord in midair. The strongest frequencies at capture become a sustained pad. CV transposes it.',
      patch:'Play a chord and switch Hold on, or keep Gate high. Turn up Drift for slow beating. Release for live sound.',
      ins:{gate:'gate'},
      knobs:{hold:['Hold', ['Live', 'Freeze'], 0], drift:percent('Drift', .21), blend:percent('Blend', .81)},
      tips:{hold:'Captures once as Hold or Gate rises. Starting on silence waits for the first sound.',
        drift:'Slowly detune the captured partials by different amounts.'},
      create: spectral
    }),
    // @only chop
    chop: effect({
      name:'Rhythm chopper',
      about:'Carves rhythmic dropouts and stutters into any sound — great over a looping or reversed sample, or a sustained drone.',
      patch:'Patch a Sampler or Chord drone into In and optionally connect Clock tick to Clock. Raise Dropout to carve more silent gaps.',
      ins:{clock:'gate'},
      knobs:{
        drop:percent('Dropout', .5),
        pattern:['Style', ['Random drop', 'Alternate', 'Stutter 3', 'Every 4th'], 0],
        gate:['Open time', .12, .95, .01, .58, '%'],
        edge:['Softness', .002, .08, .001, .012, 's', true],
        blend:percent('Blend', 1)
      },
      tips:{
        drop:'How often slices drop out (or how deeply the sound ducks). CV shifts dropout intensity.',
        pattern:'Random drop skips slices unpredictably; the other styles repeat a steady rhythmic slice pattern.',
        gate:'How long each open slice lasts before fading down.',
        edge:'Fade softness at every slice edge so dropouts never click.',
        blend:'At 100% dropouts cut to silence; lower values create a gentle pumping pulse.'
      },
      create(sr, seed) {
        let a = seed | 0;
        const draw = () => {
          a = (a + 0x6d2b79f5) | 0;
          let b = Math.imul(a ^ (a >>> 15), 1 | a);
          b ^= b + Math.imul(b ^ (b >>> 7), 61 | b);
          return ((b ^ (b >>> 14)) >>> 0) / 4294967296;
        };
        let wasHigh = false, lastGrid = -1, step = -1, stepDur = .5, stepStart = 0, dropped = false;
        let env = 1, lastEdge = -1, slew = 1;
        return function tick(i, p, o, c) {
          const dropAmt = clamp(p.drop + .5 * i.cv);
          let trig = false;
          if (c.connected.clock) {
            const high = i.clock > .5;
            if (high && !wasHigh) {
              trig = true;
              const d = c.beat - stepStart;
              if (d > .02 && d < 8) stepDur = d;
              stepStart = c.beat;
            }
            wasHigh = high;
          } else {
            const grid = Math.floor(c.beat * 2);
            if (grid !== lastGrid) {
              lastGrid = grid;
              trig = true;
              stepDur = .5;
              stepStart = grid * .5;
            }
          }
          if (trig) {
            step++;
            if (p.pattern === 0) dropped = draw() < dropAmt;
            else if (p.pattern === 1) dropped = (step & 1) === 1 && dropAmt > .02;
            else if (p.pattern === 2) dropped = (step % 3) === 2 && dropAmt > .02;
            else dropped = (step & 3) === 3 && dropAmt > .02;
          }
          const frac = stepDur > 0 ? (c.beat - stepStart) / stepDur : 0;
          const want = dropped ? (1 - dropAmt * (p.pattern === 0 ? 1 : 1)) : (frac < p.gate ? 1 : 0);
          if (lastEdge !== p.edge) {
            lastEdge = p.edge;
            slew = 1 - Math.exp(-1 / (sr * lastEdge));
          }
          env += slew * (want - env);
          o.out = mix(i.in, i.in * env, p.blend);
        };
      }
    }),
    // @only ladder
    ladder: effect({
      name:'Vintage ladder',
      about:'A steep, warm four-stage low-pass filter inspired by classic analog synths. Drive warms the tone inside the filter; Resonance adds a singing peak.',
      patch:'Feed a bright saw, supersaw, or drone into In. Raise Resonance and sweep Cutoff slowly with an LFO or envelope.',
      ins:{env:'cv'},
      knobs:{
        cutoff:knobHz('Cutoff', 28, 16000, 780),
        res:percent('Resonance', .38),
        drive:percent('Drive', .35),
        depth:['Depth', -4, 4, .01, 1.5, 'oct']
      },
      tips:{
        cutoff:'Where the steep 4-stage roll-off begins. Lower values sound deep and creamy.',
        res:'Boosts the edge around Cutoff — high settings sing warmly without losing low bass.',
        drive:'Gently saturates the signal entering the filter for rich analog weight.',
        depth:'How many octaves CV sweeps Cutoff. Env adds a separate two-octave push.'
      },
      create(sr) {
        let s1 = 0, s2 = 0, s3 = 0, s4 = 0, prevIn = 0;
        return function tick(i, p, o) {
          const freq = p.cutoff * 2 ** clamp(p.depth * i.cv + 2 * i.env, -9, 9);
          const f = clamp(freq / (sr * 2), 8 / (sr * 2), .22);
          const g = Math.tan(Math.PI * f);
          const G = g / (1 + g);
          const k = 3.85 * p.res;
          const drv = 1 + 3.2 * p.drive;
          const comp = 1 + .45 * p.res;
          const x0 = .5 * (prevIn + i.in);
          prevIn = i.in;
          // 2x oversampled 4-pole saturating ladder stages
          for (let pass = 0; pass < 2; pass++) {
            const x = pass === 0 ? x0 : i.in;
            const u = Math.tanh(drv * (x * comp - k * s4));
            const v1 = (u - s1) * G; const y1 = v1 + s1; s1 = y1 + v1;
            const v2 = (Math.tanh(y1) - s2) * G; const y2 = v2 + s2; s2 = y2 + v2;
            const v3 = (Math.tanh(y2) - s3) * G; const y3 = v3 + s3; s3 = y3 + v3;
            const v4 = (Math.tanh(y3) - s4) * G; const y4 = v4 + s4; s4 = y4 + v4;
          }
          o.out = s4 / (1 + .65 * p.drive);
        };
      }
    }),
    // @only tube
    tube: effect({
      name:'Tube warmth',
      about:'Adds silky vacuum-tube warmth, gentle low-end weight, and soft harmonic glow — much smoother and subtler than Overdrive or Fuzz.',
      patch:'Place after a drone, chord, or final mixer to glue voices together with warm analog sheen.',
      knobs:{
        warmth:percent('Warmth', .52),
        bias:percent('Glow', .38),
        tone:percent('Tone', .62),
        blend:percent('Blend', .88)
      },
      tips:{
        warmth:'How warmly the tube rounds peaks and adds gentle fullness.',
        bias:'Adds asymmetric even harmonics for a richer, glowing midrange.',
        tone:'Tilts the transformer brightness from dark velvet to airy sheen.'
      },
      create(sr) {
        const dcK = pole(sr, 18), lowK = pole(sr, 140), sagK = pole(sr, 9);
        let prev = 0, dc = 0, low = 0, lp = 0, sag = 0;
        function stage(x, drv, bias) {
          const v = x * drv + bias;
          return v / (1 + Math.abs(v) * (v >= 0 ? .82 : 1.08));
        }
        return function tick(i, p, o) {
          const x = i.in;
          const w = clamp(p.warmth + .4 * i.cv);
          sag += sagK * (Math.abs(x) - sag);
          const drv = (1 + 4.8 * w * w) / (1 + .55 * sag);
          const bias = .34 * p.bias * w;
          const b0 = stage(0, drv, bias);
          // 2x oversampled asymmetric tube curve
          const y0 = stage(.5 * (prev + x), drv, bias) - b0;
          const y1 = stage(x, drv, bias) - b0;
          prev = x;
          const y = .5 * (y0 + y1);
          dc += dcK * (y - dc);
          const clean = y - dc;
          low += lowK * (clean - low);
          const k = pole(sr, 2400 * 7 ** p.tone);
          lp += k * (clean + .18 * w * low - lp);
          const out = lp * (1.25 / (1 + .75 * w));
          o.out = mix(x, out, p.blend);
        };
      }
    })
  // @only shared
  };
  return modules;

  // @only freeze
  function spectral(sr) {
    // A single Hann-windowed FFT on capture. Slice every phase of analysis
    // across samples so no render block must run an entire transform.
    const N = sr > 64000 ? 8192 : 4096, half = N >> 1, mask = 2*N-1, count = 24;
    const bank = n => new Float64Array(n);
    const history = new Float32Array(2*N), rev = new Uint16Array(N);
    const re = bank(N), im = bank(N), window = bank(N), mag = bank(half+1);
    const real = bank(half), imag = bank(half);
    for (let k = 0; k < N; k++) {
      rev[k] = (rev[k>>1]>>1) | ((k&1)*half);
      window[k] = .5 - .5*cos(tau*k/N);
      if (k < half) {
        real[k] = cos(tau*k/N);
        imag[k] = -sin(tau*k/N);
      }
    }
    const peaks = new Uint16Array(count), amp = bank(count), omega = bank(count);
    const u = bank(count), v = bank(count), du = bank(count), dv = bank(count);
    let j = 0, stage = 0, span = 0, pos = 0, origin = 0, quietest = 0;
    let held = false, ready = false, capture = -1, level = 0, activity = 0, active = 0, cv = 0;
    const smooth = pole(sr, 28), follow = pole(sr, 45);
    function tune(n, drift) {
      const detune = 1 + .009*drift*sin(.89*(pos/sr)*(1+n*.119) + n*2.1);
      const step = Math.min(2.96, omega[n] * 2**cv * detune);
      du[n] = cos(step);
      dv[n] = sin(step);
    }
    function analyze(drift) {
      let end = j + 96;
      if (stage === 1) {
        if (end > N) end = N;
        for (; j < end; j++) {
          re[rev[j]] = history[(origin+j)&mask] * window[j];
          im[rev[j]] = 0;
        }
        if (j === N) { stage++; span = 1; j = 0; }
      } else if (stage === 2) {
        if (end > half) end = half;
        for (; j < end; j++) {
          const k = j & (span-1), a = 2*j-k, b = a+span, t = k*half/span;
          const x = re[b]*real[t] - im[b]*imag[t], y = re[b]*imag[t] + im[b]*real[t];
          re[b] = re[a] - x;
          im[b] = im[a] - y;
          re[a] += x;
          im[a] += y;
        }
        if (j === half) {
          span *= 2;
          if (span === N) stage++;
          j = 0;
        }
      } else if (stage === 3) {
        if (end > half+1) end = half+1;
        for (; j < end; j++) mag[j] = re[j]*re[j] + im[j]*im[j];
        if (j === half+1) {
          peaks.fill(0);
          mag[0] = 0;
          quietest = 0;
          j = 1;
          stage++;
        }
      } else {
        if (end > half) end = half;
        for (; j < end; j++) {
          if (mag[j] < mag[j-1] || mag[j] <= mag[j+1] || mag[j] <= mag[peaks[quietest]]) continue;
          peaks[quietest] = j;
          for (let n = 0; n < count; n++) if (mag[peaks[n]] < mag[peaks[quietest]]) quietest = n;
        }
        if (j !== half) return;
        // Interpolate between bins to avoid tuning every note to the FFT grid.
        let energy = 0;
        for (let n = 0; n < count; n++) {
          const k = peaks[n];
          if (!k) { amp[n] = 0; continue; }
          const l = Math.sqrt(mag[k-1]), m = Math.sqrt(mag[k]), r = Math.sqrt(mag[k+1]);
          // Invert the main lobe of the Hann window at the two adjacent bins.
          const delta = clamp(2*(r-l)/(2*m+l+r), -.5, .5);
          const a = Math.PI*delta;
          omega[n] = tau*(k+delta)/N;
          amp[n] = 4/N * m * (Math.abs(a) < 1e-6 ? 1 : a*(1-delta*delta)/sin(a));
          energy += amp[n]*amp[n];
          const angle = Math.atan2(im[k], re[k]) + Math.PI*delta + omega[n]*(pos-origin-N);
          u[n] = cos(angle);
          v[n] = sin(angle);
          tune(n, drift);
        }
        ready = energy > 1e-10;
        stage = 0;
      }
    }
    return function tick(i, p, o) {
      history[pos++ & mask] = i.in;
      activity += follow * (Math.abs(i.in) - activity);
      active = activity > 1e-5 ? Math.min(active + 1, N) : 0;
      const on = !!p.hold || i.gate > .5;
      if (!on) {
        capture = -1;
        stage = 0;
      } else {
        if (!held) ready = false;
        if (!ready && !stage && capture < 0 && active)
          capture = pos + Math.max(N-active, level > .001 ? Math.ceil(sr*.031) : 0);
        if (pos === capture) {
          origin = pos - N;
          stage = 1;
          capture = -1;
          j = 0;
        }
        if (stage) analyze(p.drift);
      }
      held = on;
      level += smooth * ((on && ready ? 1 : 0) - level);
      cv += follow * (clamp(i.cv, -3, 3) - cv);
      if (level < 1e-6) {
        o.out = i.in;
        return;
      }
      // Rotate only the captured peaks. Amortize coefficient updates over time.
      tune(pos % count, p.drift);
      let sample = 0;
      for (let n = 0; n < count; n++) {
        if (amp[n] === 0) continue;
        sample += amp[n]*u[n];
        const x = u[n]*du[n] - v[n]*dv[n];
        v[n] = u[n]*dv[n] + v[n]*du[n];
        u[n] = x;
      }
      o.out = mix(i.in, sample, level*p.blend);
    };
  }
// @only shared
}
