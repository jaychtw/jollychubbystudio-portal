/* Campaign model. An order counts until the instant the counter line empties.
   The last part of the approach lets even a late legal order seat its shields. */
(function(host){
'use strict';
const roads=[[[2],[3],[4]],[[1],[4],[2]],[[3],[1],[2,4]],[[4],[3,2],[1,4]],[[2,3],[4,1],[2,4,3]]];
const windows=[3.5,2.5,2,1.6,1.3];
class Campaign{
 constructor(emit=()=>{}){
  this.emit=emit;
  this.s={phase:'menu',level:1,wave:1,t:0,dt:0,elapsed:0,orderAge:10,speed:0,distance:0,shift:0,stance:1,threat:0,feint:false,progress:0,unlocked:1,reduce:false,assist:false,paused:false,locked:false,losses:0,hits:0};
 }
 phase(p){
  const s=this.s;s.phase=p;s.elapsed=0;s.locked=false;
  if(p!=='march')s.speed=0;
  if(p==='threat'){
   const order=roads[s.level-1][s.wave-1];
   s.feint=s.shift<order.length-1;s.threat=order[s.shift];
   s.unlocked=Math.max(s.unlocked,s.threat);
   s.window=(s.feint?1.42-s.level*.106:windows[s.level-1])*(s.assist?1.55:1);
   s.progress=0;s.left=1;s.follow=0;
  }
  if(p==='march'||p==='end'){
   s.shift=0;s.progress=0;s.threat=0;s.feint=false;s.speed=p==='march'?1.55:0;
  }
  this.emit(p,s);
 }
 start(level=1){
  Object.assign(this.s,{level,losses:0,hits:0,unlocked:level===1?1:4,paused:false});
  this.restart();
 }
 restart(){
  Object.assign(this.s,{distance:0,wave:1,stance:1,orderAge:10,paused:false});
  this.phase('march');
 }
 order(n){
  let s=this.s;
  if(s.paused||s.locked||!['march','threat'].includes(s.phase)||!Number.isInteger(n)||n<1||n>s.unlocked)return false;
  if(s.stance!==n){s.stance=n;s.orderAge=0;this.emit('order',s);}
  return true;
 }
 step(dt){
  const s=this.s;
  if(s.paused||s.phase==='menu')return;
  s.dt=dt;s.t+=dt;s.elapsed+=dt;s.orderAge+=dt;
  const e=s.elapsed;
  if(s.phase==='march'){
   s.distance=5.27+(s.wave-1)*6.17-1.55*Math.max(0,3.4-e);
   if(e>=3.4)this.phase('threat');
  }else if(s.phase==='threat'){
   s.left=Math.max(0,1-e/s.window);
   if(s.feint){
    s.progress=1-s.left;
    if(!s.left){s.shift++;this.phase('threat');}
   }else{
    if(!s.locked&&!s.left){s.locked=true;s.follow=Math.max(.17,.69-s.orderAge);this.emit('commit',s);}
    const u=1-s.left;
    s.progress=s.locked?.90+.10*Math.min(1,(e-s.window)/s.follow):.90*(s.level===1&&!s.reduce?u-.09*Math.sin(2*Math.PI*u):u);
    if(s.progress>=1){const win=s.stance===s.threat;if(win)s.hits++;else s.losses++;this.phase(win?'impact':'rout');}
   }
  }else if(s.phase==='impact'){
   const amt=Math.min(1,Math.max(0,(e-.54)/1.1));
   s.speed=1.63636*amt;s.distance=5.27+(s.wave-1)*6.17+.9*amt*amt;
   if(e>=1.65){
    if(s.wave<3){s.wave++;this.phase('march')}
    else if(s.level===5)this.phase('end');
    else{s.level++;this.restart()}
   }
  }else if(s.phase==='rout'&&e>=1.55)this.restart();
 }
}
host.Legion={Campaign,roads,windows};
})(globalThis);
