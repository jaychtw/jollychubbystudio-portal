(() => {
'use strict';
const $=id=>document.getElementById(id), icons={
  check:'M4 12l5.5 5.5L20 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  play:'M6 4v16l14-8z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
  time:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 9v4l3 1M10 2h4M18 6l1-1',
  help:'M6.6 7.6c.2-7.7 12.5-7.1 11 .5-.7 3.4-5.7 3.2-5.7 6.7M12 20v.4',
  audio:'M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6M19 5.7a9 9 0 0 1 0 12.6',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m-5 0 5-5',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  again:'M4 11a8 8 0 1 1 2 7M3 5l1 6 6-1',
  home:'M2 11 12 3l10 8m-17 0v10h5v-6h4v6h5V11',
  hop:'M5 12l7-8 7 8M12 4v12M6 20h12',
  fire:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M2 12h5M17 12h5M12 2v5M12 17v5M12 12h.01'
};
function icon(n){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="'+(['play','pause'].includes(n)?'currentColor':'none')+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(n==='help'?3.7:n==='plus'||n==='minus'?3.3:2.45)+'"><path d="'+icons[n]+'"/></svg>';
}
const en={
  playAs:'Play as',character:'Choose your animal',you:' · You',
  time:'Round time',less:'15 seconds shorter',more:'15 seconds longer',play:'Play',lang:'繁',switch:'切換為繁體中文',
  help:'How to play',pause:'Pause',paused:'Paused',resume:'Resume',finish:'End & replay',replay:'Watch again',new:'New round',
  mute:'Mute',unmute:'Unmute',volume:'Volume',back:'Got it',shoot:'Shoot',jump:'Jump',
  desc:'Paint the orchard and your four friends with fruit. No scores, just splashes! When the timer rings, see where every color landed.',
  desktop:[['W A S D','Move'],['Mouse / ↑↓←→','Aim'],['Left click / F','Hold to shoot'],['1–5 / Wheel','Switch fruit'],['Space','Jump'],['P / Esc','Pause']],
  mobile:[['Left stick','Move'],['Swipe','Aim'],['Target','Hold to shoot & drag to aim'],['Tap fruit','Switch fruit'],['↑','Jump']],
  clock:'Minutes and seconds, 00:10 to 30:00',fruit:'Switch fruit',
  names:['Strawberry','Orange','Kiwi','Blueberry','Grapes'],cast:['Red panda','Bunny','Shiba','Raccoon','Kitten'],
  photo:'Save this view',tour:'Orchard replay',done:'After the splash',start:'Opening the orchard…',
  error:'This game needs WebGL. Open the downloaded file in a current browser with hardware acceleration enabled.',oops:'Orchard unavailable'
};
const zh={
  playAs:'選擇角色',character:'選擇動物角色',you:'・你',
  time:'遊戲時間',less:'減少 15 秒',more:'增加 15 秒',play:'開始遊戲',lang:'EN',switch:'Switch to English',
  help:'玩法說明',pause:'暫停',paused:'遊戲暫停',resume:'繼續',finish:'結束並回顧',replay:'再看一次',new:'再玩一場',
  mute:'關閉音效',unmute:'開啟音效',volume:'音量',back:'知道了',shoot:'發射',jump:'跳躍',
  desc:'用水果幫果園和四位動物朋友塗上繽紛的顏色！沒有分數，也沒有輸贏。時間一到，就一起欣賞大家的傑作。',
  desktop:[['W A S D','移動'],['滑鼠 ／ 方向鍵','瞄準'],['左鍵 ／ F','按住連發'],['1–5 ／ 滾輪','切換水果'],['空白鍵','跳躍'],['P ／ Esc','暫停']],
  mobile:[['左搖桿','移動'],['滑動畫面','瞄準'],['準星鍵','按住連發，拖曳瞄準'],['點選水果','切換水果'],['↑','跳躍']],
  clock:'分與秒，最短 00:10，最長 30:00',fruit:'切換水果',
  names:['草莓','柳橙','奇異果','藍莓','葡萄'],cast:['小貓熊','小白兔','柴犬','浣熊','小貓咪'],
  photo:'儲存照片',tour:'果園回顧',done:'繽紛果園',start:'正在準備果園…',
  error:'遊戲需要 WebGL。請用支援硬體加速的新版瀏覽器開啟下載的檔案。',oops:'暫時無法開啟果園'
};
const canvas=$('game'), dock=$('dock'), audio=new Soundscape(),keys=new Set(),pointers=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let touch=matchMedia('(pointer:coarse)').matches;
const setting='shootout.jc.v1',clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let prefs={};
try{prefs=JSON.parse(localStorage.getItem(setting))||{}}catch{}
let character=Number.isInteger(prefs.character)&&prefs.character>=0&&prefs.character<en.cast.length?prefs.character:0;
let duration=Number.isInteger(prefs.time)?clamp(prefs.time,10,1800):120;
let lang=prefs.lang==='zh'||(!prefs.lang&&/^zh/i.test(navigator.language))?zh:en;
audio.volume=Number.isFinite(prefs.volume)?clamp(prefs.volume,0,1):.65;audio.muted=prefs.mute===true;
let mode='home',game,renderer,selected=0,remaining=0,tourTime=0,tourId=-1,last=0,still=false,hadLock=false;
let quickShot=false,joyX=0,joyZ=0,buttonHeld=false,dragging=false,lastTick='',corner=0;
function save(){
  try{localStorage.setItem(setting,JSON.stringify({lang:lang===zh?'zh':'en',time:duration,character,volume:audio.volume,mute:audio.muted}))}catch{}
}
const pad=n=>String(n).padStart(2,'0'),clock=n=>pad(Math.floor(n/60))+':'+pad(n%60);
function setTime(n){
  duration=clamp(n,10,1800);
  $('time').value=clock(duration);$('less').disabled=duration<=10;$('more').disabled=duration>=1800;save();
}
function parse(){
  const v=$('time').value.trim();
  const m=/^(\d{1,2}):(\d{1,2})$/.exec(v);
  if(m&&+m[2]<60)setTime(+m[1]*60+ +m[2]);
  else if(/^\d{1,4}$/.test(v))setTime(v.length<4?+v:Math.floor(+v/100)*60+(+v%100));
  else setTime(duration);
}
$('time').onfocus=()=>$('time').select?.();$('time').onblur=parse;
$('time').onkeydown=e=>{if(e.key==='Enter'){parse();$('start').focus()}};
for(const k of ['less','more'])$(k).onclick=()=>{audio.start();audio.trigger('tap');setTime(duration+(k==='less'?-15:15))};
setTime(duration);
function label(el,txt){el.title=txt;el.setAttribute('aria-label',txt)}
function setIcon(id,n,txt){$(id).innerHTML='<i>'+icon(n)+'</i>';label($(id),txt)}
function volume(){
  audio.level();$('volume').value=audio.muted?0:Math.round(audio.volume*100);
  const silent=audio.muted||!audio.volume;
  setIcon('mute',silent?'muted':'audio',silent?lang.unmute:lang.mute);
}
function guide(which){
  $(which+'Guide').innerHTML=lang[which].map(([k,v])=>'<b>'+(k==='W A S D'?k.split(' '):[k]).map(s=>'<kbd>'+s+'</kbd>').join('')+'</b><span>'+v+'</span>').join('');
}
function replayLabel(){
  $('label').textContent=mode==='done'?lang.done:tourId===-1?lang.tour:lang.cast[tourId]+(tourId===game?.player?lang.you:'');
  setIcon('freeze',still?'play':'pause',still?lang.resume:lang.pause);
}
const roster=$('roster');
function showCharacter(){
  $('animalName').textContent=lang.cast[character];
  lang.cast.forEach((name,i)=>{
    const el=roster.children[i];
    label(el,name);
    el.tabIndex=i===character?0:-1;
    el.setAttribute('aria-checked',String(i===character));
  });
}
function pick(i){
  if(mode!=='home')return;
  character=i;showCharacter();save();
  audio.start();audio.trigger('tap',i);
}
en.cast.forEach((_,i)=>{
  const el=document.createElement('button');
  el.type='button';el.className='portrait';el.setAttribute('role','radio');
  el.style.setProperty('--face',100*i/(en.cast.length-1)+'%');
  el.innerHTML='<i>'+icon('check')+'</i>';
  el.onclick=()=>pick(i);
  el.onkeydown=e=>{
    const n=en.cast.length;
    const move={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:n-1}[e.key];
    if(move===undefined||mode!=='home'||e.ctrlKey||e.altKey||e.metaKey)return;
    e.preventDefault();pick((move+n)%n);roster.children[character].focus();
  };
  roster.appendChild(el);
});
function language(){
  document.documentElement.lang=lang===zh?'zh-Hant-TW':'en';
  document.title=lang===zh?'水果大亂鬥 · Jolly Chubby Studio':'The Shootout · Jolly Chubby Studio';
  for(const el of document.querySelectorAll('[data-i]'))el.textContent=lang[el.dataset.i];
  for(const el of document.querySelectorAll('[data-label]'))label(el,lang[el.dataset.label]);
  for(const b of [$('lang'),$('guideLang')]){b.textContent=lang.lang;label(b,lang.switch)}label($('time'),lang.clock);
  label(canvas,lang.desc);label(dock,lang.fruit);
  for(let i=0;i<5;i++)label(dock.children[i],lang.names[i]+' ('+(i+1)+')');
  $('heading').textContent=mode==='pause'?lang.paused:mode==='error'?lang.oops:lang.help;
  $('back').textContent=mode==='pause'?lang.resume:lang.back;
  showCharacter();guide('desktop');guide('mobile');volume();replayLabel();
}
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
function select(i,sound=true){
  selected=(i+5)%5;
  for(let n=0;n<5;n++){
    const el=dock.children[n];el.classList.toggle('active',n===selected);el.setAttribute('aria-pressed',n===selected?'true':'false');
  }
  game?.select(selected);if(sound)audio.trigger('tap',selected);
}
fruits.forEach((f,i)=>{
  const btn=document.createElement('button');btn.className='fruit';
  btn.innerHTML=f.icon+'<span>'+(i+1)+'</span>';
  btn.onclick=()=>{select(i);canvas.focus()};dock.appendChild(btn);
});
$('guideLang').onclick=$('lang').onclick=()=>{lang=lang===zh?en:zh;language();save()};
$('mute').onclick=()=>{
  audio.start();if(!audio.volume){audio.volume=.65;audio.muted=false}else audio.muted=!audio.muted;
  volume();audio.trigger('tap');save();
};
$('volume').oninput=()=>{audio.start();audio.muted=false;audio.volume=+$('volume').value/100;volume();save()};
$('volume').onchange=()=>audio.trigger('tap');
function inputType(mobile){touch=mobile;document.body.classList.toggle('touch',touch)}
inputType(touch);
language();select(0,false);
function clearInput(){
  keys.clear();pointers.clear();joyX=joyZ=corner=0;buttonHeld=dragging=quickShot=false;
  $('stick').children[0].style.transform='';
  if(game)Object.assign(game.controls,{fire:false,jump:false,x:0,z:0});
}
function screen(next){
  mode=next;document.body.dataset.mode=mode;
  const home=['home','help','loading','error'].includes(mode),active=mode==='play',tour=mode==='tour'||mode==='done';
  $('home').hidden=!home;$('hud').hidden=!active;$('cinema').hidden=!tour;
  $('pause').hidden=!active;$('help').hidden=!home;$('lang').hidden=active;
  $('veil').hidden=!['help','pause','error'].includes(mode);
  $('guide').hidden=$('volumeRow').hidden=mode==='error';$('error').hidden=mode!=='error';
  $('finish').hidden=mode!=='pause';$('freeze').hidden=mode==='done';$('again').hidden=mode!=='done';
  $('heading').textContent=mode==='pause'?lang.paused:mode==='error'?lang.oops:lang.help;
  $('back').textContent=mode==='pause'?lang.resume:lang.back;
  $('tools').hidden=!$('veil').hidden||mode==='loading';
  $('home').inert=!$('veil').hidden||mode==='loading';
  if(!active){
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    clearInput();
  }
  if(!$('veil').hidden)$('back').focus();
  else if(active)canvas.focus();
  else if(mode==='home')$('start').focus();
  if(tour)replayLabel();
}
function resize(){
  if(!renderer)return;
  const w=innerWidth,h=innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75,Math.sqrt((touch?1130000:2240000)/(w*h))));
  renderer.setSize(w,h,false);game?.resize(w,h);
  if(game&&['pause','done','tour'].includes(mode)){if(mode!=='pause')game.tour(tourTime,0);game.render()}
}
addEventListener('resize',resize);
function lock(){
  if(touch||!canvas.requestPointerLock||document.pointerLockElement)return;
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
document.addEventListener('pointerlockchange',()=>{
  const old=hadLock;hadLock=document.pointerLockElement===canvas;corner=0;
  if(old&&!hadLock&&mode==='play')pause();
  if(hadLock&&mode!=='play'&&mode!=='loading')document.exitPointerLock?.();
});
function start(){
  parse();audio.start();audio.trigger('tap');screen('loading');
  $('start').disabled=true;$('start').querySelector('span').textContent=lang.start;
  lock();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    try{
      if(!renderer){
        renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
        resize();
      }
      if(!game)game=createGame(renderer,audio,reduced);
      game.resize(innerWidth,innerHeight);
      game.reset(character);select(0,false);remaining=duration;
      $('readout').textContent=lastTick=clock(duration);
      $('target').classList.toggle('on',game.focused);
      game.render();screen('play');last=performance.now();
    }catch(err){console.error(err);screen('error')}
    $('start').disabled=false;$('start').querySelector('span').textContent=lang.play;
  }));
}
$('start').onclick=start;
$('help').onclick=()=>screen('help');
function pause(){if(mode==='play'){screen('pause');audio.trigger('close')}}
function back(){
  if(mode==='pause'){audio.start();screen('play');last=performance.now();lock()}
  else {const help=mode==='help';screen('home');if(help)$('help').focus()}
}
$('pause').onclick=pause;$('back').onclick=back;
function replay(first){
  if(first)game.finish();
  still=false;tourTime=0;tourId=-1;screen('tour');audio.trigger('shutter');
  game.tour(0,0);game.render();$('bar').children[0].style.transform='scaleX(0)';last=performance.now();
}
$('photo').onclick=()=>{
  game.render();
  const link=document.createElement('a');
  link.download='The-Shootout-'+Date.now()+'.png';
  link.href=canvas.toDataURL('image/png');
  document.body.appendChild(link);link.click();link.remove();
  audio.trigger('shutter');
};
$('finish').onclick=()=>replay(true);$('again').onclick=()=>replay(false);
$('next').onclick=()=>{audio.trigger('close');screen('home')};
$('freeze').onclick=()=>{still=!still;last=performance.now();replayLabel()};
function interrupted(){
  clearInput();pause();
  if(mode==='tour'&&!still)$('freeze').click();
}
addEventListener('blur',interrupted);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupted()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();interrupted()});
canvas.addEventListener('webglcontextrestored',()=>{if(game)game.render()});
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.code;
  if(!$('veil').hidden){
    if(k==='Tab'){
      const list=[...$('dialog').querySelectorAll('button,input')].filter(el=>!el.closest('[hidden]'));
      const i=list.indexOf(document.activeElement);
      e.preventDefault();list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus();
    }else if(!e.repeat&&(k==='Escape'||(k==='KeyP'&&mode==='pause'))){e.preventDefault();back()}
    return;
  }
  if(mode==='tour'&&(k==='KeyP'||(k==='Space'&&document.activeElement?.tagName!=='BUTTON'))){
    e.preventDefault();if(!e.repeat)$('freeze').click();return;
  }
  if(mode!=='play')return;
  if(k==='KeyM'&&!e.repeat){$('mute').click();return}
  if(k==='Tab'&&document.pointerLockElement===canvas){pause();e.preventDefault();return}
  if((k==='Escape'||k==='KeyP')&&!e.repeat){pause();e.preventDefault();return}
  if(k==='Space'&&document.activeElement?.tagName==='BUTTON')return;
  if(!/^(Key[WASDFQE]|Space|Arrow(Up|Down|Left|Right)|Digit[1-5])$/.test(k))return;
  e.preventDefault();keys.add(k);
  if(e.repeat)return;
  if(k.startsWith('Digit'))select(+k[5]-1);
  if(k==='KeyQ'||k==='KeyE')select(selected+(k==='KeyE'?1:-1));
  if(k==='Space')game.controls.jump=true;
  if(k==='KeyF')quickShot=true;
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('wheel',e=>{
  if(mode==='play'&&e.deltaY&&!e.ctrlKey){
    e.preventDefault();
    const now=performance.now();
    if(now-(dock._wheel||-500)>115){select(selected+Math.sign(e.deltaY));dock._wheel=now}
  }
},{passive:false});
canvas.oncontextmenu=e=>e.preventDefault();
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')inputType(true);
  else if(e.pointerType==='mouse'&&mode!=='play')inputType(false);
},true);
function stick(e){
  const r=$('stick').getBoundingClientRect(),dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5;
  const limit=r.width*.35,n=Math.max(limit,Math.hypot(dx,dy));
  joyX=dx/n;joyZ=-dy/n;
  $('stick').children[0].style.transform='translate('+joyX*limit+'px,'+(-joyZ*limit)+'px)';
}
function tap(id,e){
  if(mode!=='play')return;
  e.preventDefault();
  const mouse=e.pointerType==='mouse';
  if(id==='look'&&mouse){
    if(e.button!==0)return;
    buttonHeld=true;dragging=true;
    if(!hadLock)lock();
  }
  if(id==='hop')game.controls.jump=true;
  if(id==='fire'||(id==='look'&&mouse))quickShot=true;
  if(id==='stick')stick(e);
  pointers.set(e.pointerId,{id,x:e.clientX,y:e.clientY});
  if(!hadLock)try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
}
for(const [id,el] of [['look',canvas],['stick',$('stick')],['fire',$('fire')],['hop',$('hop')]])
  el.addEventListener('pointerdown',e=>tap(id,e));
