(() => {
'use strict';
const $=id=>document.getElementById(id), ui=$('ui'), dialog=$('popup'), canvas=$('world'), ctx=canvas.getContext('2d');
const hugs=['bear','frog','panda','robot'], friends=['dumpling','kitten','starship','cloud','puppy'], skies=['morning','sunset','twilight'];
const needs={frog:1,cloud:2,sunset:3,panda:4,puppy:5,twilight:7,robot:9};
const names={
 bear:['Honey Bear','蜂蜜熊'],frog:['Froggy','呱呱蛙'],panda:['Red Panda','小熊貓'],robot:['Beep','嗶嗶機器人'],
 dumpling:['Sleepy Dumpling','瞌睡包'],kitten:['Paper Plane Kitty','紙飛機小貓'],cloud:['Cloud Puff','棉花雲'],puppy:['Wiggly Pup','搖尾小狗'],starship:['Starship Plush','星艦玩偶'],
 morning:['Morning','晴空'],sunset:['Sunset','夕陽'],twilight:['Twilight','星夜'],
 grace:['Graceful Hug','完美擁抱'],wobble:['Wobbly Save','搖搖抱'],early:['Boop & Tumble','碰鼻翻滾'],late:['Lap Pileup','滾成一團'],
 play:['Play','開始'],album:['Hug Album','擁抱相簿'],help:['How to play','玩法說明'],pause:['Pause','暫停'],paused:['Paused','暫停中'],settings:['Settings','設定'],
 home:['Home','回首頁'],close:['Close','關閉'],back:['Back','返回'],on:['On','開'],off:['Off','關'],yes:['Got it!','知道了！'],
 mute:['Mute','靜音'],sound:['Turn sound on','開啟音效'],volume:['Volume','音量'],assist:['Side view','側面小視窗'],low:['Reduce motion','減少動態效果'],
 choose:['Pick a pair','選擇夥伴'],hug:['Your hugger','你的角色'],friend:['Falling friend','從天而降的夥伴'],sky:['Sky','天空'],
 start:['Look up!','抬頭看！'],resume:['Resume','繼續'],again:['Again','再一次'],next:['Next friend','下一位'],change:['Change pair','更換夥伴'],
 tap:['Tap or press Space to hug','點一下或按空白鍵擁抱'],hold:['Release on the heart','看到愛心就放開'],now:['Hug now!','快抱住！'],release:['Let go!','放開！'],
 new:['New photo','新照片'],tumble:['Joyful Tumble','歡樂翻滾'],pair:['Play this pair','一起玩'],restart:['Restart','重新開始']
};
const hints={
 dumpling:['Watch for the puff of steam.','等包子冒出蒸氣。'],kitten:['Wait for the flip to finish.','等小貓翻完一圈。'],
 cloud:['Let the breeze carry Puff in.','等微風把棉花雲吹進懷裡。'],puppy:['Wait for the second dip.','等小狗第二次往下掉。'],
 starship:['Catch it on the second puff.','第二次噴氣時，抱住星艦。']
};
const icons={
 play:'<path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="4" d="M7 4L20 12 7 20Z"/>',
 album:'<g stroke="#803b25" stroke-width="1.65" stroke-linejoin="round"><rect x="4" y="3" width="17" height="20" rx="3" fill="#ffdeb1"/><rect x="4" y="1" width="17" height="19" rx="3" fill="#ff7d61"/><path d="M8 1V20M2 6H6M2 11H6M2 16H6" stroke-linecap="round"/><path d="M14.5 8C11 4 7 10 14.5 15C22 10 18 4 14.5 8" fill="#fff7db" stroke="none"/></g>',
 heart:'<path d="M12 21C-9 6 7 -1 12 6C17 -1 33 6 12 21Z" fill="#ff7058" stroke="#b03c28" stroke-width="1.5"/>',
 mute:'<path d="M2 9H6L12 4V20L6 15H2Z" fill="currentColor"/><path d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/>',
 sound:'<path d="M2 9H6L12 4V20L6 15H2Z" fill="currentColor"/><path d="M16 9L22 15M16 15L22 9" stroke="#db5041"/>',
 settings:'<path fill="currentColor" stroke-width="1.8" d="M10 2H14L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5Z"/><circle cx="12" cy="12" r="4" stroke="none" fill="#ffefd1"/>',
 help:'<circle cx="12" cy="12" r="11" fill="currentColor" stroke="none"/><path d="M8.6 9C8.8 4 16 4 15.5 9C15.5 12 12 11 12 14M12 18V17.8" stroke="#fff4da" stroke-width="2.7"/>',
 pause:'<path d="M8 5V19M16 5V19" stroke-width="5"/>',
 close:'<path d="M5.5 5.5L18.5 18.5M5.5 18.5L18.5 5.5" stroke-width="3.8"/>',
 back:'<path d="M20 12H4L12 4M4 12L12 20" stroke-width="3.5"/>',
 home:'<path d="M2 11L12 3L22 11M5 9V21H10V15H14V21H19V9" fill="currentColor"/>',
 change:'<path d="M3 7H20L16 3M21 17H4L8 21" stroke-width="3.3"/>',
 next:'<path d="M3 12H20L13 5M20 12L13 19" stroke-width="3.3"/>',
 check:'<path d="M4 12L10 18L20 6" stroke-width="4"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2.5" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0V10"/>',
 assist:'<rect x="2" y="4" width="20" height="16" rx="4"/><path d="M14 5V19M18 9V10M18 14V15"/>',
 again:'<path d="M4 11A8 8 0 1 1 6 18M4 4V11H11" stroke-width="3"/>',
 photo:'<rect x="2" y="5" width="20" height="16" rx="3"/><circle cx="12" cy="13" r="4"/><path d="M8 5L9 3H15L16 5"/>'
};
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${icons[id]||''}</svg>`;
const prefs='hugger.sky.v1';
let stored={},writable=true;
try{stored=JSON.parse(localStorage.getItem(prefs))||{};}catch{writable=false;}
const book=Object.create(null);
for(const [k,p] of Object.entries(stored.book||{})){
 if(!p||!skies.includes(p.sky)||!['grace','early','late'].includes(p.kind))continue;
 const [a,b,m]=k.split('.');
 if(hugs.includes(a)&&friends.includes(b)&&['grace','tumble'].includes(m))book[k]={sky:p.sky,kind:p.kind};
}
let total=Number.isSafeInteger(stored.total)?Math.max(0,stored.total):0;
const available=id=>total>=(needs[id]||0);
const choose=(id,arr)=>arr.includes(id)&&available(id)?id:arr[0];
const s={
 screen:'home',hug:choose(stored.hug,hugs),friend:choose(stored.friend,friends),sky:choose(stored.sky,skies),
 lang:stored.lang==='zh'?1:0, muted:!!stored.muted,assist:stored.assist!==false,
 low:stored.low??matchMedia('(prefers-reduced-motion: reduce)').matches,volume:Number.isFinite(stored.volume)?Math.min(1,Math.max(0,stored.volume)):.7,
 open:0,elapsed:0,result:'',after:0,safe:0
};
let panel='',page=s.hug,selection='',returnFocus='',albumOrigin='home',modalFocus='',held=null;
let width=0,height=0,time=0,clock=0,dirty=true,previous=0,roundPhoto=false,reward='',earlier=false,contact=false;
const say=(en,zh)=>s.lang?zh:en;
const name=id=>names[id][s.lang];
const fx=id=>HugSound.play(id,s.hug,s.friend);
const speak=text=>{$('status').textContent=text;};
const cue=()=>hints[s.friend][s.lang];
const language=()=>say('繁體中文','English');
const score=()=>Object.keys(book).length;
function save(){
 try{
  const {hug,friend,sky,muted,assist,low,volume}=s;
  localStorage.setItem(prefs,JSON.stringify({hug,friend,sky,muted,assist,low,volume,lang:s.lang?'zh':'en',total,book}));
  writable=true;
 }catch{writable=false;}
}
function preferences(){
 document.documentElement.lang=s.lang?'zh-Hant':'en';
 document.body.classList.toggle('low',!!s.low);
 document.body.dataset.sky=s.sky;
 document.title=say('Hugger','Hugger 抱抱樂')+' · Jolly Chubby Studio';
 HugSound.volume(s.volume);
 if(s.muted)HugSound.mute(true);
 dirty=true;
}
function round(id,content=icon(id),label=name(id),extra=''){
 return `<button class="cream round ${id}" data-do="${id}" title="${label}" aria-label="${label}" ${extra}>${content}</button>`;
}
const langButton=()=>round('lang',say('繁','EN'),language());
const audioButton=()=>round(s.muted?'sound':'mute');
const btn=(id,type='cream',ico='',title=name(id))=>`<button class="${type}" data-do="${id}">${ico?icon(ico):''}${title}</button>`;
const sprite=(id,sz=180)=>`<canvas width="${sz}" height="${sz}" aria-hidden="true" data-id="${id}"></canvas>`;
function portraits(root){
 for(const el of root.querySelectorAll('[data-id]')){
  const id=el.dataset.id,size=Math.min(el.height,el.width);
  Plush.draw(el.getContext('2d'),id,el.width/2,el.height*.5,size*(hugs.includes(id)?1.02:.945),0,.15,id==='dumpling'?'sleep':'happy');
 }
}
function focusButton(action){
 if(!action)return;
 const root=panel?dialog:ui;
 const target=[...root.querySelectorAll('[data-do]')].find(el=>el.dataset.do===action);
 target?.focus({preventScroll:true});
}
function home(){
 ui.innerHTML=`<header>${btn('album','cream album','album')}<div class="row">${langButton()}${audioButton()}${round('settings')}</div></header>
 <section class="title"><h1><img src="art/hugger.webp" draggable="false" alt="Hugger"></h1>
 ${btn('play','primary','play')}${btn('help','help','help')}</section>`;
}
function unlockText(id){
 const n=needs[id]-total;
 return say(`${name(id)} joins after ${n} more ${n===1?'round':'rounds'}.`,`再玩 ${n} 次就能解鎖${name(id)}。`);
}
function group(key,list){
 return `<section class="group"><h3>${name(key)}<span>${name(s[key])}</span></h3><div class="choices" role="group" aria-label="${name(key)}">`+
 list.map(id=>{
 const lock=!available(id),active=s[key]===id,sky=key==='sky';
 return `<button class="choice ${sky?'sky-choice':''} ${lock?'locked':''}" data-do="pick.${key}.${id}" title="${name(id)}" aria-label="${lock?unlockText(id):name(id)}" aria-pressed="${active}">
 ${sky?`<span class="swatch" style="background-image:var(--${id})"></span>`:sprite(id)}
 ${lock||active?`<span class="badge">${icon(lock?'lock':'check')}</span>`:''}</button>`;
 }).join('')+'</div></section>';
}
function picker(){
 ui.innerHTML=`<div class="screen"><div class="sheet picker"><div class="sheet-top">${round('back')}<h2>${name('choose')}</h2>${langButton()}</div>
 ${group('hug',hugs)}${group('friend',friends)}${group('sky',skies)}
 <div id="tip" role="status" class="tip">${cue()}</div>
 <div class="pickFoot">${round('album')}${btn('start','primary','play')}${round('help')}</div></div></div>`;
 portraits(ui);
}
function album(){
 const tiles=[];
 for(const friend of friends)for(const kind of ['grace','tumble']){
  const key=[page,friend,kind].join('.'),photo=book[key];
  const label=name(friend)+' · '+name(photo?photo.kind:kind);
  tiles.push(`<button class="photo ${photo?'':'empty'}" title="${label}" aria-label="${label}" data-do="photo.${key}">
  ${photo?`<canvas width="300" height="254" data-shot="${key}" style="background-image:var(--${photo.sky})"></canvas>`:`<canvas width="300" height="254" data-id="${friend}"></canvas>`}
  ${!photo?`<span class="stamp">${icon(kind==='grace'?'heart':'lock')}</span>`:''}
  ${name(photo?photo.kind:kind)}</button>`);
 }
 ui.innerHTML=`<div class="screen"><div class="sheet album-sheet">
 <div class="sheet-top">${round('back')}<h2>${name('album')}<small>${score()} / 40</small></h2>${langButton()}</div>
 <div class="tabs">${hugs.map(id=>`<button class="tab" aria-pressed="${page===id}" data-do="tab.${id}">${sprite(id,130)}${name(id)}</button>`).join('')}</div>
 <p class="note">${writable?say('Save a hug and a tumble with each friend.','和每位夥伴都拍一張擁抱照和一張翻滾照。'):say('Storage is unavailable. Photos last until you leave.','無法儲存。離開遊戲後照片就會消失。')}</p>
 <div class="photos">${tiles.join('')}</div></div></div>`;
 portraits(ui);photos(ui);
}
function photos(root){
 for(const el of root.querySelectorAll('[data-shot]')){
   const key=el.dataset.shot,[hug,friend]=key.split('.');
   Stage.pair(el.getContext('2d'),hug,friend,el.width/2,el.height*.514,el.width*.94,1,book[key].kind,1,true);
 }
}

function controls(){
 if(s.result){
   const message=s.friend==='starship'?{
    grace:say('Soft landing confirmed.','軟著陸成功！'),
    early:say('Houston, we have a boop.','休士頓，我們撞到鼻子了。'),
    late:say('New landing site found. Your lap!','發現新降落點！就在你腿上。'),
    wobble:say('A little turbulence. All fluff accounted for.','有點顛簸，棉花一朵都沒掉。')
   }[s.result]:{
    grace:say('Just in time for a squeeze.','剛剛好，抱緊緊。'),
    early:say('A little early. Two giggling friends!','早了一點，兩個人都笑翻了！'),
    late:say('Straight into your lap!','晚了一點，剛好掉進懷裡！'),
    wobble:earlier?say('A little early, but you held on!','早了一點，還是抱住了！'):say('A little late, but you held on!','晚了一點，還是抱住了！')
   }[s.result];
   const extra=reward?say('Unlocked ','解鎖了')+name(reward):roundPhoto?name('new'):'';
   ui.innerHTML=`<header>${round('home')}<div class="row">${langButton()}${audioButton()}${round('album')}</div></header>
   <section class="outcome"><div class="pop sticker"><h2>${name(s.result)}</h2><p>${message}</p></div></section>
   <div class="results row pop">
    ${extra?btn(reward?'change':'album','gift',reward?'heart':'photo',extra):''}
    <div class="row">${round('change')}${btn('again','cream','again')}${btn('next','primary','next')}</div>
   </div>`;
   speak(name(s.result)+' '+message+' '+extra);
 }else{
   ui.innerHTML=`<button class="surface" id="catch" data-do="catch" aria-label="${name('tap')}"></button>
   <div class="sr">${name(s.friend)}<small>${cue()}</small></div>
   <header>${round('pause')}<div class="row">${audioButton()}${round('assist',icon('assist'),name('assist'),`aria-pressed="${s.assist}"`)}</div></header>
   <div class="hint" id="hint"></div>`;
   hint();
 }
}
function hint(){
 const el=$('hint');if(!el)return;
 const zone=Flight.judge(s.friend,s.elapsed)==='grace';
 const msg=zone?(held!==null?'release':'now'):(held!==null?'hold':'tap');
 if(el.dataset.msg!==msg){
   el.dataset.msg=msg;el.classList.toggle('now',zone);
   el.innerHTML=msg==='tap'
     ? (matchMedia('(pointer:coarse)').matches?say('Tap to hug','點一下抱抱'):say('<span>[ SPACE ]</span> HUG','<span>[ 空白鍵 ]</span> 抱抱'))
     : (zone?icon('heart'):'')+name(msg);
   if(zone)speak(name(msg));
 }
}
function drawUI(focus=''){
 const top=ui.querySelector('.screen')?.scrollTop||0;
 preferences();
 if(s.screen==='home')home();
 if(s.screen==='picker')picker();
 if(s.screen==='album')album();
 if(s.screen==='game'){
   if(s.result&&s.after<1.45)ui.replaceChildren();else controls();
 }
 if(focus&&ui.querySelector('.screen'))ui.querySelector('.screen').scrollTop=top;
 focusButton(focus);
}
function go(screen,focus=''){
 if(panel)hidePanel(false);
 held=null;HugSound.stop();
 s.screen=screen;
 if(screen!=='game')s.result='';
 drawUI(focus);
}
function showPanel(kind,focus){
 if(!panel){
   modalFocus=document.activeElement?.dataset?.do||returnFocus;
   held=null;HugSound.stop();
 }
 panel=kind;
 let title=name(kind==='photo'?'album':kind),html='';
 const toggle=key=>`<div class="setting"><span>${name(key)}</span><button data-do="${key}" class="cream" aria-label="${name(key)}" aria-pressed="${!!s[key]}">${name(s[key]?'on':'off')}</button></div>`;
 if(kind==='help'){
  html=`<div class="demo">${sprite('starship') }${icon('next')}${icon('heart')}${icon('next')}${sprite('bear')}</div>
  <p>${say('Watch your friend slow down above the hugger. When the heart appears, tap the sky or press Space.','看著夥伴在頭頂上方慢慢停下來。愛心出現時，點一下天空或按空白鍵。')}</p>
  <p>${say('Hold to spread the hugger’s paws, then release on the heart. The golden stripe in the side view marks the same moment.','按住讓角色張開雙臂，看到愛心再放開。側面小視窗裡的金色帶子就是擁抱的時機。')}</p>
  <p>${say('Too soon or too late? Enjoy a tumble! Every round brings a new friend or sky a little closer.','太早或太晚都會一起笑著翻滾！多玩幾次就能解鎖新夥伴和天空。')}</p>
  <div class="row">${btn('yes','primary')}</div>`;
 }else if(kind==='photo'){
   const [hug,friend,moment]=selection.split('.'),p=book[selection],lock=[hug,friend].find(id=>!available(id));
   title=name(p?p.kind:moment);
   html=`<p>${name(hug)} ＋ ${name(friend)}</p>
   ${p?`<canvas class="snapshot" data-shot="${selection}" width="740" height="637" style="background-image:var(--${p.sky})"></canvas>`:`<div class="demo">${sprite(hug)}${icon('heart')}${sprite(friend)}</div><p>${lock?unlockText(lock):moment==='grace'?say('Catch your friend on the heart to save this photo.','在愛心出現時抱住夥伴，就能得到這張照片。'):say('Hug a little too soon or let your friend fall into your lap.','提早抱抱，或是讓夥伴直接掉到你懷裡。')}</p>`}
   <div class="row">${lock?btn('yes'):btn('pair','primary','play')}</div>`;
 }else{
   html=`<div class="setting"><span>${say('Language','語言')}</span>${langButton()}</div>
   <div class="setting">${audioButton()}<label for="volume">${name('volume')}</label><input type="range" min="0" max="100" value="${Math.round(s.volume*100)}" id="volume"></div>
   ${toggle('assist')}${toggle('low')}
   ${kind==='paused'?`<div class="row">${round('home')}${round('change')}${round('restart',icon('again'))}${btn('resume','primary','play')}</div>`:
   `<p class="note">Jolly Chubby Studio · Hugger</p><div class="row">${btn('yes','primary')}</div>`}`;
 }
 dialog.innerHTML=`<div class="sheet-top"><h2 id="heading">${title}</h2>${round('close')}</div>${html}`;
 portraits(dialog);photos(dialog);
 if(!dialog.open)dialog.showModal();
 focusButton(focus|| (kind==='paused'?'resume':kind==='help'||kind==='settings'?'yes':'close'));
}
function hidePanel(restore=true){
 panel='';dialog.close();dialog.replaceChildren();
 previous=performance.now();dirty=true;
 if(restore)focusButton(s.screen==='game'&&!s.result?'catch':modalFocus);
}
function start(){
 if(panel)hidePanel(false);
 HugSound.stop();held=null;clock=-.82;contact=false;roundPhoto=false;reward='';
 Object.assign(s,{screen:'game',elapsed:0,open:0,result:'',after:0});
 previous=performance.now();save();drawUI();fx('start');
 speak(name(s.friend)+'. '+cue()+' '+name('tap'));
}
function resolve(){
 if(s.screen!=='game'||s.result||panel)return;
 held=null;s.result=Flight.judge(s.friend,s.elapsed);s.after=0;
 earlier=s.elapsed<Flight.duration(s.friend);
 ui.replaceChildren();fx('close');dirty=true;
}
function land(){
 contact=true;fx(s.result);total++;
 reward=Object.keys(needs).find(key=>needs[key]===total)||'';
 if(s.result!=='wobble'){
   const key=[s.hug,s.friend,s.result==='grace'?'grace':'tumble'].join('.');
   if(!book[key]){book[key]={kind:s.result,sky:s.sky};roundPhoto=true;}
 }
 save();
}
function openAlbum(){
 albumOrigin=s.screen==='game'?'picker':s.screen;page=s.hug;
 go('album');
}
function next(){
 const rotation=friends.filter(available);
 s.friend=rotation[(rotation.indexOf(s.friend)+1)%rotation.length];start();
}
function pause(){
 if(!panel&&s.screen==='game'&&!s.result)showPanel('paused');
}
function action(key){
 const [id,group,value]=key.split('.');
 returnFocus=key;
 if(id==='catch'){
  if(s.screen==='game'&&!s.result&&!panel)resolve();return;
 }
 if(id==='pick'){
   if(!available(value)){$('tip').textContent=unlockText(value);fx('tap');return;}
   s[group]=value;save();drawUI(key);fx('select');return;
 }
 if(id==='lang'||id==='assist'||id==='low'||id==='sound'||id==='mute'){
   let focus=id;
   if(id==='lang')s.lang=1-s.lang;
   else if(id==='mute'||id==='sound'){
     s.muted=!s.muted;HugSound.mute(s.muted);focus=s.muted?'sound':'mute';
     if(!s.muted&&!s.volume)s.volume=.7;
   }else s[id]=!s[id];
   save();drawUI(focus);
   if(panel)showPanel(panel,focus);
   fx('tap');return;
 }
 switch(id){
   case 'tab':page=group;drawUI(key);break;
   case 'photo':selection=key.slice(6);showPanel('photo');break;
   case 'help':case 'settings':showPanel(id);break;
   case 'resume':case 'yes':case 'close':hidePanel();break;
   case 'pause':pause();break;
   case 'album':openAlbum();break;
   case 'back':go(s.screen==='album'?albumOrigin:'home',s.screen==='album'?'album':'play');break;
   case 'home':go('home');break;
   case 'play':case 'change':go('picker');break;
   case 'next':next();return;
   case 'pair':[s.hug,s.friend]=selection.split('.');start();return;
   case 'start':case 'again':case 'restart':start();return;
 }
 fx('tap');
}


function update(now){
 const dt=Math.max(0,Math.min(.12,(now-previous)/1000));previous=Math.max(now,previous);
 if(panel||document.hidden)return;
 time+=dt;
 if(s.screen!=='game')return;
 if(s.result){
   const before=s.after;s.after+=dt;
   if(!contact&&s.after>=Flight.impactAt(s.result))land();
   if(before<1.45&&s.after>=1.45){
     controls();
     if(reward)fx('unlock');else if(roundPhoto)fx('photo');
   }
   return;
 }
 const from=clock;clock+=dt;s.elapsed=Math.max(0,clock);
 s.open+=((held===null?0:1)-s.open)*(1-Math.exp(-dt*11));
 const cues={dumpling:[[3.96,'steam']],kitten:[[3.51,'flip']],puppy:[[3.06,'dip']],cloud:[[1.5,'gust'],[3.28,'gust']],starship:[[2.77,'puff'],[4.61,'puff']]};
 for(const [at,event] of cues[s.friend])if(from<at&&clock>=at)fx(event);
 if(clock>=Flight.duration(s.friend)+1)resolve();
 else hint();
}
function frame(now){
 update(now);
 const active=s.screen==='game'&&(!s.result||s.after<3);
 if(dirty||(!panel&&(active||(!s.low&&(s.screen==='game'||s.screen==='home'))))){
   Stage.render(ctx,width,height,s,time);dirty=false;
 }
 requestAnimationFrame(frame);
}
function resize(){
 const pixel=Math.min(2,devicePixelRatio||1);
 width=canvas.clientWidth;height=canvas.clientHeight;
 canvas.width=Math.round(width*pixel);canvas.height=Math.round(height*pixel);
 ctx.setTransform(pixel,0,0,pixel,0,0);
 const edges=getComputedStyle(ui.querySelector('header')||ui);
 s.safe=parseFloat(edges.top)||12;s.right=parseFloat(edges.right)||0;
 s.bottom=parseFloat(getComputedStyle(ui).getPropertyValue?.('--bottom'))||0;
 dirty=true;
}
function begin(token){
 if(panel||s.result||held!==null||s.screen!=='game')return;
 held=token;fx('open');hint();
}
function release(token){
 if(held!==token)return;
 update(performance.now());resolve();
}
document.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 HugSound.unlock();
 if(e.target.id!=='catch')return;
 e.preventDefault();e.target.setPointerCapture(e.pointerId);begin(e.pointerId);
});
document.addEventListener('pointerup',e=>release(e.pointerId));
document.addEventListener('contextmenu',e=>{if(e.target.id==='catch')e.preventDefault();});
function cancel(e){
 if(held!==e.pointerId)return;
 held=null;pause();
}
document.addEventListener('pointercancel',cancel);
document.addEventListener('lostpointercapture',cancel);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 if(b.dataset.do==='catch'&&e.detail!==0)return;
 action(b.dataset.do);
});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return;
 if(panel)return;
 if(e.key==='Escape'){
   if(!e.repeat){
     if(s.screen==='game'&&!s.result)pause();
     else if(s.screen==='album'||s.screen==='picker')action('back');
     else if(s.result&&s.after>1.45)action('change');
   }
   e.preventDefault();return;
 }
 if(e.code!=='Space'&&e.key!==' ')return;
 if((s.screen!=='game'||s.result)&&e.target.tagName==='BUTTON'&&e.target.id!=='catch'&&e.target.matches(':focus-visible'))return;
 e.preventDefault();if(e.repeat)return;
 HugSound.unlock();
 if(s.screen==='game'&&!s.result)begin('key');
 else if(s.screen==='game'&&s.after>=1.45)start();
 else if(s.screen==='home')action('play');
 else if(s.screen==='picker')start();
});
document.addEventListener('keyup',e=>{
 if(held==='key'&&(e.code==='Space'||e.key===' ')){e.preventDefault();release('key');}
});
dialog.addEventListener('cancel',e=>{e.preventDefault();hidePanel();});
dialog.addEventListener('input',e=>{
 if(e.target.id!=='volume')return;
 s.volume=Number(e.target.value)/100;
 HugSound.volume(s.volume);save();
});
dialog.addEventListener('change',e=>{if(e.target.id==='volume')fx('select');});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pause();HugSound.stop();}
 previous=performance.now();
});
window.addEventListener('resize',resize);
drawUI();resize();previous=performance.now();requestAnimationFrame(frame);
})();
