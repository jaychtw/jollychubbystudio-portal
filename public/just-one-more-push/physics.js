// Fixed simulation steps keep launch timing independent of rendering cadence.
const species=['panda','rabbit','penguin','pig','sloth'];
const traits={
  // push response, aerodynamic drag, coefficient of restitution, slide
  panda:[.94,.004,.33,.6], rabbit:[1.2,.006,.42,.45],
  penguin:[1,.0026,.28,1.5], pig:[1.08,.005,.6,.7], sloth:[.88,.0045,.24,.4]
};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const L=3.85,H=4.78,G=13.7,cap=1.455,stepSize=1/120;
const endings=['round','hero','gym','slide','plant','roll','splash','hay','bounce','tea','shades','snack','nap','chill'];
class Swing {
 constructor(id){
   this.id=id;this.tr=traits[id];this.mode='swing';this.a=0;this.w=0;this.extra=0;this.t=0;
   this.style='glide';this.cool={};this.device='';this.age=0;this.fan=false;this.drag=false;
   this.direction=1;this.started=false;this.bounced=false;this.follow();
 }
 get power(){return clamp((1-Math.cos(this.a)+.5*this.w**2*L/G)/(1-Math.cos(cap))*.73+this.extra*.27)}
 get rate(){
   if(this.mode==='swing')return 1-.24*clamp(Math.abs(this.w)/2.4);
   // A short time ramp gives players a beat to choose a pose on brief flights.
   if(this.mode==='fly')return .88-.36*Math.max(clamp(1-this.t/.37),this.vy<0?clamp(1-this.y/4.5):0);
   return 1;
 }
 follow(){this.x=L*Math.sin(this.a);this.y=H-L*Math.cos(this.a)}
 pull(angle){
   this.started=true;this.drag=true;this.fan=false;this.device='';this.extra=0;
   this.a=clamp(angle,-cap,cap);this.w=0;this.follow();
 }
 boost(kind){
   if(this.mode!=='swing'||this.drag||this.cool[kind]>0)return false;
   this.started=true; this.age=0;this.device=kind;
   this.direction=this.w<-.09?-1:this.w>.09?1:this.a>0?-1:1;
   if(kind==='fan'){this.fan=true;return true}
   this.cool[kind]={push:.37,glove:1.65,bellows:1,rocket:3.8}[kind];
   this.fan=false;
   this.kick({push:.78,glove:1.54,bellows:1.1,rocket:2.46}[kind]*this.direction);
   return true;
 }
 kick(force){
   this.w+=force*this.tr[0]*(.48+.52*Math.cos(this.a));
   // Store surplus energy at the arc limit for a stronger launch.
   const maxW=Math.sqrt(Math.max(0,2*G/L*(Math.cos(this.a)-Math.cos(cap))));
   if(Math.abs(this.w)>maxW){
     this.extra=clamp(this.extra+(Math.abs(this.w)-maxW)*.48);
     this.w=Math.sign(this.w)*Math.max(maxW,.036);
   }
 }
 release(){
   if(this.mode!=='swing')return;
   this.drag=this.fan=false; this.device='';this.mode='fly';this.t=0;
   const v=L*this.w*(3.62+1.52*this.extra);
   this.vx=v*Math.cos(this.a);this.vy=v*Math.sin(this.a);
   this.direction=this.vx<0?-1:1;this.angle=this.a;this.peak=this.y;
   this.origin=this.x;this.launchV=v;this.releaseHeight=this.y;this.ready=Math.abs(v)<1.6&&Math.abs(this.a)<.2;
   if(this.ready){this.vx=-this.x*2.1;this.vy=2.46}
   this.style='glide';this.styleT=0;this.turns=0;this.spin=0;this.poseTime=0;
 }
 step(dt){
   this.t+=dt;this.age+=dt;
   if(this.mode==='swing'){
     for(let k in this.cool)this.cool[k]=Math.max(0,this.cool[k]-dt);
     if(this.drag)return;
     this.extra=Math.max(0,this.extra-dt*.034);
     this.w-=dt*(G/L*Math.sin(this.a)+this.w*(this.id==='panda'?.044:.065));
     if(this.fan){
       this.direction=this.w<0?-1:1;
       this.kick(this.direction*dt*1.48);
     }
     this.a+=dt*this.w;
     if(Math.abs(this.a)>cap){this.a=Math.sign(this.a)*cap;this.w=0}
     this.follow();
   }else if(this.mode==='fly'){
     this.styleT+=dt;
     if(this.style==='pose')this.poseTime+=dt;
     if(this.style==='tuck')this.spin+=dt*5.4;
     else if(this.spin%6.283185>.001)this.spin=Math.min(this.spin+dt*9,Math.ceil(this.spin/6.283185)*6.283185);
     this.turns=Math.floor(this.spin/6.283185);
     const drag=this.tr[1]*(this.style==='pose'?2.65:this.style==='tuck'?.36:1);
     this.vx*=1-drag*Math.abs(this.vx)*dt;
     this.vy-=dt*((this.style==='glide'&&this.vy<0?8.45:10.9)+.0016*this.vy*Math.abs(this.vy));
     this.y+=dt*this.vy;this.x+=dt*this.vx;this.peak=Math.max(this.peak,this.y);
     if(this.ready&&this.vy<=0&&this.y<=H-L){this.x=0;this.y=H-L;this.finish('round');return}
     const x=this.x, water=Math.abs(x-30)<4,hay=Math.abs(x-50)<3,tramp=Math.abs(x-70)<2;
     const floor=water?.03:hay||tramp?.16:0;
     if(this.y>floor||this.vy>0)return;
     this.y=floor;
     if(tramp&&!this.bounced){
       this.bounced=true;this.vy=Math.max(7,Math.abs(this.vy)*.76);this.vx*=.85;
       this.effect='bounce';return;
     }
     let outcome;
     if(water)outcome='splash';
     else if(hay)outcome='hay';
     else if(this.bounced)outcome='bounce';
     else if(this.style==='tuck')outcome=this.turns&&this.spin%6.283185<2.2?'gym':this.spin%6.283185>3.6?'plant':'roll';
     else if(this.style==='pose')outcome=this.styleT<.38?'hero':x<0?'chill':this.poseTime>3?'shades':this.id==='panda'||this.poseTime>2.5?'snack':this.poseTime<1.2?'tea':this.poseTime<2?'nap':'chill';
     else if(x<-.8)outcome='nap';
     else if(Math.abs(this.vx)<3)outcome='plant';
     else if(this.id==='penguin'||Math.abs(this.vx)>Math.abs(this.vy)*1.72)outcome='slide';
     else if(this.turns>0)outcome='gym';
     else if(this.id==='pig')outcome='roll';
     else outcome='hero';
     this.finish(outcome);
   }else{
     const f=this.landing;
     if(f==='round'||f==='hay'||f==='splash')return;
     if(this.t<1.38){
       this.vx*=Math.exp(-dt*(f==='slide'?2.65/this.tr[3]:f==='roll'?3.4:6.2));
       this.x+=this.vx*dt;
       if(this.y>0||this.vy>0){
         this.vy-=24*dt;this.y+=this.vy*dt;
         if(this.y<0){this.y=0;this.vy=-this.vy*this.tr[2];if(this.vy<1)this.vy=0;else this.effect='dust'}
       }
     }else this.y=0;
   }
 }
 finish(f){
   this.airTime=this.t;this.mode='land';this.landing=f;this.t=0;this.impact=this.x;this.finishSpin=this.spin;
   this.effect=f;this.vx*=f==='slide'?.66:f==='roll'?.48:.1;
   this.vy=['roll','bounce','gym'].includes(f)?Math.min(9,Math.abs(this.vy)*this.tr[2]):0;
   const bonus={round:2900,hero:1800,gym:2500,slide:1700,plant:700,roll:850,splash:3800,hay:4200,bounce:5000,tea:4600,shades:5600,snack:5200,nap:3200,chill:3700};
   this.aura=Math.min(9999,bonus[f]+this.turns*420+Math.floor(this.poseTime*250)+Math.floor(this.peak*14));
 }
}
