(() => {
'use strict';
const glyphs={
  next:'<path d="m9 5 7 7-7 7" stroke-width="3.7"/>',
  prev:'<path d="m15 5-7 7 7 7" stroke-width="3.7"/>',
  down:'<path d="m5 9 7 7 7-7" stroke-width="3.7"/>',
  close:'<path d="M6 6 18 18M18 6 6 18" stroke-width="3.3"/>',
  star:'<path fill="#ffbc19" stroke="#8d480b" stroke-width="1.5" d="M10.3 2.6Q12-.4 13.7 2.6L16 7.2l5 .8q3 .5.9 2.8l-3.7 3.9.9 5.1q.4 3-2.3 1.7L12 19l-4.8 2.5q-2.7 1.3-2.3-1.7l.9-5.1-3.7-3.9Q0 8.5 3 8l5-.8Z"/><path fill="#ffe965" stroke="none" d="M12 3 9 9l-6 1 7 3 2 5 2-5 7-3-6-1Z"/><path stroke="#fff9c7" d="M9.8 8.5 11.4 5"/>',
  map:'<path d="m2 5 6-2 8 2 6-2v16l-6 2-8-2-6 2ZM8 3v16M16 5v16"/>',
  gear:'<path d="m9.7 2-.6 2.5-2 .9-2.3-1.2-2.3 4 2.2 1.6-.2 2.2.2 2.1-2.2 1.7 2.3 4 2.3-1.2 2 .9.6 2.5h4.6l.6-2.5 2-.9 2.3 1.2 2.3-4-2.2-1.7.2-2.1-.2-2.2 2.2-1.6-2.3-4-2.3 1.2-2-.9-.6-2.5Z" fill="currentColor" stroke-width="1"/><circle cx="12" cy="12" r="4.1" fill="#fff0c3"/>',
  flag:'<path d="M5 22V3" stroke="#6c3519" stroke-width="2.6"/><path d="M5 4q4-3 8-1t8 0v11q-4 2-8 0t-8 1Z" stroke="#992730" stroke-width="1.35" fill="#ff4b57"/><path d="M8 6q2-1 4-.4" stroke="#ffb499" stroke-width="1.55"/>',
  fork:'<path d="M3 2v5q0 3.5 3.8 3.5T10.6 7V2M6.8 2v5m0 4v11M20 22V2q-5 2-5 11h5" stroke-width="2.55"/>',
  scan:'<path d="M2 8V4a2 2 0 0 1 2-2h4M16 2h4a2 2 0 0 1 2 2v4M22 16v4a2 2 0 0 1-2 2h-4M8 22H4a2 2 0 0 1-2-2v-4"/><path d="M4 12q8-11 16 0-8 11-16 0Z" fill="#e8ffff"/><circle cx="12" cy="12" r="3" stroke="none" fill="currentColor"/>',
  cherry:'<path d="M11 14q4-4 5-12-4 1-7 5" stroke="#74421c"/><path d="M15 3q-5-5-10 0 5 5 10 0" stroke="#427c30" fill="#94c236" stroke-width="1"/><path d="M12 10C2 6 1 22 12 22s10-16 0-12" stroke="#982131" stroke-width="1" fill="#c9183b"/><path d="M7.5 15q.2-1.5 1.5-2" stroke="#ffdcc6"/>',
  berry:'<path d="M12 22C8 22-3 5 10 5q2 1 4 0c13 0 2 17-2 17" stroke="#b22c20" stroke-width="1.3" fill="#fa4b36"/><path d="m12 5 5-3-2 3 5 1-6 1-2 3-1-3-6-1 4-1-2-3Z" fill="#67ab32" stroke="#458132" stroke-width=".9"/><path d="M8 10v.5m8-.5v.5m-4 2v.5m0 4v.5M9 14v.5m6-.5v.5" stroke="#fff4a1" stroke-width="1.55"/>',
  mint:'<path d="M11 19Q0 19 2 5q11 1 9 14Z" fill="#87bd35" stroke="#397632" stroke-width="1.3"/><path d="M11 19Q9 5 22 3q1 16-11 16Z" fill="#58ad47" stroke="#397632" stroke-width="1.3"/><path d="M5 9 11 19 19 8M11 19 10 22" stroke="#38672b" stroke-width="1.5"/>',
  bomb:'<path d="M14 9c5-6 0-9 6-6" stroke="#935729"/><circle r="8.5" cx="11" cy="14" fill="#302b43" stroke="#221c32"/><path d="M6 12q1-3 4-3" stroke="#c1ccdf"/><circle cx="21" cy="3" r="2" fill="#ffffad" stroke="#ff8616"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1">'+glyphs[k]+'</svg>';

const $=s=>document.querySelector(s), P=CakePuzzle, popup=$('dialog');
const getJSON=(k,def)=>{try{return JSON.parse(localStorage.getItem('cake.v1.'+k))??def}catch{return def}};
let storageOK=true;
function write(k,data){try{localStorage.setItem('cake.v1.'+k,JSON.stringify(data))}catch{storageOK=false}}
let zh=getJSON('zh',/^zh/i.test(navigator.language))===true;
let hog=+getJSON('hog',0),best=getJSON('best',[]),volume=Number(getJSON('volume',.55)),mute=getJSON('mute',false)===true;
if(!Number.isInteger(hog)||hog<0||hog>4)hog=0;
if(!Array.isArray(best))best=[];
if(!Number.isFinite(volume)||volume<0||volume>1)volume=.55;
let game,stage,t=0,i=0,busy=false,toastTimer,ctx;
const L=(a,b)=>zh?b:a;
const who=id=>L(['Bella','Pippa','Momo','Theo','Bruno'][id],['貝拉','皮帕','桃桃','提歐','布魯諾'][id]);
const tier=t=>L(['Top','Middle','Bottom'][t],['上層','中層','下層'][t]);
const title=k=>P.recipes[k].names[+zh];
const fruit=(a,b)=>({berry:L('Strawberry','草莓'),mint:L('Mint','薄荷'),cherry:L('Cherry','櫻桃')})[game.board.toppings[a][b]];
const clueList=()=>P.recipes[game.board.level].clues.map(c=>c[+zh]);
const label=(a,b)=>tier(a)+' '+(b+1)+' · '+fruit(a,b);
const known=(a,b)=>game.flags[a]===b&&game.scans[a];
const completed=a=>game.eaten[a].filter(Boolean).length===game.board.n-1;
const total=()=>3*(game.board.n-1);
function sound(kind){
  if(mute||!volume)return;
  try{
    ctx??=new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state==='suspended')ctx.resume();
    const now=ctx.currentTime;
    function pitch(from,to,duration,gain,delay=0){
      const osc=ctx.createOscillator(),env=ctx.createGain(),start=now+delay;
      osc.type='sine';osc.frequency.setValueAtTime(from,start);osc.frequency.exponentialRampToValueAtTime(to,start+duration);
      env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(gain*volume,start+.008);env.gain.exponentialRampToValueAtTime(.0001,start+duration);
      osc.connect(env).connect(ctx.destination);osc.start(start);osc.stop(start+duration+.01);
    }
    function noise(dur,f,gain,delay=0){
      const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*dur),ctx.sampleRate);
      const a=buf.getChannelData(0);
      for(let j=0;j<a.length;j++)a[j]=(Math.random()*2-1)*Math.pow(1-j/a.length,3);
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
      src.buffer=buf;filter.type='lowpass';filter.frequency.value=f;env.gain.value=volume*gain;
      src.connect(filter).connect(env).connect(ctx.destination);src.start(now+delay);
    }
    if(kind==='boom'){noise(.87,1450,1.15);pitch(188,27,.68,.77)}
    if(kind==='bite'){noise(.14,5300,.47);noise(.22,3650,.31,.095);pitch(515,107,.17,.24)}
    if(kind==='dive'){pitch(208,585,.24,.13);noise(.38,2300,.11)}
    if(kind==='star'){pitch(1450,2110,.45,.15,.15);pitch(2130,3000,.52,.07,.2)}
    if(kind==='scan'){pitch(270,1720,.85,.15);pitch(1890,360,.55,.075,.52)}
    if(kind==='flip')pitch(542,320,.11,.115);
    if(kind==='pop')pitch(480,910,.17,.14);
  }catch{}
}
function toast(msg){
  const el=$('#toast');clearTimeout(toastTimer);
  el.textContent=msg;el.classList.toggle('show',!!msg);
  toastTimer=setTimeout(()=>el.classList.remove('show'),2300);
}
function a11y(s,name){$(s).setAttribute('aria-label',name);$(s).title=name}
function say(msg){$('#live').textContent=msg}
function decorate(){
  document.documentElement.lang=zh?'zh-TW':'en';
  document.title=L('That Cake is a Bomb!','蛋糕有詐');
  $('#lang').textContent=L('繁','EN');a11y('#lang',L('切換為繁體中文','Switch to English'));
  $('#player strong').textContent=who(hog);
  $('#player img').src=stage.portrait(hog);
  a11y('#player',L('Choose a groundhog','選擇土撥鼠')+' · '+who(hog));
  a11y('#help',L('How to play','玩法說明'));
  a11y('#options',L('Settings','設定'));
  a11y('#prev',L('Previous slice (←)','前一塊（←）'));
  a11y('#next',L('Next slice (→)','下一塊（→）'));
  $('#aim').innerHTML=icon('bomb')+L('One bomb per tier!','每層一顆炸彈！');
  $('#levels b').textContent=L('Level ','第 ')+(game.board.level+1)+L('',' 關');
  $('#levels span').textContent=title(game.board.level);
  $('#levels').title=L('Choose a cake','選擇蛋糕');
  $('#count span').textContent=L('Safe slices eaten','已吃的安全蛋糕');
  $('#notes h2').textContent=L('Baker’s Notes','烘焙師的筆記');
  $('#notes').classList.toggle('long',!!game.board.level);
  $('#list').innerHTML=clueList().map((c,j)=>'<div class="clue"><b>'+(j+1)+'</b><span>'+c+'</span></div>').join('');
  $('#notes strong span').textContent=L('Slice map','蛋糕配置圖');
  $('#eat span').textContent=L('Eat','吃掉');$('#scan span').textContent=L('X-ray','透視');
  $('#feast').textContent=L('Feast!','大快朵頤！');
  $('#track').style.setProperty('--n',total());
  update();
}
function update(){
  const gone=game.eaten[t][i],marked=game.flags[t]===i;
  $('#aim').hidden=busy||game.bites>0||game.flags.some(v=>v>=0);
  $('#count b').textContent=game.bites+' / '+total();
  $('#meter').style.width=100*game.bites/total()+'%';
  $('#power b').textContent='× '+P.stars(game);
  $('#power em').innerHTML=[0,1,2].map(n=>'<i class="'+(n<game.bites%3?'on':'')+'"></i>').join('');
  $('#power span').textContent=L((3-game.bites%3)+' to next star','再吃 '+(3-game.bites%3)+' 塊獲得星星');
  $('#selection small').textContent=tier(t)+' · '+(i+1);
  $('#selection strong').textContent=gone?L('Eaten','已吃掉'):known(t,i)?L('Bomb!','炸彈！'):fruit(t,i);
  a11y('#selection',label(t,i)+' · '+L('Change tier (↑ ↓)','切換層數（↑ ↓）'));
  $('#flag span').textContent=game.scans[t]?L('Scanned','已透視'):marked?L('Unflag','拔旗'):L('Flag','插旗');
  $('#flag').classList.toggle('marked',marked);$('#flag').setAttribute('aria-pressed',String(marked));
  $('#eat').disabled=busy||gone||marked;
  $('#flag').disabled=busy||gone||game.scans[t];
  $('#scan').disabled=busy||game.scans[t]||completed(t);
  $('#scan').classList.toggle('low',!P.stars(game));
  a11y('#scan',L('X-ray the ','透視')+tier(t)+L(' tier for one star','，消耗一顆星星'));
  $('#feast').hidden=busy||!game.flags.every(v=>v>=0);
  for(const s of ['#next','#selection','#prev','#notes','#player','#levels','#options','#help','#lang'])$(s).disabled=busy;
}
function save(){
  const {board:{level,seed},eaten,flags,scans,status}=game;
  write('round',{level,seed,eaten,flags,scans,t,i,status});
}
function restore(){
  const state=getJSON('round',null);
  if(!state||![0,1,2].includes(state.level)||!Number.isInteger(state.seed))return false;
  const g=P.start(P.make(state.level,state.seed)),n=g.board.n;
  if(state.status==='lost'){game=g;return true}
  if(state.status==='won'){game=P.start(P.make((state.level+1)%3,173+(state.level+1)%3));return true}
  if(state.status!=='play')return false;
  try{
    for(let a=0;a<3;a++){
      for(let b=0;b<n;b++)if(state.eaten[a][b]===true){
        if(g.board.bombs[a]===b)return false;
        P.act(g,'eat',a,b);
      }
      const flag=state.flags[a];
      if(Number.isInteger(flag)&&flag>=0&&flag<n&&!g.eaten[a][flag])g.flags[a]=flag;
      if(state.scans[a]===true){g.scans[a]=true;g.flags[a]=g.board.bombs[a];g.spent++}
    }
    if(g.status!=='play'||P.stars(g)<0)return false;
    game=g;t=Number.isInteger(state.t)&&state.t>=0&&state.t<3?state.t:0;
    i=Number.isInteger(state.i)&&state.i>=0&&state.i<n?state.i:0;
    return true;
  }catch{return false}
}
function begin(level,seed=173+level){
  if(popup.open)popup.close();
  game=P.start(P.make(level,seed));t=i=0;busy=false;
  toast('');stage.load(game);decorate();save();
}
function choose(a,b,quiet=false){
  if(busy||game.status!=='play')return;
  t=(a+3)%3;i=(b+game.board.n)%game.board.n;stage.choose(t,i);update();
  if(!quiet){sound('flip');say(label(t,i)+(game.eaten[t][i]?L(' eaten',' 已吃掉'):known(t,i)?L(' bomb',' 炸彈'):game.flags[t]===i?L(' flagged',' 已插旗'):''))}
}
function flag(){
  if(busy||!P.act(game,'flag',t,i))return;
  sound('pop');stage.flagUpdate();save();update();
  say(label(t,i)+(game.flags[t]===i?L(' flagged',' 已插旗'):L(' unflagged',' 已拔旗')));
}
function scan(){
  if(busy||game.scans[t]||completed(t))return;
  if(!P.stars(game)){toast(L('Eat '+(3-game.bites%3)+' more safe slices for a star.','再吃 '+(3-game.bites%3)+' 塊安全蛋糕就能獲得一顆星星。'));return}
  P.act(game,'scan',t,i);busy=true;i=game.board.bombs[t];sound('scan');save();update();
  stage.xray(t,i,()=>{busy=false;update();toast(L('Bomb found! ','找到炸彈！')+label(t,i))});
}
function nextBite(){
  const n=game.board.n;
  for(let k=1;k<=3*n;k++){
    const a=(t+Math.floor((i+k)/n))%3,b=(i+k)%n;
    if(!game.eaten[a][b]&&game.flags[a]!==b&&!completed(a))return [a,b];
  }
  for(let a=0;a<3;a++)if(!completed(a))return [a,game.flags[a]];
}
function eat(auto=false){
  if(busy||game.status!=='play'||game.eaten[t][i]||game.flags[t]===i)return;
  busy=true;update();toast('');sound('dive');
  const bad=game.board.bombs[t]===i;
  stage.dive(t,i,bad,()=>{
    P.act(game,'eat',t,i);busy=false;
    if(game.status!=='play'){
      if(game.status==='won'){
        best[game.board.level]=Math.min(best[game.board.level]??99,game.spent);write('best',best);
        for(let a=0;a<3;a++){game.flags[a]=game.board.bombs[a];game.scans[a]=true}
        stage.flagUpdate();sound('star');
      }
      save();update();endScreen();return;
    }
    if(game.bites%3===0&&!auto){sound('star');toast(L('★  +1 star! X-ray a tier.','★  獲得一顆星星！可以透視一層蛋糕了。'))}
    const next=nextBite();
    if(next)choose(...next,true);
    save();update();
    if(auto&&next)eat(true);
    else say(L('Safe! ','安全！')+game.bites+' / '+total()+' · '+label(t,i));
  },auto);
  stage.impact(()=>sound(bad?'boom':'bite'));
}

