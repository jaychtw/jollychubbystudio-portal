(function () {
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const C=window.Cottage, icon=window.petIcon, hat=window.petHat, A=window.PetAudio;
const home=$('#home'), pet=$('#stroke'), wish=$('#wish'), modal=$('#modal'), page=$('.page'), area=$('#activity');
const dismiss=$('#dismiss');
const key='petal-cottage.intl.v1', langKey='petal-cottage.intl.lang';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let state=C.create(), saved=true, busy='', cleanup, returnFocus, animationTimer, toastTimer;
const locale=value=>{
  if(/^zh(?:-tw|-hant(?:-[a-z]{2})?|-hk|-mo)?$/i.test(value))return 'zh-TW';
  if(/^en(?:-|$)/i.test(value))return 'en';
};
const requested=locale(new URLSearchParams(location.search).get('lang'));
let lang=requested;
try{
  lang ||= locale(localStorage.getItem(langKey));
  state=C.restore(JSON.parse(localStorage.getItem(key)))||state;
}catch{saved=false}
lang ||= locale(navigator.language)||'en';
const T=(en,zh)=>lang==='zh-TW'?zh:en;
const kind=()=>state.current, animal=()=>state.friends[kind()], bio=()=>C.info(kind(),lang), stage=()=>C.stage(animal());
const dayLabel=d=>T('Day '+d,'第 '+d+' 天');
const rawName=()=>C.petName(state,kind(),lang);
const safe=value=>String(value).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const name=()=>safe(rawName());
const asset=id=>window.CottageArt?.[id] || 'assets/'+id+'.webp';
const sprite=(k=kind(),s=stage(),asleep=false)=>asset(k+(asleep?'Nap':'')+s);
const quiet=()=>motion.matches||state.still;
function settings(){
  A.setSound(state.sound);A.setMusic(state.music);
  document.body.classList.toggle('still',quiet());
}
motion.addEventListener?.('change',settings);
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));saved=true}
  catch{saved=false}
}
// Optional sound feedback must never interrupt a button's action.
function sound(id){
  try { A.play(id==='hello'&&kind()==='panda'?'chime':id,kind()) } catch { /* Audio may be unavailable in a preview. */ }
}
document.addEventListener('pointerdown',()=>A.unlock(),{passive:true});
document.addEventListener('keydown',()=>A.unlock());
function toast(html,ms=2100){
  const t=$('#toast');
  clearTimeout(toastTimer);t.innerHTML=html;t.classList.toggle('show',!!html);
  toastTimer=setTimeout(()=>t.classList.remove('show'),ms);
}
function localize(){
  document.documentElement.lang=lang;
  const title=T('Petal Cottage','花瓣小屋');
  document.title=title+' · Jolly Chubby Studio';
  const switcher=$('#language');
  switcher.textContent=T('繁中','EN');
  switcher.lang=T('zh-TW','en');
  for(const [node,label] of [
    [home,title],[$('#needs'),T('How your pet feels','寵物狀態')],[$('.side'),T('Cottage','小屋選單')],
    [$('#actions'),T('Pet care','照顧寵物')],[area,T('Care activity','照顧活動')],
    [switcher,T('切換至繁體中文','Switch to English')],[dismiss,T('Close','關閉')],
    [$('.tools [data-open="photo"]'),T('Take a photo','拍照')],
    [$('.tools [data-open="settings"]'),T('Settings','設定')],[$('.guide'),T('How to play','玩法說明')]
  ]){
    node.setAttribute('aria-label',label);
    if(node.matches('button'))node.title=label;
  }
  $$('.side span').forEach((el,i)=>el.textContent=T(['My pets','Journal','Shop'],['我的寵物','日記','商店'])[i]);
  try{localStorage.setItem(langKey,lang)}catch{/* The game also works without storage. */}
}
function switchLanguage(){
  lang=T('zh-TW','en');
  if(requested){
    try{
      const url=new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(history.state,'',url);
    }catch{/* Standalone files may restrict URL changes. */}
  }
  toast('');localize();refresh();
}
const actions={
  feed:['bowl','Feed','#ffd2ad','餵食'],play:['ball','Play','#ffea8c','玩耍'],clean:['wash','Wash','#afebfa','洗澡'],
  cuddle:['heart','Cuddle','#ffc0d4','抱抱'],sleep:['sleep','Sleep','#d7c7ff','睡覺']
};
const meters=[['food','Food','#fc9361','feed','飽足'],['fun','Fun','#f7c934','play','開心'],['clean','Clean','#59c7ee','clean','整潔'],['energy','Energy','#8cce6e','sleep','活力']];
const label=a=>a==='clean'?bio().care:T(actions[a][1],actions[a][3]);
const price=n=>'<span class="price">'+icon('coin')+' '+n+'</span>';
function face(k){
  const s=C.stage(state.friends[k]);
  const [z,x,y]=({dog:[[110,-5,2],[125,-9,1],[137,-28,0]],cat:[[108,-5,3],[119,-3,1],[127,-20,2]],bird:[[104,-2,2],[110,1,0],[143,2,1]],hen:[[106,-4,2],[120,1,1],[149,1,2]],panda:[[118,-5,-10],[130,-5,-8],[147,-25,-6]],pony:[[130,3,0],[143,4,1],[172,1,1]]})[k][s];
  return '<span class="face" style="--zoom:'+z+'%;--x:'+x+'%;--y:'+y+'%"><img alt="" src="'+sprite(k,s)+'"></span>';
}
function art(k,s,item,asleep=false){
  const [x,y,t,w]=C.pets[k].head[s];
  const size=({bow:.8,daisy:.86,straw:1.42,beret:1.13,wizard:1.11,party:.9})[item]||1;
  const top=item&&!asleep?'<span class="worn" style="width:'+w*size+'%;left:'+x+'%;top:'+y+'%;--tilt:'+t+'deg">'+hat(item)+'</span>':'';
  return '<span class="art"><img class="pet-body" draggable="false" alt="" src="'+sprite(k,s,asleep)+'">'+top+'</span>';
}
function refresh(){
  const p=animal(), b=bio(), s=stage(), n=p.done.length, due=C.wish(p);
  const night=n>=3, time=T(['Morning','Noon','Afternoon','Evening','Evening'],['早晨','中午','下午','傍晚','傍晚'])[n];
  $('#setting').className='setting '+b.room;
  home.classList.toggle('evening',night);
  home.classList.toggle('with-hat',!!p.hat);
  $('#companion').style.setProperty('--scale',b.size[s]);
  const stamp=[kind(),s,p.hat].join('/');
  if(stamp!==pet.dataset.stamp){
    pet.innerHTML=art(kind(),s,p.hat);
    pet.dataset.stamp=stamp;
    const nap=new Image();nap.src=sprite(kind(),s,true);
  }
  pet.setAttribute('aria-label',T('Cuddle ','抱抱')+rawName());
  $('#identity').innerHTML=face(kind())+'<span class="info"><span class="name"><b>'+name()+'</b>'+icon('pencil')+'</span><span class="breed">'+b.breed+'</span><span class="badge">'+b.ages[s]+'</span></span>';
  $('#identity').setAttribute('aria-label',T('Rename '+rawName()+', '+b.breed+', '+b.ages[s],'幫'+rawName()+'改名，'+b.breed+'，'+b.ages[s]));
  $('#clock').innerHTML=icon(night?'moon':'sun')+dayLabel(p.day)+'<small>'+time+'</small>';
  $('#clock').setAttribute('aria-label',dayLabel(p.day)+T(', '+time+'. Today’s activities, '+n+' done','，'+time+'，今天已完成 '+n+' 項活動'));
  $('#purse').innerHTML=icon('coin')+'<span>'+state.coins+'</span>'+icon('plus');
  $('#purse').setAttribute('aria-label',state.coins+T(' coins. Open shop',' 枚金幣，開啟商店'));
  $('#needs').innerHTML=meters.map(([i,en,c,a,zh],j)=>{
    const l=T(en,zh);
    return '<button class="meter" data-care="'+a+'" aria-label="'+l+' '+p.needs[j]+T('%. ','%，')+label(a)+'">'+icon(i)+'<span><span class="meter-name">'+l+'<small>'+p.needs[j]+'%</small></span><span class="track"><i style="width:'+p.needs[j]+'%;--fill:'+c+'"></i></span></span></button>';
  }).join('');
  $('#actions').innerHTML=Object.entries(actions).map(([a,[i,,c]])=>{
    const done=p.done.includes(a);
    return '<button style="--tint:'+c+'" data-care="'+a+'" class="'+(due===a&&night?'next':'')+'" aria-label="'+label(a)+(done?T(', done today','，今天已完成'):'')+'">'+icon(i)+label(a)+(done?icon('check'):'')+'</button>';
  }).join('');
  const thought={play:b.gameWish,feed:T('Time to eat?','可以開飯了嗎？'),
    clean:kind()==='dog'||kind()==='bird'?T('Bath time?','來洗個澡吧！'):T('Time to groom?','幫我理理毛好嗎？'),
    cuddle:T('A cuddle, please!','想要抱抱！'),sleep:T('Ready for bed!','該睡覺囉！')};
  wish.innerHTML=icon(actions[due][0])+'<span>'+thought[due]+'</span>';wish.dataset.care=due;
  $$('.hud button[data-icon]').forEach(el=>{if(!el.querySelector('svg'))el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))});
  bindControls($('.hud'));
  wish.onclick=activate;
}
function jump(cls='bounce'){
  pet.className='';void pet.offsetWidth;pet.className=cls;
  clearTimeout(animationTimer);animationTimer=setTimeout(()=>pet.className='',700);
}
function scatter(type='heart',count=6){
  const effects=$('#effects');
  for(let i=0;i<(quiet()?1:count);i++){
    const el=document.createElement('i');
    el.innerHTML=icon(type);
    el.style.cssText='top:'+(12+Math.random()*53)+'%;left:'+(i%2?89+Math.random()*14:-5+Math.random()*16)+'%;font-size:'+(1.3+Math.random()*1.2)+'rem;--dx:'+(Math.random()*3-1.5)+'rem;animation-delay:'+i*.075+'s';
    effects.append(el);setTimeout(()=>el.remove(),1700+i*80);
  }
}
function endActivity(){
  if(cleanup){cleanup();cleanup=null}
  busy='';home.classList.remove('busy','night');
  area.hidden=true;area.innerHTML='';pet.disabled=false;
  $('.hud').inert=false;
  pet.querySelectorAll('.clean-spot').forEach(x=>x.remove());
  pet.dataset.stamp='';refresh();
}
function reward(a,bonus=0){
  const result=C.care(state,a,bonus),p=animal();
  save();endActivity();
  const msg={feed:T('Delicious!','好好吃！'),play:T('Well played!','玩得真棒！'),clean:T('Sparkling clean!','乾乾淨淨！'),
    cuddle:T('Happy together!','好溫暖喔！'),sleep:result.night?T('Welcome to day '+p.day+'!','第 '+p.day+' 天，早安！'):T('All rested!','精神飽滿！')};
  const text=a==='sleep'||a==='play'||!C.ready(p)||!result.first?msg[a]:T('Ready for bed!','該睡覺囉！');
  toast(text+(result.earned?'  +'+result.earned+' '+icon('coin'):''),2050);
  if(result.grew){
    toast('');sound('success');celebrate(result.earned,result.newlyUnlocked);
  } else {
    if(a!=='sleep')jump(a==='clean'?'wiggle':'bounce');
    scatter(a==='cuddle'?'heart':'star',a==='cuddle'?6:4);
    sound(a==='cuddle'?'hello':a==='sleep'?'chime':'success');
    if(document.activeElement===document.body)$('#actions [data-care="'+a+'"]')?.focus({preventScroll:true});
  }
}
function care(a){
  if(busy||modal.open)return;
  toast('');
  if(a==='play')return play();
  if(a==='cuddle'){sound('stroke');return reward(a)}
  if(a==='sleep')return bedtime();
  if(a==='feed'&&animal().done.includes(a)&&animal().needs[0]>85){jump('wiggle');sound('hello');toast(name()+T(' is full!','吃飽了！'));return}
  if(a==='clean'&&animal().done.includes(a)&&animal().needs[2]>90){scatter('star',3);toast(T('Already clean!','已經很乾淨囉！'));return}
  start(a);
  if(a==='feed')feed();
  if(a==='clean')clean();
}
function start(a){
  busy=a;area.hidden=false;home.classList.add('busy');$('.hud').inert=true;
  area.innerHTML='<button type="button" class="shell round cancel" aria-label="'+T('Return home','回到小屋')+'">'+icon('close')+'</button>';
  $('.cancel').onclick=()=>{endActivity();pet.focus({preventScroll:true});sound('tap')};
  sound('tap');
}
function prompt(message,i){
  area.insertAdjacentHTML('beforeend','<div class="activity-prompt" role="status">'+(i?icon(i):'')+'<span>'+message+'</span></div>');
}
function feed(){
  prompt(T('Give '+name()+' three small portions','餵'+name()+'吃三小份食物'),'bowl');
  area.insertAdjacentHTML('beforeend','<div class="activity-bar"><button id="portion">'+icon('bowl')+'<span>'+bio().meals[stage()]+'</span><span class="counter">0 / 3</span></button></div>');
  const portion=$('#portion');
  let n=0,done=false,timer;
  function bite(){
    if(n>=3||done)return;
    const from=portion.getBoundingClientRect(), to=pet.getBoundingClientRect();
    const bite=document.createElement('span');
    bite.className='bite';bite.innerHTML=icon('bowl');
    const x=from.left+from.width*.5,y=from.top;
    bite.style.left=x+'px';bite.style.top=y+'px';area.append(bite);
    if(!quiet())bite.animate([{transform:'translate(-50%,-50%)'},{transform:'translate(calc(-50% + '+(to.left+to.width*.5-x)+'px),calc(-50% + '+(to.top+to.height*.4-y)+'px)) scale(.45)',opacity:.3}],{duration:370,easing:'ease-out'}).onfinish=()=>bite.remove();
    else bite.remove();
    n++;$('.counter').textContent=n+' / 3';sound('eat');jump('nibble');
    if(n===3)timer=setTimeout(()=>reward('feed'),430);
  }
  portion.onclick=bite;pet.addEventListener('click',bite);
  cleanup=()=>{done=true;clearTimeout(timer);pet.removeEventListener('click',bite)};
  portion.focus({preventScroll:true});
}
function clean(){
  const action=bio().care;
  const points=[[40,14],[68,36],[30,55],[62,70],[47,87]];
  if(kind()==='pony')points.splice(0,5,[24,17],[23,37],[51,50],[79,54],[34,73]);
  if(kind()==='bird'&&stage()===2)points.splice(0,5,[31,12],[20,34],[39,51],[53,66],[29,82]);
  prompt(T('Tap or swipe to clear the bubbles','輕點或滑動，把泡泡擦掉'),'clean');
  area.insertAdjacentHTML('beforeend','<div class="activity-bar">'+icon('wash')+action+'<span class="counter" role="status">0 / 5</span></div>');
  const layer=document.createElement('div');layer.style.cssText='position:absolute;inset:0;pointer-events:none';
  $('#companion').append(layer);
  let n=0,timer;
  function clear(btn){
    if(!btn||!btn.isConnected)return;
    const focus=btn===document.activeElement;
    btn.remove();n++;sound('wash');scatter('clean',2);$('.counter').textContent=n+' / 5';
    if(focus)layer.firstElementChild?.focus({preventScroll:true});
    if(n===5)timer=setTimeout(()=>reward('clean'),340);
  }
  points.forEach(([x,y],j)=>{
    const btn=document.createElement('button');
    btn.className='clean-spot';btn.setAttribute('aria-label',T('Clear bubble ','清除泡泡 ')+(j+1));
    btn.style.cssText='pointer-events:auto;left:'+x+'%;top:'+y+'%;animation-delay:-'+(j/3)+'s';
    btn.innerHTML=icon('clean');btn.onclick=()=>clear(btn);
    layer.append(btn);
  });
  function swipe(e){if(e.buttons&&e.isPrimary)clear(document.elementFromPoint(e.clientX,e.clientY)?.closest('.clean-spot'))}
  document.addEventListener('pointermove',swipe);
  cleanup=()=>{clearTimeout(timer);layer.remove();document.removeEventListener('pointermove',swipe)};
  layer.firstElementChild.focus({preventScroll:true});
}
function bedtime(){
  if(!C.ready(animal())){
    const p=animal(), remaining=3-p.done.length;
    const advice=!p.done.includes('feed')
      ? remaining<=1?T('One meal before bed!','睡前先吃飽吧！')
        : T('Feed '+name()+' and try '+(remaining===3?'two other activities':'one more activity')+' before bed.',
            '先餵'+name()+'吃飯，再完成'+(remaining===3?'兩項不同的活動':'一項新活動')+'，就可以睡覺了。')
      : T('Try '+remaining+' more '+(remaining===1?'activity':'different activities')+' before bedtime.',
          '再完成'+(remaining===1?'一項新活動':'兩項不同的活動')+'，就可以睡覺了。');
    show(T('A quick nap?','想打個盹嗎？'), '<p>'+advice+T(' A nap restores energy without starting a new day.','小睡一下可以恢復活力，日期不會改變。')+'</p>'+
    '<img class="grown" alt="" src="'+sprite(kind(),stage(),true)+'">'+button(T('Take a nap','小睡一下'),'nap')+button(T('Today’s activities','今日活動'),'day','secondary'),'sleep');
    return;
  }
  sleep();
}
function sleep(){
  start('sleep');sound('sleep');home.classList.add('night');
  pet.innerHTML=art(kind(),stage(),'',true);pet.disabled=true;
  prompt(T('Tap the three stars to say goodnight','點亮三顆星星，說聲晚安'),'moon');
  const stars=[[22,40],[50,27],[78,39]];
  let n=0,timer;
  for(let i=0;i<22;i++){
    const spark=document.createElement('span');spark.className='spark';spark.setAttribute('aria-hidden','true');
    spark.textContent='✦';spark.style.cssText='top:'+(17+Math.random()*61)+'%;left:'+Math.random()*96+'%;font-size:'+(7+Math.random()*12)+'px;opacity:.55';area.append(spark);
  }
  stars.forEach(([x,y],i)=>{
    const el=document.createElement('button');
    el.className='sleep-star';el.setAttribute('aria-label',T('Goodnight star ','晚安星星 ')+(i+1));
    el.innerHTML=icon('star');el.style.cssText='left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.64+'s';
    el.onclick=()=>{
      el.remove();n++;sound('chime');
      $('.sleep-star')?.focus({preventScroll:true});
      if(n===3){
        $('.activity-prompt span').textContent=T('Sweet dreams, '+rawName()+'…','晚安，'+rawName()+'，祝你好夢⋯⋯');
        timer=setTimeout(()=>reward('sleep'),1250);
      }
    };area.append(el);
  });
  $('.sleep-star').focus({preventScroll:true});
  cleanup=()=>clearTimeout(timer);
}
function play(){
  show('','','',T('Play with '+rawName(),'和'+rawName()+'一起玩'));
  cleanup=window.PetPlay.start({root:$('.play-root'),kind:kind(),name:rawName(),lang,stage:stage(),sprite:sprite(),icon,sound,
    reduced:quiet(),close:closeModal,complete:bonus=>{closeModal();reward('play',bonus)}});
}

