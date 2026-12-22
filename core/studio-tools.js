'use strict';
// In-place module presets (swapping settings without unplugging cables),
// rack snapshots, and controlled seeded variation (Explore / Vary).
const StudioTools = (() => {
  const modKey = 'opensynthrack.modpresets.v3';
  const snapKey = 'opensynthrack.snapshots.v3';

  // Starter in-place presets for key modules so beginners can hear contrasts immediately.
  const builtIn = {
    filter: [
      { name: 'Warm low-pass', params: { cutoff: 420, q: 1.1, depth: 1.2, mode: 0 } },
      { name: 'Rubbery acid peak', params: { cutoff: 620, q: 4.8, depth: 2.4, mode: 0 } },
      { name: 'Hollow radio band', params: { cutoff: 1450, q: 2.6, depth: .8, mode: 2 } }
    ],
    ladder: [
      { name: 'Creamy sub bass', params: { cutoff: 340, res: .42, drive: .45, depth: 1.4 } },
      { name: 'Singing analog lead', params: { cutoff: 980, res: .76, drive: .62, depth: 2.2 } },
      { name: 'Dark velvet blanket', params: { cutoff: 210, res: .18, drive: .28, depth: .8 } }
    ],
    tube: [
      { name: 'Velvet studio glue', params: { warmth: .42, bias: .32, tone: .65, blend: .8 } },
      { name: 'Glowing analog warmth', params: { warmth: .78, bias: .68, tone: .55, blend: .95 } },
      { name: 'Dark vintage transformer', params: { warmth: .65, bias: .5, tone: .28, blend: .9 } }
    ],
    drive: [
      { name: 'Gentle edge', params: { gain: .35, tone: .6, blend: .7, trim: -3 } },
      { name: 'Crunchy pedal', params: { gain: .78, tone: .62, blend: .92, trim: -7.5 } }
    ],
    chop: [
      { name: 'Subtle ghostly drops', params: { drop: .32, pattern: 0, gate: .72, edge: .022, blend: .85 } },
      { name: 'Tight rhythmic stutter', params: { drop: .62, pattern: 2, gate: .42, edge: .008, blend: 1 } },
      { name: 'Soft pumping duck', params: { drop: .5, pattern: 1, gate: .55, edge: .025, blend: .52 } }
    ],
    harmony: [
      { name: 'Dm ↔ Fm Nocturne (4.5 Hz)', params: { rootA: 38, rootB: 41, voicing: 0, morph: 0, binaural: 4.5, bloom: .58 } },
      { name: 'Phrygian Dread (6 Hz)', params: { rootA: 38, rootB: 44, voicing: 1, morph: 0, binaural: 6, bloom: .64 } },
      { name: 'Lydian Dawn (3 Hz)', params: { rootA: 48, rootB: 53, voicing: 3, morph: 0, binaural: 3, bloom: .7 } }
    ],
    echo: [
      { name: 'Short room slapback', params: { seconds: .14, feedback: .24, wet: .2, hall: .28 } },
      { name: 'Cathedral wash', params: { seconds: .58, feedback: .62, wet: .42, hall: .88 } }
    ],
    state: [
      { name: 'Low health → rising dread', params: { source: 3, amount: .5, curve: 3, glide: 1.4, threshold: .6, sync: 0 } },
      { name: 'Danger → beat-synced surge', params: { source: 2, amount: .5, curve: 1, glide: .6, threshold: .55, sync: 1 } }
    ]
  };

  let userModPresets = {};
  let rackSnapshots = [];
  try { userModPresets = JSON.parse((localStorage.getItem(modKey) ?? localStorage.getItem('stillwell.modpresets.v3')) || '{}') || {}; } catch {}
  try { rackSnapshots = JSON.parse((localStorage.getItem(snapKey) ?? localStorage.getItem('stillwell.snapshots.v3')) || '[]') || []; } catch {}

  function persistMods() {
    try { localStorage.setItem(modKey, JSON.stringify(userModPresets)); return true; } catch { return false; }
  }
  function persistSnaps() {
    try { localStorage.setItem(snapKey, JSON.stringify(rackSnapshots)); return true; } catch { return false; }
  }

  function listModulePresets(type) {
    const stock = (builtIn[type] || []).map(p => ({ ...p, stock: true }));
    const custom = (userModPresets[type] || []).map((p, idx) => ({ ...p, stock: false, idx }));
    return [...custom, ...stock];
  }

  function scoreData(m) {
    return Object.fromEntries(Object.keys(Library[m.type].fields || {}).map(k => [k, structuredClone(m[k])]));
  }

  function saveModulePreset(m, name) {
    const clean = String(name || '').trim().slice(0, 64);
    if (!clean) throw Error('Enter a name for this setting.');
    const entry = { name: clean, params: { ...m.params }, ...scoreData(m) };
    if (m.type === 'seq') {
      entry.steps = m.steps.slice();
      entry.chance = m.chance.slice();
      entry.accents = m.accents.slice();
    }
    if (m.type === 'arrange') entry.scenes = structuredClone(m.scenes);
    (userModPresets[m.type] ??= []).unshift(entry);
    persistMods();
    return entry;
  }

  function deleteModulePreset(type, idx) {
    if (!userModPresets[type]) return;
    userModPresets[type].splice(idx, 1);
    persistMods();
  }

  // Swap a module's settings IN-PLACE without unplugging a single cable.
  function applyModulePreset(m, preset) {
    const spec = Library[m.type];
    const nextParams = { ...m.params };
    for (const [k, v] of Object.entries(preset.params || {})) {
      if (Object.hasOwn(spec.knobs, k)) nextParams[k] = v;
    }
    if (spec.fields && Object.keys(spec.fields).some(k => Object.hasOwn(preset, k))) {
      transact(() => {
        m.params = nextParams;
        for (const k of Object.keys(spec.fields)) if (Object.hasOwn(preset, k)) m[k] = preset[k];
      }, 'wire', 'Recalled ' + preset.name + ' with its score.');
      return;
    }
    const patch = { params: nextParams };
    if (m.type === 'seq' && Array.isArray(preset.steps)) {
      patch.steps = preset.steps.slice();
      patch.chance = (preset.chance || m.chance).slice();
      patch.accents = (preset.accents || m.accents).slice();
    }
    if (m.type === 'arrange' && Array.isArray(preset.scenes)) {
      patch.scenes = structuredClone(preset.scenes);
    }
    remember();
    Object.assign(m.params, nextParams);
    if (patch.steps) { m.steps = patch.steps; m.chance = patch.chance; m.accents = patch.accents; }
    if (patch.scenes) m.scenes = patch.scenes;
    live.patch(m.id, patch);
    for (const k of Object.keys(nextParams)) paint(m.id, k);
    if (m.type === 'seq') paintSteps(m);
    if (m.type === 'pan') {
      const pad = document.querySelector('#mod-' + m.id + ' .pad');
      if (pad) Speakers.updatePad(pad, m);
    }
    notify('Applied "' + preset.name + '" to ' + m.name + ' (all cables kept).');
  }

  // --- Rack-wide in-place Snapshots ---
  function captureSnapshot(name) {
    const clean = String(name || '').trim().slice(0, 64);
    if (!clean) throw Error('Enter a name for this snapshot.');
    const snap = {
      name: clean,
      project: project.name,
      states: live.state(),
      bpm: project.bpm,
      swing: project.swing,
      intensity: project.intensity,
      modules: {}
    };
    for (const m of project.modules) {
      snap.modules[m.id] = {
        type: m.type, ...scoreData(m),
        bypass: m.bypass,
        params: { ...m.params },
        ...(m.type === 'seq' ? { steps: m.steps.slice(), chance: m.chance.slice(), accents: m.accents.slice() } : {})
      };
    }
    rackSnapshots.unshift(snap);
    if (rackSnapshots.length > 32) rackSnapshots.pop();
    persistSnaps();
    return snap;
  }

  function applySnapshot(snap) {
    // Validate all stored score fields before applying any live edits. Old
    // snapshots carry only dials and leave newer score data untouched.
    let scoreChanged = false;
    const data = new Map();
    try {
      for (const m of project.modules) {
        const saved = snap.modules[m.id];
        if (saved?.type !== m.type) continue;
        for (const [k, [, validate]] of Object.entries(Library[m.type].fields || {})) {
          if (!Object.hasOwn(saved, k)) continue;
          const field = validate(saved[k]);
          if (JSON.stringify(m[k]) === JSON.stringify(field)) continue;
          if (!data.has(m)) data.set(m, {});
          data.get(m)[k] = field;
          scoreChanged = true;
        }
      }
    } catch(e) { fail(e); return; }
    remember(undefined,!!snap.states);
    if (snap.states) live.state(snap.states);
    let applied = 0;
    if (Number.isFinite(snap.bpm)) paramSet('', 'bpm', snap.bpm);
    if (Number.isFinite(snap.swing)) paramSet('', 'swing', snap.swing);
    if (Number.isFinite(snap.intensity)) paramSet('', 'intensity', snap.intensity);
    for (const m of project.modules) {
      const saved = snap.modules[m.id];
      if (!saved || saved.type !== m.type) continue;
      if (data.has(m)) Object.assign(m, data.get(m));
      Object.assign(m.params, saved.params);
      m.bypass = !!saved.bypass;
      const patch = { params: { ...m.params }, bypass: m.bypass };
      if (m.type === 'seq' && Array.isArray(saved.steps)) {
        m.steps = saved.steps.slice();
        m.chance = saved.chance.slice();
        m.accents = saved.accents.slice();
        patch.steps = m.steps; patch.chance = m.chance; patch.accents = m.accents;
      }
      if (!scoreChanged) live.patch(m.id, patch);
      applied++;
    }
    if (scoreChanged) liveUpdate('wire');
    refresh();
    notify('Recalled snapshot "' + snap.name + '" across ' + applied + ' modules (all cables kept).');
  }

  function openSnapshotsDialog() {
    const body = popup('Rack snapshots', true);
    body.append(el('p', '', 'Save the dial settings across your whole rack and jump between looks instantly — without unplugging any cables.'));
    const name = input(project.name + ' · Look ' + (rackSnapshots.length + 1), 64);
    const msg = el('p', 'error');
    const saveBtn = button('Save snapshot', () => {
      try {
        const saved = captureSnapshot(name.value);
        Tutorials.signal('save',saved);
        openSnapshotsDialog();
        notify('Saved snapshot "' + name.value.trim() + '".');
      } catch (e) { msg.textContent = e.message; }
    }, 'primary');
    saveBtn.id = 'saveSnapshot';
    body.append(row(name, saveBtn), msg);
    const matching = rackSnapshots.filter(s => project.modules.some(m => s.modules[m.id]?.type === m.type));
    body.append(el('h3', '', matching.length ? 'Saved snapshots for this rack' : 'No snapshots saved for this rack yet'));
    for (const snap of matching) {
      const idx = rackSnapshots.indexOf(snap);
      const applyBtn = button('Recall · ' + snap.name, () => { applySnapshot(snap); closeDialog(); Tutorials.signal('recall',snap); }, 'grow');
      applyBtn.dataset.snapshot = idx;
      const delBtn = button('Delete', () => { rackSnapshots.splice(idx, 1); persistSnaps(); openSnapshotsDialog(); }, 'small danger');
      body.append(row(applyBtn, delBtn));
    }
  }

  // --- Controlled Seeded Variation (Explore / Vary) ---
  const lockedControls = new Set(); // "moduleId.knobKey"
  let varySeed = 104729;
  let varyAmount = .15;
  let varyBase = null;

  function mulberry(seed) {
    let a = seed | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let b = Math.imul(a ^ (a >>> 15), 1 | a);
      b ^= b + Math.imul(b ^ (b >>> 7), 61 | b);
      return ((b ^ (b >>> 14)) >>> 0) / 4294967296;
    };
  }

  function safeDefaultLock(m, key) {
    // By default protect master/output levels, speaker channels, and tuning unless unlocked.
    if (['output', 'direct'].includes(m.type)) return true;
    if (key === 'level' && m.type === 'pan') return true;
    if (key === 'tune' || key === 'root' || key === 'rootA' || key === 'rootB') return true;
    return false;
  }

  function varyRack(selectedIds, amount, seed, fromBase) {
    const rand = mulberry(seed);
    const base = fromBase || capture();
    let changed = 0;
    remember();
    for (const m of project.modules) {
      if (!selectedIds.has(m.id)) continue;
      const baseMod = base.modules.find(x => x.id === m.id);
      if (!baseMod) continue;
      const spec = Library[m.type];
      const nextParams = { ...m.params };
      let touched = false;
      for (const [key, kn] of Object.entries(spec.knobs)) {
        const token = m.id + '.' + key;
        if (lockedControls.has(token)) continue;
        if (Array.isArray(kn[1])) {
          // Only occasionally vary discrete switches when variation is bold
          if (amount >= .55 && rand() < .35) {
            nextParams[key] = Math.floor(rand() * kn[1].length);
            touched = true;
          }
          continue;
        }
        const [, min, max, step, , , log] = kn;
        const cur = baseMod.params[key];
        const norm = log && min > 0 ? Math.log(cur / min) / Math.log(max / min) : (cur - min) / (max - min);
        const delta = (rand() * 2 - 1) * amount;
        const n2 = Math.max(0, Math.min(1, norm + delta));
        const rawVal = log && min > 0 ? min * (max / min) ** n2 : min + n2 * (max - min);
        const snapped = +Math.max(min, Math.min(max, min + Math.round((rawVal - min) / step) * step)).toFixed(7);
        if (snapped !== m.params[key]) {
          nextParams[key] = snapped;
          touched = true;
        }
      }
      if (touched) {
        Object.assign(m.params, nextParams);
        live.patch(m.id, { params: nextParams });
        for (const k of Object.keys(nextParams)) paint(m.id, k);
        changed++;
      }
    }
    notify('Explored ' + changed + ' modules (seed ' + seed + '). Press Undo (Ctrl+Z) if you preferred the previous sound.');
    if (changed) Tutorials.signal('vary');
    return changed;
  }

  function openVaryDialog() {
    varyBase = capture();
    // Seed sensible default locks for current project on first open
    for (const m of project.modules) {
      for (const key of Object.keys(Library[m.type].knobs)) {
        const tok = m.id + '.' + key;
        if (safeDefaultLock(m, key) && !lockedControls.has('__seen__' + tok)) {
          lockedControls.add(tok);
        }
        lockedControls.add('__seen__' + tok);
      }
    }
    const selected = new Set(project.modules.filter(m => !['output', 'direct'].includes(m.type)).map(m => m.id));

    const body = popup('Explore & Vary', true);
    body.append(el('p', '', 'Gently nudge unlocked dials within safe musical ranges to stumble onto happy accidents. Output volume and tuning stay locked by default — unlock anything you want to experiment with.'));

    const amountSel = dropdown([[.15, 'Subtle (±15%)'], [.35, 'Medium (±35%)'], [.7, 'Bold (±70%)']], varyAmount, v => { varyAmount = +v; });
    const seedInput = el('input'); seedInput.type = 'number'; seedInput.min = 1; seedInput.max = 4294967295; seedInput.value = varySeed;
    seedInput.onchange = () => { if (Number.isInteger(+seedInput.value) && +seedInput.value > 0) varySeed = +seedInput.value; };
    const shuffleSeed = button('Shuffle', () => { varySeed = 1 + Math.floor(Math.random() * 4294967295); seedInput.value = varySeed; }, 'small');

    const runBtn = button('Vary now', () => {
      if (!live.running) play();
      varyRack(selected, varyAmount, varySeed, varyBase);
    }, 'primary');
    runBtn.id = 'varyNow';
    const rerollBtn = button('Try another', () => {
      varySeed = 1 + Math.floor(Math.random() * 4294967295);
      seedInput.value = varySeed;
      if (!live.running) play();
      varyRack(selected, varyAmount, varySeed, varyBase);
    });
    rerollBtn.id = 'varyReroll';
    const revertBtn = button('Restore original', () => {
      if (!varyBase) return;
      remember();
      project = structuredClone(varyBase);
      liveUpdate('wire');
      refresh();
      notify('Restored original settings.');
    });

    body.append(
      row(field('Adventure level', amountSel), field('Seed (repeatable)', row(seedInput, shuffleSeed))),
      row(runBtn, rerollBtn, revertBtn, button('Keep & close', closeDialog)),
      el('h3', '', 'Modules & locked dials')
    );

    const list = el('div', 'varyList');
    for (const m of project.modules) {
      const spec = Library[m.type];
      const box = el('div', 'varyMod');
      const hdr = el('label', 'varyHead');
      const chk = el('input'); chk.type = 'checkbox'; chk.checked = selected.has(m.id);
      chk.onchange = () => { if (chk.checked) selected.add(m.id); else selected.delete(m.id); };
      hdr.append(chk, el('strong', '', m.name), el('small', '', spec.name));
      box.append(hdr);
      const locks = el('div', 'varyLocks');
      for (const [key, kn] of Object.entries(spec.knobs)) {
        const tok = m.id + '.' + key;
        const lockBtn = button((lockedControls.has(tok) ? '🔒 ' : '🔓 ') + kn[0], () => {
          if (lockedControls.has(tok)) lockedControls.delete(tok); else lockedControls.add(tok);
          lockBtn.textContent = (lockedControls.has(tok) ? '🔒 ' : '🔓 ') + kn[0];
          lockBtn.classList.toggle('locked', lockedControls.has(tok));
        }, 'small' + (lockedControls.has(tok) ? ' locked' : ''));
        lockBtn.title = 'Click to lock or unlock ' + kn[0];
        locks.append(lockBtn);
      }
      box.append(locks);
      list.append(box);
    }
    body.append(list);
  }

  return Object.freeze({
    listModulePresets, saveModulePreset, deleteModulePreset, applyModulePreset,
    openSnapshotsDialog, openVaryDialog, varyRack, captureSnapshot, applySnapshot
  });
})();
