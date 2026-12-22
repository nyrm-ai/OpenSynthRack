'use strict';
// Headless verification for OpenSynthRack features:
// 1) Glitch-free live in-place patching (no fade dip!)
// 2) Multi-variable game state API & State Mapper hysteresis
// 3) Recorder.processTake trimming, normalization & 48kHz resampling
// 4) 180-second soak test & 60-second stereo WAV render of "The Undertow"
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');

const root = path.join(__dirname, '..');
const files = [
  'space',
  'core/sources', 'core/expressions','core/music','core/acoustic','core/patterns', 'core/effects', 'core/spatial',
  'core/project', 'core/speakers', 'core/bank', 'core/host', 'core/recorder'
];
const code = files.map(f => fs.readFileSync(path.join(root, f + '.js'), 'utf8')).join('\n');
const { Library, Project, Speakers, factoryBank, prepareGraph, PerformanceEngine, stereoPCM, Recorder } =
  Function(code + '\nreturn { Library, Project, Speakers, factoryBank, prepareGraph, PerformanceEngine, stereoPCM, Recorder };')();

const stereo = Speakers.resolve({ mode: 'stereo' }, 2);
const sr = 48000;
const block = 128;

// 1. Verify glitch-free live in-place patching (zero fade dip when toggling steps or switches)
{
  const p = Project.normalize(factoryBank(Library)[1], Library); // Beginner Rack
  const engine = new PerformanceEngine(sr, prepareGraph(p, stereo));
  const ch = [new Float32Array(block), new Float32Array(block)];
  for (let i = 0; i < 60; i++) engine.process(ch);
  assert.equal(engine.fade, 1);
  assert.equal(engine.swap, null);
  const steps = p.modules.find(m => m.id === 'notes').steps.slice();
  steps[1] = 62;
  engine.message({ type: 'patch', id: 'notes', data: { steps } });
  engine.message({ type: 'param', id: 'tone', key: 'wave', value: 1 });
  assert.equal(engine.swap, null, 'In-place patch must NOT trigger swap');
  engine.process(ch);
  assert.equal(engine.fade, 1, 'In-place patch must NOT dip master fade');
}

// 2. Verify live named game-state API + State Mapper curve, glide, and hysteresis
{
  const p = Project.normalize({
    version: 2, name: 'State test', bpm: 100, master: .8,
    modules: [
      { id: 'st', type: 'state', params: { source: 2, amount: 0, curve: 0, glide: .02, threshold: .55, sync: 0 } },
      { id: 'osc', type: 'osc', params: { wave: 2, tune: -12, color: .8 } },
      { id: 'flt', type: 'filter', params: { cutoff: 260, q: 1.5, depth: 3 } },
      { id: 'out', type: 'output', params: { level: .8 } }
    ],
    cables: [['osc.out', 'flt.in'], ['st.out', 'flt.cv'], ['flt.out', 'out.left']]
  }, Library);
  const engine = new PerformanceEngine(sr, prepareGraph(p, stereo));
  const ch = [new Float32Array(block), new Float32Array(block)];
  engine.message({ type: 'state', name: 'danger', value: 0.1 });
  for (let i = 0; i < 40; i++) engine.process(ch);
  const node = engine.graph.ids.get('st');
  assert(node.o.out < 0.2 && node.o.gate === 0, 'Low danger should stay below threshold');
  engine.message({ type: 'state', name: 'danger', value: 0.85 });
  for (let i = 0; i < 40; i++) engine.process(ch);
  assert(node.o.out > 0.75 && node.o.gate === 1, 'High danger should cross threshold and fire gate');
  // Hysteresis check: dropping right onto threshold (0.55) should keep gate ON (above 0.55 - 0.03 = 0.52)
  engine.message({ type: 'state', name: 'danger', value: 0.54 });
  for (let i = 0; i < 40; i++) engine.process(ch);
  assert.equal(node.o.gate, 1, 'Hysteresis must prevent chatter right at threshold');
  engine.message({ type: 'state', name: 'danger', value: 0.45 });
  for (let i = 0; i < 40; i++) engine.process(ch);
  assert.equal(node.o.gate, 0, 'Dropping below hysteresis band must release gate');
}

