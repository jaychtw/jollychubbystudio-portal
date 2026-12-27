// Foley for the alley. The only sources are noise and oscillators. One-time
// synthesis keeps rapid impacts, thrown props and a full riot inexpensive.
(function () {
  'use strict';
  const rate=24000, tau=Math.PI*2, sin=Math.sin, exp=Math.exp;
  const clamp=(a,b=0,c=1)=>Math.min(c,Math.max(b,a));
  function makeClip(name) {
    const lengths={tap:.38,miss:.17,whack:.32,shoot:.25,parry:.59,swoosh:.61,shut:.37,open:.56,snore:1.52,angry:.77,yawn:1.17,
      coin:.75,glass:1.03,rooster:1.64,wing:.49,cat:.88,milk:.92,hit:.27,splash:1.14,cloth:.54,whistle:1.07,noon:2.51,bell:3.63,
      steps:.24,boot:.27,alarm:.56,tick:.11,paper:.4,medal:.97,riot:2.37,air:5,gulls:1.27,
      splinter:.92,clatter:.78,thud:.27};
    const duration=lengths[name];
    if(!duration)return;
    const pcm=new Float32Array(Math.ceil(duration*rate));
    let seed=0x61786d3b;
    const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    const noise=()=>rnd()*2-1;
    function layer(start,seconds,fn){
      const first=Math.round(start*rate),last=Math.min(pcm.length,first+Math.round(seconds*rate));
      for(let i=first;i<last;i++){
        const t=(i-first)/rate;pcm[i]+=fn(t,t/seconds);
      }
    }
    function ring(at,hz,decay,amp,slide=0){
      layer(at,decay*6,t=>amp*exp(-t/decay)*sin(tau*t*(hz+.5*slide*t)));
    }
    function chirp(at,d,from,to,amp,flutter=0){
      let phase=0;
      layer(at,d,(t,x)=>{
        phase+=tau/rate*(from+(to-from)*x+flutter*sin(50*t));
        return sin(phase)*amp*Math.min(x*23,(1-x)*9,1);
      });
    }
    function wind(at,d,amp,lo,hi,attack=.06,swell=0){
      const fa=1-exp(-tau*lo/rate),fb=1-exp(-tau*hi/rate);let high=0,low=0;
      layer(at,d,(t,x)=>{
        const v=noise();high+=fb*(v-high);low+=fa*(v-low);
        return (high-low)*amp*Math.min(1,x/attack)*(1-x)**1.8*(1+swell*sin(t*67));
      });
    }
    function thud(at,strength=1,pitch=1){
      wind(at,.1,.42*strength,80,1950,.013);
      ring(at,141*pitch,.023,.37*strength,-390);
      ring(at,305*pitch,.015,.18*strength);
      ring(at+.009,537*pitch,.013,.1*strength);
    }
    function clink(at,freq,a,decay=.084){
      wind(at,.027,.26*a,230,7600,.02);
      ring(at,freq,decay,.26*a);ring(at,1.78*freq,decay*.48,.14*a);
      ring(at,2.81*freq,decay*.39,.067*a);
    }
    // A voiced pulse excites two vocal-tract resonances. Breath and a gently
    // wandering pitch give the neighbours, cat and rooster different timbres.
    function voice(at,d,start,end,a,formant,second,bend=0,breath=.12,vibrato=6){
      let phase=0,prev=0;
      function resonator(hz,band){
        const r=exp(-Math.PI*band/rate),b=2*r*cosine(hz),c=r*r;let u=0,v=0;
        function cosine(f){return Math.cos(tau*f/rate);}
        return input=>{const w=(1-r)*input+b*u-c*v;v=u;u=w;return w;};
      }
      const one=resonator(formant,145),two=resonator(second,188),three=resonator(2561,354);
      const animal=start>260;
      let rasp=0;
      layer(at,d,(t,x)=>{
        const pitch=start+(end-start)*x+bend*sin(x*Math.PI)+vibrato*sin(37*t)+1.25*sin(71*t);
        phase=(phase+pitch/rate)%1;
        const puff=sin(Math.PI*clamp(phase*(animal?2.2:2.64)));
        rasp+=.032*(noise()-rasp);
        const pulse=(puff-prev)*(animal?16:8)+breath*(noise()+rasp*2.3);prev=puff;
        const timbre=.73*one(pulse)+.89*two(pulse)+.38*three(pulse)+.036*noise()*breath+.2*rasp*breath;
        const colour=animal?1.5:2.8;
        const grit=animal?1:1+.15*sin(171*t)+.074*sin(134*t)+.058*sin(327*t);
        const vowel=animal?1:1-.42*clamp((x-.45)*3.5);
        
        return a*clamp(Math.min(x*13,(1-x)*4.5))*(.92+.08*sin(t*39))*Math.tanh(timbre*colour*grit*vowel);
      });
    }
    switch(name){
      case 'tap':
        thud(0,.46,2.07);clink(.003,1281,.74,.065);ring(.004,628,.043,.157);break;
      case 'miss':
        wind(0,.17,.65,270,2100,.45);wind(.025,.12,.11,2100,6700,.34);break;
      case 'whack':
        thud(0,1.04,.78);wind(.002,.083,.24,320,6750);ring(.011,275,.059,.23);
        thud(.046,.23,1.9);break;
      case 'thud':
        thud(0,.86,.81);ring(.003,179,.042,.21,-192);ring(.002,467,.019,.097);
        wind(.01,.169,.35,124,804,.05);break;
      case 'splinter':
        // The main split is fast. Shorter fibres snap at increasing intervals,
        // followed by the uneven, hollow sound of loose boards hitting the flags.
        thud(0,.92,.84);wind(0,.19,.76,344,7140,.012);
        ring(.005,211,.06,.21,-722);ring(.018,763,.035,.13,-1360);
        for(let j=0;j<21;j++){
          const at=.009+.226*rnd()**1.7,pitch=620+rnd()*1850;
          wind(at,.018+.043*rnd(),.28+.23*rnd(),870,8700,.016);
          ring(at,pitch,.009,.062+rnd()*.08,-1860);
        }
        for(let j=0;j<11;j++){
          const at=.215+j*.047+rnd()*.069,hz=127+rnd()*164,gain=(1-at)*.62;
          thud(at,gain,hz/142);ring(at+.003,hz*3.72,.042,.21*gain);
          wind(at,.072,.44*gain,425,5850,.032);
        }break;
      case 'clatter':
        // Three differently pitched, filled glass bottles. Each makes a paired
        // neck and heel contact, then a shorter rattle as it rolls and settles.
        for(const [at,hz] of [[0,993],[.052,1178],[.129,879]]){
          clink(at,hz*1.73,.46,.045);
          const floor=at+.18+.078*rnd();
          for(const [lag,gain] of [[0,1],[.044,.63],[.128,.39],[.192,.2]]){
            const t=floor+lag;
            thud(t,.39*gain,1.42);clink(t,hz*(lag===.044?1.73:1),.81*gain,.056);
            ring(t,.37*hz,.036,.134*gain);
          }
        }break;
      case 'shoot':
        wind(0,.145,.5,710,5300,.033);chirp(0,.068,1140,180,.31);
        ring(.007,671,.046,.19);ring(.001,1764,.035,.059);thud(.006,.4,1.7);
        chirp(.052,.103,3100,1810,.052,105);break;
      case 'parry':
        thud(0,.72,1.45);clink(0,824,1.18,.14);clink(.009,1493,.52,.114);
        wind(0,.158,.58,830,6300);chirp(.033,.177,1162,3055,.068,33);break;
      case 'swoosh':
        for(let i=0;i<3;i++){
          const at=.196*i;
          wind(at,.217,.81,90,1560,.46);wind(at+.039,.158,.221,1420,6270,.37);
          chirp(at+.061,.092,410+i*19,134,.061);
        } break;
      case 'shut':
        wind(0,.194,.36,142,2550,.43,.32);thud(.114,.72,.73);thud(.158,.39,1.54);clink(.172,1260,.28,.046);break;
      case 'open':
        thud(0,.51,1.22);wind(.017,.44,.44,193,1775,.39,.23);
        chirp(.068,.275,436,674,.064,41);chirp(.093,.245,878,1340,.032,81);
        thud(.358,.62,.82);clink(.372,1164,.23,.037);break;
      case 'snore':
        wind(.012,1.13,.88,111,1010,.6,.78);voice(.02,.9,54,98,.173,328,915,49,1.8,14);
        for(let i=0;i<24;i++)wind(.19+.027*i,.037,.28,520,1943,.19,.27);
        wind(1.02,.49,.32,700,3880,.33);chirp(1.068,.356,903,735,.044,41);break;
      case 'angry':
        voice(0,.219,153,232,.297,773,1180,64,.7);
        voice(.233,.35,195,129,.317,573,1860,73,.93);wind(.55,.17,.23,991,5620);break;
      case 'yawn':
        wind(0,.27,.23,380,2720,.36);
        voice(.071,.921,101,72,.29,655,1116,75,1.32);
        wind(.81,.35,.28,350,1920,.18);break;
      case 'coin':
        clink(0,1872,.68,.099);clink(.084,2461,.62,.124);ring(.1,3265,.126,.043);break;
      case 'glass':
        thud(0,.6,1.3);wind(0,.36,.46,1170,9580,.012);
        for(let j=0;j<35;j++)clink(.009+.76*rnd()**2,1090+rnd()*2600,.11+.142*rnd(),.024+.061*rnd());
        break;
      case 'rooster':
        for(const [at,d,lo,hi,bend] of [[0,.18,423,626,48],[.19,.186,657,592,65],[.387,.267,719,634,57],[.665,.11,543,569,41],[.774,.814,661,442,129]]){
          voice(at,d,lo,hi,.274,1310,2365,bend,.9,19);
          wind(at,d,.24,975,3460,.11,.23);
        } break;
      case 'wing':
        for(let i=0;i<3;i++){wind(i*.138,.148,.43,130,1580,.36);wind(i*.138+.031,.106,.14,1550,6140,.16,.52);}break;
      case 'cat':
        voice(0,.199,306,663,.232,901,2230,43,.15,18);
        voice(.148,.68,574,271,.26,1226,1885,162,.29,21);break;
      case 'milk':
        for(let i=0;i<8;i++){
          const at=i*.079+rnd()*.051;
          clink(at,695+rnd()*675,.55,.093);ring(at,319+77*rnd(),.052,.098);
          thud(at,.34,1.29);
        }break;
      case 'hit':
        thud(0,1,.73);wind(.002,.207,.49,90,3940);
        chirp(.004,.109,254,61,.22);break;
      case 'splash':
        wind(0,.68,.69,107,2730,.07,.15);wind(.056,1.02,.32,1310,7610,.29,.2);
        for(let j=0;j<41;j++){
          const x=rnd(),f=285+1709*rnd();chirp(.021+x*.93,.015+.047*rnd(),f,f*1.57,.079*(1-.64*x));
        }break;
      case 'cloth':
        thud(0,.36,2.46);ring(.008,1428,.017,.083);
        for(let i=0;i<9;i++)wind(.011+i*.006+rnd()*.004,.026,.25,1100,6820,.09);
        wind(0,.282,.68,99,2021,.55,.46);wind(.176,.361,.57,361,2797,.36,.35);
        thud(.097,.31,.88);wind(.302,.232,.44,124,1479,.17,.32);break;
      case 'whistle':
        for(const [at,d] of [[0,.222],[.292,.606]]){
          wind(at,d,.29,1853,5933,.13);chirp(at,d,1713,1942,.153,17);
          chirp(at,d,1750,1971,.1,13);chirp(at+.013,d,3447,3862,.023,11);
        }break;
      case 'noon':
        wind(0,2.41,.21,270,1270,.25,.083);
        for(const [hz,level] of [[219,.17],[223,.096],[321,.096],[436,.067],[659,.041]]){
          let phase=0;
          layer(.03,2.37,(t,x)=>{
            const air=clamp(Math.min(t*6,(1-x)*3.2));
            phase+=tau*hz*(.78+.22*air+.003*sin(t*13))/rate;
            return sin(phase)*level*air;
          });
        }break;
      case 'bell':
        for(const [hz,level,decay] of [[165,.177,1.11],[328,.176,.96],[395,.098,.77],[659,.109,.62],[882,.056,.59],[1307,.036,.423]]){
          ring(0,hz,decay,level);ring(.007,hz*1.004,decay,.42*level);
        }thud(0,.42,.77);break;
      case 'steps':
        thud(.006,.35,.72);wind(.002,.17,.31,110,1490,.136);wind(.075,.121,.132,740,5480,.17,.53);
        thud(.092,.21,1.21);break;
      case 'boot':
        wind(0,.23,.62,100,1810,.34);wind(.073,.143,.14,1525,4502,.33);break;
      case 'alarm':
        for(let i=0;i<9;i++)clink(.049*i,1336+(i%2)*235,.46,.037);break;
      case 'tick':
        ring(0,1564,.008,.112);ring(.008,702,.011,.096);wind(0,.029,.094,720,5873,.03);break;
      case 'paper':
        for(let i=0;i<12;i++)wind(rnd()*.26,.04+.11*rnd(),.13,956,7619,.17,.53);
        wind(0,.394,.42,151,2092,.4,.29);break;
      case 'medal':
        thud(.011,.55,1.47);clink(.014,946,.84,.138);wind(.04,.71,.176,3002,9200,.21);
        for(let i=0;i<10;i++)clink(.052+.033*i,1610+1640*rnd(),.165,.109);break;
      case 'riot':
        for(let i=0;i<11;i++){
          const f=94+rnd()*217;
          voice(i*.143,.347+.391*rnd(),f*1.36,f,.174,553+261*rnd(),1173+583*rnd(),rnd()*122,.45,11);
        }
        wind(0,2.23,.31,215,1270,.41,.18);break;
      case 'air': {
        let lo=0,hi=0,body=0;
        layer(0,duration,t=>{
          const w=noise();lo+=.013*(w-lo);hi+=.18*(w-hi);body+=.043*(w-body);
          return (.6*(body-lo)+.12*(hi-body))*(.74+.13*sin(t*tau*.2)+.116*sin(t*tau*.6));
        });break;
      }
      case 'gulls':
        chirp(0,.104,2607,3496,.057,109);chirp(.113,.14,3472,2027,.049,212);
        chirp(.411,.182,2877,3752,.04,388);chirp(.637,.204,3308,1999,.025,233);break;
    }
    const edge=name==='air'?265:72;
    for(let i=0;i<pcm.length;i++)pcm[i]=Math.tanh(pcm[i]*1.18)*clamp(Math.min(i/8,(pcm.length-i-1)/edge));
    return pcm;
  }
  globalThis.createSound=function createSound(){
    let ctx,master,mix,weather,active=false,volume=.66,day=0,nextCall=0,lastChange=-1;
    const clips=new Map(),lastPlayed=new Map(),playing=new Set();
    function get(name){
      if(!clips.has(name)){
        const sam=makeClip(name); if(!sam)return null;
        const buf=ctx.createBuffer(1,sam.length,rate);buf.getChannelData(0).set(sam);clips.set(name,buf);
      }
      return clips.get(name);
    }
    function warm(){
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;
      ctx=new Audio({latencyHint:'interactive'});mix=ctx.createGain();master=ctx.createGain();master.gain.value=0;
      const compressor=ctx.createDynamicsCompressor();
      compressor.threshold.value=-11;compressor.knee.value=12;compressor.ratio.value=5;
      compressor.attack.value=.003;compressor.release.value=.135;
      mix.connect(compressor);compressor.connect(master);master.connect(ctx.destination);
      // Two quiet, progressively darker wall returns. No feedback oscillator.
      for(const [delay,level,freq] of [[.052,.13,3400],[.121,.071,2250]]){
        const line=ctx.createDelay(.2),echo=ctx.createGain(),filter=ctx.createBiquadFilter();
        line.delayTime.value=delay;echo.gain.value=level;filter.type='lowpass';filter.frequency.value=freq;
        mix.connect(line);line.connect(filter);filter.connect(echo);echo.connect(compressor);
      }
      weather=ctx.createGain();weather.gain.value=.125;
      const air=ctx.createBufferSource();air.buffer=get('air');air.loop=true;air.connect(weather);weather.connect(mix);air.start();
      nextCall=ctx.currentTime+4.2;
      // Spread first-use work across idle frames in the order likely heard.
      if(globalThis.requestIdleCallback){
        const prefetch=['tap','open','coin','swoosh','steps','rooster','yawn','shut','glass','milk','alarm','medal','angry','snore','cat','splash','riot','bell','noon','splinter','clatter','cloth','thud'];
        const prewarm=()=>{get(prefetch.shift());if(prefetch.length)requestIdleCallback(prewarm);};
        requestIdleCallback(prewarm);
      }
    }
    function resume(){
      try{
        if(!ctx)warm();
        if(!ctx)return;
        active=true;ctx.resume().catch(()=>{});
        master.gain.setTargetAtTime(volume,ctx.currentTime,.016);
      }catch(_){active=false;}
    }
    function pause(){
      active=false;if(!ctx||!master)return;
      master.gain.setTargetAtTime(0,ctx.currentTime,.012);
      for(const node of playing)node.stop(ctx.currentTime+.044);
      playing.clear();lastPlayed.clear();
      setTimeout(()=>{if(!active)ctx.suspend().catch(()=>{});},80);
    }
    function setVolume(v){
      volume=clamp(Number(v)||0);
      if(ctx&&active)master.gain.setTargetAtTime(volume,ctx.currentTime,.016);
    }
    function play(name,pan=0){
      if(!active||volume===0||!ctx||playing.size>=24)return;
      const t=ctx.currentTime;
      const gap=name==='steps'?.09:name==='angry'?.167:name==='swoosh'?.21:.034;
      if(t-(lastPlayed.get(name)??-1)<gap)return;
      const buffer=get(name);if(!buffer)return;
      lastPlayed.set(name,t);
      const source=ctx.createBufferSource();source.buffer=buffer;
      const jitter=name==='steps'?.14:name==='angry'?.3:name==='yawn'?.23:name==='bell'||name==='noon'?0:.052;
      source.playbackRate.value=1+(Math.random()-.5)*jitter;
      let panner;
      if(ctx.createStereoPanner&&pan){
        panner=ctx.createStereoPanner();panner.pan.value=clamp(pan,-1,1)*.82;
        source.connect(panner);panner.connect(mix);
      }else source.connect(mix);
      playing.add(source);
      source.onended=()=>{source.disconnect();if(panner)panner.disconnect();playing.delete(source);};
      source.start();
    }
    function ambience(daylight=0){
      if(!ctx||!active)return;
      day=clamp(daylight);
      if(Math.abs(day-lastChange)>.015){
        weather.gain.setTargetAtTime(.125-.051*day,ctx.currentTime,.79);lastChange=day;
      }
      if(ctx.currentTime>nextCall){
        if(day>.14)play('gulls',Math.random()*1.8-.9);
        nextCall=ctx.currentTime+7+Math.random()*14;
      }
    }
    return {resume,pause,setVolume,play,ambience};
  };
})();
