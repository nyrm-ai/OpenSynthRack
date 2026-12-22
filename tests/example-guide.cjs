'use strict';
// Regenerate the offline reading guide from the same text and wiring as PLAY.html.
const {load}=require('./preview-study.cjs'),{studies,Library}=load();
const fs=require('node:fs'),path=require('node:path');
const link=code=>'['+code+'](../PLAY.html#'+code+')';
const groupBy=fn=>{
  const d=new Map();
  for(const s of studies)for(const key of new Set(fn(s))){
    if(!d.has(key))d.set(key,[]);
    d.get(key).push(s.code);
  }
  return [...d.entries()].sort(([a],[b])=>a.localeCompare(b));
};
let lines=['# OpenSynthRack · ' + studies.length + ' ways to patch','',
  'Open [PLAY.html](../PLAY.html) and choose **Examples**. Search by number, instrument, or musical idea. The numbered links here open the same patches in a browser when your Markdown reader supports local HTML links. Press **Play** to start. Headphones or a stereo pair help with the moving sounds. Start at a comfortable level.','',
  '## Five stops for a first listen','',
  '1. In '+link('x01')+' count the kick against the snare. Choose **B · Try it** and see if you can keep tapping the snare while the extra kick disappears.',
  '2. In '+link('x15')+' follow one tune as the instruments trade its notes. **B** gives them all to one player. The tune survives the change.',
  '3. In '+link('x17')+' take out a whole drum kit with one mixer dial. Keep counting. Which of the other players still tells you where the beat falls?',
  '4. In '+link('x36')+' compare a filter followed by a drive pedal with the same pair in the other order. The kick gives you a steady reference.',
  '5. In '+link('x51')+' listen for eight slow chord changes. Switch off just the two middle voices. Try humming the missing notes before you put them back.','',
  '## Ways to explore','',
  '- **A · Original** restores the example’s value for one control. **B · Try it** sets that control to the alternate value. Either starts playback if stopped. Changes that depend on a trigger or a section may take a few beats to come through.',
  '- **Find control** jumps to that dial or switch. If you started from your own third value, **My setting** brings it back during the comparison. Editing another control or saving adopts the current sound.',
  '- **Trace cable** highlights one real connection. Use **Send** and **Input** to visit its ends. **Back to notes** returns to the experiment.',
  '- **Build it step by step** loads the original modules with their settings and notes in place and all the cables unplugged. Tap the two glowing jacks in either order, or choose **Patch it**. You may hear silence until a source reaches an output.',
  '- **Save** downloads your own named project, including the setting you hear and a link to its lesson. Choosing another example leaves the factory patch intact.','',
  '## Find a musical idea','', '| Term | Open |','| --- | --- |'];
for(const [word,codes] of groupBy(s=>[s.term[0]]))lines.push('| '+word+' | '+codes.map(link).join(', ')+' |');
lines.push('','## Find a module','','| Module | Open |','| --- | --- |');
for(const [name,codes] of groupBy(s=>s.project.modules.map(m=>Library[m.type].name)))lines.push('| '+name+' | '+codes.map(link).join(', ')+' |');
let topic='';
for(const s of studies){
  if(topic!==s.topic){topic=s.topic;lines.push('','## '+topic)}
  const p=s.project,mod=id=>p.modules.find(m=>m.id===id);
  const endpoint=k=>{const [id,pin]=k.split('.');return mod(id).name+' · '+pin};
  const [a,b,hint]=s.wire,[id,key,,test]=s.trial,m=mod(id);
  const ctl=key==='bypass'?'Bypass':Library[m.type].knobs[key][0];
  lines.push('','### '+link(s.code)+' · '+p.name.slice(6),'',
    '**'+s.listen+'**','',s.why,'','**'+s.term[0]+'**  '+s.term[1],'',
    '**'+endpoint(a)+' → '+endpoint(b)+'**  '+hint,'',
    '**Try '+m.name+' · '+ctl+'**  '+test);
}
const result=lines.join('\n')+'\n',file=path.join(__dirname,'..','docs','EXAMPLES.md');
if(process.argv.includes('--check'))require('node:assert/strict').equal(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),result);
else fs.writeFileSync(file,result);
console.log(studies.length+' playable examples in docs/EXAMPLES.md');
