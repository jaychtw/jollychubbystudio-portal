(function(){
'use strict';
const {min,max,cos,sin,PI,round,floor}=Math;
const ink='#132941',navy='#102640',wood='#482411',honey='#ffda6f',milk='#fff8dc';
const face='"Avenir Next", "Trebuchet MS", "PingFang TC", "Microsoft JhengHei", Arial, sans-serif';
const fat='"Arial Black", "Avenir Next", "PingFang TC", "Microsoft JhengHei", Arial, sans-serif';
const clamp=x=>min(1,max(0,x)),two=n=>('0'+n).slice(-2);
const seasons=['spring','summer','autumn','winter'];
window.makeUI=function(c,sim,world){
 const g=sim.g;
 const tr=(en,zh)=>g.prefs.zh?zh:en;
 const breed=i=>tr(sim.breeds[i],['金毛','紅毛','燕腹','黑毛'][i]);
 const season=i=>tr(sim.seasons[i],['春季','夏季','秋季','冬季'][i]);
 const tag=i=>tr(sim.tags[i],['泥浴達人','橡實王','托考伊飛毛腿','綿羊知己','雪地滑行王'][i]);
 const acts={acorn:['Forage acorns','撿橡實'],grape:['Eat grapes','吃葡萄'],truffle:['Dig up a truffle','挖松露'],oak:['Scratch on oak bark','在橡樹上蹭背'],cellar:['Cool off in the cellar','進酒窖納涼'],sheep:['Rest with the sheep','陪綿羊小睡'],mud:['Wallow in mud','洗泥巴浴']};
 const notes={acorn:['Stamina +16%','體力 +16%'],grape:['Launch +25%','起跑加速 +25%'],truffle:['Truffle!  +38% stamina','松露！體力 +38%'],oak:['Top speed +8%','極速 +8%'],mud:['Mud-Cool shield','泥浴降溫護盾'],cellar:['Cellar cooling','酒窖降溫護盾'],sheep:['Zen calm','心平氣和'],launch:['Tokaj boost!','托考伊起跑加速！'],legend:['Black Mangalica unlocked!','解鎖黑毛曼加利察豬！']};
 const phrase=a=>tr(...a);
 let W,H,P,scale=1,hits=[],pointer='',focus='',joy=null,t,quiet,active=true;
 function grad(y,h,...colors){let a=c.createLinearGradient(0,y,0,y+h);colors.forEach((s,i)=>a.addColorStop(i/(colors.length-1),s));return a}
 function box(x,y,w,h,r,fill,line,b=2){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(fill){c.fillStyle=fill;c.fill()}if(line){c.lineWidth=b;c.strokeStyle=line;c.stroke()}
 }
 function poly(p,fill,line,b=2){
  c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();
  if(line){c.lineWidth=b;c.strokeStyle=line;c.stroke()}
 }
 function txt(text,x,y,size,color=milk,align='center',limit=2000,bold=800,stroke='',lw=3,font=face){
  if(/[\u3400-\u9fff]/.test(text))font='"PingFang TC", "Heiti TC", "Microsoft JhengHei", "Noto Sans TC", "Arial Unicode MS", sans-serif';
  c.textAlign=align;c.textBaseline='middle';c.font=bold+' '+size+'px '+font;
  if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.strokeText(text,x,y,limit)}
  c.fillStyle=color;c.fillText(text,x,y,limit)
 }
 function block(str,x,y,size,width,top,bottom,edge=navy,depth=4,slant=.14){
  c.save();c.translate(x,y);c.transform(1,0,-slant,1,0,0);
  const wt=max(4,size*.135);
  txt(str,0,depth,size,edge,'center',width,900,edge,wt+1,fat);
  txt(str,0,0,size,grad(-.44*size,size*.9,top,top,bottom),'center',width,900,edge,wt,fat);
  c.restore()
 }
 function hit(id,x,y,w,h,label){
  if(!active)return;
  const a=c.getTransform();
  hits.push({id,x:(x*a.a+a.e)/scale,y:(y*a.d+a.f)/scale,w:w*a.a/scale,h:h*a.d/scale,label:label||id});
  if(focus===id){c.save();box(x-3,y-3,w+6,h+6,13,'','#032545',6);box(x-3,y-3,w+6,h+6,13,'','#88f9ff',3);c.restore()}
 }
 function local(x,y,f,fn){c.save();c.translate(x,y);c.scale(f,f);fn();c.restore()}
 function frame(x,y,w,h){
  c.save();c.shadowColor='#1c0e06ae';c.shadowBlur=18*scale;c.shadowOffsetY=7*scale;
  box(x,y,w,h,19,wood,wood,4);c.restore();
  box(x,y,w,h-4,18,grad(y,h,'#cc874b','#8c4927','#c07c40','#774022'),'#edb878',2);
  for(let n=0;n<9;n++){
   c.beginPath();c.moveTo(x+11,y+5+n*1.6);c.bezierCurveTo(x+w*.28,y+6+n*.69,x+w*.63,y+6+n*2.3,x+w-11,y+7+n*.8);c.strokeStyle='#68361651';c.lineWidth=1;c.stroke()
  }
  box(x+10,y+10,w-20,h-24,12,grad(y,h,'#fff7dc','#f8e4bf','#efd19b'),'#61351c',3);
  box(x+14,y+14,w-28,h-32,9,null,'#fff8db',1.6)
 }
 function btn(id,x,y,w,h,text,kind='blue',pic='',aria='',size=21){
  let warm=kind==='gold',dark=kind==='dark',cream=kind==='cream',off=kind==='off',light=cream||warm;
  const hot=active&&pointer===id;
  const base=warm?'#9a3f0e':cream?'#814825':ink;
  const fill=warm?['#ffef95','#ffc445','#f68919']:cream?['#fffbeb','#ffedc9','#e7c189']:dark?['#293445f5','#1c2334f5']:off?['#807568','#5e5145']:['#386484','#1a3f61','#112e4e'];
  box(x,y+3,w,h,14,base,light?wood:'#0b1c2f',3);
  box(x,y,w,h-3,14,grad(y,h,...fill),light?wood:'#071929',3);
  box(x+3,y+3,w-6,h-9,11,hot?'#ffffff26':null,hot?'white':warm?'#fff2ad':cream?'#fff9da':'#8aa6b2',hot?3:1.5);
  if(pic)icon(c,pic,text?x+h*.53:x+w/2,y+h*.47,min(h*.55,38),light?wood:milk);
  if(text)txt(text,x+w/2+(pic?h*.21:0),y+h*.484,size,light?wood:milk,'center',w-16-(pic?h*.82:0),900);
  if(!off)hit(id,x,y-(max(h,56)-h)*.5,w,max(h,56),aria||text)
 }
 function iconBtn(id,x,y,pic,aria,sz=56){btn(id,x,y,sz,sz,'','dark',pic,aria)}
 function topbar(home){
  const d=P?68:57,y=P?17:23,x=W-d-(P?18:26);
  if(home){
   iconBtn('mute',x,y,g.prefs.mute?'mute':'sound',tr('Sound','音效'),d);
   iconBtn('guide',x-d-10,y,'help',tr('How to play','玩法說明'),d);
   btn('zh',P?18:x-2*d-128,y,108,d,tr('繁中','English'),'dark','','',P?23:20)
  }else{
   iconBtn('pause',x,y,'pause',tr('Pause','暫停'),d);
   if(!P)iconBtn('mute',x-d-11,y,g.prefs.mute?'mute':'sound',tr('Sound','音效'),d)
  }
 }
 function logo(x,y,k){
  local(x,y,k,()=>{
   c.rotate(-.048);
   const en=!g.prefs.zh;
   c.save();c.shadowBlur=13;c.shadowColor='#231808b0';c.shadowOffsetY=8;
   poly([[-273,-5],[-302,-52],[-133,-53],[0,-83],[157,-56],[304,-47],[263,9],[279,61],[0,83],[-290,52]],ink,ink,11);c.restore();
   poly([[-273,-5],[-302,-52],[-133,-53],[0,-83],[157,-56],[304,-47],[263,9],[279,61],[0,83],[-290,52]],grad(-90,170,'#45708a','#143958','#162e48'),honey,3);
   for(let s of [-1,1]){
    poly([[s*243,-23],[s*253,-28],[s*262,-38],[s*262,-28],[s*271,-22],[s*261,-18],[s*257,-8],[s*252,-19]],honey)
   }
   block(tr('MAGNIFICENT','神氣十足的'),0,-34,en?55:50,460,'#fffdf1','#ffecbc',navy,5);
   block(tr('MANGALICA','曼加利察豬'),0,26,en?95:75,619,'#fff3ad','#ff9125','#091f3a',8);
   poly([[-184,67],[-212,67],[-196,85],[-213,103],[215,103],[196,83],[213,66]],'#992f1a',ink,5);
   box(-174,63,348,43,5,grad(64,40,'#df5328','#ae2d1b'),honey,2);
   txt(tr('TOKAJ    •    VIENNA','托考伊    •    維也納'),0,85,23,milk,'center',305,900);
  })
 }
 function menu(){
  topbar(true);
  const f=P?min((W-44)/492,H/1112,1.18):min(W/1280,H/720,1.06);
  logo(P?W*.5:W*.299,P?H*.169:H*.186,P?min(W/718,H/1375):min(W/1250,H/660));
  const x=P?W/2:W*.787,y=P?H-456*f-24:H*.534-228*f;
  local(x,y,f,()=>{
   frame(-246,0,492,456);
   const locked=g.breed===3&&!g.unlocked;
   function row(id,y,label,title,detail,pic){
    txt(label,0,y+12,17,'#885023','center',315,900);
    btn(id+'-',-219,y+26,59,62,'','cream','left',tr('Previous ','上一個')+label);
    btn(id+'+',160,y+26,59,62,'','cream','right',tr('Next ','下一個')+label);
    if(pic)icon(c,pic,-107,y+56,46);
    txt(title,pic?24:0,y+58,35,wood,'center',pic?205:298,900);
    txt(detail,0,y+109,20,'#60391b','center',422,700);
   }
   row('breed',22,tr('MANGALICA','曼加利察品種'),breed(g.breed),[
    tr('Balanced speed and stamina','速度與體力均衡'),tr('+15% stamina  •  Longer slide','體力 +15%  •  滑行更遠'),
    tr('−15% drain  •  Heat resistant','體力消耗 −15%  •  更耐熱'),locked?tr('Reach 450 m to unlock','跑到 450 公尺即可解鎖'):tr('+12% top speed  •  Golden trail','極速 +12%  •  金色尾跡')][g.breed],locked?'lock':'');
   box(-204,151,408,2,1,'#b78345aa');
   row('season',160,tr('SEASON','季節'),season(g.season),[
    tr('Poppy fields  •  Mild weather','罌粟花田  •  氣候宜人'),tr('+8% speed  •  High heat','極速 +8%  •  酷暑難耐'),
    tr('Extra grapes  •  25% more acorns','葡萄豐收  •  橡實增加 25%'),tr('No heat  •  60% longer slide','不會過熱  •  滑行距離 +60%')][g.season],seasons[g.season]);
   btn('start',-217,296,434,72,locked?tr('Locked','尚未解鎖'):tr('Start in Tokaj','前往托考伊'),locked?'off':'gold',locked?'lock':'go','',29);
   btn('board',-216,383,432,47,tr('Leaderboard','排行榜')+(g.best[g.season]?'   •   '+g.best[g.season]+' m':''),'blue','cup','',19);
  });
  if(!P){
   const x=W*.294,y=H-43;
   box(x-151,y-22,302,44,22,'#201607bb','#efce91',1.5);
   txt(tr('Drag Mag to turn around','拖曳旋轉，看看 Mag'),x,y,18,'#fff1ce');
  }
 }
 function meter(x,y,w,h,value,green=false){
  box(x,y,w,h,h*.48,'#9f7648','#704321');
  if(value>0){
   box(x+2,y+2,max(3,(w-4)*value),h-4,h*.45,grad(y,h,...(green?['#d2f67e','#97cc4a','#5b8921']:['#fff79f','#ffc436','#e57b12'])),green?'#4c7317':'#98410d',1.4)
  }
  if(!green)for(let i=1;i<4;i++)box(x+i*w/4,y+2,2.5,h-4,1,'#774112')
 }
 function prep(){
  topbar(false);
  const f=P?.98:min(1,W/1210),status=g.season===3?tr('WINTER COAT','冬季厚毛'):g.mud?tr('MUD SHIELD','泥浴護盾'):g.shield?tr('CELLAR COOL','酒窖降溫'):tr('NO SHIELD','尚無護盾');
  local(P?15:28,P?16:24,f,()=>{
   frame(0,0,290,223);
   box(18,19,254,42,9,'#fff8e7','#ab7749',1.4);
   icon(c,'time',40,40,27);txt(tr('TOKAJ PREP','托考伊整裝'),63,41,19,wood,'left',122,900);
   let s=Math.ceil(g.left);txt(two(floor(s/60))+':'+two(s%60),259,41,22,s<=10?'#aa2818':wood,'right',75,900);
   icon(c,'leaf',43,97,42);txt(tr('STAMINA','體力'),72,83,17,wood,'left',130);
   txt(round(g.stamina*100)+'%',254,83,17,wood,'right');
   meter(72,98,183,14,g.stamina,true);
   c.save();c.globalAlpha=g.shield?1:.53;icon(c,g.season===3?'snow':'shield',44,138,39);c.restore();
   txt(status,72,138,17,g.shield?'#164572':'#7d6242','left',180);
   icon(c,'boost',44,182,42);
   txt(tr('LAUNCH BOOST','起跑加速'),72,169,17,wood,'left',183);
   meter(72,183,182,16,g.boost);
   if(g.bark||g.zen){
    let n=0;for(const [on,pic,text] of [[g.bark,'oak',tr('+8%','+8%')],[g.zen,'heart',tr('Zen','平靜')]]){
     if(on){box(4+n*115,231,109,45,21,'#37251ee6','#fedb8d');icon(c,pic,29+n*115,254,31);txt(text,77+n*115,254,18);n++}
    }
   }
  });
  const fast=tr('Start run','立即開跑');
  btn('launch',W-(P?209:242),P?105:97,P?191:216,P?62:52,g.touch||P?fast:tr('Start run  [Enter]','開跑  [Enter]'),'gold','go','',P?23:20);
  btn('map',W-(P?209:242),P?181:164,P?191:216,P?58:48,tr(P||g.touch?'Map':'Map   [Q]','山坡地圖'),'blue','oak','',P?22:18);
  if(g.target||g.near){
   let o=g.target||g.near;
   let [u,v,ok]=world.project(o.x,.029,o.z);
   if(ok&&u>0&&u<1&&v>.1&&v<.94&&!g.task){
    c.beginPath();c.ellipse(W*u,H*v,39,11,0,0,2*PI);c.strokeStyle='#ffe787ce';c.lineWidth=3;c.stroke()
   }
  }
  if(g.noteTime>0){
   let [u,v]=world.project(g.x,1.04,g.z);
   const a=clamp(g.noteTime*4);c.save();c.globalAlpha=a;
   local(max(156,min(W-156,u*W)),max(P?272:110,v*H-(quiet?0:(1.35-g.noteTime)*39)),1,()=>{
    box(-150,-25,300,50,24,'#18311ef0','#ffee8a');icon(c,g.notice,-121,0,39);
    txt(phrase(notes[g.notice]),21,0,21,'#fff8b8','center',236,900)
   });c.restore()
  }
  const touch=g.touch||P;
  let x=W/2,y=H-(touch?68:60);
  let act=g.near?phrase(acts[g.near.type]):tr('Explore the hillside','探索山坡');
  if(g.task)act=phrase(acts[g.task.id]);
  if(!g.near&&!g.task)act=g.stamina>=.999&&g.boost>=1?tr('Ready to run!','準備開跑！'):touch?tr('Tap to walk','輕觸地面移動'):tr('Move with WASD or click','用 WASD 或點擊移動');
  const k=P?.88:1;
  if(P)y=H-252;
  local(x,y,k,()=>{
   box(-186,-30,372,60,30,'#2e210def','#ffe5a5',2.4);
   if(g.near||g.task){
    if(touch)icon(c,g.task?.id||g.near.type,-146,0,40);
    else{box(-157,-17,34,34,6,null,'#fff2be');txt('E',-140,1,21)}
   }
   txt(act,g.near||g.task?20:0,1,24,milk,'center',g.near||g.task?270:341);
   if(!P&&g.near&&!g.task)hit('use',-186,-31,372,62,act)
  });
  if(touch){
   const a=P?99:80,b=H-a-25;
   g.stick={x:a+25,y:b,r:a*.87};
   box(25,b-a,a*2,a*2,a,'#11263757','#fff4c4c7',3);
   const j=joy||{x:0,z:0};
   box(a+25+j.x*a*.6-a*.38,b+j.z*a*.6-a*.38,.76*a,.76*a,.38*a,'#ffedbeac','#fff7e7',3);
   btn('rush',W-173,H-100,149,69,tr('Sprint','衝刺'),'cream','boost','',20);
   if(P)btn('use',W-173,H-186,149,71,tr('Interact','互動'),g.near&&!g.task?'gold':'off','leaf','',22)
  }else{
   box(26,H-72,288,47,18,'#261c0fd9','#edcd90af',1.5);
   txt(tr('WASD  Move    •    Shift  Sprint','WASD 移動    •    Shift 衝刺'),170,H-48,17,milk,'center',260)
  }
 }
 function race(){
  const isRun=g.state==='run',f=P?.72:min(1,W/1230),stopped=g.state==='finish';
  const pulse=quiet?0:g.flash;
  if(!quiet&&g.speed>9&&isRun){
   const intensity=(g.speed-9)*.027;
   for(let i=0;i<22;i++){
    const a=i*2.3999,d=(1-((i*.639+t*1.51)%1)*.16);
    c.save();c.translate(W*.61,H*.464);c.scale(W*.63,H*.66);c.rotate(a);
    poly([[d,0],[d+.21,.004],[d+.28,-.004]],'rgba(255,255,235,'+intensity+')');c.restore()
   }
  }
  if(!stopped)topbar(false);
  local(P?103:144*f,96*f+16,f,()=>{
   c.rotate(-.125);
   poly([[-109,-40],[-124,-52],[118,-55],[80,8],[73,66],[-70,65],[-63,36]],'#162941',navy,11);
   poly([[-109,-40],[-124,-52],[118,-55],[80,8],[73,66],[-70,65],[-63,36]],grad(-64,145,'#16517a','#19273d','#0a1c33'),'#fed582',3);
   block(tr('STAGE 2','第二關'),-13,-57,26,162,'#fff7c0','#ffb023',navy,2);
   block(tr('VIENNA','維也納'),-7,-24,43,209,'#fffef4','#ffcd6a',navy,4);
   block(tr('STAMPEDE','大暴衝'),-1,14,37,227,'#fffef4','#ffc05d',navy,4);
   block('• '+season(g.season).toUpperCase()+' •',6,52,21,151,g.season===3?'#aff7ff':'#fffce5',g.season===2?'#ff9951':'#ffdb92',navy,2)
  });
  local(P?W*.54:W*.5,P?93:74,P?.82:1,()=>{
   const dist=floor(g.distance);
   block(dist+'',-25,0,92,239,'#fffac3','#f9a022','#69280e',6,.135);
   block('m',[48,79,115,126][min(3,String(dist).length-1)],10,58,75,'#fffac3','#f9a022','#69280e',5,.135);
   if(isRun||g.state==='slide')block(round(g.speed*3.6)+' km/h',0,72,39,217,'#ebfdff','#79cdff','#0c2846',3)
  });
  if(!isRun){
   local(W/2,H-88,P?.77:1,()=>{
    block(tr('BELLY SLIDE','肚皮滑行')+'  +'+floor(g.slideMeters)+' m',0,0,45,621,'#fffde6','#ffba39','#612009',5);
   });
  }else{
   const protectedRun=g.shield,k=P?min(.95,W/650):1;
   local(W/2,H-(P?203:121),k,()=>{
    c.save();c.transform(1,0,-.25,1,0,0);
    c.shadowColor='#ff6105';c.shadowBlur=17;
    box(-181,-21,403,42,6,'#63241a','#ffd66d',5);c.shadowBlur=0;
    box(-181,-21,403,42,6,grad(-19,39,'#230e1d','#852e20'),'#7d2513',2);
    let w=395*g.stamina;
    if(w>1){
     let a=c.createLinearGradient(-180,0,-180+w,0);
     a.addColorStop(0,'#e8331d');a.addColorStop(.76,'#ff7426');a.addColorStop(1,'#ffca36');
     box(-177,-17,w,34,4,a);
     box(-177,-17,w,34,4,grad(-17,34,'#fff6b49c','#ffe99300','#8d0c0080'));
     if(w>8)box(w-181,-16,4,32,2,'#fffaa4')
    }
    c.restore();
    block(tr('STAMINA','體力'),13,0,24,235,'#ffffff','#fff5ce','#702211',2);
    const heat=g.heat>.72&&!protectedRun;
    const pic=g.season===3?'snow':protectedRun?(g.mud?'mud':'shield'):'heat';
    const label=g.season===3?tr('WINTER COAT','冬季厚毛'):protectedRun?(g.mud?tr('MUD-COOL','泥浴降溫'):tr('CELLAR','酒窖降溫')):heat?tr('HOT!','過熱！'):tr('HEAT','熱度');
    icon(c,pic,-194,-13,77);
    block(label,-194,29,18,129,'#fff','#a0eeff',heat?'#912915':navy,2);
    if(!protectedRun)meter(-250,44,114,9,g.heat);
    const text=g.prefs.assist?(g.touch?tr('HOLD!','按住！'):tr('HOLD SPACE!','按住空白鍵！')):g.touch?tr('TAP! TAP!','連續點按！'):tr('MASH SPACE!','連按空白鍵！');
    const a=P?1.35:1;
    local(0,P?94:64,a*(1-.04*pulse),()=>{
     c.save();c.shadowColor='#ffb12f';c.shadowBlur=quiet?7:17+12*pulse;
     box(-116,-25,232,53,10,'#a95526','#ffe695',4);c.restore();
     box(-113,-25,226,45,9,grad(-25,45,'#fffef5','#eedcca'),'#8c5222',2);
     txt(text,0,-1,24,wood,'center',212,900);hit('mash',-123,-32,246,68,text)
    })
   });
  }
  if(g.noteTime>0&&g.notice){
   local(W/2,P?231:200,P?.81:1,()=>{block(phrase(notes[g.notice]),0,0,37,560,'#fffbd7','#ffa537',navy,4)})
  }
 }
 function popup(title,w,h,fn,close=true){
  const k=min((W-32)/w,(H-36)/h,P?1.24:1.03);
  local(W/2,H/2-h*k/2,k,()=>{
   frame(-w/2,0,w,h);txt(title,close?-12:0,52,32,wood,'center',w-146,900);
   if(close)iconBtn('back',w/2-86,20,'close',tr('Back','返回'),61);
   fn(w,h)
  })
 }
 function guide(){
  popup(tr('How to play','玩法說明'),640,657,()=>{
   const lines=[
    ['leaf',tr('60 s in Tokaj','托考伊的 60 秒'),tr('Walk with WASD or arrows. Shift costs stamina. Q opens the map.','用 WASD 或方向鍵走路。Shift 衝刺耗體力，Q 開啟地圖。')],
    ['acorn',tr('E to interact, or tap an item','按 E 互動，或直接點選物品'),tr('Acorns and rare truffles refill stamina. Grapes boost launch.','橡實和稀有松露能補充體力，葡萄能提升起跑速度。')],
    ['mud',tr('Beat the heat','保持涼爽'),tr('Cool off in mud or at a cellar. Winter protects you for free.','在泥地或酒窖降溫。冬季的厚毛會自動保護你。')],
    ['oak',tr('Scratch an oak and visit the sheep','蹭蹭橡樹，拜訪綿羊'),tr('Scratch for speed and extra acorns. A nap delays overheating.','蹭樹皮可提高極速並震落橡實，小睡能延緩過熱。')],
    ['boost',tr('Enter starts the run early','按 Enter 提前開跑'),tr('Tap anywhere, mash Space or alternate A and D. Ease off if hot.','點按畫面、連按空白鍵或交替按 A、D。過熱時放慢節奏。')],
    ['cup',tr('Slide past your best flag','滑過自己的紀錄旗'),tr('Finish at 450 m to unlock Black. Save your initials after the run.','抵達 450 公尺解鎖黑毛豬。完賽後可輸入縮寫並儲存。')]];
   lines.forEach(([pic,a,b],i)=>{
    let y=107+i*75;icon(c,pic,-262,y+11,47);
    txt(a,-220,y,22,wood,'left',489,900);txt(b,-220,y+27,17,'#60411e','left',492,600);
   });
   txt(tr('Accessibility','輔助功能'),0,551,17,wood);
   toggles(562,560)
  })
 }
 function toggles(y,width){
  btn('assist',-width/2,y,width/2-6,54,(tr('Hold to run','按住奔跑'))+'  '+(g.prefs.assist?tr('ON','開'):tr('OFF','關')),g.prefs.assist?'gold':'blue','','',18);
  btn('reduce',6,y,width/2-6,54,tr('Reduce motion','減少動態')+'  '+(g.prefs.reduce?tr('ON','開'):tr('OFF','關')),g.prefs.reduce?'gold':'blue','','',18)
 }
 function paused(){
  popup(tr('Paused','已暫停'),487,491,()=>{
   btn('back',-205,95,410,66,tr('Resume','繼續遊戲'),'gold','go','',26);
   btn('guide',-205,178,410,54,tr('How to play','玩法說明'),'blue','help');
   btn('zh',-205,247,199,57,tr('繁體中文','English'));
   btn('mute',6,247,199,57,g.prefs.mute?tr('Sound off','音效關閉'):tr('Sound on','音效開啟'),'blue',g.prefs.mute?'mute':'sound');
   toggles(321,410);
   btn('home',-205,396,410,54,tr('Return to title','回主畫面'),'cream')
  },false)
 }
 function map(){
  popup(tr('Tokaj hillside','托考伊山坡'),902,563,()=>{
   box(-423,89,846,388,14,grad(89,388,'#8c9959','#afbb71','#889051'),'#72572f',3);
   c.save();c.globalAlpha=.42;c.strokeStyle='#eed9a4';c.lineWidth=31;
   c.beginPath();c.moveTo(-407,261);c.bezierCurveTo(-155,216,206,377,407,245);c.stroke();c.restore();
   const X=x=>x*58.2,Y=z=>282+z*51.5;
   world.field().items.forEach((a,i)=>{
    if(!sim.eligible(a))return;
    const x=X(a.x),y=Y(a.z),sz=['oak','sheep','mud','cellar'].includes(a.type)?46:34;
    box(x-sz*.58,y-sz*.58,sz*1.16,sz*1.16,sz*.58,'#ffefc3c9','#794822',1.5);
    icon(c,a.type,x,y,sz);hit('go:'+i,x-22,y-22,44,44,phrase(acts[a.type]))
   });
   local(X(g.x),Y(g.z),1,()=>{c.rotate(-g.yaw);poly([[21,0],[-16,15],[-9,0],[-16,-15]],'#106de8',milk,3)});
   txt(tr('Choose an activity. Mag will walk there.','點選活動，Mag 會自己走過去。'),0,511,24,wood,'center',795)
  })
 }
 function board(){
  popup(tr('Leaderboard','排行榜'),730,666,()=>{
   for(let i=-1;i<4;i++){
    btn('tab'+i,-333+(i+1)*135,92,126,58,i===-1?tr('All time','總排名'):season(i),g.tab===i?'gold':'blue','','',18)
   }
   const names=['#',tr('Name','名字'),tr('Distance','距離'),tr('Breed','品種'),tr('Season','季節'),tr('Prep','整裝稱號')];
   const cols=[-308,-242,-139,-3,120,252],widths=[45,70,120,144,98,151];
   names.forEach((s,i)=>txt(s,cols[i],176,17,'#785125','center',widths[i]));
   const rs=sim.board(g.tab);
   if(!rs.length){
    icon(c,'cup',0,331,105);
    txt(tr('Your first record awaits','準備寫下第一筆紀錄'),0,429,25,wood);
    txt(tr('Save a run at the finish to appear here.','跑完後儲存成績，就能登上排行榜。'),0,469,19,wood)
   }
   rs.forEach((r,i)=>{
    let y=214+i*40;
    box(-333,y-18,666,37,8,r.timestamp===g.rec?.timestamp?'#f6bc4f':i%2?'#ffe9bb':'#fff6dd');
    [i+1,r.initials,r.distanceMeters+' m',breed(sim.breeds.indexOf(r.breed)),season(sim.seasons.indexOf(r.season)),tag(sim.tags.indexOf(r.prepTag))].forEach((s,j)=>txt(s,cols[j],y,j===2?21:16,wood,'center',widths[j],j===2?900:700));
   });
   txt(g.persistent?tr('Top 10 on this device','此裝置上的前十名'):tr('Storage unavailable • session scores only','無法使用本機儲存，僅保留本次成績'),0,624,17,wood)
  })
 }
 function result(){
  popup(g.newLegend?tr('Black unlocked!','解鎖黑毛豬！'):g.record?tr('Season best!','本季新紀錄！'):tr('What a run!','跑得真好！'),520,592,()=>{
   block(floor(g.distance)+' m',0,126,75,404,'#fff9bd','#ff9920','#672800',5);
   txt(breed(g.breed)+'   •   '+season(g.season)+'   •   '+tag(g.tag),0,191,21,wood,'center',443,900);
   txt(tr('Belly slide','肚皮滑行')+'  +'+floor(g.slideMeters)+' m      '+tr('Best','最佳')+'  '+g.best[g.season]+' m',0,229,20,wood);
   box(-207,254,414,2,1,'#d3a367');
   txt(g.signed?(g.persistent?tr('Score saved','成績已儲存'):tr('Saved for this session','已儲存於本次遊戲')):tr('Enter initials to save your run','輸入英文縮寫，儲存本次成績'),0,282,19,wood);
   box(-211,307,144,58,12,'#fffaeb','#91653a',2);
   txt(g.initials||'___',-139,338,28,wood,'center',132,900);
   if(!g.signed)hit('initials',-211,307,144,58,tr('Your initials','英文縮寫'));
   if(!g.signed)btn('save',-54,307,265,57,tr('Save score','儲存成績'),'blue','cup');
   else btn('board',-54,307,265,57,tr('Leaderboard','排行榜'),'blue','cup');
   btn('start',-211,391,422,67,tr('Run again','再跑一次'),'gold','go','',25);
   btn('home',-211,477,422,54,tr('Change breed or season','更換品種或季節'),'cream');
   txt(g.unlocked?tr('All four breeds unlocked','四個品種已全部解鎖'):tr('Unlock Black at 450 m','跑到 450 公尺即可解鎖黑毛豬'),0,554,16,'#805531')
  },false)
 }
 function draw(){
  const w=c.canvas.width,h=c.canvas.height,ratio=w/h;
  P=ratio<1.16;H=P?max(920,640/ratio):max(720,1152/ratio);W=H*ratio;scale=h/H;
  c.setTransform(scale,0,0,scale,0,0);c.lineJoin='round';c.lineCap='round';c.clearRect(0,0,W,H);
  t=g.time;quiet=g.prefs.reduce;active=!g.panel;hits=[];
  if(g.state==='menu')menu();else if(g.state==='prep')prep();else if(g.state!=='result')race();
  if(g.panel||g.state==='result'){
   active=true;hits=[];c.fillStyle='#09151eb0';c.fillRect(0,0,W,H);
   if(g.panel==='pause')paused();else if(g.panel==='map')map();else if(g.panel==='guide')guide();else if(g.panel==='board')board();else result()
  }
  return {hits,W,H}
 }
 return {draw,hover(id){pointer=id},focus(id){focus=id},stick(vec){joy=vec},description(){return g.state==='prep'?(g.near?phrase(acts[g.near.type]):'')+' '+round(g.stamina*100)+'%':g.state==='result'?floor(g.distance)+' m':g.panel||g.state}};
};
})();
