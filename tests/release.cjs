'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const read = f => fs.readFileSync(path.join(root,f),'utf8');
const {version,license} = require('../package.json');
assert.equal(license,'MIT');
assert.match(read('LICENSE'), /^MIT License\r?\n/);
for (const file of ['index.html','START-HERE.txt']) assert(read(file).includes(version),file);
assert(read('PLAY.html').includes('<span>'+version.split('.').slice(0,2).join('.')+'</span>'));
function checkLink(source, link) {
  if (/^(?:https?:|data:|#)/.test(link)) return;
  const file = path.resolve(root,path.dirname(source),decodeURIComponent(link.split('#')[0]));
  assert(!path.relative(root,file).startsWith('..') && fs.existsSync(file),source + ' links to ' + link);
}
for (const dir of ['.', 'docs', 'core', 'core/studies','auditions/Studio']) {
  for (const file of fs.readdirSync(path.join(root,dir))) {
    if (!/\.(md|html)$/.test(file)) continue;
    const source = path.join(dir,file);
    const pattern = file.endsWith('.md') ? /\]\(([^)\s]+)\)/g : /(?:src|href)="([^"]+)"/g;
    for (const [,link] of read(source).matchAll(pattern)) checkLink(source,link);
  }
}
const {execFileSync} = require('node:child_process');
for (const title of ['The House Remembers','The Bell Below']) {
  const f = path.resolve(root, 'compositions', title+'.opensynthrack.json');
  const info = JSON.parse(execFileSync(process.execPath, [path.join(root,'opensynthrack.cjs'),'validate',f], {encoding:'utf8'}));
  assert(info.ok,title);
}
console.log('Release metadata, local links and editable scores passed.');
