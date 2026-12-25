/* Lost Legion | standalone browser entry. The tactical clock only runs
   while the road is visible. Rebuild controls only on a change of screen. */
(function(){
'use strict';
const el=id=>document.getElementById(id);
const view=el('view'),battle=el('battle'),hud=el('hud'),keys=el('buttons'),pad=el('pad');
const portrait=matchMedia('(max-aspect-ratio:1/1)');
const pref='lost-legion:campaign:v1';
let prior={};
try{prior=JSON.parse(localStorage.getItem(pref))||{}}catch{}
const o={
 lang:['zh','en'].includes(prior.lang)?prior.lang:/^zh/i.test(navigator.language)?'zh':'en',
 saved:Number.isInteger(prior.saved)&&prior.saved>0&&prior.saved<6?prior.saved:1,
 volume:Number.isFinite(prior.volume)?Math.min(1,Math.max(0,prior.volume)):.8,
 muted:!!prior.muted,reduce:typeof prior.reduce==='boolean'?prior.reduce:matchMedia('(prefers-reduced-motion:reduce)').matches,
 assist:!!prior.assist,hover:'',clock:0,small:false,panel:null,canFull:!!document.fullscreenEnabled,full:false,ready:false
};
function save(){
 const {lang,saved,volume,muted,assist,reduce}=o;
 try{localStorage.setItem(pref,JSON.stringify({lang,saved,volume,muted,assist,reduce}))}catch{}
}
const snd=makeFoley(),game=new Legion.Campaign(onSignal),s=game.s;
let ui,renderer,world,stopped=false,dirty=true,resizeFrame=true,before=0,drawn=-1,hold=0;
let targets=[],focusTarget='',openedFrom='',layout='',announcement='',sceneScale=1,tally=0,slowFrames=0;
const lite=matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4;
const locale=()=>LatinRoad[o.lang],active=()=>s.phase!=='menu'&&s.phase!=='end';
function preferences(){
 document.documentElement.lang=o.lang==='zh'?'zh-Hant-TW':'en';
 document.title=locale().name+' · Jolly Chubby Studio';
 view.setAttribute('aria-label',locale().name);
 el('orient').textContent=o.lang==='zh'?'橫放裝置可放大戰場。':'Turn your device sideways for a wider view.';
 s.reduce=o.reduce;s.assist=o.assist;snd.mute(o.muted);snd.volume(o.volume);
}
function onSignal(name,state){
 snd.event(name,state);
 if(name==='march'&&state.level>o.saved){o.saved=state.level;save()}
 if(name==='impact'||name==='rout')hold=state.reduce?0:.055;
 if(name==='end')focusTarget='replay';
 dirty=true;
}
function readout(){
 const l=locale(),k=s.threat-1;
 if(o.panel==='manual')return [l.instruction,...l.hints,l.feints,l.guide].join('\n');
 if(o.panel==='settings')return l.settings+'  ·  '+l.volume+' '+Math.round(o.volume*100)+'%\n'+l.settingsTip;
 if(o.panel==='pause')return l.paused+'  ·  '+l.names[s.level-1];
 if(s.phase==='menu')return o.ready?l.story.join(o.lang==='zh'?'':' '):l.loading;
 if(s.phase==='end')return s.elapsed<1.67?l.endTitle:l.endLines.join('\n');
 if(s.phase==='rout')return l.rout+' · '+l.correct+' '+l.formations[k]+'\n'+l.again;
 if(s.phase==='impact')return l.acts[k];
 if(s.phase==='threat')return (s.shift?l.switch+' · ':'')+l.threats[k]+(s.level===1?' · '+l.hints[k]:'');
 return l.names[s.level-1]+' · '+l.wave+' '+s.wave+'/3'+(s.level===1?'\n'+l.instruction:'');
}
function syncButtons(items){
 const sig=[o.panel,o.lang,o.pad,portrait.matches?1:0,...items.map(b=>[b.id,b.label,b.x,b.y,b.w,b.h,b.disabled,b.pressed].join('|'))].join('/');
 if(sig!==layout){
  layout=sig;
  const list=portrait.matches?pad:keys,other=list===keys?pad:keys;
  other.replaceChildren();
  list.setAttribute('role',o.panel?'dialog':'group');
  list.setAttribute('aria-label',o.panel?locale()[o.panel]:locale().name);
  const nodes=new Map(Array.from(list.children,b=>[b.dataset.action,b]));
  items.forEach((b,i)=>{
   let node=nodes.get(b.id);
   if(!node){
    node=document.createElement('button');node.type='button';node.dataset.action=b.id;
    node.addEventListener('click',ev=>activate(b.id,ev.detail===0));
    node.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse'){o.hover=b.id;dirty=true}});
    node.addEventListener('pointerleave',()=>{o.hover='';dirty=true});
   }
   nodes.delete(b.id);
   node.disabled=!!b.disabled;
   let title=b.label;
   if(['reduce','assist','full'].includes(b.id)&&o.panel==='settings')title+=' · '+(b.pressed?locale().on:locale().off);
   node.setAttribute('aria-label',title);
   if(b.pressed===undefined)node.removeAttribute('aria-pressed');
   else node.setAttribute('aria-pressed',String(b.pressed));
   if(b.id.startsWith('stance'))node.setAttribute('aria-keyshortcuts',b.id.slice(-1));
   if(list===keys){
    Object.assign(node.style,{left:b.x/14.4+'%',top:b.y/8.1+'%',width:b.w/14.4+'%',height:b.h/8.1+'%'});
   }else node.textContent=title;
   if(list.children[i]!==node)list.insertBefore(node,list.children[i]||null);
  });
  for(const node of nodes.values())node.remove();
  if(o.pad&&!active()&&!focusTarget&&!list.contains(document.activeElement)){
   focusTarget=items.find(b=>['start','resume','replay','close'].includes(b.id))?.id||'';
  }
  if(focusTarget){
   const target=Array.from(list.children).find(b=>b.dataset.action===focusTarget);
   if(target){target.focus({preventScroll:true});focusTarget=''}
  }
 }
 const now=readout();
 if(now!==announcement){
  announcement=now;el('live').textContent=now;el('readout').textContent=now;
 }
}
function paint(){
 if(!ui||stopped)return;
 const items=targets=ui.draw(s,o);
 syncButtons(items);dirty=false;drawn=o.clock;
}
function adjust(){
 if(!renderer)return;
 const w=Math.max(320,Math.round(view.clientWidth)),ratio=Math.min(devicePixelRatio||1,2.5);
 const pixels=Math.min(lite?1152:1808,w*ratio)*sceneScale;
 const unit=Math.max(22,Math.round(pixels/16)),textUnit=Math.max(60,Math.round(Math.min(2560,w*ratio)/16));
 o.small=w<=920;
 if(hud.width!==16*textUnit){hud.width=16*textUnit;hud.height=9*textUnit}
 if(battle.width!==unit*16||battle.height!==unit*9)renderer.setSize(unit*16,unit*9,false);
 resizeFrame=true;dirty=true;
}
function panel(value,focus=''){
 o.panel=value;s.paused=!!value&&active();
 snd.pause(s.paused||document.hidden);
 before=0;focusTarget=focus;o.hover='';dirty=true;
}
function close(keyboard){
 const nested=o.panel!=='pause';
 if(nested&&active())panel('pause',keyboard?o.panel:'');
 else panel(null,keyboard?(active()?'pause':openedFrom):'');
}
function pause(keyboard=false){
 if(!o.panel&&active()){panel('pause',keyboard?'resume':'');paint()}
}
function activate(id,keyboard=false){
 if(stopped)return;
 if(!o.muted||id==='unmute'||id==='volumeUp'||id==='volumeDown')snd.unlock();
 if(id.startsWith('stance')){
  if(!o.panel&&game.order(Number(id.slice(-1)))&&o.pad)document.activeElement?.blur?.();
 }else switch(id){
  case 'start':case 'new':case 'replay':
   if(!o.ready||o.panel)break;
   hold=0;panel(null,keyboard?'stance1':'');game.start(id==='start'?o.saved:1);resizeFrame=true;break;
  case 'quit':
   hold=0;panel(null,keyboard?'start':'');game.phase('menu');snd.update(s);break;
  case 'pause':pause(keyboard);break;
  case 'manual':case 'settings':
   openedFrom=id;panel(id,keyboard?'close':'');break;
  case 'close':case 'resume':close(keyboard);break;
  case 'restart':hold=0;panel(null,keyboard?'stance1':'');game.restart();resizeFrame=true;break;
  case 'full':
   try{
    const task=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
    task?.catch(()=>{o.canFull=false;dirty=true});
   }catch{o.canFull=false}
   break;
  case 'mute':case 'unmute':
   o.muted=id==='mute';if(!o.muted&&!o.volume)o.volume=.5;
   if(keyboard&&!o.panel)focusTarget=o.muted?'unmute':'mute';
   preferences();save();break;
  case 'lang':case 'reduce':case 'assist':case 'volumeUp':case 'volumeDown':
   if(id==='lang')o.lang=o.lang==='en'?'zh':'en';
   else if(id.startsWith('volume')){
    o.volume=Math.min(10,Math.max(0,Math.round(o.volume*10)+(id==='volumeUp'?1:-1)))/10;o.muted=!o.volume;
   }else o[id]=!o[id];
   preferences();save();break;
 }
 paint();
}
function inputMode(yes,id=''){
 if(yes!==o.pad){o.pad=yes;o.hover='';dirty=true;document.body.classList.toggle('using-pad',yes)}
 if(id){o.hover=id;dirty=true}
}
const poll=makeController(()=>{
 const panel=portrait.matches?pad:keys;
 return {items:Array.from(panel.children).filter(b=>!b.disabled),playing:active(),panel:o.panel,current:document.activeElement?.dataset?.action};
},activate,inputMode,()=>{if(o.pad){inputMode(false);pause()}});
window.addEventListener('pointerdown',()=>inputMode(false));
// In portrait the larger, labelled controls live below the playfield.
// The matching symbols on the playfield still accept a direct tap.
keys.addEventListener('click',ev=>{
 if(!portrait.matches||ev.target!==keys)return;
 const area=keys.getBoundingClientRect();
 const x=(ev.clientX-area.left)*1440/area.width,y=(ev.clientY-area.top)*810/area.height;
 const item=targets.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
 if(item&&!item.disabled)activate(item.id);
});
window.addEventListener('keydown',ev=>{
 inputMode(false);
 if(stopped||ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing||ev.repeat)return;
 const k=ev.key;
 if(k==='Escape'||k==='Esc'){
  if(o.panel)activate('close',true);else if(active())pause(true);else return;
 }else if(/^[1-4]$/.test(k)&&active()&&!o.panel)activate('stance'+k);
 else if(k==='m'||k==='M')activate(o.muted?'unmute':'mute');
 else if(k==='Enter'&&ev.target.tagName!=='BUTTON'&&!o.panel&&s.phase==='menu')activate('start',true);
 else return;
 ev.preventDefault();
});
window.addEventListener('blur',()=>pause());
window.addEventListener('resize',adjust);
document.addEventListener('fullscreenchange',()=>{o.full=!!document.fullscreenElement;adjust()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)pause();
 snd.pause(document.hidden||s.paused);before=0;dirty=true;
});
function fail(error){
 stopped=true;snd.pause(true);console.error('Lost Legion',error);
 el('load').hidden=false;el('reload').hidden=false;
 el('message').textContent=o.lang==='zh'?'無法顯示戰場。請在支援 WebGL 2 的瀏覽器中開啟完整版 HTML。':'The battlefield could not load. Open the complete HTML in a browser with WebGL 2 enabled.';
}
el('reload').addEventListener('click',()=>location.reload());
battle.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fail('Graphics context lost')});
function tick(now){
 if(stopped)return;
 try{
  const gap=before?Math.max(0,(now-before)/1000):0;before=now;
  const dt=Math.min(.083,gap);
  if(!document.hidden){
   o.clock+=dt;poll();
   if(s.phase==='menu'){
    if(dirty||(!o.reduce&&!o.panel&&o.clock-drawn>.055))paint();
   }else{
    const frozen=s.paused||hold>0;
    if(!s.paused)hold=Math.max(0,hold-dt);
    if(!frozen){
     game.step(dt);snd.update(s);
     if(gap>0&&gap<.2){
      tally++;if(gap>.036)slowFrames++;
      if(tally>=90){
       if(slowFrames>58&&sceneScale>.68){sceneScale=Math.max(.67,sceneScale-.16);adjust()}
       tally=slowFrames=0;
      }
     }
    }
    if(!frozen||resizeFrame){
     if(frozen)s.dt=0;
     world.render(s);resizeFrame=false;
    }
    if(!frozen||dirty)paint();
   }
  }
  requestAnimationFrame(tick);
 }catch(e){fail(e)}
}
function picture(name){
 return new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Image failed: '+name));
  img.src=window.EMBED?.[name]||'assets/'+name+'.webp';
 });
}
async function launch(){
 preferences();
 const cover=await picture('cover');
 ui=makeUI(hud,cover);
 hud.width=1440;hud.height=810;
 o.small=view.clientWidth<=920;
 paint();el('load').hidden=true;
 const tex=window.LLtex={};
 await Promise.all(['sky','ground','moor','dusk','tower'].map(async name=>{
  const t=new THREE.Texture(await picture(name));t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;tex[name]=t;
 }));
 const gl=battle.getContext('webgl2',{alpha:false,antialias:!lite,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL 2 unavailable');
 renderer=new THREE.WebGLRenderer({canvas:battle,context:gl});
 adjust();tex.normal=soilNormal(tex.ground);
 world=makeWorld(renderer,tex,lite);
 world.render(s);o.ready=true;paint();requestAnimationFrame(tick);
}
launch().catch(fail);
})();
