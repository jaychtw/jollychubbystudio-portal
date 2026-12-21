// Deterministic 120 Hz simulation, independent of the renderer and audio clock.
(function () {
  const limit=90, finish=1050, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const specs=[
    // speed m/s, lateral speed m/s, damage multiplier, half width, sprint duration
    [13.85,7.75,.90,.51,2.5],[14.45,8.50,1.17,.65,2.3],[13.35,7.05,.62,.68,2.9],
    [13.70,9.55,.99,.56,2.65],[14.15,7.30,.77,.53,2.42]
  ];
  const zones=[0,165,340,495,704,864,1050];
  const hazards=[];
  const add=(s,x,type,w=.7)=>hazards.push({s,x,type,w});
  // Positive and negative offsets indicate counterposed alternative lines.
  const plan=[
    [29,0,'pad'],[51,-2.2,'box'],[66,1.4,'box'],[84,-1.65,'pad'],[104,0,'box'],[104,2.3,'box'],[127,-2,'arm'],[143,1.9,'med'],
    [172,-1.8,'pad'],[197,-1.8,'box'],[197,-.25,'box'],[221,2,'arm'],[239,.1,'med'],[253,-2.5,'box'],[269,1.8,'ramp'],[279,1.85,'box'],[279,-.15,'box'],[302,-2,'arm'],[317,2.25,'pad'],
    [350,1.9,'box'],[367,-2,'pad'],[389,.2,'box'],[389,-2.35,'box'],[407,1.9,'med'],[425,2,'arm'],[444,-.9,'ramp'],[454,-1.8,'box'],[454,-.15,'box'],[476,2.1,'pad'],
    [505,-2,'arm'],[522,2,'arm'],[542,-1.85,'med'],[555,1,'box'],[571,-1.2,'pad'],[591,-2,'arm'],[610,.3,'box'],[610,2.7,'box'],[629,-2.3,'ramp'],[640,-2,'box'],[640,0,'box'],[660,2,'arm'],[679,-.9,'med'],
    [714,.5,'pad'],[731,-1.7,'box'],[749,2,'arm'],[766,-1.55,'ramp'],[776,-2.6,'box'],[776,-.55,'box'],[800,.75,'box'],[820,-2,'arm'],[843,2,'med'],
    [872,-1.8,'pad'],[900,0,'box'],[917,2,'arm'],[938,-1.6,'pad'],[955,1.9,'box'],[955,-.55,'box'],[976,2.25,'med'],[991,-1.55,'ramp'],[1001,-1.55,'box'],[1001,.2,'box'],[1021,1.25,'pad']
  ];
  for(const [s,x,k] of plan)add(s,x,k,({box:.68,arm:1.35,pad:1,med:.63,ramp:1.1})[k]);
  function obstacle(o,t){
    if(o.type!=='arm') return o;
    const swing=Math.sin(t*2.4+o.s*1.172);
    const w=1.22+1.02*swing;
    return {x:Math.sign(o.x)*(4.25-w),w};
  }
  class Race {
    constructor(id,emit=()=>{}){
      this.id=id; this.emit=emit; this.time=0;this.finished=false;this.place=5;this.zone=0;
      this.objects=hazards.map(o=>({...o,used:0}));this.result=null;
      this.racers=[];this.boosts=this.jumps=this.hits=0;
      for(let i=0;i<8;i++){
        let type=i===0?id:i<=id?i-1:i;
        const [base,steer,damage,radius,tank]=specs[[0,1,2,3,4,0,1,3][type]];
        this.racers.push({i,type,base,steer,damage,radius,tank,
          s:[0,5.5,8.2,12.4,16.8,-2,-4.9,-8][i],x:[0,2.38,-1.62,.24,-2.9,-2.7,2.5,.1][i],
          speed:0,dx:0,y:0,dy:0,integrity:100,fuel:1,surge:0,stun:0,immune:0,
          hop:0,bump:0,tired:0,onBoost:false,done:0,lean:0,tilt:0,roll:0,flip:0,avoid:0
        });
      }
      this.me=this.racers[0];
    }
    launch(r,v,ramp=false){
      if(r.y>0||r.hop>0&&!ramp)return;
      r.dy=v;r.hop=ramp?1.05:1.1;
      if(ramp){r.surge=1.55;r.flip=1;}
      if(!r.i){this.jumps++;this.emit('jump',ramp);}
    }
    hit(r,amount,kick,kind){
      if(r.immune>0)return;
      const loss=Math.min(r.integrity,Math.round(r.damage*amount));
      r.integrity-=loss;r.immune=.86;r.stun=.28;r.bump=.45;r.surge=0;
      r.speed*=kind==='box'?.57:.74;r.dx=kick;
      if(!r.i){this.hits++;this.emit('hit',loss,kind);}
    }
    cpu(r,h){
      const {time:t,me:p}=this,i=r.i;
      let target=Math.sin(t*.76+i*19)*1.2+Math.cos(t*.37+i*7)*1.65;
      let jump=false;
      for(let o of this.objects){
        let d=o.s-r.s;
        if(d<-.65)continue;if(d>12.4) break;
        if(o.type==='med')continue;
        if(o.type==='pad'||o.type==='ramp'){
          if(Math.abs(o.x-r.x)<2.35)target=o.x;
          break;
        }
        // A rival commits to one evasive line, including when a block is paired.
        const ob=obstacle(o,t+d/14);
        if(Math.cos(i*23+o.s*1.14)>.80)break;
        const obj=this.objects.filter(e=>e.s===o.s).map(e=>obstacle(e,t+d/14));
        const candidates=[-3,-1.45,0,1.45,3].filter(x=>obj.every(b=>Math.abs(x-b.x)>b.w+r.radius+.14));
        candidates.sort((a,b)=>Math.abs(a-r.x)-Math.abs(b-r.x));
        if(candidates.length)target=candidates[0];
        if(d<5&&d>2.7&&Math.abs(ob.x-r.x)<ob.w+.55&&(i+o.s)%4===1)jump=true;
        break;
      }
      const skill=[0,1,.98,.955,.93,.91,.96,.945][i];
      const gap=p.s-r.s;
      const catchUp=clamp((gap+4)*.043,-1.28,2.65);
      const pace=14.65*skill+catchUp+Math.sin(t*.72+i*3.1)*.74+(gap>18&&i<4?.62:0);
      if(jump)this.launch(r,7.65);
      r.avoid-=h;
      const inPack=this.racers.find(b=>b!==r&&b.s>r.s&&b.s-r.s<2.95&&Math.abs(b.x-r.x)<1.2);
      if(inPack&&r.avoid<=0){r.avoid=.44;r.away=inPack.x>0?-1:1;}
      if(r.avoid>0)target=clamp(r.x+r.away*1.25,-3.1,3.1);
      return {axis:clamp((target-r.x)*.98,-.86,.86),pace};
    }
    step(h,input){
      if(this.finished)return;
      this.time+=h;const p=this.me;
      for(const r of this.racers){
        if(r.done){r.s=Math.min(finish+8,r.s+10*h);continue;}
        const ai=r.i?this.cpu(r,h):null;
        if(!r.i){
          // Following a competitor is risky, but their wake tops up boost.
          const draft=this.racers.some(b=>b.i&&!b.done&&b.s>p.s+1.1&&b.s<p.s+7.4&&Math.abs(b.x-p.x)<.94&&p.y<.3);
          p.draft=draft&&!input.boost&&p.speed>9;
        }
        for(const k of ['stun','immune','hop','bump','surge','tired'])r[k]=Math.max(0,r[k]-h);
        const axis=ai?ai.axis:input.axis||0,brake=!ai&&input.brake;
        if(!ai&&input.jump)this.launch(r,7.65);
        const boost=!ai&&input.boost&&r.fuel>0&&r.tired===0&&r.stun===0&&!brake;
        if(boost){
          r.fuel=Math.max(0,r.fuel-h/r.tank);
          if(!r.onBoost){this.emit('boost');this.boosts++;}
          if(!r.fuel)r.tired=1.2;
        }else if(!input.boost||ai)r.fuel=Math.min(1,r.fuel+h*(r.draft?.22:.078));
        r.onBoost=!!boost;
        let max=(ai?ai.pace:r.base)+(boost?6.85:0)+(r.surge>0?(ai?3.5:5.75):0);
        if(brake)max=6.4;
        if(r.stun>0)max=Math.min(max,8);
        r.speed+=clamp(max-r.speed,-h*(brake?18:7.8),h*(boost||r.surge>0?17:10.2));
        const bend=(frame(r.s+1).yaw-frame(r.s-1).yaw)*.5;
        r.dx+=(axis*r.steer+bend*r.speed*r.speed*.105-r.dx)*(1-Math.exp(-h*(r.bump>.22?3.4:r.y>0?7:12.8)));
        r.lean+=(r.dx/r.steer-r.lean)*(1-Math.exp(-h*9));
        const maxX=4.08-r.radius;
        r.x+=r.dx*h;
        if(Math.abs(r.x)>maxX){
          const sign=Math.sign(r.x);
          r.x=sign*maxX;
          if(Math.abs(r.dx)>3.8&&r.speed>5)this.hit(r,6,-sign*4.1,'rail');
          r.dx=-sign*2.1;
        }
        r.s+=r.speed*h*(1-clamp(r.x*bend,-.08,.08));
        if(r.y>0||r.dy>0){
          r.dy-=h*19.8;r.y+=h*r.dy;
          if(r.flip)r.roll=Math.min(Math.PI*2,r.roll+h*7.2);
          if(r.y<=0){
            r.y=r.dy=r.flip=r.roll=0;r.tilt=.15;
            if(!ai)this.emit('land');
          }
        }
        r.tilt*=Math.exp(-11*h);
        for(const o of this.objects){
          if(o.s-r.s>1.2)break;
          if(r.s-o.s>1.4||(o.used&(1<<r.i)))continue;
          const ob=obstacle(o,this.time);
          if(Math.abs(ob.x-r.x)>ob.w+r.radius*.82)continue;
          if(o.type==='box'||o.type==='arm'){
            if(r.y>(o.type==='arm'?.92:1.03)||Math.abs(r.s-o.s)>.85)continue;
            this.hit(r,o.type==='box'?13:16,r.x>ob.x?5:-5,o.type);
          }else if(o.type==='pad'&&r.y<.35){
            r.surge=1.65;r.fuel=Math.min(1,r.fuel+.35);
            if(!ai)this.emit('pad');
          }else if(o.type==='ramp'&&r.y<.12){
            if(r.s<o.s-.25)continue;
            this.launch(r,9.05,true);
          }else if(o.type==='med'&&r.y<1.48){
            const restore=Math.min(100-r.integrity,15);
            r.integrity+=restore;r.fuel=Math.min(1,r.fuel+.2);
            if(!ai)this.emit('repair',restore);
          }else continue;
          o.used|=1<<r.i;
        }
        if(r.s>=finish){r.done=this.time-(r.s-finish)/Math.max(r.speed,1);}
      }
      for(let i=1;i<this.racers.length;i++){
        const r=this.racers[i];
        if(p.done||r.done||Math.abs(p.s-r.s)>1.05||Math.abs(p.y-r.y)>.76)continue;
        const dx=p.x-r.x, overlap=p.radius+r.radius-Math.abs(dx);
        if(overlap<=0)continue;
        const sign=dx>=0?1:-1;
        p.x=clamp(p.x+sign*overlap*.34,-3.45,3.45);
        r.x=clamp(r.x-sign*overlap*.76,-3.38,3.38);
        r.dx=-sign*3.7;
        if(p.s<r.s&&p.speed-r.speed>5&&p.immune<=0){
          if(p.onBoost||p.surge>0){r.speed*=.69;p.immune=.3;this.emit('pass');}
          else this.hit(p,3,sign*3.5,'bag');
        }
      }
      // Keep rival wheelbases apart. Resolve the smaller penetration first so
      // two bags following the same line queue up rather than swapping lanes.
      for(let pass=0;pass<2;pass++)for(let i=1;i<7;i++)for(let j=i+1;j<8;j++){
        const a=this.racers[i],b=this.racers[j];
        if(a.done||b.done||Math.abs(a.y-b.y)>.86)continue;
        const gap=a.s-b.s,dx=a.x-b.x;
        const depth=1.08-Math.abs(gap),side=a.radius+b.radius+.13-Math.abs(dx);
        if(depth<=0||side<=0)continue;
        if(side<depth){
          const offset=(dx<0?-1:1)*side*.51;
          a.x=clamp(a.x+offset,-3.33,3.33);
          b.x=clamp(b.x-offset,-3.33,3.33);
        }else{
          const rear=gap>0?b:a,front=gap>0?a:b;
          rear.s=front.s-1.08;
          rear.speed=Math.min(front.speed+.2,rear.speed);
        }
      }
      const before=this.place;
      this.place=1+this.racers.slice(1).filter(r=>p.done?r.done&&r.done<p.done:r.s>p.s).length;
      if(this.place<before&&this.time>1)this.emit('pass');
      if(this.zone<5&&p.s>zones[this.zone+1]){this.zone++;this.emit('gate',this.zone);}
      if(this.time>=limit-10&&this.time-h<limit-10)this.emit('alert');
      if(!p.integrity||p.done||this.time>=limit){
        this.finished=true;
        const outcome=!p.integrity?'broken':p.done&&p.done<=limit?'boarded':'late';
        const score=outcome==='boarded'?Math.round((9-this.place)*500+p.integrity*36+(limit-p.done)*80):0;
        this.result={outcome,score,place:this.place,time:p.done||this.time,integrity:p.integrity};
        this.emit('finish',this.result);
      }
    }
  }
  Object.assign(window,{Race,course:{limit,finish,zones,hazards,obstacle,specs}});
})();
