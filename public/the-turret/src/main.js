(()=>{
'use strict';
const {W,H,configs,clamp}=Turret;
const $=id=>document.getElementById(id),surface=$('surface'),menu=$('menu');
const text={
 select:['Choose your post','選擇砲位'],settings:['Settings','設定'],switch:['Switch post','切換砲位'],reset:['Reset counter','計數歸零'],
 sound:['Sound effects','音效'],effects:['Screen effects','畫面效果'],language:['Language','語言'],volume:['Volume','音量'],
 on:['On','開啟'],off:['Off','關閉'],full:['Full','完整'],reduced:['Reduced','減弱'],haptics:['Vibration','震動回饋'],
 resume:['Resume','繼續'],done:['Done','完成'],posts:['All posts','所有砲位'],rotate:['Rotate to landscape','請將裝置轉為橫向'],
 score:['Downed','擊毀'],mouse:['Move to aim  ·  Click or hold to fire','移動滑鼠瞄準　點按或按住左鍵射擊'],
 touch:['Drag to aim and fire  ·  Lift to stop','拖曳瞄準並連續射擊　放開即可停火'],
 keys:['Arrows to aim   /   Space to fire   /   Esc for settings','方向鍵瞄準　空白鍵射擊　Esc 鍵開啟設定'],
 fault:['The display needs WebGL. Enable hardware acceleration and reopen the game.','遊戲需要 WebGL，請啟用硬體加速後重新開啟。'],
 loadError:['Could not load game artwork. Reopen the complete file.','無法載入遊戲圖像，請重新開啟完整檔案。'],
 selectLabel:['Play','進入'],tally:['Total downed','累計擊毀'],unsupported:['Unavailable','不支援'],
 active:['Aim and fire','瞄準與射擊'],en:['Switch to English','切換至英文'],zh:['Switch to Traditional Chinese','切換至繁體中文'],
 lost:['Restoring the graphics display…','正在還原畫面…']
};
const titles=[
 [['Land','陸地'],['Medieval','中世紀'],['Repeating ballista','連發弩砲']],
 [['Air','空中'],['1945','1945 年'],['Twin .50 cal','雙聯裝 0.50 吋機槍']],
 [['Sea','海面'],['Modern','現代'],['20 mm rotary cannon','20 公釐旋轉機砲']],
 [['Space','太空'],['Future','未來'],['Quad plasma beams','四聯裝電漿砲']]
];
const touch=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches;
const vibration=touch&&typeof navigator.vibrate==='function';
const key='jcs.turret.1';let saved={};
try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let lang=[0,1].includes(saved.lang)?saved.lang:+/^zh/i.test(navigator.language||'');
let level=[0,1,2].includes(saved.level)?saved.level:reduced.matches?1:0;
let enabled=saved.enabled!==false,volume=Number.isFinite(saved.volume)?clamp(saved.volume):.8;
let haptics=vibration&&saved.haptics!==false;
const tr=k=>text[k][lang];
const sound=makeSound(),fx=makeEffects(),plates={},cards=[],quick=[];
let renderer,world,display,ready=false,playing=false,rotated=false,inactive=document.hidden,lost=false,origin=null,stageWidth=0;
let pointer=null,keys=new Set(),last=0,loop=0,blockVibe=0,rect=null,seconds=0,frames=0,detail=1;
const game=new Turret.Game(onEvent,(x,y)=>display.visible(game.id,x,y));
game.score=Number.isSafeInteger(saved.score)&&saved.score>=0?saved.score:0;
function save(){
 try{localStorage.setItem(key,JSON.stringify({lang,level,enabled,volume,haptics,score:game.score}))}catch{}
}
function tally(){
 $('tally').textContent=tr('tally')+'  '+game.score;
 $('total').textContent=tr('score')+'  '+String(game.score).padStart(3,'0');
 $('count').textContent=tr('tally')+' '+game.score;
 $('reset').disabled=game.score===0;
}
function triggerHaptic(type){
 if(!haptics||!vibration)return;
 const t=performance.now();if(type==='fire'&&t<blockVibe)return;
 const ms=game.cfg.hapticMs[type==='hit'?1:0];
 try{navigator.vibrate(ms)}catch{}
 blockVibe=t+(type==='hit'?ms+23:game.id===2?55:ms);
}
function onEvent(type,o){
 fx.event(type,o,game);
 if(type==='fire'){sound.fire(game.id);triggerHaptic('fire')}
 if(type==='fly')sound.flyby(game.id,clamp(o.x/W*2-1,-1,1));
 if(type==='hit'){sound.hit(game.id,clamp(o.x/W*2-1,-1,1),game.impulse);triggerHaptic('hit');tally();save()}
}
function active(){return ready&&playing&&!menu.open&&!rotated&&!inactive&&!lost}
function preferences(){
 document.documentElement.lang=lang?'zh-TW':'en';document.title=lang?'砲塔 · The Turret':'The Turret';
 document.querySelectorAll('[data-i]').forEach(el=>el.textContent=tr(el.dataset.i));
 document.querySelectorAll('[data-label]').forEach(el=>el.setAttribute('aria-label',tr(el.dataset.label)));
 $('lang').textContent=lang?'EN':'繁體中文';$('lang').setAttribute('aria-label',tr(lang?'en':'zh'));
 $('switcher').hidden=$('home').hidden=!playing;
 $('resume').textContent=tr(playing?'resume':'done');$('close').setAttribute('aria-label',tr(playing?'resume':'done'));
 $('hint').textContent=tr(touch?'touch':'mouse');$('keys').textContent=touch?'':tr('keys');
 $('volume').value=volume*100;
 $('tactile').hidden=!touch;$('vibe').disabled=!vibration;
 for(const [name,on] of [['sound',enabled],['vibe',haptics]]){
   const btn=$(name);btn.textContent=tr(btn.disabled?'unsupported':on?'on':'off');btn.setAttribute('aria-pressed',String(on));
 }
 for(const [name,value] of [['languages',lang],['effects',level],['quick',game.id]]){
   Array.from($(name).children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===value)));
 }
 for(const [i,card] of cards.entries()){
   const [domain,era,weapon]=titles[i],title=configs[i].title[lang];
   card.querySelector('.badge').textContent=era[lang];
   card.querySelector('i').textContent=domain[lang];
   card.querySelector('strong').textContent=title;card.querySelector('.weapon').textContent=weapon[lang];
   quick[i].textContent=domain[lang];quick[i].setAttribute('aria-label',title);
   card.setAttribute('aria-label',tr('selectLabel')+' · '+title+' · '+weapon[lang]);
 }
 if(playing)surface.setAttribute('aria-label',game.cfg.title[lang]+' · '+tr('active'));
 tally();sound.set(enabled,volume,!active());
}
function resetInput(){
 keys.clear();game.trigger(false);
 if(pointer!==null){const p=pointer;pointer=null;if(surface.hasPointerCapture(p))surface.releasePointerCapture(p)}
}
function layout(){
 rect=surface.getBoundingClientRect();
 if(!ready||!playing||!rect.width)return;
 stageWidth=rect.width;
 // Anchor the CIWS readout inside the glass, clear of the actual settings hit area.
 surface.scoreRight=Math.min(1451,W*($('options').getBoundingClientRect().left-rect.left-10)/rect.width);
 const w=Math.round(clamp(rect.width*(window.devicePixelRatio||1),768,1920)/16)*16,h=w*9/16;
 if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
 const rw=Math.round(w*detail/16)*16;
 if(renderer.domElement.width!==rw)renderer.setSize(rw,rw*9/16,false);
}
function paint(){if(playing&&!lost&&ready)display.draw(game,[1,.29,0][level],lang,stageWidth<900)}
function frame(ts){
 loop=0;if(!active())return;
 const elapsed=last?(ts-last)/1000:1/60;last=ts;
 const dt=clamp(elapsed,0,.075),speed=(keys.has('ShiftLeft')?324:795)*dt;
 const dx=+(keys.has('ArrowRight')||keys.has('KeyD'))-+(keys.has('ArrowLeft')||keys.has('KeyA'));
 const dy=+(keys.has('ArrowDown')||keys.has('KeyS'))-+(keys.has('ArrowUp')||keys.has('KeyW'));
 if(dx||dy)game.point(game.cursor.x+dx*speed,game.cursor.y+dy*speed);
 const steps=Math.max(1,Math.ceil(dt/.019));
 for(let i=0;i<steps;i++){game.step(dt/steps);fx.advance(game,dt/steps)}
 sound.update(game.id,game.held);paint();
 if(elapsed<.25){seconds+=elapsed;frames++}
 if(frames>=72){
   if(seconds/frames>.023&&detail>.73&&surface.width>1000){detail-=.145;layout()}
   seconds=frames=0;
 }
 loop=requestAnimationFrame(frame);
}
function sync(){
 const run=active();last=0;
 if(!run){resetInput();if(loop)cancelAnimationFrame(loop);loop=0}
 sound.set(enabled,volume,!run);
 if(run){sound.update(game.id,false);if(!loop)loop=requestAnimationFrame(frame)}
}
function resize(){
 const prev=rotated;rotated=touch&&window.innerHeight>window.innerWidth;
 if(rotated&&menu.open){menu.close();menu.dataset.restore='1'}
 if(!rotated&&menu.dataset.restore){delete menu.dataset.restore;menu.showModal()}
 $('rotate').hidden=!rotated;$('stage').inert=rotated;
 layout();if(prev!==rotated)sync();
 if(playing&&!rotated&&!active())paint();
}
function fullscreen(){
 if(!touch||document.fullscreenElement)return;
 try{
   const p=document.documentElement.requestFullscreen?.();
   if(p)p.then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});
 }catch{}
}
function enter(id){
 if(!ready)return;
 sound.unlock();fullscreen();
 resetInput();if(menu.open)menu.close();
 $('hub').hidden=true;$('play').hidden=false;
 playing=true;game.start(id);fx.clear();frames=seconds=0;detail=1;
 layout();preferences();surface.focus({preventScroll:true});sync();
}
function openMenu(){
 if(rotated||menu.open)return;
 origin=playing?surface:$('prefs');menu.showModal();sync();preferences();$('close').focus();
}
function resume(){
 if(!menu.open)return;
 menu.close();sound.unlock();sync();(origin||surface).focus({preventScroll:true});
}
function home(){
 menu.close();resetInput();playing=false;$('play').hidden=true;$('hub').hidden=false;
 preferences();sync();cards[game.id]?.focus({preventScroll:true});
}
function change(){preferences();save();if(menu.open||!active())paint()}
$('prefs').onclick=$('options').onclick=openMenu;
$('close').onclick=$('resume').onclick=resume;
$('home').onclick=home;
menu.addEventListener('cancel',e=>{e.preventDefault();resume()});
menu.addEventListener('click',e=>{
 if(e.target!==menu)return;const b=menu.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)resume();
});
$('reset').onclick=()=>{game.score=0;change();$('resume').focus()};
$('sound').onclick=()=>{enabled=!enabled;if(enabled&&!volume)volume=.8;sound.unlock();change()};
$('vibe').onclick=()=>{haptics=vibration&&!haptics;change()};
$('volume').oninput=e=>{volume=Number(e.target.value)/100;enabled=volume>0;change()};
$('lang').onclick=()=>{lang=1-lang;change()};
Array.from($('languages').children).forEach((b,i)=>b.onclick=()=>{lang=i;change()});
Array.from($('effects').children).forEach((b,i)=>b.onclick=()=>{level=i;change()});
reduced.addEventListener?.('change',e=>{if(e.matches&&level===0){level=1;change()}});
function aim(e){
 const y=e.clientY-rect.top-(e.pointerType==='touch'?52:0);
 game.point((e.clientX-rect.left)*W/rect.width,y*H/rect.height);
}
surface.addEventListener('pointerdown',e=>{
 if(!active()||e.button!==0||pointer!==null||e.isPrimary===false)return;
 e.preventDefault();sound.unlock();surface.focus({preventScroll:true});
 pointer=e.pointerId;surface.setPointerCapture(pointer);aim(e);game.trigger(true);
});
surface.addEventListener('pointermove',e=>{
 if(!active()||pointer!==null&&pointer!==e.pointerId||pointer===null&&e.pointerType==='touch')return;
 if(pointer!==null&&e.pointerType==='mouse'&&!(e.buttons&1)){end(e);return}
 aim(e);
});
function end(e){
 if(e.pointerId!==pointer)return;pointer=null;game.trigger(keys.has('Space'));
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,end);
surface.addEventListener('contextmenu',e=>e.preventDefault());
const inputs=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyW','KeyA','KeyS','KeyD','ShiftLeft']);
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||rotated)return;
 if(e.code==='Escape'&&!e.repeat&&playing&&!menu.open){e.preventDefault();openMenu();return}
 if(!active()||!inputs.has(e.code)||e.target.tagName==='BUTTON')return;
 e.preventDefault();if(e.repeat)return;keys.add(e.code);
 if(e.code==='Space'){sound.unlock();game.trigger(true)}
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space'&&pointer===null)game.trigger(false)});
window.addEventListener('blur',()=>{inactive=true;sync()});
window.addEventListener('focus',()=>{inactive=document.hidden;sync()});
document.addEventListener('visibilitychange',()=>{inactive=document.hidden;sync()});
window.addEventListener('pageshow',()=>{inactive=document.hidden;resize();sync()});
window.addEventListener('pagehide',()=>{inactive=true;sync()});
window.addEventListener('resize',resize);
const asset=n=>window.ART?.[n]||'art/'+n+'.webp';
function fault(k){$('fault').hidden=false;$('fault').textContent=tr(k)}
for(let i=0;i<4;i++){
 const b=document.createElement('button'),q=document.createElement('button');
 b.className='card';b.disabled=true;b.style.setProperty('--tint',['#ffb25a','#e5e3ce','#69e0ca','#72d9ff'][i]);
 b.innerHTML='<img alt="" draggable="false"><span class="era"><b>0'+(i+1)+'</b><span class="badge"></span></span><span class="caption"><i></i><strong></strong><span class="weapon"></span></span>';
 b.querySelector('img').src=asset('card'+i);b.onclick=q.onclick=()=>enter(i);
 $('cards').append(b);$('quick').append(q);cards.push(b);quick.push(q);
}
preferences();resize();
async function init(){
 try{
   await Promise.all([...configs.map(p=>p.name),'windlass'].map(async name=>{
     const img=plates[name]=new Image();img.src=asset(name);await img.decode();
   }));
 }catch{fault('loadError');return}
 try{
   renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
   const gl=renderer.domElement;
   gl.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;fault('lost');sync()});
   gl.addEventListener('webglcontextrestored',()=>{lost=false;$('fault').hidden=true;sync()});
   world=makeWorld(renderer,plates);display=makeDisplay(surface,world,plates,fx);
 }catch(e){console.error(e);fault('fault');return}
 ready=true;cards.forEach(b=>b.disabled=false);resize();
}
init();
})();
