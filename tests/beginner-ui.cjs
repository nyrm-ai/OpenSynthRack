'use strict';
// Offline Chrome UI test for v3 beginner features:
// Ctrl+R redo, clickable glossary terms, module ? -> yNN demo launch,
// yNN dropdown visibility toggle, and #yNN URL hash loading.
const browser = require('./browser.cjs');
const assert = require('node:assert/strict');
const sleep = ms => new Promise(r => setTimeout(r, ms));

browser(async ({ evaluate: E, click, reload, send, errors }) => {
  const check = async s => assert(await E('Boolean(' + s + ')'), s);
  async function until(s) {
    for (let i = 0; i < 85; i++) {
      if (await E('Boolean(' + s + ')')) return;
      await sleep(60);
    }
    throw Error('Timed out: ' + s);
  }

  // 1. Default state: yNN basics stay hidden from preset dropdown (76 options), 82 basics exist.
  await check('projects.length===76 && Studies.size===67 && Studies.basicsSize===82 && !Studies.showBasics');
  await check('$("#preset").options.length===76');

  // 2. Ctrl+Z undo and Ctrl+R redo (must NOT reload page!).
  await E('window.__opensynthrackNoReloadMarker = 42');
  await click('[data-add="osc"]');
  await check('project.modules.some(m=>m.id==="osc1")');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2 });
  await check('!project.modules.some(m=>m.id==="osc1")');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'r', code: 'KeyR', windowsVirtualKeyCode: 82, modifiers: 2 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'r', code: 'KeyR', windowsVirtualKeyCode: 82, modifiers: 2 });
  await check('project.modules.some(m=>m.id==="osc1") && window.__opensynthrackNoReloadMarker===42');

  // Undo back to clean state before switching presets
  await click('#undo');
  await E('dirty=false;projectHeader()');

  // 3. Open module ? help dialog -> verify clickable glossary link -> click Back -> click "Hear what it does (yNN)".
  await click('#mod-body .modHead button[title^="How to connect"]');
  await check('$("#dialog").open && $$("#dialog .termLink").length >= 1 && $("#hearModuleBasic")');
  await click('#dialog .termLink');
  await check('$("#dialog").open && $("#dialog").textContent.includes("Plain-English Glossary")');
  await E('Array.from($$("#dialog button")).find(b=>b.textContent.includes("Back")).click()');
  await check('$("#hearModuleBasic")');
  await click('#hearModuleBasic');
  await until('project.study==="y31" && lastStatus?.running && lastStatus.peak > .001');
  await check('!$("#studyNotes").hidden && $("#studyB")');
  await click('#studyB');
  await until('Studies.preview && getModule("flt").bypass===true && lastStatus.peak > .001');
  await click('#stop');

  // 4. Glossary toolbar button & search.
  await click('#glossaryBtn');
  await check('$("#dialog").open && $$("#dialog .studyRow").length >= 40');
  await E('$("#findTerm").value="wavefolder";$("#findTerm").dispatchEvent(new Event("input"))');
  await check('$$("#dialog .studyRow").length >= 1');
  await click('#dialog .close');

  // 5. Toggle "Show yNN basics in preset dropdown" ON and OFF.
  await click('#examples');
  await click('[data-group="__basics__"]');
  await check('$$(".studyRow").length === 82');
  await click('#toggleBasicsDropdown');
  await check('Studies.showBasics && $("#preset").options.length === 76 + 82');
  await click('#toggleBasicsDropdown');
  // While y31 is the active project, it stays listed as the single current item (76 + 1 = 77);
  // switching back to preset 0 drops the dropdown back to exactly 76.
  await check('!Studies.showBasics && $("#preset").options.length === 77');
  await click('#dialog .close');
  await E('switchProject(projects[0], 0)');
  await check('$("#preset").options.length === 76');

  // 6. Deep link #y08 opens Sampler forward/reverse demo directly.
  await E('location.hash="y08"');
  await reload();
  await check('project.study==="y08" && project.name==="y08 · Sampler" && !$("#studyNotes").hidden');

  assert.deepEqual(errors, []);
  console.log({ ctrlRRedo: 'ok', glossaryLinks: 'ok', basicDemoFromHelp: 'y31', dropdownToggle: 'ok', hashLink: 'y08', errors });
}).catch(e => { console.error(e); process.exitCode = 1; });
