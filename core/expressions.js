// Tiny expression compiler. Only fixed operators, scalar inputs and registers.
// Project text is never evaluated as JavaScript.
function expressions(){
  const arity={min:2,max:2,abs:1,sin:1,clamp:1,smooth:1,chance:1,lerp:3,choose:3,pow:2,step:2};
  const rank={'||':1,'&&':2,'<':3,'>':3,'<=':3,'>=':3,'==':3,'!=':3,'+':4,'-':4,'*':5,'/':5,'%':5};
  const inputs=['a','b','c','d','hp','health','danger','focus','tension','intensity','beat','bar','seconds','count','x','y','z','threshold','enemies','boss','elapsedMinutes'];
  function compile(text){
    if(typeof text!=='string'||text.length>1024)throw Error('Use up to 1024 characters.');
    const code=[],vars=inputs.slice();
    for(const line of text.split(/[;\n]/)){
      if(!line.trim())continue;
      const tokens=line.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!').match(/\d*\.\d+|\d+|[a-zA-Z_]\w*|[<>!=]=|&&|\|\||\S/g)||[];
      let j=0;
      const take=t=>{if(tokens[j++]!==t)throw Error('Expected '+t+' in '+line)};
      const dest=tokens[j++];
      if(!/^[a-zA-Z_]\w*$/.test(dest)||(inputs.includes(dest)&&!['x','y','z'].includes(dest)))throw Error('Choose another result name.');
      take('=');
      function expr(priority=0,depth=0){
        if(depth>16)throw Error('Expression nested too deeply.');
        const t=tokens[j++];
        if(t==='('){expr(0,depth+1);take(')')}
        else if(t==='-'||t==='!'){expr(6,depth+1);code.push(t==='-'?'neg':'!')}
        else if(Number.isFinite(Number(t)))code.push(Number(t));
        else if(Object.hasOwn(arity,t)){
          take('(');
          for(let k=0;k<arity[t];k++){if(k)take(',');expr(0,depth+1)}
          take(')');code.push(t);
        }else if(vars.includes(t))code.push('get',vars.indexOf(t));
        else throw Error('Unknown input or function: '+t);
        while(rank[tokens[j]]>priority){
          const op=tokens[j++];expr(rank[op],depth+1);code.push(op);
        }
      }
      expr();if(j!==tokens.length)throw Error('Unexpected '+tokens[j]);
      if(!vars.includes(dest))vars.push(dest);
      code.push('set',vars.indexOf(dest));
    }
    if(!code.length||code.length>384||vars.length>48)throw Error('Use a shorter formula with at least one assignment.');
    return code;
  }
  return {name:'Function',category:'Composition',
    about:'Turn several signals into one decision. Try a low health value with danger high, then clear the danger.',
    patch:'Connect X to a filter or Y to a volume control. Edit rules to choose how the signals combine.',
    ins:{a:'cv',b:'cv',c:'cv',d:'cv',clock:'gate'},outs:{x:'cv',y:'cv',z:'cv',gate:'gate'},
    knobs:{smooth:['Glide',0,12,.01,.25,'s'],threshold:['Switch at',0,1,.01,.5],band:['Dead band',0,.5,.01,.04],rate:['Max change',0,24,.01,0]},
    tips:{smooth:'Wait a little before reaching a new value.',threshold:'X opens the gate above this level.',band:'Leave a gap around the switch so it stays steady.',rate:'Limit travel per second. Zero leaves the speed open.'},
    fields:{rules:['wound = 1 - hp\nx = clamp(a + danger * wound)\ny = wound * (1 - danger)\nz = tension',s=>{compile(s);return s}]},
    create(sr,seed,m){
      const code=compile(m.rules),v=new Float64Array(48),s=new Float64Array(384);
      let was=false,high=false,first=true;
      return (i,p,o,c)=>{
        const edge=i.clock&&!was;was=i.clock;
        if(edge)v[13]++;
        if(c.connected.clock?edge||first:(c.frame&127)===0||first){
          v[0]=i.a;v[1]=i.b;v[2]=i.c;v[3]=i.d;
          v[4]=v[5]=c.state.health;v[6]=c.state.danger;v[7]=c.state.focus;v[8]=c.state.tension;v[9]=c.intensity;
          v[10]=c.beat;v[11]=c.bar;v[12]=c.frame/sr;v[17]=p.threshold;v[18]=c.state.enemies||0;v[19]=c.state.boss||0;v[20]=v[12]/60;
          let n=0;
          for(let j=0;j<code.length;j++){
            const op=code[j];
            if(typeof op==='number'){s[n++]=op;continue}
            if(op==='get'){s[n++]=v[code[++j]];continue}
            if(op==='set'){const x=s[--n];v[code[++j]]=Number.isFinite(x)?Math.max(-1e6,Math.min(1e6,x)):0;continue}
            const b=s[--n];
            let r;
            if(op==='choose'){const yes=s[--n];r=s[--n]?yes:b}
            else if(op==='lerp'){const to=s[--n],from=s[--n];r=from+(to-from)*b}
            else if(op==='neg')r=-b;
            else if(op==='!')r=+!b;
            else if(op==='sin')r=Math.sin(b);
            else if(op==='abs')r=Math.abs(b);
            else if(op==='chance'){seed=(1664525*seed+1013904223)>>>0;r=+(seed/4294967296<b)}
            else if(op==='clamp'||op==='smooth'){r=Math.min(1,Math.max(0,b));if(op==='smooth')r=r*r*(3-2*r)}
            else{
              const a=s[--n];
              switch(op){
                case '+':r=a+b;break;case '-':r=a-b;break;case '*':r=a*b;break;case '/':r=b?a/b:0;break;case '%':r=b?a%b:0;break;
                case 'max':r=Math.max(a,b);break;case 'min':r=Math.min(a,b);break;case 'pow':r=Math.pow(a,b);break;
                case 'step':case '>=':r=+(a>=b);break;case '<=':r=+(a<=b);break;case '>':r=+(a>b);break;case '<':r=+(a<b);break;
                case '==':r=+(a===b);break;case '!=':r=+(a!==b);break;case '&&':r=+!!(a&&b);break;case '||':r=+!!(a||b);break;
              }
            }
            s[n++]=Number.isFinite(r)?r:0;
          }
        }
        const k=first||!p.smooth?1:1/(1+sr*p.smooth),limit=first||!p.rate?10:p.rate/sr;
        for(let j=0;j<3;j++){
          const key='xyz'[j],target=Math.min(4,Math.max(-4,v[14+j]));
          o[key]+=Math.min(limit,Math.max(-limit,(target-o[key])*k));
        }
        first=false;if(o.x>=Math.min(1,p.threshold+p.band))high=true;if(o.x<=Math.max(0,p.threshold-p.band))high=false;o.gate=+high;
      };
    }};
}
