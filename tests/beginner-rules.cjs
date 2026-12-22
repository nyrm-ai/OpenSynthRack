'use strict';
// Permanent enforcement of OpenSynthRack's beginner-first rules (see AGENTS.md & core/CONTRACT.md).
// Fails if ANY module in Library lacks plain-English copy, a dedicated yNN basic demo,
// audible A/B contrast, or valid glossary cross-links.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { render, experiment } = require('./preview-study.cjs');

const root = path.join(__dirname, '..');
const files = [
  'space',
  'core/sources', 'core/effects', 'core/expressions','core/music','core/acoustic','core/patterns', 'core/spatial', 'core/speakers',
  'core/project', 'core/host', 'core/glossary',
  'core/studies/kit', 'core/studies/drum', 'core/studies/poly', 'core/studies/mix',
  'core/studies/effect', 'core/studies/chain', 'core/studies/space', 'core/studies/v3', 'core/studies/basics'
];
const code = files.map(f => fs.readFileSync(path.join(root, f + '.js'), 'utf8')).join('\n');
const lib = Function(code + `
  return {
    Library, Project, Speakers, Glossary, prepareGraph, PerformanceEngine,
    examples: StudyKit.build(Library, [drumStudies, polyStudies, mixStudies, effectStudies, chainStudies, spaceStudies, v3Studies]),
    basics: StudyKit.buildBasics(Library, [basicStudies])
  };
`)();

const { Library, Project, Glossary, examples, basics } = lib;
const allCodes = new Set([...examples.map(s => s.code), ...basics.map(s => s.code)]);

// 1. Every module in Library has plain-English help copy.
for (const [type, spec] of Object.entries(Library)) {
  assert(typeof spec.name === 'string' && spec.name.trim(), type + ' missing name');
  assert(typeof spec.about === 'string' && spec.about.trim().length >= 20, type + ' missing beginner about text');
  assert(typeof spec.patch === 'string' && spec.patch.trim().length >= 15, type + ' missing beginner patch text');
}

// 2. Glossary integrity: unique IDs, plain text, valid related links & hear demo codes.
const termIds = new Set();
assert(Glossary.entries.length >= 40, 'Expected rich plain-English glossary');
for (const entry of Glossary.entries) {
  assert(!termIds.has(entry.id), 'Duplicate glossary id ' + entry.id);
  termIds.add(entry.id);
  assert(entry.title && entry.title.trim(), entry.id + ' missing title');
  assert(entry.plain && entry.plain.trim().length >= 25, entry.id + ' missing plain explanation');
  assert(entry.aliases.length >= 1, entry.id + ' needs at least one alias');
  if (entry.hear) assert(allCodes.has(entry.hear), 'Glossary ' + entry.id + ' links to missing demo ' + entry.hear);
}
for (const entry of Glossary.entries) {
  for (const rel of entry.related) {
    assert(termIds.has(rel), 'Glossary ' + entry.id + ' references missing related term ' + rel);
  }
}

// 3. Every single module in Library has a dedicated yNN basic demo with audible A/B contrast.
const coveredModules = new Set();
const seconds = 4;
let minRMS = 1, maxPeak = 0, minDelta = 1;

for (const [i, s] of basics.entries()) {
  const expectedCode = 'y' + String(i + 1).padStart(2, '0');
  assert.equal(s.code, expectedCode, 'Expected sequential code ' + expectedCode);
  assert.equal(s.project.study, expectedCode);
  assert(s.module && Library[s.module], s.code + ' missing valid module type');
  assert(!coveredModules.has(s.module), 'Duplicate yNN basic demo for module ' + s.module);
  coveredModules.add(s.module);

  // Serialization round-trip
  assert.deepEqual(Project.parse(Project.stringify(s.project, Library), Library), s.project, s.code + ' round-trip');

  // No orphan modules (every module reaches an output)
  const audible = new Set(s.project.modules.filter(m => ['output', 'pan', 'direct'].includes(m.type)).map(m => m.id));
  assert(audible.size > 0, s.code + ' needs an output module');
  for (const id of [...Project.order(s.project, Library)].reverse()) {
    if (audible.has(id)) {
      for (const [src, dst] of s.project.cables) {
        if (dst.split('.')[0] === id) audible.add(src.split('.')[0]);
      }
    }
  }
  for (const m of s.project.modules) {
    assert(audible.has(m.id), s.code + ' has disconnected module ' + m.name);
  }

  // Render A and B stereo audio and confirm both are audible, safe, and clearly distinct.
  const A = render(lib, s.project, seconds);
  const B = render(lib, experiment(s), seconds);
  for (const [label, r] of [['A', A], ['B', B]]) {
    assert(r.peak <= .7801, s.code + ' ' + label + ' exceeded ceiling: ' + r.peak);
    assert(r.rms > .0005 && r.first >= 0, s.code + ' ' + label + ' silent or too quiet: rms=' + r.rms);
    minRMS = Math.min(minRMS, r.rms);
    maxPeak = Math.max(maxPeak, r.peak);
  }
  let diffSq = 0;
  for (let ch = 0; ch < 2; ch++) {
    for (let j = 0; j < A.data[ch].length; j++) {
      const d = A.data[ch][j] - B.data[ch][j];
      diffSq += d * d;
    }
  }
  const delta = Math.sqrt(diffSq / (2 * A.data[0].length));
  assert(delta > .001, s.code + ' (' + s.module + ') A/B difference too small: ' + delta);
  minDelta = Math.min(minDelta, delta);
}

const missing = Object.keys(Library).filter(t => !coveredModules.has(t));
assert.deepEqual(missing, [], 'Modules missing mandatory yNN basic demo: ' + missing.join(', '));

console.log({
  modulesCovered: coveredModules.size + '/' + Object.keys(Library).length,
  glossaryTerms: Glossary.entries.length,
  basicDemos: basics.length,
  seconds,
  maxPeak: +maxPeak.toFixed(4),
  minRMS: +minRMS.toFixed(4),
  minDelta: +minDelta.toFixed(5)
});
