/* The Turret · Web Audio effects. Seeded contact, resonances and room tails
   are baked once per post. A fixed bank of gain/pan strips mixes the cues. */
function makeSound() {
  'use strict';
  const rate=32000, {min,max}=Math;
  const banks=[],pcm=[];
  let ctx,master,bus,bed,rotor,channels,post=-1,round=0,hitIndex=0;
  let enabled=true,volume=.85,paused=false,spinning=false;

  // The menu can warm the exact same PCM off the rendering thread before
  // the first gesture. Only unlock() creates or resumes an AudioContext.
  function synthesize(id,rate) {
    const tau=2*Math.PI;
    const {min,max,sin,exp,sqrt,tanh,round:nearest,ceil,imul}=Math;
    let seed=761+id*201;
    const rng=()=>((seed=(imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function render(seconds,write,overlap=0,drive=1) {
      const size=nearest(seconds*rate),cross=nearest(overlap*rate);
      const data=new Float32Array(size+cross),len=data.length;
      // Excite a resonator with a pitch sweep, or a band of turbulent noise.
      // Decay and attack are independent. A tiny end fade avoids cutoffs.
      function layer(noise,start,dur,amp,lo,hi,attack=.001,decay=.16,sweep=.055,trem=0) {
        const first=nearest(start*rate),n=min(len-first,ceil(dur*rate));
        const f1=1-exp(-tau*lo/rate),f2=1-exp(-tau*hi/rate);
        const k=exp(-1/(rate*decay)),bend=exp(-1/(rate*sweep));
        const norm=noise?2.2/sqrt(max(.002,f2-f1)):1;
        let a=0,b=0,angle=0,p=1,g=amp*norm,ampA=1/(attack*rate),pulse=0;
        for(let i=0;i<n;i++){
          let sample;
          if(noise){
            const raw=rng()*2-1;
            a+=f1*(raw-a);b+=f2*(raw-b);sample=b-a;
          }else{
            angle+=tau/rate*(hi+(lo-hi)*p);p*=bend;sample=sin(angle);
          }
          pulse+=tau*trem/rate;
          data[first+i]+=g*sample*min(1,i*ampA,(n-i)/137)*(trem?.72+.28*sin(pulse):1);
          g*=k;
        }
      }
      function tone(...a){layer(false,...a)}
      function noise(...a){layer(true,...a)}
      function echo(ms,gain,damping) {
        const lag=nearest(rate*.001*ms);
        let y=0;
        for(let i=lag;i<len;i++){
          y+=damping*(data[i-lag]-y);data[i]+=y*gain;
        }
      }
      write(tone,noise,echo,seconds+overlap);
      const dst=new Float32Array(size);
      let dc=0;
      for(let i=0;i<len;i++){
        dc+=(data[i]-dc)*.003;
        data[i]=tanh((data[i]-dc)*drive);
      }
      for(let i=0;i<size;i++){
        if(cross){
          const w=i/cross;
          dst[i]=i>=cross?data[i]:seconds<1?data[i]*w+data[i+size]*(1-w):data[i]*sqrt(w)+data[i+size]*sqrt(1-w);
        }
        else dst[i]=data[i]*min(1,i/14,(size-i)/512);
      }
      return dst;
    }
    const field=render(4.62,(tone,noise,echo,d)=>{
      // Wind in the embrasure, prop wash, Pacific swell or a pressure hull.
      noise(0,d,.16,29,190,.022,220,1,.73);
      if(id===0){
        noise(0,d,.13,166,1050,.026,220,1,.31);
        noise(0,d,.022,1500,6270,.05,130);
        for(let j=0;j<42;j++)noise(rng()*4.8,.078,.1+.25*rng(),890,7300,.0009,.007);
      }else if(id===1){
        for(const f of [47.2,48.7,95.4,143.1])tone(0,d,.17,f,f,.03,280,1,2.7);
        noise(0,d,.21,111,710,.02,220,1,24);
        noise(0,d,.06,712,4300,.06,110);
      }else if(id===2){
        noise(0,d,.19,148,1800,.02,120,1,.51);
        for(let i=0;i<4;i++)noise(i*1.03,1.9,.21,1300,5500,.55,.87);
        tone(0,d,.118,77,77,.01,100);
      }else{
        tone(0,d,.21,52.1,52,.03,90);
        tone(0,d,.16,103.7,104.4,.02,150,2,.4);
        tone(0,d,.045,417.2,411,.04,260,5,.77);
        noise(0,d,.08,480,2100,.02,260,1,.46);
      }
    },.24);

    function discharge() {
      if(id===0)return render(.68,(tone,noise,echo)=>{
        // Bed, string and two short catches on the return of the rack.
        tone(0,.21,.73,169,59,.0013,.052,.019);
        noise(0,.28,.35,67,390,.0011,.061);
        noise(.003,.16,.42,557,6140,.001,.019);
        for(const h of [1,2.03,3.1,5.42]){
          tone(.001,.56,.61/h**.71,199*h,121*h,.001,.163/h**.26,.039,12.7);
          tone(.012,.46,.19/h,224*h,124*h,.001,.135,.031);
        }
        noise(.023,.24,.17,730,3150,.051,.097);
        for(const t of [.174,.214,.286]){
          tone(t,.105,.20,551,250,.0011,.021,.009);
          noise(t,.083,.16,870,6700,.0006,.013);
        }
        // Final seating click at the end of the fork stroke.
        noise(.366,.068,.135,1050,4490,.0008,.008);
        tone(.367,.085,.18,518,171,.0007,.019,.008);
        echo(48,.23,.29);echo(81,.14,.15);
      });
      if(id===1)return render(.34,(tone,noise,echo)=>{
        // Twin breeches, with the second report slightly behind the first.
        for(const t of [0,.021+rng()*.006]){
          noise(t,.174,.76,120,1060,.0007,.033);
          noise(t,.086,.58,720,7880,.0006,.012);
          tone(t,.16,.83,217,64,.0008,.034,.013);
          noise(t+.003,.23,.35,34,215,.002,.054);
        }
        noise(.053,.083,.16,1580,6700,.001,.016);
        tone(.052,.108,.077,1699,1087,.0007,.037,.014);
        echo(12,.31,.62);echo(29,.26,.31);echo(47,.12,.19);
      },0,1.2);
      if(id===2)return render(.864,(tone,noise,echo,d)=>{
        // A continuous rotating burst avoids timing gaps on slower screens.
        for(let j=0;j*.027<d;j++){
          const t=j*.027+rng()*.00135;
          tone(t,.044,.86,227,67,.0009,.012,.006);
          noise(t,.052,.58,190,1510,.0007,.012);
          noise(t,.035,.4,1830,7040,.0004,.0056);
        }
        tone(0,d,.16,111.11,111.11,.001,120,1,37);
        tone(0,d,.068,444.44,444.44,.002,120,1,37);
        noise(0,d,.21,30,227,.02,120);
        echo(9.7,.4,.23);echo(18,.23,.5);
      },.108,1.24);
      return render(.44,(tone,noise,echo)=>{
        tone(0,.29,.51,367,50,.002,.059,.014);
        tone(0,.26,.49,2320,201,.002,.059,.034);
        tone(.006,.36,.33,2514,153,.002,.083,.037);
        tone(.016,.33,.157,313,1695,.014,.065,.151);
        noise(0,.165,.20,1250,8730,.002,.025);
        noise(.006,.19,.26,47,466,.0015,.066);
        echo(26,.32,.53);echo(43,.25,.63);echo(68,.18,.7);
      });
    }

    function breakup() {
      return render([1.02,1.31,1.38,1.15][id],(tone,noise,echo)=>{
        const impact=[88,58,68,50][id];
        tone(0,.61,.77,202,impact,.002,.103,.023);
        noise(.003,.85,.69,34,id===0?477:229,.002,.186);
        noise(0,.44,.58,214,2013,.001,.077);
        noise(0,.173,.37,1140,7850,.001,.031);
        if(id===0){
          for(let i=0;i<21;i++){
            const at=.032+rng()**1.8*.587;
            const f=318+2060*rng();
            tone(at,.149,.23,f,f*.84,.001,.023);
            noise(at,.11,.22,580,6320,.0008,.017);
          }
        }else if(id===1){
          noise(.082,.94,.54,61,600,.015,.24,.1,15);
          noise(.097,.76,.21,270,2600,.031,.242);
          tone(.126,.76,.25,144,37,.02,.244,.256);
          tone(.121,.58,.112,975,322,.023,.133,.151,31);
          for(let j=0;j<8;j++)noise(.11+rng()*.45,.13,.24,1350,4990,.001,.018);
        }else if(id===2){
          noise(.058,1.23,.48,382,2750,.06,.308,.1,8.2);
          noise(.101,1.15,.22,2130,7700,.21,.441);
          for(let j=0;j<64;j++){
            const f=280+790*rng();
            tone(.18+rng()*.8,.096,.06,f,f*2.15,.002,.014,.025);
          }
        }else{
          tone(.007,.51,.39,84,651,.012,.133,.195,27);
          tone(.036,.63,.29,451,32,.016,.228,.122);
          for(let j=0;j<12;j++){
            const f=1460+2010*rng();tone(.032+rng()*.29,.44,.083,f,f*.7,.002,.087,.36);
          }
        }
        echo(28,.24,.42);echo(69,.29,.29);echo(113,.14,.18);
      },0,1.04);
    }
    const rush=render(.93,(tone,noise,echo)=>{
      noise(0,.79,.64,51,543,.079,.197);
      noise(.012,.76,.32,539,3040,.144,.196);
      if(id===0){
        for(let j=0;j<9;j++)noise(j*.063,.118,.26,306,1447,.002,.037);
      }else{
        const engine=[0,166,227,481][id];
        for(const h of [1,2.04,3.1])tone(0,.86,.47/h,h*engine,h*engine*.36,.125,.31,.29,id===1?34:22);
        if(id===2)noise(0,.75,.19,1110,5380,.15,.25);
        if(id===3)tone(.08,.51,.21,2008,118,.026,.107,.083);
      }
      echo(51,.17,.26);
    });
    const coast=id===2?render(.42,(tone,noise,echo)=>{
      tone(0,.38,.32,460,29,.002,.072,.063);
      noise(0,.37,.38,81,761,.002,.095);
      noise(0,.31,.14,430,4185,.002,.068);
      echo(47,.21,.15);
    }):null;
    return {field,shots:id===2?[discharge()]:[discharge(),discharge(),discharge()],hits:[breakup(),breakup()],rush,coast};
  }

  if(window.Worker&&window.URL?.createObjectURL&&window.Blob){
    // No external script, network access, permissions or speakers involved.
    // Some webviews disallow Blob workers. In that case prepare() computes
    // the same deterministic samples synchronously on first entry.
    let url,worker;
    const release=()=>{
      worker?.terminate();
      if(url)window.URL.revokeObjectURL(url);
      url=worker=null;
    };
    try{
      const code='const make='+synthesize.toString()+';for(let id=0;id<4;id++){'+
        'const b=make(id,'+rate+');postMessage({id,b},Object.values(b).flat().filter(Boolean).map(v=>v.buffer))}';
      url=window.URL.createObjectURL(new window.Blob([code],{type:'text/javascript'}));
      worker=new window.Worker(url);
      worker.onmessage=({data:{id,b}})=>{
        if(!banks[id])pcm[id]=b;
        if(id===3)release();
      };
      worker.onerror=release;
    }catch{release()}
  }
  function prepare(id){
    const b=pcm[id]||synthesize(id,rate);
    pcm[id]=null;
    function convert(data){
      const buffer=ctx.createBuffer(1,data.length,rate);
      buffer.getChannelData(0).set(data);
      return buffer;
    }
    return {field:convert(b.field),rush:convert(b.rush),hits:b.hits.map(convert),
      shots:b.shots.map(convert),coast:b.coast&&convert(b.coast)};
  }

  // Buffer sources are one-shot nodes in Web Audio. Reuse the expensive
  // synthesis buffers and mix graph, including dedicated beds and rotor.
  function strip() {
    const gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
    if(pan){gain.connect(pan);pan.connect(bus)}else gain.connect(bus);
    return {gain,pan,src:null,until:-1};
  }
  function stop(channel) {
    const src=channel.src;
    if(!src)return;
    channel.src=null;
    const t=ctx.currentTime;
    channel.gain.gain.cancelScheduledValues(t);
    channel.gain.gain.setTargetAtTime(0,t,.006);
    src.stop(t+.03);
    channel.until=t+.03;
  }
  function quiet() {
    if(!ctx)return;
    stop(bed);stop(rotor);
    for(const ch of channels)stop(ch);
    spinning=false;
  }
  function play(buffer,level,pan=0,speed=1,loop=null,from=null){
    const t=ctx.currentTime;
    let ch=loop;
    if(!ch){
      ch=channels.find(v=>v.until<=t);
      if(!ch)return; // Never cut a report off to make room for excess debris.
    }
    const src=ctx.createBufferSource();
    const g=ch.gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(loop?0:level,t);
    if(loop)g.setTargetAtTime(level,t,loop===bed?.092:.003);
    if(ch.pan){
      const p=ch.pan.pan;
      p.cancelScheduledValues(t);
      p.setValueAtTime(from===null?pan:from,t);
      if(from!==null)p.linearRampToValueAtTime(pan,t+.43);
    }
    src.buffer=buffer;src.loop=!!loop;src.playbackRate.value=speed;
    src.connect(ch.gain);ch.src=src;
    ch.until=loop?Infinity:t+buffer.duration/speed;
    src.onended=()=>{src.disconnect();if(ch.src===src)ch.src=null};
    src.start(t);
  }
  function unlock(){
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      try{ctx=new Audio()}catch{return}
      master=ctx.createGain();master.connect(ctx.destination);
      // A soft safety knee handles rare coincident hits in dense formations.
      if(ctx.createDynamicsCompressor){
        bus=ctx.createDynamicsCompressor();
        bus.threshold.value=-7;bus.knee.value=7;bus.ratio.value=9;
        bus.attack.value=.002;bus.release.value=.12;bus.connect(master);
      }else bus=master;
      bed=strip();rotor=strip();channels=Array.from({length:20},strip);
      master.gain.value=enabled&&!paused?volume:0;
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function set(on,v,pause){
    enabled=!!on;volume=min(1,max(0,v));paused=!!pause;
    if(!ctx)return;
    const audible=enabled&&!paused&&volume>0;
    master.gain.setTargetAtTime(audible?volume:0,ctx.currentTime,.009);
    if(!audible)quiet();
  }
  function active(id){
    if(id!==post){quiet();post=id;round=0;hitIndex=0}
    if(!ctx||!enabled||paused||!volume||id<0||id>3)return null;
    const bank=banks[id]||(banks[id]=prepare(id));
    if(!bed.src)play(bank.field,[.113,.144,.115,.134][id],0,1,bed);
    return bank;
  }
  function fire(id){
    const b=active(id);
    if(!b)return;
    if(id===2){
      if(!spinning){
        play(b.shots[0],.52,0,1,rotor);
        spinning=true;
      }
    }else{
      const n=round++;
      const pan=id===1?(n%2?.18:-.18):0;
      play(b.shots[n%3],[.68,.49,0,.57][id],pan,.956+.088*Math.random());
    }
  }
  function hit(id,pan=0,weight=.5){
    const b=active(id);
    if(b)play(b.hits[hitIndex++%2],.31+.29*weight,.78*pan,1.065-.13*weight+Math.random()*.053);
  }
  function flyby(id,pan=0){
    const b=active(id);
    if(b)play(b.rush,.34,.93*pan,.94+.13*Math.random(),null,-.4*pan);
  }
  function update(id,held){
    const b=active(id);
    if(!b||id!==2)return;
    if(held&&!spinning)fire(2);
    if(!held&&spinning){
      stop(rotor);spinning=false;
      play(b.coast,.41,0,.97+.055*Math.random());
    }
  }
  return {unlock,set,fire,hit,flyby,update};
}
