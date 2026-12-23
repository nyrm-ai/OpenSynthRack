#!/usr/bin/env node
'use strict';
// OpenSynthRack · Machine-legible CLI for agents, scripting, audio inspection,
// and stereo / multi-track (Audacity-ready) WAV rendering. Zero dependencies.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const {duration,simulate}=require('./score-tools.cjs');
function loadEngine() {
  const files = [
    'space',
    'core/sources', 'core/expressions','core/music','core/acoustic','core/patterns', 'core/effects', 'core/spatial',
    'core/speakers', 'core/project', 'core/host', 'core/bank', 'core/glossary', 'core/cartridge',
    'core/studies/kit', 'core/studies/drum', 'core/studies/poly', 'core/studies/mix',
    'core/studies/effect', 'core/studies/chain', 'core/studies/space',
    'core/studies/v3', 'core/studies/basics'
  ];
  const code = files.map(f => fs.readFileSync(path.join(ROOT, f + '.js'), 'utf8')).join('\n');
  return Function(code + `
    const factory = factoryBank(Library).map(p => Project.normalize(p, Library));
    const examples = StudyKit.build(Library, [drumStudies, polyStudies, mixStudies, effectStudies, chainStudies, spaceStudies, v3Studies]);
    const basics = StudyKit.buildBasics(Library, [basicStudies]);
    return {
      Library, Project, Speakers, Glossary, Cartridge, factory, examples, basics,
      prepareGraph, PerformanceEngine, stereoPCM, multiTrackPCM, engineSource, registerRack,
      discoverStems, sampleStem, encodeMultiWAV, formatTrackSheet
    };
  `)();
}

function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > 0) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) { flags[key] = next; i++; }
        else flags[key] = true;
      }
    } else pos.push(a);
  }
  return { cmd: pos[0] || 'help', args: pos.slice(1), flags };
}

function parseStateFlag(str) {
  const map = {};
  if (!str || typeof str !== 'string') return map;
  for (const part of str.split(',')) {
    const [k, v] = part.split('=');
    const num = Number(v);
    if (k && k.trim() && Number.isFinite(num)) map[k.trim()==='hp'?'health':k.trim()] = Math.max(0, Math.min(k.trim()==='enemies'?65535:1, num));
  }
  return map;
}

function formatKnobSpec(key, spec, tips) {
  if (Array.isArray(spec[1])) {
    return {
      key, label: spec[0], kind: 'options',
      options: spec[1].map((label, index) => ({ index, label })),
      default: spec[2],
      ...(tips?.[key] ? { tip: tips[key] } : {})
    };
  }
  return {
    key, label: spec[0], kind: 'number',
    min: spec[1], max: spec[2], step: spec[3], default: spec[4],
    unit: spec[5] || '', log: !!spec[6],
    ...(tips?.[key] ? { tip: tips[key] } : {})
  };
}

function resolveProject(env, target) {
  if (!target) throw Error('Provide a .opensynthrack.json file path, "-" for stdin, a factory preset index/name, or an xNN/yNN code.');
  if (target === '-') {
    const raw = fs.readFileSync(0, 'utf8');
    return env.Project.parse(raw, env.Library);
  }
  if (/^x[0-9]{2}$/i.test(target)) {
    const hit = env.examples.find(s => s.code === target.toLowerCase());
    if (!hit) throw Error('Unknown example code: ' + target);
    return structuredClone(hit.project);
  }
  if (/^y[0-9]{2}$/i.test(target)) {
    const hit = env.basics.find(s => s.code === target.toLowerCase());
    if (!hit) throw Error('Unknown basic demo code: ' + target);
    return structuredClone(hit.project);
  }
  if (/^[0-9]+$/.test(target)) {
    const idx = Number(target);
    if (idx >= 0 && idx < env.factory.length) return structuredClone(env.factory[idx]);
  }
  const byName = env.factory.find(p => p.name.toLowerCase() === target.toLowerCase());
  if (byName) return structuredClone(byName);
  if (fs.existsSync(target)) {
    return env.Project.parse(fs.readFileSync(target, 'utf8'), env.Library);
  }
  throw Error('Could not find project, preset, or file: ' + target);
}

