'use strict';
const $=id=>document.getElementById(id), key='jc.swing.1';
let progress={},persistent=true;
try{
 const read=JSON.parse(localStorage.getItem(key)||'{}');
 if(!read||typeof read!=='object'||Array.isArray(read))throw Error();
 progress=read;
}catch{persistent=false}
function save(){
 if(persistent)try{localStorage.setItem(key,JSON.stringify(progress))}catch{persistent=false}
 $('storage').hidden=persistent;
}
for(const field of ['scores','found'])if(!progress[field]||typeof progress[field]!=='object'||Array.isArray(progress[field]))progress[field]={};
let zh=progress.zh??navigator.language.toLowerCase().startsWith('zh');
let quiet=progress.quiet??matchMedia('(prefers-reduced-motion: reduce)').matches;
let volume=typeof progress.volume==='number'?clamp(progress.volume):.56,muted=!!progress.muted;
let chosen=species.includes(progress.rider)?progress.rider:'panda',s=new Swing(chosen),view='home',dialog='',scene3d,beats=0,prev=0,newEntry=false,newBest=false,newAura=false;
const tr=(en,tw)=>zh?tw:en;
const traitsText={
 panda:['Panda','貓熊','Keeps momentum','後勁十足'],
 rabbit:['Rabbit','兔子','Quick off the mark','輕盈好推'],
 penguin:['Penguin','企鵝','Slides for miles','滑行高手'],
 pig:['Piglet','小豬','Extra bouncy','彈力十足'],
 sloth:['Sloth','樹懶','Gentle swings','慢慢盪']
};
const book={
 round:['Round Trip','原地來回','A perfect return to the very same seat.','飛了一圈，還是自己的位子。','Release at rest.','靜止時放手。'],
 hero:['Hero Landing','英雄落地','The crowd goes wild. Both of them.','全場兩位觀眾都瘋狂了。','Strike a pose just before landing.','落地前一刻擺姿勢。'],
 gym:['Perfect Ten','滿分落地','The judges are still counting the flips.','裁判還在數到底轉了幾圈。','Complete a flip, then glide.','翻一圈後切回滑翔。'],
 slide:['Lawn Surfer','草地衝浪','Somebody waxed the lawn.','誰幫草地打蠟了？','Fly low and fast. Try Penguin.','低空飛行，或讓企鵝上場。'],
 plant:['Face First','臉先著地','A close inspection of the daisies.','近距離觀察小雛菊。','Let go near the top of the arc.','盪到最高點時放手。'],
 roll:['Roll With It','滾滾向前','The world needs a moment to stop spinning.','先等世界停止旋轉。','Land mid-flip or glide with Piglet.','翻到一半落地，或用小豬滑翔。'],
 splash:['Cannonball!','水花四濺','The pond is now slightly emptier.','池塘的水好像少了一點。','Aim for the pond at 30 m.','瞄準 30 公尺的池塘。'],
 hay:['Hay There!','有草真好','Five stars. Would nap here again.','五星好評，下次再來睡。','Find the hay at 50 m.','找找 50 公尺的乾草堆。'],
 bounce:['Encore!','再飛一次！','The trampoline had other plans.','彈跳床決定加演一場。','Hit the trampoline at 70 m.','落在 70 公尺的彈跳床上。'],
 tea:['Tea Break','喝茶時間','Right on time for afternoon tea.','剛好趕上下午茶。','Pose for about 1 second. Try Rabbit.','用兔子擺姿勢約一秒。'],
 shades:['Too Cool','墨鏡一戴','Even the sun had to look away.','連太陽都不敢直視。','Pose for over 3 seconds.','擺姿勢超過三秒。'],
 snack:['Snack Time','點心時間','That flight really worked up an appetite.','飛了這麼久，當然要吃一口。','Pose as Panda for 1–3 seconds.','貓熊落地前擺姿勢一到三秒。'],
 nap:['Power Nap','先睡再說','Wake me up for the next flight.','下一班起飛再叫我。','Glide backwards.','往後飛，滑翔落地。'],
 chill:['Zero Effort','毫不費力','Planned it. Every single bit.','一切盡在掌握之中。','Pose on a backwards flight.','往後飛時擺姿勢。']
};
const buttons={
  push:['Push','推一下'],fan:['Fan','電扇'],glove:['Glove','拳套'],bellows:['Bellows','風箱'],rocket:['Rocket','火箭'],release:['Let go!','放手！'],
  glide:['Glide','滑翔'],tuck:['Flip','翻滾'],pose:['Pose','擺姿勢']
};
const names={
 language:['繁中','EN'],mute:['Mute sound','靜音'],settings:['Settings','設定'],album:['Landings','落地圖鑑'],help:['How to play','玩法'],
 close:['Close','關閉'],pause:['Pause','暫停'],back:['Choose a rider','選擇動物'],retry:['Restart','重新開始'],change:['Change rider','更換動物']
};
const tools=['push','fan','glove','bellows','rocket','release'],poses=['glide','tuck','pose'];
const titleFor=id=>traitsText[id][zh?1:0], endingLabel=(f,i)=>book[f][i+(zh?1:0)];
const best=()=>progress.scores[chosen]||{};
const meters=n=>Math.abs(n||0).toFixed(1)+' m';
let ac,gain,noise,hum;
function initAudio(){
 if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
 try{ac=new (window.AudioContext||window.webkitAudioContext)();
 gain=ac.createGain();gain.connect(ac.destination);
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
 const samples=noise.getChannelData(0);for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
 audioLevel()}catch{ac=null}
}
function audioLevel(){if(ac)gain.gain.setTargetAtTime(muted?0:volume,ac.currentTime,.012)}
function tone(start,end,len,level=.23,shape='sine',delay=0){
 if(!ac||muted)return;
 const at=ac.currentTime+delay,env=ac.createGain();let src;
 if(shape==='air'){
   src=ac.createBufferSource();src.buffer=noise;
   const bp=ac.createBiquadFilter();bp.type='lowpass';bp.frequency.setValueAtTime(start,at);bp.frequency.exponentialRampToValueAtTime(end,at+len);
   src.connect(bp).connect(env);
 }else{
   src=ac.createOscillator();src.type=shape;src.frequency.setValueAtTime(start,at);src.frequency.exponentialRampToValueAtTime(end,at+len);src.connect(env);
 }
 env.connect(gain);env.gain.setValueAtTime(.0001,at);env.gain.linearRampToValueAtTime(level,at+.013);env.gain.exponentialRampToValueAtTime(.0001,at+len);
 src.start(at);src.stop(at+len+.025);
}
function pop(){tone(420,820,.105,.16)}
function stopFan(){
 if(hum){hum.stop();hum=null}
 s.fan=false;if(s.device==='fan')s.device='';
 $('fan')?.classList.remove('active');
}
function startFan(){
 if(!ac||hum)return;
 hum=ac.createBufferSource();hum.buffer=noise;hum.loop=true;
 let f=ac.createBiquadFilter();f.frequency.value=520;f.type='bandpass';
 let g=ac.createGain();g.gain.value=.44;
 hum.connect(f).connect(g).connect(gain);hum.start();
}
function sound(kind){
 if(kind==='fan')startFan();
 else if(kind==='rocket'){tone(4300,200,.91,.72,'air');tone(76,380,.46,.16,'triangle')}
 else if(kind==='release'){tone(680,1490,.35,.12);tone(300,3600,.36,.48,'air')}
 else if(kind==='glove'){tone(135,40,.22,.47,'triangle');tone(1350,80,.14,.5,'air')}
 else if(kind==='bellows')tone(1600,150,.43,.45,'air');
 else if(kind==='splash'){tone(3200,130,.94,.86,'air');tone(330,810,.25,.13,'sine',.11)}
 else if(kind==='land'){tone(165,50,.33,.38);tone(1200,160,.34,.31,'air')}
 else if(kind==='bounce')tone(170,740,.46,.3,'triangle');
 else tone(190,490,.18,.23);
}
function init(){
 try{scene3d=makeWorld($('world'))}catch(e){
   console.error(e);$('loading').textContent=tr('The 3D scene could not start. Please use a browser with WebGL enabled.','無法啟動 3D 場景。請使用支援 WebGL 的瀏覽器並開啟硬體加速。');return;
 }
 document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
 species.forEach((id,i)=>{
   const b=document.createElement('button');b.style.backgroundColor=['#8fdcca','#ffc58f','#a1daf7','#ffe18e','#b9db7d'][i];
   b.id=id;b.innerHTML='<img draggable="false" alt="" src="'+scene3d.avatars[id]+'">';
   b.onclick=()=>{chosen=id;progress.rider=id;save();s=new Swing(id);bio();pop()};$('friends').append(b);
 });
 for(const id of [...tools,...poses]){
   const b=document.createElement('button');b.id=id;
   b.innerHTML=icon(id==='release'?'rocket':id)+'<span></span>';
   if(id==='release')b.className='primary';
   b.onpointerdown=e=>{
     if(e.button!==0||dialog)return;
     e.preventDefault();document.activeElement?.blur();b.setPointerCapture(e.pointerId);b.classList.add('down');action(id);
   };
   b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{b.classList.remove('down');if(id==='fan')stopFan()};
   b.onclick=e=>{if(e.detail===0){action(id);if(id==='fan')setTimeout(stopFan,1200)}};
   $(tools.includes(id)?'tools':'poses').append(b);
 }
 $('world').onpointerdown=e=>{
   if(view!=='game'||dialog||s.mode!=='swing'||e.button!==0||s.drag)return;
   stopFan();s.pull(scene3d.pointerAngle(e.clientX));$('world').setPointerCapture(e.pointerId);pop();
 };
 $('world').onpointermove=e=>{if(s.drag&&$('world').hasPointerCapture(e.pointerId))s.pull(scene3d.pointerAngle(e.clientX))};
 $('world').onpointerup=$('world').onlostpointercapture=$('world').onpointercancel=()=>{s.drag=false};
 $('world').oncontextmenu=e=>e.preventDefault();
 $('play').onclick=$('again').onclick=$('retry').onclick=()=>go('game');
 $('change').onclick=$('back').onclick=()=>go('home');
 for(let id of ['settings','help','album','pause'])$(id).onclick=()=>openDialog(id);
 $('language').onclick=()=>{zh=!zh;progress.zh=zh;save();localize();pop()};
 $('mute').onclick=()=>{muted=!muted;if(!volume)volume=.56;progress.volume=volume;progress.muted=muted;save();audioLevel();localize();pop()};
 $('close').onclick=resume;
 $('modal').oncancel=e=>{e.preventDefault();resume()};
 document.addEventListener('keydown',keys);
 document.addEventListener('keyup',e=>{if(e.code==='KeyF')stopFan()});
 document.addEventListener('pointerdown',initAudio,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){interrupt();if(ac)ac.suspend()}else if(ac&&!dialog)ac.resume()});
 window.addEventListener('blur',interrupt);
 localize();setView();save();scene3d.render(s,view,0,quiet);
 $('loading').hidden=true;requestAnimationFrame(frame);
}
function bio(){
 for(let id of species){
   const t=titleFor(id)+' · '+traitsText[id][zh?3:2];
   $(id).title=t;$(id).setAttribute('aria-label',t);$(id).setAttribute('aria-pressed',id===chosen);
 }
 $('bio').innerHTML='<b>'+titleFor(chosen)+'</b><span>'+traitsText[chosen][zh?3:2]+'</span>';
}
function localize(){
 document.documentElement.lang=zh?'zh-Hant-TW':'en';
 $('logo').setAttribute('aria-label',tr('Just One More Push!','再推一下就好！'));$('logo').innerHTML=logo(zh);
 $('world').setAttribute('aria-label',tr('Drag the swing or use the push controls.','拖曳鞦韆或使用下方按鈕。'));
 for(let id in names){
   let name=tr(...names[id]);
   if(id==='mute'&&(muted||volume===0))name=tr('Enable sound','開啟音效');
   $(id).title=name;$(id).setAttribute('aria-label',name);
 }
 $('mute').innerHTML=icon(muted||!volume?'mute':'sound');
 $('language').innerHTML=icon('globe')+tr(...names.language);
 $('bookLabel').textContent=tr(...names.album);
 $('play').querySelector('span').textContent=tr('Let’s swing!','開始盪鞦韆！');
 $('again').querySelector('span').textContent=tr('Go again','再玩一次');
 $('storage').textContent=tr('Records for this session only','紀錄僅保留至本次遊戲結束');
 for(const id in buttons){
   $(id).querySelector('span').textContent=tr(...buttons[id]);
   $(id).title=tr(...buttons[id])+' · '+({push:'Space',fan:tr('Hold F','按住 F'),glove:'G',bellows:'B',rocket:'R',release:'Enter',glide:'1',tuck:'2',pose:'3'})[id];
 }
 bio();setView();if(view==='result')resultText();
}
function go(dest){
 stopFan();s=new Swing(chosen);view=dest;prev=0;beats=0;setView();pop();
 document.activeElement?.blur();
}
function setView(){
 const menu=view==='home',active=view==='game',swing=s.mode==='swing',air=s.mode==='fly';
 $('home').hidden=!menu;$('app').classList.toggle('menu',menu);
 $('album').hidden=active;$('count').textContent=endings.filter(f=>species.includes(progress.found[f])).length+'/'+endings.length;
 $('gameplay').hidden=!active;$('back').hidden=$('retry').hidden=!active;
 $('pause').hidden=!active;$('settings').hidden=active;
 $('result').hidden=view!=='result';$('tools').hidden=!swing;$('poses').hidden=!air;
 $('world').classList.toggle('grab',active&&swing);
 $('energy').hidden=!swing;$('distance').hidden=swing;
 $('guide').hidden=!swing;
 for(let id of poses){
   $(id).classList.toggle('active',s.style===id);$(id).setAttribute('aria-pressed',s.style===id);
 }
 updateHud();
}
function updateHud(){
 if(view!=='game')return;
 if(s.mode==='swing'){
   const power=Math.round(s.power*100);
   $('energy').querySelector('b').textContent=power+'%';$('meter').firstChild.style.transform='scaleX('+power/100+')';
   const ready=s.a>.2&&s.a<1.01&&s.w>.85;
   const msg=s.drag?tr('Release your grip to start swinging.','鬆開手，讓鞦韆盪起來。'):!s.started?tr('Drag the swing, tap Push or hold the Fan.','拖曳鞦韆、點「推一下」或按住電扇。'):ready?tr('Let go now!','現在放手！'):tr('Let go on the upswing for distance.','往右上方盪時放手，飛得更遠。');
   if($('guide').textContent!==msg)$('guide').textContent=msg;
   $('guide').classList.toggle('go',ready);
   for(let id of tools.slice(0,5)){
     const r=s.cool[id]||0;
     $(id).classList.toggle('busy',r>0);
     if(r)$(id).style.setProperty('--cool',100-r/{push:.37,glove:1.65,bellows:1,rocket:3.8}[id]*100+'%');
   }
 }else $('distance').textContent=(s.x<-.1?'← ':'')+meters(s.x);
 $('tag').textContent=s.mode==='fly'?(s.bounced?tr('Encore!','再飛一次！'):s.turns?tr('Flips × ','翻滾 × ')+s.turns:''):'';
}
function action(id){
 if(dialog||view!=='game')return;
 if(poses.includes(id)){
   if(s.mode!=='fly'||s.style===id)return;
   s.style=id;s.styleT=0;setView();pop();return;
 }
 if(s.mode!=='swing')return;
 if(id!=='fan')stopFan();
 if(id==='release'){
   s.release();sound(id);setView();return;
 }
 if(s.boost(id)){sound(id);if(id==='fan')$('fan').classList.add('active')}
}
function keys(e){
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 initAudio();
 if(dialog)return;
 if(e.code==='Escape'||e.code==='KeyP'){if(view==='game')openDialog('pause');return}
 if((e.code==='Space'||e.code==='Enter')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
 const id=({Space:'push',KeyF:'fan',KeyG:'glove',KeyB:'bellows',KeyR:'rocket',Enter:'release',Digit1:'glide',Digit2:'tuck',Digit3:'pose'})[e.code];
 if(!id)return;e.preventDefault();if(e.repeat)return;
 if(view==='game')action(id);else if(e.code==='Enter'||e.code==='Space')go('game');
}
function finish(){
 view='result';const f=s.landing,rec=best(),d=Math.abs(s.x);
 newEntry=!species.includes(progress.found[f]);newBest=d>(rec.d||0)+.05;newAura=s.aura>(rec.a||0);
 progress.scores[chosen]={d:Math.max(rec.d||0,d),a:Math.max(rec.a||0,s.aura)};
 if(newEntry)progress.found[f]=chosen;
 save();resultText();setView();tone(450,1100,.24,.13);tone(950,1500,.2,.085,'sine',.08);
}
function resultText(){
 $('ribbon').textContent=newEntry?tr('★  New landing!','★  解鎖新落地動作！'):titleFor(chosen)+'  ·  '+tr('Landing','落地動作');
 $('result').querySelector('h2').textContent=endingLabel(s.landing,0);
 $('result').querySelector('p').textContent=endingLabel(s.landing,2);
 $('scores').innerHTML=[[tr('Distance','距離'),(s.x<-.1?'← ':'')+meters(s.x),newBest,meters(best().d)],[tr('Aura','氣場'),s.aura.toLocaleString('en-US'),newAura,best().a.toLocaleString('en-US')]].map(([k,v,n,b])=>'<div>'+k+'<b>'+v+'</b><small>'+(n?tr('★ New best','★ 新紀錄'):tr('Best ','最佳 ')+b)+'</small></div>').join('');
}
function interrupt(){
 stopFan();s.drag=false;
 if(view==='game'&&!dialog)openDialog('pause');
}
function resume(){
 dialog='';$('modal').close();prev=0;initAudio();pop();
}
function openDialog(id){
 stopFan();s.drag=false;dialog=id;
 $('heading').textContent=id==='pause'?tr('Paused','遊戲暫停'):tr(...names[id]);
 let html='';
 if(id==='help'||id==='pause'){
   html=tr('<p><b>1. Swing</b> · Pull left and let the swing move, or tap Push (Space) near the bottom. Hold Fan (F), or try Glove (G), Bellows (B) and Rocket (R). Mix them to build power.</p><p><b>2. Let go (Enter)</b> · Aim for the rising arc on the right. The dots show your launch direction. Backwards counts, too!</p><p><b>3. Fly</b> · Choose Glide (1) for lift, Flip (2) to spin, or Pose (3) for extra aura. Switch anytime before touchdown.</p><p>Collect 14 landings. Each animal has its own distance and aura records. Press P or Esc to pause.</p>',
   '<p><b>1. 盪鞦韆</b>　往左拉再鬆開，或盪到最低點時推一下（空白鍵）。按住電扇（F）加速，也能搭配拳套（G）、風箱（B）和火箭（R）累積動能。</p><p><b>2. 放手起飛（Enter）</b>　往右上方盪時放手。圓點會顯示起飛方向，往後飛也算距離！</p><p><b>3. 空中動作</b>　滑翔（1）增加滯空時間，翻滾（2）轉圈，擺姿勢（3）累積氣場。落地前都能切換。</p><p>收集 14 種落地動作，每隻動物都有自己的距離與氣場紀錄。按 P 或 Esc 暫停。</p>');
 }
 if(id==='album'){
   html='<p>'+titleFor(chosen)+' · '+tr('Best','最佳紀錄')+' '+meters(best().d)+'  /  '+tr('Aura ','氣場 ')+(Number(best().a)||0)+'</p><div class="bookgrid">'+endings.map(f=>{
     const a=progress.found[f],got=species.includes(a);
     return '<div class="entry '+(got?'got':'')+'">'+(got?'<img alt="'+titleFor(a)+'" src="'+scene3d.avatars[a]+'">':'<span>?</span>')+'<div><b>'+(got?endingLabel(f,0):'???')+'</b><small>'+endingLabel(f,4)+'</small></div></div>'
   }).join('')+'</div>';
 }
 if(id==='settings'||id==='pause'){
  html+='<label>'+tr('Sound effects','音效音量')+'<input type="range" id="volume" min="0" max="100" value="'+(muted?0:volume*100)+'"></label><label>'+tr('Reduce motion','減少動態效果')+'<input type="checkbox" id="quiet" '+(quiet?'checked':'')+'></label>';
  if(id==='settings')html+='<p><small>Just One More Push! · JollyChubby Studio</small></p>';
  else html+='<button id="continue" class="primary">'+tr('Resume','繼續遊戲')+'</button>';
 }
 $('body').innerHTML=html;
 if($('volume')){
   $('volume').oninput=e=>{volume=e.target.value/100;muted=volume===0;audioLevel();Object.assign(progress,{volume,muted});save();localize()};
   $('volume').onchange=pop;
   $('quiet').onchange=e=>{quiet=e.target.checked;progress.quiet=quiet;save()};
 }
 if($('continue'))$('continue').onclick=resume;
 $('modal').showModal();$('modal').scrollTop=0;
}
function frame(now){
 const dt=prev?Math.min(.1,(now-prev)/1000):0;prev=now;
 if(!dialog&&!document.hidden){
   if(view==='game'){
     const oldTurns=s.turns;
     const oldBounce=s.bounced;
     beats+=dt*s.rate;
     while(beats>=stepSize){
       const before=s.mode;
       s.step(stepSize);beats-=stepSize;
       if(before!==s.mode){
         stopFan();setView();sound(s.landing==='splash'?'splash':'land');
       }
       if(s.mode==='land'&&s.t>=1.52){finish();break}
     }
     if(!oldBounce&&s.bounced)sound('bounce');
     if(s.turns>oldTurns)tone(240,920,.15,.12);
     updateHud();
   }else if(view==='result')s.t+=dt;
   scene3d.render(s,view,dt,quiet);
 }
 requestAnimationFrame(frame);
}
init();
