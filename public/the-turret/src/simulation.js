/* World space is expressed in the field of view of the four instrument plates.
   Projection and collision share the same apparent pose and depth. */
const Turret=(()=>{
'use strict';
const W=1672,H=941,TAU=Math.PI*2,{sin,cos,max,min,abs,pow,hypot}=Math;
const clamp=(v,l=0,h=1)=>max(l,min(v,h)),smooth=x=>x*x*(3-2*x);
const configs=[
 ['land','Castle Battlement','城堡垛口',[[835,535]],410,4000,'bolt','spring','#ff871f',74,[18,35],['tower','ram','guard','tower','ram','guard','guard'],12.8],
 ['air','B-17 Belly Turret','B-17 機腹砲塔',[[602,598],[1070,598]],95,9500,'tracers','rattle','#ffa83b',49,[14,30],['bf','fw','bf','bf','fw','bf'],8.35],
 ['sea','Phalanx CIWS','方陣快砲',[[836,841]],27,12500,'stream','hum','#ffdf9a',45,[8,35],['rib','skiff','rib','skiff','rib','skiff'],7.8],
 ['space','Space Outpost','太空前哨站',[[303,222],[1368,222],[303,708],[1368,708]],165,41000,'plasma','pulse','#44ceff',62,[12,28],['fighter','drone','fighter','drone','fighter','drone','fighter','fighter'],7.25]
].map(([name,en,zh,origins,fireRateMs,projectileSpeed,projectileStyle,shakeProfile,reflectionColor,blurPulseMs,hapticMs,kinds,seconds],postId)=>({
 name,postId,title:[en,zh],emitters:origins.map(([x,y])=>({x:x/W,y:y/H})),fireRateMs,projectileSpeed,projectileStyle,shakeProfile,reflectionColor,blurPulseMs,hapticMs,kinds,seconds,audioSynthPreset:name,
 themePalette:['#ffdf91','#fff2cd','#73ff9b','#79f4ff'][postId]
}));
const windows=[
'M315 0H1380L1425 140 1436 246 1418 554 1378 576 1385 655H1307L1316 587 1267 555H1110L1101 564 1109 630 996 615 990 600 873 593 869 535 802 535 797 592 746 595 746 457 728 434 660 434 642 469 650 617 578 629 575 555 422 549 361 582 377 641 304 643 309 547 279 546 252 88Z',
'M492 172Q823 303 1172 172 Q1200 165 1250 239 Q1365 412 1300 670 L1278 663Q1258 605 1236 658L1220 666 1218 676 1088 594 Q1065 581 1062 606 Q1060 615 1073 627 L1187 719 1180 738 1200 816 1181 825 Q841 681 492 825L474 815 492 749 481 722 602 619Q620 594 590 590L454 675 431 657Q407 598 390 659L372 668Q275 400 470 186Z M79 477Q59 453 85 320Q132 137 274 24Q300 8 318 30L418 117Q435 133 406 160Q305 280 281 445Q277 471 252 474Z M1593 477Q1613 453 1587 320Q1540 137 1398 24Q1372 8 1354 30L1254 117Q1237 133 1266 160Q1367 280 1391 445Q1395 471 1420 474Z M563 119 Q753 -6 1109 119 Q831 249 563 119Z M539 882Q803 740 1131 880L1053 941H620Z',
'M195 104 H1476Q1490 104 1490 119V822Q1490 838 1475 838H196Q181 838 181 822V119Q181 104 195 104Z',
'M630 270H740L756 280H917L932 270H1043Q1063 270 1074 284L1200 430Q1216 450 1208 469L1114 745Q1107 767 1087 767H1000L971 746H703L670 767H583Q560 767 556 745L463 466Q455 446 471 429L598 284Q609 270 630 270Z M0 210L84 212 115 187 193 213 265 246Q319 256 309 201L225 153 160 134 95 38 32 0H280L532 223Q550 236 528 260L408 393Q397 405 377 399L0 295Z M1672 210L1588 212 1557 187 1479 213 1407 246Q1353 256 1363 201L1447 153 1512 134 1577 38 1640 0H1392L1140 223Q1122 236 1144 260L1264 393Q1275 405 1295 399L1672 295Z M0 425L370 470Q390 473 399 495L478 733Q487 773 449 790L90 906 181 796 286 746Q338 714 286 693L205 717 142 748 52 733 0 746Z M1672 425L1302 470Q1282 473 1273 495L1194 733Q1185 773 1223 790L1582 906 1491 796 1386 746Q1334 714 1386 693L1467 717 1530 748 1620 733 1672 746Z M441 0H1231L1065 195Q1058 205 1032 205H644Q617 205 604 193Z'
];
const laneOrder=[[.60,.79,.48,.77,.32,.55,.37],[.704,.48,.571,.32,.46,.186],[.73,.48,.24,.87,.36,.10],[.68,.29,.60,.48,.52,.84,.24,.11]];
function pose(e,id,t){
 const p=clamp(e.p),i=e.i,k=e.kind,s=e.seed,d=e.side;
 let x,y,z=0,roll=0,pitch=0,yaw=0,rw,rh,base=0;
 if(id===0){
   const u=p/(2.35-1.35*p),tower=k==='tower',guard=k==='guard';
   const l=[-.82,.04,.84,.59,-.50,-.18,.56][i];
   x=840+l*(282+253*u)+sin(p*4.8+s)*24;
   base=352+332*u;
   z=(.17+u)*(tower?346:guard?102:170);
   y=base-z*.48;
   yaw=-(guard?.19:tower?.32:.46)*(l>=0?1:-1)+sin(p*4.8+s)*.054;
   pitch=.11+.21*u;
   rw=z*(tower?.34:guard?.83:.82);rh=z*(k==="ram"?.68:.56);
 }else if(id===1){
   const u=p/(2.7-1.7*p),exit=smooth(clamp((p-.72)/.28));
   const l=[-.035,-.62,.60,-.35,.36,.17][i];
   x=832+l*(400+556*u)+sin(5.8*p+s)*99+d*exit*920;
   y=446+sin(s+4.25*p)*(87+60*u)+[18,43,-41,-101,86,-45][i]+exit*(i%3===1?262:-157);
   z=76+596*u;
   yaw=-l*.36+.25*cos(5.8*p+s)+d*exit*1.31;
   roll=.54*sin(s+6.5*p)-d*exit*.87;
   pitch=.21+.09*cos(s+5*p)-.27*exit;
   rw=z*.57;rh=z*.16;
 }else if(id===2){
   const u=p/(1.68-.68*p),phase=p*2.6+s;
   // Different crossing times make both wakes and hulls readable at a distance.
   x=836+d*((p-[.675,.31,.51,.705,.21,.46][i])*(i%2?1600:1910)+sin(phase*2)*68);
   base=310+u*443+sin(t*5+i)*3*u;
   z=75+480*u;
   y=base-z*.086;
   yaw=d*(1.03+cos(phase*2)*.18);
   pitch=.08+.17*u+.033*sin(t*4+i);
   roll=d*(.044*sin(t*4.7+s)-.049);
   rw=z*.54;rh=z*.18;
 }else{
   const u=p/(2.7-1.7*p),exit=smooth(clamp((p-.73)/.27)),a=[.8,-2.01,3.07,-.46,1.63,-2.62,-1.11,2.4][i]+.48*sin(4*p+s);
   const r=65+333*u+exit*760;
   x=836+cos(a)*r*1.58+sin(s+6*p)*77;
   y=479+sin(a)*r*.79+cos(s+6*p)*61;
   z=(k==='fighter'?94:67)+(k==='fighter'?495:330)*u;
   yaw=cos(a)*(.23+exit*.94);
   pitch=.26+sin(a)*.14+exit*sin(a)*.7;
   roll=sin(p*7+s)*.57+(k==='drone'?.36*sin(t*3+i):0)+exit*d;
   rw=z*.58;rh=z*(k==='drone'?.29:.24);
 }
 e.x=x;e.y=y;e.z=z;e.roll=roll;e.pitch=pitch;e.yaw=yaw;e.base=base;
 e.w=max(20,rw);e.h=max(18,rh); e.lift=id===2?z*.086:0;
}
function inside(e,x,y,mag=1){
 const u=x-e.x,v=y-e.y,a=cos(e.roll),b=sin(e.roll);
 const dx=abs((u*a-v*b)/(e.w*mag)),dy=abs((u*b+v*a)/(e.h*mag));
 if(dx**3+dy**3<=1.08)return true;
 if(e.kind!=='bf'&&e.kind!=='fw')return false;
 // Include the projected fin without inventing extra area under the wings.
 const sx=(u*a-v*b)/e.z,sy=-(u*b+v*a)/e.z;
 return ((sx+.39*sin(e.yaw))/.216)**2+((sy-.095*cos(e.pitch)-.39*sin(e.pitch)*cos(e.yaw))/.14)**2<1.12*mag*mag;
}
// The escapement is keyed to the last discharge. Reading it never advances
// simulation time. Pausing freezes it and releasing the button finishes one cycle.
function windlassFrame(g){
 const frame=Math.round(24000*g.kick/g.cfg.fireRateMs);
 return frame>=24?0:frame;
}
function pool(n,init=()=>({active:false})){return Array.from({length:n},init)}
class Game {
 constructor(emit=()=>{},visible=()=>true){
   this.emit=emit;this.visible=visible;this.shots=pool(30);this.enemies=pool(8,(_,i)=>({i}));this.aim={x:836,y:470};this.cursor={...this.aim};
   this.score=0;this.id=-1;
 }
 start(id){
   this.id=id;this.cfg=configs[id];this.clock=0;this.held=false;this.fireClock=0;this.hitPulse=0;this.impulse=0;this.hitStop=0;this.trauma=0;this.shock=10;this.kick=10;this.blur=10;this.lock=null;
   this.cursor.x=836;this.cursor.y=470;this.serial=0;
   this.shots.forEach(s=>s.active=false);
   this.enemies.forEach(e=>{ e.active=e.i<this.cfg.kinds.length;e.life=0;if(e.active)this.spawn(e,laneOrder[id][e.i],true) });
   this.track();
 }
 spawn(e,p,first=false){
   const i=e.i,kind=this.cfg.kinds[i];e.kind=kind;e.p=p;e.life++;e.pending=false;e.sideHit=1;e.dead=0;e.active=true;
   e.side=(i%2?1:-1)*(e.life%2?1:-1);
   e.seed=(first?[.55,2.7,.46,4.09,5.3,1.92,4.3,2.2][i]:Math.random()*TAU);
   e.duration=this.cfg.seconds*(.92+.19*Math.random())*(kind==='guard'?.91:1);
   pose(e,this.id,this.clock);
 }
 target(x,y,mag=1){
   let best=null;
   for(const e of this.enemies)if(e.active&&!e.dead&&!e.pending&&(!best||e.p>best.p)&&inside(e,x,y,mag)&&this.visible(x,y))best=e;
   return best;
 }
 track(){
   const c=this.cursor,a=this.aim;
   if(this.id===2){
     const e=this.lock;
     this.lock=e?.active&&this.visible(e.x,e.y)&&!e.dead&&!e.pending&&inside(e,c.x,c.y,1.38)?e:this.target(c.x,c.y,1.23);
   }
   if(this.lock&&!this.visible(this.lock.x,this.lock.y))this.lock=null;
   a.x=this.lock?.x??c.x;a.y=this.lock?.y??c.y;
 }
 point(x,y){this.cursor.x=clamp(x,3,W-3);this.cursor.y=clamp(y,3,H-3);this.track()}
 trigger(on){
   this.held=on;
   if(on&&this.fireClock<=0)this.fire();
 }
 fire(){
   const c=this.cfg,id=this.id,q=this.shots.find(v=>!v.active);
   if(!q)return;
   const a=this.aim,e=this.target(a.x,a.y);if(e)e.pending=true;
   const m=c.emitters[0],dist=hypot(a.x-m.x*W,a.y-m.y*H);
   q.active=true;q.age=0;q.x=a.x;q.y=a.y;q.tx=a.x;q.ty=a.y;q.serial=++this.serial;
   q.enemy=e;q.life=e?.life;q.dx=e?a.x-e.x:0;q.dy=e?a.y-e.y:0;
   q.travel=id===3?.012:clamp(dist/c.projectileSpeed,id===0?.11:.037,id===0?.23:.107);
   q.struck=false;q.angle=Math.random()*TAU;
   this.fireClock=max(-.045,this.fireClock)+c.fireRateMs*.001;
   this.kick=0;if(this.blur>.135)this.blur=0;
   this.trauma=min(1,this.trauma+[1,.58,.29,.73][id]);this.emit('fire',q);
 }
 impact(q){
   let e=q.enemy;
   if(!e)e=this.target(q.x,q.y);
   q.struck=true;
   if(!e||!e.active||e.dead||q.enemy&&e.life!==q.life){this.emit('miss',q);return}
   e.pending=false;e.dead=.0001;e.deathX=e.x;e.deathY=e.y;e.sideHit=q.x>e.x?1:-1;
   this.score++;this.hitPulse=.17;this.shock=0;this.impulse=.34+.66*clamp(e.p);
   if(e.p>.61)this.hitStop=.033;
   this.emit('hit',e);
 }
 step(dt){
   this.clock+=dt;
   this.kick+=dt;this.shock+=dt;this.blur+=dt;this.hitPulse=max(0,this.hitPulse-dt);
   this.trauma=max(0,this.trauma-dt*[2.6,4,6.4,4.2][this.id]);
   const move=max(0,dt-this.hitStop);this.hitStop=max(0,this.hitStop-dt);
   for(const e of this.enemies){
     if(!e.active)continue;
     if(e.dead){
       e.dead+=move;
       if(e.dead>[1.03,1.15,.85,.78][this.id])this.respawn(e);
       continue;
     }
     e.p+=move/e.duration;
     if(e.p>=1&&!e.pending){this.emit('fly',e);this.respawn(e);continue}
     pose(e,this.id,this.clock);
   }
   for(const q of this.shots)if(q.active){
     q.age+=dt;
     if(!q.struck){
       if(q.enemy){q.tx=q.enemy.x+q.dx;q.ty=q.enemy.y+q.dy}
       if(q.age>=q.travel)this.impact(q);
     }
     if(q.age>q.travel+[.082,.049,.037,.073][this.id])q.active=false;
   }
   this.track();this.fireClock-=dt;
   if(this.held){let n=0;while(this.fireClock<=0&&++n<=3)this.fire()}
   else this.fireClock=max(0,this.fireClock);
 }
 respawn(e){
   // A cleared lane refills faster if the player has just swept the field.
   let n=0;for(const o of this.enemies)if(o.active&&!o.dead&&o.p<.87)n++;
   this.spawn(e,Math.random()*.045+(n<3?.12:0));
 }
}
return {W,H,TAU,configs,windows,Game,pose,clamp,pool,windlassFrame};
})();
