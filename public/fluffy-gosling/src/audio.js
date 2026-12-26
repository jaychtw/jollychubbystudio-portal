// Fluffy Gosling • live Foley and interaction audio. No network or autoplay.
// The game clock drives movement and the audio clock drives sample-accurate envelopes.
(function () {
  'use strict';

  const clamp = n => Math.min(1, Math.max(0, n || 0));
  const bellNotes = [587.33, 659.26, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98, 1760];
  const TAU = Math.PI * 2;
  const rand = (a,b) => a + Math.random()*(b-a);

  window.createAudioEngine = function () {
    let ctx, main, wet, dry, bed, pink, white, score, voices, currentMusic, wakeTimer;
    let master, masterLevel = .8;
    let muted = false, paused = false, zone = 0, state = 'title', windClock = 0;
    let lastMix = -1, lastTuck = false, lastTouch = -1, lastPickup = -1, lastRing = -1;
    let nextStep = 0, nextWing = 0, launchedAt = 0, stride = 1;
    const gusts = [];

    function level(to, value = 1) {
      const gain = ctx.createGain();
      gain.gain.value = value;
      gain.connect(to);
      return gain;
    }
    function place(to, pan) {
      if (!ctx.createStereoPanner || pan === 0) return to;
      const node = ctx.createStereoPanner();
      node.pan.value = Math.min(1, Math.max(-1, pan));
      node.connect(to);
      return node;
    }
    function filter(to, type, hz, q) {
      const node = ctx.createBiquadFilter();
      node.type = type;
      node.frequency.value = hz;
      node.Q.value = q;
      node.connect(to);
      return node;
    }
    function noiseBuffer(colored) {
      // Short, uncorrelated loops. The colored source has a softer high end.
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 2.717), ctx.sampleRate);
      const data = buf.getChannelData(0);
      let a=0, b=0, c=0;
      for (let i=0; i<data.length; i++) {
        const w = Math.random()*2-1;
        a=.995*a+.055*w;
        b=.95*b+.15*w;
        c=.6*c+.37*w;
        const value = colored ? (a+b+c+.16*w)*.42 : w;
        data[i] = value * Math.min(1, i/320, (data.length-1-i)/320);
      }
      return buf;
    }
    function loop(buf, to, rate) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.playbackRate.value = rate;
      src.connect(to);
      return src;
    }
    function airBus(pan, hz, q, rate) {
      const vol = level(place(bed,pan),0);
      const bp = filter(vol, 'bandpass', hz, q);
      const src = loop(pink, bp, rate);
      src.start(0,rand(0,2.6));
      gusts.push({vol:vol.gain, hz:bp.frequency, speed:src.playbackRate});
    }
    function room() {
      // Early reflection from the cliff, followed by diffuse snow-softened decay.
      const duration = 1.38;
      const impulse = ctx.createBuffer(2,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);
      for (let side=0; side<2; ++side) {
        const data = impulse.getChannelData(side);
        let lo = 0;
        for (let i = Math.floor(ctx.sampleRate*(.046+side*.014)); i<data.length; ++i) {
          lo = lo*.62 + rand(-.38,.38);
          data[i] = lo * Math.pow(1-i/data.length,3.7);
        }
      }
      const space = ctx.createConvolver();
      space.buffer = impulse;
      space.connect(level(main,.42));
      wet = level(filter(space,'highpass',250,.65));
      dry = level(main);
      dry.connect(wet);
    }
    function unlock() {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        try {
          ctx = new Audio({latencyHint:'interactive'});
        } catch { return; }
        const out = ctx.createDynamicsCompressor();
        out.threshold.value = -14;
        out.knee.value = 14;
        out.ratio.value = 5;
        out.attack.value = .005;
        out.release.value = .23;
        master = level(ctx.destination,masterLevel);
        out.connect(master);
        main = level(out,0);
        room();
        bed = level(filter(main,'highpass',68,.7),.45);
        pink = noiseBuffer(true);
        white = noiseBuffer(false);
        airBus(-.64, 220, .54, .88);
        airBus( .64, 300, .63, 1.05);
        airBus(   0, 680, 1.2, 1.07);
        airBus(-.35, 444, 9.7, .79);
        airBus( .36, 612, 11.9, 1.14);
        readAsset('sky.mp3', b => { score=b; pickMusic(); });
        readAsset('birds.mp3', b => { voices=b; });
      }
      setAudible();
    }
    function setAudible() {
      if (!ctx) return;
      clearTimeout(wakeTimer);
      const quiet = paused || muted;
      if (!quiet && ctx.state !== 'running') ctx.resume().catch(() => {});
      const t=ctx.currentTime;
      main.gain.cancelScheduledValues(t);
      main.gain.setTargetAtTime(quiet?0:.9,t,.021);
      if (quiet) wakeTimer = setTimeout(() => {
        if (paused || muted) ctx.suspend().catch(() => {});
      },140);
    }
    function pause(value) { paused=!!value; setAudible(); }
    function mute(value) { muted=!!value; setAudible(); }
    function volume(n = .8) {
      masterLevel = clamp(n);
      if (!master) return;
      // Independent of the pause/mute envelope and the compressor threshold.
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(masterLevel,t,.015);
    }

    // Optional embedded audio, split into movements at state changes.
    // Decoding is lazy, after the first interaction; missing tracks are harmless.
    function readAsset(key,done) {
      const data = window.ASSETS && window.ASSETS[key];
      if (!data || !data.startsWith('data:audio/')) return;
      try {
        const raw = atob(data.slice(data.indexOf(',')+1));
        const buf = new Uint8Array(raw.length);
        for (let i=0; i<buf.length; i++) buf[i] = raw.charCodeAt(i);
        ctx.decodeAudioData(buf.buffer,done,() => {});
      } catch { /* The interactive layer remains available. */ }
    }
    function pickMusic() {
      if (!score) return;
      const section = state==='run' ? zone : state==='thermal'?3 :
        (state==='landing'||state==='ending'||state==='results') ? 4 : 0;
      if (currentMusic && currentMusic.section===section) return;
      const now=ctx.currentTime;
      const fade=section===3 ? .9 : 1.9;
      if (currentMusic) {
        const {source,gain}=currentMusic;
        gain.cancelScheduledValues(now);
        gain.setTargetAtTime(0,now,fade/4);
        source.stop(now+fade+.2);
      }
      const [begin,end] = [[0,55],[55,110],[110,150],[140,158],[150,165]][section];
      const gain=level(main,0);
      const source=loop(score,gain,1);
      source.loopStart=begin;
      source.loopEnd=Math.min(end,score.duration);
      source.start(now,begin);
      gain.gain.setTargetAtTime(.39,now,fade/3);
      currentMusic={source,gain:gain.gain,section};
    }
    function call(name, pan) {
      if (!voices) return;
      const offsets={duck:[0,2.45],seb:[2.5,2.45],chough:[5,2.45],vulture:[7.5,2.45],eagle:[10,2.95],finish:[13,3]};
      const [offset,duration]=offsets[name];
      const src=ctx.createBufferSource();
      src.buffer=voices;
      src.playbackRate.value=rand(.97,1.04);
      src.connect(level(place(dry,pan),.55));
      src.start(ctx.currentTime,offset,duration);
    }

    // Soft two-stage attack and exponential decay. Always reach zero before stop.
    function env(to,start,attack,duration,amplitude) {
      const out=level(to,0);
      const a=out.gain;
      a.setValueAtTime(0,start);
      a.linearRampToValueAtTime(amplitude,start+attack);
      a.exponentialRampToValueAtTime(.00006,start+duration-.007);
      a.linearRampToValueAtTime(0,start+duration);
      return out;
    }
    function sine(hz,endHz,amp,attack,duration,pan=0,delay=0) {
      const start=ctx.currentTime+delay;
      const tone=ctx.createOscillator();
      tone.frequency.setValueAtTime(hz,start);
      tone.frequency.exponentialRampToValueAtTime(endHz,start+duration*.64);
      tone.connect(env(place(dry,pan),start,attack,duration,amp));
      tone.start(start);
      tone.stop(start+duration);
    }
    function brush(hz,endHz,amp,attack,duration,pan=0,delay=0,q=.62,buf=pink) {
      const start=ctx.currentTime+delay;
      const bp=filter(env(place(dry,pan),start,attack,duration,amp),'bandpass',hz,q);
      bp.frequency.setValueAtTime(hz,start);
      bp.frequency.exponentialRampToValueAtTime(endHz,start+duration*.84);
      const s=loop(buf,bp,rand(.86,1.14));
      s.start(start,rand(0,2.6));
      s.stop(start+duration);
    }
    function bell(hz,vol,pan=0,delay=0) {
      // Damped glass partials, with a very short soft mallet transient.
      sine(hz*.5,hz*.5,vol*.37,.018,.49,pan,delay);
      sine(hz,hz,vol,.012,1.21,pan,delay);
      sine(hz*2.006,hz*2,vol*.33,.006,.49,pan,delay);
      sine(hz*3.97,hz*3.94,vol*.07,.004,.18,pan,delay);
    }
    function wing(size,pan,delay=0) {
      const d=rand(.30,.42)*size;
      brush(520/size,94/size,.46,.30*d,d,pan,delay);
      brush(2700/size,650/size,.085,.22*d,d*1.3,pan,delay+.02,.86,white);
      brush(1250/size,340/size,.17,.06,d*.9,pan*.8,delay+d*.35);
      // A brush of primary feathers, slightly staggered.
      for (let i=0;i<3;i++) {
        brush(rand(1400,2300),820,.10,.018,.109,pan*.92,delay+d*(.47+i*.14),1.45);
      }
    }
    function swoop(dir,size) {
      for (let i=0;i<4;i++) {
        const p=dir*(1-i*.54);
        brush((300+i*230)/size,200/size,.44,.19,.95,p,.13*i,.8);
      }
      wing(size,dir*.8,.16);
      wing(size,-dir*.2,.16+.34*size);
    }
    function puff(large=1) {
      brush(160,850,.62,.057,.72,0);
      sine(126,60,.13,.021,.4);
      sine(193,447,.051,.056,.34,.2,.035);
      brush(1040,2900,.24,.098,.66,0,.04);
      wing(large,-.7,.026);
      wing(large,.7,.047);
    }
    function foot(pan,vol=1) {
      brush(380,95,.48*vol,.014,.18,pan);
      brush(2300,850,.115*vol,.023,.15,pan,.02,.65,white);
      sine(rand(168,207),87,.085*vol,.009,.19,pan);
    }
    function play(name,value) {
      if (!ctx || paused || muted) return;
      const t=ctx.currentTime;
      switch (name) {
        case 'button':
          sine(470,710,.064,.003,.088);
          brush(1200,280,.26,.004,.071);
          break;
        case 'stamp':
          foot(0,1.24);
          brush(3000,1100,.3,.01,.22,0,.045);
          break;
        case 'collect': {
          if(t-lastPickup<.047) break;
          lastPickup=t;
          const index=Math.max(0,Math.trunc(value||1)-1);
          // Take the first octave once. Further pickups climb the upper five
          // pitches, so a big combo doesn't suddenly fall back to its root.
          const pitch=bellNotes[index<9 ? index : 4+(index-9)%5];
          bell(pitch,.096*(587/pitch)**.40,Math.sin(index*1.22)*.3);
          break;
        }
        case 'puff':
        case 'perfect':
          if(t-lastTouch>.08) puff(name==='perfect'?1.32:1);
          lastTouch=t;
          if(name==='perfect') {
            bell(880,.062,-.38,.026);
            bell(1318.51,.049,.38,.107);
            brush(620,3200,.37,.16,.86,.2,.015);
          }
          break;
        case 'land':
          if (t-lastTouch>.13) {
            brush(440,115,.61,.025,.38);
            brush(2200,580,.15,.048,.32,-.35,.03,.77,white);
            sine(114,56,.071,.028,.31);
          }
          lastTouch=t;
          break;
        case 'ring':
          if(t-lastRing<.12) break;
          lastRing=t;
          brush(420,1600,.66,.088,.57);
          bell(739.99,.054,.33);
          bell(1479.98,.034,-.33,.084);
          break;
        case 'save':
          // A parachute unfurls in two stages.
          brush(810,220,.75,.15,.9);
          wing(1.4,-.48,.14);
          wing(1.4,.48,.19);
          brush(470,2200,.5,.31,1.1,0,.21);
          break;
        case 'duck':
          wing(.74,-.46);
          call(name,-.33);
          break;
        case 'seb':
          wing(.72,.25);
          wing(.62,.48,.13);
          call(name,.24);
          break;
        case 'chough':
        case 'vulture':
        case 'eagle': {
          const dir=name==='chough'?-1:1;
          swoop(dir,name==='chough'?.74:name==='vulture'?1.25:1.52);
          call(name,dir*.44);
          break;
        }
        case 'finish':
          wing(1.14,-.58);
          wing(1.14,.58,.054);
          bell(1174.66,.081);
          bell(1760,.051,.28,.08);
          call(name,0);
          break;
      }
    }
    function update(frame) {
      const previous=state, lastZone=zone;
      state=frame.state;
      zone=Math.min(2,Math.max(0,frame.zone|0));
      if (!ctx) return;
      if (state!==previous || zone!==lastZone) pickMusic();
      if (paused || muted) return;
      const t=ctx.currentTime;
      if (state!==previous) {
        if (state==='launch') { nextStep=t+.03; launchedAt=t; }
        if (state==='thermal') swoop(1,1.45);
        if (state==='landing') { wing(1,.22); foot(-.19); }
        lastTuck=false;
      }
      const flight=state==='run'||state==='thermal';
      const tuck=flight ? clamp(frame.tuck) : 0;
      const speed=flight ? clamp((frame.speed-12)/19) : 0;
      const height=flight ? clamp(frame.air/6) : 0;
      if (tuck>.67 && !lastTuck) {
        brush(2100,440,.39,.06,.37);
        lastTuck=true;
      } else if (tuck<.24) lastTuck=false;
      if (state==='launch' && t>=nextStep && t-launchedAt<2.25 && !(frame.air>1)) {
        stride*=-1;
        foot(stride*.24,rand(.46,.68));
        nextStep=t+.34-clamp((t-launchedAt)*.53)*.17;
      }
      if (state==='thermal' && t>=nextWing) {
        wing(1.19,Math.sin(t*2.65)*.62);
        nextWing=t+rand(.46,.72);
      }
      // Limit scheduled AudioParam changes to 25 Hz, independent of render FPS.
      if (t-lastMix<.04) return;
      windClock+=Math.min(.1,t-lastMix);
      lastMix=t;
      const breeze=flight ? .137+.137*speed+.12*tuck+.065*height :
        state==='launch'?.15:state==='ridge'?.085:.05;
      for(let i=0; i<gusts.length; ++i) {
        const g=gusts[i];
        const sway=Math.sin(windClock*(.77+.48*i)+i*1.86);
        const swell=Math.sin(windClock*.39+.3*i);
        const whistle=i>2;
        const hz=whistle ? (i===3?410:580)+zone*36+sway*15+55*speed+118*tuck :
          (i===2?730:152+i*65)+sway*46+swell*28+205*speed+235*tuck+180*height;
        const amp=(whistle ? .37+.49*speed+.41*height : i===2?.29+.31*tuck:.85)*
          breeze*(1+sway*.21+swell*.16);
        g.vol.setTargetAtTime(amp,t,.165);
        g.hz.setTargetAtTime(hz,t,.103);
        g.speed.setTargetAtTime(.75+i*.12+speed*.21+tuck*.48,t,.14);
      }
    }
    return {unlock, mute, pause, volume, update, play};
  };
})();
