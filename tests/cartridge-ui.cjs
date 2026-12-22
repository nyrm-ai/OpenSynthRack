'use strict';
// Open the actual generated page without any studio scripts in the tab.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {setTimeout:wait} = require('node:timers/promises');
const browser = require('./browser.cjs');

async function test() {
  const root = path.resolve(__dirname, '..');
  fs.mkdirSync(path.join(root, '.tmp'), {recursive:true});
  const dir = fs.mkdtempSync(path.join(root,'.tmp','cartridge-'));
  try {
    const demo = path.join(dir,'test page.html');
    execFileSync(process.execPath,[path.join(root,'opensynthrack.cjs'),'export-game',
      'The Undertow','--out',path.join(dir,'music #1.game.js'),'--demo',demo]);
    await browser(async ({evaluate:E,click,errors}) => {
      assert(await E('createStillwellMusic === createOpenSynthRackMusic'));
      for (let start=0; start<2; start++) {
        await click('#play');
        for (let i=0;i<100 && !await E('music.running');i++) await wait(50);
        assert(await E('music.running'),await E('out.textContent'));
        await click('button[onclick="preset(18,3,true)"]');
        assert.match(await E('out.textContent'),/low_hp_threat/);
        await click('button[onclick="preset(18,0,false)"]');
        assert.match(await E('out.textContent'),/low_hp_aftermath/);
        await click('#stop');
        assert.equal(await E('music.running'),false);
      }
      assert.deepEqual(errors,[]);
    },path.relative(root,demo));
  } finally {
    fs.rmSync(dir,{recursive:true,force:true});
  }
  console.log('Standalone game page, low-health states, stop and restart passed.');
}
test();
