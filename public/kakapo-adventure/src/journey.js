/* Simulation. Fixed 1/120 s steps, metres, seconds, and no rendering dependencies. */
(function(g){
'use strict';
const {min,max,abs,sin,cos,PI}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,t)=>a+(b-a)*t;
const panelSeconds=3;
const crossings=[{d:620,x:1.1024},{d:826,x:-1.1024},{d:970,x:0}];
const checkpoints=[0,504,1116,1780];
const rampHeight=(s)=>.64*clamp((s+4.4)/4.4)**1.45;
function route(){
  const items=[];
  const put=(type,d,x,w,h,extra={})=>items.push({type,d,x,w,h,...extra});
  const fruit=(d,x,y=.41)=>put('berry',d,x,.48,y);
  const lane=i=>[-2.08,0,2.08][i];
  // Each row has a visual lead-in, a decision, and a clear run-out.
  function ramp(d,i,over='log',full=false){
    const x=lane(i);
    put('ramp',d,x,1.02,.64,{full});
    if(full)put('fence',d+6,0,3.68,1.08,{full:true});
    else put(over,d+6,x,1.32,.77);
    fruit(d-8,x);fruit(d+3,x,1.86);fruit(d+8,x,2.22);fruit(d+13,x,1.87);
  }
  function pair(d,i,kind='mud',two=false){
    const x=lane(i),w=kind==='snare'?.67:.97;
    put(kind,d,x,w,kind==='log'?.54:kind==='root'?.31:.19);
    if(two)put(kind==='mud'?'root':'mud',d+1.8,lane((i+1)%3),.92,.23);
    const safe=lane((i+2)%3);fruit(d-5,safe);fruit(d,safe);fruit(d+5,safe);
  }
  const moving=(d,s,kind)=>put(kind,d,3.6*s,.62,kind==='dog'?.85:.31,{side:s});
  function bridge(index){
    const {d,x}=crossings[index];put('bridge',d,x,1.29,.04);
    for(const f of [-5,0,5])fruit(d+f,x);
  }
  [16,21,26].forEach(d=>fruit(d,0));
  ramp(52,1);pair(89,1);pair(122,2,'root');ramp(163,0);
  pair(199,0,'mud',true);pair(234,2,'snare');ramp(279,2);
  pair(319,2,'log',true);pair(350,0);ramp(386,1);pair(425,1,'snare');ramp(465,2);
  pair(532,2);ramp(573,1,'log',true);bridge(0);
  moving(654,-1,'dog');pair(680,2,'root');ramp(714,0,'log',true);
  pair(754,0,'mud',true);moving(784,1,'dog');bridge(1);
  ramp(867,2,'log',true);moving(904,1,'dog');pair(931,1,'mud',true);
  bridge(2);pair(1002,0,'root');ramp(1040,1,'log',true);moving(1085,-1,'dog');
  pair(1140,1,'root',true);ramp(1178,0);moving(1211,-1,'stoat');
  pair(1242,0,'snare',true);ramp(1276,2);pair(1310,2,'log');
  moving(1340,1,'stoat');ramp(1375,1);pair(1410,1,'root',true);
  moving(1441,-1,'stoat');ramp(1479,0);pair(1513,0,'mud',true);
  pair(1540,2,'snare');ramp(1573,1);moving(1608,1,'stoat');
  pair(1639,1,'log',true);ramp(1676,2);moving(1709,-1,'stoat');ramp(1742,1);
  for(let i=0;i<4;i++)fruit(1760+i*4,0);
  return items.sort((a,b)=>a.d-b.d);
}
function animalX(o,d){
  const f=clamp((d-o.d+20)/31);
  return o.side*(o.type==='dog'?3.73-2.67*smooth((f-.21)/.54):4.5-8.8*smooth((f-.1)/.9));
}
function fresh(quick=false){
  return {phase:quick?'run':'intro',quick,t:0,age:0,step:0,escape:0,clock:0,split:0,runTime:0,
    x:-.94,z:4,y:.395,yaw:0,vx:0,vz:0,vy:0,speed:0,turn:0,stride:0,air:0,glide:0,land:0,wet:0,mud:0,
    look:-1,freeze:0,peck:0,hitTimer:0,snaps:0,rock:0,fall:0,slide:0,stomp:0,open:0,exit:0,shake:0,
    bumps:0,dir:0,bumpTime:2.45,ready:false,wind:0,queued:0,jump:0,distance:0,biome:0,
    danger:0,stun:0,pips:0,rush:0,boost:0,berry:0,flight:false,onRamp:false,release:0,
    tracks:route(),notice:'',ttl:0,recaps:0,prior:0,scoreAt:0,launch:0,fx:0,blink:0,boom:0,best:false,
    checkpoint:{berry:0,pips:0},slideTime:0,hold:0,guide:0,retry:0};
}
class Journey{
  constructor(emit=()=>{}){this.emit=emit;this.reset()}
  reset(quick=false){this.s=fresh(quick);if(quick)this.startRun()}
  enter(phase){this.s.phase=phase;this.s.age=0;this.s.ttl=0;this.emit('phase',phase)}
  say(key,duration=1.6){this.s.notice=key;this.s.ttl=duration}
  step(step){this.s.step=step;this.s.age=0;this.s.ttl=0}
  skip(){if(this.s.phase==='intro'){this.enter('van');if(this.s.prior<3)this.emit('clang')}}
  startRun(){
    const s=this.s;this.enter('run');Object.assign(s,{z:0,x:0,y:0,vx:0,vz:0,vy:0,yaw:0,air:0,glide:0,look:0,land:1,wet:1,speed:9.9,shake:0,exit:1,freeze:0});
    this.emit('land');this.say('logging',2.5)
  }
  recover(){
    const s=this.s;this.enter('run');
    // The stopwatch continues. Pickups since the checkpoint are rolled back.
    Object.assign(s,{distance:checkpoints[s.biome],x:0,y:0,vx:0,vy:0,turn:0,rush:0,stun:0,danger:0,speed:9.9,glide:0,air:0,boost:0,release:0,onRamp:false,flight:false,queued:0,freeze:0,hold:0,retry:0,shake:0,mud:0,...s.checkpoint});
    for(const o of s.tracks)if(o.d>=s.distance){o.used=false;o.bumped=false;o.warn=false}
    this.say('again')
  }
  tick(dt,i){
    const s=this.s;
    s.t+=dt;s.age+=dt;s.ttl=max(0,s.ttl-dt);
    for(const key of ['boost','rush','stun','release','queued','blink','hold','retry','boom'])s[key]=max(0,s[key]-dt);
    s.shake=max(0,s.shake-dt*3.1);s.land=max(0,s.land-dt*5);
    if(s.phase==='intro'){
      const panel=min(3,Math.floor((s.age+1e-9)/panelSeconds));
      if(s.prior!==panel){s.prior=panel;this.emit(['','click','rustle','clang'][panel])}
      if(i.hop||i.peck||s.age+1e-9>=4*panelSeconds)this.skip();
    }else if(s.phase==='van'){
      s.escape+=dt;this.van(dt,i);
    }else if(s.phase==='leap'){
      const u=clamp(s.age/2);s.exit=smooth(u);s.open=1;s.y=.83+sin(u*PI)*.36-.83*u*u;
      s.x=.17*(1-u);s.z=.176-3.75*u*u;s.glide=clamp(u*7);s.air=1;s.wet=u;s.yaw=0;s.look=0;
      if(u>=1)this.startRun()
    }else if(s.phase==='run'){
      s.runTime+=dt;this.race(dt,i)
    }else if(s.phase==='caught'){
      s.runTime+=dt;s.freeze=smooth(s.age*4);s.speed=0;s.air=s.glide=0;s.y=0;
      if(s.age>1.66)this.recover()
    }else if(s.phase==='home'){
      const u=clamp(s.age/2.9);s.speed=1.5*(1-u);s.stride+=dt*s.speed*11;
      s.land=0;s.glide=0;s.air=0;s.turn=0;s.mud=max(0,s.mud-dt*.46);s.look=-.32*smooth(s.age/2);
      if(s.age>7.2||s.age>1.5&&(i.hop||i.peck))this.enter('result')
    }
    s.clock=s.escape+max(0,s.runTime-s.berry*.5);
  }
  van(dt,i){
    const s=this.s,k=s.step;
    s.look=mix(s.look,k===0?-.98+.26*sin(s.t*1.5):k===2?-.45:k===4?-.72:0,dt*5);
    s.rock*=Math.exp(-7*dt);s.speed=0;
    if(k===0){
      s.bumpTime-=dt;
      if(s.bumpTime<.8&&!s.ready){this.emit('rumble');s.ready=true}
      if(abs(i.x)>.32)s.rock=mix(s.rock,i.x,dt*13);
      if((i.left||i.right)&&s.bumpTime<.86){s.dir=i.left?-1:1;s.wind=.95}
      s.wind-=dt;
      if(s.bumpTime<=0){
        s.bumpTime=2.52;s.ready=false;s.shake=1;this.emit('bump');
        let dir=abs(i.x)>.26?Math.sign(i.x):s.wind>0?s.dir:0;
        if(dir&&(!s.bumps||dir!==s.lastRock)){
          s.lastRock=dir;s.rock=dir;s.bumps++;this.emit('wire');
          if(s.bumps>=2)this.step(1)
        }else this.say(s.bumps?'reverse':'timing',1.3)
      }
    }else if(k===1){
      s.fall=clamp(s.age/1.06);s.freeze=sin(s.fall*PI);
      if(s.age>.7&&!s.drop){s.drop=true;s.shake=1;this.emit('clang')}
      if(s.fall===1){s.x=-.75;s.z=3.4;s.y=0;s.freeze=0;this.step(2)}
    }else if(k===2||k===4){
      const hook=k===2,tx=hook?.74:-.38,tz=hook?2.87:.98;
      // Forward assist in the confined bay. Steering is always available.
      const near=()=>Math.hypot(s.x-tx,(s.z-tz)*.78)<(hook?.48:.57);
      const forward=i.z||(!i.back?clamp((s.z-tz)*2):0);
      s.vx=mix(s.vx,i.x*1.12,1-Math.exp(-dt*12));s.vz=mix(s.vz,-1.13*forward,1-Math.exp(-dt*10));
      if(s.hitTimer<=0){
        const px=s.x,pz=s.z;
        if(hook&&s.z>2.91&&s.x<-.44){s.vx=0;s.vz=-1.05}
        s.x=clamp(s.x+s.vx*dt,hook?-.97:-.79,hook?.84:1.02);
        s.z=clamp(s.z+s.vz*dt,hook?2.76:.97,hook?3.48:2.88);
        s.speed=Math.hypot(s.x-px,s.z-pz)/dt;
      }
      s.stride+=s.speed*dt*13;
      s.yaw=mix(s.yaw,near()?(hook?-1.0:.04):-s.vx*.78,dt*8);
      s.near=near();s.turn=s.vx*.38;
      if(hook){
        if(i.peck&&!s.near)this.say('closer',1.25);
        if(i.peck&&s.near&&s.snaps<3)s.queued=.41;
        if(s.queued>0&&s.hitTimer<=0){s.hitTimer=.34;s.queued=0;s.px=s.x;s.pz=s.z}
        if(s.hitTimer>0){
          let before=s.hitTimer;s.hitTimer=max(0,s.hitTimer-dt);s.peck=s.hitTimer?1-s.hitTimer/.34:0;
          const aim=smooth((1-s.hitTimer/.34)*2.6);s.x=mix(s.px,.54,aim);s.z=mix(s.pz,2.96,aim);s.yaw=-1.0;s.look=0;s.turn=0;
          if(before>.17&&s.hitTimer<=.17){s.snaps++;s.shake=.22;this.emit('peck')}
          if(s.hitTimer<=0&&s.snaps>=3){this.emit('twang');s.near=false;this.step(3)}
        }
      }else if(i.hop){
        if(s.near){this.step(5);s.fromX=s.x;s.fromZ=s.z;this.emit('hop')}
        else this.say('tyreNear')
      }
    }else if(k===3){
      s.slide=clamp((s.age-.45)/1.12);s.yaw*=Math.exp(-dt*3);s.turn=0;
      if(s.slide>.6&&!s.impact){s.impact=true;s.shake=.87;this.emit('clang')}
      if(s.slide>=1){this.step(4);s.vx=s.vz=0;s.near=false}
    }else if(k===5||k===7||k===9){
      const u=clamp(s.age/(k===5?.47:k===7?.66:.48));s.air=sin(u*PI);s.yaw*=Math.exp(-10*dt);s.turn=0;
      if(k===5){s.y=.26*u+.32*s.air;s.x=mix(s.fromX,-.38,smooth(u));s.z=mix(s.fromZ,.73,smooth(u))}
      if(k===7){s.y=.26+.57*u+.34*s.air;s.x=mix(-.38,0,smooth(u));s.z=mix(.73,.46,smooth(u));s.glide=s.air*.51}
      if(k===9){s.y=.83+.34*s.air}
      if(u>=1){s.air=0;s.land=1;this.emit(k===9?'clang':'land');this.step(k+1)}
    }else if(k===6||k===8){if(i.hop){this.emit('hop');this.step(k+1)}}
    else if(k===10){
      s.stomp=smooth(s.age*7);s.open=smooth((s.age-.19)/1.2);
      s.y=.83-.83*smooth((s.age-.12)/.56);s.x=.17*smooth(s.age/.54);s.z=.46+.22*smooth(s.age/.56);s.air=sin(PI*clamp(s.age/.67));s.glide=.64*s.air;
      if(s.age>.62&&!s.bumped){s.bumped=true;s.land=1;this.emit('doors');s.shake=.9}
      if(s.open>=1)this.step(11)
    }else if(k===11){
      s.launch=clamp(s.launch+(i.held?dt:-dt*2),0,.36);s.z=.68-s.launch*1.4;s.speed=i.held?1.4:0;s.stride+=dt*s.speed*13;
      if(s.launch>=.36){s.doorWait=s.age;s.split=s.escape;this.enter('leap');this.emit('leap')}
    }
  }
  collision(o){
    const s=this.s;if(s.stun>0||o.bumped)return;o.bumped=true;
    s.danger++;s.shake=1;s.stun=.94;s.mud=1;s.rush=s.boost=0;s.speed=3.1;
    this.emit('crash',o.type);
    if(s.danger>=3){s.recaps++;this.enter('caught');return}
    if(o.full){s.retry=1.4;this.say('clearFence',2.5)}
    else this.say(s.danger===2?'danger':'nearVan',2)
  }
  race(dt,i){
    const s=this.s;
    if(s.retry>0){
      s.speed=0;s.freeze=.74;
      if(s.retry<=dt){s.retry=0;s.freeze=0;s.distance=s.restartD;s.x=s.restartX;s.vx=s.vy=s.y=s.air=s.glide=0;s.flight=false;
        s.tracks.forEach(o=>{if(o.d>=s.distance)o.bumped=false})}
      return
    }
    if(i.hop)s.queued=.19;
    if(i.released&&s.flight&&s.vy<0&&s.y<.59&&s.glide>.4)s.release=.37;
    const brake=s.stun>0?.43:1;
    const target=9.9*brake*(1+s.glide*.35+(s.rush>0?.29:0)+(s.boost>0?.23:0));
    s.speed=mix(s.speed,target,1-Math.exp(-5.7*dt));
    s.vx=mix(s.vx,i.x*(s.air?3.45:6.35),1-Math.exp(-(s.air?5.4:12.8)*dt));s.turn=s.vx/6.35;
    s.x=clamp(s.x+s.vx*dt,-3.18,3.18);s.yaw=-.33*s.turn;
    const old=s.distance;s.distance+=dt*s.speed;
    s.wet=1-smooth((s.distance-508)/990)*.78;s.mud=max(0,s.mud-dt*.128);
    s.stride+=dt*s.speed*3.36;s.look=.07*sin(s.t*3.1);
    if(s.distance>=checkpoints[s.biome+1]&&s.biome<2){
      s.biome++;s.checkpoint={berry:s.berry,pips:s.pips};s.danger=0;this.say(s.biome===1?'creek':'ridge',2.4);this.emit('zone')
    }
    let floor=0,ramp=false;
    for(const o of s.tracks){
      if(o.d>s.distance+5)break;if(o.type!=='ramp'||o.d<old-.1||abs(o.x-s.x)>o.w)continue;
      if(s.distance>=o.d-4.4){ramp=true;floor=rampHeight(s.distance-o.d)}
      if(old<o.d&&s.distance>=o.d&&s.y<.95){
        s.y=.64;s.vy=5.7;s.air=1;s.flight=true;s.queued=0;this.emit('lift')
      }
    }
    s.onRamp=ramp;
    if(s.queued>0&&!s.air&&!ramp){s.vy=4.48;s.air=1;s.flight=false;s.queued=0;this.emit('hop')}
    if(s.air){
      const glide=!!(s.flight&&i.held);
      const prev=s.glide;s.glide=mix(s.glide,glide?1:0,1-Math.exp(-dt*12));
      if(prev<.55&&s.glide>=.55){s.danger=0;this.emit('wings')}
      s.vy-=dt*(glide?11.7:23.8);
      if(glide)s.vy=max(s.vy,-2.52);
      s.y+=s.vy*dt;
      if(s.y<=floor&&s.vy<0){
        s.y=floor;s.land=1;s.air=0;s.glide=0;s.vy=0;this.emit('land');
        const soft=s.tracks.some(o=>o.type==='mud'&&abs(o.d-s.distance)<1.7&&abs(o.x-s.x)<o.w+.1);
        if(s.release>0&&!soft&&!s.stun){s.boost=.97;s.blink=.38;this.say('burst',1);this.emit('burst')}
        s.release=0;s.flight=false
      }
    }else s.y=floor;
    for(const o of s.tracks){
      const dz=o.d-s.distance;if(dz>24)break;if(dz< -7.2||o.type==='ramp'||o.used)continue;
      const a=o.type==='stoat'||o.type==='dog';
      if(a&&dz<16&&!o.warn){o.warn=true;this.emit(o.type)}
      const dx=abs(s.x-(a?animalX(o,s.distance):o.x));
      if(o.type==='berry'){
        if(abs(dz)<.66&&dx<.63&&abs(s.y+.35-o.h)<.76){
          o.used=true;s.pips++;s.berry++;this.emit('berry',s.pips);
          if(s.pips===3){s.pips=0;s.danger=0;s.rush=2;s.blink=.42;this.say('rush',1.15);this.emit('rush')}
        }
      }else if(o.type==='bridge'){
        if(abs(dz)<5.8&&dx>o.w&&s.y<.13)this.collision(o)
      }else if(dx<o.w+.09&&abs(dz)<(o.type==='mud'?1.34:.42)&&s.y<o.h){
        if(o.full){s.restartD=o.d-24;s.restartX=0}
        this.collision(o)
      }
      if(s.phase!=='run'||s.retry>0)return;
    }
    if(s.distance>1560&&s.boom<=0){s.boom=1.74;this.emit('boom')}
    if(s.distance>=1780){s.distance=1780;this.enter('home');this.emit('home')}
  }
}
g.KapoGame={Journey,animalX,checkpoints,crossings,rampHeight,clamp,mix,smooth}
})(typeof window==='object'?window:globalThis);
