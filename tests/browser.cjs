'use strict';
// Run a callback against this project's actual PLAY.html. Requires modern Node and Chrome.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { pathToFileURL } = require('node:url');

module.exports = async function browser(run,entry='PLAY.html') {
  const root = path.dirname(__dirname);
  const file = path.join(root, entry);
  const chrome = [
    process.env.CHROME_PATH,
    ...[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean)
       .map(dir=>path.join(dir,'Google','Chrome','Application','chrome.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'
  ].find(bin=>bin&&fs.existsSync(bin));
  fs.accessSync(file);
  if(!chrome)throw Error('Set CHROME_PATH to your Chrome or Chromium executable.');
  const profile = fs.mkdtempSync(path.join(__dirname, 'chrome-'));
  const child = spawn(chrome, [
    '--headless=new', '--mute-audio', '--disable-gpu', '--remote-debugging-pipe',
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-component-update', '--disable-extensions', '--disable-sync', '--no-pings',
    '--disable-default-apps', '--host-resolver-rules=MAP * ~NOTFOUND',
    '--user-data-dir=' + profile, 'about:blank'
  ], {
    cwd: root, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'],
    env: { ...process.env, TEMP: profile, TMP: profile }
  });

  // Chrome's two private pipes carry NUL-delimited JSON. No listening port.
  const write = child.stdio[3], read = child.stdio[4];
  const pending = new Map(), loaded = new Map(), errors = [];
  let nextId = 1, sessionId, failure, stderr = '';
  const fragments = [];
  child.stderr.setEncoding('utf8').on('data', s => { stderr = (stderr + s).slice(-2048); });
  function fail(err) {
    failure ||= err;
    for (const req of pending.values()) req.reject(failure);
    pending.clear();
  }
  const done = new Promise(resolve => {
    child.once('error', err => { fail(err); resolve(); });
    child.once('exit', code => { fail(new Error('Chrome exited (' + code + '): ' + stderr)); resolve(); });
  });
  write.on('error', fail);
  read.on('error', fail).on('end', () => fail(new Error('Chrome pipe closed: ' + stderr)));
  const describe = e => e.exception?.description || e.exception?.value || e.text;
  read.setEncoding('utf8').on('data', chunk => {
    // Assemble large renders and PNGs once, without rescanning earlier chunks.
    const parts = chunk.split('\0');
    for (let i = 0; i < parts.length; ++i) {
      fragments.push(parts[i]);
      if (i === parts.length - 1) break;
      const raw = fragments.join('');
      fragments.length = 0;
      if (!raw) continue;
      let msg;
      try { msg = JSON.parse(raw); } catch (err) { fail(err); return; }
      const req = pending.get(msg.id);
      if (req) {
        pending.delete(msg.id);
        if (msg.error) req.reject(new Error(req.method + ': ' + msg.error.message));
        else req.resolve(msg.result);
      } else if (sessionId && msg.sessionId === sessionId) {
        const p = msg.params;
        if (msg.method === 'Runtime.exceptionThrown') errors.push(describe(p.exceptionDetails));
        if (msg.method === 'Page.lifecycleEvent' && p.name === 'load') loaded.set(p.frameId, p.loaderId);
        if (msg.method === 'Inspector.targetCrashed') fail(new Error('Chrome page crashed'));
      }
    }
  });

  function command(method, params = {}, sessionId, timeout = 60000) {
    if (failure) return Promise.reject(failure);
    const id = nextId++;
    const message = JSON.stringify({ id, method, params, sessionId });
    let timer;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, method });
      timer = setTimeout(() => reject(new Error(method + ' timed out: ' + stderr)), timeout);
      write.write(message + '\0');
    }).finally(() => { clearTimeout(timer); pending.delete(id); });
  }
  const send = (method, params) => command(method, params, sessionId);
  async function evaluate(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true
    });
    if (exceptionDetails) throw new Error(describe(exceptionDetails));
    return result.value;
  }
  async function waitForLoad(frameId, match) {
    const deadline = Date.now() + 15000;
    while (!match(loaded.get(frameId))) {
      if (failure) throw failure;
      if (Date.now() >= deadline) throw new Error('Timed out loading PLAY.html: ' + stderr);
      await delay(20);
    }
  }
  async function reload() {
    const { frameTree: { frame } } = await send('Page.getFrameTree');
    await send('Page.reload', { ignoreCache: true });
    await waitForLoad(frame.id, id => id && id !== frame.loaderId);
  }
  async function click(selector) {
    const pos = await evaluate('(' + function (selector) {
      const target = document.querySelector(selector);
      if (!target) throw new Error('Missing element: ' + selector);
      target.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const box = target.getBoundingClientRect();
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      if (!target.contains(document.elementFromPoint(x, y))) throw new Error('Obscured: ' + selector);
      return { x, y };
    } + ')(' + JSON.stringify(selector) + ')');
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...pos });
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, ...pos, button: 'left', clickCount: 1 });
    }
  }
  async function screenshot(filename) {
    const output = path.resolve(root, filename);
    const relative = path.relative(root, output);
    if (path.isAbsolute(relative) || relative.startsWith('..') || !/\.png$/i.test(output))
      throw new Error('Provide a PNG path inside the project');
    const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(output, data, 'base64');
  }
  async function resize(width, height, mobile = false) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  }

  try {
    const { targetId } = await command('Target.createTarget', { url: 'about:blank' });
    ({ sessionId } = await command('Target.attachToTarget', { targetId, flatten: true }));
    await command('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: profile });
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Page.setLifecycleEventsEnabled', { enabled: true });
    await send('Network.enable');
    await send('Network.setBlockedURLs', { urls: ['http://*', 'https://*', 'ws://*', 'wss://*'] });
    await send('Network.emulateNetworkConditions', {
      offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1
    });
    await resize(1366, 768);
    const nav = await send('Page.navigate', { url: pathToFileURL(file).href });
    if (nav.errorText) throw new Error(nav.errorText);
    await waitForLoad(nav.frameId, id => id && id === nav.loaderId);
    return await run({ evaluate, click, screenshot, resize, reload, send, errors, profile });
  } finally {
    await command('Browser.close', {}, undefined, 2000).catch(() => {});
    await Promise.race([done, delay(3000, null, { ref: false })]);
    if (child.pid && child.exitCode === null && child.signalCode === null) child.kill();
    await done;
    if (path.dirname(profile) === __dirname && /^chrome-[A-Za-z0-9]{6}$/.test(path.basename(profile))) {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
    }
  }
};
