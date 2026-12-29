// A bed of filtered wind, cloth and footfalls. Short transients are synchronized
// with actions. No network, autoplay or persisted AudioContext required.
const Sound=(()=>{
  let ctx, master, air, filter, hiss, active=true;
  const ramp=(param,value,time=.15)=>param.setTargetAtTime(value,ctx.currentTime,time);
  function start(){
    if(!window.AudioContext || !active)return;
    if(ctx){ if(ctx.state==='suspended')ctx.resume().catch(()=>{});return; }
    try{
      ctx=new AudioContext();
      master=ctx.createGain();master.gain.value=.58;master.connect(ctx.destination);
      hiss=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
      const data=hiss.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      const source=ctx.createBufferSource();
      source.buffer=hiss;source.loop=true;
      air=ctx.createGain();air.gain.value=.035;
      filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=510;
      source.connect(filter).connect(air).connect(master);source.start();
      const breeze=ctx.createOscillator(),depth=ctx.createGain();
      breeze.frequency.value=.115;depth.gain.value=118;
      breeze.connect(depth).connect(filter.frequency);breeze.start();
    }catch{ctx=null;}
  }
  function ambience(loc){
    if(!air)return;
    const cold=['reach','ridge'].includes(loc),indoor=['city','outpost','server','epilogue'].includes(loc);
    ramp(air.gain,cold?.095:indoor?.026:.050,.7);
    ramp(filter.frequency,cold?900:indoor?320:550,.7);
  }
  function toggle(value){
    active=value;
    if(value)start();
    if(master)ramp(master.gain,value?.58:0,.04);
  }
  function pulse(noisy,hz,end,seconds,level,delay=0,kind='sine'){
    const t=ctx.currentTime+delay,g=ctx.createGain(),src=noisy?ctx.createBufferSource():ctx.createOscillator();
    let voice=src;
    if(noisy){
      src.buffer=hiss;voice=ctx.createBiquadFilter();voice.type='bandpass';
      voice.Q.value=.86;src.connect(voice);
    } else src.type=kind;
    voice.frequency.setValueAtTime(hz,t);voice.frequency.exponentialRampToValueAtTime(end,t+seconds);
    g.gain.setValueAtTime(.00001,t);
    g.gain.exponentialRampToValueAtTime(level,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+seconds);
    voice.connect(g).connect(master);src.start(t);src.stop(t+seconds+.01);
  }
  function play(id){
    if(!active||!ctx||!master)return;
    const ping=(...a)=>pulse(false,...a),noise=(...a)=>pulse(true,...a);
    switch(id){
      case 'foot':noise(760+Math.random()*360,180,.16,.13);ping(100,45,.085,.065);break;
      case 'paw':noise(1200,430,.11,.085);noise(1600,300,.09,.07,.068);break;
      case 'servo':ping(260,85,.13,.08);noise(2700,600,.17,.09);break;
      case 'move':ping(670,510,.065,.08);break;
      case 'back':ping(490,260,.13,.1);break;
      case 'ok':ping(555,880,.11,.11);noise(3300,1440,.08,.09);break;
      case 'hit':noise(800,95,.34,.75);ping(152,41,.22,.36);break;
      case 'slash':noise(420,5600,.29,.52);break;
      case 'alert':noise(2300,150,.43,.54);ping(490,60,.33,.16);break;
      case 'grit':ping(110,40,.46,.38);noise(600,250,.41,.44);break;
      case 'solar':noise(700,6200,.68,.34);ping(170,1370,.63,.17);break;
      case 'analyze':ping(1440,310,.5,.11);ping(920,925,.2,.09,.25);break;
      case 'stealth':noise(3800,240,.6,.32);break;
      case 'heal':ping(480,1480,.42,.12);ping(960,1440,.49,.075,.12);break;
      case 'win':ping(820,827,1.1,.18);ping(1643,1642,.6,.05);break;
      case 'lose':ping(190,50,1.1,.22);break;
      case 'paper':noise(1230,2850,.27,.16);noise(2140,450,.24,.11,.08);break;
      case 'link':ping(1160,1160,.16,.11);ping(1160,1160,.3,.09,.3);break;
    }
  }
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else if(active)start()});
  return {start,toggle,play,ambience};
})();
