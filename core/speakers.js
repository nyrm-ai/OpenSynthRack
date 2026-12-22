// Device preferences live outside projects. Only the plain object returned
// by resolve() is sent to the audio thread. Nothing here opens an AudioContext.
globalThis.Speakers = (() => {
  const storage = "opensynthrack.speakers.v2";
  const modes = {mono:"Mono",stereo:"Stereo",headphones:"Headphones",
    "2.1":"2.1",quad:"Quad","5.1":"5.1","7.1":"7.1",custom:"Custom"};
  const pair = [[-1,1],[1,1]], rear = [[-1,-1],[1,-1]], sides = [[-1,0],[1,0]];
  const custom = [...pair,...rear,...sides,[0,1],[0,-1]];
  const slotNames = ["Front left","Front right","Center","Sub / LFE","Rear left","Rear right","Side left","Side right"];
  const plans = {
    mono:[["Mono"],[[0,0]],-1],
    stereo:[["Left","Right"],pair,-1],
    headphones:[["Left ear","Right ear"],pair,-1],
    "2.1":[["Left","Right","Sub / LFE"],[...pair,[0,0]],2],
    quad:[["Front left","Front right","Rear left","Rear right"],[...pair,...rear],-1],
    "5.1":[["Front left","Front right","Center","Sub / LFE","Surround left","Surround right"],
      [...pair,[0,1],[0,0],...rear],3],
    "7.1":[slotNames,[...pair,[0,1],[0,0],...rear,...sides],3]
  };
  const seq = n => Array.from({length:n},(_,j)=>j);
  const channels = (n, fallback=2) => Number.isInteger(n) && n > 0 ? Math.min(n,8) : fallback;
  const hasMode = m => typeof m === "string" && Object.prototype.hasOwnProperty.call(modes,m);
  function mapping(map,n) {
    const used = new Set();
    const result = seq(n).map(j => {
      const index = map?.[j];
      if (!Number.isInteger(index) || index < 0 || index > 7 || used.has(index)) return -1;
      used.add(index);
      return index;
    });
    return result.map(index=>{
      if (index !== -1) return index;
      let next = 0;
      while (used.has(next)) next++;
      used.add(next);
      return next;
    });
  }
  function normalize(input) {
    const mode = hasMode(input?.mode) ? input.mode : "stereo";
    const customCount = channels(input?.customCount,4);
    const positions = custom.map((pair,j)=>pair.map((v,k)=>{
      const coordinate = input?.positions?.[j]?.[k];
      return Number.isFinite(coordinate) ? Math.max(-1,Math.min(1,coordinate)) : v;
    }));
    const maps = {};
    for (const key of Object.keys(modes)) {
      const n = key === "custom" ? customCount : plans[key][0].length;
      const saved = key === mode ? input?.map : null;
      maps[key] = mapping(saved ?? input?.maps?.[key],n);
    }
    return {mode,binaural:input?.binaural !== false,customCount,positions,maps,map:maps[mode]};
  }
  function plan(s,mode) {
    if (mode === "custom") {
      return [seq(s.customCount).map(j=>"Speaker "+(j+1)),s.positions.slice(0,s.customCount),-1];
    }
    return plans[mode];
  }
  function resolve(settings,maxChannels=2) {
    const s = normalize(settings), max = channels(maxChannels);
    const requested = s.mode;
    const [requestedLabels,requestedPositions,requestedLfe] = plan(s,requested);
    const fallback = requestedLabels.length > max;
    const mode = fallback ? (max === 1 ? "mono" : "stereo") : requested;
    const [labels,positions,lfe] = plan(s,mode);
    const remapped = s.maps[mode].some(index=>index >= max);
    const map = remapped ? seq(labels.length) : s.maps[mode];
    return {
      mode, requested, fallback, remapped, count:Math.max(...map)+1, map,
      labels:labels.slice(), positions:positions.map(pt=>pt.slice()), lfe,
      requestedLabels:requestedLabels.slice(), requestedPositions:requestedPositions.map(pt=>pt.slice()),
      requestedLfe, binaural:mode === "headphones" && s.binaural
    };
  }
  function load() {
    try { return normalize(JSON.parse((localStorage.getItem(storage) ?? localStorage.getItem('stillwell.speakers.v2')))); }
    catch { return normalize(null); }
  }
  function save(settings) {
    try { localStorage.setItem(storage,JSON.stringify(normalize(settings))); return true; }
    catch { return false; }
  }

  // Each short two-note signal occupies exactly one physical channel. Return
  // an unstarted source so the host controls the destination, mute and timing.
  function tone(ctx,layout,index) {
    const slot = layout.map.indexOf(index);
    if (slot < 0 || !Number.isInteger(index)) throw new RangeError("No speaker assigned to that channel.");
    const sr = ctx.sampleRate, n = Math.round(.48*sr);
    const buffer = ctx.createBuffer(layout.count,n,sr);
    const data = buffer.getChannelData(index);
    const hz = slot === layout.lfe ? 62 : 330 * Math.pow(2,slot/12);
    for (let j=0;j<n;j++) {
      const second = j >= n/2;
      const phase = (j - (second ? Math.ceil(n/2) : 0)) / (Math.floor(n/2)-1);
      const env = Math.sin(Math.PI*phase);
      data[j] = .04*env*env*Math.sin(2*Math.PI*hz*(second ? 1.25 : 1)*j/sr);
    }
    data[0] = data[n-1] = 0;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    return src;
  }

  // DOM helpers below run only on the main thread.
  function styles() {
    if (document.getElementById("sw-speaker-style")) return;
    const sheet = document.createElement("style");
    sheet.id = "sw-speaker-style";
    sheet.textContent = `
      .sw-route{display:grid;gap:11px;font-size:13px;line-height:1.42;color:#eef0e6}
      .sw-route .sw-top,.sw-route .sw-row,.sw-route .sw-controls{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .sw-route .sw-top{justify-content:space-between}
      .sw-route .sw-top label{display:flex;align-items:center;gap:7px}
      .sw-route .sw-top input{height:18px;width:18px;accent-color:#a2f1c3}
      .sw-route .sw-top select{min-width:72px}
      .sw-route .sw-caption,.sw-route .sw-warning{font-size:12px;color:#b7c6bf;margin:0}
      .sw-route .sw-warning{color:#ffd397}
      .sw-route .sw-channels{border-top:1px solid #394645}
      .sw-route .sw-row{padding:5px 0;border-bottom:1px solid #394645}
      .sw-route .sw-number{display:inline-block;color:#a2f1c3;width:18px;font:12px monospace}
      .sw-route .sw-row strong{min-width:100px;flex:1;font-size:12px;font-weight:550}
      .sw-route .sw-row select,.sw-route .sw-row button,.sw-route .sw-row input{padding:0 8px;min-width:0;height:34px;width:auto;font-size:12px}
      .sw-route .sw-row input{width:64px;padding:0 3px;margin-left:3px}
      .sw-route .sw-row label{display:flex;align-items:center;color:#b7c6bf;font-size:11px}
      .sw-route .sw-heading{font-weight:600;font-size:13px;margin:0}
      .sw-route .sw-controls button{font-size:12px}
      .sw-route .sw-msg{color:#ffd397}
      .sw-route .sw-msg:empty{display:none}
      .sw-pan{background:#111c1e;position:relative;min-height:104px;margin:6px 8px;border:1px solid #425653;
        border-radius:8px;cursor:crosshair;touch-action:none;user-select:none;isolation:isolate;overflow:hidden}
      .sw-pan:focus-visible{outline:2px solid #a2f1c3;outline-offset:2px}
      .sw-pan .sw-field{position:absolute;inset:12px;pointer-events:none;
        background:linear-gradient(#49666066,#49666066) 50% 50%/1px 100% no-repeat,
          linear-gradient(#49666066,#49666066) 50% 50%/100% 1px no-repeat}
      .sw-pan .sw-field:before,.sw-pan .sw-field:after{content:"";position:absolute;inset:0 10%;border:1px solid #4d706655;border-radius:50%}
      .sw-pan .sw-field:after{inset:25% 30%}
      .sw-pan .sw-label{position:absolute;font:10px/1.1 monospace;color:#a6bdb3;letter-spacing:.04em;pointer-events:none}
      .sw-pan .sw-dot{position:absolute;z-index:1;width:13px;height:13px;border-radius:50%;border:2px solid #14271e;
        background:#a2f1c3;box-shadow:0 0 0 3px #a2f1c33d,0 0 12px #a2f1c35e;transform:translate(-50%,-50%)}
    `;
    document.head.appendChild(sheet);
  }
  function add(parent,tag,cls,text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    parent.appendChild(node);
    return node;
  }
  function button(parent,label,callback) {
    const node = add(parent,"button","",label);
    node.type = "button";
    node.addEventListener("click",callback);
    return node;
  }
  function control(node,name) {
    node.setAttribute("aria-label",name);
    node.dataset.swFocus = name;
    return node;
  }
  function choose(parent,label,options,value,callback) {
    const select = control(add(parent,"select"),label);
    for (const [key,name] of Object.entries(options)) {
      add(select,"option","",name).value = key;
    }
    select.value = String(value);
    select.addEventListener("change",()=>callback(select.value));
    return select;
  }
  function mount(container,{settings=load(),maxChannels=2,onChange,onTest}={}) {
    styles();
    const root = document.createElement("div");
    root.className = "sw-route";
    container.replaceChildren(root);
    const max = channels(maxChannels);
    let s = normalize(settings), persisted = true;
    function change() {
      const focus = document.activeElement?.dataset.swFocus;
      s = normalize(s);
      persisted = save(s);
      draw();
      if (focus) {
        for (const control of root.querySelectorAll("[data-sw-focus]")) {
          if (control.dataset.swFocus === focus) control.focus({preventScroll:true});
        }
      }
      onChange?.(normalize(s));
    }
    function draw() {
      const room = resolve(s,max);
      root.replaceChildren();
      const top = add(root,"div","sw-top");
      choose(add(top,"label","","Layout"),"Speaker layout",modes,s.mode,value=>{
        s.mode = value;
        s.map = s.maps[value];
        change();
      });
      if (s.mode === "custom") {
        choose(add(top,"label","","Speakers"),"Number of speakers",[1,2,3,4,5,6,7,8],s.customCount-1,
          value=>{s.customCount = +value+1; change();});
      }
      if (s.mode === "headphones") {
        const label = add(top,"label","","Binaural pan");
        const check = control(add(label,"input"),"Binaural pan");
        check.type = "checkbox";
        check.checked = s.binaural;
        check.onchange = ()=>{s.binaural = check.checked; change();};
      }
      add(root,"p",room.fallback || room.remapped ? "sw-warning" : "sw-caption",
        (room.fallback ? modes[room.requested]+" needs "+room.requestedLabels.length+
          " channels. Playing in "+modes[room.mode]+" instead. " : "")+
        (room.remapped ? "Some device outputs are unavailable. Using the default order. " : "")+
        "Available outputs in this session · "+max+".");
      if (s.mode === "headphones") add(root,"p","sw-caption",
        "Binaural adds ear delay and treble shading to Spatial Pan. Stereo pairs keep their original image.");
      if (s.mode === "custom") add(root,"p","sw-caption",
        "Set positions from −1 to +1. X runs left to right, Y runs rear to front. All custom speakers are full range.");
      if (room.requestedLfe >= 0) add(root,"p","sw-caption",
        "The sub receives a quiet bass copy from Stereo Out and Spatial Pan. Direct Out to the sub is filtered.");
      add(root,"div","sw-heading",modes[s.mode]+" channel map");
      const rows = add(root,"div","sw-channels");
      const outputs = seq(8).map(j=>"Out "+(j+1)+(j>=max ? " · offline" : ""));
      const message = document.createElement("div");
      message.className = "sw-msg";
      message.setAttribute("role","status");
      function test(row,j) {
        const index = room.map[j];
        const btn = button(row,"Test",async()=>{
          message.textContent = "";
          try { await onTest(index,room); }
          catch (error) { message.textContent = error?.message || "Could not test this output."; }
        });
        control(btn,"Test "+room.labels[j]+" on output "+(index+1));
        btn.disabled = typeof onTest !== "function";
      }
      function rowFor(list,j,name) {
        const row = add(list,"div","sw-row");
        const title = add(row,"strong");
        add(title,"span","sw-number",j+1);
        title.append(name);
        return row;
      }
      room.requestedLabels.forEach((name,j)=>{
        const row = rowFor(rows,j,name);
        if (s.mode === "custom") {
          ["X","Y"].forEach((axis,k)=>{
            const coordinate = control(add(add(row,"label","",axis),"input"),name+" "+axis);
            coordinate.type = "number";
            coordinate.min = "-1"; coordinate.max = "1"; coordinate.step = ".01";
            coordinate.value = s.positions[j][k];
            coordinate.onchange = ()=>{
              const value = coordinate.valueAsNumber;
              if (Number.isFinite(value)) s.positions[j][k] = value;
              change();
            };
          });
        }
        choose(row,"Device output for "+name,outputs,s.map[j],value=>{
          const other = s.map.indexOf(+value);
          if (other !== -1) s.map[other] = s.map[j];
          s.map[j] = +value;
          change();
        });
        if (!room.fallback && !room.remapped) test(row,j);
      });
      if (room.fallback || room.remapped) {
        add(root,"div","sw-heading","Active "+modes[room.mode]+" outputs");
        const live = add(root,"div","sw-channels");
        room.labels.forEach((name,j)=>{
          const row = rowFor(live,j,name);
          add(row,"span","sw-caption","Out "+(room.map[j]+1));
          test(row,j);
        });
      }
      const controls = add(root,"div","sw-controls");
      button(controls,"Reset this map",()=>{
        s.map = seq(s.map.length);
        if (s.mode === "custom") s.positions = custom.map(pt=>pt.slice());
        change();
      });
      add(root,"p","sw-caption","Selecting a used output swaps the assignments. Test plays two quiet notes on the active device channel. Check the actual speaker order by ear.");
      add(root,"p",persisted ? "sw-caption" : "sw-warning",persisted ?
        "Speaker preferences stay with this browser, separate from the patch." :
        "Storage unavailable. These preferences will last for this session.");
      root.appendChild(message);
    }
    draw();
    return root;
  }
  // The dot follows the two base controls. Modulation lives on the audio
  // thread and does not overwrite the performer's chosen starting position.
  function updatePad(container,m) {
    const pad = container.classList.contains("sw-pan") ? container : container.querySelector(".sw-pan");
    if (!pad) return;
    const {x,y} = m.params;
    pad.dataset.x = x;
    pad.dataset.y = y;
    const dot = pad.querySelector(".sw-dot");
    dot.style.left = (50 + 50*x)+"%";
    dot.style.top = (50 - 50*y)+"%";
    pad.setAttribute("aria-label","Spatial position. X "+x.toFixed(2)+", Y "+y.toFixed(2)+". Arrow keys move, Home centers.");
  }
  function pad(container,m,onSet,onEnd) {
    styles();
    const surface = add(container,"div","sw-pan");
    surface.tabIndex = 0;
    surface.setAttribute("role","group");
    surface.title = "Drag to place this voice. Arrow keys move, Shift for fine steps, Home to center.";
    const field = add(surface,"div","sw-field");
    add(field,"div","sw-dot");
    for (const [name,pos] of [["FRONT","top:4px;left:50%;transform:translateX(-50%)"],
      ["REAR","bottom:4px;left:50%;transform:translateX(-50%)"],
      ["L","left:5px;top:45%"],["R","right:5px;top:45%"]]) {
      add(surface,"span","sw-label",name).style.cssText = pos;
    }
    updatePad(surface,m);
    const snap = value => Math.max(-100,Math.min(100,Math.round(100*value))) / 100;
    function set(x,y) {
      const params = {x:snap(x),y:snap(y)};
      onSet("x",params.x);
      onSet("y",params.y);
      updatePad(surface,{params});
    }
    let pointer = null;
    function drag(event) {
      if (pointer !== event.pointerId) return;
      const rect = field.getBoundingClientRect();
      if (rect.width && rect.height) {
        set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
      }
    }
    function finish(event) {
      if (pointer !== event.pointerId) return;
      pointer = null;
      onEnd?.();
    }
    surface.onpointerdown = event=>{
      if (pointer != null || event.button !== 0) return;
      event.stopPropagation();
      surface.focus({preventScroll:true});
      surface.setPointerCapture(event.pointerId);
      pointer = event.pointerId;
      drag(event);
    };
    surface.onpointermove = drag;
    surface.onpointerup = surface.onpointercancel = surface.onlostpointercapture = finish;
    surface.onkeydown = event=>{
      if (pointer != null) return;
      let x = +surface.dataset.x, y = +surface.dataset.y;
      const step = event.shiftKey ? .01 : .05;
      switch (event.key) {
        case "ArrowLeft": x-=step; break;
        case "ArrowRight": x+=step; break;
        case "ArrowUp": y+=step; break;
        case "ArrowDown": y-=step; break;
        case "Home": x=y=0; break;
        default: return;
      }
      event.preventDefault();
      event.stopPropagation();
      set(x,y);
      onEnd?.();
    };
    return surface;
  }
  return {resolve,load,save,tone,modes,mount,pad,updatePad};
})();