// The same dialogue hosts the pets, scrapbook, wardrobe and short games.
function show(title,html='',i='',gameLabel=''){
  if(!modal.open)returnFocus=document.activeElement;
  toast('');
  page.innerHTML=gameLabel?'<div class="play-root"></div>':'<h2 id="heading">'+(i?icon(i):'')+title+'</h2>'+html;
  bindControls(page);
  if(gameLabel){modal.setAttribute('aria-label',gameLabel);modal.removeAttribute('aria-labelledby')}
  else{modal.setAttribute('aria-labelledby','heading');modal.removeAttribute('aria-label')}
  if(!modal.open)modal.showModal();
  page.scrollTop=0;
  dismiss.focus({preventScroll:true});
}
function clearDialogue(){
  const stop=cleanup, focus=returnFocus;
  cleanup=null;returnFocus=null;
  try { stop?.() }
  finally {
    page.innerHTML='';
    if(focus?.isConnected)focus.focus({preventScroll:true});
  }
}
function closeModal(){
  if(!modal.open)return;
  modal.close();
  clearDialogue();
}
function button(text,dest,cls=''){return '<button class="cta '+cls+'" data-open="'+dest+'">'+text+'</button>'}
function pets(){
  const hint=C.unlocked(state)?'':'<div class="secret"><span aria-hidden="true">?</span><div><b>'+T('A secret friend','神祕夥伴')+'</b>'+
    T('Raise any pet to adulthood to find out who’s waiting.','把任一隻寵物養到成年，就能見到這位新朋友！')+'</div></div>';
  show(T('My pets','我的寵物'),'<p>'+T('Each friend grows at their own pace. Who would you like to visit?','每位夥伴都有自己的成長步調。今天想陪誰玩呢？')+'</p><div class="pet-grid">'+
    C.roster(state).map(k=>{
      const p=state.friends[k], b=C.info(k,lang);
      return '<button class="pet-choice '+(k===kind()?'selected':'')+'" aria-pressed="'+(k===kind())+'" data-pet="'+k+'">'+face(k)+
        '<span><b>'+safe(C.petName(state,k,lang))+'</b><small>'+b.breed+' · '+dayLabel(p.day)+'</small></span><span class="badge">'+b.ages[C.stage(p)]+'</span>'+icon(k===kind()?'check':'right')+'</button>';
    }).join('')+hint+'</div>','pets');
}
function naming(){
  show(T('Pet name','寵物名字'),'<form class="nameform" novalidate>'+face(kind())+'<label for="newname">'+T('What would you like to call your '+bio().breed+'?','想幫你的'+bio().breed+'取什麼名字呢？')+'</label>'+
    '<input id="newname" value="'+name()+'" maxlength="14" required autocomplete="off" spellcheck="false"><button class="cta" type="submit">'+T('Save name','儲存名字')+'</button></form>');
  const input=$('#newname');
  input.focus();input.select();
  input.oninput=()=>input.setCustomValidity('');
  $('.nameform').onsubmit=e=>{
    e.preventDefault();
    const next=input.value.trim();
    if(!next){input.setCustomValidity(T('Please enter a name.','請輸入名字。'));input.reportValidity();return}
    if(next!==rawName()){animal().name=next;animal().named=true}
    save();refresh();closeModal();sound('chime');greet();
  };
}
function greet(){toast(T('Hello, '+name()+'!','嗨，'+name()+'！'))}
function day(){
  const p=animal(),n=p.done.length;
  const reminder=!C.ready(p)?T('Feed '+name()+' and try two other activities before bedtime.','先餵'+name()+'吃飯，再完成另外兩項活動，就可以睡覺了。')
    : n===3?T('Ready for bed! Try the last activity for 10 extra coins.','可以睡覺囉！完成最後一項活動，還能多拿 10 枚金幣。')
    : T('What a busy day! Time for a good night’s sleep.','今天好充實！該好好睡一覺了。');
  const next=stage()===0?3:5;
  show(dayLabel(p.day),'<p>'+reminder+'</p>'+
    '<div class="objectives">'+C.actions.map(a=>'<button data-care="'+a+'">'+icon(actions[a][0])+label(a)+(a==='play'?' · '+bio().game:'')+icon(p.done.includes(a)?'check':'right')+'</button>').join('')+
    '</div><p>'+(stage()<2?T('Next growth spurt on day '+next+'.','下次長大是在第 '+next+' 天。'):name()+T(' is fully grown.','已經長大了。'))+'</p><button class="cta" data-care="sleep">'+icon('sleep')+(C.ready(p)?T('Bedtime','上床睡覺'):T('Take a nap','小睡一下'))+'</button>','sun');
}
function help(){
  const lines=[
    ['heart','Tap your pet for a cuddle. Follow the speech bubble for extra coins.','點一下寵物就能抱抱牠。完成對話泡泡裡的心願，還能多拿金幣。'],
    ['sun','Feed your pet and try two other activities, then choose Sleep to start a new day. Do all four for a bonus.','餵食後再完成另外兩項活動，選「睡覺」就能迎接新的一天。四項都完成還有額外獎勵！'],
    ['star','Your pet grows on days 3 and 5. You can play through several days in one visit.','寵物會在第 3 天和第 5 天長大。一次就能玩好幾天，不用等到明天！'],
    ['pets','Choose a friend in My pets. Each one has a different game.','到「我的寵物」選一位夥伴。每個夥伴都有專屬的小遊戲。'],
    ['shop','Collect hats for everyone in the shop. Use the camera to save photos in your journal.','到商店買帽子，所有寵物都能戴。用相機拍張照，放進日記裡吧！']
  ];
  show(T('How to play','玩法說明'),lines.map(([i,en,zh])=>'<div class="tip">'+icon(i)+'<span>'+T(en,zh)+'</span></div>').join('')+
    '<p>'+T('Time pauses while you’re away. Press L on the home screen to switch languages.','離開小屋時，時間會暫停。在主畫面按 L 可以切換語言。')+'</p>'+button(T('Today’s activities','今日活動'),'day')+button(T('Got it','知道了'),'close','secondary'),'paw');
}
function options(){
  show(T('Settings','設定'),'<div class="options">'+[['sound','Sounds','音效'],['music','Music','音樂'],['still','Reduce motion','減少動態效果']].map(([k,en,zh])=>
    '<button class="toggle" data-toggle="'+k+'" role="switch" aria-checked="'+(k==='still'?quiet():state[k])+'" '+(k==='still'&&motion.matches?'disabled':'')+'>'+T(en,zh)+'<span class="switch"></span></button>').join('')+'</div>'+
    (motion.matches?'<p>'+T('Reduced motion is on in your device settings.','你的裝置已開啟減少動態效果。')+'</p>':'')+
    button(T('How to play','玩法說明'),'help')+'<p>'+(saved?T('Your progress is saved in this browser on this device.','進度會儲存在這台裝置的瀏覽器裡。'):T('Saving is unavailable. Your progress will last until you close or reload the game.','無法儲存。關閉遊戲或重新整理網頁後，進度就會消失。'))+'</p><div class="muted">'+document.title+'</div>','gear');
}
function celebrate(earned,newlyUnlocked){
  const s=stage(),all=Object.values(state.friends).every(f=>C.stage(f)===2);
  const reveal=newlyUnlocked?'<button class="unlock" data-pet="panda"><span class="grove"><img src="'+sprite('panda',0)+'" alt=""></span>'+
    '<span><b>'+T('A secret friend!','神祕夥伴來了！')+'</b>'+T('Meet Bao, the baby panda','認識大貓熊「寶寶」')+'</span>'+icon('right')+'</button>':'';
  show(s===2?T('All grown up!','長大了！'):T('A growth spurt!','又長大了一點！'),'<img class="grown" alt="" src="'+sprite()+'"><p><b>'+name()+' · '+bio().ages[s]+'</b><br>'+bio().notes[s]+'</p>'+
    (all?'<p>'+icon('star')+T(' All six friends are fully grown! You can still play, take photos, and care for them.','六位夥伴都長大了！還是可以繼續陪牠們玩、拍照、照顧牠們喔。')+'</p>':'')+
    '<div>'+price('+'+earned+T(' coins',' 枚金幣'))+'</div>'+reveal+button(T('Take a photo','拍照'),'photo')+button(T('Continue','繼續'),'close','secondary'),'star');
}
function journal(tab='growth'){
  const p=animal(),s=stage(),b=bio();
  const tabs=[['growth','Growing up','成長紀錄'],['stamps','Badges','徽章'],['album','Photos','相簿']];
  const bar='<div class="tabs">'+tabs.map(([id,en,zh])=>'<button data-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+T(en,zh)+'</button>').join('')+'</div>';
  let html='';
  if(tab==='growth'){
    html='<h3>'+name()+' · '+dayLabel(p.day)+'</h3><p>'+b.description+'</p><div class="growth">'+
      b.ages.map((a,i)=>'<figure class="'+(i===s?'current':i>s?'locked':'')+'"><div class="picture"><img src="'+sprite(kind(),i)+'" alt="">'+(i>s?'<i>'+dayLabel(1+2*i)+'</i>':'')+'</div><figcaption>'+a+'</figcaption></figure>').join('')+'</div>'+
      b.notes.slice(0,s+1).map((note,i)=>'<div class="entry">'+icon(['paw','heart','star'][i])+'<span><b>'+dayLabel(1+2*i)+'</b>'+note+'</span></div>').join('')+
      '<p>'+(s===2?T('All grown up and always ready to play.','雖然長大了，還是很愛玩！'):T('Feed '+name()+', try two other activities, then choose Sleep to start a new day.','餵'+name()+'吃飯，再完成另外兩項活動，選「睡覺」就能迎接新的一天。'))+'</p>'+button(T('Today’s activities','今日活動'),'day');
  }else if(tab==='stamps'){
    const friends=Object.values(state.friends);
    // These goals stay at five so that revealing a friend never takes a badge away.
    const badges=[
      ['heart',T('Best friends','好朋友'),T('Give '+name()+' five cuddles','給'+name()+'五個抱抱'),p.strokes,5],
      ['ball',T('Playtime pro','遊戲高手'),T('Earn 10 bonus coins in '+b.game,'在「'+b.game+'」一次贏得 10 枚獎勵金幣'),p.best,10],
      ['pets',T('Play group','玩伴大集合'),T('Play a game with five different pets','陪五隻不同的寵物玩遊戲'),friends.filter(f=>f.games).length,5],
      ['camera',T('Family album','全家福'),T('Keep photos of five different pets','留下五隻不同寵物的照片'),new Set(state.photos.map(f=>f.kind)).size,5],
      ['shop',T('Hat collector','帽子收藏家'),T('Collect all eight hats','收集全部八頂帽子'),state.owned.length,8],
      ['star',T('Growing together','一起長大'),T('Raise five pets to adulthood','把五隻寵物養到成年'),friends.filter(f=>C.stage(f)===2).length,5]
    ];
    html=badges.map(([i,t,d,value,goal])=>'<div class="entry">'+icon(i)+'<span style="flex:1"><b>'+t+'</b>'+d+'</span>'+(value>=goal?icon('check'):'<b>'+value+'/'+goal+'</b>')+'</div>').join('');
  }else{
    html=state.photos.length?'<p>'+T('Choose a photo to see it up close.','點選照片就能放大欣賞。')+'</p><div class="album">'+state.photos.map((f,i)=>
      '<button class="snap" data-snap="'+i+'">'+photoArt(f)+'<span>'+photoName(f)+' · '+dayLabel(f.day)+'</span></button>').join('')+'</div>':'<p>'+T('No photos yet. Take one to remember today.','相簿還是空的。拍張照，記住今天吧！')+'</p>';
    html+=button(T('Take a photo','拍照'),'photo');
  }
  show(T('Journal','日記'),bar+html,'book');
}
// Translate default names while keeping custom names as they were on photo day.
function photoName(f){
  const custom=f.named??(f.name!==C.pets[f.kind].name);
  return safe(custom?f.name:C.info(f.kind,lang).name);
}
function photoArt(f){
  return '<span class="photo '+C.pets[f.kind].room+'">'+art(f.kind,f.stage,f.hat)+'</span>';
}
function photo(index){
  const fresh=index===undefined;
  const f=fresh?{kind:kind(),name:rawName(),named:animal().named,stage:stage(),day:animal().day,hat:animal().hat}:state.photos[index];
  if(fresh)sound('camera');
  show(fresh?T('A little keepsake','留個紀念'):T('Photo album','相簿'),'<figure class="print">'+photoArt(f)+'<figcaption>'+photoName(f)+' · '+C.info(f.kind,lang).ages[f.stage]+' · '+dayLabel(f.day)+'</figcaption></figure>'+
    (fresh?button(T('Keep in journal','放進日記'),'keep')+button(T('Cancel','取消'),'close','secondary'):button(T('Back to photos','回到相簿'),'album')+button(T('Remove','刪除'),'remove','secondary')),'camera');
  if(fresh)$('[data-open="keep"]').onclick=e=>{
    e.stopPropagation();state.photos.unshift(f);save();closeModal();sound('success');toast(saved?T('Photo saved in your journal','照片已經放進日記囉！'):T('Photo saved for this visit','照片只會保留到離開遊戲為止'));
  };
  else $('[data-open="remove"]').onclick=e=>{
    e.stopPropagation();
    show(T('Remove photo?','要刪除照片嗎？'),'<p>'+T('This photo will be removed from your journal.','這張照片會從日記裡消失。')+'</p>'+button(T('Keep it','保留照片'),'album')+button(T('Remove','刪除'),'confirm','secondary'));
    $('[data-open="confirm"]').onclick=ev=>{ev.stopPropagation();state.photos.splice(index,1);save();journal('album')};
  };
}
function shop(id=animal().hat){
  const own=!id||state.owned.includes(id), wearing=id===animal().hat;
  const title=C.hatTitle(id,lang),cost=id?C.hats[id][1]:0,poor=!own&&cost>state.coins;
  const cta=wearing?T('Selected','已選用'):own?(id?T('Wear','戴上'):T('Take off','脫下')):poor?T('Need '+(cost-state.coins)+' more','還差 '+(cost-state.coins)+' 枚'):T('Buy · ','購買 · ')+price(cost);
  show(T('Hat shop','帽子商店'),'<div class="shop-header">'+art(kind(),stage(),id)+'<div><b>'+title+'</b><p>'+price(state.coins)+T(' to spend',' 枚金幣')+'</p>'+
    '<button class="cta" data-wear="'+id+'" '+(poor||wearing?'disabled':'')+'>'+cta+'</button></div></div>'+
    '<div class="hats">'+Object.entries(C.hats).map(([k,[,n]])=>'<button class="hat-tile '+(id===k?'selected':'')+'" data-hat="'+k+'" aria-pressed="'+(id===k)+'">'+hat(k)+C.hatTitle(k,lang)+'<small>'+(state.owned.includes(k)?T('Owned','已擁有'):price(n))+'</small></button>').join('')+
    '<button class="hat-tile '+(!id?'selected':'')+'" data-hat="">'+icon('close')+C.hatTitle('',lang)+'</button></div><p>'+T('Try one on! Every hat you buy fits all your friends.','試戴看看！買下的帽子，每位夥伴都能戴喔。')+'</p>','shop');
}
const views={pets,shop,day,language:switchLanguage,settings:options,help,book:()=>journal(),name:naming,photo:()=>photo(),album:()=>journal('album'),close:closeModal,nap:()=>{closeModal();sleep()}};
// Bind at the button itself. A click on its label or icon has the same
// currentTarget and does not need to reach a document-level listener.
function bindControls(container){
  for(const btn of container.querySelectorAll('button')){
    if(btn.type!=='submit'||!btn.form)btn.onclick=activate;
  }
}
function activate(event){
  const btn=event.currentTarget;
  if(btn.disabled||busy)return;
  const d=btn.dataset;
  if(d.care){closeModal();care(d.care)}
  else if(d.open){views[d.open]?.();sound('tap')}
  else if(d.pet&&C.roster(state).includes(d.pet)){
    state.current=d.pet;save();refresh();closeModal();jump();sound('hello');greet();
  }else if(d.toggle){
    state[d.toggle]=!state[d.toggle];settings();save();sound('tap');btn.setAttribute('aria-checked',state[d.toggle]);
  }else if(d.tab){sound('tap');journal(d.tab);$('[data-tab="'+d.tab+'"]').focus({preventScroll:true})}
  else if(d.snap!==undefined)photo(Number(d.snap));
  else if(d.hat!==undefined){
    sound('tap');shop(d.hat);$('[data-hat="'+d.hat+'"]').focus({preventScroll:true});
  }else if(d.wear!==undefined){
    const isNew=d.wear&&!state.owned.includes(d.wear);
    if(C.wear(state,d.wear)){save();refresh();closeModal();sound(isNew?'coin':'chime');scatter('star');toast(isNew?T('Added to your collection!','新帽子到手了！'):T('Looking good!','真好看！'))}
  }
}
// Keep the same dismissal target during navigation and while content scrolls.
// The native dialog form remains a fallback if a click handler is unavailable.
dismiss.innerHTML=icon('close');
dismiss.onclick=e=>{
  e.stopPropagation();
  closeModal();
  e.preventDefault();
  sound('tap');
};
modal.addEventListener('close',()=>{
  // A queued close event may arrive after another dialogue has already opened.
  if(!modal.open && page.firstElementChild)clearDialogue();
});
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
document.addEventListener('keydown',e=>{
  if(modal.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
  if(busy){if(e.key==='Escape')$('.cancel').click();return}
  if(e.key==='l'||e.key==='L'){e.preventDefault();switchLanguage();return}
  const a=Object.keys(actions)[Number(e.key)-1];
  if(a){e.preventDefault();care(a)}
  if(e.key==='?')help();
});
// Taps and long strokes both count once. Swiping through the bubbles is handled in clean().
let strokeStart;
pet.addEventListener('pointerdown',e=>{
  if(!busy&&e.isPrimary){strokeStart=[e.clientX,e.clientY];pet.setPointerCapture(e.pointerId)}
});
pet.addEventListener('pointermove',e=>{
  if(!busy&&strokeStart&&e.buttons&&Math.hypot(e.clientX-strokeStart[0],e.clientY-strokeStart[1])>42){
    scatter('heart',1);strokeStart=[e.clientX,e.clientY];
  }
});
pet.addEventListener('lostpointercapture',()=>strokeStart=null);
pet.addEventListener('click',()=>{if(!busy)care('cuddle')});
for(let i=0;i<26;i++){
  const mote=document.createElement('i'),d=1+Math.random()*4;
  mote.style.cssText='width:'+d+'px;height:'+d+'px;top:'+Math.random()*85+'%;left:'+(10+Math.random()*80)+'%;animation-delay:-'+Math.random()*8+'s';
  $('.motes').append(mote);
}
localize();settings();refresh();save();
if(!saved)toast(T('Progress will only last for this visit.','進度只會保留到離開遊戲為止。'),5000);
})();
