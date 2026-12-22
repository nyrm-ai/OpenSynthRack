'use strict';
// End-to-end test for stripped-down standalone Game Music Cartridges:
// 1) Tree-shaking (small patch omits unused factories + Space)
// 2) Isolated execution of exported .game.js with ZERO OpenSynthRack source imports
// 3) Audible contrast between "Low HP + Boss around" vs "Low HP + Enemies cleared"
// 4) Custom programmable JS mapper override
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const cli = path.join(root, 'opensynthrack.cjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opensynthrack-cartridge-'));

try {
  // 1. Compile both a huge piece (The Undertow) and a tiny 2-module piece (y06) to verify tree-shaking
  const undertowPath = path.join(tmp, 'undertow.game.js');
  const demoPath = path.join(tmp, 'undertow-test.html');
  const tinyPath = path.join(tmp, 'tiny.game.js');

  const outFull = JSON.parse(execFileSync(process.execPath, [
    cli, 'export-game', 'The Undertow', '--out', undertowPath, '--demo', demoPath
  ], { cwd: root, encoding: 'utf8' }));
  const outTiny = JSON.parse(execFileSync(process.execPath, [
    cli, 'export-game', 'y06', '--out', tinyPath
  ], { cwd: root, encoding: 'utf8' }));

  assert.equal(outFull.ok, true);
  assert.equal(outTiny.ok, true);
  assert(fs.existsSync(demoPath));
  assert.equal(outFull.bytes, fs.statSync(undertowPath).size);
  const notice = fs.readFileSync(path.join(root, 'LICENSE'), 'utf8').replace(/\r\n/g,'\n').trim();
  assert(fs.readFileSync(undertowPath, 'utf8').includes(notice));
  assert(outTiny.bytes < outFull.bytes * 0.65,
    'Expected tree-shaken 2-module cartridge (' + outTiny.bytes + ' B) to be much smaller than full cartridge (' + outFull.bytes + ' B)');
  assert(!fs.readFileSync(tinyPath, 'utf8').includes('class Space'), 'Tiny cartridge should strip Space');
  assert(!fs.readFileSync(undertowPath, 'utf8').includes('Glossary'), 'Cartridge must strip all UI/Glossary code');

  // 2. Load the exported cartridge in TOTAL ISOLATION (no OpenSynthRack core scripts!)
  const createOpenSynthRackMusic = require(undertowPath);
  assert.equal(typeof createOpenSynthRackMusic, 'function');
  assert.equal(typeof createOpenSynthRackMusic.createHeadless, 'function');

  const rig = createOpenSynthRackMusic.createHeadless(48000);
  const threat = rig.update({ hp: .18, boss: true }).params;
  const clear = rig.update({ boss: false }).params;
  for (const key of ['drone.morph','ghostChop.drop','dread.amount'])
    assert(threat[key] > clear[key], key);
  assert(threat['vault.hall'] < clear['vault.hall']);
  assert(!fs.readFileSync(tinyPath,'utf8').includes('Wavetable'));
  const files = ['space','core/sources','core/effects','core/expressions','core/music','core/acoustic','core/patterns','core/spatial','core/speakers',
    'core/project','core/host','core/cartridge','core/studies/kit','core/studies/basics'];
  const env = Function(files.map(f=>fs.readFileSync(path.join(root,f+'.js'),'utf8')).join('\n')
    +'\nreturn {Cartridge, basics:StudyKit.buildBasics(Library,[basicStudies])}')();
  const demo = env.Cartridge.makeDemoHTML('music/score #1.js','<Piano> & Strings');
  assert(demo.includes('music/score%20%231.js'));
  assert(demo.includes('&lt;Piano&gt; &amp; Strings'));
  for(const {project} of env.basics){
    const mod = {exports:{}};
    Function('module',env.Cartridge.compile(project).code)(mod);
    const h = mod.exports.createHeadless(48000);
    h.process([new Float32Array(512),new Float32Array(512)]);
    assert(!h.engine.graph.fault,project.name);
  }

  function renderState(gameState, seconds = 4) {
    const h = createOpenSynthRackMusic.createHeadless(48000, gameState);
    const total = Math.round(48000 * seconds);
    const left = new Float32Array(total), right = new Float32Array(total);
    const ch = [new Float32Array(128), new Float32Array(128)];
    let peak = 0, sumSq = 0;
    for (let off = 0; off < total; off += 128) {
      h.process(ch);
      assert(!h.engine.graph.fault, 'Audio fault in mood ' + h.mood);
      const n = Math.min(128, total - off);
      for (let i = 0; i < n; i++) {
        const l = ch[0][i], r = ch[1][i];
        left[off + i] = l; right[off + i] = r;
        peak = Math.max(peak, Math.abs(l), Math.abs(r));
        sumSq += l * l + r * r;
      }
    }
    return { mood: h.mood, peak: +peak.toFixed(4), rms: +Math.sqrt(sumSq / (2 * total)).toFixed(4), left, right };
  }

  const exploration = renderState({ hp: 1.0, enemies: 0, boss: false });
  const bossBattle = renderState({ hp: 0.8, enemies: 3, boss: true });
  const lowHpBoss = renderState({ hp: 0.18, enemies: 3, boss: true });
  const lowHpCleared = renderState({ hp: 0.18, enemies: 0, boss: false });

  assert.equal(exploration.mood, 'exploration');
  assert.equal(bossBattle.mood, 'boss_battle');
  assert.equal(lowHpBoss.mood, 'low_hp_threat');
  assert.equal(lowHpCleared.mood, 'low_hp_aftermath');

  for (const s of [exploration, bossBattle, lowHpBoss, lowHpCleared]) {
    assert(s.peak <= 0.7801 && s.rms > 0.01, 'Unexpected audio level for ' + s.mood + ': ' + JSON.stringify(s));
  }

  // Prove "Low HP + Boss" vs "Low HP + Enemies Cleared" are unmistakably different in audio!
  let diffSq = 0;
  for (let i = 0; i < lowHpBoss.left.length; i++) {
    const dl = lowHpBoss.left[i] - lowHpCleared.left[i];
    const dr = lowHpBoss.right[i] - lowHpCleared.right[i];
    diffSq += dl * dl + dr * dr;
  }
  const delta = Math.sqrt(diffSq / (2 * lowHpBoss.left.length));
  assert(delta > 0.01, 'Expected clear audible contrast between Low HP + Boss and Low HP + Cleared, got ' + delta);

  // 3. Verify custom programmable JS mapper function
  const custom = createOpenSynthRackMusic.createHeadless(48000, { zone: 'crypt', cursed: true }, (st) => ({
    mood: st.cursed ? 'cursed_crypt' : 'safe_crypt',
    intensity: st.cursed ? 0.92 : 0.25,
    state: { tension: st.cursed ? 0.95 : 0.2 }
  }));
  assert.equal(custom.mood, 'cursed_crypt');
  custom.update({ cursed: false });
  assert.equal(custom.mood, 'safe_crypt');

  console.log({
    undertowBytes: outFull.bytes,
    tinyBytes: outTiny.bytes,
    moods: {
      exploration: { peak: exploration.peak, rms: exploration.rms },
      bossBattle: { peak: bossBattle.peak, rms: bossBattle.rms },
      lowHpBoss: { peak: lowHpBoss.peak, rms: lowHpBoss.rms },
      lowHpCleared: { peak: lowHpCleared.peak, rms: lowHpCleared.rms }
    },
    lowHpThreatVsClearedDelta: +delta.toFixed(5),
    customMapper: 'ok'
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
