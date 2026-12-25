/* Location sound and one-shot effects. All signals originate in this graph. */
(function(g) {
'use strict';
const {PI,min,max,sin,exp,abs}=Math,TAU=PI*2;
const clamp=x=>min(1,max(0,x)),r=(a,b)=>a+(b-a)*Math.random();
g.makeFoley=function(){
  let ctx,bus,master,early,returning,noise,roof,wind,diesel,grit,wet,leaf,pulse;
  let level=.72,paused=false,state,phase='',oldStep=-1,oldSlide=0,chirp=1,drip=.12,flap=0;
  const makeGain=(to,v=1)=>{const node=ctx.createGain();node.gain.value=v;node.connect(to);return node};
  function filter(to,type,f,q=.66){
    const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b;
  }
  function sweep(param,start,end,t,d){
    param.setValueAtTime(start,t);param.exponentialRampToValueAtTime(max(.0001,end),t+d)
  }
  function approach(param,value,time=.11){
    param.setTargetAtTime(value,ctx.currentTime,time)
  }
  function buffer(duration,channels,fn){
    const b=ctx.createBuffer(channels,Math.round(ctx.sampleRate*duration),ctx.sampleRate);
    for(let ch=0;ch<channels;ch++){
      const data=b.getChannelData(ch);
      for(let i=0;i<data.length;i++)data[i]=fn(i/ctx.sampleRate,ch,i)
    }
    return b
  }
  // Independent, decorrelated loop offsets keep the close roof and far rain separate.
  function bed(data,freq,q=.64,mode='bandpass'){
    const vol=makeGain(bus,0),b=filter(vol,mode,freq,q),source=ctx.createBufferSource();
    source.buffer=data;source.loop=true;source.connect(b);source.start(0,r(0,data.duration*.93));
    return {source,vol:vol.gain,hz:b.frequency};
  }
  function graph(){
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-14;comp.knee.value=9;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.18;
    master=makeGain(ctx.destination,level);comp.connect(master);
    bus=makeGain(filter(comp,'highpass',31,.56),.79);
    noise=buffer(4.7,2,()=>r(-1,1));
    // Concrete early reflections in the bay. A longer, softer return opens outside.
    const con=ctx.createConvolver();
    con.buffer=buffer(.33,2,(t,ch)=>r(-1,1)*exp(-t*19)*(t<.008+ch*.001?0:1));
    early=makeGain(comp,.225);con.connect(early);bus.connect(con);
    const delay=ctx.createDelay(.5);delay.delayTime.value=.179;
    returning=makeGain(comp,.036);
    const cut=filter(returning,'lowpass',2280);
    delay.connect(cut);cut.connect(makeGain(delay,.165));bus.connect(delay);
    roof=bed(noise,1820,.94);wind=bed(noise,360,.72);grit=bed(noise,172,.97);
    wet=bed(noise,4600,.82);leaf=bed(noise,920,1.1);
    // Two unequal exhaust pulses per crank cycle, with a slow engine-speed flutter.
    let cyc=0;
    const motor=buffer(3,1,(t)=>{
      const hz=27+1.62*sin(TAU*t/3)+.22*sin(TAU*4*t);
      cyc+=TAU*hz/ctx.sampleRate;
      const beat=.5+.5*sin(cyc*2+.38*sin(cyc));
      return .245*sin(cyc*2)+.135*sin(cyc*4-.22)+.089*sin(cyc*6)+beat**5*(r(-.42,.42)+.136*sin(cyc*11));
    });
    diesel=bed(motor,310,.69,'lowpass');
    pulse=bed(noise,88,1.5);
  }
  function start(){
    if(!ctx){
      const Context=g.AudioContext||g.webkitAudioContext;
      if(!Context)return;
      try{ctx=new Context({latencyHint:'interactive'});graph()}
      catch(_){ctx?.close?.().catch(()=>{});ctx=null;return}
    }
    if(!paused&&ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function volume(v){
    if(!Number.isFinite(v))return;
    level=clamp(v);if(ctx)approach(master.gain,paused?0:level,.018);
  }
  function pause(on){
    paused=!!on;
    if(!ctx)return;
    approach(master.gain,paused?0:level,.012);
    if(paused)ctx.suspend().catch(()=>{});
    else ctx.resume().catch(()=>{});
  }
  // Common transient envelope. Stops are scheduled in the audio clock, independently
  // of animation frame time. Each voice is disconnected when its tail ends.
  function voice(src,start,dur,vol,attack,pan,out){
    let route=bus;
    if(pan&&ctx.createStereoPanner){route=ctx.createStereoPanner();route.pan.value=max(-1,min(1,pan));route.connect(bus)}
    const amp=makeGain(route,0);
    const t=ctx.currentTime+.004+start;
    amp.gain.setValueAtTime(0,t);
    amp.gain.linearRampToValueAtTime(vol,t+attack);
    amp.gain.exponentialRampToValueAtTime(.00005,t+dur);
    amp.gain.linearRampToValueAtTime(0,t+dur+.008);
    if(out){src.connect(out);out.connect(amp)}else src.connect(amp);
    src.onended=()=>{src.disconnect();out?.disconnect();amp.disconnect();if(route!==bus)route.disconnect()};
    if(src.buffer)src.start(t,r(0,max(.001,src.buffer.duration-dur-.04)));else src.start(t);
    src.stop(t+dur+.012);
  }
  function tone(f,end,dur,vol,delay=0,attack=.003,pan=0,type='sine',cutoff=0){
    const osc=ctx.createOscillator();osc.type=type;
    sweep(osc.frequency,f,end,ctx.currentTime+.004+delay,dur*.77);
    let out;
    if(cutoff){out=ctx.createBiquadFilter();out.type='lowpass';out.frequency.value=cutoff;out.Q.value=1.2}
    voice(osc,delay,dur,vol,attack,pan,out);
  }
  function spray(f,end,dur,vol,delay=0,attack=.004,pan=0,q=.82){
    const src=ctx.createBufferSource();src.buffer=noise;
    const out=ctx.createBiquadFilter();out.type='bandpass';out.Q.value=q;
    sweep(out.frequency,f,end,ctx.currentTime+.004+delay,dur*.75);
    voice(src,delay,dur,vol,attack,pan,out);
  }
  function thud(delay=0,v=1,pan=0){
    tone(r(126,162),46,.236,.233*v,delay,.002,pan);
    spray(740,99,.244,.32*v,delay,.003,pan);
  }
  function metal(f,v,delay=0,pan=0,tail=.34){
    spray(3700,961,.071,v*.69,delay,.001,pan);
    for(const [k,g] of [[1,1],[1.618,.67],[2.71,.39],[4.184,.19]]){
      const h=f*k*r(.988,1.004);
      tone(h,h*.994,tail*r(.72,1.18),v*g*.38,delay,.001,pan);
    }
  }
  function swish(v=1,delay=0,pan=0){
    spray(382,1320,.34,.255*v,delay,.053,pan,.62);
    spray(2420,536,.226,.116*v,delay+.066,.012,-pan);
  }
  function flutter(v=1,delay=0){
    for(let i of [-1,1]){
      let d=delay+(i<0?0:.021);
      spray(1230,247,.215,.166*v,d,.011,i*.48);
      spray(3330,1940,.12,.061*v,d+.038,.022,i*.41)
    }
  }
  function bird(v=1,delay=0,pan=0){
    const a=r(1570,3440);
    tone(a,a*r(1.12,1.38),.135,.034*v,delay,.032,pan);
    tone(a*1.29,a*.84,.237,.031*v,delay+.077,.034,pan);
    if(Math.random()>.47)tone(a*.91,a*1.07,.128,.021*v,delay+.249,.026,pan);
  }
  function bark(delay,v,pan){
    const f=r(178,248);
    tone(f*1.67,f*.72,.245,.137*v,delay,.018,pan,'sawtooth',1120);
    tone(f*1.33,f*.75,.188,.092*v,delay,.015,pan,'triangle');
    spray(1420,410,.27,.34*v,delay,.022,pan,1.8);
  }
  function boom(scale=1,delay=0){
    tone(79,49,1.29,.315*scale,delay,.081);
    tone(155,102,.93,.098*scale,delay+.015,.069);
    tone(200,157,.32,.069*scale,delay,.026);
    spray(161,77,.61,.18*scale,delay,.044,0,2);
  }
  function play(key,detail){
    if(key==='phase'){phase=detail;oldStep=-1;oldSlide=0;flap=0;chirp=.55;drip=.1}
    if(!ctx||paused||!level)return;
    const inVan=phase==='van'||phase==='intro';
    switch(key){
    case 'select':spray(2830,712,.067,.19);tone(767,524,.092,.045);break;
    case 'phase':
      if(detail==='caught'){spray(342,1540,.78,.5,0,.18);thud(.23);metal(372,.159,.263);spray(4020,760,.41,.259,.307)}
      if(detail==='leap'){swish(1.25);flutter(.74,.14);tone(135,52,1.5,.116,0,.29)}
      break;
    case 'click':metal(2105,.146,0,.52,.067);spray(6730,1548,.1,.198,.025);break;
    case 'rustle':flutter(1.22);swish(1.27,.19);thud(.37,.62);break;
    case 'clang':thud(0,1.1);metal(329,.262,0,-.31,.638);metal(633,.16,.078,.24,.38);metal(729,.071,.169,-.21);break;
    case 'rumble':spray(103,264,.889,.62,0,.58);tone(43,88,.92,.124,0,.548);break;
    case 'bump':thud();thud(.111,.68,-.24);metal(365,.096,.041,.43,.245);break;
    case 'wire':metal(876,.087,0,-.31,.305);spray(362,2432,.239,.136,.026,.039,-.43,2);break;
    case 'peck':metal(r(740,863),.142,0,.33,.126);tone(596,218,.083,.097,0,.001,.24);spray(3516,987,.081,.22,.013,.001,.24);break;
    case 'twang':tone(619,106,.553,.134,0,.004,.44,'triangle');tone(904,147,.33,.071,.019,.004,.36);swish(.74,.061,.5);break;
    case 'doors':metal(184,.174);thud(.185,.93,-.53);thud(.222,.84,.47);swish(1.08,.072);break;
    case 'hop':thud(0,.332);flutter(.59,.024);break;
    case 'lift':thud(0,.521);spray(338,2841,.187,.306);break;
    case 'wings':flutter(.93);swish(.8,.061);break;
    case 'land':thud(0,.762);if(inVan)metal(422,.074,.012);else spray(2490,1228,.303,.302,.015,.008);break;
    case 'dog':{let side=1;if(state){const dog=state.tracks?.find(o=>o.type==='dog'&&o.d>state.distance-.08);side=dog?.side||1}bark(0,.78,side*.68);bark(.285,1,side*.43);break}
    case 'stoat':spray(2196,631,.312,.238,0,.036,.58);tone(1730,838,.189,.039,.058,.017,.31,'triangle');break;
    case 'crash':
      thud(0,1.17);flutter(.73,.082);
      if(detail==='snare')metal(618,.209);
      else if(detail==='mud'||detail==='bridge'){spray(506,1582,.614,.471);spray(3186,821,.323,.291,.036,.022)}
      else {spray(2721,610,.132,.36);tone(431,150,.165,.092);thud(.111,.64)}
      break;
    case 'berry':{
      const f=1046+119*(Number(detail)||1);
      tone(f*.79,f,.148,.079,0,.003);tone(f*2.31,f*2.29,.229,.022,.003);
      spray(5724,2340,.094,.077);break;
    }
    case 'rush':swish(1.25);tone(146,358,.358,.088,0,.051);flutter(.54,.104);break;
    case 'burst':swish(1.46);spray(638,2790,.41,.245,.037,.087);break;
    case 'zone':swish(.6);break;
    case 'boom':boom(.7+.34*clamp(((state?.distance||1560)-1560)/220));break;
    case 'home':boom(.83,.44);bird(1.19,.921,-.34);bird(.9,1.527,.61);break;
    }
  }
  function update(s,dt=1/60){
    state=s;
    if(!ctx||paused||!s)return;
    phase=s.phase;
    const van=phase==='van',run=phase==='run',leap=phase==='leap',home=phase==='home',intro=phase==='intro',
      result=phase==='result',caught=phase==='caught',hush=phase==='title'||!phase,
      speed=s.speed||0,now=s.t||0,d=s.distance||0,glide=s.glide||0;
    const doors=van?s.open||0:leap||run?1:0,night=clamp((1070-d)/598),
      dawn=home||result?1:run?clamp((d-862)/621):0;
    const rush=s.rush>0||s.boost>0,chase=caught?3:s.danger||0;
    const weather=van?1:run||leap||caught?night:intro?.291:0;
    const pursuit=van?.28:leap?.19:run||caught?(.062+.127*chase):0;
    approach(early.gain,van?.24-.167*doors:.071);
    approach(returning.gain,van?.033:.168);
    approach(roof.vol,van?.131-.089*doors:weather*.058,.32);
    approach(roof.hz,van?1240+155*abs(sin(now*2.17)):2780,.31);
    approach(wet.vol,.052*weather*(van?.3:1),.34);
    approach(leaf.vol,hush?0:.021+.063*dawn+.017*sin(now*.827),.58);
    approach(pulse.vol,.167*pursuit,.338);
    approach(grit.vol,hush?0:van?.223:run?.077+.017*speed:leap?.143:.018);
    approach(wind.vol,hush?0:.04+.183*doors+.092*glide+(rush?.063:0)+.017*sin(now*1.228),.23);
    approach(wind.hz,196+16.78*speed+81*glide+26*sin(now*.75),.28);
    approach(diesel.vol,pursuit*(1-.86*clamp((d-1330)/282)),.318);
    approach(diesel.source.playbackRate,.812+.133*chase+.047*sin(now*1.311)+.039*sin(now*2.28)+(van?.15:0),.28);
    approach(diesel.hz,179+chase*186+90*doors,.25);
    if(!level)return;
    if(van&&s.slide>.18&&oldSlide<=.18){spray(1120,455,.504,.31,0,.063,.14,1.43);metal(263,.072,.097,.33)}
    oldSlide=s.slide;
    const step=Math.floor((s.stride||0)/PI);
    if(oldStep>=0&&oldStep!==step&&!s.air&&speed>.31&&(run||van||home)&&!s.freeze){
      const pan=step%2?.116:-.116,v=van?.076:home?.11:.073;
      const wood=run&&s.biome===1&&s.tracks?.some(o=>o.type==='bridge'&&abs(o.d-d)<5.9);
      tone(wood?r(244,308):r(132,221),wood?171:88,.078,v*.84,0,.001,pan);
      spray(wood?1012:r(1202,2592),470,.086,v*1.25,0,.001,pan);
      if(van)tone(r(629,704),617,.068,.019,.006,.002,pan);
      else spray(r(4100,5240),1291,.076,v*(night*.52+.35),.016,.005,-pan);
    }
    oldStep=step;
    if((flap-=dt)<=0&&s.glide>.4){
      flutter(leap?.91:.63);flap=leap?.45:.304;
    }
    if((drip-=dt)<=0&&weather>.25){
      const pan=r(-.82,.82);
      spray(r(3161,5817),1480,.067,.076*weather,0,.001,pan,1.71);
      if(van)tone(r(921,1529),734,.072,.013,0,.001,pan);
      drip=r(.067,.315);
    }
    if((chirp-=dt)<=0&&(dawn>.08||intro)){
      bird(intro?.53:.46+dawn*.36,0,r(-.84,.84));
      chirp=r(1.18,4.31)/(dawn+.35);
    }
  }
  return {start,volume,pause,play,update};
};
})(typeof window==='object'?window:globalThis);
