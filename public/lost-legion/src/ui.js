/* Lost Legion | typesetting, controls and field signals. Both the hit areas
   and keyboard focus outlines come from these same logical coordinates. */
(function(){
'use strict';
const en={
 name:'Lost Legion',names:['The Ambush Pass','Highland Causeway','The Burning Bridge','Fog of Caledonia','Sight of the Wall'],
 formations:['Shield Wall','Testudo','Wedge','Spear Brace'],threats:['Berserkers','Archers','Shield Line','Cavalry'],
 verbs:['Lock shields!','Shields overhead!','Break their line!','Lower spears!'],
 acts:['Axes repelled','Volley deflected','Line broken','Charge stopped'],
 lead:'Caledonia  ·  Second century AD',start:'Begin march',next:'Continue',manual:'Field orders',settings:'Settings',lang:'繁中',
 story:['Cut off in Caledonia, sixty men of the Ninth','look to you to lead them south.'],
 instruction:'Choose a formation before the gold line runs out.',feints:'Watch for feints. Counter the last threat you see.',
 guide:'Tap an order or press 1–4. A rout restarts the current level.',
 level:'Level',wave:'Wave',switch:'Feint',rout:'Ranks broken',correct:'Counter with',again:'Reforming at wave 1',
 back:'Back',resume:'Resume',pause:'Pause',paused:'March halted',restart:'Restart level',quit:'Title screen',new:'New campaign',
 advance:'Forward',feet:'Keep the eagle in sight.',counter:'Counter',field:'Marching orders',begin:'The Ninth marches south.',
 hints:['Hold the shield wall against rushing axes.','Testudo covers the ranks against arrows.','The wedge splits a line of shields.','Braced spears stop a cavalry charge.'],
 help:'Field orders',reduce:'Reduce camera motion',assist:'Longer reaction time',volume:'Sound volume',volumeDown:'Lower volume',volumeUp:'Raise volume',
 on:'On',off:'Off',mute:'Mute',unmute:'Unmute',fullscreen:'Full screen',exitfull:'Exit full screen',close:'Close',locked:'Unlocks on wave',
 settingsTip:'Longer reaction time adds 55% from the next signal.',switchTip:'The enemy may change tactics mid-attack.',
 endTitle:'Beyond the pass',endLines:['They broke the northern pass.','Rome never recorded their return.'],endLabel:'Legio IX Hispana',finish:'March again',
 save:'Level reached',sound:'Sound',hint:'Choose',empty:'No losses',loading:'Assembling the century',review:'Proof of concept',pausedKeys:'Esc to resume',retry:'Try again',guide2:'Look for the blue signal during your first three encounters.',
 lesson:['Hold the line','Cover the ranks','Split their shields','Stop the riders'],volumeStatus:'Volume'
};
const zh={
 name:'失落軍團',names:['伏擊隘口','高地長道','烈焰之橋','喀里多尼亞迷霧','長城在望'],formations:['盾牆陣','龜甲陣','楔形陣','架矛陣'],threats:['狂戰士','弓箭手','敵軍盾牆','騎兵'],
 verbs:['鎖盾！','舉盾護頂！','衝破敵陣！','架矛！'],acts:['擊退狂戰士','擋下箭雨','突破盾牆','擋下衝鋒'],
 lead:'喀里多尼亞　·　西元二世紀',start:'揮軍南下',next:'繼續戰役',manual:'戰場軍令',settings:'設定',lang:'EN',
 story:['第九軍團僅存的六十名將士受困於喀里多尼亞。','他們正等你下令，殺出一條南歸的路。'],
 instruction:'在金線耗盡前，選擇迎敵的陣形。',feints:'提防佯攻。依照最後出現的敵軍變陣。',guide:'點選陣形或按 1–4 下令。潰敗後將從本關第一波重新迎敵。',
 level:'第',wave:'波次',switch:'佯攻',rout:'全軍潰敗',correct:'應對陣形',again:'重整隊伍，回到第一波',
 back:'返回',resume:'繼續行軍',pause:'暫停',paused:'暫停行軍',restart:'重玩本關',quit:'回到主畫面',new:'重新開始戰役',
 advance:'前進',feet:'跟緊鷹旗。',counter:'應對',field:'行軍令',begin:'第九軍團，向南進軍。',hints:['以盾牆擋住持斧衝鋒的狂戰士。','舉盾結成龜甲陣，抵禦箭雨。','用楔形陣切開敵軍的盾牆。','架穩長矛，阻擋騎兵衝鋒。'],
 help:'戰場軍令',reduce:'減少鏡頭動態',assist:'延長反應時間',volume:'音量',volumeDown:'降低音量',volumeUp:'提高音量',on:'開',off:'關',mute:'靜音',unmute:'取消靜音',fullscreen:'全螢幕',exitfull:'離開全螢幕',close:'關閉',locked:'解鎖波次',
 settingsTip:'從下一道警訊起，反應時間延長 55%。',switchTip:'敵軍可能在半途變換攻勢。',
 endTitle:'隘口之外',endLines:['他們突破了北方隘口。','羅馬卻從未記載他們歸來。'],endLabel:'第九西班牙軍團',finish:'再次出征',
 save:'已抵達',sound:'音效',hint:'選擇',empty:'全員生還',loading:'集結部隊',review:'概念驗證版',pausedKeys:'按 Esc 繼續',retry:'再試一次',guide2:'前三波攻勢中，藍光會提示你該用的陣形。',
 lesson:['鎖緊盾牆','舉盾護頂','衝破盾牆','擋下騎兵'],volumeStatus:'音量'
};
const PI=Math.PI,{sin,cos,min,max}=Math,sat=x=>min(1,max(0,x));
const gold='#e6c990',ivory='#ffefd1',aged='#ba9963',iron='#15191e',charcoal='#080f15',blue='#9be1fa';
function makeUI(canvas,cover){
 const g=canvas.getContext('2d'),D=1440,H=810;
 let buttons=[],l=en,tw=false,small=false,t=0;
 function path(d,fill,stroke,width=1){
   let p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
 }
 function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function grad(x,y,x2,y2,stops){const a=g.createLinearGradient(x,y,x2,y2);stops.forEach((v,i)=>a.addColorStop(i/(stops.length-1),v));return a}
 function shade(y1,y2,colors){rect(0,y1,D,y2-y1,grad(0,y1,0,y2,colors))}
 function glow(x,y,r,col,a=1){
  g.save();g.globalAlpha*=a;const gg=g.createRadialGradient(x,y,0,x,y,r);gg.addColorStop(0,col);gg.addColorStop(1,'rgba(0,0,0,0)');rect(x-r,y-r,2*r,2*r,gg);g.restore()
 }
 function transform(x,y,scale,fn){g.save();g.translate(x,y);g.scale(scale,scale);fn();g.restore()}
 function text(v,x,y,size,col=ivory,spacing=0,font='serif',align='center',weight=500,maxw=1340){
  g.save();const cjk=/[\u3400-\u9fff]/.test(v);
  g.font=weight+' '+size+'px '+(font==='serif'?(cjk?'"Songti TC","Songti SC","Noto Serif TC",serif':'"Times New Roman",Times,serif'):cjk?'"PingFang TC","Songti TC","Microsoft JhengHei","Noto Sans TC",sans-serif':'"Arial",sans-serif');
  g.textBaseline='middle';g.textAlign='left';g.fillStyle=col;
  const s=String(v),arr=Array.from(s),measure=arr.map(a=>g.measureText(a).width),w=measure.reduce((a,b)=>a+b,0)+(arr.length-1)*spacing;
  g.translate(x,y+(font==='serif'&&!cjk?size*.058:0));g.scale(min(1,maxw/w),1);
  let xx=align==='center'?-w*.5:align==='left'?0:-w;
  for(let i=0;i<arr.length;i++){g.fillText(arr[i],xx,0);xx+=measure[i]+spacing}
  g.restore();
 }
 const caps=(v,x,y,size,col=ivory,space=1.3,limit=1300)=>text(v.toUpperCase(),x,y,size,col,space,'serif','center',600,limit);
 const sans=(v,x,y,size,col=ivory,space=0,limit=1350)=>text(v,x,y,size,col,space,'sans','center',500,limit);
 function metal(y,h){return grad(0,y-h*.52,0,y+h*.57,['#fffce8','#f1d8a1','#d3aa67','#fff1bd','#ae8248'])}
 function key(id,label,x,y,w,h,props={}){buttons.push({id,label,x:x-w/2,y:y-h/2,w,h,...props});return buttons.length-1}
 function plate(x,y,w,h,cut,fill,border,line=1){
  const a=x-w/2,b=y-h/2,c=x+w/2,d=y+h/2;
  path('M'+(a+cut)+' '+b+'H'+(c-cut)+'L'+c+' '+(b+cut)+'V'+(d-cut)+'L'+(c-cut)+' '+d+'H'+(a+cut)+'L'+a+' '+(d-cut)+'V'+(b+cut)+'Z',fill,border,line)
 }
 function diamond(x,y,r,fill,border,line=1){transform(x,y,r,()=>path('M0 -1L1 0 0 1 -1 0Z',fill,border,line/r))}
 function rule(x,y,w){
  rect(x-w/2,y,w,1.1,grad(x-w/2,0,x+w/2,0,['#bf995800',aged,gold,aged,'#bf995800']));
  for(let i of [-1,1])diamond(x+i*12,y,4,charcoal,aged);
  diamond(x,y,7,charcoal,gold);diamond(x,y,3,gold)
 }
 function bird(x,y,size){
  transform(x,y,size,()=>{
   for(let side of [-1,1]){g.save();g.scale(side,1);
    path('M0 0Q16 -19 39 -20L86 -25Q75 -14 54 -11L20 -4 13 14 0 10Z',gold);
    for(let i=0;i<5;i++){g.save();g.translate(-i*6,i*6.3);path('M27 -4L82 -14Q71 -4 37 -2L23 2Z',i===4?aged:gold);g.restore()}
    path('M2 7L17 29 7 24 3 33 0 23Z',gold);g.restore()
   }
   path('M-7 -2L-7 -10 -17 -10Q-16 -17 -10 -17L-4 -20 5 -17 6 -11 11 3 0 14Z',ivory);
   rect(-7,-16,3,2,iron);
  })
 }
 function helm(x,y){
  transform(x,y,1,()=>{
   path('M-12 -2Q-13 -18 2 -18Q11 -18 16 -14L14 -10Q-1 -16 -7 -3ZM-8 -3Q0 -17 13 -7L17 -1H-2L-3 9 -9 5ZM0 0H14V4H10L12 17 3 11Z',gold);
   path('M-13 -1L-6 7 -3 14 -11 10Z',aged)
  })
 }
 function emblem(k,x,y,size,col=gold){
  transform(x,y,size,()=>{
   const shield=(cx,cy,w,h)=>{
    plate(cx,cy,w,h,2,col,iron,.9);diamond(cx,cy,3,iron);
    rect(cx-.56,cy-h*.42,1.12,h*.84,iron);
   };
   if(k===1){for(let i of [-1,0,1])shield(i*12,0,11,31)}
   if(k===2){for(let i of [-1,0,1])shield(i*11,1,10,29);path('M-18 -12L-12 -20 12 -20 18 -12V-7H-18Z',col,iron,1.5);diamond(0,1,12,iron,col,1);diamond(0,1,8,col);diamond(0,1,4,iron)}
   if(k===3){for(let i=0;i<4;i++)for(let j of i?[-1,1]:[0])diamond(j*i*5.3,i*10.2-15,5.1,col);path('M0 -6L6 10 0 6 -6 10Z',col)}
   if(k===4){for(let j of [-1,1]){g.save();g.translate(j*8,0);g.rotate(.57);path('M-1.4 20V-8L-5 -6 0 -24 5 -6 1.4 -8V20Z',col);rect(-2.7,-4,5.4,1.7,col);g.restore()}}
  })
 }
 function icon(id,x,y,scale=1){
  transform(x,y,scale,()=>{
   if(id==='pause'){rect(-8,-10,5.4,20,gold);rect(3,-10,5.4,20,gold)}
   if(id==='close')path('M-9 -9L9 9M-9 9L9 -9',null,gold,2.6);
   if(id==='settings'){
    for(let j=0;j<8;j++){g.rotate(PI/4);rect(-2.75,-13,5.5,5,gold)}
    g.beginPath();g.arc(0,0,7.6,0,PI*2);g.strokeStyle=gold;g.lineWidth=4.9;g.stroke()
   }
   if(id==='full')path('M-5 -11H-12V-4M5 -11H12V-4M-5 11H-12V4M5 11H12V4',null,gold,2.1);
   if(id==='mute'||id==='unmute'){
    path('M-14 -5H-8L0 -12V12L-8 5H-14Z',gold);
    path(id==='mute'?'M5 -6Q10 0 5 6M9 -10Q18 0 9 10':'M4 -5L14 5M14 -5L4 5',null,gold,2)
   }
  })
 }
 function controls(o,active){
  const unit=small?78:59,cy=small?52:49;let x=D-(small?59:53);
  const icons=active?['pause',o.muted?'unmute':'mute']:['settings',o.muted?'unmute':'mute',...(o.canFull?['full']:[]),'lang'];
  for(let a of icons){
   const w=a==='lang'?unit*1.17:unit;
   key(a,a==='full'?(o.full?l.exitfull:l.fullscreen):l[a],x,cy,w,unit);
   plate(x,cy,w-10,unit-10,7,'#0a1019b9',o.hover===a?gold:'#bdab8077',1.3);
   if(a==='lang')sans(l.lang,x,cy,small?23:19,gold,1);else icon(a,x,cy,small?1.3:1);
   x-=w+6
  }
 }
 function button(id,title,x,y,w,h,o,primary=false){
  key(id,title,x,y,w,h);
  const focus=o.hover===id,lit=primary||focus;
  if(lit)glow(x,y,w*.58,'#d65a2555',.75);
  const fill=grad(x-w*.5,y,x+w*.5,y,primary?['#46120b','#962a1a','#812317','#992b18','#4c120a']:focus?['#2f2c23','#554330','#2f2c23']:['#0d1216','#1b2226','#0d1216']);
  plate(x,y,w-1,h-3,12,fill,lit?gold:'#947e5c',1.5);
  plate(x,y,w-9,h-11,10,null,lit?'#d7ad638a':'#aa885237');
  if(lit)for(let i of [-1,1]){diamond(x+(w*.5-24)*i,y,5,null,gold);diamond(x+(w*.5-24)*i,y,2,ivory)}
  caps(title,x,y,small?29:22,lit?ivory:gold,tw?4:2.4,w-70)
 }
 function menu(o){
  g.drawImage(cover,0,0,D,H);
  const wash=grad(0,0,D,0,['#020608b8','#07131a52','#06101400','#00000000']);rect(0,0,D,H,wash);
  shade(630,810,['#060a0c00','#060a0cc9']);
  for(let j=0;j<38;j++){
   const age=(j*.8132+t*(o.reduce?0:.057))%1;
   const x=(j*71.71)%1440+sin(j+age*7)*19,y=815-age*760;
   if(j%3===0)glow(x,y,9,'#ff852456',sin(age*PI));rect(x,y,j%3+1,j%3+1,'#fdb56e80');
  }
  let x=380;
  bird(x,107,.73);rule(x,144,375);
  caps(l.lead,x,181,small?24:17,gold,tw?3:3.2,575);
  g.save();g.shadowColor='#000';g.shadowBlur=15;
  if(tw){
   text('失落軍團',x,312,125,metal(311,127),8,'serif','center',700,598);
   caps('Lost Legion',x,405,36,gold,10);
  }else{
   text('LOST',x,264,104,metal(264,101),17,'serif','center',500,520);
   text('LEGION',x,366,138,metal(366,139),3.2,'serif','center',500,598);
  }
  g.restore();
  rule(x,453,545);
  for(let i=0;i<2;i++)text(l.story[i],x,495+i*31,small?29:24,'#e3dfd3',.25,'serif','center',400,632);
  if(o.ready){
   button('start',o.saved>1?l.next+'  ·  '+['','I','II','III','IV','V'][o.saved]:l.start,x,616,414,small?77:66,o,true);
   if(o.saved>1){
    button('new',l.new,x-143,700,274,64,o);button('manual',l.manual,x+143,700,274,64,o)
   }else button('manual',l.manual,x,698,414,small?72:61,o);
  }else caps(l.loading,x,615,23,gold,3);
  controls(o,false);
  sans('JOLLY CHUBBY STUDIO',x,775,small?17:13,'#ccb994',3.8);
 }
 function badge(s){
  let sc=small?1.16:1;
  transform(0,0,sc,()=>{
   plate(72,76,219,91,10,'#0b121bf2','#bd9f67c2',1.4);
   plate(72,76,210,83,8,null,'#ceb68247');
   caps(l.wave+' '+s.wave+'/3',88,55,20,ivory,1.1);
   rect(0,76,171,1,grad(0,0,171,0,['#8b856320',aged,'#8b856320']));
   helm(48,98);text(s.phase==='rout'?'— / 60':'60 / 60',105,98,23,gold,.2,'serif','center',600)
  });
  let str=(tw?'第 '+s.level+' 關　':'LEVEL '+s.level+'   ·   ')+l.names[s.level-1].toUpperCase();
  let w=tw?410:Math.max(382,str.length*14+86);if(small)w*=1.19;
  plate(720,53,w,44,20,'#101720e6',aged,1.1);
  plate(720,53,w-8,37,17,null,'#d1af605e');
  for(let k of [-1,1])diamond(720+k*(w*.5-6),53,8,'#12151d',gold);
  diamond(720,31,6,iron,gold);diamond(720,75,6,iron,gold);
  caps(str,720,53,small?25:21,ivory,1.1,w-57)
 }
 function bar(s,o){
  const sc=small?1.36:1,W=106;
  const cx=720,cy=H-79*sc;
  const full=sc*W*4;
  transform(cx,cy,sc,()=>{
   plate(0,24,W*4+17,106,10,'#0a1019ea','#b6a27c',1.1);
   plate(0,24,W*4+8,98,8,null,'#a789502e');
   for(let i=1;i<=4;i++){
    const x=(i-2.5)*W,k=i-1;
    const active=i===s.stance,locked=i>s.unlocked,target=s.phase==='threat'&&i===s.threat&&s.level===1&&!s.locked&&i!==s.stance;
    const hover=o.hover==='stance'+i&&!locked;
    const col=locked?'#958976':active?ivory:target?blue:'#dfcda5';
    if(active||target)glow(x,0,62,active?'#edb84aaa':'#77d8ff9a',target&&!s.reduce?.8+.2*sin(10*s.t):.8);
    if(i>1)diamond(x-W/2,-28,4,'#14191d',aged);
    if(i>1)rect(x-W/2,12,1,52,'#d9bd8030');
    diamond(x,-22,43,active?'#402c15':target?'#082d48':'#111721',active?gold:target?blue:aged,active||target?2.8:1.1);
    plate(x,-22,61,61,8,active?grad(x,-52,x,6,['#0c2134','#245471','#0a1d2b']):target?'#122f49':'#171b22',hover?ivory:col,active?2:1);
    if(active||target)plate(x,-22,53,53,7,null,active?'#f1d0949e':'#b4f4ff');
    emblem(i,x,-22,1,col);
    if(locked){plate(x+20,0,19,17,2,iron,aged);path('M'+(x+16)+' -8v-3a4 4 0 0 1 8 0v3',null,aged,2);diamond(x+20,0,2,aged)}
    sans(l.formations[k].toUpperCase(),x,26,tw?17:13,col,.25,99);
    plate(x,54,27,24,4,active?'#5f401e':target?'#13547a':'#0e151c',col,1.2);
    sans(o.pad?'ABXY'[i-1]:''+i,x,54,17,col);
    if(active)diamond(x,12,4,gold)
   }
  });
  for(let i=1;i<=4;i++)key('stance'+i,i+' · '+l.formations[i-1]+(s.unlocked<i?' · '+l.locked+' '+(i-1):''),cx+(i-2.5)*W*sc,cy+5*sc,full/4,137*sc,{disabled:s.unlocked<i,pressed:i===s.stance})
 }
 function notice(s,o){
  if(s.phase==='rout'){
   shade(0,H,['#32060073','#6408003a','#260200b0']);
   rect(0,294,D,178,grad(0,0,D,0,['#130a0900','#200c0ce6','#200c0cf0','#200c0ce6','#130a0900']));
   caps(l.rout,720,339,40,'#ffdfb4',5);rule(720,374,413);
   sans(l.threats[s.threat-1]+'   ·   '+l.correct+'  '+s.threat+'   '+l.formations[s.threat-1],720,412,27);
   sans(l.again,720,451,20,gold);return
  }
  let str='',sub='',isDanger=s.phase==='threat',i=s.threat-1;
  if(isDanger){
   str=(s.shift?l.switch+'  ·  ':'')+l.threats[i];
   if(s.level===1)sub=s.threat===s.stance?l.verbs[i]:l.hint+'  '+(o.pad?'ABXY'[i]:s.threat)+'  ·  '+l.formations[i];
  }else if(s.phase==='impact'&&s.elapsed>.24){
   str=l.acts[i];
  }else if(s.phase==='march'){
   if(s.wave===1&&s.level===1)str=l.begin;
   if(s.wave===1&&s.level===3)str=l.switchTip;
   if(s.level===1)sub=s.wave===1?l.instruction:l.guide2;
  }
  if(!str&&!sub)return;
  const w=isDanger?(s.shift?425:320):615;
  g.save();g.shadowColor='#000';g.shadowBlur=8;
  if(str){
   rect(720-w/2,84,w,48,grad(720-w/2,0,720+w/2,0,['#04081200','#060b11db','#070d12e8','#060b11db','#04081200']));
   caps(str,720,107,small?28:23,isDanger?'#ffedcc':ivory,tw?2.5:1.85,w-46);
   if(isDanger){
    rect(572,131,296,4,'#0b1019c9');
    rect(720-148*s.left,131,296*s.left,4,s.left<.28?'#ff9163':'#ffda88');
    for(let q of [-1,1])diamond(720+148*q,133,4,gold);
   }
  }
  if(sub){
   let y=small?551:608,ws=small?732:642;
   rect(720-ws/2,y-23,ws,45,grad(720-ws/2,0,720+ws/2,0,['#08101700','#07101bbf','#060a13ed','#07101bbf','#08101700']));
   sans(sub,720,y,small?28:22,s.phase==='threat'?blue:ivory,.45,ws-102)
  }
  g.restore()
 }
 function dialog(o,s){
  let type=o.panel;rect(0,0,D,H,'#02070997');
  const wide=type==='manual'||type==='settings',w=wide?800:600;
  plate(720,405,w,662,21,'#090f16f7','#e0bd7b',1.8);plate(720,405,w-14,648,16,null,'#896e475f');
  const closeX=720+w*.5-49;key('close',l.close,closeX,127,74,74);icon('close',closeX,127,1.32);
  caps(type==='pause'?l.paused:l[type],720,151,39,ivory,3,w-152);rule(720,194,w*.77);
  if(type==='pause'){
   for(let [i,id] of ['resume','manual','settings','restart','quit'].entries())button(id,l[id],720,261+i*93,412,66,o,i===0)
  }else if(type==='manual'){
   sans(l.instruction,720,232,small?28:23,ivory,0,718);
   for(let j=0;j<4;j++){
    let y=301+j*76;
    rect(366,y+37,708,1,'#c5b18438');diamond(410,y,30,'#171d21',aged);emblem(j+1,410,y,.91,gold);
    text((o.pad?'ABXY'[j]:j+1)+'   '+l.formations[j],473,y-1,25,ivory,0,'serif','left',500,199);
    text(l.threats[j],763,y-1,25,gold,0,'serif','left',500,291);
    path('M696 '+y+'h31l-6 -6m6 6l-6 6',null,aged,1.6)
   }
   sans(l.feints,720,604,22,gold,0,713);
   sans(o.pad?(tw?'按 A、B、X、Y 下令。潰敗後從本關第一波重新迎敵。':'Press A, B, X or Y. A rout restarts the current level.'):l.guide,720,650,22,ivory,0,713);
   sans(o.pad?(tw?'按選單鍵暫停。':'Press Menu to pause.'):tw?'點選右上角或按 Esc 暫停。':'Pause with Esc or the button at top right.',720,689,19,'#b3bfca',0,698)
  }else{
   for(let [j,id] of ['volume','reduce','assist','lang',...(o.canFull?['full']:[])].entries()){
    let y=265+j*84,label=id==='lang'?'Language  /  語言':id==='full'?l.fullscreen:l[id];
    if(id==='volume'){
     text(label,390,y,25,ivory,0,'sans','left',500,330);
     for(let k of [-1,1]){
      const x=906+k*105,a=k===1?'volumeUp':'volumeDown';
      plate(x,y,62,51,7,o.hover===a?'#564429':'#172229',aged);
      key(a,l[a]+' · '+Math.round(o.volume*100)+'%',x,y,78,72);sans(k===1?'+':'−',x,y,30,gold)
     }
     sans(Math.round(o.volume*100)+'%',906,y,25,gold);
    }else{
     key(id,id==='lang'?label+' · '+l.lang:label,720,y,703,80,{pressed:id==='lang'?undefined:id==='full'?!!o.full:!!o[id]});
     if(o.hover===id)rect(368,y-34,704,68,'#26251ef0');
     text(label,390,y,25,ivory,0,'sans','left',500,463);
     let v=id==='lang'?l.lang:id==='full'?(o.full?l.on:l.off):o[id]?l.on:l.off;
     caps(v,974,y,26,gold)
    }
    rect(367,y+41,706,1,'#c5b18438')
   }
   sans(l.settingsTip,720,680,21,'#cddbe1',0,695)
  }
 }
 function draw(s,o){
  l=o.lang==='zh'?zh:en;tw=l===zh;t=o.clock;small=o.small;buttons=[];
  g.setTransform(canvas.width/D,0,0,canvas.height/H,0,0);g.clearRect(0,0,D,H);
  if(s.phase==='menu')menu(o);
  else if(s.phase==='end'){
   const v=sat((s.elapsed-1.67)*.76);
   g.save();g.globalAlpha=v;
   shade(239,810,['#02070900','#02070ac9','#02070afc']);
   caps(l.endLabel,720,431,21,gold,5);rule(720,466,540);
   for(let k=0;k<2;k++)text(l.endLines[k],720,516+k*55,42,ivory,.42);
   if(v>.86){button('replay',l.finish,546,689,325,71,o,true);button('quit',l.quit,896,689,325,71,o)}
   g.restore();
  }else{
   shade(0,152,['#0409116b','#02060900']);shade(627,H,['#04091100','#00051072']);
   badge(s);bar(s,o);notice(s,o);controls(o,true);
   let fade=s.phase==='march'&&s.wave===1?sat(1-s.elapsed*2.6):s.phase==='rout'?sat((s.elapsed-1.28)*4):s.phase==='impact'&&s.wave===3&&s.level<5?sat((s.elapsed-1.34)*3.5):0;
   if(fade)rect(0,0,D,H,'rgba(3,5,6,'+fade+')')
  }
  if(o.panel){buttons=[];dialog(o,s)}
  return buttons
 }
 return {draw};
}
window.makeUI=makeUI;window.LatinRoad={en,zh};
})();
