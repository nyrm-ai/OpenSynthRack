'use strict';
// Direct live audio recording from any microphone, USB instrument interface,
// or virtual audio cable / DAW input into Sampler or Granular cloud.
const Recorder = (() => {
  const MAX_SECONDS = 30;
  const TARGET_SR = 48000;

  function resampleLinear(input, fromSR, toSR) {
    if (fromSR === toSR) return input;
    const outLen = Math.max(1, Math.min(MAX_SECONDS * toSR, Math.round(input.length * toSR / fromSR)));
    const out = new Float32Array(outLen);
    const ratio = fromSR / toSR;
    for (let i = 0; i < outLen; i++) {
      const pos = i * ratio;
      const k = Math.floor(pos);
      const a = input[Math.min(k, input.length - 1)];
      const b = input[Math.min(k + 1, input.length - 1)];
      out[i] = a + (b - a) * (pos - k);
    }
    return out;
  }

  function processTake(raw, sr, { trim = true, normalize = true } = {}) {
    let start = 0, end = raw.length;
    if (trim) {
      const thresh = 0.008;
      while (start < end && Math.abs(raw[start]) < thresh) start++;
      while (end > start + 1 && Math.abs(raw[end - 1]) < thresh) end--;
      // Leave tiny natural pad around attack & release
      start = Math.max(0, start - Math.round(sr * 0.008));
      end = Math.min(raw.length, end + Math.round(sr * 0.04));
      if (end - start < Math.round(sr * 0.05)) { start = 0; end = raw.length; }
    }
    let slice = raw.subarray(start, end);
    let mono = resampleLinear(slice, sr, TARGET_SR);
    if (mono.length > MAX_SECONDS * TARGET_SR) mono = mono.subarray(0, MAX_SECONDS * TARGET_SR);
    const out = new Float32Array(mono.length);
    let peak = 0;
    for (let i = 0; i < mono.length; i++) peak = Math.max(peak, Math.abs(mono[i]));
    const gain = normalize && peak > 0.001 ? Math.min(12, 0.9 / peak) : 1;
    // Gentle 4 ms edge fades to prevent clicks when looped or reversed
    const fade = Math.min(Math.floor(out.length / 4), Math.round(TARGET_SR * 0.004));
    for (let i = 0; i < out.length; i++) {
      let s = mono[i] * gain;
      if (i < fade) s *= i / fade;
      else if (i >= out.length - fade) s *= (out.length - 1 - i) / fade;
      out[i] = Math.max(-1, Math.min(1, s));
    }
    return out;
  }

  const workletCode = `
    class CaptureProcessor extends AudioWorkletProcessor {
      process(inputs) {
        const ch = inputs[0] && inputs[0][0];
        if (ch && ch.length) this.port.postMessage(ch.slice());
        return true;
      }
    }
    registerProcessor('opensynthrack-capture', CaptureProcessor);
  `;

  function open(moduleId) {
    const target = getModule(moduleId);
    if (!target) return;
    const body = popup('Record live audio · ' + target.name, true);
    const secure = location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost';
    const hasMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

    if (!secure || !hasMedia) {
      body.append(
        el('p', '', 'Recording needs microphone permission and a studio opened over HTTPS or a local server.'),
        el('p', '', 'On Windows, run Start-OpenSynthRack.bat. Or run python3 serve.py in the studio folder and follow the printed link.'),
        el('p', 'mini', 'You can also load an audio file directly from disk.'),
        row(
          button('Load audio file from disk…', () => { closeDialog(); loadSample(moduleId); }, 'primary'),
          button('Close', closeDialog)
        )
      );
      return;
    }

    let stream = null, ctx = null, worklet = null, analyser = null, previewSrc = null;
    let recording = false, chunks = [], totalSamples = 0, captureSR = 48000, meterRAF = 0;
    let recordedRaw = null;

    const status = el('p', '', 'Choose your microphone, audio interface, or DAW virtual input, then press Start recording.');
    const deviceSel = el('select'); deviceSel.id = 'recDevice';
    deviceSel.add(new Option('Default audio input', ''));
    const meterWrap = el('div', 'recMeter');
    const meterBar = el('span'); meterWrap.append(meterBar);
    const timer = el('output', '', '0.0 s / 30 s');
    const nameInput = input('Live take', 80);
    const trimChk = el('input'); trimChk.type = 'checkbox'; trimChk.checked = true;
    const normChk = el('input'); normChk.type = 'checkbox'; normChk.checked = true;

    const recBtn = button('● Start recording', toggleRec, 'primary'); recBtn.id = 'recToggle';
    const playBtn = button('▶ Preview take', previewTake); playBtn.disabled = true;
    const useBtn = button('Use in ' + target.name, commitTake, 'primary'); useBtn.disabled = true;

    function cleanup() {
      cancelAnimationFrame(meterRAF);
      if (previewSrc) { try { previewSrc.stop(); } catch {} previewSrc = null; }
      if (worklet) { try { worklet.disconnect(); } catch {} worklet = null; }
      if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
      if (ctx && ctx.state !== 'closed') { ctx.close().catch(() => {}); ctx = null; }
      recording = false;
    }
    modal.addEventListener('close', cleanup, { once: true });

    async function refreshDevices() {
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        const inputs = list.filter(d => d.kind === 'audioinput');
        const prev = deviceSel.value;
        deviceSel.replaceChildren(new Option('Default audio input', ''));
        inputs.forEach((d, idx) => {
          deviceSel.add(new Option(d.label || ('Audio input ' + (idx + 1)), d.deviceId));
        });
        if (prev) deviceSel.value = prev;
      } catch {}
    }

    async function armInput() {
      cleanup();
      const constraints = {
        audio: {
          ...(deviceSel.value ? { deviceId: { exact: deviceSel.value } } : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      };
      stream = await navigator.mediaDevices.getUserMedia(constraints);
      await refreshDevices();
      ctx = new AudioContext({ latencyHint: 'interactive' });
      captureSR = ctx.sampleRate;
      const src = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);

      const url = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(workletCode);
      await ctx.audioWorklet.addModule(url);
      worklet = new AudioWorkletNode(ctx, 'opensynthrack-capture');
      worklet.port.onmessage = e => {
        if (!recording) return;
        const buf = e.data;
        chunks.push(buf);
        totalSamples += buf.length;
        const secs = totalSamples / captureSR;
        timer.textContent = secs.toFixed(1) + ' s / ' + MAX_SECONDS + ' s';
        if (secs >= MAX_SECONDS) stopRec();
      };
      src.connect(worklet);

      const wave = new Float32Array(analyser.fftSize);
      const drawMeter = () => {
        if (!analyser) return;
        analyser.getFloatTimeDomainData(wave);
        let peak = 0;
        for (let i = 0; i < wave.length; i++) peak = Math.max(peak, Math.abs(wave[i]));
        meterBar.style.width = Math.min(100, Math.round(Math.sqrt(peak) * 115)) + '%';
        meterRAF = requestAnimationFrame(drawMeter);
      };
      drawMeter();
    }

    function stopRec() {
      if (!recording) return;
      recording = false;
      recBtn.textContent = '● Record again';
      const joined = new Float32Array(totalSamples);
      let off = 0;
      for (const c of chunks) { joined.set(c, off); off += c.length; }
      recordedRaw = joined;
      playBtn.disabled = useBtn.disabled = joined.length < 64;
      status.textContent = joined.length >= 64
        ? 'Captured ' + (joined.length / captureSR).toFixed(2) + ' seconds. Preview it, then click Use in ' + target.name + ' (try Reverse mode!).'
        : 'Recording was too short. Press Record again.';
    }

    async function toggleRec() {
      if (recording) { stopRec(); return; }
      try {
        status.textContent = 'Opening audio input…';
        await armInput();
        chunks = []; totalSamples = 0; recordedRaw = null;
        recording = true;
        playBtn.disabled = useBtn.disabled = true;
        recBtn.textContent = '■ Stop recording';
        status.textContent = 'Recording live! Play your instrument, hum, or send audio from your DAW.';
      } catch (e) {
        status.textContent = 'Could not open audio input: ' + (e.message || e);
      }
    }

    async function previewTake() {
      if (!recordedRaw) return;
      const mono = processTake(recordedRaw, captureSR, { trim: trimChk.checked, normalize: normChk.checked });
      const pctx = ctx || new AudioContext();
      if (pctx.state === 'suspended') await pctx.resume();
      if (previewSrc) { try { previewSrc.stop(); } catch {} }
      const ab = pctx.createBuffer(1, mono.length, TARGET_SR);
      ab.copyToChannel(mono, 0);
      previewSrc = pctx.createBufferSource();
      previewSrc.buffer = ab;
      previewSrc.connect(pctx.destination);
      previewSrc.start();
    }

    function commitTake() {
      if (!recordedRaw) return;
      try {
        const mono = processTake(recordedRaw, captureSR, { trim: trimChk.checked, normalize: normChk.checked });
        const pcm = Project.encode(mono);
        const label = (nameInput.value.trim() || 'Live recording') + ' (' + (mono.length / TARGET_SR).toFixed(1) + 's)';
        cleanup();
        closeDialog();
        transact(() => { target.pcm = pcm; target.sampleName = label; }, 'wire', 'Recorded "' + label + '" directly into ' + target.name + '.');
      } catch (e) {
        status.textContent = e.message || String(e);
      }
    }

    const opts = row(
      (() => { const l = el('label', 'basicsToggle'); l.append(trimChk, document.createTextNode('Auto-trim silence')); return l; })(),
      (() => { const l = el('label', 'basicsToggle'); l.append(normChk, document.createTextNode('Normalize volume')); return l; })()
    );
    body.append(
      status,
      field('Audio input (mic, interface, or DAW virtual cable)', deviceSel),
      row(meterWrap, timer),
      row(recBtn, playBtn),
      field('Recording name', nameInput),
      opts,
      row(button('Cancel', closeDialog), useBtn)
    );
    refreshDevices();
  }

  return Object.freeze({ open, processTake });
})();
