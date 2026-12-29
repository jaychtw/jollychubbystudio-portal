(() => {
'use strict';
const $=id=>document.getElementById(id), stage=$('stage'),land=$('land'),title=$('title'),field=$('field'),talk=$('talk'),over=$('overlay');
const keyBase='jc.al.v1.',memory={};
let canSave=true;
function read(name,fallback){
  try{return JSON.parse(localStorage.getItem(keyBase+name))??fallback}
  catch{canSave=false;return memory[name]??fallback}
}
function write(name,value){
  memory[name]=JSON.parse(JSON.stringify(value));
  try{localStorage.setItem(keyBase+name,JSON.stringify(value))}catch{canSave=false}
}
const prefs=read('preferences',{lang:navigator.language?.startsWith('zh')?1:0,sound:true,quiet:matchMedia('(prefers-reduced-motion:reduce)').matches});
const tr=(a,b)=>prefs.lang?b:a,loc=p=>p[prefs.lang],quiet=()=>prefs.quiet;
const art=id=>window.AL_ART?.[id]||'assets/'+id+'.webp';
const pictures={},pool=window.AL_ART?Object.keys(window.AL_ART):[
  ...Object.keys(PLACES),'cover','map','end','transfer','farewell',...'kevin otto patch venn kevin-up otto-up patch-up venn-up kevin-step otto-step patch-step venn-step drone scarab sentry wolf george adam cunningham elder child keeper worker crate relay panel tea scrap tool lamp emitter ship'.split(' ')];
const MAX={kevin:120,otto:210,patch:95,venn:140,elder:120};
const roman=['','I','II','III','IV','V','VI','VII','VIII'];
const chapter=s=>s.chapter===8?tr('Epilogue','尾聲'):tr('Chapter '+roman[s.chapter],'第 '+s.chapter+' 章');
const glyph={
 book:'<path d="M12 21Q8 17 2 19V4q6-2 10 2 4-4 10-2v15q-6-2-10 2ZM12 6v14"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',next:'<path d="M4 12h16M13 5l7 7-7 7"/>',
 globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 muted:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 gear:'<circle cx="12" cy="12" r="3.5"/><path d="M9 5l1-3h4l1 3 3 1 3 1-1 4 1 4-3 2-2 1-2 4h-4l-2-4-3-1-2-3 1-3-1-4 3-1Z"/>'
};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+glyph[k]+'</svg>';
const rule='<div class="rule" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" stroke="currentColor" fill="none"/><path d="M20 0 23 17 38 20 23 23 20 40 17 23 2 20 17 17Z"/><path d="M8 8 20 17 32 8 23 20 32 32 20 23 8 32 17 20Z"/></svg></div>';
const btn=(action,label,cls='menu-btn',aria='')=>'<button data-act="'+action+'" class="'+cls+'"'+(aria?' aria-label="'+aria+'" title="'+aria+'"':'')+'>'+label+'</button>';
const closeBtn=()=>btn('back',svg('close'),'disc x',tr('Close','關閉'));
let mode='boot',save,scene,selected=0,dialogue,menuBack,returnView,noticeTimer,carrying=false,action,zoom=0,zoomGoal=0,openingSave;
const terrain=makeTerrain($('terrain'));
const walk=makeField({art,pictures,onUse:use,onMenu:journal,onAtlas:()=>atlas(false),word:tr,localize:loc,isQuiet:quiet,isPlaying:()=>mode==='field'});
const effect=Sound.play;
function initial(i=0){return {i,step:0,marks:[],visited:[],kits:2,hp:{...MAX},pos:[...STORY[i].start],intro:true}}
function validSave(v){return v&&STORY[v.i]?.steps[v.step]&&Array.isArray(v.marks)&&Array.isArray(v.visited)}
function checkpoint(){if(!save||!scene||save.practice)return;save.carrying=carrying;write('save',save)}
function notice(msg){
  const toast=$('toast');toast.textContent=msg;toast.classList.add('active');
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>toast.classList.remove('active'),2050);
}
function applyPrefs(){
  document.documentElement.lang=tr('en','zh-TW');
  document.title=tr('AL · Last Savant of the World','AL · 世上最後的賢者');
  stage.classList.toggle('calm',prefs.quiet);write('preferences',prefs);
}
function setMode(next){
  mode=next;selected=0;
  $('practiceExit').hidden=mode!=='battle'||!save?.practice;
  title.hidden=mode!=='title';land.hidden=mode==='title'||!scene;
  field.hidden=mode!=='field';talk.hidden=!['talk','choose'].includes(mode);
  over.hidden=!['atlas','dialog','ending','puzzle'].includes(mode);
  if(!['field','talk','choose','battle'].includes(mode))walk.release();
  if(over.hidden)over.innerHTML='';
  if(talk.hidden)talk.innerHTML='';
  if(title.hidden)title.innerHTML='';
}
function opening(){
  Combat.close();walk.reset();scene=save=null;zoom=zoomGoal=0;
  setMode('title');Sound.ambience('plains');
  openingSave=read('save',null);
  const has=validSave(openingSave),menu=[];
  if(has&&!openingSave.done)menu.push(['continue',tr('Continue','繼續旅程')]);
  menu.push(['new',tr('New Game','開始新旅程')]);
  if(has&&openingSave.done)menu.push(['continue',tr('Revisit the ending','重溫結局')]);
  menu.push(['practice',tr('Battle Practice','戰鬥練習')],['guide',tr('How to Play','遊戲說明')],['settings',tr('Settings','設定')]);
  title.innerHTML='<img class="cover" alt="" src="'+art('cover')+'"><div class="veil"></div>'+
    '<div id="crest">'+rule+'<h1>AL</h1><p>'+tr('Last Savant of the World','世上最後的賢者')+'</p></div>'+
    '<div id="opening">'+menu.map(([a,l],i)=>btn(a,'<span>'+l+'</span>',i===0?'selected':'')).join('')+'</div>'+
    '<div class="studio">Jolly Chubby Studio</div><div class="tools">'+
    btn('lang',svg('globe')+tr('繁','EN'),'lang',tr('切換為繁體中文','Switch to English'))+
    btn('sound',svg(prefs.sound?'sound':'muted'),'disc',prefs.sound?tr('Mute','靜音'):tr('Sound on','開啟音效'))+
    (document.fullscreenEnabled?btn('fullscreen',svg('full'),'disc',tr('Full screen','全螢幕')):'')+'</div>';
  menuBack=opening;
}
function startNew(){
  save=initial();carryScene();checkpoint();atlas(true);
}
function carryScene(){
  scene=STORY[save.i];carrying=Boolean(save.carrying);
  walk.reset();land.hidden=false;$('tint').style.opacity='0';$('actors').style.opacity='1';
  terrain.set(pictures[scene.loc],scene.loc);terrain.draw(performance.now()/1000,0,quiet());
  Sound.ambience(scene.loc);walk.setup(scene,save,carrying);
}
function goField(rebuild=false){
  dialogue=null;
  if(rebuild)walk.setup(scene,save,carrying);
  setMode('field');walk.highlight(null);walk.release();checkpoint();
  if(!canSave&&save.i===0&&save.step===0)notice(tr('Progress lasts until you close this window','關閉視窗前會保留進度'));
}
function intro(){
  if(!save.intro)return goField();
  lines(scene.intro,()=>{save.intro=false;goField()});
}
function showDialog(html,back){
  if(!scene){title.hidden=false;}
  setMode('dialog');menuBack=back;
  if(!scene){
    title.hidden=false;
    title.innerHTML='<img class="cover" alt="" src="'+art('cover')+'"><div class="veil"></div>';
  }
  over.innerHTML='<div class="dialog panel" role="dialog" aria-modal="true">'+html+closeBtn()+'</div>';
}
function journal(){
  if(mode==='field'){walk.release();checkpoint()}
  const party=scene.party.map(id=>'<div class="card"><img alt="" src="'+art(id)+'"><b>'+loc(NAMES[id])+'</b><progress max="'+MAX[id]+'" value="'+save.hp[id]+'"></progress><small>'+save.hp[id]+' / '+MAX[id]+'</small></div>').join('');
  const found=scene.extras.filter((_,n)=>save.visited.includes(save.i+'-'+n)).length;
  showDialog('<div class="small">'+chapter(scene)+' · '+loc(PLACES[scene.loc])+'</div><h2>'+loc(scene.title)+'</h2>'+rule+
   '<div class="party-row">'+party+'</div><div class="checks">'+tr('Field kits','隨身修護包')+' × '+save.kits+'　 ·　'+tr('Discoveries','探索')+' '+found+' / '+scene.extras.length+'</div>'+
   '<p class="objective">'+(carrying?tr('Carry the crate to George','把木箱搬到喬治身邊'):loc(scene.steps[save.step].goal))+'</p>'+
   btn('back',tr('Resume','繼續旅程'),'menu-btn main-btn')+
   '<div class="row">'+btn('world',tr('World map','世界地圖'))+btn('guide',tr('How to play','遊戲說明'))+'</div>'+
   '<div class="row">'+btn('settings',tr('Settings','設定'))+btn('quit',tr('Save & return to title','儲存並返回標題'))+'</div>',()=>goField(true));
}
function guide(){
  const data=[
   [tr('Walk','移動'),tr('WASD, arrows or tap the ground','WASD、方向鍵或點選地面')],
   [tr('Investigate','調查'),tr('Tap a glint or press Enter nearby','點選亮點，或靠近後按 Enter')],
   [tr('Follow the story','推進故事'),tr('Choose the gold diamond or the task below','點選金色菱形或下方的目標')],
   [tr('Confirm / back','確認／返回'),tr('Space, Z, Enter  /  X, Esc','空白鍵、Z、Enter ／ X、Esc')],
   [tr('Journal / map','旅程／地圖'),tr('Esc or the book  /  M or the compass','Esc 或書本／M 或指南針')],
   [tr('Combat','戰鬥'),tr('1–4 or ↑ ↓ · change ally with ← → · H for help','1–4 或 ↑ ↓　← → 切換隊員　H 說明')]
  ];
  showDialog('<h2>'+tr('How to Play','遊戲說明')+'</h2>'+rule+'<div class="sheet">'+data.map(p=>'<div class="row"><b>'+p[0]+'</b><span>'+p[1]+'</span></div>').join('')+'</div><p>'+
   tr('Travel advances the calendar. Take your time exploring. Progress saves automatically on this device.','只有旅行會推進日期，儘管慢慢探索。進度會自動儲存在本機。')+'</p>'+btn('back',tr('Back','返回'),'menu-btn main-btn'),scene?journal:opening);
}
function settings(){
  const toggle=b=>b?tr('On','開'):tr('Off','關');
  const rows=[['lang',tr('Language','語言'),tr('English','繁體中文')],['sound',tr('Sound effects','音效'),toggle(prefs.sound)],['motion',tr('Reduce motion','減少動態效果'),toggle(prefs.quiet)]];
  if(document.fullscreenEnabled)rows.push(['fullscreen',tr('Full screen','全螢幕'),toggle(!!document.fullscreenElement)]);
  showDialog('<h2>'+tr('Settings','設定')+'</h2>'+rule+'<div class="sheet">'+rows.map(r=>btn(r[0],'<div class="row" style="width:100%;border:none"><span>'+r[1]+'</span><b>‹　'+r[2]+'　›</b></div>')).join('')+'</div>'+btn('back',tr('Done','完成'),'menu-btn main-btn'),scene?journal:opening);
}
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
    if(mode==='dialog')settings();
  }catch{notice(tr('Full screen is unavailable here','此處無法使用全螢幕'))}
}
const mapCoords={outpost:[49.6,15.4],reach:[48,35],city:[49.5,59.8],orphanage:[78,49],town:[69.5,65.2],tula:[57.7,75.2],crash:[52,84.5]};
const regions={factory:'city',server:'outpost',ridge:'reach',epilogue:'orphanage'};
function atlas(advance,origin='field'){
  setMode('atlas');effect('paper');
  const here=regions[scene.loc]||scene.loc;
  menuBack=advance?intro:origin==='journal'?journal:()=>goField(true);
  const shown=here==='plains'?{...mapCoords,plains:[60.5,40.5]}:mapCoords;
  const names=Object.entries(shown).map(([id,[x,y]])=>'<span style="left:'+x+'%;top:'+y+'%" class="place '+(id===here?'here':'')+'">'+loc(PLACES[id])+'</span>').join('');
  const roads=['M927 426 Q1080 373 984 356 Q936 330 800 314 Q737 214 819 121','M960 486 C1140 495 1150 410 1302 437 Q1293 534 1167 584 Q1110 533 965 505','M781 533 Q711 644 873 774 Q985 776 966 677 Q953 609 898 539'];
  const svgMap='<svg class="route" viewBox="0 0 1672 941">'+roads.map((d,i)=>'<path d="'+d+'" fill="none" stroke="'+(i===0?'#453127':'#6d472f')+'" stroke-width="3.4" stroke-dasharray="6 7" opacity=".75"/>').join('')+'</svg>';
  const leader=scene.party.length===1?'　·　'+loc(NAMES[scene.party[0]]):'';
  const verb=scene.loc==='server'||save.i===5?tr('Enter','進入'):tr('Travel','出發');
  over.innerHTML='<div class="atlas" style="background-image:url('+art('map')+')">'+svgMap+names+'<div class="map-banner panel"><div class="small">'+chapter(scene)+leader+'</div><h2>'+loc(scene.title)+'</h2><div class="subtitle">'+loc(PLACES[scene.loc])+'</div></div>'+
    btn('mapGo',(advance?verb:tr('Back','返回'))+svg('next'),'menu-btn map-go')+'</div>';
}
function lines(list,done,beat=''){
  const visible=(list||[]).filter(l=>!l[3]||(l[3].startsWith('!')?!save.marks.includes(l[3].slice(1)):save.marks.includes(l[3])));
  if(!visible.length)return done();
  dialogue={list:visible,n:0,done,beat};setMode('talk');drawText();
}
function drawText(){
  const {n,list,beat}=dialogue,line=list[n],id=line[0],speaker=id?loc(NAMES[id]||id):'';
  walk.highlight(id==='al'?'otto':id);
  let prop='';
  if(beat==='server:0'){
    prop='<svg id="sign" role="img" aria-label="'+(n?'AI':'AL')+'" viewBox="0 0 216 121"><defs><linearGradient id="steel" x2=".1" y2="1"><stop stop-color="#e5dcca"/><stop offset="1" stop-color="#928372"/></linearGradient></defs><rect x="2" y="2" width="212" height="117" rx="7" fill="url(#steel)" stroke="#493b2a" stroke-width="4"/><path d="M52 96L80 25 108 96M61 72H99M133 22V99" fill="none" stroke="#171f23" stroke-width="14"/><g fill="#5f5349"><circle cx="14" cy="14" r="4"/><circle cx="202" cy="14" r="4"/><circle cx="14" cy="107" r="4"/><circle cx="202" cy="107" r="4"/></g><path class="rust" d="M128 83L146 84 148 87 165 85 173 87 184 85 182 99 164 98 154 101 144 98 127 99Z" fill="#432c21"/></svg>';
    if(n)requestAnimationFrame(()=>$('sign')?.classList.add('clean'));
  }
  const plate=(id,caption,fade)=>'<img class="plate" style="animation-duration:'+(fade?'.65s':'0s')+'" alt="'+caption+'" src="'+art(id)+'">';
  if(beat==='ridge:3'){
    if(n===list.length-1){
      prop='<img id="ship" alt="" src="'+art('ship')+'">';
      walk.finish('ship');requestAnimationFrame(()=>requestAnimationFrame(()=>$('ship')?.classList.add('away')));
    }else prop=plate('farewell',tr('Otto and Venn wave from the ramp.','奧托與溫恩站在舷梯上揮手。'),n===0);
  }
  if(beat==='server:2'&&n>=4)prop=plate('transfer',tr('Otto holds both hands up to the light.','奧托對著光舉起雙手。'),n===4);
  if(beat==='epilogue:2')prop=plate('end',tr('Patch watches over the children by the open door.','補丁在敞開的房門邊守著孩子們。'),n===0);
  if(beat==='epilogue:2'&&n>0){$('tint').style.opacity='.65';walk.finish('night')}
  if(beat==='factory:0'&&scene.chapter===3&&n===list.length-1)$('tint').style.opacity='.63';
  if(beat==='outpost:2'||(beat==='server:2'&&n===4))effect('link');
  if(beat==='server:2'&&n===4)$('tint').style.opacity='.34';
  if(beat==='tula:3'||beat==='city:2'&&scene.chapter===4)effect('link');
  talk.innerHTML=prop+'<button data-act="next" class="panel talk-panel" aria-live="polite">'+
    (speaker?'<span class="speaker-name">'+speaker+'</span>':'')+
    '<span class="page">'+(n+1)+' / '+list.length+'</span><span class="speech">'+line[1+prefs.lang]+'</span><span class="next">▾</span></button>';
}
function nextLine(){
  if(mode!=='talk')return;
  if(++dialogue.n<dialogue.list.length){effect('move');drawText();return}
  const done=dialogue.done;dialogue=null;talk.innerHTML='';walk.highlight(null);done();
}
function choose(options,finish){
  setMode('choose');
  action=n=>{
    const option=options[n];if(!option)return;
    if(option.mark&&!save.marks.includes(option.mark))save.marks.push(option.mark);
    give(option.give);lines(option.lines,finish);
  };
  talk.innerHTML='<div class="options">'+options.map((o,i)=>btn('opt'+i,loc(o.label),'menu-btn'+(i===0?' selected':''))).join('')+'</div>';
}
function give(count){
  if(!count)return;save.kits+=count;effect('heal');notice(tr('Field kit','隨身修護包')+'  +'+count);
}
function use(n,item){
  if(mode!=='field')return;
  walk.release();effect('ok');
  if(n>0){
    const key=save.i+'-'+(n-1);
    return lines(item.lines,()=>{
      if(!save.visited.includes(key)){save.visited.push(key);give(item.give)}
      goField(true);
    });
  }
  const step=scene.steps[save.step],beat=scene.loc+':'+save.step;
  if(beat==='town:1'&&!carrying){
    carrying=true;
    return lines([['george','Bring it up to the counter. Take your time.','搬到櫃檯這邊來。慢慢走。']],()=>goField(true));
  }
  carrying=false;
  const complete=()=>{give(step.give);advance()};
  const resolve=()=>lines(step.after,complete);
  const after=()=>step.fight?battle(step.fight,resolve):resolve();
  const encounter=()=>lines(step.lines,()=>step.choice?choose(step.choice.options,after):after(),beat);
  if(['2:tula:3','3:factory:1','4:city:1','7:ridge:1'].includes(scene.chapter+':'+beat))return tune(beat,encounter);
  encounter();
}
function advance(){
  if(scene.chapter===3&&save.step===0){$('tint').style.opacity='0';effect('solar')}
  if(scene.loc==='server'&&save.step===2)save.hp={...MAX};
  if(save.step+1<scene.steps.length){save.step++;return goField(true)}
  if(save.i+1===STORY.length){save.done=true;checkpoint();return ending()}
  save.i++;save.step=0;save.carrying=false;save.intro=true;save.pos=STORY[save.i].start.slice();save.trail=null;
  // The inn, roadside camp, station repair and last camp restore the party.
  if([5,7,10,12].includes(save.i))save.hp={...MAX};
  carryScene();checkpoint();atlas(true);
}
function battle(enemies,win){
  if(save.practice){
    $('practiceExit').innerHTML=svg('close');
    $('practiceExit').setAttribute('aria-label',tr('Leave practice','離開戰鬥練習'));
    $('practiceExit').onclick=opening;
  }
  setMode('transition');zoomGoal=1;$('actors').style.opacity='0';effect('slash');
  setTimeout(()=>{
    setMode('battle');
    Combat.start({party:scene.party,hp:{...save.hp},kits:save.kits,enemies,loc:scene.loc,
     lang:prefs.lang,chapter:scene.chapter,reducedMotion:prefs.quiet,sfx:effect,sprite:art,
     win:(hp,kits)=>{
       save.hp=hp;save.kits=kits;setMode('transition');zoomGoal=0;
       setTimeout(()=>{$('actors').style.opacity='1';win()},quiet()?0:480);
     }});
  },quiet()?0:480);
}
function ending(){
  setMode('ending');menuBack=opening;effect('win');
  over.innerHTML='<img class="cover" src="'+art('end')+'" alt=""><div class="end credits"><h2>'+tr('The End','全劇終')+'</h2>'+rule+'<p>'+tr('Discoveries','探索')+'　'+save.visited.length+' / '+STORY.reduce((a,b)=>a+b.extras.length,0)+'</p>'+btn('title',tr('Return to title','返回標題'))+'</div>';
}

