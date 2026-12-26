(async function(){
'use strict';
const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('world'),hud=$('hud'),status=$('status'),controls=$('controls'),live=$('live'),pad=$('pad');
function error(text){status.hidden=false;status.textContent=text}
const names=['alps','ridge','sunset','farm','far','cloud','home','cover','title','opening','ending','chough','vulture','eagle'];
const tex={},imgs={};
try{
  await Promise.all(names.map(async name=>{
    const img=imgs[name]=new Image();
    img.src=window.ASSETS?.[name+'.webp']||'assets/'+name+'.webp';
    await img.decode();
    const map=tex[name]=new THREE.Texture(img);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;
  }));
}catch(e){error('The illustrations could not load. Open the standalone Fluffy Gosling HTML file in your browser.');return}
const {Flight,cast,clamp,pathNames}=Surf;
const {lines,phrases,gifts,panels,panelSeconds}=GoslingText;
const ctx=hud.getContext('2d');
let r,world;
try{
  r=new THREE.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
  world=createWorld(r,tex);
}catch(e){
  console.error(e);
  error('This flight needs WebGL. Open the downloaded game in a recent browser with graphics acceleration enabled.');
  return;
}
const audio=createAudioEngine(),ui=createHUD(ctx,imgs);
const storageKey='jc.fluffy-gosling.v1';
let prefs={};
try{prefs=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
const f=new Flight((type,value)=>{
  audio.play(type,value);
  if(type==='save')say('Your feathers float you safely back.');
  if(type==='zone')say(pathNames[value]);
  if(type==='stamp')say(cast[value]+'. '+gifts[value]+'.');
});
const s={
  state:'title',clock:0,age:0,f,line:0,autoPanels:false,record:false,menu:'',hover:'',pressed:'',focus:'',
  input:matchMedia('(pointer: coarse)').matches?'touch':'keyboard',
  full:!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen),
  muted:prefs.muted===true,volume:Number.isFinite(prefs.volume)?clamp(prefs.volume):.8,
  reduced:typeof prefs.reduced==='boolean'?prefs.reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
  best:Number.isSafeInteger(prefs.best)&&prefs.best>0?prefs.best:0
};
const persist=()=>{try{
  const {muted,volume,reduced,best}=s;
  localStorage.setItem(storageKey,JSON.stringify({muted,volume,reduced,best}));
}catch{}};
audio.volume(s.volume);audio.mute(s.muted);
const masks=new Map(),keys=new Set(),holds=new Set();
let signature='',drag=null,steer=0,joystick=0,padLast={},gameFocus='',prior=null,dtCarry=0;
let lastView={},lastRender=-100,dirty=true,worldDirty=true,ready=false,seenGuide=-1;
let resolution=1,sample=0,frames=0;
const run=()=>s.state==='run'&&!s.menu;
const reading=()=>s.state==='intro'||s.state==='ending';
const playingStory=()=>s.autoPanels&&!s.pressed&&!s.focus;
const panelText=()=>panels[s.state][s.line][4];
function announcePanel(){say('Panel '+(s.line+1)+' of '+panels[s.state].length+'. '+panelText())}
function say(text){live.textContent=text}
function size(){
  const w=stage.getBoundingClientRect().width||1280;
  const base=Math.min(2048,Math.max(768,w*(window.devicePixelRatio||1)));
  const view=Math.round(Math.min(1920,base)*resolution/16)*16;
  if(canvas.width!==view)r.setSize(view,view*9/16,false);
  const width=Math.round(Math.max(1280,base)/16)*16;
  if(hud.width!==width){hud.width=width;hud.height=width*9/16}
  ctx.setTransform(width/1280,0,0,width/1280,0,0);
  ctx.imageSmoothingQuality='high';dirty=true;worldDirty=true;
}
function clearInput(){
  f.cancel();keys.clear();holds.clear();steer=joystick=0;drag=null;
  s.hover=s.focus=s.pressed=gameFocus='';
}
function switchState(next){
  s.state=next;s.age=0;s.line=0;s.menu='';seenGuide=-1;
  clearInput();dirty=worldDirty=true;dtCarry=0;
  s.autoPanels=reading()&&!s.reduced;
  if(reading())announcePanel();
  if(next==='title')say('Fluffy Gosling. Play or choose How to play.');
  if(next==='ridge'){say('Duckie. '+lines[0]);audio.play('duck')}
  if(next==='launch')say('Wait! Wait for me!');
  if(next==='run'){
    say('Chalet Ridge. Follow the trail. Hold Space to tuck, then release on gold to puff. Steer with left and right.');
    audio.play('land');
  }
  if(next==='thermal'){
    s.record=f.score>s.best;s.best=Math.max(f.score,s.best);persist();
    say('Final golden thermal.');
  }
  if(next==='landing')say('The far ridge. A Greylag is waiting.');
  if(next==='results')say('Welcome home, Seb! '+f.score+' points, '+f.count+' collectibles, '+f.perfect+' perfect puffs and three bird stamps.');
}
function turnPage(delta,automatic=false){
  if(!reading())return;
  if(s.line+delta>=panels[s.state].length){
    switchState(s.state==='intro'?'ridge':'results');
    return;
  }
  // A reader who pages by hand controls the timing from now on.
  if(!automatic)s.autoPanels=false;
  document.activeElement?.blur();clearInput();
  s.line=Math.max(0,s.line+delta);s.age=0;dirty=true;
  announcePanel();
}
function modal(next){
  s.menu=next;clearInput();dirty=true;
  audio.pause(!!next&&s.state!=='title');
  if(next==='help')say('Steer with A and D or the arrow keys. Hold Space on a dip. Release on gold at the crest. A quick tap gives a short hop. On a touchscreen hold and drag, then release.');
  else if(next==='settings')say('Settings. Sound volume '+Math.round(100*s.volume)+' percent. Reduce motion '+(s.reduced?'on':'off'));
  else if(next==='pause')say('Flight paused.');
}
function back(){
  if(s.menu)modal(s.menu==='pause'||s.state==='title'?'':'pause');
  else if(['run','launch','thermal','landing'].includes(s.state))modal('pause');
  else if(['intro','ridge','results'].includes(s.state))switchState('title');
  else if(s.state==='ending')switchState('results');
}
function next(){
  if(reading())turnPage(1);
  else if(s.state==='ridge'){
    if(s.line===2){switchState('launch');return}
    s.age=0;s.line++;dirty=true;
    say((s.line===2?'Seb. ':'Duckie. ')+lines[s.line]);audio.play(s.line===2?'seb':'duck');
  }else if(s.state==='landing'&&s.age>=1.25)switchState('ending');
}
function act(id){
  audio.unlock();
  if(id!=='mute')audio.play('button');
  dirty=true;
  switch(id){
    case 'play':f.reset();switchState('intro');break;
    case 'again':f.reset();switchState('run');break;
    case 'skip':switchState(s.state==='ending'?'results':'run');break;
    case 'prev':turnPage(-1);break;
    case 'auto':
      if(reading()){
        document.activeElement?.blur();clearInput();
        s.autoPanels=!s.autoPanels;
        say(s.autoPanels?'Story playing.':'Story paused. '+panelText());
      }
      break;
    case 'next':next();break;
    case 'resume':modal('');break;
    case 'pause':case 'settings':case 'help':case 'quit':modal(id);break;
    case 'backHelp':case 'stay':case 'back':case 'done':back();break;
    case 'home':modal('');switchState('title');break;
    case 'mute':
      s.muted=!s.muted;if(!s.muted&&!s.volume){s.volume=.8;audio.volume(.8)}
      audio.mute(s.muted);if(!s.muted)audio.play('button');persist();
      say(s.muted?'Sound off':'Sound on');break;
    case 'lower':case 'raise':
      s.volume=clamp(Math.round(10*s.volume+(id==='raise'?1:-1))/10);
      s.muted=s.volume===0;audio.volume(s.volume);audio.mute(s.muted);persist();
      say('Volume '+Math.round(s.volume*100)+' percent');break;
    case 'motion':s.reduced=!s.reduced;persist();worldDirty=true;say('Reduce motion '+(s.reduced?'on':'off'));break;
    case 'full':
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
      else document.documentElement.requestFullscreen().catch(()=>{s.full=false;dirty=true});break;
  }
}
function sync(items){
  const sig=[s.state,s.line,s.menu,...items.map(b=>b.id+':'+b.label)].join('|');
  if(sig===signature)return;
  signature=sig;const focused=document.activeElement?.dataset?.action;
  masks.clear();controls.replaceChildren();$('phoneButtons').replaceChildren();
  pad.hidden=!run();
  $('note').textContent=s.menu==='help'?'Follow the glowing trail. Hold and drag to steer. Release on gold for a high puff. A short tap gives a small hop.':
   reading()?panelText():
   s.state==='ridge'&&!s.menu?lines[s.line]:s.state==='results'?'Welcome home! '+f.score.toLocaleString('en-US')+' points.':
   s.state==='landing'&&items.length?'You’re not one of us, kid. You’re with them.':'Turn your screen sideways for a wider view.';
  for(const b of items){
    const node=document.createElement('button');
    node.setAttribute('aria-label',b.label);node.dataset.action=b.id;
    Object.assign(node.style,{left:b.x/12.8+'%',top:b.y/7.2+'%',width:b.w/12.8+'%',height:b.h/7.2+'%'});
    node.onpointerenter=ev=>{if(ev.pointerType==='mouse'){s.hover=b.id;dirty=true}};
    node.onpointerleave=()=>{s.hover=s.pressed='';dirty=true};
    node.onpointerdown=ev=>{s.pressed=b.id;dirty=true;if(ev.pointerType==='touch')s.input='touch'};
    node.onpointerup=node.onpointercancel=()=>{s.pressed='';dirty=true};
    node.onfocus=()=>{s.focus=b.id;dirty=true};node.onblur=()=>{s.focus='';dirty=true};
    node.onclick=()=>{node.blur();act(b.id)};
    controls.append(node);masks.set(b.id,node);
    if(!['back','full'].includes(b.id)||!['pause','settings','help'].includes(s.menu)){
      const phone=document.createElement('button');phone.textContent=b.id==='motion'?'Reduce motion · '+b.label:b.id==='lower'?'Volume −':b.id==='raise'?'Volume +':b.label;phone.dataset.action=b.id;
      phone.onclick=()=>{s.input='touch';phone.blur();act(b.id)};$('phoneButtons').append(phone);
    }
  }
  if(focused&&masks.has(focused)&&s.input!=='touch')masks.get(focused).focus({preventScroll:true});
}
const hold=id=>{if(!run())return;holds.add(id);if(!f.active)f.down()};
const release=(id,cancel=false)=>{if(!holds.delete(id)||holds.size)return;if(cancel)f.cancel();else f.up()};
function primary(){
  if(s.menu){act(({pause:'resume',help:'backHelp',settings:'done',quit:'stay'})[s.menu]);return}
  if(s.state==='title')act('play');
  else if(s.state==='results')act('again');
  else if(['intro','ridge','landing','ending'].includes(s.state))act('next');
}
function navigate(delta){
  const ids=[...masks.keys()];
  if(!ids.length)return;
  const current=ids.indexOf(document.activeElement?.dataset?.action||gameFocus);
  gameFocus=ids[current<0?(delta>0?0:ids.length-1):(current+delta+ids.length)%ids.length];
  masks.get(gameFocus).focus({preventScroll:true});dirty=true;
}
const jumpKeys=['Space','KeyS','ArrowDown'];
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.code;
  if(!['Escape','KeyP','KeyM','KeyA','KeyD','ArrowLeft','ArrowRight','Enter','ArrowUp',...jumpKeys].includes(k))return;
  e.preventDefault();if(e.repeat)return;
  audio.unlock();s.input='keyboard';dirty=true;
  if(k==='KeyM'){act('mute');return}
  if(reading()&&(k==='ArrowLeft'||k==='ArrowRight'||k==='KeyP')){
    act(k==='ArrowLeft'?'prev':k==='ArrowRight'?'next':'auto');return;
  }
  if(k==='Escape'||k==='KeyP'){back();return}
  const focus=document.activeElement?.dataset?.action;
  if(focus&&(k==='Enter'||k==='Space')){document.activeElement.blur();act(focus);return}
  if(run()){
    keys.add(k);if(jumpKeys.includes(k))hold(k);
  }else if(k==='Enter'||k==='Space')primary();
  else if(k.startsWith('Arrow'))navigate(k==='ArrowDown'||k==='ArrowRight'?1:-1);
});
window.addEventListener('keyup',e=>{keys.delete(e.code);release(e.code)});
for(const surface of [hud,pad]){
  surface.oncontextmenu=e=>e.preventDefault();
  surface.onpointerdown=e=>{
    if(e.button!==0||drag||s.menu)return;
    audio.unlock();s.input=e.pointerType==='touch'?'touch':'keyboard';
    if(run()){
      e.preventDefault();surface.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,px:e.clientX,x:f.x,width:surface.getBoundingClientRect().width};
      hold('drag');
    }else if(reading())act('next');
    else if(['ridge','landing'].includes(s.state))next();
  };
  surface.onpointermove=e=>{
    if(drag&&drag.id===e.pointerId)drag.target=drag.x+(e.clientX-drag.px)*25/drag.width;
  };
  surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>{
    if(drag&&drag.id===e.pointerId){drag=null;steer=0;release('drag',e.type!=='pointerup')}
  };
}
function controller(){
  let g;
  try{g=Array.from(navigator.getGamepads?.()||[]).find(v=>v&&v.connected!==false)}catch{}
  if(!g){if(padLast.a)release('pad',true);padLast={};joystick=0;return}
  const b=n=>!!g.buttons[n]?.pressed,ax=g.axes[0]||0,ay=g.axes[1]||0;
  const now={a:b(0),b:b(1),start:b(9),left:b(14)||ax<-.65,right:b(15)||ax>.65,
    prev:b(12)||b(14)||ax<-.65||ay<-.65,next:b(13)||b(15)||ax>.65||ay>.65};
  const edge=k=>now[k]&&!padLast[k];
  if(Object.keys(now).some(edge)){s.input='pad';dirty=true}
  if(reading()&&(edge('start')||edge('left')||edge('right'))){
    act(edge('start')?'auto':edge('left')?'prev':'next');
  }else if(edge('start')||edge('b'))back();
  else if(run()){
    joystick=b(14)?-1:b(15)?1:absAxis(ax);
    if(edge('a'))hold('pad');
  }else{
    joystick=0;
    if(edge('prev')||edge('next'))navigate(edge('next')?1:-1);
    if(edge('a')){
      const focused=document.activeElement?.dataset?.action||gameFocus;
      if(focused&&masks.has(focused)){document.activeElement?.blur();act(focused);gameFocus=''}
      else primary();
    }
  }
  if(padLast.a&&!now.a)release('pad');
  padLast=now;
}
function absAxis(x){return Math.sign(x)*clamp((Math.abs(x)-.15)/.85)}
function pauseAway(){
  if(reading()){s.autoPanels=false;dirty=true}
  if(!s.menu&&['run','launch','thermal','landing'].includes(s.state))modal('pause');
  clearInput();prior=null;audio.pause(true);
}
function wake(){prior=null;audio.pause(!!s.menu&&s.state!=='title')}
window.addEventListener('blur',pauseAway);
window.addEventListener('focus',wake);
document.addEventListener('visibilitychange',()=>document.hidden?pauseAway():wake());
window.addEventListener('resize',size);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pauseAway();error('Graphics interrupted. Restoring the flight…')});
canvas.addEventListener('webglcontextrestored',()=>{worldDirty=dirty=true;status.hidden=true;size();wake()});
function tick(dt){
  const a=s.age;
  s.clock+=dt;
  if(reading()){
    if(playingStory()){
      s.age+=dt;
      if(s.age+1e-9>=panelSeconds(s.line))turnPage(1,true);
    }
  }else s.age+=dt;
  if(s.state==='run'){
    const key=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0);
    const before=f.guide;
    dtCarry+=dt;
    while(dtCarry>=1/120&&!f.done){
      if(drag)steer=clamp(((drag.target??drag.x)-f.x)*1.13,-1,1);
      f.step(1/120,key||steer||joystick);dtCarry-=1/120;
    }
    if(f.guide>=0&&before!==f.guide)audio.play(['chough','vulture','eagle'][f.guide]);
    if(f.guide>=0&&seenGuide!==f.guide&&f.d-Surf.meetings[f.guide]>33){seenGuide=f.guide;say(phrases[seenGuide].join(' '))}
    if(f.done)switchState('thermal');
  }else if(s.state==='launch'){
    if(a<.52&&s.age>=.52)audio.play('seb');
    if(a<2.7&&s.age>=2.7)audio.play('puff');
    if(s.age>4.82)switchState('run');
  }else if(s.state==='thermal'&&s.age>=7)switchState('landing');
  else if(s.state==='landing'){
    if(a<1.25&&s.age>=1.25)say('You’re not one of us, kid. You’re with them.');
    if(s.age>6.7)switchState('ending');
  }
  audio.update({state:s.state,zone:f.zone,progress:f.progress,speed:f.speed,tuck:f.tuck,air:f.air,dt});
}
function frame(ms){
  if(!ready)return;
  const raw=prior===null?0:Math.max(0,(ms-prior)/1000);prior=ms;
  controller();
  const moving=['run','ridge','landing','launch','thermal'].includes(s.state);
  if(!s.menu&&!document.hidden){
    tick(Math.min(.095,raw));
    if(moving||(s.state==='title'&&!s.reduced&&ms-lastRender>=32)||(playingStory()&&ms-lastRender>=40))dirty=true;
    if(run()&&raw>0&&s.age>1){
      sample+=raw;frames++;
      if(sample>=2.5){
        const fps=frames/sample,old=resolution;
        resolution=clamp(resolution+(fps<36?-.14:fps>56?.05:0),.61,1);
        if(old!==resolution)size();sample=frames=0;
      }
    }
  }
  if(dirty){
    const real=['run','ridge','landing','launch','thermal'].includes(s.state);
    canvas.hidden=!real;
    if(real&&(!s.menu||worldDirty))lastView=world.render(s);
    sync(ui.draw(s,lastView));
    dirty=worldDirty=false;lastRender=ms;
  }
  requestAnimationFrame(frame);
}
size();status.hidden=true;ready=true;switchState('title');requestAnimationFrame(frame);
})();