function button(action,name,style='cream'){
  return '<button data-do="'+action+'" class="'+style+'">'+name+'</button>';
}
function open(view,heading,content,locked=false){
  popup.dataset.view=view;popup.dataset.locked=String(locked);
  $('#dialogBody').innerHTML=(locked?'':'<button id="close" aria-label="'+L('Close','關閉')+'" data-do="close">'+icon('close')+'</button>')+
    '<h2 id="heading">'+heading+'</h2>'+content;
  if(!popup.open)popup.showModal();
  popup.scrollTop=0;
  (popup.querySelector('.primary, .current')||popup.querySelector('button'))?.focus({preventScroll:true});
}
function help(){
  const notes=[
    L('Eat every safe slice. One bomb is hidden in each of the three tiers. A bomb ends your attempt. Retry keeps the same cake.','吃光所有安全的蛋糕。每層各藏一顆炸彈，吃到就失敗。重試時，蛋糕配置會保持不變。'),
    L('Drag to turn the cake. Tap a slice to bring it to the front, then choose Eat. The gold outline shows your selection.','左右拖曳轉動蛋糕。點選一塊讓它轉到正面，確認金色外框的位置後，再按「吃掉」。'),
    L('Read the baker’s notes. Open the slice map to compare all three tiers, including toppings you’ve eaten.','閱讀烘焙師的筆記，打開配置圖比對三層配料。吃過的配料也會保留在圖上。'),
    L('Flag a suspected bomb to prevent eating it. Placing another flag on that tier moves the first. Flag all three to feast on everything else at your own risk.','用旗子標記可疑的蛋糕，避免誤食。同一層只能插一面旗。三層都插好旗後，可以一次吃完其餘蛋糕，標錯就會失敗。'),
    L('Every three safe bites earn one star. X-ray spends a star to find and lock the bomb on the selected tier. Try clearing a cake without a scan!','每吃三塊安全蛋糕就能獲得一顆星星。透視會花一顆星星，找出並鎖定所選那一層的炸彈。也可以挑戰不用透視就過關！')
  ];
  open('help',L('How to play','玩法說明'),'<ol>'+notes.map(v=>'<li>'+v+'</li>').join('')+'</ol><p class="fine">'+L('← → Turn · ↑ ↓ Change tier · E Eat · F Flag · X X-ray · M Map · Esc Close','← → 旋轉 · ↑ ↓ 換層 · E 吃掉 · F 插旗 · X 透視 · M 配置圖 · Esc 關閉')+'</p>'+button('close',L('Got it','知道了'),'primary'));
}
function map(){
  const {n,toppings}=game.board;
  let html='<div id="map" style="--cols:'+n+'"><span></span>';
  for(let j=0;j<n;j++)html+='<span>'+(j+1)+'</span>';
  for(let a=0;a<3;a++){
    html+='<b>'+tier(a)+'</b>';
    for(let b=0;b<n;b++){
      const eaten=game.eaten[a][b],flagged=game.flags[a]===b;
      const name=label(a,b)+(eaten?L(' · eaten',' · 已吃掉'):known(a,b)?L(' · bomb',' · 炸彈'):flagged?L(' · flagged',' · 已插旗'):'');
      const badge=eaten?'<em>✓</em>':flagged?'<em class="flagged">'+icon(known(a,b)?'bomb':'flag')+'</em>':'';
      html+='<button data-do="slice-'+a+'-'+b+'" title="'+name+'" aria-label="'+name+'" class="'+(eaten?'gone ':'')+(t===a&&i===b?'chosen':'')+'">'+icon(toppings[a][b])+badge+'</button>';
    }
  }
  html+='</div><div id="legend">'+['berry','mint','cherry'].map((key,j)=>'<span>'+icon(key)+L(['Strawberry','Mint','Cherry'][j],['草莓','薄荷','櫻桃'][j])+'</span>').join('')+'</div>';
  open('map',L('Slice map','蛋糕配置圖'),html+'<p class="fine">'+L('Tap a slice to select it. The ends meet. Right means +1, opposite means +'+(n/2)+'. A check marks an eaten slice.','點選圖上的一塊蛋糕。頭尾相連，往右是 +1，正對面是 +'+(n/2)+'。打勾表示已吃掉。')+'</p><ol>'+clueList().map(s=>'<li>'+s+'</li>').join('')+'</ol>');
}
function people(){
  open('people',L('Pick a groundhog','選擇土撥鼠'),'<div id="people">'+Array.from({length:5},(_,j)=>button('hog-'+j,'<img src="'+stage.portrait(j)+'" alt=""><span>'+who(j)+(j<3?' ♀':' ♂')+'</span>',j===hog?'current':'')).join('')+'</div><p class="fine center">'+L('Switch any time. Your cake stays the same.','隨時都能更換角色，蛋糕進度會保留。')+'</p>');
}
function levels(){
  open('levels',L('Choose a cake','選擇蛋糕'),P.recipes.map((r,j)=>{
    const cleared=best[j]!=null;
    return button('level-'+j,'<i>'+(j+1)+'</i><span><b>'+title(j)+'</b><small>'+L(3*(r.n-1)+' safe slices','安全蛋糕 '+3*(r.n-1)+' 塊')+(cleared?L(' · Best X-rays used: ',' · 最少透視次數 ')+best[j]:'')+'</small></span>'+(cleared?'✓':icon('next')),'recipe'+(j===game.board.level?' current':''));
  }).join('')+button('random',L('Shuffle this cake','重新排列這個蛋糕')));
}
function settings(){
  open('options',L('Settings','設定'),'<label class="row">'+L('Mute sound effects','關閉音效')+'<input id="mute" type="checkbox" '+(mute?'checked':'')+'></label><label class="row">'+L('Effects volume','音效音量')+'<input id="volume" type="range" min="0" max="100" value="'+Math.round(volume*100)+'"></label>'+button('restart',L('Restart this cake','重新開始這一關'))+button('random',L('Shuffle the slices','重新排列蛋糕'))+'<p class="fine center">'+(storageOK?L('Your current cake and best scores save on this device.','本機會保留目前的蛋糕和最佳紀錄。'):L('Storage is unavailable. Keep this window open to keep playing.','無法儲存，請保持此視窗開啟以繼續遊戲。'))+'</p>');
  $('#mute').onchange=e=>{mute=e.target.checked;write('mute',mute);sound('pop')};
  $('#volume').oninput=e=>{volume=+e.target.value/100;write('volume',volume)};
  $('#volume').onchange=()=>sound('pop');
}
function confirmAction(action){
  const feast=action==='feast';
  if(!feast&&!game.bites&&game.flags.every(f=>f===-1)){run(action);return}
  open('confirm',feast?L('Trust your flags?','相信你的旗子嗎？'):L('Start a new attempt?','要重新開始嗎？'),
    '<p class="center">'+(feast?L(who(hog)+' will eat every unflagged slice. One missed bomb ends this attempt.',who(hog)+' 會吃光所有沒有插旗的蛋糕。漏掉一顆炸彈就會失敗。'):L('This replaces your current cake progress. Your best scores are safe.','本局進度將被取代，最佳紀錄會保留。'))+'</p><div class="actions">'+button('close',L('Cancel','取消'))+button('do-'+action,feast?L('Feast!','開動！'):L('Start','開始'),'primary')+'</div>');
}
function run(action){
  if(popup.open)popup.close();
  const level=game.board.level;
  if(action==='feast'){
    const piece=nextBite();if(piece){choose(...piece,true);eat(true)}return;
  }
  if(action==='restart')begin(level,game.board.seed);
  else if(action==='random')begin(level,Math.floor(Math.random()*4294967296));
  else begin(+action.split('-')[1]);
}
function endScreen(){
  const lost=game.status==='lost',l=game.board.level;
  const hint=lost?L('The bomb was in ','炸彈藏在 ')+label(t,i)+L('. Your next try has the same clues.','。重試時線索會保持不變。'):
    L(total()+' safe slices eaten · '+game.spent+' X-rays used','吃了 '+total()+' 塊安全蛋糕 · 透視 '+game.spent+' 次');
  open('result',lost?L('That cake was a bomb!','蛋糕有詐！'):game.spent===0?L('Perfect deduction!','完美推理！'):L('Cake cleared!','成功過關！'),
    '<div class="win">'+icon(lost?'bomb':'star')+'</div><p class="center">'+hint+'</p><div class="actions">'+button(lost?'do-restart':l===2?'do-random':'do-level-'+(l+1),lost?L('Retry','重試'):l===2?L('New puzzle','新謎題'):L('Next cake','下一關'),'primary')+button('other',L('Choose cake','選擇蛋糕'))+'</div>',true);
}
popup.onclick=e=>{
  const btn=e.target.closest('[data-do]');
  if(!btn){
    if(e.target===popup&&popup.dataset.locked==='false'){
      const r=popup.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close();
    }
    return;
  }
  sound('flip');
  const s=btn.dataset.do,parts=s.split('-');
  if(s==='close')popup.close();
  else if(s==='other'){levels();popup.dataset.locked='true';$('#close').dataset.do='back'}
  else if(s==='back')endScreen();
  else if(s.startsWith('slice-')){popup.close();choose(+parts[1],+parts[2])}
  else if(s.startsWith('hog-')){
    hog=+parts[1];write('hog',hog);stage.changeHog(hog);decorate();popup.close();
  }
  else if(s.startsWith('do-'))run(s.slice(3));
  else if(game.status!=='play')run(s);
  else if(s==='level-'+game.board.level)popup.close();
  else confirmAction(s);
};
popup.oncancel=e=>{if(popup.dataset.locked==='true'){e.preventDefault();if(popup.dataset.view==='levels')endScreen()}};
const handlers={
  eat:()=>eat(),flag,scan,help,options:settings,levels,player:people,notes:map,feast:()=>confirmAction('feast'),
  selection:()=>choose(t+1,i),prev:()=>choose(t,i-1),next:()=>choose(t,i+1),
  lang:()=>{zh=!zh;write('zh',zh);toast('');decorate()}
};
for(const [id,fn] of Object.entries(handlers))$('#'+id).onclick=()=>{if(!busy&&game.status==='play')fn()};
document.addEventListener('keydown',e=>{
  if(popup.open||e.altKey||e.metaKey||e.ctrlKey||busy||game.status!=='play')return;
  const keys={ArrowUp:()=>choose(t-1,i),ArrowDown:()=>choose(t+1,i),ArrowLeft:handlers.prev,ArrowRight:handlers.next,e:handlers.eat,f:flag,x:scan,m:map,'?':help};
  const action=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(action){e.preventDefault();if(!e.repeat||e.key.startsWith('Arrow'))action()}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)ctx?.suspend().catch(()=>{});else ctx?.resume().catch(()=>{});
});
try{
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  stage=Bakery($('#scene'),choose);stage.changeHog(hog);
  if(restore()){stage.load(game);stage.choose(t,i);decorate()}else begin(0);
  requestAnimationFrame(()=>{$('#loading').hidden=true});
}catch(err){
  $('#loading span').textContent=L('The 3D kitchen could not open. Enable WebGL and reload the game.','無法開啟 3D 廚房。請啟用 WebGL 並重新載入遊戲。');
  console.error(err);
}

})();