function checkGraphWarnings(env, project) {
  const warnings = [];
  const order = env.Project.order(project, env.Library);
  const sinks = project.modules.filter(m => ['output', 'pan', 'direct'].includes(m.type) && !m.bypass);
  if (!sinks.length) warnings.push('No active output module (output, pan, or direct). Rack will be silent.');
  const audible = new Set(sinks.map(m => m.id));
  for (const id of [...order].reverse()) {
    if (audible.has(id)) {
      for (const [src, dst] of project.cables) {
        if (dst.split('.')[0] === id) audible.add(src.split('.')[0]);
      }
    }
  }
  for (const m of project.modules) {
    if (!audible.has(m.id)) warnings.push('Disconnected module (no path to output): ' + m.id + ' (' + m.name + ')');
  }
  return { order, warnings };
}

function inspectAudio(env, project, { seconds = 15, sr = 48000, seed = null, state = {}, compare = false } = {}) {
  if(!Number.isInteger(seconds)||seconds<1||seconds>180||![44100,48000].includes(sr))throw Error('Inspect 1–180 whole seconds at 44100 or 48000 Hz.');
  const p = structuredClone(project);
  if (seed !== null) p.seed = seed;
  const stereo = env.Speakers.resolve({ mode: 'stereo' }, 2);
  const plan = env.prepareGraph(p, stereo);
  plan.state = { ...state };
  const engine = new env.PerformanceEngine(sr, plan);
  const block = 128;
  const ch = [new Float32Array(block), new Float32Array(block)];
  const stems = env.discoverStems(plan.p, env.Library);

  // Per-module audio meters
  const audioNodes = engine.graph.nodes.filter(n =>
    Object.values(n.spec.outs).includes('audio') || ['output', 'pan', 'direct'].includes(n.m.type));
  const modStats = new Map(audioNodes.map(n => [n.m.id, { id: n.m.id, type: n.m.type, name: n.m.name, peak: 0, sumSq: 0 }]));

  // Coarse 3-band energy split (Low <250 Hz, Mid 250-2500 Hz, High >2500 Hz)
  const kLow = 1 - Math.exp(-2 * Math.PI * 250 / sr);
  const kMid = 1 - Math.exp(-2 * Math.PI * 2500 / sr);
  let lpLow = 0, lpMid = 0, eLow = 0, eMid = 0, eHigh = 0;

  // In comparison mode take short, full-rate source measurements in each
  // quarter second. This flags shared spectral space before routing and effects.
  const dry=audioNodes.filter(n=>!n.m.bypass&&['Sources','Drums'].includes(n.spec.category)).slice(0,16)
    .map(n=>({n,low:0,mid:0,energy:[0,0,0]}));
  const sample=[new Float32Array(1),new Float32Array(1)],overlap=new Map();
  let windows=0;
  function scoreWindow(){
    windows++;
    const loud=dry.map(d=>Math.max(...d.energy));
    for(let i=0;i<dry.length;i++)for(let j=0;j<i;j++){
      if(Math.min(loud[i],loud[j])<.0001)continue;
      const band=dry[i].energy.indexOf(loud[i]);
      if(dry[j].energy.indexOf(loud[j])!==band)continue;
      const key=j+','+i+','+band;
      if(!overlap.has(key))overlap.set(key,{sources:[dry[j].n.m.id,dry[i].n.m.id],band:['low','mid','high'][band],windows:0});
      overlap.get(key).windows++;
    }
  }
  let peak = 0, sumSq = 0, sumDC = 0, lrDiffSq = 0, silentSeconds = 0;
  const timeline = [];
  const sectionsVisited = [];
  const arrangers = engine.graph.nodes.filter(n => ['arrange','conductor'].includes(n.m.type));
  const visited = new Map();
  const totalSamples = seconds * sr;

  for (let sec = 0; sec < seconds; sec++) {
    let winSq = 0, winPeak = 0;
    for (let j = 0; j < sr; j += block) {
      const used=Math.min(block,sr-j);
      const quarter=Math.floor(j/(sr/4)),offset=j-Math.ceil(quarter*sr/(4*block))*block;
      if(compare&&offset<2048){
        if(offset===0)for(const d of dry){d.low=d.mid=0;d.energy.fill(0)}
        for(let k=0;k<used;k++){
          engine.process(sample);ch[0][k]=sample[0][0];ch[1][k]=sample[1][0];
          for(const d of dry){
            const o=d.n.o,v=o.out??((o.left||0)+(o.right||0))*.5;
            d.low+=kLow*(v-d.low);d.mid+=kMid*(v-d.mid);
            if(k+offset>=256){
              d.energy[0]+=d.low*d.low;d.energy[1]+=(d.mid-d.low)**2;d.energy[2]+=(v-d.mid)**2;
            }
          }
        }
        if(offset+used===2048)scoreWindow();
      }else engine.process(used===block?ch:ch.map(x=>x.subarray(0,used)));
      for (const a of arrangers) {
        const ix = a.c.step;
        if (ix >= 0 && visited.get(a) !== ix) {
          visited.set(a,ix);
          sectionsVisited.push({
            arranger: a.m.id, index: ix,
            name: (a.m.movements||a.m.scenes)?.[ix]?.name || ('Section ' + (ix + 1)),
            atSecond: +(sec + j / sr).toFixed(2)
          });
        }
      }
      for (let k = 0; k < used; k++) {
        const l = ch[0][k], r = ch[1][k], mono = .5 * (l + r);
        const abs = Math.max(Math.abs(l), Math.abs(r));
        if (abs > peak) peak = abs;
        if (abs > winPeak) winPeak = abs;
        const sq = l * l + r * r;
        sumSq += sq; winSq += sq;
        sumDC += mono;
        lrDiffSq += (l - r) * (l - r);
        lpLow += kLow * (mono - lpLow);
        lpMid += kMid * (mono - lpMid);
        const low = lpLow, mid = lpMid - lpLow, high = mono - lpMid;
        eLow += low * low; eMid += mid * mid; eHigh += high * high;
      }
      // Sample per-module snapshot once per 128-sample block (fast & representative)
      for (const n of audioNodes) {
        const st = modStats.get(n.m.id);
        let v = 0;
        if (n.spec.outs.out === 'audio') v = n.o.out || 0;
        else if (n.spec.outs.sum === 'audio') v = n.o.sum || 0;
        else if (n.spec.outs.left === 'audio') v = .5 * ((n.o.left || 0) + (n.o.right || 0));
        else if (n.m.type === 'output') v = .5 * ((n.i.left || 0) + (n.i.right || 0)) * (n.params.level ?? 1);
        else v = (n.i.in || 0) * (n.params.level ?? 1);
        const av = Math.abs(v);
        if (av > st.peak) st.peak = av;
        st.sumSq += v * v;
      }
    }
    const wRms = Math.sqrt(winSq / (2 * sr));
    if (wRms < 1e-4) silentSeconds++;
    timeline.push({ second: sec, rms: +wRms.toFixed(4), peak: +winPeak.toFixed(4) });
  }

  const rms = Math.sqrt(sumSq / (2 * totalSamples));
  const db = x => x > 1e-9 ? +(20 * Math.log10(x)).toFixed(2) : -120;
  const bandSum = eLow + eMid + eHigh + 1e-12;
  const blocksTotal = seconds * Math.ceil(sr / block);

  return {
    name: p.name,
    seed: p.seed,
    bpm: p.bpm,
    seconds,
    sr,
    fault: !!engine.graph.fault,
    peak: +peak.toFixed(4),
    peakDbfs: db(peak),
    rms: +rms.toFixed(4),
    rmsDbfs: db(rms),
    stereoWidth: +Math.sqrt(lrDiffSq / totalSamples).toFixed(4),
    dcOffset: +(sumDC / totalSamples).toFixed(6),
    silentSeconds,
    bands: {
      lowPct: +(100 * eLow / bandSum).toFixed(1),
      midPct: +(100 * eMid / bandSum).toFixed(1),
      highPct: +(100 * eHigh / bandSum).toFixed(1)
    },
    ...(compare?{bandOverlap:{windows,pairs:[...overlap.values()].sort((a,b)=>b.windows-a.windows).slice(0,20)}}:{}),
    sectionsVisited,
    timeline,
    moduleLevels: [...modStats.values()].map(s => ({
      id: s.id, type: s.type, name: s.name,
      peak: +s.peak.toFixed(4),
      rms: +Math.sqrt(s.sumSq / blocksTotal).toFixed(4),
      silent: s.peak < 1e-5
    })),
    stems: stems.map((s, idx) => ({ channel: idx + 1, label: s.label }))
  };
}

