/* Original, non-musical range effects. Seeded PCM lets a seek land on exactly
   the same transient as the first playback. No remote audio or audio files. */
(function () {
  'use strict'
  const rate=24000, rad=2*Math.PI/rate
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  const fade=(x,amount)=>Math.exp(-x/amount)
  function synthesise(ctx,index,arrival) {
    const frag=index<3, earth=index===6||index===7, air=index>=8
    const prop=index===7||index===8||index===9
    const size=[0,.05,.12,.28,.46,.61,.77,.86,.91,.96,1][index]
    let seed=12457*index+(arrival?3:71)
    function random() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      return seed/4294967296
    }
    const duration=arrival?3.3+4.6*size:4
    const buffer=ctx.createBuffer(2,Math.ceil(duration*rate),rate)
    const L=buffer.getChannelData(0), R=buffer.getChannelData(1)
    const count=L.length
    // Resonant pings, small impacts and fast pressure pulses. Pan values are
    // relative to the tracking shot and never represent physical distances.
    function transient(when,hz,decay,gain,pan,grit,drop) {
      const start=Math.floor(rate*when), end=Math.min(count,start+Math.ceil(rate*decay*4.9))
      const left=gain*Math.sqrt(1-pan),right=gain*Math.sqrt(1+pan)
      let phase=0,low=0,mid=0,env=1,fall=1
      const release=fade(1/rate,decay), pitch=fade(1/rate,decay*.43)
      const k=Math.min(1,hz*rad*3.7)
      for(let i=start;i<end;i++) {
        phase+=hz*rad*(1+drop*fall)
        mid+=k*(random()*2-1-mid);low+=k*.17*(mid-low)
        const v=(Math.sin(phase)+grit*(mid-low))*env*Math.min(1,(i-start)/8)
        L[i]+=v*left;R[i]+=v*right
        env*=release;fall*=pitch
      }
    }
    let bass=0,low=0,body=0,mid=0,high=0,wander=0,phase=0,rotor=0
    if (!arrival) {
      // Air on the camera, passing engines and airflow past the exhibit.
      for(let i=0;i<count;i++) {
        const t=i/rate, n=random()*2-1
        bass+=.012*(n-bass); low+=.042*(n-low); mid+=.22*(n-mid); high+=.73*(n-high)
        wander+=.001*(n-wander)
        const wind=1+7*wander
        let x=(low-bass)*.095*wind,pan=.2*Math.sin(2*t)
        if(index===1) {
          const whoosh=fade(t,.48)*smooth(t/.16)
          x+=((low-bass)*.63+(mid-low)*.08)*whoosh*wind
          pan=-.72+.83*smooth(t/1.4)
        } else if(index===3) {
          const near=smooth(t/3.68)
          phase+=rad*(1460-471*near+42*wander)
          x+=(.025+.072*near)*(Math.sin(phase)*(.09+mid*.11)+(mid-bass)*wind+(high-mid)*.24)
        } else if (index>=4) {
          const pass=smooth((t-.71)/1.52)
          const env=(.88+.12*smooth(t/.51))*(1-pass)
          const freq=prop?(index===7?56:78):151
          rotor+=rad*freq*(1.08-.36*pass+.025*wander)
          phase+=rad*(prop?203:1320)*(1-.33*pass+.008*wander)
          const beat=prop?.64+.36*Math.cos(rotor):.90+.1*Math.sin(rotor)
          const roar=(bass*.47+(low-bass)*.43+(mid-low)*.076+(high-mid)*.016)*wind
          const engine=prop
            ? .036*Math.sin(rotor)+.024*Math.sin(3.025*rotor)+.022*Math.sin(4*rotor)+.017*Math.sin(1.973*rotor)
            : .02*Math.sin(rotor)+.025*Math.sin(2.025*rotor)
          x+=env*((roar+(prop?.012:.024)*Math.sin(phase))*beat+engine)
          x+=smooth((t-1)/1.1)*wind*((mid-low)*.067+(low-bass)*.16)*(index===8?.36:1)
          pan=.25-.93*pass+.68*smooth((t-2.3)/1.45)
          if(index===8) x+=.15*(mid-bass)*fade(Math.abs(t-2.25),.36)
          if(index===10) x+=.25*(low-bass)*smooth((t-3.32)/.36)
        }
        x*=smooth(t/.041)*smooth((4-t)/.12)
        L[i]=x*Math.sqrt(1-pan);R[i]=x*Math.sqrt(1+pan)
      }
      if(index===1) {
        for(const [t,gain] of [[2.46,.139],[3.18,.084],[3.54,.048],[3.76,.022]]) {
          transient(t,118,.034,gain*.77,-.18,3.8,.55)
          transient(t+.005,823,.021,gain*.26,.04,2,.07)
          transient(t+.023,1568,.037,gain*.14,.06,.31,.004)
        }
      }
      if(index>=4) transient(.88,208,.071,.062,.17,1.4,.57)
      if(index===8) {
        transient(2.11,84,.085,.097,-.16,2.4,.4)
        transient(2.22,186,.061,.052,.17,2.2,.54)
      }
      if(earth) {
        transient(3.35,74,.145,.176,.07,2.4,1.26)
        transient(3.38,209,.073,.093,.13,2.5,.18)
      }
    } else {
      // Fast broadband edge, rolling midrange and a long, irregular low tail.
      // A buried event has a softer attack. Large bursts sustain the roar.
      let edge=earth?.15:frag?.74:air?.41:.49
      const bodyTime=frag?.069:.095+.46*size,bassTime=frag?.243:.29+1.41*size
      const density=earth?1.35:frag?.68:1
      let bodyEnv=earth?.57:1,tailEnv=density
      const edgeStep=fade(1/rate,frag?.016:.023+size*.041)
      const bodyStep=fade(1/rate,bodyTime),tailStep=fade(1/rate,bassTime)
      for(let i=0;i<count;i++) {
        const t=i/rate, n=random()*2-1
        bass+=.008*(n-bass);low+=.024*(n-low);body+=.076*(n-body)
        mid+=.24*(n-mid); high+=.81*(n-high);wander+=.00075*(n-wander)
        const crack=(high-mid)*edge
        const blast=((mid-body)*(frag?.75:.46)+(body-low)*(frag?.91:1.46))*bodyEnv
        const rumble=((low-bass)*1.73+bass*.61+(body-low)*.32)*tailEnv
        const x=(crack+blast+rumble*(1+9*wander))*smooth(t/.0015)
        L[i]=R[i]=x
        edge*=edgeStep;bodyEnv*=bodyStep;tailEnv*=tailStep
      }
      transient(.001,frag?116:89,.028,.22,0,1,1.54)
      transient(.008,61-27*size,frag?.058:.112+size*.178,frag?.18:.289,0,.86,1.07)
      if(earth||air) transient(.13,37,.24,.141,.09,1.6,.43)
      if(index===10) transient(.402,32,.39,.127,-.2,1.8,.76)
      // Separately timed granular impacts and stressed material sounds.
      const pieces=frag?32:50+Math.floor(size*24)
      for(let i=0;i<pieces;i++) {
        const r=random(),time=(frag?.055:.34)+(frag?1.06:3.15)*r*r
        const pan=index===2?.26+.63*random():random()*1.8-.9
        const hit=random()
        const level=(.014+random()*.051)*(1-r*.83)
        if(hit<.15) transient(time,940+random()*2074,.036+random()*.094,level*(frag?.52:.19),pan,.28,.003)
        else transient(time,88+random()*610,.014+random()*.054,level,pan,2.18,.29)
      }
      if(!frag) {
        for(let j=0;j<8;j++) transient(.56+random()**2*.59,78+random()*108,.08,.051,-.62,2,.29)
        transient(.74,455,.294,.038,.48,.079,.023)
      }
      // Stereo reflections off distant ridges. Each tap is low-passed and
      // reads a different stretch of the original mono impulse response.
      const dry=new Float32Array(count)
      for(let i=0;i<count;i++) dry[i]=(L[i]+R[i])*.5
      for(const side of [L,R]) {
        for(let j=0;j<9;j++) {
          const onset=.049+.093*j+.052*random()+.012*j*size
          const gain=(.17+.071*random())*fade(onset,.33+size*.61)
          const step=.37/(1+onset*5)
          let m=0,k=Math.round(onset*rate)
          const limit=Math.min(count-k,Math.floor((1.1+2.1*size)*rate))
          for(let i=0;i<limit;i++) {
            m+=step*(dry[i]-m)
            side[i+k]+=m*gain*Math.min(1,(limit-i)/1200)
          }
        }
      }
    }
    // Remove DC and sub-audible energy. The soft ceiling leaves headroom for
    // the initial snap and for speakers with limited bass response.
    for(const ch of [L,R]) {
      let dc=0
      for(let i=0;i<count;i++){
        dc+=.0047*(ch[i]-dc)
        const s=(ch[i]-dc)*(arrival?.85:.88)
        ch[i]=s/(1+.88*Math.abs(s))*smooth((count-i)/(.32*rate))
      }
    }
    return buffer
  }

  window.createAtlasSound=function() {
    let ctx=null, cache=null, cursor=null
    const voices=new Set()
    function unlock() {
      const Audio=window.AudioContext||window.webkitAudioContext
      if(!Audio) return
      try {
        if(!ctx||ctx.state==='closed') {
          ctx=new Audio()
          cache=null
        }
        if(ctx.state!=='running') ctx.resume().catch(()=>{})
      } catch (_) { ctx=null }
    }
    function stop() {
      for(const source of voices) {
        source.onended=null;source.stop();source.disconnect()
      }
      voices.clear();cursor=null
    }
    function play(buffer,offset,speed) {
      if(offset>=buffer.duration) return
      const source=ctx.createBufferSource()
      source.buffer=buffer
      source.playbackRate.value=speed
      source.connect(ctx.destination)
      source.onended=()=>{ voices.delete(source);source.disconnect() }
      source.start(0,Math.max(0,offset))
      voices.add(source)
    }
    function update(index,t,delay,speed,active) {
      if(!active||speed<=0||!ctx||ctx.state!=='running') {if(cursor)stop();return}
      const now=ctx.currentTime
      if(cursor) {
        const drift=(t-cursor.start)-(now-cursor.clock)*speed
        if(index!==cursor.index||speed!==cursor.speed||t<cursor.last-.001||Math.abs(drift)>.26)stop()
      }
      if(!cache||cache.index!==index) cache={index}
      const crossing=cursor&&cursor.last<delay&&t>=delay
      if(!cursor) {
        if(t<0) play(cache.flight||(cache.flight=synthesise(ctx,index,false)),4+t,speed)
        cursor={index,speed,start:t,last:t,clock:ctx.currentTime,heard:false}
      }
      // Arrival is gated on the visual clock, including at quarter speed.
      // Crossing normally preserves the crack, while seeking resumes the tail.
      if(!cursor.heard&&t>=delay) {
        play(cache.hit||(cache.hit=synthesise(ctx,index,true)),crossing?0:t-delay,speed)
        cursor.heard=true
      } else if (!cache.hit&&t<-1) {
        cache.hit=synthesise(ctx,index,true)
      }
      cursor.last=t
    }
    return {unlock,update,stop}
  }
})()
