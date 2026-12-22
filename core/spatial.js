// These sinks sum straight into the physical bus. The host clears it once per
// sample, scales and limits the sum. Keep this factory worklet-serializable.
function spatial() {
  const category = "Mix & space";
  const level = () => ["Level", 0, 1, .01, .8, "%"];
  const clamp = (v, min = 0) => Math.max(min, Math.min(1, v));
  const stereo = {mode:"stereo", map:[0,1], lfe:-1};
  const mono = {mode:"mono", map:[0], lfe:-1};
  const layout = c => c.layout || (c.bus.length === 1 ? mono : stereo);

  // Two gentle low-pass stages for the optional bass send. Mains stay full range.
  function subFilter(sr) {
    const k = 1 - Math.exp(-2 * Math.PI * 110 / sr);
    let a = 0, b = 0;
    return signal => {
      a += k * (signal - a);
      b += k * (a - b);
      return b;
    };
  }

  // @only shared
  return {
    // @only output
    output: {
      name:"Stereo Out", category,
      about:"Send a stereo pair to the front speakers. A single cable plays in the middle. All outputs share the master volume.",
      patch:"Connect a stereo effect to Left and Right, or plug a single voice into Left.",
      ins:{left:"audio",right:"audio"}, outs:{},
      knobs:{level:level(), width:["Width",0,2,.01,1,"%"]},
      tips:{width:"100% preserves stereo. Turn down to narrow it to mono. Above 100% emphasizes the difference between the channels."},
      create(sr) {
        const sub = subFilter(sr);
        return function tick(i,p,o,c) {
          const room = layout(c), map = room.map, bus = c.bus;
          const leftOnly = c.connected.left && !c.connected.right;
          const rightOnly = c.connected.right && !c.connected.left;
          const single = leftOnly || rightOnly;
          const mid = p.level * (single ? (leftOnly ? i.left : i.right) : .5 * (i.left + i.right));
          if (map.length === 1) {
            bus[map[0]] += mid;
          } else {
            const side = single ? 0 : .5 * (i.left - i.right) * p.level * p.width;
            const gain = single ? Math.SQRT1_2 : 1 / Math.max(1, p.width);
            bus[map[0]] += gain * (mid + side);
            bus[map[1]] += gain * (mid - side);
            if (room.lfe >= 0) bus[map[room.lfe]] += .3 * sub(mid);
          }
        };
      }
    },

    // @only pan
    pan: {
      name:"Spatial Pan", category,
      about:"Place one sound around the listener. Drag the dot or turn X and Y. Distance fades and softens the sound. Add more panners for separate voices.",
      patch:"Connect a voice to In. Patch a slow LFO into X and a second, slower one into Y. Select the speaker layout in settings.",
      ins:{in:"audio",x:"cv",y:"cv",distance:"cv",level:"cv"}, outs:{},
      knobs:{x:["X", -1,1,.01,0], y:["Y",-1,1,.01,0],
        distance:["Distance",0,1,.01,.1,"%"], level:level()},
      tips:{x:"Left to right. X CV adds to this position.",
        y:"Rear to front. On two speakers, moving behind you softens the treble.",
        distance:"Zero is close. At 100% the sound is darker and about 14 dB quieter.",
        level:"Level CV adds to the knob. Start at zero for a positive envelope."},
      create(sr) {
        const sub = subFilter(sr);
        const gain = new Float64Array(8), target = new Float64Array(8);
        const slew = 1 - Math.exp(-1 / (.002 * sr));
        const maxLag = .00062 * sr;
        const ring = new Float32Array(2 ** Math.ceil(Math.log2(maxLag + 4)));
        const mask = ring.length - 1;
        let write = 0, previous, control = 0, lastX, lastY, lastD;
        let tone = 0, filter = 0, wantFilter = 0, volume = 0;
        let lag = 0, wantLag = 0, distance = 1, wantDistance = 1;
        let shadowL = 0, shadowR = 0;
        const shadow = 1 - Math.exp(-2 * Math.PI * 2600 / sr);
        function read(delay) {
          const n = delay | 0, f = delay - n, a = ring[(write-n) & mask];
          return a + f * (ring[(write-n-1) & mask] - a);
        }
        function position(room, x, y, d) {
          const n = room.map.length;
          wantDistance = 1 / (1 + 4*d);
          const rear = Math.max(0,-y);
          wantFilter = 1 - Math.exp(-2 * Math.PI * 19000 * Math.pow(.12,d) * (1 - .78*rear) / sr);
          if (n === 1) {
            target[0] = 1;
          } else if (room.mode === "custom" || n > 3) {
            // Normalized inverse-square weights give arbitrary floor plans
            // smooth motion and unit summed gain squared, even at the center.
            let power = 0;
            for (let j = 0; j < n; j++) {
              const xy = room.positions[j];
              const dx = x - xy[0], dy = y - xy[1];
              const w = j === room.lfe ? 0 : 1 / (.00001 + dx*dx + dy*dy);
              target[j] = w;
              power += w*w;
            }
            const norm = 1 / Math.sqrt(power);
            for (let j = 0; j < n; j++) target[j] *= norm;
          } else {
            const angle = Math.PI * .25 * (1 + x * (room.binaural ? .52 : 1));
            target[0] = Math.cos(angle);
            target[1] = Math.sin(angle);
            wantLag = x * maxLag;
          }
        }
        return function tick(i,p,o,c) {
          const room = layout(c), bus = c.bus, map = room.map;
          const fresh = room !== previous;
          if (fresh || --control <= 0) {
            control = 8;
            const x = clamp(p.x + i.x, -1), y = clamp(p.y + i.y, -1);
            const d = clamp(p.distance + i.distance);
            if (fresh || x !== lastX || y !== lastY || d !== lastD) {
              // A rewired graph can reuse this sink in a new layout. Clear
              // unused gain slots before a surround speaker becomes a sub.
              if (fresh) {
                target.fill(0);
                if (room.binaural && !previous?.binaural) {
                  ring.fill(0);
                  shadowL = shadowR = 0;
                }
              }
              position(room,x,y,d);
              lastX = x; lastY = y; lastD = d;
              if (fresh) {
                previous = room;
                gain.set(target);
                lag = wantLag;
                filter = wantFilter;
                distance = wantDistance;
                volume = clamp(p.level + i.level);
              }
            }
          }
          volume += slew * (clamp(p.level + i.level) - volume);
          distance += slew * (wantDistance - distance);
          filter += slew * (wantFilter - filter);
          tone += filter * (i.in - tone);
          const sample = tone * volume * distance;
          if (room.binaural) {
            // Compact head model: delay the far ear and roll off its treble.
            // Interpolated taps allow a moving source without integer steps.
            lag += slew * (wantLag - lag);
            ring[write] = sample;
            const left = read(Math.max(0,lag)), right = read(Math.max(0,-lag));
            write = (write + 1) & mask;
            shadowL += shadow * (left - shadowL);
            shadowR += shadow * (right - shadowR);
            gain[0] += slew * (target[0] - gain[0]);
            gain[1] += slew * (target[1] - gain[1]);
            bus[map[0]] += gain[0] * (left + Math.max(0,lag/maxLag) * (shadowL-left));
            bus[map[1]] += gain[1] * (right + Math.max(0,-lag/maxLag) * (shadowR-right));
          } else {
            for (let j = 0; j < map.length; j++) {
              gain[j] += slew * (target[j] - gain[j]);
              bus[map[j]] += gain[j] * sample;
            }
            if (room.lfe >= 0) bus[map[room.lfe]] += .3 * sub(sample);
          }
        };
      }
    },

    // @only direct
    direct: {
      name:"Direct Out", category,
      about:"Send one voice to a numbered speaker in the current layout. Check the channel map in speaker settings.",
      patch:"Plug a bass voice into In and choose the subwoofer slot. An unavailable speaker folds into the front pair.",
      ins:{in:"audio"}, outs:{},
      knobs:{channel:["Channel",1,8,1,1], level:level()},
      tips:{channel:"Select a logical speaker, numbered from 1. The global channel map assigns its device output."},
      create(sr) {
        const sub = subFilter(sr);
        const slew = 1 - Math.exp(-1 / (.002 * sr));
        const gain = new Float64Array(8), target = new Float64Array(8);
        let previous, channel = -1, bass = 0, wantBass = 0;
        return function tick(i,p,o,c) {
          const room = layout(c), map = room.map, bus = c.bus;
          const slot = Math.round(p.channel) - 1;
          if (previous !== room || channel !== slot) {
            target.fill(0);
            channel = slot;
            wantBass = slot === room.lfe || (room.fallback && slot === room.requestedLfe) ? 1 : 0;
            if (slot < map.length && slot >= 0) {
              target[slot] = 1;
            } else if (map.length === 1) {
              target[0] = 1;
            } else {
              const pos = room.requestedPositions && room.requestedPositions[slot];
              const x = wantBass ? 0 : pos ? pos[0] : slot < 4 ? 0 : (slot % 2 ? 1 : -1);
              target[0] = Math.sqrt((1-x)*.5);
              target[1] = Math.sqrt((1+x)*.5);
            }
            if (previous !== room) {
              gain.set(target);
              bass = wantBass;
              previous = room;
            }
          }
          const sample = i.in * p.level;
          const low = sub(sample);
          bass += slew * (wantBass - bass);
          for (let j = 0; j < map.length; j++) {
            gain[j] += slew * (target[j] - gain[j]);
            bus[map[j]] += gain[j] * (j === room.lfe ? low : sample + bass*(low-sample));
          }
        };
      }
    }
  // @only shared
  };
}
