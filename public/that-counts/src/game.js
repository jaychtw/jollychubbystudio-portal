(() => {
'use strict';
const $=id=>document.getElementById(id), A=$('app'),screen=$('screen'),tools=$('tools'),dialog=$('dialog'),canvas=$('play');
const {Court,keys,dist,clamp,unit}=TC,S=Soundscape;
const read=(k,v)=>{try{return JSON.parse(localStorage.getItem('counts.1.'+k))??v}catch{return v}};
const write=(k,v)=>{try{localStorage.setItem('counts.1.'+k,JSON.stringify(v))}catch{}};
let zh=read('zh',/^zh/i.test(navigator.language)),muted=read('mute',false),save=read('season',null),unlocked=read('roof',false);
const L=(a,b)=>zh?b:a;
let mode='title',modal='',core,view,year=2026,rules={},founding={},dirty=false,wait=0,toastTimer;
let stick=null,stickId=null,keysDown={},coast=0,playing=false,replayIndex=0,afterReview=false;
let focusBack,frameTime=0,pausedMode='',matchCount=0,matchWins=0;
const icons={
 volume:'<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8M18 4q8 8 0 16"/>',
 mute:'<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m-6 0 6-6"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
 shrink:'<path d="M9 4v5H4m11-5v5h5m0 6h-5v5m-6 0v-5H4"/>',
 arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
 play:'<path fill="currentColor" d="M6 4v16l13-8z"/>',
 replay:'<path d="M3 4v6h6M3.5 9A9 9 0 1 1 4 16"/><path d="M11 9v6l4-3z"/>',
 lang:'<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5a15 15 0 0 0 0 19 15 15 0 0 0 0-19Z"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9" aria-hidden="true">'+icons[k]+'</svg>';
const mark='<svg class="emblem" viewBox="0 0 48 40" fill="none" aria-hidden="true"><circle cx="23" cy="22" r="13" stroke="currentColor" stroke-width="3.5"/><path d="M24 7Q27 0 37 2Q33 8 24 7" fill="currentColor"/><path d="M10 22Q-3 31 9 30C26 30 57 12 37 14" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>';
function button(action,label,cls='ctl',title=''){return '<button type="button" class="'+cls+'" data-act="'+action+'"'+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+label+'</button>'}
const main=(action,label)=>button(action,label+icon('arrow'),'ctl big'), link=(a,l)=>button(a,l,'storylink'), tag=t=>'<div class="tag">'+t+'</div>';
const iconBtn=(a,k,t)=>button(a,icon(k),'tool icon',t);
function setTool(){
 const active=['yard','match'].includes(mode);
 tools.innerHTML=(active?
   button('book',icon('book')+(mode==='yard'?Object.keys(rules).filter(k=>keys.includes(k)).length+' / 6':L('Rules','規則')),'tool',L('Rule book','規則簿'))+
   iconBtn('pause','pause',L('Pause','暫停')):
   button('lang',icon('lang')+L('繁中','EN'),'tool',L('繁體中文','English')))+
   iconBtn('sound',muted?'mute':'volume',muted?L('Enable sound','開啟音效'):L('Mute','靜音'))+
   (document.fullscreenEnabled?iconBtn('full',document.fullscreenElement?'shrink':'expand',L('Full screen','全螢幕')):'');
 if(mode==='yard'&&rules.gate)tools.innerHTML=button('leave',L('Go inside','回去吃飯'),'ctl')+tools.innerHTML;
}
function toast(t='',duration=2100){clearTimeout(toastTimer);$('status').textContent=t;if(t)toastTimer=setTimeout(()=>toast(),duration)}
function resetInput(){keysDown={};stick=null;stickId=null;if($('nub'))$('nub').style.transform='none'}
function show(name){
 mode=name;toast();resetInput();modal='';dialog.innerHTML='';dialog.className='';screen.innerHTML='';
 A.className=['title','intro','ceremony','epilogue'].includes(mode)?'idle':'game';
 document.documentElement.lang=zh?'zh-TW':'en';
 document.title=L('That Counts?!','這樣也算？！')+' · Jolly Chubby Studio';
 setTool();dirty=true;
}
function slide(name,eyebrow,title,line,controls){
 show(name);
 screen.innerHTML='<div class="slide '+name+'"><div class="cover"></div><div class="veil"></div><div class="film"><section>'+tag(eyebrow)+'<h2>'+title+'</h2><p>'+line+'</p></section><div class="actions">'+controls+'</div></div></div>';
}
function title(){
 show('title');S.scene('title');
 screen.innerHTML='<div class="slide title"><div class="cover"></div><div class="veil"></div><div class="brand">'+mark+'JOLLY CHUBBY STUDIO</div>'+
 '<div class="hero"><h1>'+L('THAT<br>COUNTS<span>?!</span>','這樣<br>也算<span class="alt">?!</span>')+'</h1><p>'+
 L('You make the rules. The world plays by them.','你訂的規則，全世界都得遵守。')+'</p><div class="actions">'+
 main('intro',L('Start a game','開始遊戲'))+(save?.rules?.gate?button('continue',L('Play final','冠軍賽'),'ghost big'):'')+link('help',L('How to play','玩法說明'))+
 '</div></div><div class="folio">TAICHUNG, TAIWAN <i></i> 1986 &nbsp; / &nbsp; 2026</div></div>';
}
function intro(){
 S.scene('courtyard');
 slide('intro',L('Taichung, Taiwan　 /　 1986','臺中　／　民國七十五年'),L('The fourth course.','才第四道菜。'),
 L('You’re eight. The wedding banquet has eight more courses to go. A boy across the table nudges a tangerine your way. “Want to go outside?”','你今年八歲。喜宴還有八道菜，隔壁那個男孩把一顆橘子推到你面前。「要不要出去玩？」'),main('yard',L('Take the tangerine','拿著橘子出去')));
}
function ceremony(){
 S.scene('ceremony');
 slide('ceremony',L('Taichung　/　World Championship　·　','臺中　／　世界錦標賽　·　')+year,
 L('“Regulation fruit. Approved.”','「比賽用橘，檢驗合格。」'),
 L('“Welcome back to the courtyard where it all began. Today, in front of 48,000 spectators, the rules of two eight-year-olds decide the world title.”','「歡迎回到這項運動的發源地。今天，四萬八千名觀眾將見證兩個八歲孩子訂下的規則，如何決定世界冠軍。」'),
 main('lineup',L('Take the court','進場')));
}
function epilogue(){
 S.scene('ending');
 slide('epilogue',L('Outside the stadium　/　','體育場外　／　')+year,L('“What if it lands on top?”','「那，掉在椅子上呢？」'),
 L('Two children wait for their ride home. One sets a tangerine on the seat. The other looks up at you. “Does that count?”','兩個孩子在外面等人來接。一個把橘子放在椅面上，另一個抬頭看著你。「這樣也算？」'),
 button('yesroof',L('It counts. Three points.','算。三分。'),'ctl big')+button('nor',L('You decide.','你們決定。'),'ghost'));
}
function close(){
 modal='';dialog.className='';dialog.innerHTML='';screen.inert=false;tools.inert=false;resetInput();dirty=true;
 if(focusBack?.isConnected)focusBack.focus({preventScroll:true});
}
function panel(m,body,paper=false){
 if(!modal)focusBack=document.activeElement;
 modal=m;resetInput();screen.inert=true;tools.inert=true;
 dialog.className=m==='proposal'?'proposal':'';
 dialog.innerHTML='<section class="panel '+(paper?'paper':'')+'" role="dialog" aria-modal="true" aria-label="'+L('Game options','遊戲選項')+'">'+body+'</section>';
 dialog.querySelector('button')?.focus({preventScroll:true});
}
const actions=html=>'<div class="actions">'+html+'</div>';

const confirm=()=>button('close',L('Continue','繼續'));
function help(){
 const choices=[
  ['WASD / ↑↓←→',L('Move. You wear white. Tap the court to run, or use the thumbstick.','你穿白衣。用方向鍵、觸控搖桿，或點場地移動。')],
  ['J / F',L('Kick near the fruit. Stand still to aim at a stool. From far away, press once to chase and again to shoot. Kick beside a stool to tip it.','靠近橘子就能踢。停下來會自動瞄準紅椅。離得遠時，按一下追球，再按一下踢球。也能踢倒身旁的椅子。')],
  ['E',L('Pick up the nearest object. Press again to put it down. Drop a stool beside another to stack them. Hold the box to catch a pass.','拿起最近的東西，再按一次放下。把椅子放在另一張旁邊就能疊起來。拿著紙箱接球。')],
  ['J / F',L('While carrying, slide a stool, roll the fruit or throw a slipper. Use movement to steer.','手上有東西時可滑出椅子、滾橘子或丟拖鞋。移動時可以控制方向。')],
  ['Space / Z / K',L('Jump. Kick while airborne to try a new rule.','跳起來。在空中踢球，試試新規則。')],
  ['R · Esc',L('Reset the yard setup or review a point. Esc pauses play.','重新布置院子或重播得分。Esc 可暫停。')]
 ];
 panel('help',tag(L('Field notes','上場須知'))+'<h2>'+L('How to play','玩法說明')+'</h2><p>'+L('Try a trick. Decide if it counts. Forty years later, beat a rival who knows every rule you made.','試試不同的玩法，決定哪些算分。四十年後，打敗那位熟悉所有規則的對手。')+'</p>'+
 choices.map(([key,t])=>'<div class="helpRow"><b>'+key+'</b><span>'+t+'</span></div>').join('')+actions(button(pausedMode==='pause'?'pause':'close',L('Got it','知道了'))));
}
function pause(){
 pausedMode='pause';S.scene('pause');
 panel('pause',tag(L('Time out','暫停'))+'<h2>'+L('Play suspended','比賽暫停')+'</h2>'+
 actions(confirm()+button('help',L('How to play','玩法說明'),'ghost')+button('lang',L('繁體中文','English'),'ghost')+button('restart',mode==='yard'?L('Reset setup','重新擺放'):L('Restart final','重打冠軍賽'),'ghost')+button('home',L('Title screen','回主畫面'),'ghost')));
}
function labels(){
 return {
  gate:[L('Underpass','穿椅'),L('“Under either stool. One point?”','「從哪一張椅子下面過，都算一分？」'),L('The fruit goes under either stool.','橘子從任何一張紅椅下穿過。')],
  air:[L('Hang time','凌空'),L('“Both feet off the ground? Double it!”','「兩腳都離地，算兩倍好不好？」'),L('An airborne play doubles the underpass.','騰空出手或得分時，穿椅分數加倍。')],
  box:[L('Box catch','紙箱接球'),L('“I caught your shot. Can I have one of your points?”','「我接到你的球了！分我一分？」'),L('Catch a rival’s shot with the box for +1. They lose one if they have it.','用紙箱接住對方的球得一分，對方有分還要扣一分。')],
  shoe:[L('Slipper','飛天拖鞋'),L('“Right on the head! Two points?”','「正中頭頂！算兩分？」'),L('A slipper to the head earns two.','拖鞋命中對手頭部，得兩分。')],
  tip:[L('One leg','單腳跳'),L('“You kicked it over. Hop on one leg!”','「你把椅子踢倒了！罰你單腳跳！」'),L('Tip a stool and hop for three seconds.','踢倒椅子的人要單腳跳三秒。')],
  stack:[L('Double deck','疊椅'),L('“Two stools, two points. Fair?”','「兩張椅子兩分，很公平吧？」'),L('Stacked stools double an underpass.','穿過疊椅，分數加倍。')],
  roof:[L('On top','上座'),L('On the seat','放椅面上'),L('Throw the fruit onto a seat for three points.','把橘子投到椅面上得三分。')],
  sweep:[L('Switcheroo','移椅得分'),'','']
 }
}
function ruleText(k,r=rules){
 if(k==='gate')return [null,L('Fruit under stool, either object may move. +1','橘子在椅子下就算，兩者皆可移動。得一分。'),L('Fruit under a stationary stool. +1','橘子穿過靜止的椅子，得一分。'),L('Only kicks under a stationary stool. +1','必須用腳將橘子踢過靜止的椅子，得一分。')][r.gate]||labels().gate[2];
 return labels()[k][2]
}
function proposal(){
 const key=core.event.proposal,q=labels()[key];
 let opts=button('vote:1',L('That counts!','算！'))+(key==='gate'?button('vote:2',L('Only if the stool stays put','椅子不能動'),'ghost')+button('vote:3',L('Kicks only','只能用腳踢'),'ghost'):button('vote:0',L('No deal','不算'),'ghost'));
 panel('proposal',tag(L('Ah-Kai　/　A new rule?','阿凱　／　新規則？'))+'<h2>'+q[1]+'</h2><p>'+q[2]+'</p>'+actions(opts));
}
function rows(kind){
 return '<div class="rules">'+keys.concat(unlocked&&kind!=='yard'?['roof']:[]).map(k=>{
   if((kind==='show'||kind==='lineup')&&!rules[k])return '';
   let active=rules[k],decision=active?L('In','採用'):rules[k]===0?L('Out','不採用'):L('Try','試試看');
   if(kind==='amend'&&k==='gate')decision=['',L('Open','不限'),L('Fixed','固定'),L('Foot','腳踢')][rules[k]];
   if(kind==='yard'&&rules[k]!=null)decision+=L(' · Retry','・重試');
   let text='<strong>'+labels()[k][0]+'</strong><span>'+ruleText(k)+'</span>';
   if(kind==='show'||kind==='lineup')return '<div class="ruleRow">'+text+'</div>';
   return button((kind==='yard'?'try:':'rule:')+k,text+'<em>'+decision+'</em>','ruleRow'+(active?'':' off'));
 }).join('')+'</div>';
}
function book(){
 const y=mode==='yard';
 panel('book',tag(y?L('Taichung　/　1986','臺中　／　1986'):L('Official regulations　/　','正式規章　／　')+year)+'<h2>'+L('The rule book','規則簿')+'</h2>'+
 (y?'<p>'+L('Choose a trick to set it up in the courtyard. Play it again to change your ruling.','選一種玩法，院子就會重新布置。再玩一次，就能改判。')+'</p>':'')+rows(y?'yard':'show')+
 actions(button('close',L('Back to play','回到場上'))+(y?button('try:sweep',L('Test a moving stool','試試移動椅子'),'paperbtn'):'')+(y&&rules.gate?link('leave',L('Go inside','回去吃飯')):'')),true);
}
function leave(){
 panel('leave',tag(L('Someone is calling','有人在叫你'))+'<h2>'+L('“Come eat! The fish is getting cold!”','「回來吃飯！魚都要涼了！」')+'</h2>'+
 '<p>'+L('Only the rules you accepted will follow you out of the courtyard.','只有你們說好要算的規則，才會跟著你們離開院子。')+'</p>'+actions(main('advance',L('Go back inside','回去吃飯'))+button('close',L('One more minute','再玩一下'),'ghost')));
}
function lineup(){
 panel('lineup',tag(L('World final　/　','世界冠軍賽　／　')+year)+'<h2>'+L('First to seven.','搶七分。')+'</h2>'+
 '<p>'+L('You play in white against No. 19. Either stool is a goal for either player. A draw after 75 seconds goes to sudden death.','你穿白衣，對手是 19 號。雙方都能用兩張椅子得分。限時 75 秒，平手時先得分者勝。')+'</p>'+
 rows('lineup')+'<p class="fine">'+L('Move to the fruit or tap Kick to chase. Tap again to shoot. Stop moving for an assisted shot.','跑向橘子或按「踢」追球，再按一次射門。停下來即可自動瞄準。')+'</p>'+actions(main('match',L('Start final','開始比賽'))),true);
}
function finish(){
 if(modal==='results')return;
 show('results');S.play('whistle');S.play('applause',.65);matchCount++;
 const win=core.score[0]>core.score[1];if(win)matchWins++;
 const stats=core.log,slips=stats.filter(x=>x.kind==='shoe').length,sweeps=stats.filter(x=>x.moved).length;
 const headline=sweeps?L('Stool travels farther than fruit','橘子沒動，椅子拿下關鍵分'):slips?L('Slippers decide a world final','一雙拖鞋左右戰局'):win?L('Home crowd witnesses history','地主選手勇奪世界冠軍'):L('No. 19 takes the title','十九號選手摘冠');
 const deck=sweeps?L('Officials upheld '+sweeps+' moving-stool plays. A request to measure the speed of the tangerine was declined.','裁判認定 '+sweeps+' 次移椅得分有效。大會駁回測量橘子移動速度的要求。'):slips?L('The committee has received a petition to classify slippers as sporting equipment.','規則委員會已收到陳情書，要求將拖鞋列為正式運動器材。'):L('“We were only waiting for the fish,” said one of the sport’s two founders.','共同創辦人接受採訪時表示：「我們那時候只是在等魚上桌。」');
 panel('results',tag(L('Taichung Sporting News　/　','臺中體育報　／　')+year)+'<div class="newspaper"><div class="headline">'+headline+'</div><p>'+deck+'</p></div>'+
 '<h2>'+core.score.join(' – ')+'　'+(win?L('You win','你贏了'):L('No. 19 wins','對手獲勝'))+'</h2>'+
 '<p>'+L('Points reviewed by the committee','委員會核定得分')+'　'+stats.map(e=>(e.team?'#19':'#07')+' +'+e.pts).join(' · ')+'</p>'+
 actions(button('committee',L('Convene the committee','召開規則會議'))+button('rematch',L('Rematch','再戰一次'),'paperbtn')),true);
}
function committee(){
 show('committee');S.scene('committee');amend();
}
function amend(){
 const audit=TC.recount(core.log,rules),[a,b]=audit.score;
 const changedLead=(core.score[0]>core.score[1])!==(a>b)&&a!==b;
 const callout='<div class="audit"><div><strong>'+L('Rescore the same plays','用新規則回算得分')+'</strong><small>'+
  (changedLead?L('The title would change hands.','照這樣算，冠軍就換人了。'):a===b?L('That would mean extra time.','這樣就要打延長賽了。'):L(audit.changed+' changed calls • scoring plays only','改判 '+audit.changed+' 球・只回算已得分的球'))+
  '</small></div><b>'+core.score.join('–')+' → '+a+'–'+b+'</b></div>';

 panel('committee',tag(L('Rules committee　/　Session ','規則委員會　／　第 ')+matchCount+L('',' 屆'))+'<h2>'+L('Amend the rules','修訂規則')+'</h2>'+
 '<p>'+L('Tap a ruling to change it. Try the revised sport in the next final, or see what happens outside.','點選條文即可更改規則。下一屆冠軍賽試試新規則，或到體育場外看看。')+'</p>'+
 callout+rows('amend')+actions(button('season',L('Play next final','下一屆冠軍賽'))+button('end',L('Leave the stadium','離開體育場'),'paperbtn')+link('restore',L('Restore 1986','恢復創始規則'))),true);
}
function remember(){
 save={year,rules:{...rules},founding:{...founding}};write('season',save);
}
function endcard(roof){
 if(roof){rules.roof=1;unlocked=true;write('roof',true);remember()}
 panel('end',tag(L('Taichung　/　After hours','臺中　／　散場以後'))+'<h2>'+L('That counts?!','這樣也算？！')+'</h2><p>'+
 (roof?L('The children’s amendment passes. In your next final, pick up the fruit and throw it onto a seat for three points.','孩子們的提案通過了。下次比賽，拿起橘子投到椅面上就能得三分。'):L('You walk away. Behind you, two small voices are already arguing about the score.','你轉身離開，身後兩個小小的聲音，已經開始為分數爭論了。'))+'</p>'+
 '<p class="fine">'+L('Finals played','參賽')+'　'+matchCount+'　·　'+L('Titles won','奪冠')+'　'+matchWins+'</p>'+
 actions(button('home',L('Title screen','回主畫面'))+button('season',L('One more final','再來一屆'),'ghost')));
}
function board(){
 const y=core.yard,teams=core.score;
 return '<div class="scoreboard">'+(y?'<div class="yardtag">'+mark+L('TAICHUNG　1986','臺中　1986')+'</div>':
 '<span class="team">'+L('YOU','你')+'</span><b>'+teams[0]+'</b><b>'+teams[1]+'</b><span class="away">#19</span><div class="time" id="time">'+timeText()+'</div>')+
 '</div><div class="scorelabel">'+(y?L('Wedding banquet','喜宴進行中'):L('World final','世界冠軍賽')+'　·　'+year+'　/　'+L('First to 7','搶七分'))+'</div>';
}
function timeText(){return core.time>0?Math.floor(Math.ceil(core.time)/60)+':'+String(Math.ceil(core.time)%60).padStart(2,'0'):L('OT','延長')}
function controls(){
 const bind=(a,key,l,css='')=>button(a,'<kbd>'+key+'</kbd><span id="'+a+'Text">'+l+'</span>','bind '+css);
 return '<div id="stick"><div id="nub"></div></div><div class="bindings"><div class="bind spacer"><kbd>WASD</kbd>'+L('Move','移動')+'</div>'+
  bind('grab','E',L('Pick up','拿起'))+bind('jump',L('Space','空白鍵'),L('Jump','跳'))+bind('fire','J',L('Kick','踢'),'primary')+
  (core.yard?bind('reset','R',L('Reset','重置'),'keyonly'):'')+'</div><div id="hint" role="status"></div>';
}
function makeHud(){
 screen.innerHTML='<div class="shade"></div>'+board()+controls();setTool();dirty=true;
}
function hint(){
 const p=core.p[0],obj=core.o[p.held],f=core.o[0],near=core.nearest(p,()=>true,1.3),
  kickable=f.owner<0&&dist(p,f)<1.38,tip=!kickable&&core.nearest(p,o=>o.k==='stool'&&!o.tip,.98)>0;
 const fire=obj?(obj.k==='stool'?L('Slide','滑出'):obj.k==='fruit'&&!rules.roof?L('Roll','滾球'):L('Throw','投擲')):
    kickable||core.p[1].held===0&&dist(p,core.p[1])<1.2?L('Kick','踢'):tip?L('Tip','踢倒'):L('Chase','追球');
 const grab=obj?L('Drop','放下'):L('Pick up','拿起');
 function change(id,t){let el=$(id);if(el&&el.textContent!==t)el.textContent=t}
 change('fireText',fire);change('grabText',grab);change('time',timeText());
 let t='',q=core.note;
 if(p.limp>0)t=L('One foot only! ','單腳跳！')+Math.ceil(p.limp);
 else if(q&&q.until>core.t){
   if(q.reason==='fixed')t=L('No point. The stool moved.','不計分，椅子移動了。');
   else if(q.reason==='feet')t=L('No point. Kicks only.','不計分，只能用腳踢。');
   else if(q.pts)t=(q.team?'#19':L('You','你'))+' +'+q.pts+'  ·  '+reason(q);
   else if(q.kind==='block')t=L('Blocked!','成功攔截！');
   else if(q.kind==='tip'&&q.penalty)t=L('One-leg penalty','罰單腳跳');
   else if(q.kind==='stack')t=L('A double deck. Now shoot.','疊好了！試試穿椅。');
 }
 if(!t&&core.yard){
   const tips={
    gate:L('Kick the tangerine under a red stool.','把橘子踢進紅椅子底下。'),
    air:L('Jump, then kick before your feet touch down.','先跳，再趁落地前把橘子踢出去。'),
    box:obj?L('Face Ah-Kai and catch his pass.','面向阿凱，接住他踢來的橘子。'):L('Pick up the box. Ah-Kai will pass you the fruit.','拿起紙箱，阿凱會把橘子踢給你。'),
    shoe:obj?L('Throw the slipper. See where it lands.','把拖鞋丟出去，看看會落在哪裡。'):L('Pick up the blue slipper by your feet.','拿起腳邊的藍色拖鞋。'),
    tip:L('Kick the stool beside you to knock it over.','踢倒身旁那張紅椅。'),
    stack:obj?L('Drop the stool beside the other one.','把手上的椅子放在另一張旁邊。'):L('Pick up the nearest stool. Can you stack them?','拿起身旁的椅子。能疊在一起嗎？'),
    sweep:obj?L('Slide the stool over the fruit.','把椅子滑過地上的橘子。'):L('Pick up the stool. Leave the fruit still.','拿起椅子。別動橘子。')
   };
   t=tips[core.drill]||'';
   if(core.elapsed>11&&core.drill!=='free')t=L('Try again with Reset, or pick a trick in the rule book.','按重置再試一次，或打開規則簿選另一種玩法。');
   if(core.drill==='free')t=L('“Hey! They’re serving the fish!”   ·   Go inside when you’re ready.','「喂！魚上桌了！」　想好了就回去吃飯吧。');
 }else if(!t&&core.elapsed<2.7){
    t=core.round===0?L('You wear white. Either stool counts.','你穿白衣。兩張椅子都能得分。'):
     core.round===1&&rules.gate===1?L('Watch No. 19’s hands.','注意 19 號的手。'):L('Race to the fruit, then shoot.','搶到橘子就射門。');
 }
 if(!t&&!core.yard&&p.queue?.cmd==='chase')t=L('Press Kick again when you arrive.','追到橘子後再按一下踢。');
 if(!t&&!core.yard&&p.held===0&&rules.roof)t=L('Throw it onto the seat for three!','投上椅面，得三分！');
 change('hint',t);
}
function reason(e){
 let line={
  sweep:L('Moving stool','移椅得分'),gate:L('Clean underpass','穿椅成功'),roll:e.type==='block'?L('Deflection','折射得分'):L('Rolling underpass','滾球穿椅'),
  shoe:L('Slipper to the head','拖鞋命中'),box:L('Box interception','紙箱攔截'),roof:L('On the seat','落在椅面')
 }[e.reason]||'';
 return line+(e.air&&rules.air?' · '+L('Airborne ×2','騰空 ×2'):'')+(e.stack&&rules.stack?' · '+L('Stack ×2','疊椅 ×2'):'');
}
function verdict(e){
 if(e.moved)return e.speed<.15?L('The tangerine never moved. The rules never said it had to.','橘子沒動。規則裡也沒說它非動不可。'):L('The stool met the fruit. The committee finds no violation.','椅子和橘子相遇了。委員會認定沒有違規。');
 if(e.kind==='shoe')return L('The slipper made contact above the ears. Both points stand.','拖鞋落點高於雙耳，兩分有效。');
 if(e.kind==='box')return L('The box intercepted a live shot. The turnover stands.','紙箱攔截成功，得分有效。');
 if(e.kind==='roof')return L('The new generation’s first amendment is in force.','新世代的第一條修正案生效了。');
 if(e.air&&rules.air)return L('Both shoes cleared the floor. The multiplier stands.','雙腳確實離地，加倍有效。');
 if(e.stack&&rules.stack)return L('Both stools were properly nested. Double points stand.','兩張椅子疊放合乎規範，雙倍得分有效。');
 return ruleText('gate');
}
function point(){
 const e=core.event;show('point');wait=3.25;coast=.31;
 const review=button('review',icon('replay')+L('Video review','重播判決'),'ghost');
 screen.innerHTML='<div class="shade"></div>'+board()+'<div class="banner"><h2>'+(e.team?'#19':L('You','你'))+' +'+e.pts+'　'+reason(e)+'</h2><p>'+verdict(e)+'</p>'+
   actions(button('next',finished()?L('Full time','終場'):L('Next serve','下一球'))+review)+'</div>';
 if(e.moved&&!afterReview){wait=1.35}
}
function review(){
 coast=0;show('review');S.play('replay');replayIndex=0;playing=true;
 const e=core.event;
 screen.innerHTML='<div class="shade"></div><div class="reviewtag">'+L('VIDEO REVIEW　/　¼ SPEED','影像判決　／　四分之一速')+'</div>'+
 '<div class="banner"><h2>'+reason(e)+'　+'+e.pts+'</h2><p>'+verdict(e)+'</p>'+
 '<div class="slider"><input id="seek" aria-label="'+L('Replay position','重播位置')+'" type="range" min="0" max="'+(core.record.length-1)+'" step="1" value="0"></div>'+
 actions(button('toggle',L('Pause','暫停'),'ghost')+button('next',L('Uphold ruling','維持原判')) )+'</div>';
}
const finished=()=>Math.max(...core.score)>=7||core.time<=0&&core.score[0]!==core.score[1];
function next(){
 if(finished())return finish();
 show('match');core.round++;core.setup();makeHud();S.play('whistle',.52);
}
function resize(){
 if(!view)return;
 const box=$('field').getBoundingClientRect();view.resize(Math.max(2,box.width),Math.max(2,box.height));dirty=true;
}
function begin(yard){
 if(yard){rules={};year=2026;matchCount=matchWins=0}
 coast=0;show(yard?'yard':'match');S.scene(yard?'courtyard':'match');afterReview=false;
 core=new Court(yard,rules,(...args)=>S.play(...args));
 try{
   if(!view)view=createView(canvas);
   resize();view.venue(yard);
 }catch(err){
   console.error(err);return panel('error','<h2>'+L('The court needs WebGL','場地需要 WebGL')+'</h2><p>'+L('Open the downloaded HTML in Chrome, Safari or Firefox with hardware acceleration enabled.','請下載 HTML 檔案，用啟用硬體加速的 Chrome、Safari 或 Firefox 開啟。')+'</p>'+actions(button('home',L('Title','回主畫面'))));
 }
 makeHud();hint();if(!yard)S.play('whistle');
}
function setup(key){
 close();coast=0;core.setup(key);makeHud();resetInput();hint();S.play('paper');
}
function act(action){
 const [a,v]=action.split(':');
 S.start();
 if(!['grab','fire','jump','sound','toggle'].includes(a))S.play('tap',.55);
 switch(a){
  case 'sound':muted=!muted;S.mute(muted);write('mute',muted);setTool();return;
  case 'full':{const task=document.fullscreenElement?document.exitFullscreen():A.requestFullscreen();task?.catch(()=>{});return}
  case 'lang':zh=!zh;write('zh',zh);document.documentElement.lang=zh?'zh-TW':'en';setTool();
   if(modal==='pause'){makeHud();pause();return}
   if(mode==='point')return point();if(mode==='review')return review();
   return ({intro,ceremony,epilogue,title})[mode]?.();
  case 'help':if(modal!=='pause')pausedMode='';return help();
  case 'home':close();return title();
  case 'intro':return intro();
  case 'yard':return begin(true);
  case 'restart':close();return mode==='yard'?setup(core.drill):begin(false);
  case 'book':return book();
  case 'pause':return pause();
  case 'close':close();S.scene(mode==='yard'?'courtyard':mode==='match'?'match':'title');return;
  case 'reset':return setup(core.drill);
  case 'try':if(v!=='sweep')delete rules[v];return setup(v);
  case 'vote':{
   const k=core.event.proposal;rules[k]=+v;S.play('stamp');
   const key=keys.find(k=>rules[k]==null);
   setup(key||'free');toast(+v?L('Agreed　·　','通過　·　')+labels()[k][0]:L('Ruled out　·　','不採用　·　')+labels()[k][0],1450);
   return;
  }
  case 'leave':return leave();
  case 'advance':close();founding={...rules};remember();return ceremony();
  case 'continue':year=save.year;rules={...save.rules};founding={...save.founding};matchCount=matchWins=0;return ceremony();
  case 'lineup':return lineup();
  case 'match':case 'rematch':close();return begin(false);
  case 'review':afterReview=true;return review();
  case 'toggle':if(replayIndex>=core.record.length-1)replayIndex=0;playing=!playing;dirty=true;return;
  case 'next':return next();
  case 'committee':return committee();
  case 'rule':{
    const top=dialog.firstElementChild.scrollTop;
    rules[v]=v==='gate'?(rules.gate||1)%3+1:rules[v]?0:1;
    S.play('stamp',.65);amend();dialog.firstElementChild.scrollTop=top;
    dialog.querySelector('[data-act="rule:'+v+'"]')?.focus({preventScroll:true});return;
  }
  case 'restore':rules={...founding};amend();return;
  case 'season':year+=4;remember();close();ceremony();return lineup();
  case 'end':remember();close();return epilogue();
  case 'yesroof':return endcard(true);
  case 'nor':return endcard(false);
  case 'grab':case 'fire':case 'jump':
   if(!modal&&(mode==='yard'||mode==='match')){
    const p=core.p[0];p.go=null;core.act(p,a,axis());dirty=true;
   }return;
 }
}
function axis(){
 const x=+(!!(keysDown.KeyD||keysDown.ArrowRight))-(!!(keysDown.KeyA||keysDown.ArrowLeft)),
       z=+(!!(keysDown.KeyS||keysDown.ArrowDown))-(!!(keysDown.KeyW||keysDown.ArrowUp));
 return x||z?unit(x,z):stick;
}
function joystick(ev){
 const el=$('stick');if(!el)return;
 const r=el.getBoundingClientRect(),x=(ev.clientX-r.left-r.width/2)/(r.width*.39),z=(ev.clientY-r.top-r.height/2)/(r.height*.39);
 const d=Math.hypot(x,z),sc=1/Math.max(1,d);stick=d<.16?null:{x:x*sc,z:z*sc};
 $('nub').style.transform='translate('+x*sc*67+'%,'+z*sc*67+'%)';
}
A.addEventListener('pointerdown',ev=>{
 const control=ev.target.closest('[data-act]');
 if(control&&['grab','jump','fire'].includes(control.dataset.act)){
   ev.preventDefault();act(control.dataset.act);return;
 }
 if(modal||!['yard','match'].includes(mode))return;
 if(ev.target.closest('#stick')){
   ev.preventDefault();stickId=ev.pointerId;$('stick').setPointerCapture(stickId);joystick(ev);return;
 }
 if(ev.target===canvas){
   const r=canvas.getBoundingClientRect(),p=view.ground(2*(ev.clientX-r.left)/r.width-1,1-2*(ev.clientY-r.top)/r.height);
   if(!p)return;
   core.p[0].go={x:clamp(p.x,-6.7,6.7),z:clamp(p.z,-3.78,3.78)};core.p[0].queue=null;
 }
});
A.addEventListener('pointermove',e=>{if(e.pointerId===stickId)joystick(e)});
for(let event of ['pointerup','pointercancel','lostpointercapture'])A.addEventListener(event,e=>{
 if(e.pointerId===stickId){stick=null;stickId=null;if($('nub'))$('nub').style.transform='none'}
});
A.addEventListener('click',e=>{
 let el=e.target.closest('[data-act]');if(!el||el.disabled)return;
 if(e.detail&&['grab','fire','jump'].includes(el.dataset.act))return;
 const action=el.dataset.act;
 if(e.detail)el.blur();act(action);
});
A.addEventListener('input',e=>{if(e.target.id==='seek'){replayIndex=+e.target.value;playing=false;dirty=true}});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const key=e.code,active=['match','yard'].includes(mode);
 if(key==='Escape'){
   if(!e.repeat){
    if(modal==='help'&&pausedMode==='pause')act('pause');
    else if(['book','help','pause','leave'].includes(modal))act('close');
    else if(!modal&&active)act('pause');
    else if(!modal&&mode==='review')act('next');
   }
   return;
 }
 if(modal)return;
 if(mode==='point'&&key==='KeyR'){act('review');return}
 if(mode==='review'&&key==='Space'){e.preventDefault();if(!e.repeat)act('toggle');return}
 if(e.target.tagName==='BUTTON'&&key==='Enter')return;
 if(key==='Enter'&&!e.repeat){
  const a=({title:'intro',intro:'yard',ceremony:'lineup',point:'next',review:'next'})[mode];
  if(a)act(a);return;
 }
 if(!active)return;
 const cmd=({Space:'jump',KeyZ:'jump',KeyK:'jump',KeyJ:'fire',KeyF:'fire',KeyE:'grab',KeyP:'pause',KeyB:'book',KeyR:mode==='yard'?'reset':null})[key];
 if(!cmd&&!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key))return;
 e.preventDefault();if(e.repeat)return;keysDown[key]=true;
 if(cmd)act(cmd);
});
document.addEventListener('keyup',e=>{delete keysDown[e.code]});
window.addEventListener('blur',()=>{resetInput();if(mode==='match'&&!modal)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!modal&&mode==='match')pause();resetInput()});
window.addEventListener('resize',resize);
document.addEventListener('fullscreenchange',()=>{setTool();resize()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!modal&&['match','yard'].includes(mode))pause()});
canvas.addEventListener('webglcontextrestored',()=>{dirty=true});
let accumulator=0,lastHUD=0,cheer=0;
function loop(timestamp){
 const dt=Math.max(0,Math.min(.085,(timestamp-frameTime)/1000));frameTime=timestamp;
 if(core&&view&&A.className==='game'){
  let render=dirty,frame=null,focus=null;
  if(!modal){
   if(mode==='yard'||mode==='match'){
    accumulator+=dt*(core.yard?.91:.72);
    while(accumulator>=1/60&&!core.event){
      core.step(1/60,axis());accumulator-=1/60;
    }
    if(lastHUD+70<timestamp){hint();lastHUD=timestamp}
    if(core.event){
      accumulator=0;
      if(core.yard){coast=.245;proposal()}
      else {cheer=1;point()}
    }else if(!core.yard&&finished())finish();
    render=true;
   }else if(mode==='point'){
    wait-=dt;if(!coast)core.t+=dt;render=true;
    if(wait<=0){
     if(core.event.moved&&!afterReview){afterReview=true;review()}
     else next();
    }
   }
   if(mode==='review'){
     const n=core.record.length-1;
     if(playing){replayIndex=Math.min(n,replayIndex+dt*7.5);if(replayIndex>=n)playing=false;render=true}
     frame=core.record[Math.round(replayIndex)];focus=core.event;
     const button=screen.querySelector('[data-act="toggle"]');
     const label=playing?L('Pause','暫停'):replayIndex>=n?L('Replay','再看一次'):L('Play','播放');
     if(button.textContent!==label)button.textContent=label;
     $('seek').value=Math.round(replayIndex);
   }
  }
  if(coast>0&&core.event&&(mode==='point'||modal==='proposal')){
    let motion=Math.min(dt*.52,coast);coast-=motion;
    while(motion>.000001){let frameDt=Math.min(motion,1/60);core.coast(frameDt);motion-=frameDt}
    render=true;
  }
  cheer=Math.max(0,cheer-dt*.52);
  if(render){view.render(core,frame,focus,cheer,axis());dirty=false}
 }
 requestAnimationFrame(loop);
}
S.mute(muted);title();requestAnimationFrame(loop);
})();
