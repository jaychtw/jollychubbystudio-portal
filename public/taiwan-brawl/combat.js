/* Taiwan Brawl • deterministic 60 Hz duel simulation.
   new BrawlSim(leftId, rightId, { cpu: [0,2], seed, time:99, practice:false, meter:[0,0] })
   step(leftButtons, rightButtons) takes held inputs and returns this tick's events.
   No dependencies on browser APIs, graphics, time sources or audio. */
(function(root) {
  "use strict";
  const GROUND=795, LEFT=125, RIGHT=1475, GRAVITY=1.55;
  const EMPTY=Object.freeze({});
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  // Power, speed and reach are also the ratings on the select screen.
  const roster=[
    [3,5,3],[4,4,3],[5,2,4],[4,3,4],
    [3,3,5],[4,2,4],[3,5,3],[2,3,5]
  ].map(([power,speed,reach],i)=>({
    power,speed,reach,walk:7.4+1.18*speed,
    body:[87,102,109,97,94,102,86,92][i],
    height:[500,465,526,510,490,432,502,500][i],
    lag:Math.floor((6-speed)/2)
  }));
  function fighter(side,id,meter) {
    return {
      side,id,stats:roster[id],x:side?1125:475,y:GROUND,vx:0,vy:0,dir:side?-1:1,
      hp:1000,meter:clamp(meter||0,0,3),combo:0,comboTime:0,invuln:0,
      state:'idle',frame:0,pose:'idle',age:0,duration:0,phase:'',move:'',super:false,
      low:false,guarding:false,knock:false,stun:0,chain:0,action:null,
      last:{},input:{},queue:[],jumpBuffer:0,dashBuffer:0,dashDir:0,tap:0,tapClock:0,
      brain:{next:0,hold:{},recovering:false}, calls:0,
      armor:0,trance:0,stunned:0,sealed:0,full:0,blind:0,blessed:0,glitched:0,
      greenX:null,turret:null,tenacity:0
    };
  }

  // Slots are neutral, forward, down, MAX and (engineer only) back.
  // Directions are sampled on input, so queued specials don't change on release.
  const moves=[
    ['scooter','rush','slide','motorcade'],
    ['tea','flurry','crepe','breakfast'],
    ['slipper','driver','chug','renewal'],
    ['seal','cleave','trance','firewalk'],
    ['whip','egg','parry','register'],
    ['feed','duster','bag','feast'],
    ['volley','glass','strobe','blitz'],
    ['wafer','drone','green','crash','glitch']
  ];
  const timers=['armor','trance','stunned','sealed','full','blind','blessed','glitched','tenacity'];
  const beats=[0,24,48,72,96,116];
  const specials={
    // A staggered convoy keeps pressure after its caller has recovered.
    scooter:{projectile:true,hits:3,gap:9,start:14,speed:24,alt:117,radius:89,damage:183,launch:15,recovery:19},
    rush:{start:7,hits:3,gap:6,drive:365,reach:254,damage:153,launch:15},
    slide:{kind:'low',start:10,drive:395,alt:77,radius:71,damage:133,launch:14,recovery:26},
    // Milk tea and talismans open a second combo; repeat stuns decay.
    tea:{projectile:true,start:12,speed:23,alt:218,radius:60,damage:97,status:'stunned',stun:49,recovery:24},
    flurry:{start:6,hits:5,gap:5,drive:286,reach:276,damage:194,launch:14,recovery:16},
    crepe:{projectile:true,start:10,kind:'overhead',speed:20,alt:260,vy:-7,gravity:0.52,radius:72,damage:128,launch:13},
    // A missed slipper turns around and hits once on the way home.
    slipper:{projectile:true,start:12,speed:24,alt:207,radius:55,damage:130,boomerang:true,launch:16},
    driver:{kind:'grab',start:13,reach:150,drive:107,damage:214,launch:16,recovery:30,push:237},
    chug:{buff:'armor',start:20,window:1,recovery:17},
    seal:{projectile:true,start:11,speed:24,alt:213,radius:53,damage:94,status:'sealed',stun:45,recovery:21},
    cleave:{start:11,kind:'overhead',reach:345,drive:217,damage:188,alt:281,radius:181,launch:22},
    trance:{buff:'trance',start:18,window:1,recovery:19},
    whip:{start:10,reach:556,drive:65,alt:249,radius:114,damage:147,launch:12,recovery:23},
    egg:{projectile:true,start:11,speed:22,alt:202,vy:-9,gravity:0.55,radius:49,damage:113,launch:14},
    parry:{counter:true,start:2,window:15,recovery:21,damage:123,launch:15},
    feed:{projectile:true,hits:2,gap:10,start:14,speed:18,alt:165,vy:-8,gravity:0.39,radius:63,damage:145,status:'full',launch:11},
    duster:{start:9,reach:386,drive:74,alt:393,radius:293,damage:156,launch:24,armor:1},
    bag:{start:13,reach:296,drive:144,kind:'low',alt:117,radius:98,damage:173,launch:17,armor:1},
    volley:{projectile:true,hits:3,gap:6,start:12,speed:27,alt:214,radius:40,damage:128,launch:14,recovery:20},
    glass:{kind:'low',start:9,drive:448,reach:234,alt:88,radius:74,damage:132,launch:15,recovery:27},
    strobe:{counter:true,start:2,window:13,recovery:21,damage:81,status:'blind',stun:30},
    wafer:{projectile:true,start:11,speed:25,alt:244,radius:64,damage:119,launch:14,recovery:22},
    drone:{buff:'turret',start:17,window:1,recovery:19},
    green:{buff:'blessed',start:16,window:1,recovery:18},
    glitch:{projectile:true,start:13,speed:22,alt:181,radius:55,damage:65,status:'glitched',recovery:25},
    // Every super has a distinct opener. On contact, a 120-tick cinematic
    // replaces the attack, with six deterministic damage beats and no clock drain.
    motorcade:{start:7,drive:545,reach:345,damage:395},
    breakfast:{start:8,drive:420,reach:308,damage:409},
    renewal:{start:11,drive:287,reach:182,kind:'grab',damage:441},
    firewalk:{start:8,drive:495,reach:367,damage:399},
    register:{start:9,drive:120,reach:801,damage:378},
    feast:{start:10,drive:239,reach:561,damage:400},
    blitz:{start:7,drive:605,reach:270,damage:380},
    crash:{start:11,drive:80,reach:890,damage:380}
  };

  // Each move has a startup, one or more hit windows and a recovery.
  // Distances are measured from the attacker's center to the nearest hurtbox edge.
  function attackData(f,key,link,variant) {
    const {power:p,reach:r,lag}=f.stats;
    const air=f.y<GROUND || f.vy<0;
    const a={key,pose:key,link,start:5+lag,hits:1,gap:6,window:4,recovery:10,
      reach:188+18*r,alt:294,radius:60,kind:'mid',damage:39+5*p,stun:19,push:48,drive:37,
      heavy:false,special:false,super:false,launch:0,air,connected:false,
      done:0,beat:0,armor:0};
    if(air) {
      const hard=key==='heavy';
      Object.assign(a,{key:hard?'dive':'air',pose:hard?'heavy':'kick',start:hard?7+lag:4,
        window:hard?9:8,reach:217+16*r,alt:hard?148:116,radius:100,
        damage:(hard?75:48)+5*p,stun:hard?22:16,kind:'overhead',drive:0,push:69,
        heavy:hard,recovery:10});
    } else if(key==='light' || key==='low') {
      if(key==='low') Object.assign(a,{pose:'kick',alt:104,kind:'low',reach:194+17*r,stun:18,drive:26});
      else if(link===2) Object.assign(a,{pose:'kick',alt:266,reach:211+17*r,drive:46});
      if(link===2) a.recovery+=5;
    } else if(key==='heavy') {
      Object.assign(a,{start:9+lag,window:5,recovery:18,reach:228+18*r,damage:80+8*p,
        alt:269,radius:88,push:103,heavy:true,drive:77,stun:26});
    } else if(key==='sweep') {
      Object.assign(a,{pose:'kick',start:11+lag,window:5,recovery:21,reach:235+16*r,
        alt:79,radius:75,damage:68+7*p,kind:'low',push:133,drive:70,heavy:true,launch:12});
    } else {
      const move=moves[f.id][variant]||moves[f.id][0];
      Object.assign(a,{key:move,pose:'special',start:12,window:5,recovery:21,drive:0,
        damage:0,alt:241,radius:123,push:173,heavy:true,special:true,
        super:variant===3,stun:25},specials[move]);
      if(a.super) Object.assign(a,{window:7,recovery:28,launch:24});
      if(f.blessed && move==='wafer'){a.speed+=7;a.damage+=48;a.radius+=15}
    }
    if(f.trance){
      if(!a.projectile) a.reach+=146;
      if(a.key==='seal') {a.speed+=6;a.radius+=20}
    }
    a.last=a.start+(a.hits-1)*a.gap;
    a.end=a.last+a.window;
    a.total=a.end+a.recovery;
    return a;
  }

  function state(f,name) {
    f.state=name; f.frame=0; f.age=0; f.phase=''; f.move=''; f.super=false; f.action=null;
  }
  function pose(f,name,duration=0) {
    if(f.pose!==name || f.duration!==duration) f.age=0;
    f.pose=name; f.duration=duration;
  }
  function grounded(f) {return f.y>=GROUND;}
  function canAct(f) {
    return ['idle','step','jump','guard','crouch'].includes(f.state);
  }
  function release(f) {
    state(f,grounded(f)?'idle':'jump');
    pose(f,grounded(f)?'idle':'jump');
    f.low=f.knock=false;
  }

  // Timing is in simulation ticks (60 per second). These affect decisions only.
  // A zero delay keeps Hard's immediate responses and original attack rhythm.
  const cpuPace=[
    {opening:36,rest:13,jitter:12,notice:15,think:22,thinkJitter:16,
      confirm:.04,flurry:.04,defend:.22,guardBreak:.12,farSuper:.18,farSpecial:.16,nearSuper:.14,nearSpecial:.12},
    {opening:26,rest:9,jitter:13,notice:9,think:16,thinkJitter:11,
      confirm:.22,flurry:.12,defend:.42,guardBreak:.32,farSuper:.34,farSpecial:.23,nearSuper:.28,nearSpecial:.17},
    {opening:0,rest:0,jitter:0,notice:0,think:7,thinkJitter:5,
      confirm:.74,flurry:.24,defend:.72,guardBreak:.8,farSuper:.74,farSpecial:.33,nearSuper:.66,nearSpecial:.21}
  ];

  class BrawlSim {
    constructor(id0=0,id1=1,opts={}) {
      const meter=opts.meter||[0,0];
      this.fighters=[fighter(0,id0,meter[0]),fighter(1,id1,meter[1])];
      this.cpu=opts.cpu?opts.cpu.slice():[0,2]; this.seed=(opts.seed??31337)>>>0;
      this.winner=null;this.finish='';this.frame=0;this.freeze=0;
      this.practice=!!opts.practice;
      if(this.practice)this.fighters[0].meter=3;
      this.cinematic=null;this.grab=null;
      this.remaining=Math.round((opts.time??99)*60);this.time=Math.ceil(this.remaining/60);
      this.shots=[];this.events=[];this.endFrame=0;
    }
    random() {
      this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;
      return this.seed/4294967296;
    }
    event(type,f,extra) {
      this.events.push({type,id:f.id,side:f.side,x:f.x,y:f.y,dir:f.dir,super:f.super,move:f.move,...extra});
    }
    step(p0,p1) {
      this.events=[];
      const lock=this.cinematic||this.grab;
      if(lock) {
        // Consume held controls but don't leak taps into the wake-up sequence.
        this.fighters[0].last={...p0};this.fighters[1].last={...p1};
        this.frame++;this.sequence(lock);
        if(!this.cinematic&&!this.grab) this.checkWinner();
        return this.events;
      }
      if(this.practice){
        const [player,dummy]=this.fighters;
        player.meter=3;
        if(!dummy.chain&&dummy.state==='idle') dummy.hp=1000;
      }
      if(this.winner===null) {
        for(const f of this.fighters) {
          const level=this.cpu[f.side]||0;
          if(level && this.freeze) continue;
          this.read(f,level?this.bot(f,level):((f.side?p1:p0)||EMPTY));
        }
      }
      if(this.freeze>0) {this.freeze--;return this.events;}
      if(this.winner!==null) {this.settle();return this.events;}
      this.frame++;
      // Determine both facings and movement intentions before advancing either body.
      for(const f of this.fighters) {
        f.frame++;f.age++;
        if(f.invuln) f.invuln--;
        for(const k of timers) if(f[k])f[k]--;
        if(!f.blessed)f.greenX=null;
        if(f.comboTime && !--f.comboTime) f.combo=0;
        if(f.state==='attack' && f.frame>=f.action.total) release(f);
        if(f.state==='dash' && f.frame>=12) release(f);
        if(f.state==='block' && f.frame>=f.stun) release(f);
        if(f.state==='hurt' && !f.knock && f.frame>=f.stun && grounded(f)) release(f);
        if(f.state==='down' && f.frame>=f.stun) {release(f);f.invuln=7;}
        if(canAct(f)) {
          const diff=this.fighters[1-f.side].x-f.x;
          if(Math.abs(diff)>8) f.dir=Math.sign(diff);
          f.chain=0;
        }
      }
      for(const f of this.fighters) this.update(f);
      this.space();
      this.projectiles();
      this.contacts();
      if(!this.cinematic&&!this.grab) {
        if(!this.practice) this.time=Math.max(0,Math.ceil(--this.remaining/60));
        this.checkWinner();
      }
      return this.events;
    }
    checkWinner() {
      if(this.practice)return;
      const [a,b]=this.fighters;
      if(!a.hp || !b.hp || !this.time) {
        this.winner=a.hp===b.hp?2:(a.hp>b.hp?0:1);
        this.finish=!a.hp||!b.hp?'KO':'TIME';
        this.event('ko',this.fighters[this.winner===2?0:this.winner],{winner:this.winner,finish:this.finish});
        this.freeze=this.finish==='KO'?18:7;
        this.shots=[];
      }
    }
    // Input edges survive hitstop. Directional taps and attack buffers expire in game frames.
    read(f,b) {
      const old=f.last;
      const h=+!!b.right-+!!b.left;
      if(h && (h===1?!old.right:!old.left)) {
        if(f.tap===h && f.tapClock>0) {
          f.dashDir=h;f.dashBuffer=6;f.tapClock=0;f.tap=0;
        } else {f.tap=h;f.tapClock=13;}
      }
      if(b.up && !old.up) f.jumpBuffer=7;
      for(const key of ['special','heavy','light']) {
        if(b[key]&&!old[key]) {
          const move=b.down && key!=='special'?(key==='light'?'low':'sweep'):key;
          let variant=0;
          if(key==='special'){
            if(b.heavy) variant=3;
            else if(b.down) variant=2;
            else if(h) variant=h===f.dir?1:4;
            else if(!this.practice) variant=-1; // auto MAX on a neutral input
          }
          f.queue.push({move,variant,ttl:10});
          if(f.queue.length>2) f.queue.shift();
          break;
        }
      }
      f.input={h,up:!!b.up,down:!!b.down,guard:!!b.guard,light:!!b.light};
      f.last={...b};
    }
    update(f) {
      const b=f.input, groundedNow=grounded(f);
      f.guarding=false;
      const queued=f.queue[0],weight=f.full?0.58:1;
      const chase=b.h===f.dir && Math.abs(this.fighters[1-f.side].x-f.x)>280+f.stats.reach*18;
      const key=queued?queued.move:(b.light&&!chase?(b.down?'low':'light'):'');
      const act=f.action;
      // A confirmed jab may link to one more jab, a heavy, or a special.
      // Only a special can cancel a confirmed heavy. A whiff must recover.
      const rekka=act?.key==='flurry' && act.connected && act.beat>=2 && act.beat<5 &&
        key==='special' && queued?.variant===2;
      const chain=rekka || act && act.connected && f.frame>=act.start+2 && f.frame<=act.last+10 &&
        ((act.key==='light'||act.key==='low')?
          (key==='heavy'||key==='sweep'||key==='special'||(act.link<2 && f.frame>=act.start+5)):
          (act.key==='heavy'&&key==='special'));
      const free=canAct(f);
      const dashCancel=f.state==='dash'&&f.frame>=4;
      // Allow three ticks of stagger for chords on separate physical buttons.
      let chord=f.meter>=3 && act && f.frame<=3 &&
        ((act.key==='heavy' && queued?.variant===3)||
         (act.special && !act.super && queued?.move==='heavy' && f.last.special));
      if((free||dashCancel) && groundedNow && f.jumpBuffer && !b.guard) {
        state(f,'jump');pose(f,'jump');f.jumpBuffer=f.dashBuffer=0;f.low=false;
        f.vx=(b.h||0)*(f.stats.walk+5.2)*weight;f.vy=f.full?-20.6:-29.3;
        this.event('jump',f);
      }
      if(key && (free||dashCancel||chain||chord) && !(key==='special' && (f.y<GROUND||f.vy<0)) &&
          !(b.guard && !queued)) {
        if(queued) f.queue.shift();
        this.beginAttack(f,chord?'special':key,chain?act.link+1:1,chord?3:queued?.variant);
      } else if(f.dashBuffer && grounded(f) && !f.vy && free && !b.guard) {
        state(f,'dash');pose(f,'step',12);f.dashBuffer=0;
        f.vx=f.dashDir*(f.dashDir===f.dir?27:22)*weight;f.low=false;
        this.event('dash',f,{dir:f.dashDir});
      }
      if(f.state==='attack') this.attack(f);
      else if(f.state==='dash') f.vx*=0.926;
      else if(f.state==='jump') f.vx=0.888*f.vx+0.112*b.h*(f.stats.walk+5.2)*weight;
      else if(f.state==='hurt'||f.state==='block'||f.state==='down') {
        f.vx*=grounded(f)?0.84:0.952;
      } else {
        f.low=b.down;
        f.guarding=b.guard || b.h===-f.dir;
        const next=b.guard?'guard':b.down?'crouch':b.h?'step':'idle';
        if(f.state!==next) state(f,next);
        pose(f,b.down?'crouch':next);
        f.vx=b.guard||b.down?0:b.h*f.stats.walk*(b.h===f.dir?1:0.76)*weight;
      }
      this.moveBody(f);
      for(const o of f.queue) o.ttl--;
      while(f.queue.length && f.queue[0].ttl<=0) f.queue.shift();
      if(f.jumpBuffer) f.jumpBuffer--;
      if(f.dashBuffer) f.dashBuffer--;
      if(f.tapClock) f.tapClock--;
    }
    beginAttack(f,key,link,variant=0) {
      if(key==='special' && f.glitched){
        f.glitched=0;
        const damage=Math.min(98,f.hp-(this.practice?1:0));
        f.hp-=damage;f.vx=-f.dir*9;f.stun=38;
        state(f,'hurt');pose(f,'hurt',f.stun);
        f.low=false;f.stunned=f.sealed=0;
        this.freeze=8;
        this.event('backfire',f,{move:'glitch',damage,y:f.y-235});
        return;
      }
      if(variant===3||variant===-1) variant=f.meter>=3?3:0;
      const a=attackData(f,key,link,variant);
      state(f,'attack');f.action=a;f.move=a.key;f.super=a.super;
      f.low=a.kind==='low';f.dashBuffer=0;
      if(!a.air) f.vx=0;
      if(a.leap) f.vy=-a.leap;
      if(a.super) {
        if(!this.practice)f.meter=0;
        f.invuln=Math.max(f.invuln,a.start+3);
        this.freeze=Math.max(this.freeze,12);
      }
      if(a.special) this.event('special',f,{move:f.move,heavy:true});
    }
    attack(f) {
      const a=f.action,t=f.frame;
      f.phase=t<a.start?'windup':t<a.end?'active':'recovery';
      if(t<a.start) pose(f,a.air||a.leap?'jump':f.low?'crouch':'guard',a.start);
      else if(t<a.total-5) pose(f,a.pose,a.total-5-a.start);
      else pose(f,a.air?'jump':f.low?'crouch':'guard',5);
      if(!a.air) {
        // Smooth forward commitments. The early frames stay readable as a windup.
        const from=a.leap?0:Math.max(0,a.start-(a.special?6:4));
        const to=a.end-1;
        const u=clamp((t-from)/(to-from),0,1),v=clamp((t+1-from)/(to-from),0,1);
        if(!a.counter || t<a.end)f.vx=f.dir*a.drive*(v*v*(3-2*v)-u*u*(3-2*u));
        else f.vx*=0.87;
      }
      if(t>=a.start && t<=a.last && (t-a.start)%a.gap===0) {
        a.beat=1+(t-a.start)/a.gap;
        if(a.buff) this.buff(f,a);
        else if(a.projectile) this.fire(f,a,f.x+f.dir*(a.key==='scooter'?-95:137),f.y-a.alt);
        else if(!a.counter) {
          this.event('swing',f,{x:f.x+f.dir*a.reach*0.76,y:f.y-a.alt,
            move:a.key,heavy:a.heavy,beat:a.beat});
        }
      }
    }
    fire(f,a,x,y,dir=f.dir) {
      const vy=a.key==='volley'?(a.beat-2)*2.25:(a.vy||0);
      const shot={
        id:f.id,side:f.side,x,y,dir,vx:dir*a.speed,vy,r:a.radius,age:0,super:false,
        beat:a.beat,data:a,move:a.key
      };
      this.shots.push(shot);
      this.event('shot',f,{x,y,dir,move:a.key,heavy:true,beat:a.beat,super:false});
    }
    buff(f,a) {
      const status=a.buff;
      let duration=0;
      switch(status) {
        case 'armor': duration=111;break;
        case 'trance':
          if(f.hp<=42)return;
          f.hp-=42;this.charge(f,1.6);duration=300;break;
        case 'blessed':f.greenX=f.x;duration=360;break;
        case 'turret':
          duration=210;
          f.turret={x:f.x,y:GROUND-373,life:duration,dir:f.dir,delay:26};
          break;
      }
      if(status!=='turret')f[status]=duration;
      this.event('buff',f,{status,duration});
    }
    moveBody(f) {
      f.x=clamp(f.x+f.vx,LEFT,RIGHT);
      if(!grounded(f)||f.vy<0) {
        f.y+=f.vy; f.vy+=GRAVITY;
        if(f.y>=GROUND) {
          f.y=GROUND; f.vy=0;
          if(f.knock) this.fall(f);
          else if(f.state==='jump' || f.action?.air) {
            release(f);this.event('land',f);
          } else if(f.action?.leap) this.event('land',f);
        }
      }
    }
    space() {
      let [l,r]=this.fighters;
      if(l.x>r.x) [l,r]=[r,l];
      const overlap=(l.stats.body+r.stats.body)*clamp((195-Math.abs(l.y-r.y))/94,0,1)-(r.x-l.x);
      if(overlap>0 && l.state!=='down' && r.state!=='down') {
        const left=clamp(overlap/2,Math.max(0,overlap-(RIGHT-r.x)),Math.min(overlap,l.x-LEFT));
        l.x-=left;r.x+=overlap-left;
      }
    }
    projectiles() {
      for(const f of this.fighters) {
        const t=f.turret,foe=this.fighters[1-f.side];
        if(!t)continue;
        if(--t.life<=0){f.turret=null;continue}
        t.dir=foe.x<t.x?-1:1;
        t.y=GROUND-356+13*Math.sin(this.frame*0.085);
        if(--t.delay<=0) {
          const speed=f.blessed?31:25;
          const vy=clamp((foe.y-210-t.y)*speed/Math.max(70,Math.abs(foe.x-t.x)),-17,17);
          const laser={key:'laser',speed,vy,damage:f.blessed?56:42,radius:27,kind:'mid',
            projectile:true,beat:1,hits:1,stun:13,special:true,push:34,launch:0};
          this.fire(f,laser,t.x,t.y,t.dir);
          t.delay=f.blessed?36:60;
        }
      }
      for(const p of this.shots) {
        p.age++;p.x+=p.vx;p.y+=p.vy;
        if(p.data.gravity){
          p.vy+=p.data.gravity;
          if(p.y>=GROUND-p.r) p.dead=true;
        }
        if(p.data.boomerang) {
          if(!p.returning && (p.age>=28||p.x<42||p.x>1558)) {
            p.returning=true;p.dir*=-1;p.vx*=-1;
          }
          if(p.returning) {
            const owner=this.fighters[p.side];
            p.y+=(owner.y-213-p.y)*0.085;
            if(Math.abs(owner.x-p.x)<36)p.dead=true;
          }
        }
        if(p.x<-p.r || p.x>1600+p.r || p.age>112 || p.y>GROUND+p.r) p.dead=true;
      }
      for(let i=0;i<this.shots.length;i++) {
        const a=this.shots[i]; if(a.dead) continue;
        for(let j=i+1;j<this.shots.length;j++) {
          const b=this.shots[j];
          if(a.side===b.side || b.dead || Math.hypot(a.x-b.x,a.y-b.y)>a.r+b.r) continue;
          a.dead=!a.super||b.super;b.dead=!b.super||a.super;
          this.event('clash',a,{x:(a.x+b.x)/2,y:(a.y+b.y)/2});
          this.freeze=Math.max(this.freeze,3);
          if(a.dead) break;
        }
      }
    }
    contacts() {
      // Collect both contacts from one snapshot so equal-frame trades are symmetric.
      const pending=[];
      for(const src of this.fighters) {
        const dst=this.fighters[1-src.side];
        if(dst.invuln || dst.state==='down' || dst.knock) continue;
        const at=src.action;
        const top=dst.y-dst.stats.height*(dst.low?0.66:1);
        // Tucked legs at the apex clear ordinary punches. Uppercuts still connect.
        const bottom=dst.y-96*clamp((GROUND-dst.y-130)/115,0,1);
        const x=dst.x-src.x,span=x*src.dir;
        let contact=null;
        if(at && !at.projectile && !at.counter && !at.buff &&
            (at.kind!=='grab'||(grounded(dst)&&dst.vy>=0&&dst.state!=='down')) && at.beat && at.beat>at.done &&
            src.frame-at.start-(at.beat-1)*at.gap<at.window &&
            span>=-30 && span<=at.reach+dst.stats.body &&
            src.y-at.alt+at.radius>=top && src.y-at.alt-at.radius<=bottom) {
          at.done=at.beat;
          contact={a:at,beat:at.beat,x:dst.x-src.dir*dst.stats.body*0.78,
            y:clamp(src.y-at.alt,top+12,dst.y-12),dir:src.dir};
        }
        if(!contact) for(const p of this.shots) {
          if(!p.dead && p.side===src.side && Math.abs(p.x-dst.x)<=p.r+dst.stats.body &&
              p.y+p.r>=top && p.y-p.r<=bottom) {
            p.dead=true;
            contact={a:p.data,beat:p.beat,x:p.x+p.dir*p.r*0.7,y:p.y,dir:p.dir};
            break;
          }
        }
        if(!contact) continue;
        const a=contact.a;
        const low=dst.state==='block'?dst.input.down:dst.low;
        const grab=a.kind==='grab';
        const parry=!grab&&!a.super&&dst.action?.counter&&dst.phase==='active';
        const guard=!grab&&!parry&&grounded(dst)&&(dst.guarding||dst.state==='block') &&
          (a.kind==='mid'||(a.kind==='low'?low:!low));
        const armor=!parry&&!guard&&!grab&&!a.super&&
          (!!dst.armor || (dst.action?.armor>0 && dst.phase==='windup'));
        const counter=!armor && !guard && dst.phase==='windup';
        pending.push({...contact,src,dst,guard,armor,counter,low,parry});
      }
      // A connected super or throw owns both fighters until it resolves.
      // Identical simultaneous throws break apart instead of favoring P1.
      const locks=pending.filter(h=>!h.guard&&(h.a.super||h.a.kind==='grab'));
      if(locks.length===2 && locks[0].a.super===locks[1].a.super){
        for(const f of this.fighters) {
          state(f,'block');pose(f,'guard',14);f.stun=14;f.vx=-f.dir*18;
        }
        this.freeze=6;this.event('clash',locks[0].src,{y:GROUND-197});
      }else if(locks.length){
        this.startSequence(locks.find(h=>h.a.super)||locks[0]);
      }else {
        for(const hit of pending) {
          if(hit.parry)this.reversal(hit);
          else this.strike(hit);
        }
      }
      this.shots=this.shots.filter(p=>!p.dead);
    }
    charge(f,amount) {
      if(f.meter>=3) return;
      f.meter=Math.min(3,f.meter+amount);
      if(f.meter===3) this.event('full',f);
    }
    reversal({src,dst,x,y}){
      const a=dst.action;
      this.event('parry',dst,{x,y,target:src.side});
      dst.invuln=13;dst.frame=a.end;dst.vx=-dst.dir*(dst.id===6?27:4);
      // Return the hit immediately, including a remote counter against a projectile.
      this.strike({src:dst,dst:src,a,beat:1,x:src.x,y:src.y-223,dir:dst.dir,
        guard:false,armor:false,counter:true,low:false});
    }
    quip(f,line){this.event('quip',f,{line})}
    startSequence({src,dst,a,counter}) {
      const dir=src.dir,mid=clamp((src.x+dst.x)/2,500,1100);
      this.shots=[];this.freeze=0;
      for(const f of this.fighters) {
        f.vx=f.vy=0;f.y=GROUND;
        f.jumpBuffer=f.tapClock=f.dashBuffer=0;
        f.queue=[];f.knock=f.low=f.guarding=false;
        f.stunned=f.sealed=0;
      }
      dst.dir=-dir;
      state(dst,'hurt');pose(dst,'hurt');dst.stun=1;
      const duration=a.super?120:40;
      const sequence={side:src.side,id:src.id,target:dst.side,t:0,duration,
        damage:Math.round(0.79*a.damage*Math.max(0.62,1-0.075*dst.chain)*(counter?1.10:1)),
        paid:0,dir};
      a.connected=true;a.end=a.start+duration;a.total=a.end+a.recovery;
      src.frame=a.start;pose(src,'special');
      if(a.super){
        src.x=mid-dir*190;dst.x=mid+dir*190;
        this.cinematic=sequence;
        this.event('cinematic',src,{duration,target:dst.side});
        this.sequenceHit(sequence,1);
      }else{
        this.grab=sequence;
        src.x=clamp(src.x,LEFT+100,RIGHT-100);dst.x=src.x+dir*98;
        this.event('grab',src,{duration,target:dst.side});
      }
    }
    sequenceHit(lock,beat) {
      const src=this.fighters[lock.side],dst=this.fighters[lock.target],a=src.action;
      a.beat=beat;
      const last=!a.super || beat===beats.length;
      // Resolve the finisher's damage last, even against nearly defeated foes.
      const amount=last?lock.damage-lock.paid:Math.floor(lock.damage*0.12);
      const damage=Math.min(dst.hp-(last&&!this.practice?0:1),amount);
      dst.hp-=damage;lock.paid+=damage;
      src.combo=++dst.chain;src.comboTime=83;dst.frame=dst.age=0;
      if(!a.super)this.charge(src,damage*0.0046);
      this.charge(dst,damage*0.0033);
      this.event('hit',src,{x:dst.x,y:dst.y-226,target:dst.side,damage,combo:src.combo,
        counter:false,armor:false,heavy:true,beat,last,projectile:false});
      if(beat===4 && src.id===1)this.quip(src,'帥哥，你的餐好了！');
      if(beat===4 && src.id===4)this.quip(src,'需要發票嗎？');
    }
    sequence(lock) {
      const src=this.fighters[lock.side],dst=this.fighters[lock.target],a=src.action;
      const t=++lock.t;
      src.frame++;src.age++;dst.age++;dst.frame++;
      if(a.super){
        const k=beats.indexOf(t);
        if(k!==-1)this.sequenceHit(lock,k+1);
      }else{
        const lift=Math.sin(Math.PI*clamp(t/34,0,1));
        src.y=GROUND-lift*147;dst.y=src.y-lift*207;
        if(t===34)this.sequenceHit(lock,1);
      }
      if(t<lock.duration)return;
      this.grab=this.cinematic=null;
      src.y=dst.y=GROUND;src.vx=dst.vx=0;
      dst.knock=true;dst.vy=-a.launch;dst.vx=src.dir*a.push/15;
      dst.age=dst.frame=0;
      src.frame=a.total-16;src.phase='recovery';src.invuln=0;
      pose(src,'guard');
      this.freeze=5;
    }
    strike({src,dst,a,beat,x,y,dir,guard,armor,counter,low}) {
      const last=beat===a.hits;
      const scaled=Math.max(0.54,1-0.082*dst.chain+0.059*Math.min(dst.chain,beat-1));
      const base=Math.round(0.79*a.damage/a.hits*(a.hits>1?(last?1.28:1-0.28/(a.hits-1)):1));
      const damage=guard?Math.min(dst.hp-1,Math.round(base*(a.special?0.15:0))):
        Math.round(base*(counter?1.16:1)*scaled*(armor?0.42:1));
      dst.hp=Math.max(this.practice?1:0,dst.hp-damage);
      if(!a.super) this.charge(src,guard?0.09:damage*0.0046);
      this.charge(dst,guard?0.065:damage*0.0033);
      if(guard) {
        state(dst,'block');dst.low=low;dst.stun=last?(a.heavy?13:9):a.gap+2;
        dst.vx=dir*(last?(a.heavy?12:7):2);
        pose(dst,low?'crouch':'guard',dst.stun);
        if(!a.projectile && (dst.x<=LEFT+12 || dst.x>=RIGHT-12))
          src.x=clamp(src.x-dir*(last?46:8),LEFT,RIGHT);
      } else if(armor) {
        if(dst.action?.armor>0)dst.action.armor--;
      } else {
        a.connected=true;
        src.combo=++dst.chain;src.comboTime=83;
        state(dst,'hurt');dst.low=false;
        dst.stun=(last?a.stun:a.gap+7)+(counter?3:0);
        dst.stunned=dst.sealed=0;
        if(a.status){
          const status=a.status;
          if(status==='stunned'||status==='sealed'){
            if(dst.tenacity || !grounded(dst))dst.stun=14;
            else{dst[status]=dst.stun;dst.tenacity=165}
          }else dst[status]=status==='full'?245:status==='blind'?98:this.remaining+1;
          if(dst[status])this.event('status',dst,{status,duration:dst[status],move:a.key});
        }
        dst.knock=(last&&a.launch>0) || !dst.hp || dst.chain>11;
        dst.vx=dir*(last?(dst.knock?a.push/15:a.push/5.1):2.2);
        if(dst.knock) dst.vy=-(a.launch||15);
        else if(!grounded(dst)) dst.vy=Math.max(dst.vy,3);
        pose(dst,'hurt',dst.knock||!grounded(dst)?0:dst.stun);
        if(src.id===1 && (src.combo===2 || a.key==='flurry'&&beat===5))
          this.quip(src,src.calls++%2?'美女！':'帥哥！');
      }
      const stop=guard?3:!last?3:a.super?10:a.heavy?7:4;
      this.freeze=Math.max(this.freeze,stop);
      this.event(guard?'block':'hit',src,{
        x,y,dir,target:dst.side,super:a.super,damage,combo:guard||armor?0:src.combo,
        counter,armor:!!armor,heavy:a.heavy,move:a.key,beat,last,projectile:!!a.projectile
      });
    }
    fall(f) {
      state(f,'down');f.knock=false;f.stun=29;f.vx*=0.25;f.vy=0;
      pose(f,'down',this.winner===null?f.stun:0);
      this.event('down',f);
    }
    settle() {
      this.endFrame++;
      for(const f of this.fighters) {
        f.age++;f.frame++;
        if(f.side===this.winner) {
          if(f.state!=='win') {
            state(f,'win');pose(f,'win');f.vx*=0.2;f.low=f.knock=false;
          }
        } else if(f.state!=='down' && !f.knock) {
          if(grounded(f)) this.fall(f);else f.knock=true;
        }
        f.vx*=grounded(f)?0.7:0.95;
        this.moveBody(f);
      }
    }

    // The CPU commits to short plans. Reaction delays and mistakes scale with
    // difficulty. It sees current poses, projectiles and spacing, never queued input.
    bot(f,level) {
      const brain=f.brain,foe=this.fighters[1-f.side];
      const rnd=()=>this.random();
      const dist=Math.abs(foe.x-f.x),dir=foe.x>=f.x?1:-1;
      const move=(sense,extras={})=>({...extras,[sense*dir===1?'right':'left']:true});
      const difficulty=clamp(level|0,1,3);
      const hard=difficulty===3,easy=difficulty===1,pace=cpuPace[difficulty-1];
      const plan=(ticks,hold={},press={})=>{
        brain.next=this.frame+ticks;brain.hold=hold;return {...hold,...press};
      };
      const special=(slot=0)=> {
        const extra=slot===1?move(1):slot===4?move(-1):slot===2?{down:true}:{};
        return plan(19,{}, {...extra,special:true});
      };
      // Give players time to orient themselves and to punish a finished attack.
      // Count the pause from recovery, not from the start of the attack animation.
      if(!hard){
        if(!this.frame)return plan(pace.opening+Math.floor(rnd()*9));
        if(f.state==='attack')brain.recovering=true;
        else if(f.state==='hurt'||f.state==='down')brain.recovering=false;
        if(brain.recovering && canAct(f) && grounded(f)){
          brain.recovering=false;
          return plan(pace.rest+Math.floor(rnd()*pace.jitter));
        }
      }
      const ready=(!f.glitched || rnd()<0.31) && !this.shots.some(p=>p.side===f.side && p.move!=='laser');
      const charged=f.meter>=3;
      const maxRange=[855,722,496,861,961,803,877,984][f.id];
      const closeSlot=[1,1,1,1,0,2,1,0][f.id];
      const farSlot=[0,2,0,0,1,0,0,0][f.id];
      // A strobe briefly disrupts reactions, without reading the player's buttons.
      if(f.blind && this.frame>=brain.next && rnd()<0.76) return plan(16,rnd()<0.3?move(-1):{});
      if(f.state==='attack' && f.action.connected && !f.action.special) {
        if(f.frame===f.action.start+(hard?2:5) && rnd()<pace.confirm) {
          if(f.move==='light'||f.move==='low') {
            if(f.action.link===1 && rnd()<0.53) return plan(6,{}, {light:true});
            return plan(9,{}, {heavy:true});
          }
          if(f.move==='heavy' && !f.glitched){
            const slot=f.id===2&&dist>270?0:closeSlot[f.id];
            return special(charged || rnd()<0.35?0:slot);
          }
        }
      }
      if(f.move==='flurry' && f.action.connected && f.frame===f.action.start+11 && rnd()<pace.flurry)return special(2);
      if(this.frame<brain.next) return brain.hold;
      const delay=pace.think+Math.floor(rnd()*pace.thinkJitter);
      if(!canAct(f) && !(hard && f.state==='block')) return plan(5);
      // Slower thinking must not give the CPU earlier warning of a projectile.
      const {notice,defend}=pace;
      const incoming=this.shots.find(p=>p.side!==f.side && p.age>=notice &&
        (f.x-p.x)*p.dir>0 && Math.abs(f.x-p.x)<p.r+f.stats.body+Math.abs(p.vx)*22);
      const threat=foe.action;
      const danger=threat && foe.frame>=notice && !threat.projectile && !threat.buff && !threat.counter && foe.frame<threat.end &&
        dist<threat.reach+f.stats.body+Math.min(240,threat.drive);
      if(grounded(f) && (incoming || danger) && rnd()<defend) {
        if(ready && (f.id===4||f.id===6) && !threat?.super && threat?.kind!=='grab' &&
            rnd()<(hard?0.5:0.28))return special(2);
        if((danger && threat.kind==='grab') || (incoming && Math.abs(incoming.x-f.x)>305 && rnd()<0.58))
          return plan(17,move(1),{up:true});
        const low=(incoming?incoming.data.kind:threat.kind)==='low';
        return plan(Math.floor(delay*0.72)+5,{guard:true,down:rnd()<defend+0.12?low:false});
      }
      const reach=188+f.stats.reach*18+foe.stats.body+18;
      const farRange=[1300,914,825,1210,1019,1020,1250,1342][f.id];
      if(!grounded(f)) {
        if(f.vy>-8 && dist<reach+92) return plan(11,dist>300?move(1):{},rnd()<0.62?{heavy:true}:{light:true});
        return plan(4,move(1));
      }
      // Let a knocked-down player get back up without another immediate rush.
      if(!hard && (foe.knock || foe.state==='down'))return plan(easy?28:17);
      if(ready && (dist>697 || foe.knock || foe.state==='down') && rnd()<(hard?0.46:0.26)) {
        if(f.id===2 && !f.armor && !charged)return special(2);
        if(f.id===3 && !charged && f.hp>145 && !f.trance && f.meter<2.5 && (foe.knock || foe.state==='down' || dist>820))return special(2);
        if(f.id===7){
          if(!f.blessed && rnd()<0.47)return special(2);
          if(!f.turret)return special(1);
          if(!foe.glitched)return special(4);
        }
      }
      if(foe.state==='down') return plan(Math.min(delay,10),dist>reach?move(1):{guard:true});
      if(!grounded(foe) && f.id===5 && ready && dist<537 && foe.vy>-18)return special(1);
      if(rnd()<(easy?0.36:hard?0.12:0.21)) return plan(delay+8,rnd()<0.36?move(-1):{});
      if(dist>reach+72) {
        if(ready && charged && dist<maxRange && rnd()<pace.farSuper)return special();
        if(ready && !charged && dist<farRange && rnd()<pace.farSpecial) {
          if(f.id===7 && !foe.glitched && rnd()<0.25)return special(4);
          if(f.id===4 && dist<690)return special();
          if(dist<652 && (f.id===6||f.id===0) && rnd()<0.46)return special(f.id===6?1:2);
          if(f.id===1 && rnd()<0.66)return special();
          return special(farSlot);
        }
        if(dist<763 && rnd()<(easy?0.12:0.18)) return plan(16,move(1),{up:true});
        return plan(delay,move(1));
      }
      if(foe.state==='guard'||foe.state==='block'||foe.state==='crouch') {
        if(rnd()<pace.guardBreak) {
          if(ready && f.id===2 && dist<(charged?465:337))return special(charged?0:1);
          if(foe.low){
            if(ready && (f.id===1||f.id===3))return special(f.id===1?2:1);
            return plan(15,dist>330?move(1):{},{up:true});
          }
          return plan(delay,{down:true},rnd()<0.6?{heavy:true}:{light:true});
        }
      }
      if(rnd()<(easy?0.16:hard?0.25:0.21)) return plan(delay+3,rnd()<0.64?{guard:true}:move(-1));
      if(ready && rnd()<(charged?pace.nearSuper:pace.nearSpecial)){
        if(charged)return special();
        if(f.id===2 && dist>335)return special();
        if(f.id===0 && rnd()<0.35)return special(2);
        return special(rnd()<0.22?0:closeSlot);
      }
      if(dist>reach || rnd()<(easy?0.56:hard?0.23:0.39))
        return plan(delay+6,rnd()<0.24?{down:true}:{},{heavy:true});
      return plan(delay+2,rnd()<0.22?{down:true}:{},{light:true});
    }
  }
  BrawlSim.moves=moves;
  BrawlSim.roster=roster;
  root.BrawlSim=BrawlSim;
})(globalThis);

