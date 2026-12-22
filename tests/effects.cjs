// Run node tests/effects.cjs from any directory. No speaker output or input devices.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const source = load('space.js') + '\n' + load('core/effects.js');
const factory = new Function(source + '\nreturn [Space, effects]')();
// Match the worklet's source serialization to catch accidental free variables.
const modules = new Function('"use strict";\n' + factory.map(f => f.toString()).join('\n') + '\nreturn effects()')();
const hz = 48000, tau = 2 * Math.PI;
const wave = (n, f = 220, sr = hz) => .33 * Math.sin(tau*f*n/sr);
const values = (obj, fn) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, fn(v)]));
function unit(type, overrides = {}, sr = hz) {
  const spec = modules[type], run = spec.create(sr, 3251);
  const p = {...values(spec.knobs, k => k[4] ?? k[2]), ...overrides};
  const i = values(spec.ins, () => 0), o = values(spec.outs, () => 0), c = {connected:{}};
  const out = Object.keys(o)[0];
  return {i, p, o, c, tick(x) { if ('in' in i) i.in = x; run(i, p, o, c); return o[out]; }};
}
function render(u, signal, frames = hz) {
  const a = new Float64Array(frames);
  for (let n = 0; n < frames; n++) a[n] = u.tick(signal(n, u.i, u.p));
  return a;
}
function rms(a, start = 0, end = a.length) {
  start = Math.round(start);
  end = Math.round(end);
  let sum = 0;
  for (let j = start; j < end; j++) sum += a[j]*a[j];
  return Math.sqrt(sum / (end-start));
}
function amplitude(a, f, sr = hz, start = 0, end = a.length) {
  start = Math.round(start);
  end = Math.round(end);
  let re = 0, im = 0;
  for (let j = start; j < end; j++) {
    re += a[j] * Math.cos(tau*f*j/sr);
    im += a[j] * Math.sin(tau*f*j/sr);
  }
  return 2 * Math.hypot(re, im) / (end-start);
}
function near(x, y, tol = 1e-8) {
  assert.ok(Math.abs(x-y) <= tol, 'Expected ' + y + ' +/- ' + tol + ', got ' + x);
}
for (const [name, spec] of Object.entries(modules)) {
  const keys = Object.keys(spec.outs);
  for (const k of keys) assert.ok(!spec.ins[k]);
  for (const edge of [0, 1, 2]) {
    const params = values(spec.knobs, k => Array.isArray(k[1]) ?
      [0, k[2], k[1].length-1][edge] : [k[1], k[4], k[2]][edge]);
    const u = unit(name, params);
    // A silent cable stays silent, even with the polarity or bias controls at a limit.
    for (let n = 0; n < 512; n++) {
      u.i.cv = Math.sin(n*.056);
      u.tick(0);
      for (const k of keys) near(u.o[k], 0);
    }
    for (let n = 0; n < hz; n++) {
      const x = .64*wave(n) + .22*wave(n, 2603);
      u.i.a = x;
      u.i.cv = Math.sin(n*.0009);
      u.i.env = .5 + .5*Math.cos(n*.0007);
      u.tick(x);
      for (const k of keys) assert.ok(Number.isFinite(u.o[k]) && Math.abs(u.o[k]) < 12, name+' '+k);
      if (keys.length === 3) near(u.o.out, .5*(u.o.left + u.o.right));
    }
  }
  if (spec.knobs.blend) {
    const dry = unit(name, {blend:0});
    for (let n = 0; n < 500; n++) near(dry.tick(wave(n)), wave(n));
  }
}
const sum = unit('mix', {a:.7, b:.4, c:.1, d:.2});
Object.assign(sum.i, {a:.2, b:-.8, c:.1, d:.3});
near(sum.tick(), -.11);
function lowPass(cv, env, mode = 0) {
  const u = unit('filter', {cutoff:250, depth:2, q:.707, mode});
  Object.assign(u.i, {cv, env});
  return rms(render(u, n => wave(n, 1000)), hz*.5);
}
near(lowPass(1,0), lowPass(0,1));
assert.ok(lowPass(1,0) > 10*lowPass(0,0));
assert.ok(lowPass(0,0,1) > 10*lowPass(0,0));
assert.ok(lowPass(1,0,3) < .00001);

const driven = render(unit('drive', {gain:.8, tone:.55, trim:-6, blend:1}), n => wave(n));
const third = amplitude(driven, 660, hz, hz/2);
assert.ok(third > .09 && third < .17);
assert.ok(rms(driven) > .18 && rms(driven) < .3);
const ring = unit('ring', {hz:120, blend:1});
const bells = render(ring, n => wave(n));
near(amplitude(bells, 100), .165);
near(amplitude(bells, 340), .165);
ring.c.connected.carrier = true;
ring.i.carrier = -.7;
near(ring.tick(.5), -.35);
const crusher = unit('crush', {bits:3, rate:12000, blend:1});
near(crusher.tick(.41), 1/3);
for (let n = 1; n <= 3; n++) near(crusher.tick(0), 1/3);
near(crusher.tick(0), 0);

const echo = unit('echo', {seconds:.1, feedback:.55, wet:1, hall:0});
for (let n = 0; n <= 9600; n++) {
  const y = echo.tick(+(n === 0));
  if (n < 4800) near(y, 0);
  if (n === 4800) assert.ok(echo.o.left > .1 && echo.o.left > 8*echo.o.right);
  if (n === 9600) assert.ok(echo.o.right > .01 && echo.o.right > 8*echo.o.left);
}
const comb = unit('comb', {hz:200, blend:1});
for (let n = 0; n < 240; n++) near(comb.tick(+(n === 0)), 0);
assert.ok(comb.tick(0) > .2);
const bloom = render(unit('shimmer', {lift:1, decay:1, tone:1, blend:1}), n => n < hz ? wave(n) : 0, 12*hz);
assert.ok(rms(bloom, hz, 2*hz) > .01);
assert.ok(rms(bloom, 11*hz) < rms(bloom, hz, 2*hz)*.025);
const frozen = [];
for (const sr of [44100, 48000, 96000]) {
  const ice = unit('freeze', {drift:0, blend:1}, sr);
  const a = render(ice, (n, i) => {
    i.gate = +(n < sr*1.8);
    i.cv = +(n > sr);
    return n >= sr*.2 && n < sr*.6 ? wave(n, 220, sr) : 0;
  }, 2*sr);
  const root = amplitude(a, 220, sr, sr*.7, sr), octave = amplitude(a, 440, sr, sr*1.2, sr*1.7);
  near(root, .33, .001);
  near(octave, .33, .001);
  near(rms(a, sr*1.95), 0);
  frozen.push({sr, root, octave});
}
console.log('Effects OK', {modules:Object.keys(modules).length, driveRms:rms(driven), third,
  shimmerTail:rms(bloom, hz, 2*hz), shimmerLate:rms(bloom, 11*hz), frozen});
