// Canvas interface shared by the browser, the offline edition and the render tests.
// Each on-canvas control has a corresponding native button in the browser.
(() => {
'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const paper='#ffefcf',red='#9b3524',ink='#2c241d',gold='#ebc785';
const serif='"Baskerville", "Georgia", "Songti TC", "Songti SC", "PMingLiU", serif';
const sans='"Helvetica Neue", "Arial", "PingFang TC", "Heiti TC", sans-serif';
const paths={
 sound:'M-12 -4 L-6 -4 L1 -10 V10 L-6 4 H-12 Z M5 -5 Q10 0 5 5 M9 -9 Q18 0 9 9',
 mute:'M-12 -4 L-6 -4 L1 -10 V10 L-6 4 H-12 Z M6 -4 L13 4 M6 4 L13 -4',
 pause:'M-5 -9 V9 M5 -9 V9',close:'M-8 -8 L8 8 M8 -8 L-8 8',play:'M-5 -9 L9 0 L-5 9 Z',
 right:'M-5 -10 L6 0 L-5 10',left:'M5 -10 L-6 0 L5 10',jump:'M-11 -1 L0 -11 L11 -1 M0 -11 V12',
 act:'M-9 1 L-9 -6 Q-9 -10 -5 -7 L-5 0 L-5 -11 Q-3 -15 -1 -11 V-1 L-1 -13 Q1 -16 3 -13 V-1 L3 -10 Q5 -13 7 -10 V1 L10 -4 Q14 -6 13 -1 L9 9 Q7 14 0 14 Q-7 14 -9 9 Z',
 help:'M-5 -6 C-5 -15 9 -14 6 -5 Q6 -3 2 0 Q0 1 0 4 M0 9 L0 10',
 full:'M-11 -4 V-11 H-4 M4 -11 H11 V-4 M11 4 V11 H4 M-4 11 H-11 V4',
 check:'M-10 -1 L-3 6 L11 -8',arrow:'M-12 0 H12 M4 -8 L12 0 L4 8'
};
// Hand-lettered title in two ink forms. Curves retain the changes in brush pressure.
const titleInk=new Path2D(
'M5 19 Q8 21 13 19 L29 12 Q37 14 39 19 Q30 27 23 41 C41 55 35 67 26 69 Q23 63 16 60 C31 63 33 55 20 42 L27 20 L15 25 C14 52 16 83 12 94 Q8 98 6 83 Q11 52 9 27 Z '+
'M35 15 Q45 17 79 9 Q94 5 98 12 Q95 15 88 15 L79 15 Q82 18 82 23 L83 82 Q82 94 74 97 Q68 87 54 81 C77 86 75 82 75 74 L74 23 Q73 19 70 16 L44 21 Q39 21 35 15 Z '+
'M36 37 L42 37 L59 30 Q65 30 70 36 Q65 39 62 56 Q69 60 62 60 L45 63 Q44 71 41 66 L39 60 Z M45 41 L46 58 L56 55 L59 37 Z '+
'M125 8 Q137 9 135 15 L128 38 L139 35 L143 31 L151 35 Q146 57 135 71 Q151 80 145 86 Q143 90 131 78 Q120 89 103 94 Q120 82 126 74 L112 64 L120 44 Q107 51 103 43 Q108 44 122 40 Q129 15 125 8 Z '+
'M126 43 L118 63 L130 68 Q137 55 139 39 Z '+
'M147 28 Q157 29 168 25 L167 12 L162 5 Q176 5 176 11 L174 23 Q192 17 195 22 Q199 26 189 26 L174 29 L173 45 L191 40 Q201 38 205 45 Q203 47 196 47 L176 50 Q198 75 217 78 Q209 84 196 81 Q191 80 173 55 L174 85 Q173 97 169 98 Q164 93 166 80 L167 60 Q154 77 141 80 Q157 65 164 52 L147 56 L141 50 Q152 50 168 46 L168 30 Q151 36 147 28 Z');
function paint(c,a,o){
 const {W,H,clock,art,reduce,touch}=o;
 const zh=a.lang===1,L=(en,tw)=>zh?tw:en,lang=a.lang;
 const port=W/H<1,u=o.u||1,buttons=o.buttons=[];
 c.lineCap='round';c.lineJoin='round';
 function rect(x,y,w,h,r,f,s,l=1){
  c.beginPath();c.roundRect(x,y,w,h,Math.max(0,Math.min(w/2,h/2,r)));if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke()}
 }
 function disk(x,y,r,f,s,l=1){c.beginPath();c.arc(x,y,r,0,PI*2);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke()}}
 function rule(x,y,U,V,color,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(U,V);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 function fade(x,y,X,Y,A,B){let g=c.createLinearGradient(x,y,X,Y);g.addColorStop(0,A);g.addColorStop(1,B);return g}
 function font(size,bold=0,clean=false){c.font=(bold?'600 ':'400 ')+size+'px '+(clean?sans:serif)}
 function label(s,x,y,n,color=ink,align='center',bold=0,max=2000,clean=false){
  font(n,bold,clean);c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y,max)
 }
 function wrap(s,n,w,bold=0){
  font(n,bold);const ls=[];let line='';
  for(let part of zh?[...s]:s.split(' ')){
   const v=line+(zh||!line?'':' ')+part;
   if(line&&c.measureText(v).width>w&&!(/^[。，？！……、」]/.test(part))){ls.push(line);line=part}else line=v
  }ls.push(line);return ls
 }
 function track(s,x,y,n,gap,col,bold=0,clean=false){
  font(n,bold,clean);let sizes=Array.from(s,q=>c.measureText(q).width);let z=x-(sizes.reduce((a,b)=>a+b,0)+(sizes.length-1)*gap)/2;
  Array.from(s).forEach((q,i)=>{label(q,z,y,n,col,'left',bold,1000,clean);z+=sizes[i]+gap})
 }
 function mark(id,x,y,s,col,w=2){
  c.save();c.translate(x,y);c.scale(s,s);c.lineWidth=w;c.strokeStyle=col;c.fillStyle=col;
  const p=new Path2D(paths[id]);if(id==='play')c.fill(p);else c.stroke(p);c.restore()
 }
 function hot(id){return o.hover===id||o.down?.has(id)}
 function hit(id,name,x,y,w,h){buttons.push({id,name,x,y,w,h})}
 function bloom(x,y,r,col,seed='#ad3f2c'){
  c.save();c.translate(x,y);c.fillStyle=col;
  for(let i=0;i<5;i++){c.rotate(PI*2/5);c.beginPath();c.ellipse(0,-r*.57,r*.36,r*.55,0,0,PI*2);c.fill()}
  disk(0,0,r*.24,seed);c.restore()
 }
 function circle(id,name,x,y,icon,size=23,f='#211b17b8',col=paper){
  const r=size*u;
  disk(x,y,r,hot(id)?red:f,'#f5d69b9c',1.25);
  if(paths[icon])mark(icon,x,y,r/22,hot(id)?paper:col,icon==='pause'?3.3:1.9);
  else label(icon,x,y,Math.min(r*.86,r*1.48/icon.length),hot(id)?paper:col,'center',1,r*1.66,true);
  hit(id,name,x-r*1.16,y-r*1.16,r*2.32,r*2.32)
 }
 function textButton(id,s,x,y,w,h,filled=true){
  const active=hot(id);
  if(filled){
   rect(x-w/2,y-h/2,w,h,5,active?'#762717':red);
   rect(x-w/2+4,y-h/2+4,w-8,h-8,2,null,'#f0c894b0',1);
   label(s,x,y+1,Math.min(27*u,h*.49),paper,'center',1,w-22)
  }else{
   label(s,x,y+1,Math.min(24*u,h*.48),active?red:ink,'center',active,w-10);
   if(active)rule(x-w*.32,y+h*.38,x+w*.32,y+h*.38,red,1.2)
  }
  hit(id,s,x-w/2,y-h/2,w,h)
 }
 function topBar(menu=false){
  let d=59*u,y=43*u,x=W-43*u;
  if(menu){
   circle('pause',L('Pause','暫停'),x,y,'pause');return
  }
  circle('lang',L('繁體中文','English'),x,y,L('繁','EN'));x-=d;
  circle('sound',a.sound?L('Mute','靜音'):L('Sound on','開啟音效'),x,y,a.sound?'sound':'mute');
  if(o.fullscreen)circle('full',L('Full screen','全螢幕'),x-d,y,'full')
 }
 function picture(img,align=.5){
  let k=Math.max(W/img.width,H/img.height),w=k*img.width,h=k*img.height;c.drawImage(img,(W-w)*align,(H-h)/2,w,h)
 }
 function cover(){
  const ratio=W/H;
  let x=port?W*.5:W*.285,y=H*.252,sz=Math.min(W*.27,H*.49);
  const tall=ratio<.87;
  if(tall){
   let h=Math.min(H*(ratio>.68?.50:.56),W*1.25),w=h*art.cover.width/art.cover.height;
   c.drawImage(art.cover,0,0,600,359,0,0,W,H-h+2);
   c.drawImage(art.cover,(W-w)*.88,H-h,w,h);
   y=(H-h)*.37;sz=Math.min(W*.58,(H-h)*.76);if(ratio>.68)sz=Math.min(sz,H*.27);
  }else {
   if(ratio<1.77){
    if(ratio<1.45){picture(art.cover,.594);x=W*.277}
    else picture(art.cover,.42);
   }
   else {const im=art.cover,part=Math.floor(im.width*.56),right=(im.width-part)*H/im.height; c.drawImage(im,0,0,part,im.height,0,0,W-right+1.4,H);c.drawImage(im,part,0,im.width-part,im.height,W-right,0,right,H)}
  }
  let h=sz*.43;
  if(tall)y=Math.max(y,82*u+h*.46);
  c.save();c.translate(x-sz*.50,y-h*.50);c.scale(sz/222,sz/222);c.rotate(-.038);
  c.fillStyle='#29231b';c.fill(titleInk,'evenodd');
  rect(222,61,18,27,2,'#a23822');rect(223.5,62.5,15,24,1,null,'#f7dcb9',.8);
  bloom(231,70,5,'#ffdda4');rule(231,73,231,82,paper,1.2);rule(231,80,227,77,paper,1.2);rule(231,78,235,75,paper,1.2);c.restore();
  let sub=y+h*.69;
  track('AMEI',x,sub,sz*.096,sz*.045,ink,1);
  for(let sign of [-1,1])rule(x+sign*sz*.235,sub,x+sign*sz*.39,sub,'#844d35',1.3);
  const resume=!!a.saved;
  let by=sub+Math.min(H*.103,82*u);
  let bw=Math.min(sz*.77,254*u),bh=56*u;
  if(tall)by=Math.max(sub+49*u,Math.min(by,H*.383-22*u));
  textButton('begin',resume?L('Continue','繼續旅程'):L('Begin','開始遊戲'),x,by,bw,bh);
  let offset=Math.min(105*u,Math.max(bw*.50,106*u));
  c.save();c.shadowColor="#ffedc9";c.shadowBlur=7;
  if(!tall&&u>1.1)rect(x-(resume?offset*2:100*u),by+35*u,resume?offset*4:200*u,39*u,18*u,"#fff0cfbd");
  if(resume){
   textButton('new',L('New game','重新開始'),x-offset,by+54*u,offset*1.9,43*u,false);
   rule(x,by+45*u,x,by+64*u,'#976c47',1);
   textButton('help',L('How to play','玩法說明'),x+offset,by+54*u,offset*1.9,43*u,false)
  }else textButton('help',L('How to play','玩法說明'),x,by+54*u,bw,43*u,false);
  c.restore();topBar();
 }
 function paperPanel(x,y,w,h){
  c.save();c.shadowColor='#26110765';c.shadowBlur=20;c.shadowOffsetY=7;
  rect(x,y,w,h,6,'#f9eacb');c.restore();
  c.drawImage(art.cover,0,0,605,369,x,y,w,h);
  rect(x+7,y+7,w-14,h-14,2,null,'#9f683d99',1);
  for(let j of [-1,1])bloom(x+w*.5+j*w*.39,y+43*u,7*u,red,gold)
 }
 function overlay(){
  rect(0,0,W,H,0,'#19120ea1');
  let w=Math.min(W-44,678*u),h=Math.min(H-26,(a.overlay==='help'?504:485)*u),x=(W-w)/2,y=(H-h)/2;
  paperPanel(x,y,w,h);const mid=W/2;
  if(a.overlay==='help'){
   label(L('How to play','玩法說明'),mid,y+51*u,34*u,ink,'center',1);
   let list=[
    [L('Move','移動'),'A   D   /   ←   →'],
    [L('Jump','跳躍'),'Space   /   W   /   ↑'],
    [L('Use  ·  Talk  ·  Climb','互動・說話・攀爬'),'E   /   Enter'],
    [L('Hint','提示'),'H'],
    [L('Pause','暫停'),'Esc   /   P']];
   list.forEach(([t,key],i)=>{
    let v=y+(.205+i*.096)*h;
    label(t,x+w*.105,v,22*u,ink,'left',1,w*.43);
    label(key,x+w*.895,v,19*u,red,'right',1,w*.38,true);rule(x+w*.1,v+h*.045,x+w*.9,v+h*.045,'#996d4355')
   });
   const hint=touch?L('Hold an arrow to move. Tap the hand to act, or ↑ to jump.','按住左右箭頭移動。點手掌互動，點 ↑ 跳躍。'):L('Walk into a matchbox to push it. Tap your task for a hint.','頂著火柴盒往前走就能推動它。點任務可看提示。');
   wrap(hint,21*u,w*.82).forEach((s,i)=>label(s,mid,y+h*.713+i*26*u,21*u,ink));
   textButton('close',L('Back','返回'),mid,y+h*.895,195*u,48*u)
  }else if(a.overlay==='confirm'){
   label(L('Start again?','重新開始？'),mid,y+h*.29,38*u,ink,'center',1);
   label(L('This replaces your saved journey.','現有進度會被覆蓋。'),mid,y+h*.42,25*u,ink);
   textButton('restart',L('Start again','重新開始'),mid,y+h*.61,245*u,54*u);
   textButton('close',L('Cancel','取消'),mid,y+h*.76,200*u,44*u,false);
  }else{
   label(HouseStory.rooms[a.game.r][1+lang],mid,y+h*.108,35*u,ink,'center',1);
   textButton('close',L('Resume','繼續遊戲'),mid,y+h*.26,290*u,h*.118);
   [[ 'help',L('How to play','玩法說明')],['reduce',L('Reduced motion','減少動態效果')+'  ·  '+(a.reduce?L('On','開'):L('Off','關'))],
    ['again',L('Restart this room','重玩本場景')],['title',L('Return to title','回標題畫面')]].forEach(([id,txt],i)=>textButton(id,txt,mid,y+h*(.40+.116*i),w*.8,h*.108,false));
   let arr=[['sound',L('Sound','音效'),a.sound?'sound':'mute'],['lang',L('繁體中文','English'),L('繁','EN')]];
   if(o.fullscreen)arr.push(['full',L('Full screen','全螢幕'),'full']);
   arr.forEach(([id,t,icon],i)=>circle(id,t,mid+(i-(arr.length-1)/2)*72*u,y+h*.888,icon,22,ink))
  }
 }
 function dialogue(){
  const d=a.dialog,lines=HouseStory.conversations[d.id],[who,en,tw]=lines[d.i],speaker=HouseStory.names[who][lang];
  const n=port?31:27*u,w=Math.min(W-(port?36:196*u),895*u),x=(W-w)/2;
  const words=wrap(L(en,tw),n,w-106*u),h=words.length*n*1.27+(speaker?84:56)*u;
  const y=port?H-h-26:memory?20:(a.game.p.z>185||d.id==="photo"||d.id==="call"||a.mode==='final'?H-h-22:28);
  rect(x,y,w,h,9,'#241c16ed','#efd2a68f',1.2);
  if(speaker){
   bloom(x+32*u,y+29*u,8*u,'#d8754f',paper);
   label(speaker,x+51*u,y+31*u,22*u,gold,'left',1)
  }
  let dy=y+(speaker?57:26)*u+n*.56;
  words.forEach((l,i)=>label(l,x+30*u,dy+i*n*1.27,n,paper,'left',0,w-91*u));
  let xx=x+w-35*u;
  mark('right',xx,y+h-32*u,.72*u,gold,3);
  if(lines.length>1)for(let i=0;i<lines.length;i++)disk(xx-(lines.length-1-i)*13*u,y+27*u,3.2*u,i===d.i?gold:'#fff1d549');
  hit('act',L('Continue','下一句'),x,y,w,h)
 }
 function stitch(){
  let w=Math.min(902,W-34),h=Math.min(w*.69,H-54),x=(W-w)/2,y=(H-h)/2;
  rect(0,0,W,H,0,'#160d09a8');
  rect(x-4,y-4,w+8,h+8,10,'#cda26b');
  c.save();c.beginPath();c.roundRect(x,y,w,h,7);c.clip();
  c.drawImage(art.loft,0,0,717,239,x,y,w,h*.63);
  c.drawImage(art.loft,217,0,594,135,x,y+h*.63,w,h*.37);
  rect(x,y,w,h,0,'#3d140cca');
  rect(x,y+h*.22,w,h*.46,0,'#82251299');
  for(let v of [.46,.49])rule(x,y+h*v,x+w,y+h*v,v===.46?'#451708':'#f7a574',3);
  c.restore();
  label(L('Mend the hem','把裙襬縫好'),W/2,y+h*.118,33*u,paper,'center',1);
  let pos=i=>[x+w*(.125+i*.15),y+h*(i%2?.578:.38)];
  for(let i=0;i<6;i++){
   let [cx,cy]=pos(i);
   if(i>0&&i<a.stitches){
    let [px,py]=pos(i-1);rule(px,py,cx,cy,'#5d190d',9);rule(px,py,cx,cy,'#f0784c',6);rule(px,py,cx,cy,'#ffc180',1.4)
   }
   disk(cx,cy,9,'#4c1b10','#bd8862',2);
   if(i===a.stitches){
    disk(cx,cy,24*u,'#4e130ccc',gold,2*u);bloom(cx,cy,13*u,paper,red);
    let ns=Math.min(1,w/870);rule(cx+24,cy-15,cx+95*ns,cy-64,'#352314',6);
    rule(cx+24,cy-16,cx+95*ns,cy-65,'#fff8ea',3);
    disk(cx+95*ns,cy-65,4,'#582513','#ffdda3',2);
    hit('stitch',L('Pass the needle','穿針'),cx-37*u,cy-37*u,74*u,74*u)
   }
  }
  const help=touch?L('Touch each flower to pass the needle.','依序點花朵，把針穿過去。'):L('Press E or click each flower to stitch.','按 E 或點花朵，一針一針縫好。');
  label(help,W/2,y+h*.806,24*u,paper,'center',0,w*.93);
  label(a.stitches+'  /  6',W/2,y+h*.915,20*u,gold,'center',1);
  circle('pause',L('Pause','暫停'),W-43*u,43*u,'pause');
 }
 function note(t){
  let n=20*u,ww=Math.min(W-55,840*u),ls=wrap(t,n,ww-54*u),h=ls.length*n*1.28+23*u;
  let y=touch?(port?137*u:85*u):H-h-14;
  rect((W-ww)/2,y,ww,h,12,'#241911ed','#e9c1868a',1);
  ls.forEach((s,i)=>label(s,W/2,y+h/2+(i-(ls.length-1)/2)*n*1.28,n,paper))
 }
 function hud(scene){
  const g=a.game,r=g.r,p=g.p,active=g.target;
  const left=21*u,top=18*u,rh=52*u,task=g.goal()[lang]+(r===5&&g.stage===2?'  '+Math.min(g.taps,3)+'/3':'');
  let size=20*u;font(size,1);
  let rw=Math.min(W-115*u,107*u+c.measureText(task).width);
  if(!g.boarded&&!g.climb){
   rect(left,top,rw,rh,rh*.5,'#261d17d9','#e5c69399',1.2);
   bloom(left+27*u,top+rh*.5,13*u,hot('hint')?paper:'#f1be75',red);
   label(task,left+52*u,top+rh*.52,size,paper,'left',1,rw-92*u);
   let dir=g.goalX<p.x?-1:1;
   c.save();c.translate(left+rw-22*u,top+rh*.5);c.scale(dir,1);if(active&&!active.extra)disk(0,0,4*u,gold);else mark('arrow',0,0,.61*u,gold,2.4);c.restore();
   hit('hint',L('Hint','提示')+' · '+task,left,top,rw,rh)
  }
  topBar(true);
  if(g.timeIn<3.8&&!g.boarded&&!g.climb){
   let rinfo=HouseStory.rooms[r],t=r===0?L('Taiwan   ·   Summer 1976','臺灣　·　一九七六年夏'):rinfo[3+lang]+'   ·   '+rinfo[1+lang];
   c.save();c.globalAlpha=clamp((3.8-g.timeIn)*1.4,0,1);
   c.shadowColor='#170d05';c.shadowBlur=6;c.shadowOffsetY=1;
   for(let i=0;i<2;i++)label(t,left+9*u,top+rh+26*u,21*u,paper,'left',1);c.restore()
  }
  if(!g.boarded&&!g.busy&&!g.climb){
   for(let t of g.targets()){
    if(active?.name===t.name)continue;
    const tx=scene.sx(t.x),ty=scene.sy(t.z+43);
    if(tx<0||tx>W)continue;
    let R=(t.extra?9:14)*u;
    let off=reduce?0:Math.sin(clock*2.1)*3;
    disk(tx,ty+off,R,'#3a251bcc','#ffe0a1',1.2);
    bloom(tx,ty+off,R*.6,t.extra?paper:gold,red)
   }
   if(active){
    let title=active.label[lang],n=20*u;font(n,1);
    let w=Math.min(W-50,c.measureText(title).width+(touch?74:73)*u),h=44*u;
    let x=clamp(scene.sx(p.x)-w*.5,15,W-w-15);
    let y=scene.sy(p.z+g.height)-h-14*u;
    if(y<93*u)y=scene.sy(p.z)+17*u;
    y=clamp(y,89*u,H-h-(touch&&port?154:20));
    rect(x,y,w,h,22*u,hot('act')?'#602718':'#913521','#ffe2ae',1.4);
    disk(x+h*.5,y+h*.5,16*u,paper);
    if(touch)mark('act',x+h*.5,y+h*.5,.78*u,red);else label('E',x+h*.5,y+h*.51,n,red,'center',1,80,true);
    label(title,x+h+4*u,y+h*.51,n,paper,'left',1,w-h-14*u);
    hit('act',title,x,y,w,h)
   }
  }
  if(touch&&!g.boarded&&!g.climb){
   let R=port?49:39*u,y=H-(port?87:56*u),step=R*2.31;
   let m=R+23*u;
   circle('left',L('Left','向左'),m,y,'left',R/u);
   circle('right',L('Right','向右'),m+step,y,'right',R/u);
   circle('jump',L('Jump','跳躍'),W-m,y-(port?12:0),'jump',R/u);
   circle('hand',active?active.label[lang]:L('Use','互動'),W-m-step,y,'act',R/u,active?'#973822e6':'#241b16b8')
  }
  if(g.hintTime>0||(!g.target&&g.still>10&&g.still<16&&!g.boarded))note(g.hint()[lang]);
  else if(!touch&&!g.boarded&&g.r===0&&g.stage===1&&p.x<1510)note(L('A / D  or  ← →   Move        Space   Jump        E   Use        H   Hint','A / D 或 ← →　移動　　 空白鍵　跳躍　　 E　互動　　 H　提示'));
  else if(r===1&&!g.stage&&p.x>756&&p.x<1365&&g.box.x<1356)note(L('Keep walking into the matchbox to push it.','頂住火柴盒繼續往前走，就能推動它。'));
 }
 let knockX,knockY;
 function end(){
  // Keep both Ama's eyes and her knocking hand within the same crop.
  const img=art.ama,scale=Math.max(W/img.width,Math.min(H,1.65*W)/img.height);
  const w=img.width*scale,h=img.height*scale;
  const x=Math.min((W-w)*.59,W-w*.862),y=(H-h)*.39;
  if(h<H)rect(0,0,W,H,0,'#241910');
  c.drawImage(img,x,y,w,h);
  knockX=x+w*.79;knockY=y+h*.40;
  if(a.mode!=='credits')return;
  rect(0,H*.48,W,H*.52,0,fade(0,H*.48,0,H,'#1c130b00','#110e0aea'));
  label(L('Amei','阿妹'),W/2,H*.706,54*u,paper,'center',1);
  track('JOLLY CHUBBY STUDIO',W/2,H*.782,14*u,3*u,gold,1,true);
  textButton('title',L('Return to title','回標題畫面'),W/2,H*.90,260*u,54*u)
 }
 const memory=a.dialog?.id==='call'&&a.dialog.i>=5&&a.dialog.i<=7;
 if(memory){
   if(port){
    rect(0,0,W,H,0,'#241910');
    const h=W*.97;c.drawImage(art.memory,(W-h*art.memory.width/art.memory.height)*.48,(H-h)*.39,h*art.memory.width/art.memory.height,h);
   }else picture(art.memory,.50);
 }
 else if(a.mode==='cover')cover();
 else if(a.mode==='final'||a.mode==='credits')end();
 else{
  let sc=drawScene(c,art,a.game,o);
  if(!a.dialog&&!a.overlay&&a.mode==='play')hud(sc);
  if(a.mode==='sew')stitch()
 }
 if(a.pulses.length){
  for(let e of a.pulses){
   let t=(clock-e)/.74;if(t>1||t<0)continue;
   c.save();c.globalAlpha=1-t;let final=a.mode==='final';
   let x=final?knockX:W*.5,y=final?knockY:H*.68;
   disk(x,y,(reduce?27:16+t*60)*u,null,'#ffdf94',3*u);c.restore()
  }
 }
 if(a.dialog){buttons.length=0;dialogue();if(a.mode!=="final")topBar(true)}
 if(a.overlay){buttons.length=0;overlay()}
 if(o.focus){
  const b=buttons.find(z=>z.id===o.focus);
  if(b){rect(b.x-3,b.y-3,b.w+6,b.h+6,5,null,ink,6);rect(b.x-3,b.y-3,b.w+6,b.h+6,5,null,paper,3)}
 }
 if(a.fade>0){
  c.save();c.globalAlpha=Math.min(1,a.fade);rect(0,0,W,H,0,'#261d17');c.restore()
 }
 return buttons
}
globalThis.paintAmei=paint;
})();
