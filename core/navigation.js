'use strict';
// The rack navigator owns view state only. All signal edits still pass through
// the editor's validated wire(), history and tutorial hooks.
const RackNav=(()=>{
  const view=$('#viewport'),board=$('#board'),folded=new Set();
  const label={audio:'Audio',cv:'CV',gate:'Gate',music:'Music'};
  let bar,rail,hint,pending,wide,undo,recovery,held,repeat=false,edge,edgeFrame;
  const source=dst=>project.cables.find(c=>c[1]===dst)?.[0];
  const pin=key=>document.querySelector('[data-port="'+key+'"]');
  const card=id=>document.getElementById('mod-'+id);
  const action=(id,text,tip,fn,cls='small')=>{
    const b=button(text,fn,cls);b.id=id;b.title=tip;b.setAttribute('aria-label',tip);return b;
  };
  function setWide(on){
    view.classList.toggle('wideRack',on);
    wide.setAttribute('aria-pressed',on);
    if(!on)view.scrollLeft=0;
    queueWires();measure();
  }
  function measure(){
    const width=view.clientWidth,limit=Math.max(0,view.scrollWidth-width);
    const titleWidth=Math.max(200,Math.floor((width-25)/zoom))+'px';
    if(view.style.getPropertyValue('--rackTitleWidth')!==titleWidth)view.style.setProperty('--rackTitleWidth',titleWidth);
    rail.hidden=!limit;hint.hidden=!!limit||!!recovery;
    rail.max=limit;rail.value=view.scrollLeft;
    if(limit)rail.style.setProperty('--size',Math.max(26,Math.round(rail.clientWidth*width/view.scrollWidth))+'px');
  }
  function fit(){
    setWide(false);
    const tray=$$('.tray:not([hidden])');
    const width=Math.max(1,...tray.map(t=>{
      const cards=Array.from(t.querySelectorAll('.module'));
      return cards.reduce((sum,m)=>sum+parseFloat(m.style.getPropertyValue('--w'))+9,0);
    }));
    // When one continuous row would make the controls too small, wrap it.
    scale(Math.min(1,Math.floor((view.clientWidth-20)*100/width)/100));
    measure();
  }
  function setFold(section,hide){
    const id=section.dataset.shelf;
    if(hide)folded.add(id);else folded.delete(id);
    section.querySelector('.tray').hidden=hide;
    const fold=section.querySelector('.foldShelf');
    fold.textContent=hide?'▸':'▾';
    fold.title=(hide?'Expand ':'Collapse ')+getShelf(id).name;
    fold.setAttribute('aria-label',fold.title);
    fold.setAttribute('aria-expanded',!hide);
    queueWires();
  }
  function shelf(section){
    const tray=section.querySelector('.tray'),id=section.dataset.shelf;
    const b=button('',()=>setFold(section,!tray.hidden),'icon foldShelf');
    section.querySelector('.shelfTitle').prepend(b);
    tray.id='tray-'+id;b.setAttribute('aria-controls',tray.id);
    setFold(section,folded.has(id));
  }
  function expand(node){
    const section=node?.closest('.shelf');
    if(section?.querySelector('.tray')?.hidden)setFold(section,false);
  }
  function jump(node){
    if(!node)return;
    expand(node);shelfFocus(node.closest('.shelf').dataset.shelf);
    node.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    node.focus({preventScroll:true});
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      node.animate([{outline:'3px solid #a7efcf'},{outline:'3px solid transparent'}],{duration:1400});
  }
  function searchBox(name){
    const box=el('input','rackQuery');box.type='search';
    box.placeholder=name;box.setAttribute('aria-label',name);return box;
  }
  function map(){
    const body=popup('Rack map',true),list=el('div','rackMap');
    const search=searchBox('Find a shelf or module');
    const render=()=>{
      list.replaceChildren();
      const query=search.value.toLowerCase().trim();
      for(const [i,s] of project.shelves.entries()){
        const all=project.modules.filter(m=>m.shelf===s.id);
        const matches=all.filter(m=>[m.name,m.id,Library[m.type].name].join(' ').toLowerCase().includes(query));
        const whole=s.name.toLowerCase().includes(query);
        if(!whole&&!matches.length)continue;
        const section=el('section'),items=el('div','rackTiles');
        const go=button(String(i+1).padStart(2,'0')+'   '+s.name,()=>{
          closeDialog();view.scrollLeft=0;
          jump(document.getElementById('tray-'+s.id).closest('.shelf').querySelector('.shelfName'));
        },'mapShelf');
        if(folded.has(s.id))go.append(el('small','','Folded'));
        section.append(go,items);
        for(const m of whole?all:matches){
          const spec=Library[m.type];
          const b=button(m.name,()=>{closeDialog();jump(card(m.id).querySelector('.menu'))},'mapTile');
          b.title=spec.name+' · '+m.id;
          b.style.setProperty('--accent',colors[spec.category]);
          const r=card(m.id).getBoundingClientRect(),v=view.getBoundingClientRect();
          if(r.width&&r.bottom>$('header').getBoundingClientRect().bottom&&r.top<bar.getBoundingClientRect().top&&r.right>v.left&&r.left<v.right)
            b.classList.add('inView');
          items.append(b);
        }
        list.append(section);
      }
      if(!list.childElementCount)list.append(el('p','','No matching shelves or modules.'));
      list.scrollTop=0;
    };
    search.oninput=render;
    search.onkeydown=e=>{if(e.key==='Enter')(list.querySelector('.mapTile')||list.querySelector('.mapShelf'))?.click()};
    body.append(el('p','','Select a shelf or module to jump there. Bright borders mark modules in view.'),search,list);
    render();if(innerWidth>800)search.focus();
  }
  function discardUndo(){
    if(!recovery)return;
    recovery=null;if(undo){undo.hidden=true;measure()}
  }
  function clear(){
    repeat=false;held=null;stopEdge();discardUndo();
    if(pending)pending.hidden=true;
    board.classList.remove('patching');
    $$('.pathJack,.pathModule').forEach(n=>n.classList.remove('pathJack','pathModule'));
  }
  function reset(){folded.clear();clear()}
  function show(){
    if(!pending||held===activePort)return;
    held=activePort;
    const port=portInfo(held);
    board.classList.toggle('patching',!!port);pending.hidden=!port;
    if(!port)return;
    pending.className=port.type;
    const text=label[port.type]+' · '+portText(held);
    const jumpBack=action('heldJack',text,'Go to '+text,()=>jump(pin(held)));
    const pick=action('chooseJack','Connect to…','Find a matching jack',()=>picker(held));
    const multi=action('holdJack','Keep','Keep this output for more connections',()=>{
      repeat=!repeat;multi.setAttribute('aria-pressed',repeat);
    });
    multi.hidden=!port.out;multi.setAttribute('aria-pressed',repeat);
    const cancel=action('cancelJack','×','Cancel cable (Esc)',clearCable,'icon');
    pending.replaceChildren(jumpBack,multi,pick,cancel);
  }
  function hold(keep){
    discardUndo();repeat=keep;
    const p=portInfo(activePort);
    notify(portText(activePort)+' selected. Choose a matching '+p.type+(p.out?' input.':' output.'));
    drawWires();
  }
  function connect(src,dst,shift=false){
    const old=source(dst),keep=src&&(shift||repeat&&src===activePort);
    clearCable();
    if(src===old)return;
    if(!wire(src,dst))return;
    if(keep){activePort=src;hold(true)}
    if(old){
      recovery=undoStack.at(-1);undo.hidden=false;
      undo.textContent=src?'Undo replacement':'Undo unplug';
      undo.title='Restore '+portText(old)+' → '+portText(dst);measure();
    }
  }
  function follow(key){
    clearCable();
    const info=portInfo(key);
    const connections=project.cables.filter(c=>c.includes(key));
    if(!connections.length)return;
    // Trace the selected branch through its upstream or downstream modules.
    const seen=new Set(),involved=new Set([key]);
    const queue=connections.map(c=>c[info.out?1:0]);
    while(queue.length){
      const other=queue.pop(),id=other.split('.')[0];
      involved.add(other);if(seen.has(id))continue;seen.add(id);
      for(const c of project.cables){
        const a=c[info.out?0:1];
        if(a.split('.')[0]!==id)continue;
        involved.add(a);queue.push(c[info.out?1:0]);
      }
    }
    for(const k of involved){pin(k)?.classList.add('pathJack');card(k.split('.')[0])?.classList.add('pathModule')}
    notify('Tracing '+portText(key)+' through '+(seen.size+1)+' modules. Press Escape to finish.');
    jump(pin(key));queueWires();
  }
  // Moving a cable must never turn an acyclic graph into a loop. Work out
  // blocked modules once per search, then let Project.order validate on commit.
  function blocked(info){
    const blocked=new Set([info.m.id]),todo=[info.m.id];
    while(todo.length){
      const id=todo.pop();
      for(const c of project.cables){
        if(c[info.out?1:0].split('.')[0]!==id)continue;
        const other=c[info.out?0:1].split('.')[0];
        if(!blocked.has(other)){blocked.add(other);todo.push(other)}
      }
    }
    return blocked;
  }
  function picker(key){
    const p=portInfo(key),forbidden=blocked(p),names=label[p.type];
    const body=popup(!p.out&&source(key)?'Replace connection':'Connect to…',true);
    const search=searchBox('Find a shelf, module or jack'),list=el('div','patchList');
    const current=new Map(project.cables.map(c=>[c[1],c[0]]));
    const render=()=>{
      list.replaceChildren();
      const words=search.value.toLowerCase().trim().split(/\s+/);
      for(const shelf of project.shelves){
        const section=el('section');
        for(const m of project.modules){
          if(m.shelf!==shelf.id||forbidden.has(m.id))continue;
          const spec=Library[m.type],choices=el('div','patchModule');
          for(const [name,kind] of Object.entries(p.out?spec.ins:spec.outs)){
            if(kind!==p.type)continue;
            const match=m.id+'.'+name,src=p.out?key:match,dst=p.out?match:key;
            const old=current.get(dst);
            if(old===src)continue;
            const tags=[shelf.name,m.name,spec.name,m.id,name].join(' ').toLowerCase();
            if(!words.every(w=>tags.includes(w)))continue;
            const b=button(name,()=>{closeDialog();connect(src,dst)},'patchChoice '+p.type);
            b.dataset.targetPort=match;
            b.setAttribute('aria-label',portText(match)+(old?' replaces '+portText(old):''));
            if(old)b.append(el('small','','Replaces '+portText(old)));
            choices.append(b);
          }
          if(choices.childElementCount){
            const name=el('div','patchName',m.name);
            name.append(el('small','',spec.name+' · '+m.id));
            choices.prepend(name);section.append(choices);
          }
        }
        if(section.childElementCount){section.prepend(el('h3','',shelf.name));list.append(section)}
      }
      if(!list.childElementCount)list.append(el('p','','No matching jacks. Try another name or add a module. Feedback loops and existing connections are hidden.'));
      list.scrollTop=0;
    };
    search.oninput=render;
    search.onkeydown=e=>{if(e.key==='Enter')list.querySelector('.patchChoice')?.click()};
    body.append(el('p','',portText(key)+'   →   '+names+(p.out?' inputs':' outputs')),search,list);render();
    if(innerWidth>800)search.focus();
  }
  function menu(key){
    const info=portInfo(key),connections=project.cables.filter(c=>c.includes(key));
    const body=popup(portText(key)),kind=label[info.type];
    const replace=!info.out&&connections.length;
    const choose=button(replace?'Replace connection…':'Connect to…',()=>picker(key),'primary');
    choose.id='jackConnect';
    const holdOne=button('Hold '+(info.out?'output':'input'),()=>{closeDialog();clearCable();activePort=key;hold(false)});
    body.append(el('p','',kind+(info.out?' output':' input')+' · '+getShelf(info.m.shelf).name),row(choose,holdOne));
    if(!connections.length)return;
    const trace=button('Trace signal path',()=>{closeDialog();follow(key)},'small');
    trace.id='jackTrace';
    body.append(row(el('strong','grow',info.out?'Destinations':'Source'),trace));
    for(const [src,dst] of connections){
      const opposite=info.out?dst:src;
      const go=button('Jump to '+portText(opposite),()=>{closeDialog();jump(pin(opposite))},'grow jackJump');
      const unplug=button('Disconnect',()=>{closeDialog();connect(null,dst)},'small danger');
      body.append(row(go,unplug));
    }
  }
  function seekWire(event){
    if(event.target.closest('button,input,select,.dial,.modHead')||activePort)return;
    const point=new DOMPoint(event.clientX,event.clientY);
    for(const path of $$('#wires g[data-cable] .cordShade').reverse()){
      const c=project.cables[path.parentNode.dataset.cable],matrix=path.getScreenCTM();
      if(!c||!matrix||!path.isPointInStroke(point.matrixTransform(matrix.inverse())))continue;
      const distance=k=>{
        const r=pin(k).getBoundingClientRect();
        return Math.hypot(point.x-r.left-r.width/2,point.y-r.top-r.height/2);
      };
      jump(pin(distance(c[0])>distance(c[1])?c[0]:c[1]));return;
    }
  }
  function stopEdge(){cancelAnimationFrame(edgeFrame);edgeFrame=0;edge=null}
  function panEdge(){
    edgeFrame=0;
    if(!edge||modal.open)return;
    const r=view.getBoundingClientRect(),top=Math.max(r.top,$('header').getBoundingClientRect().bottom);
    const bottom=Math.min(r.bottom,bar.getBoundingClientRect().top);
    const speed=(pos,lo,hi)=>{
      if(pos<lo-18||pos>hi+18)return 0;
      const sign=pos<(lo+hi)/2?-1:1,near=Math.min(pos-lo,hi-pos);
      return near>=44?0:sign*Math.ceil(Math.min(1,(44-near)/44)*17);
    };
    const dx=speed(edge.x,r.left,r.right),dy=speed(edge.y,top,bottom);
    if(!dx&&!dy)return;
    const x=view.scrollLeft,y=scrollY;
    if(dx)view.scrollLeft+=dx;
    if(dy)scrollBy(0,dy);
    if(x!==view.scrollLeft||y!==scrollY){
      if(pointerLine)queueWires();
      edgeFrame=requestAnimationFrame(panEdge);
    }
  }
  function trackEdge(e){
    edge={x:e.clientX,y:e.clientY};
    if(!edgeFrame)edgeFrame=requestAnimationFrame(panEdge);
  }
  function init(){
    if(bar)return;
    bar=el('nav');bar.id='rackNav';bar.setAttribute('aria-label','Rack navigation');
    pending=el('div');pending.id='pendingPatch';pending.hidden=true;pending.setAttribute('role','status');
    const controls=el('div','navControls');
    const browse=action('rackMap','Map','Jump to a shelf or module',map);
    wide=action('wideRack','Wide','Show each shelf in one horizontal row',()=>setWide(!view.classList.contains('wideRack')));
    wide.setAttribute('aria-pressed','false');
    const fitRack=action('fitRack','Fit','Fit more modules on screen',fit);
    const resetView=action('resetRack','Reset','Restore wrapped layout, zoom and position',()=>{
      setWide(false);scale(1);
      $$('.shelf').forEach(s=>setFold(s,false));window.scrollTo(0,0);
    });
    hint=el('span','navHint','Click two matching jacks to patch. Right-click a jack for options.');
    rail=el('input');rail.type='range';rail.id='rackScroll';rail.min=0;rail.value=0;
    rail.setAttribute('aria-label','Scroll rack horizontally');rail.title='Pan sideways · Shift + wheel';
    rail.oninput=()=>view.scrollLeft=Number(rail.value);
    undo=action('restoreCable','Undo unplug','Undo cable change',()=>{
      if(recovery&&recovery===undoStack.at(-1))$('#undo').click();
      discardUndo();
    });
    undo.hidden=true;
    controls.append(browse,wide,hint,rail,undo,fitRack,resetView);
    bar.append(pending,controls);view.after(bar);
    const observer=new ResizeObserver(()=>{
      measure();document.documentElement.style.setProperty('--navH',bar.offsetHeight+'px');
    });
    observer.observe(board);observer.observe(view);observer.observe(bar);
    view.addEventListener('scroll',()=>{rail.value=view.scrollLeft;if(pointerLine)queueWires()});
    view.addEventListener('wheel',e=>{
      if(!e.shiftKey||e.ctrlKey||e.metaKey||view.scrollWidth<=view.clientWidth)return;
      e.preventDefault();
      view.scrollLeft+=(e.deltaY||e.deltaX)*(e.deltaMode===1?18:e.deltaMode===2?view.clientWidth:1);
    },{passive:false});
    view.addEventListener('dblclick',seekWire);
    view.addEventListener('pointermove',e=>{if(pointerLine)trackEdge(e)});
    view.addEventListener('dragover',e=>{
      if(e.dataTransfer.types.includes('application/x-opensynthrack'))trackEdge(e);
    },true);
    view.addEventListener('dragleave',e=>{if(!view.contains(e.relatedTarget))stopEdge()});
    for(const type of ['dragend','drop','blur','pointerup','pointercancel'])window.addEventListener(type,stopEdge);
    measure();show();
  }
  return {init,show,clear,reset,hold,connect,menu,shelf,expand,discardUndo};
})();
