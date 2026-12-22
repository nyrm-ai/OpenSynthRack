// Mono in, stereo out. Keep this instance alive across steps and phrase wraps.
// No dependencies: the audio worklet receives Space.toString().
class Space {
  constructor(sr) {
    this.sr = sr;
    this.left = this.right = this.pos = 0;
    const pole = hz => 1 - Math.exp(-2 * Math.PI * hz / sr);
    this.ether = pole(4450);
    this.rumble = pole(80);
    this.damping = pole(5650);
    this.bass = pole(135);

    const echoSize = 2 ** Math.ceil(Math.log2(sr + 2));
    this.echoMask = echoSize - 1;
    this.echoL = new Float32Array(echoSize);
    this.echoR = new Float32Array(echoSize);
    this.lowL = this.lowR = this.dcL = this.dcR = 0;

    // Four lossless allpasses scatter the attack before the hall.
    this.diff = [1.39, 3.61, 6.73, 10.37].map(ms =>
      new Float32Array(Math.round(ms * sr / 1000) | 1));
    this.head = new Int32Array(4);
    this.high = this.low = 0;

    // Eight slowly moving read heads share a write index. Offset each line in
    // one buffer so every read can wrap locally with the same bit mask.
    this.size = 2 ** Math.ceil(Math.log2(.076 * sr + 2));
    this.lines = new Float32Array(this.size * 8);
    this.mid = [27.71, 31.27, 36.89, 41.53, 46.33, 53.61, 61.79, 69.73];
    this.rate = [.211, .139, .281, .173, .329, .193, .257, .117];
    this.delay = new Float64Array(8);
    this.slope = new Float64Array(8);
    this.tap = new Float64Array(8);
    for (let i = 0; i < 8; i++) {
      this.mid[i] *= sr / 1000;
      this.rate[i] *= 2 * Math.PI / sr;
      this.delay[i] = this.mid[i] + .00065 * sr * Math.sin(i * 2.4);
    }
  }

  tick(x, seconds, feedback, wet, hall) {
    const p = this.pos++;
    const time = this.sr * seconds;
    const whole = time | 0, f = time - whole;
    const m = this.echoMask, a = (p - whole) & m, b = (a - 1) & m;
    const L = this.echoL, R = this.echoR;
    this.lowL += this.ether * (L[a] + f * (L[b] - L[a]) - this.lowL);
    this.lowR += this.ether * (R[a] + f * (R[b] - R[a]) - this.lowR);
    this.dcL += this.rumble * (this.lowL - this.dcL);
    this.dcR += this.rumble * (this.lowR - this.dcR);
    const l = this.lowL - this.dcL, r = this.lowR - this.dcR;
    L[p & m] = x + feedback * r;
    R[p & m] = feedback * l;

    // Leave a little of each bounce in the opposite ear on headphones.
    const dry = x * (1 - wet);
    const left = dry + wet * (.9 * l + .1 * r);
    const right = dry + wet * (.9 * r + .1 * l);

    // Excite the hall from both channels. Low notes retain a dry center.
    this.low += this.ether * (.5 * (left + right) - this.low);
    this.high += this.bass * (this.low - this.high);
    let send = this.low - this.high;
    for (let i = 0; i < 4; i++) {
      const line = this.diff[i], j = this.head[i];
      const gain = i & 1 ? -.63 : .68;
      const y = line[j] - gain * send;
      line[j] = send + gain * y;
      this.head[i] = j + 1 === line.length ? 0 : j + 1;
      send = y;
    }

    // Interpolate both delay times and audio. Updating the oscillator
    // targets every 64 samples keeps trigonometry off the hot path.
    if ((p & 63) === 0) {
      for (let i = 0; i < 8; i++) {
        const target = this.mid[i] + .00065 * this.sr *
          Math.sin((p + 64) * this.rate[i] + i * 2.4);
        this.slope[i] = (target - this.delay[i]) / 64;
      }
    }
    const data = this.lines, t = this.tap, size = this.size, mask = size - 1;
    for (let i = 0; i < 8; i++) {
      const d = this.delay[i], n = d | 0, offset = i * size;
      this.delay[i] += this.slope[i];
      const u = data[offset + ((p - n) & mask)];
      const v = data[offset + ((p - n - 1) & mask)];
      t[i] += this.damping * (u + (v - u) * (d - n) - t[i]);
    }

    // Hadamard butterfly. Each pass mixes all eight paths with no net
    // energy gain, then loses 9% amplitude plus high-frequency damping.
    const a0 = t[0]+t[1], a1 = t[0]-t[1], a2 = t[2]+t[3], a3 = t[2]-t[3];
    const a4 = t[4]+t[5], a5 = t[4]-t[5], a6 = t[6]+t[7], a7 = t[6]-t[7];
    const b0 = a0+a2, b1 = a1+a3, b2 = a0-a2, b3 = a1-a3;
    const b4 = a4+a6, b5 = a5+a7, b6 = a4-a6, b7 = a5-a7;
    const g = .91 * Math.SQRT1_2 * .5;
    const s = send * Math.SQRT1_2 * .5;
    let j = p & mask;
    data[j]         = g * (b0+b4) + s;
    data[j += size] = g * (b1+b5) - s;
    data[j += size] = g * (b2+b6) + s;
    data[j += size] = g * (b3+b7) + s;
    data[j += size] = g * (b0-b4) - s;
    data[j += size] = g * (b1-b5) - s;
    data[j += size] = g * (b2-b6) + s;
    data[j += size] = g * (b3-b7) + s;

    const direct = 1 - .24 * hall;
    this.left = direct * left + .64 * hall * (b2 + b6);
    this.right = direct * right + .64 * hall * (b1 - b5);
  }
}
