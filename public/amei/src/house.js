// Positions are in tabletop units. z measures height above the floor, increasing upward.
(() => {
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), approach=(x,target,step)=>x+clamp(target-x,-step,step);
const PI=Math.PI, TAU=PI*2;
const labels={
 pa:['Talk to Pa','跟阿爸說話'],clothes:['The blue blouse','藍衫'],cord:['Slide down','溜下去'],cooker:['Listen','聽一聽'],
 rice:['Gather the rice','收起米粒'],next:['To the sewing table','去裁縫桌'],needle:['The sewing machine','裁縫車'],
 thread:['Take the red thread','取紅線'],desk:['To the sitting room','去客廳'],photo:['Look at the portrait','看照片'],
 post:['Read the letters','讀信'],call:['Listen','聽電話'],view:['Look out','看風景'],board:['Ride the line','搭上曬衣繩'],
 home:['Up to the attic','爬回閣樓'],back:['Give Pa the rice','把米交給阿爸'],mend:['Mend the hem','縫裙襬'],tap:['Knock','敲一敲'],
 lower:['Lower the chopstick','放下筷子'],climb:['Climb the thread','攀上棉線'],lift:['Untie the loop','解開繩結']
};
const goals=[
 [['Talk to Pa','跟阿爸說話'],['Find the cord by the window','去窗邊找繩子']],
 [['Reach the tea tin','爬上茶葉罐'],['Take the rice from the saucer','拿小碟子裡的米'],['Go to the sewing table','往右去裁縫桌']],
 [['Climb the cotton thread','沿棉線爬上去'],['Reach the red spool','爬上紅線軸'],['Go to the sitting room','往右去客廳']],
 [['Look closely at the portrait','仔細看全家福'],['Find the letters','找出兒子們的信'],['Follow the ringing','找出電話鈴聲的方向']],
 [['Climb onto the little swing','站上小鞦韆'],['Ride the clothesline','搭曬衣繩過去'],['Climb home','回閣樓']],
 [['Bring Pa his rice','把米帶回去給阿爸'],['Mend the flowered hem','把花裙襬縫好'],['Knock three times on the post','在木柱上敲三下']]
];
const hints=[
 [['Walk up to Pa and use the hand button or E.','走到阿爸身邊，按手掌或 E。'],['Jump over the boxes. Follow the floor to the right.','跳上盒子，往右走到窗邊。']],
 [['Keep walking into the matchbox to push it up to the tin. Jump onto the box first.','往右頂住火柴盒，把它推到茶葉罐旁。先跳上火柴盒。'],['Cross the chopstick and jump up to the little dish.','走過筷子，跳到小碟子旁。'],['Drop down to the right and follow the tabletop.','往右跳下，沿桌面走到底。']],
 [['At the hanging thread, press E or tap the hand to climb. Jump to get off early.','在垂線旁按 E 或手掌爬上去。跳躍可以提早離開。'],['From the brass thimble, jump across the tins to the spool. The thread lets you try again.','從頂針跳上鐵盒，再跳到紅線軸。掉下來可以沿線重爬。'],['Walk off the spool to the right.','從線軸右邊跳下去。']],
 [['Stand in front of the photograph on the left.','走到左邊的照片前。'],['Jump onto the bundle of airmail letters.','跳上一疊航空信。'],['Get up beside the receiver. The letters are a step.','踩著信件跳到聽筒旁。']],
 [['Use the wooden step. Jump onto the hanging seat.','先跳上木盒，再跳上懸著的木板。'],['Use the hand or E aboard the swing.','站在鞦韆上，按手掌或 E。'],['Follow the cord by the curtain up to the attic.','沿著窗簾邊的線爬回閣樓。']],
 [['Head left over the boxes to Pa.','越過盒子往左走，去找阿爸。'],['Go left to the peony curtain.','到左邊的牡丹花布旁。'],['Walk to the wooden post to the right of Pa and tap it three times.','走到阿爸右邊的木柱旁，敲三下。']]
];
class House {
 constructor(r=0,checkpoint){this.time=0;this.events=[];this.enter(r,checkpoint)}
 emit(name,data){this.events.push([name,data])}
 fx(name){this.emit('fx',name)}
 enter(r,checkpoint) {
  this.r=r;this.stage=0;this.taps=0;this.optional={};this.timeIn=0;this.busy=0;this.timers=[];this.target=null;
  this.ride=0;this.boarded=false;this.bridge=0;this.still=0;this.hintTime=0;this.climb=null;this.mantle=null;this.softJump=0;
  this.world=[2360,2980,3000,2870,2690,2360][r];this.loft=r===0||r===5;this.height=this.loft?212:114;
  this.groundY=[622,615,614,638,615,622][r];
  this.cam=0;this.bg=HouseStory.rooms[r][0];this.goalX=0;
  this.blocks=[];this.rope=null;this.box=null;
  const add=(type,x,w,h,z=0,extra={})=>{
   let b={type,x,w,h,z,top:z+h,solid:true,...extra};this.blocks.push(b);return b
  };
  if(this.loft) {
   add('match',1270,252,104);add('peony',1523,356,194);
  }else if(r===1){
   add('books',478,236,92);
   this.box=add('match',970,184,85,0,{push:true});
   add('tea',1540,219,190);
   this.bridgeBlock=add('chopstick',1750,416,21,169,{solid:false,hidden:true});
   add('peony',2158,288,176);add('books',2160,282,85,176);
  }else if(r===2){
   add('match',670,201,72);
   add('thimble',1175,185,210);
   this.rope={x:1140,to:1260,z:210};
   add('peony',1454,260,156);add('books',1458,256,115,156);
   add('books',1820,220,92);add('spool',1840,177,242,92);
  }else if(r===3){
   add('books',683,192,80);
   add('letters',1120,292,90);
   add('letters',1780,254,89);
   add('tea',2034,210,175);add('letters',2244,299,88);add('peony',2245,292,171,88);
  }else if(r===4){
   add('match',546,214,93);
   this.seat=add('chopstick',817,237,25,148,{solid:false});
   add('books',2095,209,92);add('peony',2304,280,177);
   this.rope={x:2400,z:550,to:2400};
  }
  const x=[614,140,128,165,185,2150][r];
  this.p={x,z:0,v:0,vz:0,face:this.loft?-1:1,phase:0,land:0,air:0,walk:0,reach:0,look:0,duck:0,grounded:true,grace:.1,hold:0,vy:0};
  if(checkpoint){
   this.stage=checkpoint.stage;this.taps=checkpoint.taps;this.optional=checkpoint.optional||{};
   if(this.box)this.box.x=checkpoint.box;
   if(r===1&&this.stage>=1){this.bridge=1;this.bridgeBlock.hidden=false}
   if(r===4&&this.stage>=2){this.ride=1;this.moveSeat(1)}
   Object.assign(this.p,checkpoint.place);
  }
  this.cam=this.p.x;this.updateFocus();
 }
 save(){
  const {x,z,face}=this.p;
  return {r:this.r,stage:this.stage,taps:this.taps,optional:this.optional,box:this.box?.x,place:{x,z,face}}
 }
 later(sec,fn){this.timers.push({t:sec,fn})}
 knockSequence(sound,delta=.39) {for(let i=0;i<3;i++)this.later(.02+i*delta,()=>{this.fx(sound);this.emit('pulse',sound)})}
 goal(){return goals[this.r][this.stage]}
 hint(){return hints[this.r][this.stage]}
 targets(){
  let s=this.stage,r=this.r,ls=[];
  const t=(name,x,z=0,margin=104,extra=false)=>ls.push({name,x,z,margin,extra,label:labels[name]});
  if(r===0){
   if(!s)t('pa',480,0,330);else t('cord',2202,0,135);
   if(!this.optional.clothes)t('clothes',936,0,105,true);
  }else if(r===1){
   if(!s)t('lower',1690,190,123);else if(s===1)t('rice',2330,261,125);else t('next',2854,0,120);
   if(!this.optional.cooker)t('cooker',284,0,91,true);
  }else if(r===2){
   if(!s)t('climb',1140,0,128);else if(s===1)t('thread',1957,334,127);else t('desk',2860,0,134);
   if(s===1)t('climb',1140,0,128,true);
   if(!this.optional.needle)t('needle',732,72,109,true);
  }else if(r===3){
   if(!s)t('photo',359,0,167);else if(s===1)t('post',1318,90,166);else t('call',2380,259,160);
  }else if(r===4){
   if(s<2)t('board',this.seat.x+118,this.seat.top,120);
   else t('home',2400,177,144);
   if(!this.optional.view)t('view',338,0,118,true);
  }else{
   if(!s)t('back',478,0,191);else if(s===1)t('mend',132,0,141);else t('tap',790,0,155)
  }
  return ls
 }
 updateFocus(){
  const p=this.p,ls=this.targets();this.goalX=ls[0].x;
  this.target=p.grounded&&!this.busy&&!this.climb&&!this.boarded?ls.find(t=>Math.abs(t.x-p.x)<=t.margin&&Math.abs(p.z-t.z)<21):null;
 }
 change(s){this.stage=s;this.still=0;this.hintTime=0;this.updateFocus();this.emit('save')}
 say(id,after){this.emit('talk',{id,after})}
 act(){
  if(this.climb||this.boarded||this.busy>0)return;
  const t=this.target,p=this.p;
  if(!t){this.hintTime=5;return}
  const id=t.name;
  p.face=p.x>t.x?-1:1;p.v=0;p.reach=.58;
  if(t.extra&&id!=='climb'){this.optional[id]=true;this.say(id);this.updateFocus();return}
  switch(id){
   case 'pa':this.say('pa',()=>{p.face=1;this.change(1)});break;
   case 'cord':
    this.busy=1.25;this.knockSequence('answer');p.look=1;
    this.later(1.21,()=>this.say(id,()=>this.emit('room',1)));break;
   case 'lower':
    this.fx('wood');this.change(1);this.busy=.82;this.bridge=.001;break;
   case 'rice':this.fx('rice');this.say(id,()=>this.change(2));break;
   case 'next':this.emit('room',2);break;
   case 'climb':case 'home':
    p.face=1;p.x=this.rope.x-17;p.grounded=false;p.vz=0;this.climb={id,start:p.z};this.fx('climb');break;
   case 'thread':this.fx('cloth');this.say(id,()=>this.change(2));break;
   case 'desk':this.emit('room',3);break;
   case 'photo':this.fx('paper');this.say(id,()=>this.change(1));break;
   case 'post':this.fx('paper');this.say(id,()=>{this.change(2);this.fx('ring');this.later(2,()=>this.fx('ring'))});break;
   case 'call':this.timers=[];this.say(id,()=>this.emit('room',4));break;
   case 'board':
    this.boarded=true;p.face=1;p.v=0;this.stage=1;this.fx('wood');break;
   case 'back':this.fx('rice');this.say(id,()=>this.change(1));break;
   case 'mend':this.emit('sew');break;
   case 'tap':{
    this.taps++;this.busy=.35;this.fx('knock');this.emit('pulse','knock');
    if(this.taps>=3){this.busy=1.55;this.later(1.32,()=>this.emit('end'))}
    else this.emit('save');break;
   }
  }
 }
 moveSeat(q){
  const b=this.seat;
  b.x=817+1004*q;b.z=148+94*q-81*Math.sin(q*PI);b.top=b.z+b.h;
 }
 jump(){if(!this.busy&&!this.boarded&&!this.mantle)this.softJump=.145}
 walk(dt,d){
  const p=this.p,S=this.height/114,wall=17*S;
  if(this.softJump>0&& (p.grace>0||this.climb)){
   this.climb=null;p.vz=626*S;p.grounded=false;p.grace=0;this.softJump=0;this.fx('jump')
  }
  this.softJump-=dt;
  if(this.mantle){
   const a=this.mantle; a.t=Math.min(1,a.t+dt/.44);
   p.x=a.x+(a.to-a.x)*a.t;p.z=a.height+((a.finish||a.height)-a.height)*a.t+42*Math.sin(PI*a.t);p.vy=-300*Math.cos(PI*a.t);
   if(a.t===1){p.grounded=true;p.grace=.1;p.land=.12;this.mantle=null;this.change(Math.max(this.stage,1))}
   return
  }
  if(this.climb){
   let dz=151*dt;
   p.z+=dz;p.phase+=TAU*dz/72;
   if(p.z>=this.rope.z){
    let exit=this.climb.id==='home';this.climb=null;
    if(exit){this.busy=2;this.emit('room',5)}
    else {p.z=this.rope.z;p.v=0;p.vz=0;p.grace=0;this.mantle={x:p.x,to:this.rope.to,t:0,height:p.z}}
   }
   return
  }
  if(this.boarded){
   this.ride=clamp(this.ride+dt/6.4,0,1);
   let q=this.ride*this.ride*(3-2*this.ride);
   this.moveSeat(q);p.x=approach(p.x,this.seat.x+118,dt*348);p.z=this.seat.top;
   if(this.ride>=1){this.boarded=false;this.change(2);this.fx('wood')}
   return
  }
  if(this.busy>0)d=0;
  let oldX=p.x,oldZ=p.z;
  let speed=this.loft?311:246;
  if(d)p.face=d;
  p.v=approach(p.v,speed*d,(p.grounded?2200:1540)*dt);
  let x=clamp(p.x+p.v*dt,42,this.world-42);
  p.push=false;
  for(let b of this.blocks){
   if(!b.solid||oldZ>=b.top-.1||oldZ+this.height<b.z)continue;
   let pad=b.push?34:wall;
   if(oldX<=b.x-pad+.01&&x>b.x-pad){
    if(b.push&&b.x<1540-b.w&&p.grounded&&d>0){
     b.x=Math.min(1540-b.w,b.x+102*dt);p.push=true;
     if(!(p.hold>0)){this.fx('push');p.hold=.33}
    }
    x=b.x-pad;p.v=0
   } else if(oldX>=b.x+b.w+wall-.01&&x<b.x+b.w+wall){
    x=b.x+b.w+wall;p.v=0
   }
  }
  // Stop at the last safe edge if the next required action is here.
  const end=[[801,2290],[1720,2395,2950],[1190,1980,2970],[486,1375,2530],[1020,1020,2490],[2320,2220,2220]][this.r][this.stage];
  if(x>end&&oldX<=end){x=end;p.v=0}
  if(this.r===4&&this.stage===2&&x<1870)x=1870;
  p.x=x;
  p.vz-=1470*S*dt;
  let z=p.z+p.vz*dt,foot=0;
  for(let b of this.blocks){
   if(b.hidden||x<b.x-10*S||x>b.x+b.w+10*S)continue;
   if(oldZ>=b.top-.01)foot=Math.max(foot,b.top);
  }
  // A missed leap between the sewing things is caught by the tensioned thread.
  if(this.r===2 && oldZ>=188 && z<188 && ((x>=1350&&x<=1470)||(x>=1704&&x<=1857))){
   this.mantle={x,to:x<1550?1280:1655,t:0,height:188,finish:x<1550?210:271};p.v=0;p.vz=0;this.fx('cloth');return
  }
  if(z<=foot&&p.vz<0){
   if(!p.grounded&&p.vz < -160){p.land=.19;this.fx('land')}
   p.z=foot;p.vz=0;p.grounded=true;p.grace=.104;
  }else{
   p.z=z;p.grounded=false;p.grace-=dt
  }
  let v=Math.abs(p.x-oldX)/dt;
  p.walk=approach(p.walk,clamp(v/(p.push?102:speed),0,1),dt*9);
  const oldPhase=p.phase;
  if(p.grounded)p.phase+=Math.abs(p.x-oldX)*TAU/(this.height*(p.push?.6:1.2));
  if(Math.floor(oldPhase/PI)!==Math.floor(p.phase/PI))this.fx('step');
  if(!p.grounded)p.vy=-p.vz/S;
  if(v>10)this.still=0;
  if(this.r===4&&!this.stage&&Math.abs(p.z-173)<1&&p.x>800)this.hintTime=0;
 }
 step(dt,d=0){
  this.time+=dt;this.timeIn+=dt;this.still+=dt;this.hintTime-=dt;
  this.busy=Math.max(0,this.busy-dt);
  let due=[];this.timers=this.timers.filter(a=>{a.t-=dt;if(a.t>0)return true;due.push(a.fn);return false});due.forEach(f=>f());
  if(this.bridge>0&&this.bridge<1){
   this.bridge=Math.min(1,this.bridge+dt*1.4);if(this.bridge===1){this.bridgeBlock.hidden=false;this.fx('wood')}
  }
  const p=this.p;
  p.hold-=dt;p.land=Math.max(0,p.land-dt);p.reach=Math.max(0,p.reach-dt);
  this.walk(dt,d);if(this.r===2&&this.stage===0&&p.grounded&&p.z>=210)this.change(1);this.updateFocus();
  p.air=approach(p.air,(p.grounded||this.climb)?0:1,dt*(p.grounded?16:11));
  p.look=approach(p.look,(this.target&&['pa','back','photo','call','view'].includes(this.target.name))||this.boarded?.8:0,dt*5);
  this.cam=approach(this.cam,p.x,dt*(Math.abs(p.x-this.cam)*6+20));
 }
 pose(){
  const p=this.p;
  return {time:this.time,phase:p.phase,speed:p.walk,vy:p.vy,air:p.air,climb:!!this.climb,push:p.push,duck:p.duck,reach:Math.sin(PI*p.reach/.58),look:p.look,land:Math.sin(PI*p.land/.19)}
 }
}
globalThis.House=House;
})();