addEventListener('pointermove',e=>{
  if(mode!=='play')return;
  const p=pointers.get(e.pointerId);
  if(e.pointerType==='mouse'){
    if(hadLock)return;
    if(e.target!==canvas&&!dragging){corner=0;return}
    if(Math.abs(e.movementX)<innerWidth*.7&&Math.abs(e.movementY)<innerHeight*.7)
      game.look(e.movementX*.00285,e.movementY*.00285);
    corner=hadLock?0:e.clientX<9?-1:e.clientX>innerWidth-9?1:0;
  }else if(p){
    if(p.id==='stick')stick(e);
    else if(p.id!=='hop'){
      const amount=3.28/Math.max(510,Math.min(innerHeight,innerWidth));
      game.look((e.clientX-p.x)*amount,(e.clientY-p.y)*amount);
      p.x=e.clientX;p.y=e.clientY;
    }
  }
});
addEventListener('mousemove',e=>{
  if(mode==='play'&&hadLock)game.look(e.movementX*.00285,e.movementY*.00285);
});
function release(e){
  if(e.pointerType==='mouse')buttonHeld=dragging=false;
  if(pointers.get(e.pointerId)?.id==='stick'){joyX=joyZ=0;$('stick').children[0].style.transform=''}
  pointers.delete(e.pointerId);
}
addEventListener('pointerup',release);addEventListener('pointercancel',release);
addEventListener('mouseup',()=>buttonHeld=dragging=false);
addEventListener('mousedown',e=>{if(mode==='play'&&hadLock&&e.button===0)buttonHeld=true});
function frame(now){
  requestAnimationFrame(frame);
  const elapsed=Math.max(0,(now-last)/1000);last=now;
  if(mode==='play'){
    const dt=Math.min(remaining,elapsed,.15),c=game.controls;
    const held=code=>keys.has(code)?1:0;
    c.x=joyX+held('KeyD')-held('KeyA');c.z=joyZ+held('KeyW')-held('KeyS');
    c.fire=quickShot||buttonHeld||keys.has('KeyF')||[...pointers.values()].some(p=>p.id==='fire');
    game.look((held('ArrowRight')-held('ArrowLeft')+corner)*dt*2.04,(held('ArrowDown')-held('ArrowUp'))*dt*1.19);
    let budget=dt;
    while(budget>.00001){const h=Math.min(1/45,budget);game.update(h);budget-=h}
    if(dt>.00001)quickShot=false;
    remaining=Math.max(0,remaining-elapsed);
    const text=clock(Math.ceil(remaining));
    if(lastTick!==text)$('readout').textContent=lastTick=text;
    $('target').classList.toggle('on',game.focused);
    if(remaining<=.00001){replay(true);return}
    game.render();
  }else if(mode==='tour'&&!still){
    tourTime=Math.min(game.length,tourTime+elapsed);
    const id=game.tour(tourTime,Math.min(.1,elapsed));
    if(tourId!==id){tourId=id;replayLabel();audio.trigger('shutter')}
    $('bar').children[0].style.transform='scaleX('+tourTime/game.length+')';
    game.render();
    if(tourTime>=game.length)screen('done');
  }
}
requestAnimationFrame(frame);
})();
