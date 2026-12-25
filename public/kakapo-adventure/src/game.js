/* Browser host. UI, accessibility preferences and input stay independent of the physics clock. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),all=sel=>[...document.querySelectorAll(sel)];
const strings={
 field:['Field Guide','野外圖鑑'],young:['Kapo','卡波'],mother:['Mama','媽媽'],brook:['Creek','溪流'],
 hero:['Portrait','肖像'],front:['Front','正面'],side:['Side','側面'],rear:['Back','背面'],spread:['Wings','展翅'],
 turn:['Drag to rotate','拖曳旋轉'],
 start:['Begin journey','踏上旅程'],quick:['Rush home only','直接趕回家'],guide:['How to play','遊戲說明'],skip:['Skip  ›','略過  ›'],pause:['Pause','暫停'],resume:['Resume','繼續遊戲'],paused:['Paused','遊戲暫停'],restart:['Restart','重新開始'],menu:['Main menu','主選單'],back:['Close','關閉'],lang:['切換為繁體中文','Switch to English'],mute:['Mute','靜音'],unmute:['Enable sound','開啟音效'],full:['Full screen','全螢幕'],sound:['Volume','音量'],motion:['Reduce motion','減少動態效果'],rotate:['Turn your device sideways for a wider view.','將裝置轉為橫向，視野更寬廣。'],
 left:['Steer left','向左'],right:['Steer right','向右'],peck:['Peck','啄擊'],hop:['Hop / glide','跳躍／滑翔'],caught:['Caught','被抓到了'],again:['Back to the last checkpoint','回到上一個檢查點'],home:['Home at last','終於回家了'],loading:['Preparing the trail…','正在準備林間小徑…'],error:['3D unavailable. Open the downloaded game in a WebGL 2 browser.','無法啟動 3D。請用支援 WebGL 2 的瀏覽器開啟下載的遊戲。'],replay:['Race again','再跑一次'],
 key:['Arrows  /  WASD','方向鍵／WASD'],keyT:['◀  ▶','◀  ▶'],walk:['Rock with two bumps, alternating sides. Steer toward the cord, then the tyre. Kapo moves forward on his own.','配合兩次顛簸，左右交替搖動籠子。先靠近繩鉤，再走向輪胎。卡波會自動向前走。'],action:['Peck the yellow hook three times. Hop onto the tyre, climb to the latch, then stomp it open.','啄黃色繩鉤三次，跳上輪胎，再爬上門閂，最後用力踩下。'],flight:['Tap to hop. Aim for a striped ramp and hold to glide. Release just before landing for a burst of speed.','輕按跳躍。對準有條紋的斜坡，按住滑翔。落地前放開可短暫加速。'],pursuit:['Each berry saves half a second. Collect three or glide to shake off the van. One more stumble under the spotlight sends you back.','每顆果實可減半秒。集滿三顆或滑翔就能甩開貨車。被探照燈鎖定後再跌倒，就會回到檢查點。'],trail:['Rimu berries','紐西蘭陸均松果實'],space:['Space','空白鍵'],level:['Level','關卡'],van:['Escape','逃出貨車'],run:['Rush home','趕回家'],rock:['Rock the cage','搖動籠子'],ready:['Hold now','現在按住'],wait:['Hold one side as the bar fills','進度條快滿時，按住其中一側'],switch:['Next bump · hold the other side','下次顛簸時，按住另一側'],timing:['Time it with the bump','抓準顛簸的時機'],reverse:['Try the other side','換另一側試試'],cord:['Reach the yellow hook','靠近黃色繩鉤'],closer:['Move closer to the hook','再靠近繩鉤一點'],tyreNear:['Move closer to the tyre','再靠近輪胎一點'],tyre:['Hop onto the tyre','跳上輪胎'],tyreGo:['Reach the spare tyre','靠近備用輪胎'],climb:['Climb onto the latch','爬上門閂'],stomp:['Stomp the latch','踩下門閂'],hold:['Hold','按住'],glide:['Glide','滑翔'],airTip:['Release just before landing','落地前放開'],logging:['Logging road','林間運材道'],creek:['Misty creek','薄霧溪谷'],ridge:['Sanctuary ridge','保護區山脊'],rush:['Berry rush','果實衝刺'],burst:['Landing burst','落地加速'],danger:['Spotlight locked · glide to escape','探照燈鎖定了你，快滑翔脫逃'],nearVan:['The van is closing in','貨車追上來了'],clearFence:['Line up with the ramp and hold glide','對準斜坡，按住滑翔'],stay:['Stay on the planks','沿著木橋前進'],gold:['Gold feather','金羽毛'],silver:['Silver feather','銀羽毛'],bronze:['Bronze feather','銅羽毛'],pb:['Personal best','個人最佳'],first:['New best','新紀錄'],berry:['Berries','果實'],rescue:['Recaptures','被捕次數'],runOnly:['Rush home','趕回家'],total:['Full journey','完整旅程'],aim:['Aim for the ramp','對準斜坡'],saved:['Saved time','減少時間'],gain:['Berry rush meter','果實衝刺進度'],next:['Checkpoint','檢查點']
};
const key='jc.kakapo.v1';let saved={};try{let v=JSON.parse(localStorage.getItem(key));if(v&&typeof v==='object'&&!Array.isArray(v))saved=v}catch{}
let lang=saved.lang===1?1:0,vol=Number.isFinite(saved.vol)?KapoGame.clamp(saved.vol):.75,quiet=saved.mute===true;
let reduce=saved.reduce??matchMedia('(prefers-reduced-motion: reduce)').matches;
let controller=false,axis=0,lastPad={},pointer=false,touch=matchMedia('(pointer:coarse)').matches,active=false,paused=false,ready=false,world=null,r=null,dialog=false,oldFocus=null;
const sound=makeFoley(),tr=k=>strings[k]?.[lang]??k;
const game=new KapoGame.Journey(onEvent);
function save(){Object.assign(saved,{lang,vol,mute:quiet,reduce});try{localStorage.setItem(key,JSON.stringify(saved))}catch{}}
function visible(id,v){$(id).hidden=!v}
function txt(id,text){if($(id).textContent!==text)$(id).textContent=text}
function time(seconds){
 const tenths=Math.floor(Math.max(0,seconds)*10+1e-6);
 return String(Math.floor(tenths/600)).padStart(2,'0')+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+tenths%10
}
function volume(){
 sound.volume(quiet?0:vol);$('volume').value=quiet?0:Math.round(vol*100);
 $('audio').querySelector('use').setAttribute('href',quiet||vol===0?'#i-mute':'#i-sound');
 $('audio').setAttribute('aria-label',tr(quiet||vol===0?'unmute':'mute'))
}
function language(){
 document.documentElement.lang=lang?'zh-Hant-TW':'en';txt('language',lang?'EN':'繁中');
 for(const el of all('[data-l]'))el.textContent=tr(el.dataset.l);
 for(const el of all('[data-a]'))el.setAttribute('aria-label',tr(el.dataset.a));
 $('stage').classList.toggle('reduce',!!reduce);$('reduced').checked=!!reduce;
 $('stage').classList.toggle('touch',touch);
 txt('caption',tr(paused?'paused':'guide'));txt('resume',tr(paused?'resume':'back'));
 volume();txt('status',tr(failed?'error':'loading'));
 $('instructions').innerHTML=[[controller?'◀   ▶':tr(touch?'keyT':'key'),'walk'],[controller?'△ / Y':touch?'△':'E','action'],[controller?'× / A':touch?'↑':tr('space'),'flight'],[tr('trail'),'pursuit']].map(([a,b])=>'<div><b>'+a+'</b><p>'+tr(b)+'</p></div>').join('');
 if(active){hud(game.s);if(game.s.phase==='result')score(game.s)}
}
function onEvent(id,arg){
 const s=game.s;
 if(id==='phase'){
  if(arg==='leap'){saved.unlock=true;save()}
  if(arg==='result'){
   let k=s.quick?'rushBest':'fullBest';
   if(!Number.isFinite(saved[k])||saved[k]<=0||saved[k]>s.clock){s.best=true;saved[k]=s.clock;save()}
  }
 }
 if(!reduce&&['land','berry','burst','crash','lift'].includes(id)&&s.phase==='run')world?.trail.puff(s.x,s.y+.03,id==='berry'?6:18);
 sound.play(id,arg)
}
let quality=1,frames=0,total=0;
function resize(){
 if(!r)return;
 const w=Math.max(1,$('stage').clientWidth);
 const px=Math.min(touch?1430:2048,w*Math.min(devicePixelRatio||1,1.72))*quality;
 r.setSize(Math.floor(px),Math.floor(px*9/16),false)
}
function assess(dt){
 if(!active||paused||dt<.001||dt>.2||!['van','run'].includes(game.s.phase))return;
 total+=dt;frames++;if(frames<95)return;
 if(total/frames>.032&&quality>.64){quality=Math.max(.61,quality-.16);resize()}
 frames=total=0
}
const held=new Map(),edges={};
let field=null,inspecting=false,dragId=null,dragX=0;
const plates=[0,1,2].map(n=>$('plate'+n)),poses=[0,1,2,3,4].map(n=>$('pose'+n));
function tagField(){
  plates.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===field.index)));
  poses.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===field.pose)));
  for(const id of ['angles','turnHint','turntable'])visible(id,field.index!==2);
}
function switchField(i){
  if(!inspecting)return;
  dragId=null;
  if(field.index!==i)field.select(i);
  tagField();
}
function turnField(i){
  if(!inspecting||field.index===2)return;
  field.turn(i);tagField()
}
function leaveField(){
  if(!inspecting)return;
  silence();dragId=null;inspecting=false;field.release();
  visible('field',false);visible('title',true);visible('tools',true);
  focus($('fieldOpen'));last=performance.now()
}
$('fieldOpen').onclick=()=>{
  if(!ready||active||dialog)return;
  silence();field??=makeFieldGuide(world,r);inspecting=true;
  visible('title',false);visible('tools',false);visible('field',true);
  switchField(0);focus(plates[0]);last=performance.now()
};
$('fieldClose').onclick=leaveField;
plates.forEach((b,i)=>b.onclick=()=>switchField(i));
poses.forEach((b,i)=>b.onclick=()=>turnField(i));
const turntable=$('turntable');
turntable.onpointerdown=e=>{
  if(dragId!==null)return;
  turntable.setPointerCapture(e.pointerId);dragId=e.pointerId;dragX=e.clientX
};
turntable.onpointermove=e=>{
  if(inspecting&&e.pointerId===dragId){
    field.drag((e.clientX-dragX)*7.5/Math.max(1,$('stage').clientWidth));dragX=e.clientX;
    tagField()
  }
};
turntable.onpointercancel=turntable.onlostpointercapture=turntable.onpointerup=e=>{
  if(dragId===e.pointerId)dragId=null
};
function down(name,token){
 if(held.has(token))return;
 if(![...held.values()].includes(name))edges[name]=true;
 held.set(token,name)
}
function up(token){
 const x=held.get(token);held.delete(token);if(x==='hop'&&![...held.values()].includes('hop'))edges.released=true
}
function silence(){axis=0;held.clear();clearEdges();for(let b of all('[data-button]'))b.classList.remove('down')}
function clearEdges(){for(const k of Object.keys(edges))delete edges[k]}
function sample(){
 const keys=new Set(held.values());return {...edges,x:axis||(+keys.has('right')-keys.has('left')),z:+keys.has('up')-keys.has('back'),back:keys.has('back'),held:keys.has('hop')}
}
const map={ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowDown:'back',KeyW:'up',KeyS:'back',KeyE:'peck',KeyX:'peck',Space:'hop',KeyZ:'hop'};
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(inspecting){
   const dx=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0;
   const dy=e.code==='ArrowDown'?1:e.code==='ArrowUp'?-1:0;
   if(e.code==='Escape'){e.preventDefault();leaveField()}
   else if(dx||dy){
     e.preventDefault();
     if(dy||field.index===2){
       switchField((field.index+(dy||dx)+3)%3);focus(plates[field.index]);
     }else{turnField((Math.max(0,field.pose)+dx+poses.length)%poses.length);focus(poses[field.pose])}
   }
   return
 }
 if(dialog&&e.code==='Tab'){
   const list=all('#settings button,#settings input,#tools button').filter(b=>b.getClientRects().length);
   const i=list.indexOf(document.activeElement);
   if(e.shiftKey&&i<=0||!e.shiftKey&&i===list.length-1){e.preventDefault();list[e.shiftKey?list.length-1:0].focus()}
   return
 }
 if(e.code==='Escape'||e.code==='KeyP'){
   if(!e.repeat){if(dialog)closePanel();else if(active&&game.s.phase!=='result')showPanel(true)}return
 }
 if(dialog||e.target.tagName==='INPUT')return;
 if(e.code==='KeyM'&&!e.repeat){$('audio').click();return}
 if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return;
 if(!active||game.s.phase==='result'){
   if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&ready){e.preventDefault();start(active&&game.s.quick)}return
 }
 if(game.s.phase==='intro'&&e.code==='Enter'){game.skip();return}
 if(map[e.code]){e.preventDefault();controller=false;pointer=false;if(!e.repeat)down(map[e.code],e.code)}
});
addEventListener('keyup',e=>up(e.code));
addEventListener('pointerdown',e=>{
 controller=false;
 if(e.pointerType==='mouse'&&e.target.closest?.('[data-button],#begin,#replay,#quick'))pointer=true;
 if(e.pointerType==='touch'&&!touch){touch=true;language()}
},{capture:true});
for(const b of all('[data-button]')){
 b.onpointerdown=e=>{e.preventDefault();if(dialog)return;b.setPointerCapture?.(e.pointerId);down(b.dataset.button,e.pointerId);b.classList.add('down')};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{up(e.pointerId);b.classList.remove('down')};
 b.onclick=e=>{if(e.detail===0){const code='access'+b.dataset.button;down(b.dataset.button,code);setTimeout(()=>up(code),480)}}
}
// Standard gamepads use the lower and upper face buttons. Keep the
// analogue dead zone independent from keyboard and pointer edge events.
function gamepad(){
 let pad;
 try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.connected&&p.mapping==='standard')}catch{}
 if(!pad){
   if(controller||axis||held.has('padHop')||held.has('padPeck')){up('padHop');up('padPeck');controller=false;axis=0;lastPad={}}
   return
 }
 const b=k=>!!pad.buttons[k]?.pressed;
 const v=pad.axes[0]||0,ax=b(14)?-1:b(15)?1:Math.sign(v)*KapoGame.clamp((Math.abs(v)-.18)/.82);
 const keys={hop:b(0),peck:b(3),pause:b(9),cancel:b(1),next:b(13),prior:b(12)};
 const pressed=k=>keys[k]&&!lastPad[k];
 if(Math.abs(ax)>.18||Object.keys(keys).some(pressed))controller=true;
 if(inspecting){
   if(pressed('cancel')||pressed('pause'))leaveField();
   else if(pressed('next')||pressed('prior')){
     switchField((field.index+(keys.next?1:2))%3);focus(plates[field.index])
   }else if(field.index!==2){
     if(pressed('hop'))turnField((Math.max(0,field.pose)+1)%poses.length);
     else if(Math.abs(ax)>.25){field.drag(.042*ax);tagField()}
   }
   lastPad=keys;return
 }
 if(!active&&!dialog&&controller&&pressed('pause')&&ready){start(false);lastPad=keys;return}
 if(pressed('pause')||pressed('cancel')&&dialog){
   if(dialog)closePanel();else if(active&&game.s.phase!=='result')showPanel(true)
 }else if(dialog||!active||game.s.phase==='result'){
   if(pressed('next')||pressed('prior')){
    const choices=all(dialog?'#settings button,#tools button':active?'#result button':'#title button,#tools button').filter(b=>!b.disabled&&b.getClientRects().length);
    const at=choices.indexOf(document.activeElement);focus(choices[(at+(keys.next?1:-1)+choices.length)%choices.length])
   }
   if(pressed('hop')&&ready){
    if(document.activeElement?.tagName==='BUTTON')document.activeElement.click();
    else if(!dialog)start(active&&game.s.quick)
   }
 }else{
   if(ax<-.25&&axis>=-.25)edges.left=true;
   if(ax>.25&&axis<=.25)edges.right=true;
   axis=ax;
   if(pressed('hop'))down('hop','padHop');else if(!keys.hop)up('padHop');
   if(pressed('peck'))down('peck','padPeck');else if(!keys.peck)up('padPeck')
 }
 lastPad=keys
}
function focus(el){el?.focus?.({preventScroll:true})}
function showPanel(isPaused){
 if(dialog)return;
 oldFocus=document.activeElement;dialog=true;paused=isPaused;silence();sound.pause(true);
 visible('settings',true);visible('tools',true);visible('quit',paused);visible('restart',paused);
 $('hud').inert=$('title').inert=$('comic').inert=true;
 language();$('settings').querySelector('article').scrollTop=0;focus($('close'))
}
function closePanel(){
 if(!dialog)return;
 dialog=false;paused=false;silence();visible('settings',false);$('hud').inert=$('title').inert=$('comic').inert=false;
 visible('tools',!active);last=performance.now();sound.pause(!active);
 if(active){sound.start();document.activeElement?.blur()}else focus(oldFocus)
}
function blur(){silence();if(active&&!dialog&&game.s.phase!=='result')showPanel(true)}
addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
function start(quick=false){
 if(!ready)return;
 if(inspecting)leaveField();
 closePanel();document.activeElement?.blur();silence();active=true;sound.pause(false);sound.start();sound.play('select');
 game.reset(quick);if(!quick)sound.play('phase','intro');
 visible('title',false);visible('tools',false);visible('result',false);last=performance.now();acc=0;previous='';hud(game.s);
}
function menu(){
 active=false;closePanel();sound.pause(true);silence();
 for(const id of ['hud','veil','flare','result','comic','caught'])visible(id,false);
 visible('title',true);visible('tools',true);visible('quick',!!saved.unlock);focus($('begin'))
}
$('begin').onclick=()=>start(false);$('quick').onclick=()=>start(true);$('replay').onclick=$('restart').onclick=()=>start(game.s.quick);
$('skip').onclick=()=>{document.activeElement?.blur();game.skip()};
$('pause').onclick=()=>showPanel(true);$('guide').onclick=()=>showPanel(false);
$('resume').onclick=$('close').onclick=closePanel;$('quit').onclick=$('endHome').onclick=menu;
$('language').onclick=()=>{lang=1-lang;save();language()};
$('audio').onclick=()=>{if(!vol){vol=.75;quiet=false}else quiet=!quiet;save();volume()};
$('volume').oninput=()=>{vol=Number($('volume').value)/100;quiet=vol===0;volume();save()};
$('reduced').onchange=()=>{reduce=$('reduced').checked;save();language()};
visible('full',!!document.fullscreenEnabled);
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{visible('full',false)}};
function score(s){
 const net=Math.max(0,s.runTime-.5*s.berry),medal=net<110?'gold':net<148?'silver':'bronze';
 txt('award',tr(medal)+' · '+tr(s.quick?'runOnly':'total'));
 txt('finalTime',time(s.clock));txt('record',tr(s.best?'first':'pb')+'  '+time(saved[s.quick?'rushBest':'fullBest']||s.clock));
 const parts=[];
 if(!s.quick)parts.push([tr('van')+' · '+tr(s.split<25?'gold':s.split<50?'silver':'bronze'),time(s.split)]);
 parts.push([tr('run'),time(s.runTime)],[tr('berry')+' × '+s.berry,'−'+(s.berry*.5).toFixed(1)+' s'],[tr('rescue'),s.recaps]);
 $('splits').innerHTML=parts.map(([label,v])=>'<div><span>'+label+'</span><b>'+v+'</b></div>').join('');
}
let previous='',lastHint='';
function hud(s){
 const p=s.phase,intro=p==='intro',van=p==='van',run=p==='run',k=s.step;
 if(previous!==p){
   previous=p;visible('comic',intro);visible('hud',van||run||p==='leap');visible('veil',!intro);visible('caught',p==='caught');
   visible('tools',dialog||p==='result');visible('result',p==='result');
   if(p==='result'){score(s);sound.pause(true);focus($('replay'))}
 }
 if(intro){$('panel').style.backgroundPosition=(s.prior%2*100)+'% '+(Math.floor(s.prior/2)*100)+'%';return}
 if(p!=='leap'&&!van&&!run){visible('flare',false);return}
 const current=run?2:1;$('stage').classList.toggle('touch',touch||pointer);
 txt('level',lang?'第 '+current+' 關':tr('level')+' '+current);txt('act',tr(run?'run':'van'));
 $('chapter').querySelector('use').setAttribute('href',run?'#i-feather':'#i-key');
 txt('watch',time(s.clock));visible('meter',run);
 const buttons=van&&(k===0||k===2||k===4||k===6||k===8||k===11)||run;
 visible('controls',buttons&&(touch||van||pointer));visible('press',van&&k===2);visible('jump',run||k>=4);
 if(run){
   $('meter').querySelectorAll('i').forEach((el,j)=>el.classList.toggle('filled',s.rush>0||s.pips>j));
   $('meter').setAttribute('aria-label',tr('gain')+' '+s.pips+'/3');
   txt('bonus',s.berry?'−'+(s.berry*.5).toFixed(1)+' s':'');
 }
 const hit=s.stun>0,pulse=s.blink>0;
 visible('flare',!reduce&&run&&(hit||pulse||s.danger>=2));
 $('flare').style.color=hit?'#c14f2266':pulse?'#ffd37c56':'#e7a76245';
 let notice=s.ttl>0?tr(s.notice):'';
 txt('notice',notice);visible('notice',!!notice);
 let tip='',x=50,y=65;
 const keycap=v=>'<kbd>'+v+'</kbd>',short=t=>'<em>'+t+'</em>';
 const action=keycap(controller?'× / A':touch||pointer?'↑':tr('space')),fly=tr('hold')+' '+action+' '+tr('glide');
 if(van){
   if(k===0){
     x=64;y=66;
     const dir=s.bumps?s.lastRock<0?'→':'←':'←  →';
     tip=keycap(dir)+' '+tr(s.ready?'ready':'rock')+'  '+s.bumps+'/2'+short(tr(s.bumps?'switch':'wait'))+'<span class="pulse"><i></i></span>'
   }else if(k===2){
     [x,y]=world.screen(.935,1.04,2.717);
     tip=s.near?keycap(controller?'△ / Y':touch||pointer?'△':'E')+' '+tr('peck')+'  '+s.snaps+'/3':keycap('→')+' '+tr('cord')
   }else if(k===4){
     [x,y]=world.screen(-.38,.64,.73);
     tip=s.near?action+' '+tr('tyre'):keycap(s.x>-.38?'←':'→')+' '+tr('tyreGo')
   }else if(k===6||k===8){x=68;y=43;tip=action+' '+tr(k===6?'climb':'stomp')}
   else if(k===11){x=69;y=60;tip=fly}
 }else if(run){
   const ramp=s.tracks.find(o=>o.type==='ramp'&&o.d>=s.distance&&o.d<s.distance+26);
   if(s.flight&&s.y>.27&&s.vy<0&&s.glide>.45){tip=tr('airTip');x=68;y=62}
   else if(ramp&&!s.air){
     const dx=ramp.x-s.x;x=50;y=92;
     tip=Math.abs(dx)>.97?keycap(dx>0?'→':'←')+' '+tr('aim'):fly
   }else if(s.distance<24){tip=keycap('←  →')+' '+tr('trail')+'  −0.5 s';y=92}
   else if(s.tracks.some(o=>o.type==='bridge'&&o.d-s.distance>6&&o.d-s.distance<24)){tip=tr('stay');y=92}
 }
 visible('hint',!!tip);
 if(tip){
   if(tip!==lastHint){$('hint').innerHTML=tip;lastHint=tip}
   $('hint').style.left=x+'%';$('hint').style.top=y+'%';
   if(van&&k===0)$('hint').querySelector('i').style.transform='scaleX('+KapoGame.clamp(1-s.bumpTime/2.52)+')'
 }
}
let last=0,acc=0,failed=false;
function loop(now){
 gamepad();
 const dt=Math.min(.12,Math.max(0,(now-last)/1000));last=now;
 if(inspecting)field.draw(dt,quality,reduce);
 else if(active&&!paused&&game.s.phase!=='result'){
   acc+=dt;let i=sample();const step=1/120;
   while(acc>=step){game.tick(step,i);acc-=step;clearEdges();i={x:i.x,z:i.z,back:i.back,held:i.held}}
   const s=game.s;
   if(s.phase!=='intro')world.render(s,dt,quality,reduce);
   hud(s);sound.update(s,dt);assess(dt)
 }
 requestAnimationFrame(loop)
}
async function setup(){
 language();visible('quick',false);
 const dust=document.querySelector('.motes');
 for(let i=0;i<18;i++){const b=document.createElement('i');b.style.cssText='left:'+(5+i*7.25%90)+'%;top:'+(10+i*17.6%87)+'%;animation-delay:-'+i*.83+'s';dust.appendChild(b)}
 const images=window.KAPO_ASSETS||{},maps={},loader=new THREE.TextureLoader();
 const loads=['sky','gravel','track','bark','moss','fern'].map(async id=>{
  const x=await loader.loadAsync(images[id]||'assets/'+id+'.webp');x.colorSpace=THREE.SRGBColorSpace;
  if(id!=='fern'&&id!=='sky')x.wrapS=x.wrapT=THREE.RepeatWrapping;
  x.anisotropy=4;maps[id]=x
 });
 await Promise.all(loads);
 r=new THREE.WebGLRenderer({canvas:$('view'),alpha:false,antialias:!touch,powerPreference:'high-performance'});
 r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 resize();addEventListener('resize',resize);document.addEventListener('fullscreenchange',resize);
 $('view').addEventListener('webglcontextlost',e=>{e.preventDefault();blur()});
 $('view').addEventListener('webglcontextrestored',resize);
 await new Promise(ok=>requestAnimationFrame(ok));
 world=makeWorld(r,k=>maps[k]);
 const pre=new KapoGame.Journey();pre.skip();
 world.render(pre.s,.016,quality,reduce);
 await new Promise(ok=>requestAnimationFrame(ok));
 pre.reset(true);world.render(pre.s,.016,quality,reduce);
 ready=true;visible('fieldOpen',true);$('begin').disabled=false;visible('quick',!!saved.unlock);visible('status',false);requestAnimationFrame(loop)
}
setup().catch(err=>{console.error(err);failed=true;visible('status',true);txt('status',tr('error'))})
})();
