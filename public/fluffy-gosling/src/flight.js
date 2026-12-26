// Run simulation. Positive distance corresponds to negative Z in the scene.
(function (host) {
  'use strict';
  const {sin,cos,PI,exp,abs,min,max,floor} = Math;
  const TAU=PI*2, WAVE=78, ZONE=15*WAVE, END=3*ZONE;
  const clamp=(x,lo=0,hi=1)=>max(lo,min(hi,x));
  const mix=(a,b,x)=>a+(b-a)*x;
  function ease(x){x=clamp(x);return x*x*(3-2*x)}
  function damp(a,b,k,dt){return mix(a,b,1-exp(-k*dt))}
  function curve(d) {return 5.4*sin(.0105*d)+2.6*sin(.022*d+.3)}
  function lane(d) {
    const q=d/WAVE;
    return ease((q-1.3)/1.35)*(2.75*sin(q*1.57+1.4)+1.42*cos(q*2.33+.3))*(1-.72*ease((q-42)/2));
  }
  function width(d){return 8.65-2.65*ease((d/ZONE-.4)/2.4)-1.15*Math.pow(max(0,cos(d*.041)),4)*ease((d-ZONE)/170)}
  function wave(d){
    const t=d*TAU/WAVE;
    return (1.44+.78*ease((d/ZONE-.44)/.9))*cos(t)+.51*sin(.47*t+.2)+.44*cos(t*.22);
  }
  const ground=(d,x)=>wave(d)-.018*x*x;
  const cast=['Alpine Chough','Bearded Vulture','Golden Eagle'];
  const meetings=[WAVE*6.45,WAVE*21.2,WAVE*42.15];
  const pathNames=['Chalet Ridge','The Nebelmeer','Alpenglow Peaks'];
  const inWindow=d=>{const f=d/WAVE-Math.round(d/WAVE);return f>=-.14 && f<=.085};
  function buildTrail(){
    const list=[];
    function add(d,h,ring=false,extra=0){
      const x=lane(d)+extra;
      list.push({d,x,h,y:ground(d,x)+.91+h,ring,zone:floor(d/ZONE),taken:false});
    }
    for(let i=0;i<45;i++){
      const start=i*WAVE;
      const rings=i>=23 && i<26;
      for(let n=0;n<12;n++){
        const f=n/12, d=start+f*WAVE;
        if(d<11||d>END-4)continue;
        const u=clamp((f+.015)/.59);
        const h=i===0?0:4*u*(1-u)*4.45;
        add(d,h,rings && n%3===1 && n<=7);
        if(i>=8&&i<=9 && n%2===0) {add(d,h*.65, false,1.7);add(d,h*.65, false,-1.7)}
        if(i>0 && (n===2||n===4)) add(d,0,false);
      }
    }
    return list;
  }
  class Flight {
    constructor(event=()=>{}){
      this.event=event;this.reset();
    }
    reset(){
      Object.assign(this,{t:0,d:0,x:0,vx:0,turn:0,follow:0,speed:17.8,air:0,puff:0,glow:0,streak:0,
        score:0,count:0,counts:[0,0,0],zone:0,stamps:0,bestChain:0,perfect:0,rings:0,
        saves:0,boost:0,save:0,saveX:0,tuck:0,held:0,jump:null,queued:0,active:false,
        trail:buildTrail(),first:0,done:false,flash:0,lastAction:0,empty:0,lastTakenD:-1,perfectFlash:0});
    }
    get multiplier(){return 1+min(3,floor(this.glow*4))+min(3,floor(this.streak/10))}
    get ready(){return this.d>WAVE*.5&&this.d<END-WAVE*.5&&inWindow(this.d)&&this.save<=0&&!this.jump}
    get progress(){return this.d/END}
    get guide(){return cast.findIndex((_,i)=>this.d>=meetings[i] && this.d<meetings[i]+(i===2?230:198))}
    down(){
      if(this.done||this.active||this.save>0) return;
      this.active=true;this.held=0;this.lastAction=this.t;
    }
    cancel(){this.active=false;this.held=0;this.queued=0}
    up(){
      if(!this.active)return;
      this.active=false;this.lastAction=this.t;
      if(this.save>0||this.done)return;
      if(this.jump) {if(this.air<.86&&this.jump.u>.5)this.queued=.16;return}
      this.launch(this.ready && this.held>=.22);
    }
    launch(clean){
      const d=this.d;
      const crest=Math.round(d/WAVE)*WAVE;
      const force=clamp(this.held/.65);
      // Use distance for the arc, so changing speed doesn't shift the landing spot.
      const span=clean?clamp(crest-d,-4.2,7.8)+43+4*this.glow:21+7*force+3*this.glow;
      this.jump={start:d,u:0,span,height:clean?4.42+.5*this.glow:1.56+1.02*force,clean};
      this.puff=1;
      if(clean){
        this.perfect++;this.glow=clamp(this.glow+.092);this.speed+=1.8;
        this.score+=80*this.multiplier;this.perfectFlash=1;
      }
      this.event(clean?'perfect':'puff');
    }
    collect(p){
      p.taken=true;this.lastTakenD=p.d;this.empty=0;this.streak++; this.bestChain=max(this.bestChain,this.streak);
      this.glow=clamp(this.glow+(p.ring?.09:.018));this.flash=1;
      if(p.ring){this.rings++;this.boost=max(this.boost,1.18);this.event('ring',this.rings)}
      else{this.count++;this.counts[p.zone]++;this.event('collect',this.streak)}
      this.score+=(p.ring?120:10)*this.multiplier;
    }
    step(dt,steer){
      if(this.done)return;
      this.t+=dt;
      const old=this.d;
      this.boost=max(0,this.boost-dt);this.flash=max(0,this.flash-3.2*dt);
      this.puff=max(0,this.puff-1.62*dt);
      this.perfectFlash=max(0,this.perfectFlash-.84*dt);
      this.glow=max(0,this.glow-.012*dt);
      if(this.active)this.held+=dt;
      this.tuck=damp(this.tuck,this.active&&!this.save?1:0,12,dt);
      const downhill=sin(this.d*TAU/WAVE);
      const cruise=17.65+this.progress*2.55;
      const surf=cruise+this.tuck*(2.4+4.15*downhill)+(this.boost>0?6.1:0)+this.glow*.94;
      this.speed=damp(this.speed,this.save>0?14:surf,this.jump?.62:2.18,dt);
      this.d=min(END,old+dt*this.speed);
      const z=min(2,floor(this.d/ZONE));
      if(z!==this.zone){this.zone=z;this.event('zone',z)}
      if(this.stamps<3 && this.d>=meetings[this.stamps]+58) {
        const id=this.stamps++;
        if(!id)this.boost=7.3;
        this.score+=250;this.event('stamp',id);
      }
      if(this.save>0){
        this.save=max(0,this.save-dt);
        const f=1-this.save/1.9;
        this.x=this.saveX*(1-ease(f));this.air=sin(f*PI)*2.8+this.saveHeight*(1-f);
        if(!this.save){this.air=0;this.event('land')}
      }else{
        this.vx=damp(this.vx,clamp(steer,-1,1)*8.4,abs(steer)>.05?7.1:10,dt);
        this.x+=dt*this.vx;
        if(this.jump){
          const j=this.jump; j.u=clamp((this.d-j.start)/j.span);
          this.air=4*j.height*j.u*(1-j.u);
          if(j.u>=1){
            this.jump=null;this.event('land');
            if(this.queued>0){this.queued=0;this.launch(this.ready && this.held>=.22)}
          }
        }
        if(abs(this.x)>width(this.d)+(this.air<.7?.32:2.25)){
          this.save=1.9;this.saveX=this.x;this.saveHeight=this.air;this.saveHeight=max(this.saveHeight,0);
          this.vx=0;this.streak=0;this.saves++;this.jump=null;this.cancel();this.event('save');
        }
      }
      // Pose follows velocity, then the camera catches up. Sampling both on
      // the fixed simulation clock keeps a direction change smooth at any FPS.
      const v=this.save/1.9;
      const lateral=this.save?-this.saveX*6*v*(1-v)/1.9:this.vx;
      this.turn=damp(this.turn,clamp(lateral/8.4,-1,1),10,dt);
      this.follow=damp(this.follow,this.turn,4.6,dt);
      this.queued=max(0,this.queued-dt);
      // Test every ribbon crossed by this step. The forgiving envelope includes wing contact.
      while(this.first<this.trail.length && this.trail[this.first].d<=this.d){
        const p=this.trail[this.first++];
        if(!this.save&&abs(this.x-p.x)<(p.ring?2.7:1.72)&&abs(this.air-p.h)<(p.ring?2.5:1.78))this.collect(p);
        else if((!this.trail[this.first] || this.trail[this.first].d!==p.d) && this.lastTakenD!==p.d && ++this.empty>=4)this.streak=0;
      }
      if(this.d>=END){this.done=true;this.cancel();this.event('finish')}
    }
  }
  host.Surf={Flight,END,ZONE,WAVE,meetings,cast,pathNames,clamp,mix,ease,damp,curve,lane,width,wave,ground};
})(typeof window==='undefined'?globalThis:window);
