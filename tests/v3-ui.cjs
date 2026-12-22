'use strict';
// Offline Chrome UI test for all v3 interactive features:
// 1) Empty-rack build-from-scratch workshop + "Compare alternatives" pop-out -> audible instrument
// 2) In-place module preset swapping (keeps all cables!)
// 3) Rack Snapshots save & recall (keeps all cables!)
// 4) Controlled Explore / Vary dialog + Undo
// 5) Live recording dialog (graceful local guidance on file://)
// 6) "The Undertow" live AudioWorklet playback
const browser = require('./browser.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sleep = ms => new Promise(r => setTimeout(r, ms));

browser(async ({ evaluate: E, click, errors, profile }) => {
  const check = async s => assert(await E('Boolean(' + s + ')'), s);
  async function until(s) {
    for (let i = 0; i < 85; i++) {
      if (await E('Boolean(' + s + ')')) return;
      await sleep(60);
    }
    throw Error('Timed out: ' + s);
  }

  // 1. Build-from-scratch interactive workshop ("Build your first rack from scratch")
  await click('#learn');
  await check('$$("[data-workshop]").length === 4');
  await click('[data-workshop="scratch-first"]');
  await check('project.modules.length === 0 && project.cables.length === 0 && Tutorials.active');
  // Open "Why this one? Compare..." pop-out
  await click('#tutorialCompare');
  await check('$("#dialog").open && $("#dialog").textContent.includes("Clock divider")');
  await click('#dialog .primary');
  // Step through all 18 build-from-scratch steps (add modules, wire, play, add melody, mix, echo)
  for (let i = 0; i < 18; i++) {
    await click('#tutorialDoStep');
    if (i === 5) await until('lastStatus?.running && lastStatus.peak > .001');
    else await sleep(40);
  }
  await until('lastStatus?.running && lastStatus.peak > .001');
  await check('project.modules.length === 7 && project.cables.length === 9 && $("#coach").textContent.includes("Workshop complete")');
  await click('#coach .primary');
  await click('#stop');

  // 2. Load "The Undertow" (index 8) and confirm live AudioWorklet playback
  await E('switchProject(projects[8], 8)');
  await check('project.name === "The Undertow" && project.modules.length === 32');
  await click('#play');
  await until('lastStatus?.running && !lastStatus.fault && lastStatus.peak > .01');

  // 3. In-place module preset swap (keeps every cable connected!)
  const cablesBefore = await E('project.cables.length');
  await click('#mod-ladL .menu');
  await E('Array.from($$("#dialog button")).find(b=>b.textContent.includes("Singing analog lead")).click()');
  await check('getModule("ladL").params.cutoff === 980 && project.cables.length === ' + cablesBefore);

  // 4. Rack Snapshots (save -> tweak -> recall in-place)
  await click('#snapshotsBtn');
  await click('#saveSnapshot');
  await click('#dialog .close');
  await E('paramSet("ladL", "cutoff", 220)');
  await check('getModule("ladL").params.cutoff === 220');
  await click('#snapshotsBtn');
  await click('[data-snapshot="0"]');
  await check('getModule("ladL").params.cutoff === 980 && project.cables.length === ' + cablesBefore);

  // 5. Explore / Vary dialog (safe defaults + Vary + Undo)
  const beforeVary = await E('getModule("vault").params.hall');
  await click('#varyBtn');
  await check('$("#dialog").open && $$(".varyLocks button.locked").length >= 4');
  await click('#varyNow');
  await click('#dialog .close');
  await click('#undo');
  await check('getModule("vault").params.hall === ' + beforeVary);

  // 6. Direct Record button on Sampler (graceful guidance on file://)
  await click('#mod-ghostRev .recBtn');
  await check('$("#dialog").open && $("#dialog").textContent.includes("Start-OpenSynthRack.bat")');
  await click('#dialog .close');

  // 7. Live Multi-Track Session Recording (● Rec button in transport -> downloads 10ch Audacity WAV!)
  await click('#rec');
  await check('live.recording && $("#rec").classList.contains("recording")');
  await sleep(650);
  await click('#rec');
  await until('!live.recording && $("#dialog").open && $("#dialog").textContent.includes("Multi-track WAV ready (10 channels)")');
  const recFile = path.join(profile, 'The Undertow - Live (10ch).wav');
  for (let i = 0; i < 60 && !fs.existsSync(recFile); i++) await sleep(50);
  assert(fs.existsSync(recFile), 'Expected live 10ch Audacity WAV download');
  const recBuf = fs.readFileSync(recFile);
  assert.equal(recBuf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(recBuf.readUInt16LE(22), 10, 'Live recorded WAV must have 10 channels');
  await click('#dialog .primary');

  // 8. Game Cartridge live HP/Enemies/Boss simulator & standalone .game.js download
  await click('#extras');
  await E('Array.from($$("#dialog button")).find(b=>b.textContent.includes("Game Cartridge")).click()');
  await check('$("#dialog").open && $("#cartReadout").textContent.includes("exploration")');
  await E('Array.from($$("#dialog button")).find(b=>b.textContent.includes("Low HP + Boss")).click()');
  await check('$("#cartReadout").textContent.includes("low_hp_threat")');
  await E('Array.from($$("#dialog button")).find(b=>b.textContent.includes("Low HP + Cleared")).click()');
  await check('$("#cartReadout").textContent.includes("low_hp_aftermath")');
  await click('#downloadCartridge');
  const cartFile = path.join(profile, 'The Undertow.opensynthrack.game.js');
  for (let i = 0; i < 60 && !fs.existsSync(cartFile); i++) await sleep(50);
  assert(fs.existsSync(cartFile), 'Expected standalone .opensynthrack.game.js download');
  await click('#dialog .close');

  await click('#stop');
  assert.deepEqual(errors, []);
  console.log({
    emptyRackWorkshop: '18/18 steps + compare pop-out + audio ok',
    undertowLive: 'ok',
    inPlacePresetSwap: 'ok',
    rackSnapshots: 'ok',
    exploreVary: 'ok',
    recorderDialog: 'ok',
    liveMultiTrackRec: '10ch WAV (' + recBuf.length + ' bytes)',
    gameCartridgeExport: fs.statSync(cartFile).size + ' bytes',
    errors
  });
}).catch(e => { console.error(e); process.exitCode = 1; });
