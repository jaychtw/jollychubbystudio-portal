(function(){
'use strict';
const $=id=>document.getElementById(id),container=$('game'),screen=$('field'),hud=$('hud'),controls=$('controls'),name=$('name'),cover=$('load'),live=$('live');
const progress=cover.querySelector('progress');
const paths=window.EMBEDDED||Object.fromEntries(['Mag.glb','hill0.webp','hill1.webp','hill2.webp','hill3.webp','fleece.webp','trackPlants.webp','trackDirt.webp','trackSnow.webp'].map(p=>[p.split('.')[0],'assets/'+p]));
let storage;
try{storage=window.localStorage}catch{}
const zh=/^zh/i.test(navigator.language);
function fail(e){
 console.error(e);cover.hidden=false;progress.hidden=true;
 $('status').textContent=zh?'無法載入遊戲。請使用支援 WebGL 2 的瀏覽器重新開啟。':'Unable to load. Please reopen in a browser with WebGL 2.';
}
function decode(p){
 if(!p.startsWith('data:'))return fetch(p).then(r=>{if(!r.ok)throw Error('Missing Mag.glb');return r.arrayBuffer()});
 const bin=atob(p.slice(p.indexOf(',')+1)),arr=new Uint8Array(bin.length);
 for(let i=0;i<arr.length;i++)arr[i]=bin.charCodeAt(i);return arr.buffer
}
function texture(src){
 return new Promise((ok,err)=>{
  const img=new Image();img.onload=()=>{const t=new THREE.Texture(img);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;ok(t)};img.onerror=err;img.src=src
 })
}
async function boot(){
 const low=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4;
 const renderer=new THREE.WebGLRenderer({canvas:screen,antialias:!low,alpha:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 let loaded=0,files=Object.keys(paths).filter(k=>!k.startsWith('audio-')),assets={};
 await Promise.all(files.map(async k=>{assets[k]=await(k==='Mag'?decode(paths[k]):texture(paths[k]));progress.value=++loaded/(files.length+1)}));
 const world=makeWorld(renderer,assets.Mag,assets,low),audio=makeAudio(paths);
 let sim=makeGame({store:storage,field:world.field,signal,zh,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches});
 let g=sim.g,ui=makeUI(hud.getContext('2d'),sim,world),frameUI,oldSignature='',quality=1,slow=0,prev=0,focus='',lastDesc='';
 let key=new Set(),pointers=new Map(),stick={x:0,z:0};
 const held=id=>[...pointers.values()].some(p=>p.id===id);
 g.touch=matchMedia('(pointer:coarse)').matches;
 function clear(){key.clear();pointers.clear();stick={x:0,z:0};ui.stick(null);ui.hover('');focus='';ui.focus('');hud.style.cursor='default'}
 function prefs(){
  document.documentElement.lang=g.prefs.zh?'zh-Hant-TW':'en';audio.mute(g.prefs.mute);
  hud.setAttribute('aria-label',g.prefs.zh?'曼加利察豬。方向鍵移動，E 互動，空白鍵奔跑。':'Magnificent Mangalica. Arrows to walk, E to interact, Space to run.');
 }
 function signal(type,v){
  if(type==='state'||type==='panel'){
   clear();if(document.activeElement!==document.body)document.activeElement?.blur();
   if(type==='state')world.switchArea(g);
   audio.mode(g.panel?'pause':g.state==='finish'?'slide':g.state);
   oldSignature='';prev=0;
  }
  if(type==='prefs')prefs();
  if(type==='season'){world.switchArea(g);prev=0}
  if(type==='sfx')audio.sfx(v);
  if(type==='burst')world.burst(v,g)
 }
 function place(el,b){
  const {W,H}=frameUI;
  Object.assign(el.style,{left:100*b.x/W+'%',top:100*b.y/H+'%',width:100*b.w/W+'%',height:100*b.h/H+'%'})
 }
 function layout(){
  frameUI=ui.draw();
  let sig=frameUI.hits.map(b=>b.id+b.label).join('/')+g.prefs.zh+g.touch+hud.width+':'+hud.height+g.signed;
  if(sig!==oldSignature){
   oldSignature=sig;
   const restore=focus;
   controls.replaceChildren();name.hidden=!frameUI.hits.some(b=>b.id==='initials');
   const seen=new Set();
   for(let b of frameUI.hits){
    if(seen.has(b.id))continue;seen.add(b.id);
    if(b.id==='initials'){if(document.activeElement!==name)name.value=g.initials;place(name,b);name.setAttribute('aria-label',b.label);continue}
    const a=document.createElement('button');a.type='button';a.textContent=b.label;place(a,b);
    a.addEventListener('focus',()=>{focus=b.id;ui.focus(focus)});
    a.addEventListener('blur',()=>{focus='';ui.focus('')});
    a.addEventListener('click',()=>activate(b.id));controls.appendChild(a);
    if(restore===b.id)a.focus({preventScroll:true})
   }
  }
  const d=ui.description();if(d!==lastDesc){live.textContent=d;lastDesc=d}
 }
 function resize(){
  const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt(3500000/w/h)),p=Math.min(devicePixelRatio||1,Math.sqrt((low?940000:2060000)/w/h))*quality;
  hud.width=Math.round(w*d);hud.height=Math.round(h*d);
  renderer.setSize(Math.max(1,Math.round(w*p)),Math.max(1,Math.round(h*p)),false);
  world.resize(w/h);oldSignature='';prev=0
 }
 function activate(id){
  audio.unlock();
  if(id==='initials'){name.focus({preventScroll:true});name.select();return}
  if(id!=='mash'&&id!=='use'&&id!=='launch')audio.sfx('tap');
  sim.act(id);layout()
 }
 function coords(e){
  const r=hud.getBoundingClientRect(),x=(e.clientX-r.left)*frameUI.W/r.width,y=(e.clientY-r.top)*frameUI.H/r.height;
  const b=frameUI.hits.find(b=>x>=b.x&&y>=b.y&&x<b.x+b.w&&y<b.y+b.h);
  return {x,y,id:b?.id||''}
 }
 function joy(x,y){
  const {x:a,y:b,r}=g.stick,l=Math.max(r,Math.hypot(x-a,y-b));
  stick={x:(x-a)/l,z:(y-b)/l};if(Math.hypot(stick.x,stick.z)<.11)stick={x:0,z:0};ui.stick(stick)
 }
 hud.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.preventDefault();audio.unlock();
  const {x,y,id}=coords(e);
  if(document.activeElement!==document.body)document.activeElement?.blur();
  if(e.pointerType==='touch')g.touch=true;
  hud.setPointerCapture?.(e.pointerId);
  const p={x,y,id};pointers.set(e.pointerId,p);
  if(id){activate(id);return}
  if(g.panel)return;
  if(g.state==='run'){p.id='mash';sim.mash('Tap')}
  else if(g.state==='menu')p.id='orbit';
  else if(g.state==='prep'){
   if(g.stick&&(g.touch||frameUI.W<frameUI.H*1.16)&&Math.hypot(x-g.stick.x,y-g.stick.y)<g.stick.r*1.29){p.id='stick';joy(x,y)}
   else world.pick(x/frameUI.W,y/frameUI.H,sim)
  }
 });
 hud.addEventListener('pointermove',e=>{
  const {x,y,id}=coords(e),p=pointers.get(e.pointerId);
  if(p?.id==='orbit'){world.orbit((x-p.x)/frameUI.W);p.x=x;return}
  if(p?.id==='stick'){joy(x,y);return}
  if(e.pointerType!=='touch'){ui.hover(id);hud.style.cursor=id?'pointer':g.state==='menu'?'grab':'default'}
 });
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])hud.addEventListener(ev,e=>{
  if(pointers.get(e.pointerId)?.id==='stick'){stick={x:0,z:0};ui.stick(null)}pointers.delete(e.pointerId)
 });
 hud.addEventListener('contextmenu',e=>e.preventDefault());
 name.addEventListener('input',()=>{g.initials=name.value=name.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3)});
 name.addEventListener('focus',()=>{ui.focus('initials')});name.addEventListener('blur',()=>ui.focus(''));
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.code;
  if(k==='Tab')return;
  audio.unlock();
  if(e.target===name){
   if(k==='Enter'||k==='Escape'){name.blur();if(k==='Enter')activate('save');e.preventDefault()}return
  }
  if(focus&&(k==='Space'||k==='Enter')&&e.target.tagName==='BUTTON'){if(e.repeat)e.preventDefault();return}
  if(!/^(Space|Key[WASDEMPQ]|ShiftLeft|ShiftRight|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Escape|Enter)$/.test(k))return;
  e.preventDefault();if(e.repeat||key.has(k))return;key.add(k);
  if(k==='Escape'||k==='KeyP'){activate(g.panel?'back':'pause');return}
  if(k==='KeyM'){activate('mute');return}
  if(k==='KeyQ'&&g.state==='prep'&&(!g.panel||g.panel==='map')){activate(g.panel?'back':'map');return}
  if(g.panel)return;
  if(g.state==='menu'){
   const id=({ArrowLeft:'breed-',ArrowRight:'breed+',ArrowUp:'season-',ArrowDown:'season+',Enter:'start',Space:'start'})[k];if(id)activate(id)
  }else if(g.state==='prep'){
   if(k==='KeyE')activate('use');if(k==='Enter')activate('launch')
  }else if(g.state==='run'&&['Space','KeyA','KeyD'].includes(k))sim.mash(k);
  else if(g.state==='result'&&k==='Enter')activate(g.signed?'start':'save')
 });
 window.addEventListener('keyup',e=>key.delete(e.code));
 function suspend(){clear();sim.act('pause');audio.mode('pause');prev=0}
 window.addEventListener('blur',suspend);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else prev=0});
 window.addEventListener('focus',()=>{if(!g.panel)audio.mode(g.state)});
 window.addEventListener('resize',resize);
 screen.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();fail('WebGL context lost')});
 screen.addEventListener('webglcontextrestored',()=>{resize();cover.hidden=true});
 const pressed=(a,b)=>+(key.has(a)||key.has(b));
 function frame(now){
  try{
   const dt=prev?Math.min(.15,Math.max(0,(now-prev)/1000)):0;prev=now;
   if(!g.panel&&dt>.039&&dt<.14)slow++;else slow=Math.max(0,slow-.32);
   if(slow>50&&quality>.69){quality*=.82;slow=0;resize()}
   const state=g.state;
   sim.tick(dt,{x:stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),z:stick.z+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp'),rush:pressed('ShiftLeft','ShiftRight')||held('rush'),held:key.has('Space')||held('mash')});
   audio.update(dt,g.speed);world.animate(g,g.panel||state!==g.state?0:dt);world.draw();layout();
   if(!progress.hidden)cover.hidden=true;
   requestAnimationFrame(frame)
  }catch(e){fail(e)}
 }
 prefs();world.switchArea(g);world.animate(g,0);resize();layout();requestAnimationFrame(frame)
}
boot().catch(fail);
})();