// Three unhurried field instruments. Each interaction makes a physical change
// that can be seen immediately, with a second cue independent of colour.
function tune(beat,finish){
  setMode('puzzle');
  const configs={
    'tula:3':['patch',['A faint pulse','微弱的脈動'],['Follow the gaps. Choose the trace with three beats, then a pause.','注意脈動的間隔。選出連響三聲後停頓的訊號。']],
    'factory:1':['otto',['First light','晨光'],['Turn the mirrors until all three catch the sun.','轉動三面反射鏡，讓陽光照進每一面。']],
    'city:1':['venn',['Dead relay','失效的中繼器'],['The relay echoed a signal in reverse. Send the pulses back in the opposite order.','中繼器把訊號反過來了。請按照相反的順序回傳脈衝。']],
    'ridge:1':['emitter',['A call home','呼喚故鄉'],['Match the outgoing signal to the three peaks on the receiver.','調整輸出訊號，對準接收器的三個波峰。']]
  };
  const [icon,heading,help]=configs[beat],solar=icon==='otto',listen=icon==='patch',analyze=icon==='venn';
  const goal=solar?[2,2,2]:[2,4,3],values=solar?[0,1,3]:[4,1,2],tones=[2,3,1];
  let picked=[],cursor=0,feedback='';
  const wave=n=>'<div class="wave">'+Array.from({length:n},(_,i)=>'<i style="height:'+(i%2?65:90)+'%"></i>').join('')+'</div>';
  const trace=(count)=>'<div class="trace">'+Array.from({length:2},()=>wave(count)+'<b>—</b>').join('')+'</div>';
  const match=i=>values[i]===goal[i];
  function render(){
    let controls='';
    for(let i=0;i<3;i++){
      const count=[2,4,3][i];
      const visual=listen?trace(count):analyze?wave(i+1):solar?'<span class="mirror" style="transform:rotate('+(values[i]-2)*45+'deg)"></span>':wave(values[i]);
      const caption=listen?count+tr(' beats',' 聲'):analyze?String(i+1):match(i)?'✓':solar?(values[i]-2)*45+'°':values[i]+' / '+goal[i];
      controls+=btn('dial'+i,visual+'<span>'+caption+'</span>','menu-btn dial'+(cursor===i?' selected':'')+(!listen&&!analyze&&match(i)?' active':''));
    }
    const cue=analyze?'<div class="readout">2 　 3 　 1　↶　'+[0,1,2].map(i=>picked[i]||'·').join('　')+'</div>':'';
    over.innerHTML='<div class="panel dialog instrument"><img alt="" src="'+art(icon)+'"><h2>'+loc(heading)+'</h2><p>'+loc(help)+'</p>'+cue+'<div class="row">'+controls+'</div><div class="response" role="status">'+feedback+'</div>'+btn('skip',tr('Ask for a hint','查看提示'))+closeBtn()+'</div>';
  }
  function done(){
    effect(solar?'solar':listen?'link':'analyze');
    setMode('transition');setTimeout(finish,quiet()?0:300);
  }
  action=n=>{
    cursor=n;effect('move');feedback='';
    if(listen){
      if(n===2)return done();
      feedback=tr('The sound fades. Try another trace.','聲音消失了，換一條訊號試試。');
    }else if(analyze){
      if(tones[2-picked.length]===n+1){picked.push(n+1);if(picked.length===3)return done()}
      else{picked=[];feedback=tr('No answer. Start on the right of the readout.','沒有回應。從讀數最右邊開始。')}
    }else{
      values[n]=solar?(values[n]+1)%4:(values[n]%4)+1;
      if(goal.every((_,i)=>match(i)))return done();
      feedback=tr('Aligned','已對準')+'　'+goal.filter((_,i)=>match(i)).length+' / 3';
    }
    render();
  };
  menuBack=()=>goField(true);
  returnView=()=>{
    feedback=listen?tr('Listen to the third trace.','聽聽第三條訊號。'):analyze?'1　→　3　→　2':solar?tr('Tap each mirror until it stands upright at 0°.','點選每面鏡子，轉到 0° 為止。'):tr('Tap the three controls to set 2, 4, 3.','依序點選三個控制器，調到 2、4、3。');
    render();
  };
  render();
}
function activate(id){
  if(!id||mode==='transition'||mode==='boot'||mode==='battle')return;
  Sound.start();
  if(id!=='next'&&!id.startsWith('dial'))effect(id==='back'?'back':'ok');
  switch(id){
    case 'new':
      if(!validSave(openingSave))return startNew();
      return showDialog('<h2>'+tr('Start again?','重新開始？')+'</h2><p>'+tr('This will replace your saved journey.','目前的旅程進度將會被取代。')+'</p><div class="row">'+btn('back',tr('Cancel','取消'))+btn('begin',tr('New Game','重新開始'))+'</div>',opening);
    case 'begin':return startNew();
    case 'practice':
      save=initial(STORY.findIndex(s=>s.loc==='plains'));save.practice=true;
      carryScene();return battle(['drone','drone'],opening);
    case 'continue':save=openingSave;carryScene();return save.done?ending():intro();
    case 'title':return opening();
    case 'quit':checkpoint();return opening();
    case 'guide':return guide();
    case 'settings':return settings();
    case 'sound':prefs.sound=!prefs.sound;Sound.toggle(prefs.sound);break;
    case 'lang':prefs.lang=1-prefs.lang;break;
    case 'motion':prefs.quiet=!prefs.quiet;break;
    case 'fullscreen':return full();
    case 'next':return nextLine();
    case 'back':case 'mapGo':return menuBack();
    case 'world':return atlas(false,'journal');
    case 'skip':return returnView();
    default:if(/^(dial|opt)[0-2]$/.test(id))return action(Number(id.at(-1)));return;
  }
  applyPrefs();
  if(mode==='title')opening();else settings();
}
const keys={a:'left',d:'right',w:'up',s:'down',arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down'};
const ok=['enter',' ','z','e','f'],cancel=['escape','x','backspace'];
function controls(){
  return [...stage.querySelectorAll(({title:'#opening button',choose:'.options button',puzzle:'.dial',atlas:'.map-go',ending:'.end button',dialog:'.dialog button:not(.x)'})[mode]||'.noop')];
}
function select(i,focus=true){
  const list=controls();if(!list.length)return;
  selected=(i+list.length)%list.length;
  list.forEach((b,n)=>b.classList.toggle('selected',n===selected));
  if(focus)list[selected].focus({preventScroll:true});
}
stage.addEventListener('pointerover',e=>{
  if(!['title','choose','puzzle'].includes(mode)||e.pointerType==='touch')return;
  const i=controls().indexOf(e.target.closest('button'));
  if(i>=0&&i!==selected){select(i,false);effect('move')}
});
stage.addEventListener('click',e=>{
  if(e.target.closest('#combat'))return;
  const button=e.target.closest('[data-act]');
  if(button)return activate(button.dataset.act);
  if(mode==='talk'&&e.target.closest('#talk'))nextLine();
});
window.addEventListener('keydown',event=>{
  const k=event.key.toLowerCase();
  if(event.metaKey||event.ctrlKey||event.altKey||k==='tab'||k==='shift')return;
  if(!keys[k]&&!ok.includes(k)&&!cancel.includes(k)&&!['h','?','m','1','2','3','4'].includes(k))return;
  if((k==='enter'||k===' ')&&document.activeElement?.matches('button:focus-visible')&&
     (mode==='field'||(mode!=='battle'&&!controls().includes(document.activeElement))))return;
  event.preventDefault();
  if(event.repeat)return;
  Sound.start();
  if(mode==='battle')return Combat.key(event.key);
  if(mode==='talk'){if(ok.includes(k))nextLine();return}
  if(mode==='field'){
    if(keys[k])walk.steer(keys[k]);
    else if(ok.includes(k))walk.confirm();
    else if(k==='m')atlas(false);
    else if(cancel.includes(k))journal();
    else if(k==='h'||k==='?')guide();
    return;
  }
  if(cancel.includes(k)||k==='m'&&mode==='atlas'){
    if(['atlas','dialog','puzzle','ending'].includes(mode))return activate('back');
  }
  if(keys[k]){select(selected+(['up','left'].includes(keys[k])?-1:1));effect('move')}
  if(['puzzle','choose'].includes(mode)&&/^[123]$/.test(k)){controls()[Number(k)-1]?.click();return}
  if(ok.includes(k)){
    const list=controls(),focused=list.indexOf(document.activeElement);
    const b=list[focused>=0?focused:selected];if(b)activate(b.dataset.act);
  }
});
window.addEventListener('keyup',e=>{const d=keys[e.key.toLowerCase()];if(d)walk.release(d)});
window.addEventListener('blur',()=>walk.release());
window.addEventListener('pagehide',()=>{if(mode==='field')checkpoint()});
document.addEventListener('pointerdown',()=>Sound.start(),{passive:true});
const particles=Array.from({length:145},()=>[Math.random()*1280,Math.random()*720,Math.random(),Math.random()*6.28]);
const air=$('air').getContext('2d'),wrap=(n,w)=>(n%w+w)%w;
let lastAir=-1,oldState='';
function weather(t){
  const name=scene?.loc||'title',still=quiet(),state=mode+name+still;
  if(state===oldState&&(still||t-lastAir<1/30))return;
  oldState=state;lastAir=t;
  air.clearRect(0,0,1280,720);
  if(still||mode==='atlas'||mode==='dialog')return;
  const snow=name==='reach'||name==='ridge',desert=['crash','tula'].includes(name);
  air.fillStyle=snow?'#e2f7ff':desert?'#fce4a7':'#fff2ba';
  const num=snow?145:desert?64:scene?43:66;
  for(let i=0;i<num;i++){
    const [x,y,w,r]=particles[i],drift=Math.sin(t*.6+r);
    const xx=wrap(x+t*(snow?-46:desert?36:8)*(1+w)+drift*11,1280);
    const yy=wrap(y+t*(snow?36:-6)*(1+w)+Math.cos(r+t*.4)*14,720);
    air.globalAlpha=(.17+.46*w)*(.6+.4*Math.sin(t*1.2+r));
    air.beginPath();air.ellipse(xx,yy,.5+w*(snow?1.9:1.2),.52+w*1.1,r,0,Math.PI*2);air.fill();
  }
  air.globalAlpha=1;
}
let clock=0;
function frame(ms){
  const t=ms*.001,dt=Math.min(.08,t-clock);clock=t;
  if(scene&&!['atlas','ending','dialog','puzzle'].includes(mode)){
    const speed=quiet()?1:dt*2.28;
    zoom=zoomGoal>zoom?Math.min(zoomGoal,zoom+speed):Math.max(zoomGoal,zoom-speed);
    terrain.draw(t,zoom*zoom*(3-2*zoom),quiet());
    if(['field','talk','choose'].includes(mode))walk.update(t,dt);
  }
  weather(t);requestAnimationFrame(frame);
}
async function load(){
  applyPrefs();if(!prefs.sound)Sound.toggle(false);
  title.innerHTML='<div class="end"><h2>AL</h2>'+rule+'<p id="loading">0%</p></div>';
  let ready=0;
  await Promise.all(pool.map(async id=>{
    const img=new Image();pictures[id]=img;img.src=art(id);
    await img.decode();
    $('loading').textContent=Math.round(++ready/pool.length*100)+'%';
  }));
  opening();requestAnimationFrame(frame);
}
load().catch(err=>{
  console.error(err);
  title.innerHTML='<div class="end"><p>'+tr('The artwork could not load. Reopen the complete game file.','無法載入圖片，請重新開啟完整遊戲檔。')+'</p></div>';
});
})();
