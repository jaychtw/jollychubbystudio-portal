(async function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const hud=$('hud'),world=$('world'),background=$('background'),poster=$('poster'),controls=$('controls'),main=$('game');
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('ja812.'+key)??'null')??fallback;}catch{return fallback;}};
  const save=(k,v)=>{try{localStorage.setItem('ja812.'+k,JSON.stringify(v));}catch{}};
  const sound=makeAudio(),ui=makeUI(hud,poster);
  const S={mode:'start',race:null,id:0,hover:'',t:0,turn:0,held:{},count:0,roll:0,
    canFull:!!(document.fullscreenEnabled||document.webkitFullscreenEnabled),
    muted:read('muted',false),zh:read('zh',false),best:read('best',0),newBest:false,
    calm:matchMedia('(prefers-reduced-motion: reduce)').matches,touch:matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0};
  sound.mute(S.muted);
  let width,height,pixel,renderer,view,stamp='',lastTime=0,accum=0,dirty=true,jumpQueued=false,drag=null,quality=1,lowFrames=0,cleanFrames=0,startStamp=0;
  const down=new Map(),keys=new Set();
  const raceMode=()=>['race','countdown'].includes(S.mode);
  const running=()=>raceMode()||S.mode==='rollout';
  const say=s=>$('status').textContent=s;
  const label=(en,zh)=>S.zh?zh:en;
  const release=()=>{keys.clear();down.clear();S.held={};jumpQueued=false;drag=null;};
  const fail=err=>{
    console.error(err);$('boot').hidden=false;
    $('boot').textContent=label('The 3D view could not start. Please open this file in a WebGL-enabled browser and reload.','無法啟動 3D 畫面。請在支援 WebGL 的瀏覽器中重新開啟遊戲。');
  };
  function setMode(m){
    S.mode=m;dirty=true;stamp='';S.hover='';release();lastTime=0;accum=0;
    const music=m==='results'?(S.race.result.outcome==='boarded'?'win':'lose'):m==='pause'?'pause':running()?m==='countdown'?'countdown':'race':m==='loading'?'pause':'menu';
    sound.mode(music);
    if(m==='choose'){S.turn=0;S.race=null;announceBag();}
    if(m==='pause')say(label('Paused','暫停'));
    if(m==='start')say("Dude, Where's My Bag?");
    if(m==='results'){
      const r=S.race.result;
      S.newBest=r.score>S.best;
      if(S.newBest){S.best=r.score;save('best',S.best);}
      say(label('Place '+r.place+'. '+r.integrity+' percent intact. Score '+r.score,'第 '+r.place+' 名，完好度 '+r.integrity+'%，分數 '+r.score));
    }
  }
  function announceBag(){say(bagNames[S.id][+S.zh]+label('. Press Enter to race.','，按 Enter 出發。'));}
  function pick(i){
    S.id=(i+5)%5;S.turn=0;stamp='';dirty=true;sound.fx('select');announceBag();
  }
  function resizeGL(){
    if(!renderer)return;
    const target=Math.min(pixel,Math.sqrt(2450000/(width*height)))*quality;
    renderer.setPixelRatio(target);renderer.setSize(width,height,false);
  }
  function resize(){
    width=main.clientWidth||innerWidth;height=main.clientHeight||innerHeight;
    pixel=Math.min(window.devicePixelRatio||1,2.25,Math.sqrt(5000000/(width*height)));
    for(let layer of [hud,background]){layer.width=Math.round(width*pixel);layer.height=Math.round(height*pixel);}
    stamp='';dirty=true;resizeGL();
  }
  function setup(){
    if(!renderer){
      renderer=new THREE.WebGLRenderer({canvas:world,alpha:true,antialias:true,powerPreference:'high-performance'});
      renderer.outputEncoding=THREE.sRGBEncoding;
      renderer.physicallyCorrectLights=true;renderer.autoClear=false;
      renderer.setClearColor(0x000000,0);resizeGL();
      view=makeView(renderer);
    }
  }
  function message(value,color,duration=.85){
    S.note={value,color,until:S.race.time+duration};say(value);
  }
  function onEvent(name,value,material){
    sound.fx(name,value,material);const p=S.race.me;
    switch(name){
      case 'pass':view.spray(p,10);break;
      case 'hit':view.spray(p,67);message('−'+value+'%  '+label('IMPACT','碰撞'),'#ff9863',.75);break;
      case 'repair':message(value?'+'+value+'%  '+label('REPAIRED','修復'):label('FULL INTEGRITY','完好如初'),'#59ffb2');break;
      case 'pad':message(label('EXPRESS BELT','快速輸送帶'),'#65f3ff',.8);break;
      case 'jump':if(value)message(label('AIR FREIGHT!','空運起飛！'));break;
      case 'land':view.spray(p,46);break;
      case 'gate':message('0'+(value+1)+'   /   '+zoneNames[value][+S.zh],null,1.45);break;
      case 'alert':message(label('FINAL CALL!','最後登機！'),'#ff6932',1.5);break;
    }
  }
  function prepare(to){
    const tag=++startStamp;
    setMode('loading');
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(tag!==startStamp||S.mode!=='loading')return;
      try{
        setup();
        if(to==='choose'){setMode('choose');return;}
        S.race=new Race(S.id,onEvent);S.note=null;S.roll=0;
        view.reset(S.race);
        S.count=3;setMode('countdown');sound.fx('beep');
        if(document.hidden)setMode('pause');
      }catch(err){fail(err);}
    }));
  }
  function togglePause(){
    if(raceMode())setMode('pause');
    else if(S.mode==='pause')setMode(S.count>0?'countdown':'race');
  }
  const holdable=['left','right','boost','jump','brake'];
  function handle(id){
    if(id==='mute'){S.muted=!S.muted;sound.mute(S.muted);save('muted',S.muted);dirty=true;return;}
    if(id==='lang'){S.zh=!S.zh;save('zh',S.zh);language();dirty=true;sound.fx('select');return;}
    if(id==='full'){
      if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch?.(()=>{});
      else (main.requestFullscreen||main.webkitRequestFullscreen)?.call(main)?.catch?.(()=>{});
      return;
    }
    if(id==='pause'||id==='resume'){togglePause();return;}
    if(id==='back'){
      if(S.mode==='pause'){togglePause();return;}
      if(['choose','help','results'].includes(S.mode))setMode('start');
      return;
    }
    if(id==='home'){setMode('start');return;}
    if(id==='help'){setMode('help');sound.fx('select');return;}
    if(id==='choose'){sound.fx('accept');renderer?setMode('choose'):prepare('choose');return;}
    if(id==='race'||id==='restart'){sound.fx('accept');prepare('countdown');return;}
    if(S.mode==='choose'){
      if(id.startsWith('bag'))pick(+id.slice(-1));
      else if(id==='prev'||id==='next')pick(S.id+(id==='prev'?-1:1));
    }
  }
  function language(){
    document.documentElement.lang=S.zh?'zh-Hant':'en';
    controls.setAttribute('aria-label',label('Game controls','遊戲操作'));
    $('guide').textContent=label('Choose a bag and race to the cargo hold. Steer with left and right, jump with up, brake with down and hold Space to boost. Press Escape to pause. Press M to mute.','選擇行李後前往貨艙。左右鍵操控，上鍵跳躍，下鍵煞車，按住空白鍵加速。Esc 暫停，M 靜音。');
  }
  function held(){
    S.held={};
    for(let action of down.values())S.held[action]=true;
    for(let k of keys)S.held[keymap[k]]=true;
    dirty=true;
  }
  const keymap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',ArrowUp:'jump',KeyW:'jump',Space:'boost',ShiftLeft:'boost',ShiftRight:'boost'};
  function sync(buttons){
    const keep=new Set(buttons.map(b=>b.id));
    for(let el of [...controls.children])if(!keep.has(el.dataset.id))el.remove();
    for(let b of buttons){
      let el=$('act-'+b.id);
      if(!el){
        el=document.createElement('button');el.id='act-'+b.id;el.dataset.id=b.id;
        el.type='button';controls.append(el);
        el.onpointerenter=e=>{if(e.pointerType!=='touch'){S.hover=b.id;dirty=true;}};
        el.onpointerleave=()=>{if(S.hover===b.id){S.hover='';dirty=true;}};
        el.onpointerdown=e=>{
          sound.unlock();
          if(!holdable.includes(b.id)||!raceMode())return;
          e.preventDefault();el.setPointerCapture(e.pointerId);
          down.set(e.pointerId,b.id);if(b.id==='jump')jumpQueued=true;held();
        };
        el.onlostpointercapture=e=>{if(down.delete(e.pointerId))held();};
        el.onclick=e=>{if(e.detail)el.blur();sound.unlock();handle(b.id);};
      }
      if(el.getAttribute('aria-label')!==b.label)el.setAttribute('aria-label',b.label);
      const css='left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px';
      if(el.dataset.geo!==css){el.style.cssText=css;el.dataset.geo=css;}
      if(b.id.startsWith('bag'))el.setAttribute('aria-pressed',+b.id.slice(-1)===S.id?'true':'false');
    }
  }
  function draw(dt){
    const race=running()||S.mode==='pause'||S.mode==='results';
    const selecting=S.mode==='choose';
    world.hidden=!(race||selecting);background.hidden=!selecting;
    const {buttons,models}=ui.render(S,width,height);
    if(selecting){
      const id=[S.id,width,height].join('.');
      if(stamp!==id){ui.backdrop(background);stamp=id;}
      renderer.setClearColor(0,0);renderer.clear();
      models.forEach(m=>view.preview(...m));
    }else if(race){
      renderer.clear();view.draw(S.race,dt,S.calm,S.roll);
    }
    sync(buttons);dirty=false;
  }
  function tick(now){
    const dt=lastTime?Math.min(.1,Math.max(0,(now-lastTime)*.001)):0;lastTime=now;
    if(!document.hidden){
      S.t+=dt;
      if(S.mode==='countdown'){
        const before=Math.ceil(S.count);S.count=Math.max(0,S.count-dt);
        if(S.count<=0){S.mode='race';sound.mode('race');sound.fx('go');say(label('Go!','出發！'));}
        else if(before!==Math.ceil(S.count))sound.fx('beep');
      }
      if(S.mode==='race'){
        const input={axis:(S.held.right?1:0)-(S.held.left?1:0),brake:S.held.brake,jump:jumpQueued,boost:S.held.boost};
        accum+=dt;
        for(;accum>=1/120&&!S.race.finished;accum-=1/120){
          S.race.step(1/120,input);jumpQueued=false;input.jump=false;
        }
        const p=S.race.me;
        sound.tick(p.speed,p.lean,p.onBoost||p.surge>0,p.s/course.finish);
        if(S.race.finished){
          S.mode='rollout';S.delay=.85;release();sound.mode('pause');
        }
        if(dt>.031)lowFrames++;else lowFrames=Math.max(0,lowFrames-1);
        if(dt<.019)cleanFrames++;else cleanFrames=0;
        if(lowFrames>=24&&quality>.63){quality=Math.max(.62,quality-.13);lowFrames=cleanFrames=0;resizeGL();}
        if(cleanFrames>280&&quality<1){quality=Math.min(1,quality+.08);cleanFrames=0;resizeGL();}
      }
      if(S.mode==='rollout'){
        S.delay-=dt;
        if(S.race.result.outcome==='boarded')S.roll=4.2*(1-Math.pow(Math.max(0,S.delay/.85),3));
        if(S.delay<=0)setMode('results');
      }
      if(dirty||running()||S.mode==='choose'&&!S.calm)draw(dt);
    }
    requestAnimationFrame(tick);
  }
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const key=e.code;
    if(key==='Tab')return;
    if((key==='Space'||key==='Enter')&&e.target.tagName==='BUTTON'&&!raceMode()&&e.target.matches(':focus-visible'))return;
    if(![...Object.keys(keymap),'Escape','Enter','KeyP','KeyM','KeyF','KeyH','Digit1','Digit2','Digit3','Digit4','Digit5'].includes(key))return;
    e.preventDefault();sound.unlock();if(e.repeat)return;
    if(key==='KeyM'){handle('mute');return;}
    if(key==='KeyF'&&S.canFull){handle('full');return;}
    if(key==='Escape'||key==='KeyP'){raceMode()||S.mode==='pause'?togglePause():handle('back');return;}
    if(raceMode()){
      if(keymap[key]){
        keys.add(key);if(keymap[key]==='jump')jumpQueued=true;held();
      }return;
    }
    if(key==='KeyH'&&S.mode==='start'){handle('help');return;}
    if(key==='Enter'||key==='Space'){
      const id={start:'choose',help:'choose',choose:'race',results:'restart',pause:'resume'}[S.mode];
      if(id)handle(id);return;
    }
    if(S.mode==='choose'){
      if(keymap[key]==='left'||keymap[key]==='right')handle(keymap[key]==='left'?'prev':'next');
      if(key.startsWith('Digit'))pick(Number(key[5])-1);
    }
  });
  addEventListener('keyup',e=>{if(keys.delete(e.code))held();});
  addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'&&!S.touch){S.touch=true;dirty=true;}
    if(S.mode==='choose'&&e.target===controls){
      drag={x:e.clientX,orig:S.turn,id:e.pointerId};controls.setPointerCapture(e.pointerId);
    }
  });
  addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id){S.turn=drag.orig+(e.clientX-drag.x)*.013;dirty=true;}});
  function lift(e){if(drag?.id===e.pointerId)drag=null;if(down.delete(e.pointerId))held();}
  addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
  function suspend(){release();if(raceMode())togglePause();lastTime=0;}
  addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)suspend();
    sound.mute(document.hidden||S.muted);lastTime=0;dirty=true;
  });
  world.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();});
  world.addEventListener('webglcontextrestored',()=>{renderer=null;setup();if(S.race)view.reset(S.race);dirty=true;});
  addEventListener('resize',resize);
  try{
    await Promise.all([poster.decode(),document.fonts.load('800 64px Barlow').catch(()=>{}),document.fonts.load('800 24px Space').catch(()=>{})]);
    language();resize();$('boot').hidden=true;requestAnimationFrame(tick);
  }catch(err){fail(err);}
})();
