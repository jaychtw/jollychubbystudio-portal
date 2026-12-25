/* Lost Legion · real-time, original battlefield foley.
 * Each type of contact is built once from seeded noise and short, damped
 * resonances. The game clock controls the sequence and the mix. */
(function(){
'use strict';
const {PI,sin,cos,exp,abs,min,max,sqrt,floor}=Math;
const TAU=2*PI,rate=32000,limit=24;
const clamp=x=>min(1,max(0,x)),sq=x=>x*x;
const smooth=x=>(x=clamp(x))*x*(3-2*x);
function random(seed){
  let n=seed|0;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
// Separate the excitation from the resonator. A skin, wooden box and
// iron rim struck by the same impulse have quite different decay tails.
function makeSamples(ctx){
  const samples=Object.create(null),rand=random(5917);
  function sample(name,length,shape,loop=false){
    const size=floor(length*rate),cross=loop?floor(.16*rate):0;
    const data=new Float32Array(size+cross);
    let bass=0,body=0,air=0,rumble=0,peak=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate,n=rand()*2-1;
      bass+=.018*(n-bass);
      body+=.136*(n-body);
      air+=.563*(n-air);
      rumble+=.007*(bass-rumble);
      const x=shape(t,(bass-rumble)*9.3,(body-bass)*4.6,(air-body)*2.25,n-air,i);
      const e=loop?1:min(1,t*1900,max(0,(length-t)*61));
      data[i]=e*x;
      peak=max(peak,abs(data[i]));
    }
    const buf=ctx.createBuffer(1,size,rate),dst=buf.getChannelData(0);
    const gain=.98/max(.0001,peak);
    for(let i=0;i<size;i++){
      const k=i<cross?i/cross:1;
      dst[i]=gain*(i<cross?data[i]*sqrt(k)+data[size+i]*sqrt(1-k):data[i]);
    }
    samples[name]=buf;
  }
  // A single short, breath-driven brass signal. Lip jitter, air and
  // saturation keep its attack separate from the metallic movement below.
  let angle=0,breath=0;
  sample('signal',.718,(t,low,band,air)=>{
    const strength=smooth(t/.052)*(1-smooth((t-.322)/.374));
    breath+=.004*(low-breath);
    const freq=184.2-29.6*exp(-t*38)-7.5*sq(t)+breath*4.1+.82*sin(t*35.4);
    angle+=TAU*freq/rate;
    const bell=sin(angle)+.66*sin(2*angle+.23)+.45*sin(3*angle+.93)+
      .28*sin(4*angle+.34)+.17*sin(5*angle+.6)+.107*sin(6*angle);
    return strength*(Math.tanh((1+strength)*.74*bell)+.028*air+.053*band)+
      .125*band*exp(-32*t);
  });
  sample('plate',.409,(t,l,b,h,f)=>
    exp(-24*t)*(.54*sin(1335*t)+.46*sin(2171*t+.23)+.42*l+.16*b)+
    exp(-52*t)*(.61*h+.49*f)+
    exp(-11.8*t)*(.102*sin(7893*t)+.055*sin(10637*t)+.046*sin(20304*t)));
  sample('shift',.506,(t,l,b,h,f)=>{
    const e=smooth(t/.083)*(1-smooth((t-.196)/.283));
    return (.8+.18*sin(73*t)+.091*cos(191*t))*e*(.29*b+.3*h+.135*f+.51*l)
      +.39*e*sin(2591*t+1.2*sin(307*t))*(.4+.6*sin(35*t));
  });
  sample('knock',.387,(t,l,b,h)=>
    exp(-16*t)*(.65*sin(705*t-.28*cos(217*t))+.282*sin(1137*t)+.181*sin(1649*t))+
    exp(-49*t)*(.68*b+.513*h+.26*l)+.145*exp(-10*t)*sin(6182*t));
  sample('haft',.329,(t,l,b,h)=>
    exp(-25*t)*(.43*sin(984*t)+.234*sin(2087*t)+.49*b+.19*h)+
    exp(-13*t)*(.38*l+.7*sin(432*t-.62*exp(-41*t))));
  sample('hoof',.234,(t,l,b,h,f)=>{
    const heel=max(0,t-.021);
    return exp(-38*t)*(.727*sin(669*t-.461*exp(-89*t))+.674*sin(1923*t)+.268*sin(2711*t))+
      exp(-75*t)*(.203*b+.173*h+.092*f)+
      (heel>0?exp(-42*heel)*(.48*sin(1317*heel)+.13*b)+.174*exp(-27*heel)*l:0);
  });
  sample('boot',.424,(t,l,b,h,f)=>{
    let p=max(0,t-.043);
    return exp(-15*t)*(.93*sin(397*t-2.2*exp(-55*t))+.61*l+.203*b)+
      (p>0?exp(-13*p)*smooth(p/.021)*(.399*l+.25*b+.113*f+.259*h):0);
  });
  let grains=0;
  sample('gravel',.384,(t,l,b,h,f)=>{
    grains=max(grains*.983,rand()>.996?rand():0);
    return (1+3*grains)*(.35*l+.65*b+.62*h+.4*f)*smooth(t/.03)*exp(-8*t);
  });
  sample('rings',.291,(t,l,b,h,f)=>{
    let a=max(t-.039,0),d=max(t-.083,0);
    return exp(-23*t)*(.412*sin(6918*t)+.366*sin(12840*t)+.486*h+.248*f)+
      (a>0?exp(-33*a)*(.752*sin(9412*a)+.329*f):0)+
      (d>0?exp(-49*d)*(.41*sin(11647*d)+.31*h):0);
  });
  sample('bow',.353,(t,l,b,h,f)=>{
    const a=1214*t-.318*exp(-65*t);
    return exp(-12.83*t)*(.62*sin(a)+.287*sin(2.117*a)+.091*sin(4.5*a))+
      exp(-34*t)*(.262*h+.147*f+.299*b+.525*sin(4376*t));
  });
  sample('flight',.609,(t,l,b,h,f)=>{
    let rush=exp(-sq((t-.324)*7.15));
    return rush*(.26*b+.43*h+.233*f+.361*sin(9891*t-3678*t*t+.363*b));
  });
  sample('body',.693,(t,l,b,h)=>
    smooth(t/.004)*(exp(-8.2*t)*(.89*sin(349*t-2.42*exp(-43*t))+.377*l+.203*b)+
      exp(-32*t)*(.711*sin(718*t)+.436*h+.37*b)));
  sample('roll',.806,(t,l,b,h)=>
    smooth(t/.035)*exp(-4.66*t)*(l+.191*b+.078*h+.385*sin(367*t+.258*l)));
  sample('air',4.782,(t,l,b,h)=>{
    const gale=.51+.22*sin(t*3.47)+.11*sin(t*7.42);
    return gale*(l+.458*b+.108*h);
  },true);
  let splatter=0;
  sample('rain',3.691,(t,l,b,h,f)=>{
    splatter=max(.951*splatter,rand()>.997?rand():0);
    return .486*l+.613*b+.516*h+.39*f+splatter*(b+.923*h);
  },true);
  let pop=0;
  sample('fire',3.324,(t,l,b,h,f)=>{
    pop=max(pop*.994,rand()>.99929?rand():0);
    return (.297+.088*sin(8.44*t)+.099*sin(21.86*t))*(l+.41*b+.131*h)
      +pop*(l+.5*b+.664*h+.3*f);
  },true);
  return samples;
}
window.makeFoley=function makeFoley(){
  const rand=random(8492),voices=new Set(),beds=[];
  let ctx=null,bank=null,bus=null,nominal=.83,muted=false,paused=false;
  let lastDistance=0,stepPhase=0,lastBeat=-1,released=false,whistled=false,phase='',level=0;
  let lastOrder=-1e3,lastHoof=-1e3,hoofIndex=0;
  function target(param,v,t=.024){
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(v,ctx.currentTime,t);
  }
  function output(){
    if(bus)target(bus.gain,muted||paused?0:.724*nominal,.014);
  }
  function finish(v){
    if(!voices.delete(v))return;
    v.source.onended=null;
    v.source.disconnect();v.amp.disconnect();v.pan?.disconnect();
  }
  function remove(v){
    try{v.source.stop()}catch{}
    finish(v);
  }
  function clear(){for(let v of voices)remove(v);}
  function volume(v){if(Number.isFinite(v)){nominal=clamp(v);output();}}
  function mute(v){muted=!!v;output();if(muted)clear();}
  function pause(v){paused=!!v;output();if(paused)clear();}
  function panNode(amp,side){
    if(!ctx.createStereoPanner){amp.connect(bus);return null;}
    const p=ctx.createStereoPanner();
    p.pan.value=max(-1,min(1,side));amp.connect(p);p.connect(bus);return p;
  }
  function bed(name,side,rate){
    const source=ctx.createBufferSource(),amp=ctx.createGain();
    source.buffer=bank[name];source.loop=true;source.playbackRate.value=rate;
    amp.gain.value=0;source.connect(amp);
    beds.push({source,amp,pan:panNode(amp,side),name});
    source.start(0,rand()*source.buffer.duration);
  }
  // AudioContext is created only by a player gesture. Every other entry
  // point is a safe no-op when Web Audio is unavailable.
  function unlock(){
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        ctx=new Audio({latencyHint:'interactive'});
        bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
        bank=makeSamples(ctx);
        bed('air',-.48,.862);bed('air',.56,1.087);
        bed('rain',-.365,.918);bed('rain',.529,1.113);
        bed('fire',-.271,.975);bed('fire',.583,1.217);
        output();level=0;phase='';
      }
      if(ctx.state!=='running')ctx.resume()?.catch(()=>{});
    }catch{
      try{ctx?.close()?.catch(()=>{})}catch{}
      ctx=null;bus=null;bank=null;beds.length=0;voices.clear();
    }
  }
  function play(name,gain,rate=1,side=0,delay=0){
    if(!ctx||!bank||muted||paused||nominal<=0||!bank[name])return;
    while(voices.size>=limit)remove(voices.values().next().value);
    const source=ctx.createBufferSource(),amp=ctx.createGain();
    source.buffer=bank[name];source.playbackRate.value=rate;
    amp.gain.value=gain;source.connect(amp);
    const v={source,amp,pan:panNode(amp,side)};
    voices.add(v);source.onended=()=>finish(v);
    source.start(ctx.currentTime+delay);
  }
  function group(name,n,gain,rate,delay,spread){
    for(let i=0;i<n;i++){
      play(name,gain*(.8+.36*rand()),rate*(.892+.21*rand()),rand()*1.424-.712,
        delay+spread*(i+.58*rand())/n);
    }
  }
  function ambience(s){
    let quiet=s.phase==='menu'?0:s.phase==='end'?.46:1;
    const levels={
      air:[0,.087,.13,.081,.145,.129][s.level]||0,
      rain:s.level===5?.132:0,
      fire:s.level===3?.211:0
    };
    for(let b of beds)target(b.amp.gain,quiet*levels[b.name],.268);
    phase=s.phase;level=s.level;
  }
  function event(name,s){
    if(name==='march'){
      lastDistance=s.distance;lastBeat=-1;
      if(s.wave===1){clear();lastOrder=-1e3;stepPhase=.037;}
    }
    if(name==='threat'){
      lastBeat=-1;released=whistled=false;lastHoof=s.t-.163;hoofIndex=0;
    }
    if(!ctx||s.paused||paused||muted)return;
    if(name==='order'){
      if(s.t-lastOrder>.267)play('signal',.188,.98+.04*rand(),-.14);
      lastOrder=s.t;
      play('shift',.36,.946+.09*rand(),.11);
      group('rings',3,.106,1,.087,.254);
      group('plate',3,.187,s.stance===2?.921:1,.34,.131);
    }else if(name==='threat'){
      switch(s.threat){
        case 1: group('haft',3,.246,1,0,.138);break;
        case 2: play('shift',.234,1.45,-.48);play('bow',.233,1.08,.47,.053);break;
        case 3: group('knock',3,.294,.892,0,.059);break;
        case 4: play('roll',.219,1.23,0);break;
      }
    }else if(name==='impact'||name==='rout'){
      const failed=name==='rout',w=s.threat;
      play('body',failed?.565:w===2?.262:.447,w===4?.89:1);
      play('roll',failed?.481:.295,failed?.863:1.06,.022,.044);
      // Several softer returns give the line of contact physical extent.
      const count=w===2?6:w===4?3:4;
      group('body',count,w===2?.117:.146,w===2?2.36:1.34,.009,.257);
      if(failed)group('gravel',4,.18,1.04,.126,.446);
    }
  }
  function update(s){
    if(!ctx||s.paused||paused)return;
    if(s.level!==level||s.phase!==phase)ambience(s);
    if(muted||nominal===0)return;
    // One massed footfall per half-cycle of the distance-driven march.
    if(s.phase==='march'||s.phase==='impact'){
      const before=floor(stepPhase);
      const stride=s.stance===4?.845:s.stance===2?1.067:1.231;
      stepPhase+=max(0,s.distance-lastDistance)*2/stride;
      const step=floor(stepPhase);
      if(s.speed>.05&&step!==before){
        const side=step%2?-.16:.16;
        play('boot',.241,.919+.093*rand(),side);
        group('boot',3,.106,.999,.01,.086);
        group('gravel',2,.105,1.037,.012,.099);
        play('rings',.062+.046*rand(),1.011+.167*rand(),-side,.047+.03*rand());
        play('shift',.072+.026*rand(),1.183+.101*rand(),.31*side,.079);
      }
      lastDistance=s.distance;
    }
    if(s.phase!=='threat')return;
    const p=clamp(s.progress),w=s.threat;
    if(w===4){
      const rhythm=[1.669,.623,.747,1.291];
      if(s.t-lastHoof>rhythm[hoofIndex%4]*(.166-.057*p)){
        const side=hoofIndex%2?-.445:.445;
        play('hoof',(.192+.099*p)*(hoofIndex%4===0?1.21:1),.873+.225*rand(),side);
        play('hoof',.088+.068*p,.967+.252*rand(),-side,.031+.019*rand());
        if(hoofIndex%3===0)play('gravel',.075+.057*p,1.124,.64*side,.05);
        if(hoofIndex%4===0)play('roll',.11+.097*p,1.224,side);
        lastHoof=s.t;hoofIndex++;
      }
    }else if(w===2){
      const release=s.feint?.48:[0,.635,.594,.555,.5,.461][s.level];
      if(!released&&p>=release-.031){
        group('bow',4,.215,1.003,0,.142);released=true;
      }
      if(!whistled&&p>=(s.feint?.604:.736)){
        group('flight',3,.147,s.feint?1.476:1.139,0,.139);whistled=true;
      }
    }else{
      const beat=w===3?floor((s.elapsed+.055)/.592):floor(s.elapsed*(2.46+.81*p));
      if(beat!==lastBeat){
        if(beat>0){
          if(w===3)group('knock',3,.23+.087*p,.878,0,.067);
          else group('haft',3,.167+.079*p,.909+.17*rand(),0,.122);
        }
        lastBeat=beat;
      }
    }
  }
  return {unlock,volume,mute,pause,update,event};
};
})();
