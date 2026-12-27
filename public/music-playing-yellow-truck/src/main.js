(() => {
'use strict';
const $=id=>document.getElementById(id);
const view=$('road'),hud=$('hud'),buttons=$('controls'),live=$('status'),splash=$('splash');
const load=(k,def)=>{try{const v=localStorage.getItem('mpyt.1.'+k);return v===null?def:JSON.parse(v)}catch{return def}};
const save=(k,v)=>{try{localStorage.setItem('mpyt.1.'+k,JSON.stringify(v))}catch{}};
const {tr}=L10n;
function localizePage(){
 document.documentElement.lang=L10n.lang;
 document.title=tr('title')+(L10n.tw?' | Music Playing Yellow Trucks':'');
 $('description').setAttribute('content',tr('description'));
 $('game').setAttribute('aria-label',tr('title'));
 hud.setAttribute('aria-label',tr('view'));
 buttons.setAttribute('aria-label',tr('controls'));
 $('instructions').textContent=tr('instructions');
 const title=$('loading-title'),note=$('loading-note');
 if(title)title.innerHTML=L10n.tw?'<span>Music Playing Yellow Trucks</span><br>'+tr('title'):'<span>Music Playing</span><br>Yellow Trucks';
 if(note)note.textContent=tr('loading');
}
L10n.set(load('lang','zh-TW'));localizePage();
const g={
 mode:'garage',id:2,m:0,muted:load('muted',false)===true,mirror:load('mirror',true)!==false,
 low:load('low',false)===true,unlocked:load('recycler',false)===true,best:Number(load('best',0))||0,
 reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,touch:matchMedia('(pointer:coarse)').matches,
 race:null,arrival:null,count:0,finishTime:0,record:false,t:0,rotate:0,focus:'',hover:'',down:[],toast:'',ttl:0
};
let dir,road,renderer,paint,c,pausedFrom='race',last=0,accum=0,width=1,height=1,run=0,fire=false,horn=false,buttonsKey='',dirty=true,lastScene=-100,crashed=false;
const active=new Set(),fingers=new Map(),els=new Map(),rig=new Set(['gas','brake','left','right','boost','horn','drift']);
const input={gas:false,brake:false,drift:false,steer:0,fire:false,horn:false};
const ok=()=>g.mode==='race'||g.mode==='count';
const audio=audioGame;audio.setMuted(g.muted);
function resize(){
 width=window.innerWidth||1280;height=window.innerHeight||720;
 const density=Math.min(devicePixelRatio||1,Math.sqrt(3000000/(width*height)),2);
 const resolution=Math.min(g.low?1:1.6,devicePixelRatio||1,Math.sqrt((g.low?810000:2170000)/(width*height)));
 renderer.setPixelRatio(resolution);renderer.setSize(width,height,false);
 hud.width=Math.round(width*density);hud.height=Math.round(height*density);
 c.setTransform(hud.width/width,0,0,hud.height/height,0,0);buttonsKey='';dirty=true;
}
function say(message){live.textContent=message}
function flash(message,seconds=1.23){g.toast=message;g.ttl=seconds;say(L10n.notice(message))}
function toggleSound(){
 g.muted=!g.muted;audio.setMuted(g.muted);save('muted',g.muted);if(!g.muted)audio.sfx('select');say(tr(g.muted?'off':'on'))
}
function resetInput(){active.clear();fingers.clear();g.down=[];fire=horn=false;input.gas=false}
function change(mode){
 g.mode=mode;g.hover=g.focus='';g.toast='';g.ttl=0;buttonsKey='';dirty=true;resetInput();last=0;
}
function pause(){
 if(!ok())return;
 pausedFrom=g.mode;change('pause');audio.update(0,{active:false});say(tr('pausedCue'))
}
function event(e){
 const {a,name,txt}=e;
 if(a.idx)return;
 if(name==='crash'||name==='jam'||name==='pop')dir.shake();
 if(name==='lap'||name==='shortcut'||name==='bonus')audio.sfx('select');
 else if(name!=='finish')audio.sfx(name);
 if(txt)flash(txt,name==='granny'?1.8:1.13)
}
function start(){
 audio.stopPreview();audio.update(0,{active:false});
 g.race=new Race(road,g.id,g.m,event,run++);g.count=3;g.arrival=null;g.finishTime=0;accum=0;
 change('count');audio.sfx('count');say(tr('startCue'))
}
function act(id){
 audio.unlock();
 if(id==='lang'){
  L10n.set(L10n.tw?'en':'zh-TW');save('lang',L10n.lang);localizePage();
  buttonsKey='';dirty=true;say(tr('selected'));return
 }
 if(id==='sound'){toggleSound();buttonsKey='';return}
 if(id==='start'||id==='retry'){start();return}
 if(id==='pause'){pause();return}
 audio.sfx('select');
 if(id==='garage'){g.race=null;g.finishTime=0;g.arrival=null;g.rotate=0;change('garage');say(tr('choose'));return}
 if(id==='guide'){change('guide');return}
 if(id==='back'){change(g.race?'pause':'garage');return}
 if(id==='resume'){change(pausedFrom);say(tr('resumed'));return}
 if(id==='mirror'){g.mirror=!g.mirror;save('mirror',g.mirror);buttonsKey='';dirty=true;return}
 if(id==='quality'){g.low=!g.low;save('low',g.low);resize();return}
 if(g.mode!=='garage')return;
 if(id.startsWith('truck')){
   let i=Number(id[5]);if(i===6&&!g.unlocked){flash('unlockHint',2.6);return}
   g.id=i;g.rotate=0;g.toast='';const model=L10n.driver(i);say(model.name+(L10n.tw?'。':'. ')+model.desc);
 }else if(id.startsWith('song')){
   g.m=Number(id[4]);audio.preview(g.m);say(L10n.tune(g.m))
 }
 dirty=true;
}
function done(){
 let a=g.race.me;
 g.arrival=g.unlocked?null:{};
 g.record=!g.best||a.time<g.best;if(g.record){g.best=a.time;save('best',a.time)}
 if(!g.unlocked){g.unlocked=true;save('recycler',true)}
 change('finish');g.finishTime=.001;
 audio.update(0,{active:false});audio.sfx('finish');say(tr('placed',g.race.order.indexOf(a)+1))
}
function unlockAndTap(id,pointer,el){
 audio.unlock();
 if(id==='boost')fire=true;if(id==='horn')horn=true;
 fingers.set(pointer,id);g.down=[...fingers.values()];
 if(el&&el.setPointerCapture)try{el.setPointerCapture(pointer)}catch{}
}
function release(e){
 fingers.delete(e.pointerId);g.down=[...fingers.values()];
 if(drag?.id===e.pointerId)drag=null
}
let drag=null;
function sync(zones){
 const key=L10n.lang+g.id+g.m+g.mode+zones.map(o=>o.id+o.label).join('/')+g.muted;
 if(key===buttonsKey)return;
 buttonsKey=key;
 let need=new Set(zones.map(o=>o.id));
 for(let [id,b] of els)if(!need.has(id)){b.remove();els.delete(id)}
 for(let z of zones){
   let {id}=z,b=els.get(id);
   if(!b){
    b=document.createElement('button');b.type='button';b.dataset.key=id;b.tabIndex=rig.has(id)?-1:0;
    els.set(id,b);buttons.appendChild(b);
    b.onpointerenter=e=>{if(e.pointerType==='mouse')g.hover=id};
    b.onpointerleave=()=>{if(g.hover===id)g.hover=''};
    b.onfocus=()=>{if(b.matches(':focus-visible'))g.focus=id};
    b.onblur=()=>{if(g.focus===id)g.focus=''};
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      if(rig.has(id)){e.preventDefault();unlockAndTap(id,e.pointerId,b)}
    };
    b.onclick=e=>{if(!rig.has(id)&&e.button===0)act(id)};
   }
   b.setAttribute('aria-label',z.label);
   if(id==='lang')b.lang=L10n.tw?'en':'zh-TW';
   if(id.startsWith('song')||id.startsWith('truck'))b.setAttribute('aria-pressed',String(id==='song'+g.m||id==='truck'+g.id));
   Object.assign(b.style,{left:z.x+'px',top:z.y+'px',width:z.w+'px',height:z.h+'px'})
 }
}
function handlers(){
 window.addEventListener('resize',resize);
 window.addEventListener('blur',()=>{resetInput();pause()});
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){resetInput();pause()}});
 window.addEventListener('contextmenu',e=>e.preventDefault());
 window.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'&&!g.touch){g.touch=true;buttonsKey=''}
   if(e.button===2&&ok()){e.preventDefault();audio.unlock();fire=true;return}
   if(g.mode==='garage'&&e.target===hud&&e.button===0)drag={id:e.pointerId,x:e.clientX}
 });
 window.addEventListener('pointermove',e=>{
   if(drag&&e.pointerId===drag.id&&g.mode==='garage'){
    g.rotate+=(e.clientX-drag.x)*.011;drag.x=e.clientX;dirty=true
   }
 });
 for(let key of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(key,release);
 window.addEventListener('keydown',e=>{
   const key=e.code,esc=key==='Escape';
   if(e.altKey||e.metaKey||e.ctrlKey)return;
   if((key==='Enter'||key==='Space')&&e.target.tagName==='BUTTON'&&(!ok()||key==='Enter'))return;
   if(key==='Tab')return;
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','Escape','ShiftLeft','ShiftRight'].includes(key))e.preventDefault();
   if(e.repeat)return;
   if(key==='KeyL'){act('lang');return}
   if(key==='KeyM'){act('sound');return}
   if(esc&&g.mode==='guide'){act('back');return}
   if(g.mode==='pause'&&(esc||key==='KeyP'||key==='Enter')){act('resume');return}
   if(g.mode==='results'&&key==='Enter'){act('retry');return}
   if(g.mode==='garage'){
    if(key==='ArrowLeft'||key==='ArrowRight'){
     let n=g.unlocked?7:6;act('truck'+((g.id+(key==='ArrowLeft'?-1:1)+n)%n));return
    }
    if(key==='ArrowUp'||key==='ArrowDown'){act('song'+(1-g.m));return}
    if(key==='Enter'){act('start');return}
    if(key==='KeyH'){act('guide');return}
   }
   if(!ok())return;
   if(esc||key==='KeyP'){pause();return}
   if(key==='KeyR'){act('mirror');return}
   if(key==='KeyE')fire=true;if(key==='Space')horn=true;
   active.add(key)
 });
 window.addEventListener('keyup',e=>active.delete(e.code));
}
function press(a,b,id){return active.has(a)||active.has(b)||g.down.includes(id)}
function play(dt){
 if(g.mode==='count'){
  const before=Math.ceil(g.count);g.count=Math.max(0,g.count-dt);
  if(g.count<=0){g.mode='race';audio.sfx('go');say(tr('go'))}
  else if(Math.ceil(g.count)!==before)audio.sfx('count')
 }
 if(g.mode==='race'){
  input.gas=press('ArrowUp','KeyW','gas');input.brake=press('ArrowDown','KeyS','brake');
  input.drift=press('ShiftLeft','ShiftRight','drift');
  input.steer=Number(press('ArrowRight','KeyD','right'))-Number(press('ArrowLeft','KeyA','left'));
  accum+=dt;
  const frame=1/60;
  while(accum>=frame){
   const a=g.race.me,waiting=a.waiting;
   input.fire=fire&&!waiting;input.horn=horn&&!waiting;fire=horn=false;
   g.race.step(frame,input);accum-=frame;
   if(a.waiting!==waiting&&a.pit>=0){
    say(a.waiting?tr('queue',a.waiting+1)+'  '+tr('exitQueue'):tr(a.nitro+.0001>=a.max?'full':'filling'))
   }
   if(a.done){done();break}
  }
 }else if(g.mode==='finish'){
  let prev=g.finishTime;g.finishTime+=dt;
  if(g.arrival&&prev<2&&g.finishTime>=2){audio.sfx('unlock');say(tr('unlockCue'))}
  if(g.finishTime>(g.arrival?4.85:2.3))change('results')
 }
 let a=g.race?.me;
 audio.update(dt,g.mode==='race'?{active:true,melody:g.m,speed:a.v,tempo:a.tempo,pit:a.pit>=0,crank:a.crank>0,spin:a.spin>0||a.spring>0,gas:input.gas,drift:a.drift}:{active:false})
}
function frame(now){
 if(crashed)return;
 try{
  const dt=last===0?0:Math.min(.099,Math.max(0,(now-last)/1000));last=now;
  g.t+=dt;
  if(g.ttl>0&&(g.ttl-=dt)<=0)g.toast='';
  play(dt);
  const mist=!!(g.race?.me.blind>0&&g.mode==='race');
  if(mist!==g.mist){view.style.filter=mist?'blur(2.4px)':'none';g.mist=mist}
  if(dirty||ok()||g.mode==='finish'||g.mode==='garage'&&!g.reduced&&now-lastScene>33){
   dir.draw(g,g.mode==='garage'?Math.min(.12,(now-lastScene)*.001):g.mode==='pause'||g.mode==='guide'||g.mode==='results'?0:dt,width,height);
   dirty=false;lastScene=now;
  }
  c.clearRect(0,0,width,height);sync(paint(g,dir,width,height));
  requestAnimationFrame(frame)
 }catch(err){fail(err)}
}
function fail(err){
 crashed=true;console.error(err);audio.setMuted(true);
 splash.hidden=false;splash.innerHTML='<h1>'+tr('interrupted')+'</h1><p>'+tr('webgl')+'</p><button>'+tr('reload')+'</button>';
 splash.querySelector('button').onclick=()=>location.reload()
}
async function launch(){
 try{
  if(document.fonts)await Promise.all([document.fonts.load('800 48px Barlow'),document.fonts.load('700 48px ConvoyTC','音樂')].map(p=>p.catch(()=>{})));
  renderer=new THREE.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance'});
  c=hud.getContext('2d');resize();
  view.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();splash.hidden=false;splash.textContent=tr('restoring')});
  view.addEventListener('webglcontextrestored',()=>{splash.hidden=true;dirty=true});
  road=makeRoad();dir=makeDirector(renderer,road);
  paint=drawInterface(c,dir.icons());handlers();splash.hidden=true;requestAnimationFrame(frame)
 }catch(e){fail(e)}
}
launch()
})();
