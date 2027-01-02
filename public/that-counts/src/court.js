// The yard, the final and video review all use the same dimensionless rule book.
// Positions in metres. The origin of a loose object is at its base.
(function(global){
'use strict';
const clamp=(v,m,M)=>Math.max(m,Math.min(M,v)), len=Math.hypot,
 dist=(a,b)=>len(a.x-b.x,a.z-b.z), unit=(x,z)=>{let d=len(x,z)||1;return {x:x/d,z:z/d}},
 to=(a,b)=>unit(b.x-a.x,b.z-a.z);
function piece(k,x,z){
 return {k,x,z,y:0,vx:0,vz:0,vy:0,owner:-1,last:-1,type:'',air:false,tip:0,stack:-1,
 rot:0,spin:0,age:99};
}
function player(i,x,z){
 return {i,x,z,y:0,vx:0,vy:0,vz:0,face:i?-Math.PI/2:Math.PI/2,speed:0,kick:0,throw:0,
 held:-1,wait:0,limp:0,runTime:0,go:null,queue:null,step:0,aim:null,win:false};
}
const keys=['gate','air','box','shoe','tip','stack'];
function ruling(r,f){
 let pts=0,reason=f.kind;
 if(f.kind==='gate'){
   if(f.moved&&r.gate>1)reason='fixed';
   else if(f.type!=='kick'&&r.gate===3)reason='feet';
   else {
     pts=(f.air&&r.air?2:1)*(f.stack&&r.stack?2:1);
     reason=f.moved?'sweep':f.type==='kick'?'gate':'roll';
   }
 } else if(f.kind==='box'&&r.box)pts=1;
 else if(f.kind==='shoe'&&r.shoe)pts=2;
 else if(f.kind==='roof'&&r.roof)pts=3;
 return {pts,reason,penalty:f.kind==='tip'&&r.tip?3:0,steal:f.kind==='box'&&pts>0};
}
// Committee counterfactual: only calls actually entered in the match log.
// Deliberately do not invent different player movement or future plays.
function recount(log,book){
 const score=[0,0];let changed=0;
 for(const play of log){
   let {pts,steal}=ruling(book,play);
   if(pts!==play.pts)changed++;
   if(steal)score[1-play.team]=Math.max(0,score[1-play.team]-1);
   score[play.team]+=pts;
 }
 return {score,changed};
}
class Court{
 constructor(yard,rules={},sound=()=>{},rng=Math.random){
   this.yard=yard;this.rules=rules;this.sound=sound;this.rng=rng;this.t=0;this.round=0;this.score=[0,0];
   this.time=75;this.log=[];this.setup();
 }
 setup(drill='gate'){
   this.drill=drill;this.event=null;this.note=null;this.elapsed=0;this.nextThink=0;this.plan=null;this.wind=0;this.reach=0;
   this.record=[];this.tick=0;
   const rand=()=>this.rng()*2-1, y=this.yard;
   const z=y?0:rand()*1.85, side=y?1:this.round%2===1?-1:1;
   let x=y?-2.25:side*-.95;
   this.p=[player(0,x-(side===1?.83:4.1),z),player(1,y?3.75:x+(side===-1?.87:4.1),y?-1.45:z+.3)];
   const a=this.p[0],b=this.p[1];
   this.o=[piece('fruit',x,z),piece('stool',y?1.3:3.9,y?0:-1.35+rand()),piece('stool',y?-5.35:-3.9,y?-2.6:1.35+rand()),
           piece('box',y?4.45:0,y?2.2: -Math.sign(z||1)*2.85),piece('shoe',-3.3,2.8),piece('shoe',3.4,-2.9)];
   const [f,s,h,c,l]=this.o;
   if(y){
    if(drill==='shoe'){l.x=a.x+.45;l.z=.12;b.z=0;b.x=1.65;s.z=-2.5;f.z=1.65}
    if(drill==='box'){c.x=a.x+.5;c.z=0;f.x=3.05;b.z=0;s.z=-2.2}
    if(drill==='tip'||drill==='stack'){h.x=a.x+.55;h.z=0;f.z=1.6;s.x=drill==='stack'?-1.65:1.75}
    if(drill==='sweep'){h.x=a.x+.4;h.z=.05;f.x=-.5}
    if(drill==='air')s.x=.2;
   }else{
    // Some serves put a stool within reach. No special point is given for it.
    if(this.round%4===1){s.x=b.x+.15;s.z=b.z+.47}
    if(this.round%4===2){h.x=a.x-.1;h.z=a.z+.52}
    if(this.round>1){
     // After two demonstrations the serve moves to a contested midfield.
     const dz=rand()*1.8;
     f.x=rand()*.95; f.z=z*.71;
     a.x=-3.45+rand()*.67;a.z=dz;
     b.x=2.69+rand()*.54;b.z=-dz;
     if(this.round%4===1){s.x=b.x+.22;s.z=b.z+.45}
     if(this.round%4===2){h.x=a.x-.03;h.z=a.z+.48}
    }
   }
   this.contact=[false,false,false];this.boxIn=false;this.retrieved=false;
   this.trace=[];this.frame();
 }
 nearest(a,filter=()=>true,max=Infinity){
   let winner=-1,d=max;
   this.o.forEach((o,i)=>{const n=dist(a,o);if(o.owner<0&&n<d&&filter(o,i)){winner=i;d=n}});
   return winner;
 }
 target(a,axis,from=this.o[0]){
   let best=null,n=-1e9;
   for(let i of [1,2]){
    const s=this.o[i];if(s.tip||s.owner>=0||s.stack>=0||dist(from,s)<.42)continue;
    let v=to(from,s), dot=axis?v.x*axis.x+v.z*axis.z:1;
    let toward=to(a,from);
    let forward=!axis&&dist(a,from)>.28?1.09*(toward.x*v.x+toward.z*v.z):0;
    let value=dot*6+forward-dist(from,s)*.32+(this.stacked(i)&&this.rules.stack?2:0);
    if(value>n){best={...v,id:i,d:dist(from,s),dot};n=value}
   }
   if(axis&&(!best||best.dot<.53))return {...axis,id:-1,d:6};
   return best||{x:Math.sin(a.face),z:Math.cos(a.face),id:-1,d:6};
 }
 stacked(i){return this.o.some(o=>o.stack===i)}
 carry(a,i){
   const o=this.o[i]; if(o.owner>=0||a.held!==-1)return;
   if(this.stacked(i)){i=this.o.findIndex(q=>q.stack===i);return this.carry(a,i)}
   a.held=i;o.owner=a.i;o.tip=0;o.stack=-1;o.vx=o.vz=o.vy=0;o.spin=0;
   if(o.k==='fruit'){this.contact=[false,false,false];this.trace=[]}
   this.positionHeld(a);this.sound(o.k==='stool'?'chair':o.k==='box'?'paper':'catch',.65);
 }
 positionHeld(a){
   if(a.held===-1)return;
   const o=this.o[a.held],d=o.k==='stool'?.64:.55;
   o.x=clamp(a.x+Math.sin(a.face)*d,-6.75,6.75);o.z=clamp(a.z+Math.cos(a.face)*d,-3.75,3.75);
   o.y=a.y+(this.yard?.85:1.05)-({stool:.35,fruit:.14,box:.24,shoe:.07})[o.k];o.rot=a.face;
 }
 launch(o,a,type,d,speed,up){
   if(a.held>=0&&this.o[a.held]===o)a.held=-1;
   Object.assign(o,{owner:-1,last:a.i,type,air:a.y>.005||a.vy>0,age:0,
     vx:d.x*speed,vz:d.z*speed,vy:up,rot:Math.atan2(d.x,d.z)});
   a.wait=.42;a[type==='kick'?'kick':'throw']=.001;a.face=o.rot;
   this.sound(type==='kick'?'kick':o.k==='stool'?'chair':o.k==='shoe'?'shoe':'squeak');
 }
 drop(a,fast,axis){
   let i=a.held,o=this.o[i], f=this.o[0],e=this.p[1-a.i];
   let d=axis||{x:Math.sin(a.face),z:Math.cos(a.face)};
   if(!fast){
    this.launch(o,a,'place',d,0,0);
    if(o.k==='stool'){
      const j=this.nearest(o,(q,n)=>q.k==='stool'&&i!==n&&!q.tip,.85);
      if(j!==-1){
        let base=this.o[j];o.stack=j;o.x=base.x;o.z=base.z;o.y=.32;o.rot=base.rot;
        this.signal({kind:'stack',team:a.i,x:o.x,z:o.z});return;
      }
      if(dist(o,f)<.82&&f.owner<0){o.x=f.x;o.z=f.z}
    }
    return;
   }
   if(i===0){
    let aim=this.target(a,axis,a);
    a.face=Math.atan2(aim.x,aim.z);this.positionHeld(a);
    if(this.rules.roof&&aim.id>0){
     let t=clamp((aim.d-.55)/7,.38,1.15);
     this.launch(o,a,'roof',aim,Math.max(0,aim.d-.55)/t,(.73-o.y)/t+7*t);return;
    }
    o.y=.12;this.launch(o,a,'roll',aim,9,0);return;
   }
   if(o.k==='shoe'){
    d=to(a,e);a.face=Math.atan2(d.x,d.z);this.positionHeld(a);
    let t=clamp(dist(o,e)/10,.21,1.05),pred={x:clamp(e.x+e.vx*t*.8,-6.6,6.6),z:clamp(e.z+e.vz*t*.8,-3.6,3.6)};
    let dy=(this.yard?1.33:1.65)-o.y;
    this.launch(o,a,'shoe',to(o,pred),dist(o,pred)/t,dy/t+7*t);return;
   }
   if(o.k==='stool'){
    // A short underarm slide can send the whole gate across a motionless fruit.
    d=axis||to(a,f);a.face=Math.atan2(d.x,d.z);this.positionHeld(a);
    o.y=.09;this.launch(o,a,'slide',d,6.2,.3);return;
   }
   this.launch(o,a,'toss',d,4,2);
 }
 act(a,cmd,axis=null,allowQueue=true){
   if(this.event)return false;
   const f=this.o[0],e=this.p[1-a.i];
   if(cmd==='jump'){
     if(a.y<=0&&a.limp<=0&&a.vy<=0){a.vy=4.65;this.sound('jump',.6)}
     return;
   }
   if(a.wait>0){if(allowQueue)a.queue={cmd,life:.52};return}
   if(a.held>=0){this.drop(a,cmd==='fire',axis);return true}
   if(cmd==='grab'){
     const i=this.nearest(a,()=>true,1.3);
     if(i<0){if(allowQueue){const j=this.nearest(a);if(j>=0)a.queue={cmd,life:3.5,id:j}}return false}
     a.face=Math.atan2(this.o[i].x-a.x,this.o[i].z-a.z);
     this.carry(a,i);a.wait=.14;return true;
   }
   if(cmd==='fire'){
     if(e.held===0&&dist(a,e)<1.2){
        e.held=-1;e.wait=.46;f.owner=-1;f.y=0;f.x=a.x;f.z=a.z;this.sound('catch');
     }
     if(f.owner===-1&&dist(a,f)<1.38&&f.y<.78+a.y){
       let aim=this.target(a,axis);
       if(dist(a,f)>.2){let v=to(a,f);a.face=Math.atan2(v.x,v.z)}
       this.launch(f,a,'kick',aim,10.85,.42);return true;
     }
     // Kicking a stool over creates a new precedent in the yard.
     const j=this.nearest(a,(o,i)=>o.k==='stool'&&!o.tip&&o.stack<0&&!this.stacked(i),.98);
     if(j>0&&!a.queue){
       const s=this.o[j];this.launch(s,a,'kick',to(a,s),2.9,1);this.tip(s);return true;
     }
     if(allowQueue){a.queue={cmd:'chase',life:3.4,id:0};}
   }
   return false;
 }
 tip(s){
   s.tip=2.65;this.sound('chair');
   this.signal({kind:'tip',team:s.last,x:s.x,z:s.z});
 }
 signal(f){
   if(this.event||f.team<0)return;
   let result=ruling(this.rules,f), e={...f,...result};
   if(this.yard){
     let key=f.kind==='gate'?(this.rules.gate==null?'gate':f.air&&this.rules.air==null?'air':f.stack&&this.rules.stack==null?'stack':null):f.kind;
     if(f.team===0&&key&&this.rules[key]==null){
       e.proposal=key;this.event=e;this.sound('tap');return;
     }
   }
   if(e.penalty){this.p[e.team].limp=e.penalty}
   if(e.pts){
     if(e.steal)this.score[1-e.team]=Math.max(0,this.score[1-e.team]-1);
     this.score[e.team]+=e.pts;
     if(!this.yard){
      this.log.push(e);this.event=e;this.p[e.team].win=true;
      this.sound(e.team===0?'score':'lose');return;
     }
   }
   this.note={...e,until:this.t+1.65};
 }
 move(a,axis,dt){
   a.wait=Math.max(0,a.wait-dt);a.limp=Math.max(0,a.limp-dt);
   for(let k of ['kick','throw'])if(a[k]>0){a[k]+=dt*2.75;if(a[k]>=1)a[k]=0}
   a.vy-=14*dt;a.y+=a.vy*dt;
   if(a.y<0){a.y=0;a.vy=0}
   if(a.queue){
    let q=a.queue,obj=this.o[q.id];
    if((q.life-=dt)<0||axis&&q.id!=null){a.queue=null}
    else if(obj&&(dist(a,obj)>(q.cmd==='grab'?.84:1.02)||obj.y>.76+a.y)){
     axis=to(a,obj);
    } else if(a.wait===0){a.queue=null;q.cmd!=='chase'&&this.act(a,q.cmd,axis,false)}
   }
   let speed=(a.i&&!this.yard?3.85:5.05)*(a.limp>0?.42:1)*(a.held>=0?.86:1);
   let g=1-Math.exp(-dt*18);
   a.vx+=((axis?.x||0)*speed-a.vx)*g;a.vz+=((axis?.z||0)*speed-a.vz)*g;
   a.speed=Math.min(1,len(a.vx,a.vz)/5);
   a.x=clamp(a.x+a.vx*dt,-6.8,6.8);a.z=clamp(a.z+a.vz*dt,-3.84,3.84);
   let turn=axis?Math.atan2(axis.x,axis.z):a.face;
   if(!axis&&a.i&&this.yard){const f=this.o[0];turn=Math.atan2(f.x-a.x,f.z-a.z)}
   a.face+=Math.atan2(Math.sin(turn-a.face),Math.cos(turn-a.face))*Math.min(1,dt*23);
   a.runTime+=dt*a.speed*15;
   if(a.speed>.25&&a.runTime-a.step>Math.PI&&a.y===0){a.step=a.runTime;this.sound('step',a.speed*.38)}
   this.positionHeld(a);
 }
 yardBot(b){
   let f=this.o[0],a=this.p[0];
   if(a.held===3&&f.owner<0&&dist(a,f)>2){
     if(dist(b,f)<1.14&&b.wait<=0&&f.age>.9){this.act(b,'fire',to(f,a),false);
      // The boy passes back to the open box instead of aiming at the stool.
      if(f.last===1){const d=to(f,a);f.vx=d.x*7;f.vz=d.z*7}
     }else if(f.age>.9)return to(b,f);
   }else if(f.last===0&&f.age>1.45&&f.owner<0&&dist(f,a)>2.7){
     if(dist(b,f)<1.03){let d=to(f,a);this.launch(f,b,'kick',d,Math.sqrt(2*2.4*dist(f,a))+.9,.4)}
     else return to(b,f);
   }
   return null;
 }
 // Rank legal plays by point value, travel, opponent position and interception risk.
 // The opponent acts through the very same grab/jump/kick/slide functions.
 choose(){
   let b=this.p[1],p=this.p[0],f=this.o[0],r=this.rules;
   const options=[];
   const offer=(id,op,value,cost)=>options.push({id,op,merit:(value+.22*this.rng())/(cost+.65)});
   let d=dist(b,f), risk=dist(p,f)+.55<d;
   offer(0,'kick',r.air?1.45:1,d/3.8+(risk?.8:.1));
   this.o.forEach((o,i)=>{
    if(o.owner>=0)return;
    const reach=dist(b,o)/3.8;
    if(o.k==='stool'&&r.gate===1&&f.owner<0&&dist(o,f)<6.1&&!o.tip)
      offer(i,'sweep',(this.round===1?3.4:1.15),reach+Math.max(0,dist(o,f)-3)/3.4+.12);
    if(o.k==='box'&&r.box&&risk&&this.score[0]>0)
      offer(i,'box',1.45,reach+dist(o,f)/4);
    if(o.k==='shoe'&&r.shoe)
      offer(i,'shoe',1.6,reach+.65+(this.log.at(-1)?.kind==='shoe'?1.1:0));
   });
   return options.sort((a,b)=>b.merit-a.merit)[0];
 }
 rival(b){
   const f=this.o[0],r=this.rules;
   if(this.elapsed<(this.round===0?.84:this.round===1?.28:.19)||b.wait>0)return null;
   if(b.held>=0){
    const o=this.o[b.held];
    if(o.k==='shoe'){this.act(b,'fire');return null}
    if(o.k==='box'){
     if(this.elapsed-(this.taken||0)>2.25){this.act(b,'grab');return null}
     return to(b,f);
    }
    if(dist(b,f)<3.55&&f.owner<0){this.act(b,'fire');return null}
    if(f.owner>=0||this.elapsed-this.taken>2.8){this.act(b,'grab');return null}
    return to(b,f);
   }
   if(!this.plan||this.elapsed>this.nextThink||this.o[this.plan.id].owner>=0){
    this.plan=this.choose();this.nextThink=this.elapsed+.45;
   }
   let k=this.plan,q=this.o[k.id];
   if(k.op==='kick'){
     const carrier=this.p[0].held===0?this.p[0]:null;
     if(carrier?dist(b,carrier)<1.19&&carrier.y<.25:dist(b,q)<1.13&&q.y<.78&&q.age>.38){
       if(!this.wind)this.wind=this.t+.18;
       if(this.t>=this.wind){if(r.air&&this.rng()<.67)this.act(b,'jump');this.act(b,'fire',null,false);this.wind=0}
       return null;
     }
     this.wind=0;return to(b,carrier||q);
   }
   if(dist(b,q)<.83){
    if(!this.reach)this.reach=this.t+.22;
    if(this.t>=this.reach){this.act(b,'grab');this.taken=this.elapsed;this.reach=0}
    return null;
   }
   this.reach=0;return to(b,q);
 }
 physics(dt){
   const [f,s,h,c]=this.o;
   for(let i=0;i<this.o.length;i++){
    const o=this.o[i];o.age+=dt;
    if(o.owner>=0||o.stack>=0)continue;
    if(o.tip>0)o.tip=Math.max(0,o.tip-dt);
    o.vy-=14*dt;o.y+=o.vy*dt;o.x+=o.vx*dt;o.z+=o.vz*dt;
    let speed=len(o.vx,o.vz);
    if(o.k==='shoe'&&o.y>.05)o.spin+=dt*14;
    if(i===0)o.spin+=speed*dt*5;
    for(let axis of ['x','z']){
     let bound=(axis==='x'?7:4)-(i===0?.14:.32);
     if(Math.abs(o[axis])>bound){
       o[axis]=Math.sign(o[axis])*bound;
       let v='v'+axis;if(o[axis]*o[v]>0){o[v]*=-.68;if(i===0&&speed>2)this.sound('bounce',.55)}
     }
    }
    if(o.y<=0){
     if(o.vy< -1.65){this.sound(i===0?'bounce':o.k==='stool'?'chair':'paper',.6)}
     o.y=0;o.vy=o.vy< -1.65?-o.vy*(i===0?.4:.16):0;
     let drag=Math.max(0,1-dt*(i===0?2.45:o.k==='stool'?5.15:9)/(speed||1));
     o.vx*=drag;o.vz*=drag;
    }
    if(o.k==='shoe'&&o.owner<0&&o.last>=0&&o.type==='shoe'){
     let e=this.p[1-o.last];
     if(dist(e,o)<.39&&Math.abs(o.y-e.y-(this.yard?1.32:1.63))<.28){
       o.vx*=-.22;o.vz*=-.22;o.vy=2;o.type='hit';this.sound('shoe');
       this.signal({kind:'shoe',team:o.last,x:e.x,z:e.z});
     }
    }
   }
   if(f.owner>=0)return;
   if(f.last>=0&&f.type==='kick'&&f.age>.075&&f.y<.4){
    const e=this.p[1-f.last];
    if(e.y<.15&&e.held!==3&&dist(f,e)<.42){
      let d=to(e,f);
      if(d.x*f.vx+d.z*f.vz<0){
        f.vx=d.x*3.1;f.vz=d.z*3.1;f.vy=1.6;f.type='block';f.last=e.i;f.age=0;f.air=false;
        this.sound('bounce');this.note={kind:'block',team:e.i,until:this.t+1.35};
      }
    }
   }
   if(f.age<1.4&&len(f.vx,f.vz)>.4){this.trace.push([f.x,f.y+.14,f.z]);if(this.trace.length>15)this.trace.shift()}
   else this.trace.shift();
   let box=dist(c,f)<(c.owner>=0?.78:.46)&&f.y<1.1;
   if(box&&!this.boxIn&&c.owner>=0&&f.last!==c.owner&&f.last>=0&&len(f.vx,f.vz)>1){
     this.sound('catch');f.last=c.owner;f.vx=f.vz=0;f.vy=2.3;
     this.signal({kind:'box',team:c.owner,x:c.x,z:c.z});
   }
   this.boxIn=box;
   for(let j of [1,2]){
    let g=this.o[j];if(g.stack>=0)continue;
    let d=dist(g,f),lift=g.owner>=0||g.y>.24;
    if(this.rules.roof&&d<.41&&!lift&&!g.tip&&f.type==='roof'&&f.vy<0&&f.y<=.77&&f.y>.54){
      this.signal({kind:'roof',team:f.last,x:g.x,z:g.z});f.type='fallen';f.vy=1;f.vx*=.1;f.vz*=.1;continue;
    }
    let inside=!lift&&d<.305&&f.y<.37&&!g.tip;
    if(inside&&!this.contact[j]){
      const moved=g.last>=0&&g.age<1.5&&(len(g.vx,g.vz)>.25||g.type==='place'&&g.age<.55)&&g.age<=f.age;
      const who=moved?g:f;
      if(who.last>=0){
        this.signal({kind:'gate',team:who.last,x:g.x,z:g.z,type:who.type,moved,
         air:who.air||this.p[who.last].y>.08,stack:this.stacked(j),speed:len(f.vx,f.vz)});
      }
    }
    this.contact[j]=inside;
   }
 }
 step(dt,axis=null){
   if(this.event)return;
   this.t+=dt;this.elapsed+=dt;
   if(!this.yard)this.time=Math.max(0,this.time-dt);
   let a=this.p[0],b=this.p[1];
   if(axis)a.go=null;
   if(a.go&&dist(a,a.go)<.18)a.go=null;
   this.move(a,axis||(a.go&&to(a,a.go)),dt);
   this.move(b,this.yard?this.yardBot(b):this.rival(b),dt);
   let d=dist(a,b);
   if(d<.59&&a.y<.5&&b.y<.5){
    let v=d?to(a,b):{x:1,z:0};
    for(let p of this.p){let n=(p.i-.5)*(.59-d);p.x+=v.x*n;p.z+=v.z*n}
   }
   this.physics(dt);
   if(this.event||++this.tick%2===0)this.frame();
 }
 // Show the follow-through without opening a second scoring window.
 coast(dt){
   if(!this.event)return;
   this.t+=dt;
   for(const a of this.p){a.queue=null;a.go=null;this.move(a,null,dt)}
   this.physics(dt);
   if(!this.yard&&++this.tick%2===0)this.frame();
 }
 frame(){
   this.record.push({p:this.p.map(a=>({...a,hold:this.o[a.held]?.k||'',jump:a.y})),o:this.o.map(o=>({...o})),t:this.t});
   if(this.record.length>97)this.record.shift();
 }
}
global.TC={Court,ruling,recount,keys,dist,to,clamp,unit};
})(typeof window==='undefined'?globalThis:window);
