'use strict';
(async()=>{
 const $=s=>document.getElementById(s),view=$('world'),hud=$('hud'),c=hud.getContext('2d'),menu=$('menu'),art=$('cover'),pads=$('touch'),seals=$('seals'),live=$('live');
 const audio=createSound(),saveKey='bell-yard-1899-v1',clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const defaults=()=>({day:1,gear:[],balance:0,total:0,finished:false,series:[],best:0,medals:[],zh:false,mute:false,volume:.65,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,sens:1,pace:1});
 let data=defaults(),canSave=true;
 try{
  const raw=JSON.parse(localStorage.getItem(saveKey)||'null');
  if(raw){
   if(!Number.isInteger(raw.day)||raw.day<1||raw.day>5||!['gear','medals','series'].every(k=>Array.isArray(raw[k])&&raw[k].every(Number.isSafeInteger)))throw Error('save');
   for(let [k,v] of Object.entries(data))if(typeof raw[k]===typeof v&&(typeof v!=='number'||Number.isFinite(raw[k])))data[k]=raw[k];
   data.pace=clamp(data.pace,.5,2);data.sens=clamp(data.sens,.35,2.5);data.volume=clamp(data.volume,0,1)
  }
 }catch{canSave=false}
 const L=(e,z)=>data.zh?z:e;
 function warn(text){$('warning').hidden=false;$('warning').textContent=text}
 function save(){
  try{if(canSave)localStorage.setItem(saveKey,JSON.stringify(data))}catch{canSave=false}
  if(!canSave)warn(L('Storage unavailable. Progress is kept for this session only.','無法存檔，進度只保留至本次遊戲結束。'))
 }
 if(!canSave)save();
 const btn=(name,txt,cl='',disabled=false)=>'<button type="button" data-do="'+name+'" class="'+cl+'" '+(disabled?'disabled':'')+'>'+txt+'</button>';
 const primary=(n,s)=>btn(n,s,'primary'),hdr=(k,t)=>'<h3>'+k+'</h3><h2>'+t+'</h2>';
 const row=(l,r)=>'<div class="row"><span>'+l+'</span><span>'+r+'</span></div>';
 const foot=(...b)=>'<div class="foot">'+b.join('')+'</div>',tip=text=>'<p class="tip">'+text+'</p>';
 const gear=[['Rubber tip','橡膠竿頭','Heavy knocks spare the glass.','重擊不破窗。',18],['Umbrella hat','雨傘帽','Deflect every bucket.','擋住潑來的水。',28],['Pea pouch','大豌豆袋','Carry 80 peas.','容量增加到 80 顆。',24]];
 let state='boot',prev='title',a,g,r,hands,touch=matchMedia('(pointer:coarse)').matches,gamepad=false,last=0,locked=false,deviceRatio=1,hold=false,buttons={},keys={},lookX=0,lookY=0,joy={x:0,z:0},ptr={},oldPad=[],padHold=false,dirty=true;
 let tooSlow=0,mouse=null,lockedPointerMoves=false;
 const mouseScale=.00232;
 const volume=()=>audio.setVolume(data.mute?0:data.volume);
 volume();
 const heading=()=>L('Day '+data.day+' of 5','第 '+data.day+' 天，共 5 天');
 
 function clear(){
  buttons={};keys={};ptr={};mouse=null;lookX=lookY=0;hold=padHold=false;joy={x:0,z:0};if(g)g.charge=0;
  if($('knob'))$('knob').style.transform=''
 }
 function menuPage(next,focus){
  if(state==='play'){clear();audio.pause();if(document.pointerLockElement===view)document.exitPointerLock?.()}
  state=next;locked=false;menu.hidden=false;pads.hidden=true;
  document.documentElement.lang=L('en','zh-TW');
  view.setAttribute?.('aria-label',L('Bell Yard. WASD to walk. Mouse or arrow keys to aim, Space to knock.','鐘巷。WASD 移動，滑鼠或方向鍵瞄準，空白鍵敲窗。'));
  document.title=L('Lost Jobs: The Knocker-Up','消失的職業・敲窗人')+' · Jolly Chubby Studio';
  let title=next==='title',body='',cls='',back=btn('back',L('Back','返回'));
  art.hidden=!(title||prev==='title'&&['settings','help','medals'].includes(next)||['dispatch','shop','finish','reset'].includes(next));
  menu.className=title?'title':'';
  if(title){
   let go=data.finished?L('Week in review','本週結算'):data.day>1?L('Continue · Day '+data.day,'繼續  ·  第 '+data.day+' 天'):L('Clock in','上工');
   body='<section class="titleCard"><div class="fleur">'+L('Lost Jobs','消失的職業')+'</div><h1>'+L('<small>THE</small>KNOCKER-UP','敲窗人')+'</h1><p class="motto">'+L('Wake the workers. Mind the boots.','叫醒工人，小心飛靴。')+'</p><div class="actions">'+primary('start',go)+btn('help',L('How to play','玩法說明'))+btn('medals',L('Accomplishments','奇趣成就'))+'</div></section><div class="utility">'+btn('lang',L('繁中','EN'))+btn('settings',L('Settings','設定'))+'</div><div class="byline">Jolly Chubby Studio  &nbsp; ✦ &nbsp;  '+L('Bell Yard  •  1899','鐘巷  •  1899')+'</div>'
  }else if(next==='dispatch'||next==='slip'){
   let slip=next==='slip',day=g.day;
   const descriptions=[
    L('Odd numbers on the left, even on the right. Wait for NOW, then tap the window or fire a pea.','左邊單號，右邊雙號。看到「現在」再輕敲窗戶或射出豌豆。'),
    L('Heavy sleepers need two steps. Tap with the pole, then fire a pea.','熟睡的工人要先用竹竿敲窗，再補射一顆豌豆。'),
    L('Pea soup fog. Follow the house numbers. Heavy sleepers need a tap, then a pea.','大霧瀰漫，留意門牌。叫醒熟睡的人要先敲窗再射豌豆。'),
    L('VIPs pay double for a five-minute margin. Unit 5 has twice the temper.','貴客付雙倍工錢，時間誤差限五分鐘。第 5 戶的怒氣加倍。'),
    L('Payday rush! Watch both sides. A tap followed by a pea wakes a heavy sleeper.','發薪日！注意兩側的叫醒時間。熟睡的人要先敲窗再射豌豆。')
   ];
   body='<div class="mast"><canvas class="time" width="240" height="240" aria-hidden="true"></canvas><div>'+hdr(L('Bell Yard · Day ','鐘巷  ·  第 ')+day+L(' of 5',' 天，共 5 天'),L('Assignment slip','叫醒工單'))+'<p>'+stamp(g.min)+L(' AM',' 上午')+'  ·  '+L('Purse ','錢包 ')+data.balance+'p</p></div></div><hr>'+tip(descriptions[day-1])+'<div class="route">'+
   g.jobs.map(j=>'<div class="row '+(j.result&&j.result!=='ok'?'lost':due(j,g.min)||j.result?'now':'')+'"><span>'+L('Unit '+j.id,'第 '+j.id+' 戶')+'</span><span>'+stamp(j.at)+'  ±'+j.span+L(' min',' 分')+'</span><span>'+({ok:L('Paid','已付款'),early:L('Early','太早'),late:L('Late','太晚')}[j.result]||(j.type==='V'?L('VIP · 20p','貴客 20p'):j.type==='H'?L('Heavy','熟睡'):L('10p','10p')))+'</span></div>').join('')+'</div>'+
   (day===1?'<p>'+L('When the last job is settled, walk back through the station gate behind you. You can also stay until noon.','完成所有叫醒任務後，走回身後的報到站收工。你也可以待到中午。')+'</p>':'')+
   tip(touch?L('Left stick to walk. Drag to aim. Hold Wait to speed up.','左側搖桿移動，滑動瞄準。按住「等待」加速。'):gamepad?L('Left stick to walk, right to aim. LT to knock. Hold B to wait.','左搖桿移動，右搖桿瞄準。LT 敲窗，按住 B 等待。'):L('WASD to walk · Mouse to aim · Click to knock · Hold F to wait','WASD 移動  ·  滑鼠瞄準  ·  左鍵敲窗  ·  按住 F 等待'))+
   foot(btn(slip?'pause':'title',slip?L('Pause','暫停'):L('Title','主畫面')),btn('help',L('Controls','操作')),primary('play',slip?L('Return','繼續'):L('Begin shift','開始值班')))
  }else if(next==='pause'){
   cls='narrow';body=hdr(heading(),L('On a break','暫停休息'))+'<div class="list">'+primary('play',L('Resume','繼續'))+btn('slip',L('Watch & slip','懷錶與工單'))+btn('help',L('How to play','玩法說明'))+btn('settings',L('Settings','設定'))+btn('medals',L('Accomplishments','奇趣成就'))+btn('retry',L('Restart this day','重新開始今天'))+btn('title',L('Leave shift','離開本日班次'))+'</div>'
  }else if(next==='help'){
   cls='controls';
   body=hdr(L('Trade secrets','行家祕訣'),L('How to play','玩法說明'))+
    '<p>'+L('Before alarm clocks were commonplace, knocker-ups tapped on workers’ windows with long poles. Some even used pea-shooters. Here, a flying boot is an occupational hazard.','鬧鐘還不普及的年代，敲窗人會用長竿敲窗叫醒工人，有些人甚至用豌豆射窗。在鐘巷，還得當心飛來的靴子。')+'</p>'+
    row(touch?L('Left stick · swipe','左搖桿 · 滑動'):L('WASD + Shift','WASD + Shift'),touch?L('Walk or sprint with the stick. Swipe to look.','推搖桿走路或衝刺，滑動轉向。'):L('Walk or sprint. Move the mouse to look, or use the arrow keys.','走路或衝刺。移動滑鼠或按方向鍵轉向。'))+
    row(touch?L('Knock','敲窗'):L('Left click / Space','左鍵 / 空白鍵'),L('Tap to wake. Hold and release to smash.','輕敲叫醒，按住再放開可重擊。'))+
    row(touch?L('Pea','豌豆'):L('Right click / E','右鍵 / E'),L('Fire a pea. Tap a crate to refill.','射出豌豆。敲打豌豆箱補充。'))+
    row(L('Mischief','搗蛋'),L('Shoot down individual garments. Split a barrel with one heavy swing or three peas.','射落單件衣物。重擊一次或射中三顆豌豆就能打破木桶。'))+
    row(touch?L('Twirl','轉竿'):'R',L('Parry flying objects or shed wet laundry. Step aside to dodge water.','擋回飛來的物品或甩開衣物。側移避開潑水。'))+
    row(touch?L('Slip / Wait','工單 / 等待'):'Q / Tab  ·  F',L('Check the slip. Hold Wait to skip ahead.','查看工單。按住等待即可加速。'))+
    row(touch?L('Pause','暫停'):'Esc / P  ·  M',L('Pause and adjust options. M toggles sound.','暫停及調整設定。M 切換音效。'))+
    '<p>'+L('Gamepad · Sticks to move and aim, LT to knock, RT to shoot, X to twirl, Y for orders, B to wait, LB to sprint, Start to pause.','手把 · 雙搖桿移動與瞄準，LT 敲窗、RT 射擊、X 轉竿、Y 工單、B 等待、LB 衝刺、Start 暫停。')+'</p>'+
    tip(L('Wait for NOW. Earn 2p for arriving within two minutes. A streak adds 2p per previous wake. Escape through the gate if police or rioters give chase.','等「現在」出現再敲。誤差兩分鐘內加 2p，每連續叫醒一戶再加 2p。遇上警察追捕或暴動，回大門逃脫。'))+foot(back)
  }else if(next==='settings'){
   const slider=(id,name,v,min,max,step)=>'<div class="row"><label for="'+id+'">'+name+'</label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></div>';
   body=hdr('Jolly Chubby Studio',L('Settings','設定'))+'<hr>'+row(L('Language','語言'),btn('lang',L('繁體中文','English')))+row(L('Sound','音效'),btn('mute',data.mute?L('Muted','靜音'):L('On','開啟')))+slider('volume',L('Volume','音量'),data.volume,0,1,.05)+slider('sens',L('Aim sensitivity','瞄準靈敏度'),data.sens,.35,2.5,.05)+row(L('Reduce motion','減少動態效果'),btn('reduce',data.reduce?L('On','開啟'):L('Off','關閉')))+row(L('Clock speed','時間速度'),btn('pace',data.pace+' ×'))+foot(back)
  }else if(next==='medals'){
   body=hdr(data.medals.length+' / 11',L('Accomplishments','奇趣成就'))+'<div class="medals">'+AWARDS.map(([en,zh,d,z],i)=>'<div class="'+(data.medals.includes(i)?'earned':'locked')+'"><canvas width="124" height="124" data-medal="'+i+'"></canvas><span><b>'+(data.medals.includes(i)?'✓ ':'')+L(en,zh)+'</b>'+L(d,z)+'</span></div>').join('')+'</div>'+foot(back)
  }else if(next==='tally'){
   let caught=g.reason==='caught',perfect=g.jobs.every(j=>j.result==='ok'),tally=(s,k)=>row(s,k+'p');
   body=hdr(heading(),caught?L('Nabbed!','被逮到了！'):g.reason==='noon'?L('Dragged back at noon','正午被押回站'):perfect?L('Right on time!','準時達陣！'):L('Shift settled','本日結算'))+
    tip(L('Clients woken on time','準時叫醒戶數')+'   '+g.jobs.filter(j=>j.result==='ok').length+' / '+g.jobs.length)+'<hr>'+
    tally(L('Base wages','基本工錢'),g.base)+tally(L('On-time bonus','準時獎金'),g.bonus)+tally(L('Wake combo','連擊獎金'),g.streak)+tally(L('Tips & pennies','小費與零錢'),g.tips)+tally(L('Early calls','過早叫醒'),-g.docks)+tally(L('Broken panes','窗戶損壞'),-g.damage)+tally(L('Municipal fines','公物罰款'),-g.fines)+(caught?tally(L('Confiscated','沒收工錢'),-Math.max(0,money(g))):'')+
    '<hr><h2>'+L('Take-home pay','實領工錢')+'  '+g.net+'p</h2>'+tip(g.toasts.map(o=>AWARDS[o.id][data.zh?1:0]).join('  ·  '))+foot(btn('retry',L('Retry day','重玩本日')),primary('bank',L('Collect wages','領取工錢')))
  }else if(next==='shop'){
   body=hdr(L('Station outfitter','報到站裝備鋪'),L('Purse  ','錢包  ')+data.balance+'p')+'<div class="list" style="max-width:460px">'+gear.map(([n,z,d,dz,p],i)=>btn('buy'+i,'<div>'+L(n,z)+'<br><span>'+L(d,dz)+'</span></div><b>'+(data.gear.includes(i)?L('Equipped','已裝備'):p+'p')+'</b>','choice',data.balance<p||data.gear.includes(i))).join('')+'</div>'+foot(btn('title',L('Title','主畫面')),primary('next',L('Day ','第 ')+data.day+L(' →',' 天 →')))
  }else if(next==='finish'){
   body=hdr(L('Friday · Bell Yard','星期五 · 鐘巷'),L('Five mornings done','五天圓滿收工'))+data.series.map((x,i)=>row(L('Day '+(i+1),'第 '+(i+1)+' 天'),x+'p')).join('')+'<hr><h2>'+L('Week’s earnings  ','本週所得  ')+data.total+'p</h2>'+tip(L('Best week  ','最佳紀錄  ')+data.best+'p')+foot(btn('title',L('Title','主畫面')),primary('reset',L('Another week','再玩一週')))
  }else if(next==='reset'){
   body=hdr('Bell Yard',L('New week?','開始新的一週？'))+'<p>'+L('Reset wages and gear. Keep accomplishments and the best week.','重設本週工錢與裝備，保留所有成就和最佳紀錄。')+'</p>'+foot(btn('finish',L('Back','返回')),primary('new',L('Start again','重新開始')))
  }
  menu.innerHTML=title?body:'<section class="sheet '+cls+'">'+body+'</section>';
  let clock=menu.querySelector('.time');if(clock)dial(clock.getContext('2d'),120,133,96,g.min);
  for(let icon of menu.querySelectorAll('[data-medal]'))seal(icon.getContext('2d'),seals,Number(icon.dataset.medal),62,62,61);
  menu.scrollTop=0;let first=menu.querySelector('[data-do="'+focus+'"]')||menu.querySelector('.primary')||menu.querySelector('button');
  if(first)first.focus({preventScroll:true});if(next==='dispatch')dirty=true
 }
 function dispatch(){g.start(data.day,data.gear,data.reduce);g.pace=data.pace;menuPage('dispatch')}
 function action(name){
  if(!name)return;
  if(name==='play')return play();
  if(['help','medals','settings'].includes(name)){prev=state;return menuPage(name)}
  if(name==='back')return menuPage(prev,state);
  if(name==='start')return data.finished?menuPage('finish'):data.day>1?menuPage('shop'):dispatch();
  if(name==='next'||name==='retry')return dispatch();
  if(name==='bank'&&state==='tally'){
   data.balance+=g.net;data.total+=g.net;data.series.push(g.net);
   if(data.day===5){data.finished=true;data.best=Math.max(data.best,data.total)}
   else data.day++;save();menuPage(data.finished?'finish':'shop');return
  }
  if(name==='new'){Object.assign(data,{total:0,balance:0,gear:[],series:[],finished:false,day:1});save();return dispatch()}
  if(name.startsWith('buy')){
   let i=Number(name.slice(3)),cost=gear[i][4];
   if(data.balance>=cost&&!data.gear.includes(i)){data.balance-=cost;data.gear.push(i);save()}return menuPage('shop')
  }
  if(['lang','mute','reduce','pace'].includes(name)){
   if(name==='pace')data.pace=data.pace===1?2:data.pace===2?.5:1;
   else{let k=name==='lang'?'zh':name;data[k]=!data[k]}
   volume();save();if(g){g.reduce=data.reduce;g.pace=data.pace}dirty=true;return menuPage(state,name)
  }
  menuPage(name)
 }
 menu.addEventListener('click',e=>action(e.target.closest('[data-do]')?.dataset.do));
 menu.addEventListener('input',e=>{if(!['volume','sens'].includes(e.target.id))return;data[e.target.id]=Number(e.target.value);volume();save()});
 function newMedal(id){if(data.medals.includes(id))return false;data.medals.push(id);save();return true}
 function resize(){
  if(!a)return;const w=innerWidth,h=innerHeight;
  a.camera.aspect=w/h;a.camera.fov=w<h?78:68;a.camera.updateProjectionMatrix();
  deviceRatio=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2150000/(w*h)));
  r.setPixelRatio(deviceRatio);r.setSize(w,h,false);
  const s=Math.min(devicePixelRatio||1,2);hud.width=Math.round(w*s);hud.height=Math.round(h*s);c.setTransform(s,0,0,s,0,0);dirty=true
 }
 function draw(dt){
  let daylight=a.animate(g,dt);r.clear();r.render(a.scene,a.camera);
  hands.render(dt,{time:g.t,walk:g.walk,charge:g.charge,toss:g.toss,daylight,reduce:data.reduce,gear:data.gear,dx:g.dx/Math.max(dt,.01),dy:g.dy/Math.max(dt,.01)});
  c.clearRect(0,0,innerWidth,innerHeight);
  const edgeX=mouse&&!locked?edge(mouse.x,innerWidth):0,edgeY=mouse&&!locked?edge(mouse.y,innerHeight):0;
  drawHUD(c,innerWidth,innerHeight,g,a,seals,data.zh,touch,{gamepad,edgeX,edgeY});
  view.style.filter=g.wet>0?'blur('+Math.min(4,g.wet*2.5)+'px)':'';
  let feedback=g.stamp?.end>g.t?L(g.stamp.en,g.stamp.zh):'';
  let target=g.hit?.q;
  if(target?.id)feedback+=' '+L('Aiming at Unit ','瞄準第 ')+target.id+L('',' 戶')+(g.hit.dist>5.56?L(', pea range','，可射擊'):'');
  if(feedback!==live.textContent)live.textContent=feedback;
  if(state==='play')audio.ambience(daylight);dirty=false
 }


 function play(){
  clear();audio.resume();audio.play('paper');state='play';menu.hidden=true;art.hidden=true;
  showPads();view.focus({preventScroll:true});last=performance.now();
  if(!touch&&!gamepad&&view.requestPointerLock){
   // Some embedded players disallow capture. The same move handler works either way.
   try{view.requestPointerLock()?.catch?.(()=>{})}catch{}
  }
 }
 function showPads(){
  pads.hidden=!touch;
  if(touch)pads.innerHTML='<div id="stick" role="group" aria-label="'+L('Walk','移動')+'"><i id="knob"></i></div>'+
   [['pause','Ⅱ',L('Pause','暫停')],['slip',L('Slip','工單')],['fast',L('Wait','等待')],['pole',L('Knock','敲窗')],['pea',L('Pea','豌豆')],['spin',L('Twirl','轉竿')]].map(([k,t,name],i)=>'<button class="'+(i>=3?'action ':'')+(i===3?'primary':'')+'" data-pad="'+k+'" aria-label="'+(name||t)+'">'+t+'</button>').join('')
 }
 function release(){
  if(hold||padHold){let a=g.charge>=.985?'whack':'tap';hold=padHold=false;g.charge=0;g.act(a)}
 }
 function steer(evt){
  let knob=$('knob');if(!knob)return;
  let b=$('stick').getBoundingClientRect(),x=(evt.clientX-b.left-b.width*.5)/(b.width*.365),y=(evt.clientY-b.top-b.height*.5)/(b.height*.365),n=Math.max(Math.hypot(x,y),1);
  joy.x=x/n;joy.z=-y/n;knob.style.transform='translate('+joy.x*b.width*.31+'px,'+-joy.z*b.height*.31+'px)'
 }
 function down(e){
  if(state!=='play')return;
  if(e.pointerType==='touch'&&!touch){touch=true;showPads()}
  let pad=e.target.dataset.pad||(e.target.id==='stick'?'stick':null);
  if(!pad&&e.target!==view)return;
  e.preventDefault();
  if(pad==='pause'||pad==='slip'){menuPage(pad);return}
  if(!locked)try{e.target.setPointerCapture(e.pointerId)}catch{}
  if(!pad)pad=e.pointerType==='touch'?'look':e.button===2?'pea':e.button===0?'pole':null;
  if(!pad)return;
  ptr[e.pointerId]={pad,x:e.clientX,y:e.clientY,dist:0};
  if(pad==='pole')hold=true;
  if(pad==='pea')shoot();
  if(pad==='stick')steer(e);
  buttons[pad]=true
 }
 function move(e){
  if(state!=='play')return;
  if(e.pointerType==='mouse'){
   // Capture can freeze clientX/Y. Without capture, CSS pixels are consistent
   // between high-DPI screens and movementX/Y can be missing or quantized.
   let x=e.clientX,y=e.clientY;
   if(locked||!Number.isFinite(x+y)){
    if(locked)lockedPointerMoves=true;
    lookX+=(e.movementX||0)*mouseScale;lookY+=(e.movementY||0)*mouseScale;
   }else{
    if(mouse){
     lookX+=(x-mouse.x)*mouseScale;lookY+=(y-mouse.y)*mouseScale
    }else if(e.movementX||e.movementY){
     lookX+=(e.movementX||0)*mouseScale;lookY+=(e.movementY||0)*mouseScale
    }
    mouse={x,y}
   }
   return
  }
  let d=ptr[e.pointerId];
  if(!d)return;
  if(d.pad==='stick')steer(e);
  if(d.pad==='look'){
   let x=e.clientX-d.x,y=e.clientY-d.y;
   d.dist+=Math.abs(x)+Math.abs(y);d.x=e.clientX;d.y=e.clientY;
   if(d.dist>5){
    let f=2.86/Math.min(innerWidth,innerHeight);lookX+=x*f;lookY+=y*f
   }
  }
 }
 function up(e){
  const d=ptr[e.pointerId];if(!d)return;
  if(d.pad==='stick'){joy.x=joy.z=0;if($('knob'))$('knob').style.transform=''}
  if(d.pad==='pole'){
   if(e.type==='pointerup')release();else{hold=false;g.charge=0}
  }
  buttons[d.pad]=false;delete ptr[e.pointerId]
 }
 addEventListener('pointerdown',down);addEventListener('pointermove',move);
 // Some captured-pointer implementations only deliver legacy mouse events.
 // Once a captured PointerEvent arrives, skip its compatibility events.
 addEventListener('mousemove',e=>{
  if(locked&&!lockedPointerMoves&&state==='play'){
   lookX+=(e.movementX||0)*mouseScale;lookY+=(e.movementY||0)*mouseScale
  }
 });
 addEventListener('pointerup',up);addEventListener('pointercancel',up);
 view.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')mouse=null});
 view.addEventListener('pointerenter',e=>{
  if(state==='play'&&!locked&&e.pointerType==='mouse')mouse={x:e.clientX,y:e.clientY}
 });
 document.addEventListener('pointerlockchange',()=>{
  const next=document.pointerLockElement===view;
  mouse=null;lockedPointerMoves=false;
  if(next&&state!=='play'){document.exitPointerLock?.();return}
  if(state==='play'&&locked&&!next)menuPage('pause');locked=next
 });
 view.addEventListener('contextmenu',e=>e.preventDefault());
 const mapping=['Space','KeyE','KeyR','KeyQ','KeyF','KeyW','KeyS','KeyA','KeyD','KeyP','KeyM','Tab','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];
 addEventListener('keydown',e=>{
  let k=e.code;
  if(state==='boot'||e.metaKey||e.ctrlKey||e.altKey)return;
  if(state!=='play'){
   if((k==='KeyQ'||k==='KeyP')&&(state==='slip'||state==='pause')&&!e.repeat){e.preventDefault();return play()}
   if(k==='Escape'&&!e.repeat){e.preventDefault();
    if(state==='pause'||state==='slip')play();else if(['settings','medals','help'].includes(state))action('back');
    else if(state==='dispatch'||state==='shop'||state==='finish')menuPage('title');else if(state==='reset')menuPage('finish')
   }
   if((k==='ArrowUp'||k==='ArrowDown')&&e.target.tagName!=='INPUT'){e.preventDefault();nav(k==='ArrowUp'?-1:1)}
   return
  }
  if(!mapping.includes(k))return;
  e.preventDefault();if(e.repeat)return;keys[k]=true;
  if(k==='KeyQ'||k==='Tab')menuPage('slip');else if(k==='Escape'||k==='KeyP')menuPage('pause');
  else if(k==='KeyM'){data.mute=!data.mute;volume();save();g.note(data.mute?'Sound off':'Sound on',data.mute?'已靜音':'已開啟音效')}
  else if(k==='Space')hold=true;else if(k==='KeyE')shoot();else if(k==='KeyR')g.act('swoosh')
 });
 addEventListener('keyup',e=>{
  if(state==='play'&&e.code==='Space'&&keys.Space)release();keys[e.code]=false
 });
 function nav(direction){
  let b=[...menu.querySelectorAll('button:enabled,input')];if(!b.length)return;let i=b.indexOf(document.activeElement);
  b[(i+direction+b.length)%b.length].focus()
 }
 function padInput(){
  let p;try{p=Array.from(navigator.getGamepads?.()||[]).find(k=>k?.connected)}catch{}
  if(!p){
   if(padHold){padHold=false;g.charge=0}oldPad=[];gamepad=false;return {}
  }
  gamepad=true;
  let pressed=p.buttons.map(x=>x.pressed||x.value>.46),hit=i=>pressed[i]&&!oldPad[i],dead=x=>Math.abs(x||0)<.16?0:Math.sign(x)*(Math.abs(x)-.16)/.84;
  if(state==='play'){
   if(hit(9))menuPage('pause');else if(hit(3))menuPage('slip');else{
    if(hit(6))padHold=true;if(!pressed[6]&&padHold)release();
    if(hit(2))g.act('swoosh');if(hit(7))g.act('shoot')
   }
  }else if(state!=='boot'){
   if(hit(12)||hit(14))nav(-1);if(hit(13)||hit(15))nav(1);
   if(hit(0)||hit(9))document.activeElement?.click();
   if(hit(1)){if(['pause','slip'].includes(state))play();else if(['help','settings','medals'].includes(state))action('back')}
  }
  oldPad=pressed;
  return {x:dead(p.axes[0]),z:-dead(p.axes[1]),lx:dead(p.axes[2]),ly:dead(p.axes[3]),fire:pressed[7],spin:pressed[2],fast:pressed[1],run:pressed[4]}
 }
 function shoot(){
  // A move and click can arrive between two frames. Shoot along the new sightline.
  if(lookX||lookY){g.turn(lookX*data.sens,lookY*data.sens);lookX=lookY=0}
  g.act('shoot')
 }
 function edge(pos,span){
  const band=Math.min(30,span*.035);
  return clamp((pos-span+band)/band,0,1)-clamp((band-pos)/band,0,1)
 }
 function frame(now){
  let dt=clamp((now-last)*.001,.001,.085);last=now;
  let pad=padInput();
  if(state==='play'){
   let key=k=>keys[k]?1:0;
   // A confined preview still needs access to the gate behind the player.
   if(mouse&&!locked){
    lookX+=dt*edge(mouse.x,innerWidth)*2.15;
    lookY+=dt*edge(mouse.y,innerHeight)*1.45
   }
   let input={
    x:key('KeyD')-key('KeyA')+joy.x+(pad.x||0),z:key('KeyW')-key('KeyS')+joy.z+(pad.z||0),
    lookX:(lookX+dt*(key('ArrowRight')-key('ArrowLeft')+(pad.lx||0))*2.16)*data.sens,
    lookY:(lookY+dt*(key('ArrowDown')-key('ArrowUp')+(pad.ly||0))*1.7)*data.sens,
    fast:buttons.fast||key('KeyF')||pad.fast,run:key('ShiftLeft')||key('ShiftRight')||Math.hypot(joy.x,joy.z)>.9||pad.run,
    hold:hold||padHold,spin:key('KeyR')||buttons.spin||pad.spin,fire:buttons.pea||key('KeyE')||pad.fire
   };
   lookX=lookY=0;
   g.update(dt,input);
   if(state==='play')draw(dt);
   if(g.t>2&&dt>.034)tooSlow++;else tooSlow=Math.max(0,tooSlow-.33);
   if(tooSlow>45&&deviceRatio>.73){
    deviceRatio=Math.max(.72,deviceRatio*.84);r.setPixelRatio(deviceRatio);r.setSize(innerWidth,innerHeight,false);tooSlow=0
   }
  }else if(g&&dirty&&state!=='title'&&art.hidden)draw(0);
  requestAnimationFrame(frame)
 }
 addEventListener('blur',()=>{if(state==='play')menuPage('pause')});
 document.addEventListener('visibilitychange',()=>{if(state==='play'&&document.hidden)menuPage('pause')});
 addEventListener('resize',resize);
 view.addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='play')menuPage('pause');warn(L('Graphics suspended. Waiting for recovery…','圖形暫停，等待復原中…'))});
 view.addEventListener('webglcontextrestored',()=>{$('warning').hidden=true;resize()});
 try{
  await Promise.all([art.decode(),seals.decode(),$('tiles').decode(),document.fonts.load('700 20px BellYardTC','敲窗人').catch(()=>{}),document.fonts.load('800 20px Barlow').catch(()=>{})]);
  r=new THREE.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance',alpha:false});r.autoClear=false;r.localClippingEnabled=true;
  a=makeAlley($('tiles'));hands=createHands(r,a.env,a);
  g=makeGame(a,hands,audio,()=>menuPage('tally'),newMedal);
  resize();menuPage('title');requestAnimationFrame(frame);
  // Compile and upload before the shift clock starts.
  setTimeout(()=>{if(state!=='play'&&dirty)draw(0)},120)
 }catch(e){console.error(e);warn(L('Open the complete game in a WebGL 2 browser with hardware acceleration enabled.','請用已開啟硬體加速且支援 WebGL 2 的瀏覽器開啟完整遊戲。'))}
})();

