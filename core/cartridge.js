'use strict';
// OpenSynthRack · Game Cartridge compiler.
// Compiles any OpenSynthRack project into a stripped-down, zero-dependency,
// headless JavaScript music runtime (~30-45 KB) with a programmable game-state
// endpoint: music.update({ hp, enemies, boss, ... }) and music.setMapper(fn).
const Cartridge = (() => {
  const FACTORY_MAP = {
    musicModules: () => musicModules, acoustic: () => acoustic,
    sources: () => sources,
    patterns: () => patterns,
    effects: () => effects,
    spatial: () => spatial
  };

  // Discover safe, musically meaningful endpoints inside any project so the
  // default compound game-state mapper works out of the box on ANY composition.
  function discoverEndpoints(project, lib) {
    const endpoints = [];
    const byId = new Map(project.modules.map(m => [m.id, m]));
    const seen = new Set();
    const add = (id, key, label, role) => {
      const tok = id + '.' + key;
      if (seen.has(tok)) {
        // Keep the pin label and the underlying control's game role.
        if (role !== 'macro') endpoints.find(ep => ep.id === id && ep.key === key).role = role;
        return;
      }
      const m = byId.get(id);
      if (!m || !lib[m.type]?.knobs[key]) return;
      const kn = lib[m.type].knobs[key];
      if (Array.isArray(kn[1])) return;
      seen.add(tok);
      endpoints.push({
        id, key, label: label || (m.name + ' · ' + kn[0]), role,
        base: m.params[key], min: kn[1], max: kn[2], step: kn[3], log: !!kn[6]
      });
    };
    for (const macro of project.macros || []) add(macro.id, macro.key, macro.name, 'macro');
    for (const m of project.modules) {
      if (m.bypass) continue;
      if (m.type === 'filter' || m.type === 'ladder') add(m.id, 'cutoff', m.name + ' cutoff', 'filter');
      if (m.type === 'harmony') add(m.id, 'morph', m.name + ' key morph', 'morph');
      if (m.type === 'chop') add(m.id, 'drop', m.name + ' dropout', 'dropout');
      if (m.type === 'drive' || m.type === 'fuzz') add(m.id, 'gain', m.name + ' grit', 'drive');
      if (m.type === 'state') add(m.id, 'amount', m.name + ' level', 'state');
      if (m.type === 'echo') add(m.id, 'hall', m.name + ' hall', 'space');
    }
    return endpoints;
  }

  // Compound game-state translator: handles combinations like
  // "low HP + enemies/boss around" vs "low HP + enemies cleared" cleanly,
  // outputting normalized targets { mood, intensity, state: {...}, params: {...} }.
  function evaluateGameState(gameState, baseProject, endpoints) {
    const g = gameState || {};
    const hp = Number.isFinite(g.hp) ? Math.max(0, Math.min(1, g.hp)) : 1;
    const enemies = Number.isFinite(g.enemies) ? Math.max(0, g.enemies) : 0;
    const boss = !!g.boss;
    const combat = !!g.combat || boss || enemies > 0;
    const lowHp = hp < 0.35;
    const threat = boss ? 1 : Math.min(1, enemies / 4 + (g.combat ? 0.5 : 0));

    let mood = 'exploration';
    let intensity = baseProject.intensity ?? 0.5;
    let tension = 0.35;
    let danger = 0;
    let focus = 0.5;
    let filterScale = 1.0;   // multiplier on base filter cutoff
    let morphTarget = null;  // 0..1 for harmony morph
    let dropBias = 0;        // added to chopper dropout
    let gritBias = 0;        // added to overdrive/fuzz
    let spaceBias = 0;       // added to hall/reverb

    if (lowHp && combat) {
      // Desperate combat: urgent, bright, intense, key pushed toward dark tension
      mood = 'low_hp_threat';
      intensity = Math.min(1, 0.85 + 0.15 * threat);
      tension = 0.95;
      danger = 1.0;
      focus = 0.9;
      filterScale = 1.85;
      morphTarget = 0.95;
      dropBias = 0.28;
      gritBias = 0.22;
      spaceBias = -0.15;
    } else if (lowHp && !combat) {
      // Wounded aftermath (enemies cleared): muffled underwater filter, quiet, eerie space
      mood = 'low_hp_aftermath';
      intensity = 0.16;
      tension = 0.32;
      danger = 0.12;
      focus = 0.25;
      filterScale = 0.42;
      morphTarget = 0.12;
      dropBias = -0.22;
      gritBias = -0.25;
      spaceBias = 0.14;
    } else if (combat) {
      // Active combat / boss (healthy): strong presence, rising tension
      mood = boss ? 'boss_battle' : 'combat';
      intensity = Math.min(1, 0.65 + 0.3 * threat);
      tension = 0.6 + 0.32 * threat;
      danger = 0.5 + 0.45 * threat;
      focus = 0.75;
      filterScale = 1.3 + 0.35 * threat;
      morphTarget = 0.55 + 0.35 * threat;
      dropBias = 0.14 * threat;
      gritBias = 0.12 * threat;
      spaceBias = -0.05;
    } else {
      // Calm exploration: restore baseline mood cleanly
      mood = 'exploration';
      intensity = baseProject.intensity ?? 0.5;
      tension = 0.35;
      danger = 0;
      focus = 0.5;
      filterScale = 1.0;
      morphTarget = null;
      dropBias = 0;
      gritBias = 0;
      spaceBias = 0;
    }

    const params = {};
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    for (const ep of endpoints) {
      const tok = ep.id + '.' + ep.key;
      if (ep.role === 'filter') {
        params[tok] = +clamp(ep.base * filterScale, ep.min, ep.max).toFixed(3);
      } else if (ep.role === 'morph') {
        params[tok] = morphTarget === null ? ep.base : +clamp(morphTarget, ep.min, ep.max).toFixed(3);
      } else if (ep.role === 'dropout') {
        params[tok] = +clamp(ep.base + dropBias, ep.min, ep.max).toFixed(3);
      } else if (ep.role === 'drive') {
        params[tok] = +clamp(ep.base + gritBias, ep.min, ep.max).toFixed(3);
      } else if (ep.role === 'space') {
        params[tok] = +clamp(ep.base + spaceBias, ep.min, ep.max).toFixed(3);
      } else if (ep.role === 'state') {
        params[tok] = +clamp(mood === 'low_hp_aftermath' ? 0.18 : tension, ep.min, ep.max).toFixed(3);
      }
    }

    return {
      mood,
      intensity: +intensity.toFixed(3),
      state: { health: hp, enemies: Math.min(65535,enemies), boss: +boss, danger: +danger.toFixed(3), tension: +tension.toFixed(3), focus: +focus.toFixed(3) },
      params
    };
  }

  // Strip UI/editor fields from the project JSON before baking into a cartridge
  function stripProject(project, lib) {
    const norm = Project.normalize(project, lib);
    return {
      version: 2,
      name: norm.name,
      seed: norm.seed,
      bpm: norm.bpm,
      swing: norm.swing,
      intensity: norm.intensity,
      master: norm.master,
      shelves: [{ id: 's', name: 's' }],
      modules: norm.modules.map(m => {
        const out = { id: m.id, type: m.type, name: m.id, shelf: 's', bypass: m.bypass, collapsed: false, params: { ...m.params } };
        if (m.schema) {
          out.schema=m.schema;
          for(const key of Object.keys(lib[m.type].fields))out[key]=structuredClone(m[key]);
        }
        if (m.steps) { out.steps = m.steps.slice(); out.chance = m.chance.slice(); out.accents = m.accents.slice(); }
        if (m.scenes) out.scenes = structuredClone(m.scenes);
        if (m.pcm) { out.pcm = m.pcm; out.sampleName = m.sampleName || 's'; }
        return out;
      }),
      cables: norm.cables.map(c => c.slice()),
      macros: []
    };
  }

  // Determine the exact minimal subset of DSP factory functions required by this patch
  function requiredFactories(project) {
    const usedTypes = new Set(project.modules.map(m => m.type));
    const groups = {
      musicModules: Object.keys(musicModules()), acoustic: Object.keys(acoustic()),
      sources: Object.keys(sources()),
      patterns: Object.keys(patterns()),
      effects: Object.keys(effects()),
      spatial: Object.keys(spatial())
    };
    const needed = [];
    for (const [name, list] of Object.entries(groups)) {
      if (list.some(t => usedTypes.has(t))) needed.push(name);
    }
    const needsSpace = usedTypes.has('echo');
    return { needed, needsSpace, usedTypes: [...usedTypes] };
  }

  // Factory sections end at the next @only marker. Keep shared helpers and
  // the complete definitions of just the types present in this score.
  function trimFactory(factory, types) {
    let keep = true;
    return factory.toString().split('\n').filter(line => {
      const marker = line.trim().match(/^\/\/ @only (.+)$/);
      if (!marker) return keep;
      keep = marker[1] === 'shared' || marker[1].split(' ').some(t => types.includes(t));
      return false;
    }).join('\n');
  }

  function compile(project, lib = Library) {
    const norm = Project.normalize(project, lib);
    const order = Project.order(norm, lib);
    const stripped = stripProject(norm, lib);
    const endpoints = discoverEndpoints(norm, lib);
    const { needed, needsSpace, usedTypes } = requiredFactories(stripped);

    // Build minimal library assembler containing ONLY the factories this composition needs
    const factoryBlocks = [];
    if (usedTypes.includes("formula")) factoryBlocks.push(expressions.toString());
    if (needsSpace) factoryBlocks.push(Space.toString());
    for (const name of needed) factoryBlocks.push(trimFactory(FACTORY_MAP[name](), usedTypes));
    const spread = needed.map(n => '...' + n + '()').join(',');
    const libFn = 'function moduleLibrary(){return {' + spread + '}}';
    const hasPCM = stripped.modules.some(m => m.pcm);
    const decodeFn = hasPCM ? `
function decodePCM(s){
  const alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const dig=new Uint8Array(128);for(let i=0;i<64;i++)dig[alpha.charCodeAt(i)]=i;
  const pad=s.endsWith('==')?2:s.endsWith('=')?1:0,bytes=s.length*3/4-pad;
  const out=new Int16Array(bytes/2),dv=new DataView(out.buffer);
  for(let i=0,j=0;i<s.length;i+=4){
    const v=dig[s.charCodeAt(i)]<<18|dig[s.charCodeAt(i+1)]<<12|dig[s.charCodeAt(i+2)]<<6|dig[s.charCodeAt(i+3)];
    dv.setUint8(j++,v>>16);if(j<bytes)dv.setUint8(j++,v>>8);if(j<bytes)dv.setUint8(j++,v);
  }
  return out;
}` : '';

    // Minimal worklet engine: Space? + used factories + sampleStem + Instrument + PerformanceEngine
    const engineCode = [
      ...factoryBlocks,
      libFn,
      sampleStem.toString(),
      Instrument.toString(),
      PerformanceEngine.toString()
    ].join('\n');

    const safeIdent = norm.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'OpenSynthRackMusic';

    const bundle = `/*! OpenSynthRack runtime
MIT License

Copyright (c) 2026 OpenSynthRack contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// OpenSynthRack · Standalone Headless Game Music Cartridge
// Composition: ${norm.name.replace(/[\r\n\u2028\u2029]/g, " ")}
// Modules used (${usedTypes.length}): ${usedTypes.join(', ')}
// Zero UI, zero editor, zero external dependencies.
//
// Quick usage in a browser / Electron / WebView game:
//   const music = createOpenSynthRackMusic({ context: gameAudioCtx, destination: gameMusicBus });
//   await music.start();
//   music.update({ hp: 0.2, enemies: 3, boss: true });   // low HP + active threat
//   music.update({ hp: 0.2, enemies: 0, boss: false });  // low HP + enemies cleared
//   music.setMapper((state) => ({ intensity: ..., state: { ... }, params: { ... } }));
(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.createOpenSynthRackMusic = factory(); root['OpenSynthRackCartridge_${safeIdent}'] = root.createOpenSynthRackMusic;
    root.createStillwellMusic = root.createOpenSynthRackMusic;
    root['StillwellCartridge_${safeIdent}'] = root.createOpenSynthRackMusic; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const PROJECT = ${JSON.stringify(stripped)};
  const ORDER = ${JSON.stringify(order)};
  const ENDPOINTS = ${JSON.stringify(endpoints)};
  const STEREO_LAYOUT = { mode: 'stereo', requested: 'stereo', fallback: false, remapped: false, count: 2, map: [0, 1], labels: ['Left', 'Right'], positions: [[-1, 1], [1, 1]], lfe: -1, requestedLabels: ['Left', 'Right'], requestedPositions: [[-1, 1], [1, 1]], requestedLfe: -1, binaural: false };
${decodeFn}
  function makePlan(initialState) {
    const p = JSON.parse(JSON.stringify(PROJECT));
    ${hasPCM ? 'for (const m of p.modules) if (m.pcm) { m.sample = decodePCM(m.pcm); delete m.pcm; }' : ''}
    return { p, order: ORDER.slice(), layout: STEREO_LAYOUT, state: Object.assign({ health: 1, danger: 0, tension: 0.35, focus: 0.5 }, initialState || {}) };
  }

  const ENGINE_SOURCE = ${JSON.stringify(engineCode)};
  const REGISTER_PROCESSOR = ${JSON.stringify(`
    class CartridgeProcessor extends AudioWorkletProcessor {
      constructor(opts) {
        super();
        const { plan, muted } = opts.processorOptions;
        this.engine = new PerformanceEngine(sampleRate, plan, muted);
        this.port.onmessage = e => this.engine.message(e.data);
        this.age = 0;
      }
      process(_inputs, outputs) {
        this.engine.process(outputs[0]);
        this.age += outputs[0][0].length;
        if (this.age > sampleRate / 15) {
          this.port.postMessage(this.engine.status());
          this.age = 0;
        }
        return true;
      }
    }
    registerProcessor('opensynthrack-cartridge-${safeIdent.toLowerCase()}', CartridgeProcessor);
  `)};

  const defaultMapper = ${evaluateGameState.toString()};

  function createOpenSynthRackMusic(options) {
    const opts = options || {};
    let ctx = opts.context || null;
    const ownsCtx = !opts.context;
    const dest = opts.destination || null;
    let node = null, running = false, muted = false, ready = null;
    let masterVol = Number.isFinite(opts.master) ? Math.max(0, Math.min(1, opts.master)) : PROJECT.master;
    let mapper = typeof opts.mapper === 'function' ? opts.mapper : (s => defaultMapper(s, PROJECT, ENDPOINTS));
    let lastGameState = { hp: 1, enemies: 0, boss: false, combat: false };
    let lastApplied = mapper(lastGameState, PROJECT, ENDPOINTS);

    function applyMapped(mapped) {
      if (!mapped || typeof mapped !== 'object') return;
      lastApplied = mapped;
      if (Number.isFinite(mapped.intensity)) post({ type: 'param', id: null, key: 'intensity', value: Math.max(0, Math.min(1, mapped.intensity)) });
      if (Number.isFinite(mapped.bpm)) post({ type: 'param', id: null, key: 'bpm', value: Math.max(40, Math.min(200, mapped.bpm)) });
      if (mapped.state && typeof mapped.state === 'object') {
        for (const [k, v] of Object.entries(mapped.state)) {
          if (Number.isFinite(v)) post({ type: 'state', name: k, value: Math.max(0, Math.min(k==='enemies'?65535:1, v)) });
        }
      }
      if (mapped.params && typeof mapped.params === 'object') {
        for (const [tok, v] of Object.entries(mapped.params)) {
          const [id, key] = tok.split('.');
          if (id && key && Number.isFinite(v)) post({ type: 'param', id, key, value: v });
        }
      }
      if (typeof opts.onState === 'function') opts.onState(mapped, lastGameState);
    }

    function post(msg) { if (node) node.port.postMessage(msg); }

    async function start() {
      if (!ctx || ctx.state === 'closed') {
        ctx = opts.context || new AudioContext({ latencyHint: 'interactive' });
        const url = opts.workletUrl || ('data:text/javascript;charset=utf-8,' + encodeURIComponent(ENGINE_SOURCE + '\\n' + REGISTER_PROCESSOR));
        ready = ctx.audioWorklet.addModule(url);
      }
      await Promise.all([ready, ctx.resume()]);
      const plan = makePlan(lastApplied.state);
      plan.p.master = masterVol;
      if (!node) {
        node = new AudioWorkletNode(ctx, 'opensynthrack-cartridge-${safeIdent.toLowerCase()}', {
          numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2],
          processorOptions: { plan, muted }
        });
        if (typeof opts.onStatus === 'function') node.port.onmessage = e => opts.onStatus(e.data);
        node.connect(dest || ctx.destination);
      } else {
        post({ type: 'load', plan });
      }
      running = true;
      applyMapped(lastApplied);
      return true;
    }

    function update(gameState) {
      lastGameState = Object.assign({}, lastGameState, gameState || {});
      const mapped = mapper(lastGameState, PROJECT, ENDPOINTS);
      applyMapped(mapped);
      return mapped;
    }

    function endpoint(name, value) {
      if (!Number.isFinite(value)) return;
      if (name === 'intensity' || name === 'bpm' || name === 'swing' || name === 'master') {
        post({ type: 'param', id: null, key: name, value });
        return;
      }
      if (name.includes('.')) {
        const [id, key] = name.split('.');
        post({ type: 'param', id, key, value });
        return;
      }
      post({ type: 'state', name, value: Math.max(0, Math.min(name==='enemies'?65535:1, value)) });
    }

    function setMapper(fn) {
      if (typeof fn !== 'function') throw Error('setMapper expects a function (gameState) => { intensity, state, params }');
      mapper = fn;
      return update(lastGameState);
    }

    function setVolume(v) {
      masterVol = Math.max(0, Math.min(1, v));
      post({ type: 'param', id: null, key: 'master', value: masterVol });
    }

    function mute(on) { muted = !!on; post({ type: 'mute', value: muted }); }
    function stop() { running = false; post({ type: 'stop' }); }
    function dispose() {
      running = false;
      if (node) { node.disconnect(); node = null; }
      if (ownsCtx && ctx && ctx.state !== 'closed') ctx.close();
      ctx = null;
    }

    return {
      meta: { name: PROJECT.name, bpm: PROJECT.bpm, usedModules: ${JSON.stringify(usedTypes)}, endpoints: ENDPOINTS },
      start, stop, mute, dispose, update, endpoint, setMapper, setVolume,
      get running() { return running; },
      get mood() { return lastApplied.mood || 'custom'; }
    };
  }

  // Headless Node / automated-test runner (zero browser required!)
  createOpenSynthRackMusic.createHeadless = function(sr, initialState, customMapper) {
    const Engine = Function(ENGINE_SOURCE + '\\nreturn PerformanceEngine;')();
    const mapper = typeof customMapper === 'function' ? customMapper : (s => defaultMapper(s, PROJECT, ENDPOINTS));
    let gameState = Object.assign({ hp: 1, enemies: 0, boss: false, combat: false }, initialState || {});
    let applied = mapper(gameState, PROJECT, ENDPOINTS);
    const plan = makePlan(applied.state);
    const engine = new Engine(sr || 48000, plan);
    function push(m) {
      if (!m) return;
      if (Number.isFinite(m.intensity)) engine.message({ type: 'param', id: null, key: 'intensity', value: m.intensity });
      if (Number.isFinite(m.bpm)) engine.message({ type: 'param', id: null, key: 'bpm', value: m.bpm });
      if (m.state) for (const [k, v] of Object.entries(m.state)) engine.message({ type: 'state', name: k, value: v });
      if (m.params) for (const [tok, v] of Object.entries(m.params)) {
        const [id, key] = tok.split('.');
        if (id && key) engine.message({ type: 'param', id, key, value: v });
      }
    }
    push(applied);
    return {
      engine,
      meta: { name: PROJECT.name, usedModules: ${JSON.stringify(usedTypes)}, endpoints: ENDPOINTS },
      update(next) {
        gameState = Object.assign({}, gameState, next || {});
        applied = mapper(gameState, PROJECT, ENDPOINTS);
        push(applied);
        return applied;
      },
      process(channels) { engine.process(channels); },
      get mood() { return applied.mood || 'custom'; }
    };
  };

  return createOpenSynthRackMusic;
});
`;

    return {
      code: bundle,
      bytes: new TextEncoder().encode(bundle).byteLength,
      name: norm.name,
      fileName: (norm.name.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-') || 'OpenSynthRack') + '.opensynthrack.game.js',
      usedModules: usedTypes,
      endpoints
    };
  }

  function makeDemoHTML(cartridgeFileName, title) {
    title = String(title).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    cartridgeFileName = cartridgeFileName.split('/').map(encodeURIComponent).join('/');
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title} · Game Cartridge Test</title>
<style>
  body{font:15px/1.5 system-ui,sans-serif;background:#101617;color:#f0f2e9;max-width:560px;margin:40px auto;padding:0 18px}
  .card{background:#1b2526;border:1px solid #354748;border-radius:12px;padding:18px;display:grid;gap:14px}
  button{background:#a7efcf;color:#112922;border:0;border-radius:8px;padding:9px 16px;font:600 14px inherit;cursor:pointer}
  button.alt{background:#263234;color:#e6eee9;border:1px solid #445859}
  label{display:flex;align-items:center;justify-content:space-between;gap:12px}
  input[type=range]{flex:1;accent-color:#a7efcf}
  pre{background:#101819;padding:10px;border-radius:8px;font:12px Consolas,monospace;color:#a7efcf;overflow:auto}
</style></head><body>
<h1>${title}</h1>
<p>Start the score, then change the player’s health or the number of enemies. The music responds while it plays.</p>
<div class="card">
  <div><button id="play">▶ Start Music</button> <button id="stop" class="alt">■ Stop</button></div>
  <label>Player HP <input id="hp" type="range" min="0" max="100" value="100"><span id="hpV">100%</span></label>
  <label>Nearby enemies <input id="en" type="range" min="0" max="5" value="0"><span id="enV">0</span></label>
  <label><input id="boss" type="checkbox"> Boss present</label>
  <div>
    <button class="alt" onclick="preset(100,0,false)">Safe Exploration</button>
    <button class="alt" onclick="preset(80,3,true)">Boss Battle</button>
    <button class="alt" onclick="preset(18,3,true)">Low HP + Boss!</button>
    <button class="alt" onclick="preset(18,0,false)">Low HP + Cleared</button>
  </div>
  <pre id="out">Press Start Music, then switch states.</pre>
</div>
<script src="${cartridgeFileName}"></script>
<script>
  const byId = id => document.getElementById(id);
  const hp = byId('hp'), en = byId('en'), boss = byId('boss');
  const hpV = byId('hpV'), enV = byId('enV'), out = byId('out');
  const music = createOpenSynthRackMusic({
    onState: (mapped, raw) => { out.textContent = 'Mood: ' + mapped.mood + '\\nGame state: ' + JSON.stringify(raw) + '\\nEngine targets: ' + JSON.stringify(mapped, null, 2); }
  });
  function sync() {
    hpV.textContent = hp.value + '%'; enV.textContent = en.value;
    music.update({ hp: hp.value / 100, enemies: +en.value, boss: boss.checked });
  }
  function preset(h, e, b) { hp.value = h; en.value = e; boss.checked = b; sync(); }
  hp.oninput = en.oninput = boss.onchange = sync;
  byId('play').onclick = async () => {
    try { await music.start(); sync(); }
    catch (err) { out.textContent = 'Could not start music. ' + err.message; }
  };
  byId('stop').onclick = () => { music.stop(); out.textContent = 'Music stopped.'; };
</script></body></html>\n`;
  }

  return Object.freeze({ compile, discoverEndpoints, evaluateGameState, makeDemoHTML });
})();
