(() => {
'use strict';
const el=id=>document.getElementById(id);
const stage=el('stage'),frame=el('frame'),controls=el('actions'),ctx=stage.getContext('2d',{alpha:false});
const a=new AmeiApp(ameiSound,/^zh/i.test(navigator.language)?1:0,matchMedia('(prefers-reduced-motion: reduce)').matches);
const make=(w,h)=>{let cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv};
const obj={art:{},cache:new Map(),make,focus:'',hover:'',down:new Set(),touch:matchMedia('(pointer:coarse)').matches,fullscreen:!!document.fullscreenEnabled};
const urls=/* ART */null;
const keys=new Set(),pointers=new Map(),nodes=new Map();
let last=0,acc=0,dirty=true,prevText,ready=false;
const step=1/120;
function resize(){
 const sw=window.innerWidth,sh=window.innerHeight;
 const w=Math.min(sw,sh*2.28),h=Math.min(sh,sw*2.4),asp=w/h;
 frame.style.width=w+'px';frame.style.height=h+'px';
 obj.W=asp>=1?Math.max(902,720*asp):680;obj.H=obj.W/asp;
 obj.u=asp>=1?Math.max(1,Math.min(1.34,552/h)):1.26;
 const d=Math.min(devicePixelRatio||1,Math.max(1,2220/w),2.5);
 stage.width=Math.round(w*d);stage.height=Math.round(h*d);dirty=true
}
function reset(){pointers.clear();keys.clear();obj.down.clear();obj.hover='';dirty=true}
function action(id){
 dirty=true;
 if(id==='full'){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>{});return}
 let before=a.overlay||a.dialog||a.mode;a.action(id);
 if(before!==(a.overlay||a.dialog||a.mode))reset()
}
function sync(buttons){
 const active=new Set(buttons.map(b=>b.id));
 for(let [id,btn] of nodes)if(!active.has(id)){btn.remove();nodes.delete(id);if(obj.focus===id)obj.focus=''}
 for(let b of buttons){
  let btn=nodes.get(b.id);
  if(!btn){
   btn=document.createElement('button');btn.type='button';btn.dataset.id=b.id;btn.addEventListener('click',ev=>{if(ev.detail===0)action(b.id)});
   btn.addEventListener('focus',()=>{if(btn.matches(':focus-visible'))obj.focus=b.id;dirty=true});
   btn.addEventListener('blur',()=>{obj.focus='';dirty=true});
   controls.appendChild(btn);nodes.set(b.id,btn)
  }
  if(btn.getAttribute('aria-label')!==b.name)btn.setAttribute('aria-label',b.name);
  let css='left:'+100*b.x/obj.W+'%;top:'+100*b.y/obj.H+'%;width:'+100*b.w/obj.W+'%;height:'+100*b.h/obj.H+'%';
  if(btn._pos!==css){btn.style.cssText=css;btn._pos=css}
 }
 if(a.text!==prevText){prevText=a.text;el('live').textContent=prevText}
 const lang=a.lang?'zh-TW':'en';
 if(document.documentElement.lang!==lang){document.documentElement.lang=lang;controls.setAttribute('aria-label',a.lang?'操作':'Controls')}
}
function draw(){
 ctx.setTransform(stage.width/obj.W,0,0,stage.height/obj.H,0,0);
 obj.clock=a.clock;obj.reduce=a.reduce;
 ctx.save();let buttons=paintAmei(ctx,a,obj);ctx.restore();sync(buttons);dirty=false
}
function at(e){
 const b=frame.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*obj.W,y=(e.clientY-b.top)/b.height*obj.H;
 return obj.buttons?.find(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h)?.id||''
}
function direction(){
 const held=id=>obj.down.has(id);
 return +(keys.has('ArrowRight')||keys.has('KeyD')||held('right'))-+(keys.has('ArrowLeft')||keys.has('KeyA')||held('left'))
}
function loop(now){
 let dt=Math.min(.1,(now-(last||now))/1000);last=now;
 if(!document.hidden){
  acc+=dt;
  let mode=a.mode;
  while(acc>=step){
   a.tick(step,direction());acc-=step
  }
  if(mode!==a.mode){reset();dirty=true}
  if(dirty||(!a.overlay&&a.mode!=='cover'&&a.mode!=='credits'))draw()
 }
 requestAnimationFrame(loop)
}
function down(e){
 if(!ready||e.button>0)return;
 if(e.pointerType==='touch'&&!obj.touch){obj.touch=true;draw()}
 e.preventDefault();obj.focus='';document.activeElement?.blur?.();
 const id=at(e)||(!a.overlay&&a.dialog?'act':'');
 if(!id)return;
 frame.setPointerCapture?.(e.pointerId);
 pointers.set(e.pointerId,id);obj.down.add(id);dirty=true;
 if(['left','right','jump','hand','act','stitch'].includes(id))action(id)
}
function up(e){
 const id=pointers.get(e.pointerId);pointers.delete(e.pointerId);
 if(id){obj.down.delete(id);dirty=true}
 if(e.type==='pointerup'&&id===at(e)&&!['left','right','jump','hand','act','stitch'].includes(id))action(id)
}
frame.addEventListener('pointerdown',down);
for(let ev of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(ev,up);
frame.addEventListener('pointermove',e=>{
 let next=at(e),held=pointers.get(e.pointerId);
 if(held==='left'||held==='right'){
  if(next==='left'||next==='right'){obj.down.delete(held);obj.down.add(next);pointers.set(e.pointerId,next)}
 }else if(e.pointerType==='mouse'&&next!==obj.hover){obj.hover=next;dirty=true}
});
frame.addEventListener('pointerleave',()=>{obj.hover='';dirty=true});
frame.addEventListener('contextmenu',e=>e.preventDefault());
const map={Enter:'act',KeyE:'act',Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyH:'hint',Escape:'pause',KeyP:'pause',KeyM:'sound',KeyL:'lang',KeyF:'full'};
addEventListener('keydown',e=>{
 if(!ready||e.altKey||e.metaKey||e.ctrlKey)return;
 const k=e.code;
 if(k==='Tab')return;
 if(['Enter','Space'].includes(k)&&document.activeElement?.tagName==='BUTTON'&&obj.focus)return;
 if(['ArrowRight','ArrowLeft','KeyA','KeyD'].includes(k)){e.preventDefault();keys.add(k);obj.focus='';return}
 let id=map[k];if(!id)return;
 e.preventDefault();if(e.repeat)return;
 if(['act','jump'].includes(id)){
  if(a.overlay)id='close';else if(a.mode==='cover')id='begin';else if(a.mode==='credits')id='title'
 }
 if(id==='hint'&&(a.overlay||a.mode==='cover'))id=a.overlay==='help'?'close':'help';
 action(id)
});
addEventListener('keyup',e=>keys.delete(e.code));
function loseFocus(){
 reset();if(!a.overlay&&['play','sew'].includes(a.mode))action('pause');
 ameiSound.suspend(true)
}
addEventListener('blur',loseFocus);
addEventListener('focus',()=>{last=0;if(!a.overlay&&a.mode!=='cover')ameiSound.suspend(false)});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)loseFocus();else {last=0;if(!a.overlay&&a.mode!=='cover')ameiSound.suspend(false)}
});
addEventListener('resize',resize);
resize();
Promise.all(['cover','ama','memory',...HouseStory.rooms.map(r=>r[0])].map(name=>new Promise((ok,bad)=>{
 const im=new Image();im.onload=()=>{obj.art[name]=im;ok()};im.onerror=()=>bad(Error(name));im.src=urls?.[name]||'art/'+name+'.webp';
}))).then(()=>{
 ready=true;draw();el('loading').remove();requestAnimationFrame(loop)
}).catch(e=>{el('loading').textContent='Unable to load · 無法載入 '+e.message;console.error(e)});
})();
