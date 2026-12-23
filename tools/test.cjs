'use strict';
const {spawnSync} = require('node:child_process');
const {resolve} = require('node:path');

const fast = ['release', 'project', 'sources', 'patterns', 'effects', 'spatial',
  'composition', 'cli-and-multitrack', 'cartridge', 'beginner-rules',
  'collection','instruments','format-audit','example-guide --check', '../tools/peaks --check'];
const long = ['bank', 'studies', 'soak', 'v3-features'];
const browser = ['listening', 'cartridge-ui', 'studio', 'beginner-ui', 'v3-ui', 'workshops',
  'score-ui', 'integration', 'edit', 'tutorial', 'render', 'navigation', 'history', 'instrument-ui', 'listen-ui'];
const suites = {quick:fast, '--browser':browser, '--full':[...fast,...long,...browser]};
const tests = suites[process.argv[2] || 'quick'];
if (!Array.isArray(tests)) throw Error('Use node tools/test.cjs [--browser|--full]');
for (const spec of tests) {
  const [name,...args] = spec.split(' ');
  console.log('\nRunning ' + spec);
  const run = spawnSync(process.execPath,[resolve(__dirname,'../tests',name+'.cjs'),...args],
    {stdio:'inherit', cwd:resolve(__dirname,'..')});
  if (run.error) throw run.error;
  if (run.status !== 0) process.exit(run.status || 1);
}
console.log('\n' + tests.length + ' checks passed.');