function sanitizeFile(s) {
  return String(s || 'stem').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'stem';
}

function main() {
  const { cmd, args, flags } = parseArgs(process.argv.slice(2));
  if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
    console.log(`OpenSynthRack · Machine-Legible CLI

Usage:
  node opensynthrack.cjs schema [--category <name>] [--module <type>] [--compact]
      Emit full JSON specification of all 82 modules, ports, knobs, and project format.

  node opensynthrack.cjs library|albums|playlists list [--dir folder]
  node opensynthrack.cjs instruments list|find|inspect|audition

  node opensynthrack.cjs list
      Emit JSON index of all factory presets, xNN musical examples, and yNN module basics.

  node opensynthrack.cjs dump <preset-or-code-or-file>
      Print normalized .opensynthrack.json for a preset name/index, xNN/yNN code, or file.

  node opensynthrack.cjs validate <file.opensynthrack.json | ->
      Validate project JSON, check for cycles/orphans, and report discovered Audacity stems.

  node opensynthrack.cjs inspect <target> [--seconds 15] [--sr 48000] [--seed N] [--state k=v,...]
      Render headlessly and emit JSON audio telemetry (RMS, peak, 3-band balance,
      per-second energy timeline, sections visited, and per-module signal levels).

  node opensynthrack.cjs render <target> --out <file.wav> [--seconds 30] [--sr 48000] [--seed N]
      [--state k=v,...] [--multitrack] [--no-master] [--stems-dir <dir>]
      Render stereo WAV, an Audacity-ready multi-channel WAV (--multitrack + .tracks.txt),
      and/or individual mono stem WAVs (--stems-dir).

  node opensynthrack.cjs new --out <file.opensynthrack.json> [--from <preset-or-code>] [--name <title>]
      Create a valid starter .opensynthrack.json file.

  node opensynthrack.cjs events <target> [--minutes 60] [--state danger=.8]
  node opensynthrack.cjs analyze <target> [--minutes 60] (event simulation without sound)
  node opensynthrack.cjs compare <first> <second> [--seconds 15]
  node opensynthrack.cjs audition <target> --seeds 8 [--dir folder] [--seconds 15]
  node opensynthrack.cjs render <target> --from 45m --seconds 90 --out excerpt.wav
  node opensynthrack.cjs export-game <target> --out <music.game.js> [--demo <test.html>]
      Compile a stripped-down, zero-UI, standalone Game Music Cartridge (.js) with
      programmable compound state endpoints: music.update({ hp, enemies, boss }).`);
    return;
  }

  const env = loadEngine();
  const print = obj => console.log(JSON.stringify(obj, null, flags.compact ? 0 : 2));

  if(cmd==='instruments')return require('./instrument-tools.cjs')(process.argv.slice(3),env);
  if(['library','albums','playlists'].includes(cmd)){
    if(args[0]!=='list')throw Error('Use '+cmd+' list [--dir folder]');
    const dir=path.resolve(flags.dir||path.join(ROOT,cmd==='playlists'?'Playlists':'Music'));
    return require('./collection-tools.cjs')(cmd,dir,env).then(print).catch(e=>{console.error(e.message);process.exitCode=1});
  }
  if (cmd === 'schema' || cmd === 'modules') {
    const catFilter = flags.category ? String(flags.category).toLowerCase() : null;
    const modFilter = flags.module ? String(flags.module) : (args[0] || null);
    const modules = [];
    for (const [type, spec] of Object.entries(env.Library)) {
      if (modFilter && type !== modFilter) continue;
      if (catFilter && spec.category.toLowerCase() !== catFilter) continue;
      modules.push({
        type,
        name: spec.name,
        category: spec.category,
        about: spec.about,
        patch: spec.patch,
        ins: spec.ins,
        outs: spec.outs,
        knobs: Object.entries(spec.knobs).map(([k, s]) => formatKnobSpec(k, s, spec.tips)),
        ...(spec.fields ? { extraFields: Object.fromEntries(Object.entries(spec.fields).map(([k,[initial]])=>[k,initial])) } : {}),
        ...(type === 'seq' ? { extraFields: { steps: '16 MIDI ints (0..127) or null', chance: '16 floats (0..1)', accents: '16 floats (0..1)' } } : {}),
        ...(type === 'arrange' ? { extraFields: { scenes: '1..8 objects {name,bars,level,density,color,transpose,weights[N]}' } } : {}),
        ...(type === 'sampler' || type === 'granular' ? { extraFields: { pcm: 'optional base64 mono 48kHz PCM16', sampleName: 'optional label' } } : {})
      });
    }
    print({
      version: 4,
      projectFormatVersion: 2,
      moduleCount: modules.length,
      scoreSchema: 1,
      conventions: {
        pitchCV: '1.0 volt per octave relative to MIDI 60 (C4 = 0.0 V; semitone = 1/12 V)',
        audio: 'mono floating-point roughly -1..+1 (soft master ceiling at 0.78)',
        cv: 'normalized -1..+1 (or 0..1 for unipolar envelopes/density)',
        music: 'Violet phrase or timed step. Send Phrasebook page through a player to instrument in.',
        gate: '0 (low) or 1 (high); rising edge triggers drums/sequencers',
        cableRule: 'Only matching port types connect (audio->audio, cv->cv, gate->gate, music->music). Fan-out allowed; 1 cable per input; no external feedback cycles.'
      },
      limits: env.Project.limits,
      stateVariables: ['tension', 'danger', 'health', 'focus', 'enemies', 'boss'],
      modules
    });
    return;
  }

  if (cmd === 'list') {
    print({
      factory: env.factory.map((p, index) => ({ index, name: p.name, bpm: p.bpm, modules: p.modules.length, description: p.description })),
      examples: env.examples.map(s => ({ code: s.code, name: s.project.name.slice(6), topic: s.topic, listen: s.listen })),
      basics: env.basics.map(s => ({ code: s.code, module: s.module, name: s.project.name.slice(6), listen: s.listen }))
    });
    return;
  }

  if (cmd === 'dump') {
    const p = resolveProject(env, args[0]);
    print(p);
    return;
  }

  if (cmd === 'validate') {
    try {
      const p = resolveProject(env, args[0]);
      const { order, warnings } = checkGraphWarnings(env, p);
      const stems = env.discoverStems(p, env.Library);
      print({
        ok: true,
        name: p.name,
        modules: p.modules.length,
        cables: p.cables.length,
        order,
        stems: stems.map((s, i) => ({ channel: i + 1, label: s.label })),
        warnings
      });
    } catch (e) {
      print({ ok: false, error: e.message || String(e) });
      process.exitCode = 1;
    }
    return;
  }

  if(['events','analyze','compare','audition'].includes(cmd)){
    const p=resolveProject(env,args[0]),state=parseStateFlag(flags.state);
    const seconds=duration(flags.minutes!==undefined?flags.minutes+'m':flags.seconds||15);
    if(!seconds)throw Error('Choose a positive duration.');
    if(flags.seed!==undefined)p.seed=Number(flags.seed);
    if(cmd==='events'||cmd==='analyze')return print(simulate(env,p,seconds,state,cmd==='events'));
    if(!Number.isInteger(seconds)||seconds>180)throw Error('Use 1–180 whole seconds.');
    const count=Number(flags.seeds||4);
    if(!Number.isInteger(count)||count<1||count>32)throw Error('Choose 1–32 seeds.');
    const list=cmd==='compare'?[p,resolveProject(env,args[1])]:
      Array.from({length:count},(_,i)=>({...p,seed:((p.seed-1+i)%4294967295)+1}));
    const dir=path.resolve(String(flags.dir||'auditions'));
    if(cmd==='audition')fs.mkdirSync(dir,{recursive:true});
    return print(list.map(q=>{
      const score=simulate(env,q,seconds,state);
      if(cmd==='compare'){
        const {peak,rms,stereoWidth,bands,silentSeconds,timeline,bandOverlap}=inspectAudio(env,q,{seconds,state,compare:true});
        const db=timeline.map(x=>20*Math.log10(Math.max(.000001,x.rms)));
        return {...score,peak,rms,stereoWidth,bands,bandOverlap,silentSeconds,secondRangeDb:Math.max(...db)-Math.min(...db)};
      }
      const plan=env.prepareGraph(q,env.Speakers.resolve({mode:'stereo'},2));plan.state=state;
      const file=path.join(dir,sanitizeFile(q.name)+'-'+q.seed+'.wav');
      fs.writeFileSync(file,Buffer.from(env.stereoPCM(plan,seconds,48000)));
      return {...score,file};
    }));
  }

  if (cmd === 'inspect') {
    const p = resolveProject(env, args[0]);
    const seconds = Number(flags.seconds || 15);
    const sr = Number(flags.sr || 48000);
    const seed = flags.seed !== undefined ? Number(flags.seed) : null;
    const state = parseStateFlag(flags.state);
    print(inspectAudio(env, p, { seconds, sr, seed, state }));
    return;
  }

  if (cmd === 'new') {
    const outPath = flags.out || args[0];
    if (!outPath) throw Error('Provide --out <file.opensynthrack.json>');
    const base = flags.from
      ? resolveProject(env, flags.from)
      : env.Project.normalize({ version: 2, name: flags.name || 'Untitled' }, env.Library);
    if (flags.name) base.name = String(flags.name);
    delete base.study;
    const json = JSON.stringify(env.Project.normalize(base, env.Library), null, 2) + '\n';
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, json, 'utf8');
    print({ ok: true, out: path.resolve(outPath), name: base.name, modules: base.modules.length });
    return;
  }

  if (cmd === 'render') {
    const p = resolveProject(env, args[0]);
    const seconds = Number(flags.seconds || 30);
    const sr = Number(flags.sr || 48000);
    if (flags.seed !== undefined) p.seed = Number(flags.seed);
    const state = parseStateFlag(flags.state);
    const multitrack = !!flags.multitrack;
    const stemsDir = flags['stems-dir'] ? String(flags['stems-dir']) : null;
    const includeMaster = !flags['no-master'];
    const outPath = flags.out ? String(flags.out) : null;
    if (!outPath && !stemsDir) throw Error('Provide --out <file.wav> and/or --stems-dir <dir>.');

    const stereo = env.Speakers.resolve({ mode: 'stereo' }, 2);
    const plan = env.prepareGraph(p, stereo);
    plan.state = { ...state };
    plan.skipFrames=Math.round(duration(flags.from||0)*sr);
    if(!Number.isFinite(seconds)||seconds<.1||seconds>180||![44100,48000].includes(sr))throw Error('Use 0.1–180 seconds at 44100 or 48000 Hz.');

    const result = { ok: true, name: p.name, sr, seconds, seed: p.seed };
    if (outPath) {
      fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
      if (multitrack) {
        const stems = env.discoverStems(plan.p, env.Library, { includeMaster });
        const rendered = env.multiTrackPCM(plan, seconds, sr, stems);
        fs.writeFileSync(outPath, Buffer.from(rendered.bytes));
        const sheetPath = outPath.replace(/\.wav$/i, '') + '.tracks.txt';
        fs.writeFileSync(sheetPath, rendered.trackSheet + '\n', 'utf8');
        result.out = path.resolve(outPath);
        result.trackSheetPath = path.resolve(sheetPath);
        result.channels = stems.length;
        result.bytes = rendered.bytes.byteLength;
        result.stems = stems.map((s, i) => ({ channel: i + 1, label: s.label }));
      } else {
        const bytes = env.stereoPCM(plan, seconds, sr);
        fs.writeFileSync(outPath, Buffer.from(bytes));
        result.out = path.resolve(outPath);
        result.channels = 2;
        result.bytes = bytes.byteLength;
      }
    }

    if (stemsDir) {
      fs.mkdirSync(path.resolve(stemsDir), { recursive: true });
      const stems = env.discoverStems(plan.p, env.Library, { includeMaster });
      const count = Math.round(sr * seconds);
      const engine = new env.PerformanceEngine(sr, plan);
      if(count*stems.length*2>512*1048576)throw Error('Shorten the stem export to fit 512 MiB.');
      for(let j=0;j<plan.skipFrames;j++)engine.graph.tick();
      const buffers = stems.map(() => new Int16Array(count));
      const fadeFrames = sr * Math.min(.7, seconds * .1);
      for (let i = 0; i < count; i++) {
        engine.graph.tick();
        const scale = 32767 * Math.min(1, (count - 1 - i) / fadeFrames);
        for (let s = 0; s < stems.length; s++) {
          const x = Math.max(-1, Math.min(1, env.sampleStem(engine.graph, stems[s])));
          buffers[s][i] = Math.round(scale * x);
        }
      }
      if (engine.graph.fault) throw Error('Invalid audio signal while rendering stems');
      const written = [];
      stems.forEach((s, idx) => {
        const fname = String(idx + 1).padStart(2, '0') + '-' + sanitizeFile(s.label) + '.wav';
        const full = path.join(path.resolve(stemsDir), fname);
        const wav = env.encodeMultiWAV(1, sr, [buffers[idx]], 'OpenSynthRack Stem: ' + s.label);
        fs.writeFileSync(full, Buffer.from(wav));
        written.push({ channel: idx + 1, label: s.label, file: full, bytes: wav.byteLength });
      });
      fs.writeFileSync(path.join(path.resolve(stemsDir), 'tracks.json'), JSON.stringify({ name: p.name, sr, seconds, stems: written }, null, 2) + '\n', 'utf8');
      result.stemsDir = path.resolve(stemsDir);
      result.stemFiles = written;
    }

    print(result);
    return;
  }

  if (cmd === 'export-game') {
    const p = resolveProject(env, args[0]);
    const outPath = flags.out ? String(flags.out) : null;
    if (!outPath) throw Error('Provide --out <file.game.js>');
    const compiled = env.Cartridge.compile(p, env.Library);
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, compiled.code, 'utf8');
    const result = {
      ok: true,
      name: compiled.name,
      out: path.resolve(outPath),
      bytes: compiled.bytes,
      usedModules: compiled.usedModules,
      endpoints: compiled.endpoints.map(e => ({ target: e.id + '.' + e.key, label: e.label, role: e.role, base: e.base })),
      moods: ['exploration', 'combat', 'boss_battle', 'low_hp_threat', 'low_hp_aftermath']
    };
    if (flags.demo) {
      const demoPath = String(flags.demo);
      fs.mkdirSync(path.dirname(path.resolve(demoPath)), { recursive: true });
      const rel = path.relative(path.dirname(path.resolve(demoPath)), path.resolve(outPath)).replace(/\\/g, '/');
      fs.writeFileSync(demoPath, env.Cartridge.makeDemoHTML(rel, compiled.name), 'utf8');
      result.demo = path.resolve(demoPath);
    }
    print(result);
    return;
  }

  throw Error('Unknown command: ' + cmd + '. Run "node opensynthrack.cjs help" for usage.');
}

module.exports={loadEngine};
if(require.main===module)try {
  main();
} catch (e) {
  console.error(JSON.stringify({ ok: false, error: e.message || String(e) }));
  process.exitCode = 1;
}
