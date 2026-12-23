'use strict';
// Archive only committed files. Neither the working directory nor .git is copied.
const path = require('node:path');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {version} = require('../package.json');
const root = path.resolve(__dirname, '..');
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8'}).trim();
if (/['"]Local\//i.test(fs.readFileSync(path.join(root,'PLAY.html'),'utf8'))) throw Error('Detach the private catalog before packaging.');
if (git('status','--porcelain')) throw Error('Commit or set aside pending changes before packaging.');
const commit = git('rev-parse','--verify','HEAD');
const out = path.join(root,'dist');
fs.mkdirSync(out,{recursive:true});
const studio = ['PLAY.html', 'LICENSE', 'START-HERE.txt', 'Start-OpenSynthRack.bat',
  'serve.py', 'space.js', 'compositions', 'core/*.js', 'core/*.css'];
const sums = [];
for (const [edition,files] of [['Studio',studio],['Source',[]]]) {
  const name = 'OpenSynthRack-' + version + '-' + edition;
  const file = path.join(out, name + '.zip');
  git('archive','--format=zip','--prefix='+name+'/','--output='+file,commit,'--',...files);
  const bytes = fs.readFileSync(file);
  const hash = createHash('sha256').update(bytes).digest('hex');
  sums.push(hash+'  '+path.basename(file));
  console.log(path.basename(file), bytes.length, 'bytes');
}
fs.writeFileSync(path.join(out,'SHA256SUMS'),sums.join('\n')+'\n');
console.log('Packaged commit',commit);
