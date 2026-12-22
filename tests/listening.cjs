'use strict';
const browser = require('./browser.cjs');
const assert = require('node:assert/strict');
const {setTimeout:wait} = require('node:timers/promises');

browser(async ({evaluate:E,click,resize,errors,reload}) => {
  const until = async expression => {
    for (let i=0;i<100;i++) {
      if (await E(expression)) return;
      await wait(60);
    }
    throw Error('Timeout waiting for ' + expression);
  };
  for (const w of [320,375,768,1024,1440]) {
    await resize(w,860);
    assert(await E('document.documentElement.scrollWidth <= innerWidth'),w+'px');
  }
  assert(await E('audio.paused && !navigator.onLine'));
  await click('a[href="#nyrm"]');
  assert(await E("location.hash === '#nyrm' && document.querySelector('#nyrm').innerText.includes(\"Hi, I'm Nyrm.\")"));
  await click('#listen');
  for (const [i,patch] of ['x67','x67','x59','the-undertow'].entries()) {
    if (i) await click('.tracks button:nth-child('+(i+1)+')');
    await until('!audio.paused && audio.currentTime > .05 && audio.duration === Number(seek.max)');
    assert.equal(await E('$("#patch").hash'),'#'+patch);
  }
  await click('#listen');
  assert(await E('audio.paused'));
  await click('#patch');
  await wait(400);
  await until('typeof project !== "undefined" && project.name === "The Undertow"');
  await E('localStorage.setItem("stillwell.showBasics.v3","1");location.hash="x67"');
  await reload();
  await until('project.name === "x67 · The House Remembers" && Studies.get().code === "x67"');
  assert(await E('fileName("Eight.stillwell.json",".opensynthrack.json")==="Eight.opensynthrack.json"'));
  assert(await E('Array.from($("#preset").options).some(o=>o.textContent.includes("y01"))'));
  assert.deepEqual(errors,[]);
  console.log('Four excerpts, mobile widths, live patch links and legacy preference passed.');
}, 'index.html');