// 3. Verify Recorder.processTake trims silence, normalizes, resamples to 48kHz, and encodes to valid PCM16
{
  const srcSR = 44100;
  const raw = new Float32Array(srcSR); // 1 second: 0.3s silence, 0.4s quiet 440Hz sine, 0.3s silence
  for (let i = Math.round(srcSR * .3); i < Math.round(srcSR * .7); i++) {
    raw[i] = 0.12 * Math.sin(2 * Math.PI * 440 * i / srcSR);
  }
  const processed = Recorder.processTake(raw, srcSR, { trim: true, normalize: true });
  assert(processed.length > 18000 && processed.length < 28000, 'Expected trimmed resampled length ~21500, got ' + processed.length);
  let pk = 0;
  for (let i = 0; i < processed.length; i++) pk = Math.max(pk, Math.abs(processed[i]));
  assert(pk > 0.8 && pk <= 0.95, 'Expected normalized peak ~0.9, got ' + pk);
  const encoded = Project.encode(processed);
  assert.equal(Project.decode(encoded).length, processed.length);
}

// 4. Verify "The Undertow" (180-second soak + binaural stereo decorrelation + deterministic seed + 60s WAV)
{
  const undertow = factoryBank(Library).find(p => p.name === 'The Undertow');
  assert(undertow, 'Missing The Undertow factory preset');
  const norm = Project.normalize(undertow, Library);
  assert.deepEqual(Project.parse(Project.stringify(norm, Library), Library), norm);

  function soak(seconds) {
    const engine = new PerformanceEngine(sr, prepareGraph(norm, stereo));
    const ch = [new Float32Array(block), new Float32Array(block)];
    const hash = createHash('sha256');
    const sections = [];
    let peak = 0, energy = 0, lrDiff = 0, silent = 0;
    for (let sec = 0; sec < seconds; sec++) {
      let win = 0;
      for (let j = 0; j < sr; j += block) {
        engine.process(ch);
        assert(!engine.graph.fault, 'Fault in The Undertow at ' + sec + 's');
        const ix = engine.graph.ids.get('arc').c.step;
        if (sections.at(-1) !== ix) sections.push(ix);
        hash.update(ch[0]); hash.update(ch[1]);
        for (let k = 0; k < block; k++) {
          const l = ch[0][k], r = ch[1][k];
          peak = Math.max(peak, Math.abs(l), Math.abs(r));
          win += l * l + r * r;
          lrDiff += (l - r) * (l - r);
        }
      }
      const wRms = Math.sqrt(win / (2 * sr));
      if (wRms < 1e-4) silent++;
      energy += win;
    }
    return {
      digest: hash.digest('hex'),
      peak: +peak.toFixed(4),
      rms: +Math.sqrt(energy / (2 * seconds * sr)).toFixed(4),
      stereoWidth: +Math.sqrt(lrDiff / (seconds * sr)).toFixed(4),
      sections,
      silent
    };
  }

  const run1 = soak(180);
  const run2 = soak(180);
  assert.equal(run1.digest, run2.digest, 'The Undertow must be seed-deterministic');
  assert(run1.peak <= .7801 && run1.rms > .02, 'Unexpected levels: ' + JSON.stringify(run1));
  assert(run1.stereoWidth > .02, 'Expected true binaural/stereo L-R separation');
  assert.equal(run1.silent, 0, 'No 1-second window should fall silent');
  assert(run1.sections.length >= 4, 'Expected multiple asymmetric Markov section transitions');

  // Compare the offline WAV with the distributed audition.
  const wavBytes = Buffer.from(stereoPCM(prepareGraph(norm, stereo), 60, 48000));
  const outPath = path.join(root, 'auditions', 'Studio', 'The Undertow.wav');
  assert(wavBytes.equals(fs.readFileSync(outPath)), 'The Undertow render changed');

  console.log({
    glitchFreePatch: 'ok',
    stateHysteresis: 'ok',
    recorderDSP: 'ok',
    undertow180s: run1,
    wavRendered: outPath + ' (' + wavBytes.length + ' bytes)'
  });
}
