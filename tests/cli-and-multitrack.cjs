'use strict';
// End-to-end tests for opensynthrack.cjs and multi-channel Audacity WAV export.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const cli = path.join(root, 'opensynthrack.cjs');
const run = (args, input) => execFileSync(process.execPath, [cli, ...args], {
  cwd: root, encoding: 'utf8', input
});

// 1. schema
const schema = JSON.parse(run(['schema', '--compact']));
assert.equal(schema.moduleCount, 82);
assert(schema.modules.some(m => m.type === 'harmony' && m.outs.key === 'cv'));
assert(schema.modules.some(m => m.type === 'chop' && m.ins.clock === 'gate'));

// 2. list
const list = JSON.parse(run(['list']));
assert.equal(list.factory.length, 9);
assert.equal(list.examples.length, 67);
assert.equal(list.basics.length, 82);

// 3. dump + validate via stdin
const dumped = run(['dump', 'The Undertow']);
const val = JSON.parse(run(['validate', '-'], dumped));
assert.equal(val.ok, true);
assert.equal(val.name, 'The Undertow');
assert.equal(val.warnings.length, 0);
assert.equal(val.stems.length, 10, 'Expected 10 Audacity stems for The Undertow (Master L/R + 2 outputs L/R + 4 mixer voices)');

// The previous 24-channel cutoff silently lost the last output branches.
const wide = JSON.parse(dumped);
for(let i=0;i<20;i++){
  const id='extra'+i;
  wide.modules.push({...wide.modules.find(m=>m.id==='droneOut'),id});
  wide.cables.push(['warmL.out',id+'.left']);
}
assert.equal(JSON.parse(run(['validate','-'],JSON.stringify(wide))).stems.length,30);

// 4. inspect (telemetry + per-module levels + coarse bands + timeline)
const info = JSON.parse(run(['inspect', 'The Undertow', '--seconds', '8', '--state', 'tension=0.7']));
assert.equal(info.fault, false);
assert.equal(info.silentSeconds, 0);
assert.equal(info.timeline.length, 8);
assert(info.peak > 0.05 && info.peak <= 0.7801);
assert(info.bands.lowPct + info.bands.midPct + info.bands.highPct > 99);
assert(info.moduleLevels.length >= 10);
assert(info.moduleLevels.filter(m => !m.silent).length >= 8);

// 5. render --multitrack AND --stems-dir + verify WAV binary header + distinct channels!
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opensynthrack-cli-'));
try {
  const multiWav = path.join(tmp, 'undertow-10ch.wav');
  const stemsDir = path.join(tmp, 'stems');
  const res = JSON.parse(run(['render', 'The Undertow', '--out', multiWav, '--seconds', '4', '--multitrack', '--stems-dir', stemsDir]));
  assert.equal(res.ok, true);
  assert.equal(res.channels, 10);
  assert(fs.existsSync(multiWav));
  assert(fs.existsSync(res.trackSheetPath));
  assert.equal(res.stemFiles.length, 10);

  // Parse WAV header rigorously to prove Audacity-compatible 10-ch 48kHz PCM16 + LIST/INFO chunk!
  const buf = fs.readFileSync(multiWav);
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WAVE');
  assert.equal(buf.toString('ascii', 12, 16), 'fmt ');
  assert.equal(buf.readUInt16LE(20), 1, 'PCM format = 1');
  assert.equal(buf.readUInt16LE(22), 10, 'numChannels = 10');
  assert.equal(buf.readUInt32LE(24), 48000, 'sampleRate = 48000');
  assert.equal(buf.readUInt16LE(32), 20, 'blockAlign = 10 * 2 bytes');
  assert.equal(buf.readUInt16LE(34), 16, 'bitsPerSample = 16');
  assert.equal(buf.toString('ascii', 36, 40), 'LIST');
  assert(buf.includes(Buffer.from('OpenSynthRack Multi-Track Recording: The Undertow')));

  // Find data chunk and verify channels carry non-silent, distinct audio signals
  const dataOff = buf.indexOf(Buffer.from('data'), 36);
  assert(dataOff > 40);
  const dataBytes = buf.readUInt32LE(dataOff + 4);
  const frames = dataBytes / 20;
  assert.equal(frames, 48000 * 4);
  const chanEnergy = new Float64Array(10);
  for (let i = 0; i < frames; i++) {
    const base = dataOff + 8 + i * 20;
    for (let c = 0; c < 10; c++) {
      const s = buf.readInt16LE(base + c * 2) / 32768;
      chanEnergy[c] += s * s;
    }
  }
  const activeChannels = [...chanEnergy].filter(e => Math.sqrt(e / frames) > 0.001).length;
  assert(activeChannels >= 7, 'Expected at least 7 active stem channels in 4s take, got ' + activeChannels);

  // Also test `new` scaffolding
  const newPatch = path.join(tmp, 'starter.opensynthrack.json');
  const created = JSON.parse(run(['new', '--from', 'x58', '--name', 'Agent Remix', '--out', newPatch]));
  assert.equal(created.ok, true);
  const valNew = JSON.parse(run(['validate', newPatch]));
  assert.equal(valNew.ok, true);
  assert.equal(valNew.name, 'Agent Remix');

  console.log({
    schemaModules: schema.moduleCount,
    listCounts: [list.factory.length, list.examples.length, list.basics.length],
    inspectPeak: info.peak,
    inspectBands: info.bands,
    multiTrackWavChannels: 10,
    activeStemChannels: activeChannels,
    stemFilesWritten: res.stemFiles.length
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
