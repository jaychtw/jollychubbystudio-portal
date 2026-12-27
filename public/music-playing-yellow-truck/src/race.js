// Fixed-step simulation. No dependency on frame rate, audio or rendering.
(function(){
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),approach=(a,b,r)=>a+clamp(b-a,-r,r);
const data=window.fleet=[
 ['Alley Hopper','Rolling Toss','Collect bags at up to 26 km/h. Fits narrow shortcuts.',0,26.7,10.9,11.4,0.72,2.04,4.1],
 ['Scraps Sprinter','Slop Splash','Spill a slick when you boost or take a hit.',0,26.1,12.3,10.1,0.79,2.04,4.2],
 ['The Classic Yellow','Crowd Favorite','The familiar chime brings residents out 20% faster.',1,26.9,9.6,9.6,1.07,2.46,5.4],
 ['Night-Market Sweeper','Street Vacuum','Brush away slicks and clouds. Vacuum loose bags.',1,26.3,9.8,10.45,1.12,2.42,5.7],
 ['Compactor Titan','Lunch Money','Ram lighter trucks to knock half a boost loose.',2,27.4,8.3,8.0,1.68,2.82,6.35],
 ['Double-Duty Hauler','Whip-Tail','Drift to swing your trailer. Recycle bulky appliances.',2,27.7,8.1,7.8,1.59,2.8,8],
 ['The White Recycler','Convoy Slipstream','Draft yellow trucks. Recycle bulky items and aerosols.',1,26.8,9.7,9.4,1.1,2.46,5.5]
].map(([name,perk,desc,cls,top,acc,turn,mass,w,l],id)=>({name,perk,desc,cls,top,acc,turn,mass,w,l,id,max:2+cls}));
const colors=['#ffd43c','#39caf7','#ff646c','#ab87ff','#ff9c45','#52f1a2'];
const decays=['stun','blind','jam','boost','tail','crank','bump','skid','scrape','draft','alarm','spring','toss','horn','free','spin','pop'];
function kart(id,m,i){
 let d=data[id];
 let a={...d,m,idx:i,paint:colors[i],x:[-1.4,2.5,-5,4.9,.4,-3.9][i],s:[0,9,11,19,21,29][i]-2,v:0,vx:0,steer:0,nitro:1,chain:0,tempo:1,wind:0,
  picked:0,landed:0,pit:-1,waiting:0,inbound:false,merging:false,blocked:false,prevPit:-1,trip:0,next:0,launched:false,branch:false,stinky:false,
  pass:null,lap:1,done:false,time:0,best:0,lapStart:0,drift:false,granny:0,lift:0,alerted:false,cart:0,slip:false,brake:0,aiPit:-1,intent:0};
 decays.forEach(k=>a[k]=0);return a;
}
window.Race=class Race{
 constructor(road,id,m,notify=()=>{},run=0){
  this.road=road;this.now=0;this.emit=notify;this.fork=road.forks[0];this.run=run;
  let ids=[0,1,2,3,4,5].filter(v=>v!==id);
  if(id===6)ids.splice((run+1)%4,1);
  ids=[id,...ids.slice(0,2),...ids.slice(4),...ids.slice(2,4)];
  this.cars=ids.map((n,i)=>kart(n,i?((i+run)%2):m,i));this.me=this.cars[0];
  this.lines=road.pits.map(()=>[]);
  this.jobs=[];this.props=[];this.order=this.cars.slice().reverse();this.finished=[];this.events={caught:0,used:0,hit:0,short:0};this.seed=52+run*17;
  road.pits.forEach((p,i)=>{this.prop('car',p+48,i===1?-5.55:5.75);this.prop('splash',p+74,i===0?-.2:2.8)});
  for(let s of [44,145,258,364,529,662,880,1018,1150,1322,1433]){
    let side=(s%3===1?1:-1);for(let j=0;j<4;j++)this.prop('park',s+j*1.42,side*(8.03-(j%3)*.2));
  }
  for(let i=0;i<7;i++)this.prop('stool',this.fork.start+39+i*17,(i%2===0?-1:1)*1.93,0,true);
  for(let [s,x] of [[69,-4],[324,2.2],[584,-2],[676,.8],[917,-3.5],[1067,1],[1417,5]])this.prop(s===584||s===1067?'trash':'splash',s,x);
  for(let s of [117,470,822,1050,1366])this.prop('delivery',s,0);
 }
 rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 prop(kind,s,x,life=0,branch=false,owner=null){
  let a={kind,s,x,life,branch,owner,age:0,off:0,seed:this.rand()*17};this.props.push(a);return a;
 }
 pos(a){return this.road.at(a.s,a.x,a.branch)}
 msg(a,name,txt=''){this.emit({a,name,txt})}
 give(a,n){a.nitro=Math.min(a.max,a.nitro+n)}
 fire(a,free=false){
  if(a.waiting)return;
  if(!free&&(a.jam>0||a.nitro<.999||a.stun>.2)){if(!a.idx)this.msg(a,'empty',a.jam?'Exhaust jam':'Refill at a pit stop');return}
  if(!free){a.nitro=Math.max(0,a.nitro-1);if(!a.idx)this.events.used++}
  a.chain=a.boost>0||a.tail>0?Math.min(3,a.chain+1):1;
  a.boost+=free?1.45:a.m?4.1:3.15;a.tail=0;a.tempo=1.25+.25*a.chain;
  a.free=.55;
  a.wind=a.m&&a.chain===1&&!free?.36:0;
  if(!a.wind)a.v=Math.max(0,a.v)+Math.min(13,Math.max(0,42-a.v));
  if(a.id===1)this.drop(a,'splash',10);
  if(a.stinky){this.drop(a,'cloud',6);a.stinky=false}
  this.msg(a,'boost',a.chain>1?'Chain ×'+a.chain:'');
 }
 drop(a,kind,t){this.prop(kind,a.s-a.l*.58,a.x,t,a.branch,a)}
 getPit(a){
   return !a.branch&&a.x>=3.2&&a.x<=8.25?this.road.pitAt(a.s):-1
 }
 approachAt(s){
   const r=this.road;
   return r.pits.findIndex(p=>{
     const d=r.delta(p,s);
     return d>=-r.pitHalf&&d<=r.pitHalf+5*r.pitGap
   })
 }
 // Reserve space for vehicles already approaching in the right lane,
 // including those still moving too fast to start service.
 alongside(a){
   return this.cars.find(b=>b!==a&&!b.done&&!b.branch&&!b.merging&&b.x>=3.2&&
     Math.abs(this.road.delta(b.s,a.s))<this.road.pitGap)
 }
 // Process the curb from front to back, including traffic backed up
 // behind the entrance. Route distance, rather than lap, determines order.
 pitTraffic(){
   const r=this.road,lanes=this.lines.map(()=>[]);
   for(const a of this.cars){
     a.behind=false;a.lane=-1;a.approach=false;
     if(a.done||a.branch||a.x<3.2||a.merging)continue;
     const p=this.approachAt(a.s);
     if(p<0)continue;
     a.lane=p;lanes[p].push(a)
   }
   for(const [p,lane] of lanes.entries()){
     lane.sort((a,b)=>r.delta(b.s,a.s)||a.idx-b.idx);
     for(const [i,a] of lane.entries()){
       const front=lane[i-1],rear=lane[i+1];
       a.behind=!!rear&&r.delta(a.s,rear.s)<3*r.pitGap;
       a.approach=a.inbound||r.delta(r.pits[p],a.s)<=r.pitHalf||
         !!(front&&front.approach&&r.delta(front.s,a.s)<r.pitGap+2);
     }
   }
   return lanes
 }
 // Limit forward travel, never pull a merging driver backwards to create
 // an artificial gap. If two arrivals are close, let the gap open naturally.
 follow(a,front){
   const r=this.road,start=a.beforeS;
   if(!front||front.merging||a.merging||a.x<3.2||front.x<3.2)return;
   if(!front.approach&&!(front.intent&&a.intent))return;
   const space=r.delta(front.s,start)-r.pitGap;
   if(a.s-start<=space)return;
   a.s=Math.min(a.s,start+Math.max(0,space));
   a.v=Math.min(a.v,Math.max(0,front.v));
   a.blocked=true;
 }
 // Queue order belongs to the curb, independent of race rank and lap.
 // A full truck can stay parked without denying the next driver service.
 rankLine(p){
   let ahead=0;
   for(let a of this.lines[p]){
     a.waiting=ahead;
     if(a.nitro<a.max-.0001)ahead++;
   }
 }
 enter(a,p){
   if(a.pit===p)return;
   if(a.pit>=0)this.leave(a);
   a.pit=p;a.prevPit=p;a.next=0;a.trip++;a.landed=0;a.launched=false;a.granny=0;a.lift=0;
   this.lines[p].push(a);this.rankLine(p);
   this.msg(a,'pit');
 }
 leave(a){
   if(a.pit<0)return;
   const p=a.pit,line=this.lines[p],i=line.indexOf(a);
   if(i>=0)line.splice(i,1);
   a.waiting=0;this.rankLine(p);
   if(a.landed>0&&!a.launched&&!a.boost&&this.getPit(a)!==-1){
    a.launched=true;a.granny=1.85;a.lift=0;
    this.jobs.push({a,kind:'granny',p:a.prevPit,progress:0,startS:a.s-6,endS:a.s,side:9.4,seed:5});
    this.msg(a,'granny','Lift off for 0.5s • Granny!');
   }
   a.pit=-1;a.crank=0;
 }
 service(a,dt,k){
   let p=this.getPit(a),speedLimit=a.id===0?7.3:2.8;
   if(a.granny>0){
    if(!k.gas&&!a.boost)a.lift+=dt;else a.lift=0;
    a.granny=Math.max(0,a.granny-dt);
    if(a.lift>=.5&&a.granny>0&&a.v<16&&Math.abs(this.road.delta(a.s,this.road.pits[a.prevPit]))<this.road.pitHalf+8){
     a.granny=0;this.fire(a,true);this.msg(a,'granny','Good citizen! • Free boost');
    }
   }
   if(a.pit>=0&&(p!==a.pit||a.boost||a.stun>0)){
     if(a.boost&&this.lines[a.pit][0]!==a)a.merging=true;
     this.leave(a)
   }
   if(a.merging)return;
   if(p>=0&&a.pit<0&&Math.abs(a.v)<=speedLimit&&!a.boost&&!a.granny&&!a.stun){
     const line=this.lines[p],tail=line[line.length-1];
     // Joining from the side ahead of the tail cannot skip the line.
     if(!tail||this.road.delta(tail.s,a.s)>=0)this.enter(a,p);
   }
   if(a.pit>=0){
     const abort=k.steer<-.5&&k.gas,launch=k.fire&&a.nitro>=.999&&!a.jam;
     const behindFull=this.lines[p][0]!==a&&!a.waiting;
     if(abort||(!a.waiting&&(launch||k.gas&&!k.brake&&(a.v>speedLimit||behindFull)))){
       if(launch)a.launched=true;
       a.merging=abort||this.lines[p][0]!==a;
       this.leave(a);return
     }
     if(a.waiting)return;
   }
   if(k.horn&&a.horn<=0&&(a.pit<0||a.nitro<a.max-.0001)){
    a.horn=.48;
    if(a.pit>=0){a.crank=2.6;this.msg(a,'horn','Louder! +35%')}
    else this.msg(a,'horn')
   }
   if(a.pit<0||a.nitro>=a.max-.0001)return;
   let rate=(a.id===2?1.2:1)*(a.crank>0?1.35:1);
   a.next-=dt*rate;
   if(a.next<=0){
    let n=a.picked++,kind=(n%4===2)?['pink','stink','fan','can'][(Math.floor(n/4)+p+this.run)%4]:'bag';
    let s=a.s+[-1.6,2.7,-3.7,.65,4,-.1][n%6]+this.rand()*.45;
    this.jobs.push({a,p,kind,trip:a.trip,progress:0,startS:s+3.4,endS:s-1.3,side:11+this.rand()*.9,seed:n%6,rate,air:false});
    a.next+=.51;
   }
 }
 residents(dt){
   for(let j of this.jobs){
    let a=j.a;if(j.kind==='granny'){j.progress+=dt/1.85;if(!a.granny)j.progress=1;continue}
    let active=a.pit===j.p&&a.trip===j.trip;
    if(!active&&!j.air){j.progress=1;continue}
    let rate=(a.id===2?1.2:1)*(a.crank>0?1.35:1);
    const speed=j.kind==='pink'?3.55:1.47;
    j.progress+=dt*rate/(j.air?1.47:speed);
    if(j.progress>=.64&&!j.air){j.air=true;j.destS=a.s-a.l*.45;j.destX=a.x}
    if(j.progress>=1){
      if(active&&a.nitro<a.max)this.collect(a,j.kind);
      else if(!active){this.prop('bag',j.destS,j.destX,5)}
    }
   }
   this.jobs=this.jobs.filter(j=>j.progress<1);
   for(let p=0;p<this.lines.length;p++)if(this.lines[p].length)this.rankLine(p);
 }
 collect(a,type){
   if(!a.idx)this.events.caught++;
   a.landed++;a.toss=.38;
   if(type==='can'&&a.id!==6){a.pop=1.45;this.fire(a,true);this.msg(a,'pop','Aerosol • Emergency launch!');return}
   if(type==='fan'&&a.id!==5&&a.id!==6){a.jam=.8;this.msg(a,'jam','Clang! • Jammed 0.8s');return}
   let n=type==='bag'?1/3:type==='stink'?.5:1;
   if(type==='stink')a.stinky=true;
   this.give(a,n);this.msg(a,'catch',type==='stink'?'Stink cloud armed':type==='pink'?'Spring cleaning +1':n===1?'Recycled +1':'');
 }
 ai(a){
   let r=this.road,s=r.wrap(a.s),p=r.pits.findIndex(p=>{let d=r.delta(p,s);return d<r.pitHalf+80&&d> -r.pitHalf});
   let offset=(a.s-this.me.s),skill=[0,.94,.96,.98,.95,.96,.975][a.idx];
   let target=Math.sin(a.s*.016+a.idx*3.6)*3.85+Math.sin(a.s*.044+a.idx)*1.25;
   let targetV=skill*a.top+clamp(-offset*.012,-2.1,2.9);
   let brake=false,fire=false,horn=false,drift=false;
   if(a.pit>=0){
     if(a.waiting)return {brake:true};
     if(a.nitro>=1.99||a.landed>5||a.boost>0){fire=!a.boost&&a.nitro>=.999;a.intent=0;target=1}
     else {target=r.pitX;targetV=0;horn=a.crank<.6}
   }else{
     if(p<0){a.aiPit=-1;a.intent=0}
     else if(a.aiPit!==p){
       a.aiPit=p;
       a.intent=(a.nitro<1&&((a.idx+a.lap+p)%3===0||offset>24))?1:0
     }
     const line=this.lines[p],tail=line&&line[line.length-1];
     // If the tail has already gone by, drive on instead of cutting in
     // or braking to a permanent standstill ahead of the queue.
     if(a.intent&&tail&&r.delta(tail.s,s)<(a.x<3.2?r.pitGap:0))a.intent=0;
     if(a.intent&&a.blocked&&this.cars.some(o=>o!==a&&!o.done&&!o.branch&&o.pit<0&&
        !o.intent&&o.v<1&&r.delta(o.s,s)>0&&r.delta(o.s,s)<11&&Math.abs(o.x-a.x)<3))a.intent=0;
     if(a.intent&&p>=0){
       target=r.pitX;
       let left=r.delta(r.pits[p],s);
       if(tail)left=Math.min(left,r.delta(tail.s,s)-r.pitGap);
       targetV=Math.max(Math.abs(a.x-target)>2.25?8:0,Math.min(targetV,Math.sqrt(Math.max(0,left*27))));
       if(a.x<3.2){
         const other=this.alongside(a);
         if(other&&other.v>4)targetV=Math.min(targetV,Math.max(6,other.v-7));
       }
     }else{
       if(s>this.fork.start-48&&s<=this.fork.start+.4){
        const closed=this.cars.some(o=>o.branch&&!o.done&&o.v<1&&o.cls===a.cls);
        target=!closed&&(a.cls===0||a.cls===1&&(a.lap+a.idx)%2)?4.55:-1.7;
       }else if(a.branch)target=Math.sin(s*.09)*.38;
       else{
        for(let b of this.props){
         let d=r.delta(b.s,s);
         if(!b.off&&!b.branch&&b.kind!=='park'&&d>0&&d<26&&Math.abs(b.x-target)<2.6)target=b.x>0?b.x-3.4:b.x+3.4
        }
        for(let o of this.cars){if(o===a||o.done||o.branch||o.pit>=0)continue;let d=r.delta(o.s,s);
         if(d>0&&d<18&&Math.abs(o.x-a.x)<2.45&&a.mass<=o.mass+.15)target=o.x+(o.x>0?-3.3:3.3);
         else if(Math.abs(d)<8&&a.cls===2&&o.cls<2){target=o.x;drift=a.id===5}
        }
       }
       // A stationary peer can block even the preferred shortcut line.
       // Keep steering around it until the rear bumper is clear.
       if(a.pass&&(a.pass.done||a.pass.branch!==a.branch||Math.abs(r.delta(a.pass.s,s))>12))a.pass=null;
       if(a.blocked&&!a.pass)a.pass=this.cars.find(o=>o!==a&&!o.done&&o.branch===a.branch&&
         r.delta(o.s,s)>0&&r.delta(o.s,s)<10&&Math.abs(o.x-a.x)<3);
       if(a.pass)target=a.branch?(a.pass.x>0?-1.4:1.4):a.pass.x+(a.pass.x>0?-3.8:3.8);
       // Leave the right lane open to drivers making a stop.
       if(r.pitAt(s,38)>=0)target=Math.min(target,.8);
       let curve=Math.abs(r.bend(s+13));
       drift=drift||!a.branch&&curve>.023;
       if(!a.branch&&curve>.025)targetV*=.88;
       fire=a.nitro>=.999&&a.boost<.35&&(a.s>40+a.idx*36||a.trip>0)&&curve<.016&&!a.branch;
     }
   }
   brake=a.v>targetV+1&&!a.boost;
   let corr=a.branch?0:r.bend(s)*a.v*a.v*.19;
   return {steer:clamp(((target-a.x)*1.95+corr-a.vx*.21)/a.turn,-1,1),gas:a.v<targetV-.05,brake,fire,horn,drift}
 }
 drive(a,dt,k){
   const r=this.road,prev=r.wrap(a.s),f=this.fork;
   a.beforeS=a.s;a.beforeX=a.x;
   for(let key of decays)if(a[key]>0)a[key]=Math.max(0,a[key]-dt);
   if(!a.boost&&a.tempo>1){a.tempo=1;a.tail=.54}
   this.service(a,dt,k);
   if(k.fire)this.fire(a);
   // Holding the brake behind a queue that extends past the entrance
   // should follow it into the box, rather than engaging reverse.
   a.inbound=!a.idx&&a.lane>=0&&a.pit<0&&!a.boost&&!a.merging&&!!k.brake&&!k.gas&&
     r.delta(r.pits[a.lane],a.s)>r.pitHalf&&
     (a.inbound||a.approach&&this.lines[a.lane].length>0&&a.v>=0&&a.v<=2.8);
   if(a.inbound){
     a.v=approach(a.v,2.6,6*dt);a.s+=a.v*dt;
     a.x=approach(a.x,r.pitX,dt*3.8);a.vx=0;a.brake=0;
     return
   }
   if(a.pit>=0&&(a.waiting||!k.gas||k.brake)){
     // Brake holds a place. When a line forms, ease forward into the next
     // free space, never past the truck ahead and never reversing to a slot.
     const line=this.lines[a.pit],i=line.indexOf(a);
     let room=r.delta(r.pits[a.pit],a.s)+(2.5-i)*r.pitGap;
     if(i>0)room=Math.min(room,r.delta(line[i-1].s,a.s)-r.pitGap);
     const advance=line.length>1||a.behind;
     const roll=advance?Math.min(8,Math.sqrt(17*Math.max(0,room))):0;
     a.v=approach(a.v,roll,dt*(a.v>roll?24:6));
     if(advance)a.v=Math.min(a.v,Math.max(0,room)/dt);
     a.s+=a.v*dt;
     a.x=approach(a.x,r.pitX,dt*3.8);
     a.vx=0;a.blocked=false;a.drift=false;a.steer=approach(a.steer,0,dt*8);a.cart=approach(a.cart,0,dt*6);
     return
   }
   a.slip=a.id===6&&this.cars.some(o=>o!==a&&!o.done&&a.branch===o.branch&&Math.abs(a.x-o.x)<1.9&&r.delta(o.s,a.s)>2&&r.delta(o.s,a.s)<19);
   a.drift=k.drift&&a.v>8&&!a.stun;
   if(a.id===5){a.cart+=((a.drift?clamp(a.steer*1.35,-1,1):0)-a.cart)*dt*6;if(Math.abs(a.cart)<.002)a.cart=0}
   let bend=a.branch?0:r.bend(a.s),turn=Math.abs(bend),grip=a.id===3?1.22:1;
   let vMax=a.top+(a.slip?5:0)-Math.max(0,turn-.013)*150*(a.drift?.2:1)/grip;
   let acc=a.acc+(a.slip?4:0);
   a.wind=Math.max(0,(a.wind||0)-dt);
   if(a.boost>0&&!a.wind){vMax=(a.m?44:41)+a.chain*1.5;acc=a.m?21:36}
   if(a.wind)vMax=Math.min(vMax,Math.max(a.v,9));
   if(a.jam>0)vMax=0;
   if(a.branch&&a.cls===2)vMax*=.64;
   if(a.stun>.08){a.v=approach(a.v,0,dt*9)}
   else if(k.brake&&a.pop<=0&&a.free<=0){
     if(a.v>.1)a.brake=0;else a.brake+=dt;
     let rev=a.brake>.45&&this.getPit(a)<0&&!a.idx;
     a.v=approach(a.v,rev?-7:0,(a.v>0?19:8)*dt);
     if(a.pit>=0)a.v=approach(a.v,0,dt*10);
   }else{
     a.brake=0;
     if(k.gas||a.boost)a.v=approach(a.v,vMax,(a.v>vMax?8.4:acc)*dt);
     else a.v=approach(a.v,0,(a.pit>=0?10:4.25)*dt);
   }
   let steer=a.stun?0:k.steer||0;
   a.steer=approach(a.steer,steer,dt*(a.cls===2?4.7:7.8));
   let swing=(a.drift?1.29:1)*(a.branch?.44:1),vv=Math.min(1,Math.abs(a.v)*.18);
   if((a.blocked||a.pass)&&k.gas)vv=Math.max(vv,.56);
   a.blocked=false;
   let vx=a.steer*a.turn*swing*vv*(a.v<0?-1:1)-bend*a.v*a.v*(a.drift?.082:.211)*a.mass/grip;
   if(a.spin)vx+=Math.sin(a.spin*11)*6;
   a.vx+=(vx-a.vx)*Math.min(1,dt*(a.stun?1.65:a.drift?5.2:8.4)*grip/a.mass);
   if(a.merging){
     // Leave to the left if a full or stationary leader still occupies its bay.
     a.vx=Math.min(a.vx,-5);
     if(a.x<=1.9)a.merging=false;
   }
   const wasOutside=a.x<3.2;
   a.x+=a.vx*dt;
   a.s=Math.max(-27,a.s+a.v*dt*(a.branch?f.factor:clamp(1+bend*a.x*.67,.84,1.16))*(a.drift?.972:1));
   let s=r.wrap(a.s);
   if(wasOutside&&!a.branch&&a.pit<0&&!a.merging&&a.x>=3.2){
     const p=this.approachAt(a.s),line=this.lines[p];
     if(line&&(line.length&&r.delta(a.s,line[line.length-1].s)>-r.pitGap||this.alongside(a))){
       a.x=3.2-.001;a.vx=Math.min(a.vx,0)
     }
   }
   if(!a.branch&&prev<f.start&&s>=f.start&&s<f.end&&a.x>2.25){
     a.x-=4.55;a.branch=true;if(!a.idx)this.events.short++;this.msg(a,'shortcut',a.cls===2?'Tight squeeze!':'Shortcut!');
   }
   if(a.branch&&(s>=f.end||s<f.start)){a.x+=4.55;a.branch=false}
   let limit=(a.branch?2.35:8.57)-a.w*.5;
   if(Math.abs(a.x)>limit){
     let sign=Math.sign(a.x);
     if(!a.scrape&&Math.abs(a.v)>6&&Math.abs(a.vx)>1.2){
       this.msg(a,'skid');a.scrape=.35;a.v*=.93;
     }
     a.x=limit*sign;if(sign*a.vx>0)a.vx*=-.19;
     a.v=approach(a.v,0,dt*(a.branch?9:17)*Math.min(1,Math.abs(a.v)/14));
   }
   if(a.branch&&a.cls===2&&!a.scrape){a.scrape=.3;this.msg(a,'skid')}
   if(a.s>=a.lap*r.length+32){
    let t=this.now-a.lapStart;a.best=Math.min(a.best||Infinity,t);a.lapStart=this.now;
    if(a.lap===3){
     a.done=true;a.time=this.now;this.finished.push(a);this.msg(a,'finish')
    }else{a.lap++;this.msg(a,'lap',a.lap===3?'Final lap!':'Lap 2 / 3')}
   }
 }
 hit(a,power,sgn,spin=false){
  a.vx=sgn*power/a.mass;a.stun=.19;a.bump=.63;a.spring=.48;
  if(spin){a.spin=.78;a.stun=.43}
  a.v*=spin?.65:.87;this.msg(a,'crash');if(!a.idx)this.events.hit++;
  if(a.id===1)this.drop(a,'splash',9);
 }
 contact(a,b){
  if(a.branch!==b.branch||a.done||b.done)return;
  let dz=this.road.delta(a.s,b.s),dx=a.x-b.x,ad=Math.abs(dz);
  // Contact in a pit and contact between peers are non-aggressive.
  // An outstretched trailer cannot hook a peer.
  // Protect a truck as soon as any part of it crosses the paint.
  const safe=a.pit>=0||b.pit>=0||a.merging||b.merging||
    (a.approach&&b.approach&&a.lane===b.lane)||
    !a.branch&&(a.x+a.w*.5>=3.2&&this.road.pitAt(a.s,a.l*.5)>=0||
                b.x+b.w*.5>=3.2&&this.road.pitAt(b.s,b.l*.5)>=0);
  if(safe||a.cls===b.cls){
    const length=(a.l+b.l)*.5+.2,width=(a.w+b.w)*.5+(safe?.06:0);
    if(ad>=length||Math.abs(dx)>=width)return;
    const sign=Math.sign(dx)||1;
    // Keep clearance from the leading bumper until a departing truck
    // has actually cleared the side of the vehicle ahead of it.
    const wasBehind=Math.abs(this.road.delta(a.beforeS??a.s,b.beforeS??b.s))>=length-1e-6;
    const wasBeside=Math.abs((a.beforeX??a.x)-(b.beforeX??b.x))>=width-1e-6;
    if(wasBehind||!wasBeside&&(length-ad<width-Math.abs(dx)||Math.abs(dx)<.5)){
      const front=dz>0?a:b,rear=front===a?b:a;
      // Cancel only travel into the other truck. A stationary driver
      // keeps both coordinates even if their peer is reversing.
      const back=front.v<0&&front.pit<0,forward=rear.v>0&&rear.pit<0;
      if(back){
        front.s+=Math.min(length-ad,Math.max(0,(front.beforeS??Infinity)-front.s));
        front.v=Math.max(front.v,Math.min(0,rear.v));front.blocked=true
      }
      if(forward){
        const overlap=length-this.road.delta(front.s,rear.s);
        rear.s-=Math.max(0,Math.min(overlap,rear.s-(rear.beforeS??-Infinity)));
        rear.v=Math.min(rear.v,Math.max(0,front.v));rear.blocked=true
      }
      return
    }
    // Use actual lateral travel. Auto-alignment and the lane boundary
    // can change the position without retaining lateral velocity.
    const closeA=Math.max(0,((a.beforeX??a.x-a.vx)-a.x)*sign);
    const closeB=Math.max(0,(b.x-(b.beforeX??b.x-b.vx))*sign);
    if(closeA+closeB>0){
      const gap=(width-Math.abs(dx))/(closeA+closeB);
      a.x+=sign*gap*closeA;b.x-=sign*gap*closeB;
      if(closeA)a.vx=0;if(closeB)b.vx=0;
    }
    return
  }
  if(ad>(a.l+b.l)*.455)return;
  let whip=(a.cart&&dz>1?a.cart:b.cart&&dz< -1?b.cart:0);
  if(whip*dx*dz<=0)whip=0;
  let gap=(a.w+b.w)*.48+Math.abs(whip)*2.25-Math.abs(dx);
  if(gap<=0)return;
  let sign=Math.sign(dx)||1;
  if(ad>(a.l+b.l)*.455-gap&&!whip){
    let rear=dz>0?b:a,front=rear===a?b:a;
    if(rear.v>front.v){let v=rear.v-front.v;front.v+=v*.36*rear.mass/front.mass;rear.v-=v*.24}
  }
  a.x+=sign*gap*.49*b.mass/(a.mass+b.mass);b.x-=sign*gap*.49*a.mass/(a.mass+b.mass);
  if(a.bump||b.bump)return;
  let power=o=>o.mass*(.45*o.v+Math.abs(o.vx)+6+(o.boost?8:0)+14*Math.abs(o.cart));
  let big=power(a)>power(b)?a:b,little=big===a?b:a;
  let side=big===a?-sign:sign,smash=power(big)>power(little)*1.53;
  if(Math.max(a.v,b.v)<4)return;
  this.hit(little,smash?15:8,side,smash&&little.cls===0);
  big.vx-=side*3/big.mass;big.v*=smash?.98:.93;big.bump=.52;big.spring=.24;
  if(big===this.me)this.msg(big,'crash',whip?'Whip-tail!':'Shove!');
  if(big.id===4&&little.cls<2&&little.nitro>0){
    let n=Math.min(.5,little.nitro);little.nitro-=n;
    let d=this.prop('bag',big.s+3,big.x,6,big.branch,little);d.charge=n;this.msg(big,'bonus','Lunch money!');
  }
 }
 obstacle(a,b){
   if(a.pit>=0||this.getPit(a)>=0||b.off||a.branch!==b.branch||b.owner===a&&b.age<1.2||a.done)return;
   let ds=Math.abs(this.road.delta(a.s,b.s)),dx=a.x-b.x;
   let type=b.kind,r=type==='car'?1:type==='cloud'?2:type==='park'?.55:type==='stool'?.32:type==='delivery'?.52:1.04;
   if(ds>r+(type==='car'?1.2:0)+a.l*.39||Math.abs(dx)>r+a.w*.42+(a.id===3?.45:0))return;
   if(type==='bag'){this.give(a,b.charge||.22);this.msg(a,'catch','Loose bag');b.off=7;return}
   if(type==='splash'||type==='cloud'||type==='trash'){
     if(a.id===3){this.msg(a,'catch','Swept clean!');b.off=12;return}
     if(type==='cloud'){a.blind=1.85;return}
     if(!a.bump&&a.v>5){this.hit(a,6,Math.sign(dx)||1,true);b.off=11}return
   }
   if(type==='park'||type==='stool'){
    if(a.v>3){b.off=8;b.dir=dx<0?1:-1;this.msg(a,'skid');a.v*=a.cls===2?.987:.957}return
   }
   if(!a.bump&&a.v>4){this.hit(a,11,Math.sign(dx)||1);a.v*=type==='car'?.62:.85;if(type==='delivery')b.off=3}
 }
 step(dt,input){
  if(this.me.done)return;
  this.now+=dt;
  const lanes=this.pitTraffic();
  for(const lane of lanes){
    for(const [i,a] of lane.entries()){
      this.drive(a,dt,a.idx?this.ai(a):input);
      this.follow(a,lane[i-1])
    }
  }
  for(const a of this.cars)if(!a.done&&a.lane<0)this.drive(a,dt,a.idx?this.ai(a):input);
  for(let b of this.props){
    b.age+=dt;b.off=Math.max(0,b.off-dt);
    if(b.kind==='delivery'){
      b.s+=9.8*dt;
      const p=this.road.pitAt(b.s,24);
      const edge=p<0?4.8:1+Math.max(0,Math.abs(this.road.delta(b.s,this.road.pits[p]))-this.road.pitHalf-5)*.2;
      b.x=Math.min(edge,4.8*Math.sin(b.seed+this.now*.87))
    }
    for(let a of this.cars)this.obstacle(a,b);
  }
  this.props=this.props.filter(b=>!b.life||b.age<b.life);
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)this.contact(this.cars[i],this.cars[j]);
  this.residents(dt);
  this.order.sort((a,b)=>a.done&&b.done?a.time-b.time:b.s-a.s);
 }
};
})();
