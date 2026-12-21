// "Last bag on the belt" — original procedural score in A minor, 134 BPM.
// One-shot instruments are rendered once. The sequencer uses the audio clock,
// so motor pitch and the graphics frame rate never dictate the tempo.
(() => {
  'use strict';
  const step = 60 / 134 / 4, tau = 2 * Math.PI;
  const ratio = n => 2 ** (n / 12);
  const clamp = n => Math.max(0, Math.min(1, n));

  // Roots, electric piano voicings and a two-part lead line. Each lead
  // gesture is [sixteenth, MIDI note, length in sixteenths].
  const roots = [33,38,33,38,41,43,35,40];
  const keys = [
    [55,60,64,71], [54,60,64,71], [55,59,60,64], [54,60,64,69],
    [57,60,64,67], [55,59,62,69], [57,62,65,69], [56,62,67,71]
  ];
  const hook = [
    [[0,76,3],[3,74,1],[6,72,2],[9,69,2],[12,72,3]],
    [[2,71,2],[4,69,2],[7,66,3],[12,69,1],[14,71,2]],
    [[0,72,5],[6,76,2],[10,79,2],[12,76,2],[15,74,1]],
    [[2,74,4],[9,69,2],[12,71,2]],
    [[0,72,3],[3,69,1],[6,72,2],[8,76,3],[12,79,2]],
    [[0,74,2],[3,71,2],[7,67,3],[12,69,2],[14,71,2]],
    [[0,74,4],[6,72,2],[8,69,5],[15,65,1]],
    [[0,68,3],[3,71,2],[6,74,1],[8,71,2],[12,68,3]]
  ];
  // A contrasting eight-bar bridge under the barcode and sorting machinery.
  const bridgeRoots = [41,43,40,33,38,35,40,40];
  const bridgeKeys = [
    keys[4], keys[5], [55,59,62,66], keys[0],
    [53,60,64,69], keys[6], [57,62,64,71], keys[7]
  ];
  const bridge = [
    [[2,69,2],[5,72,2],[8,76,3],[12,79,2],[14,76,2]],
    [[0,74,4],[6,71,2],[9,74,2],[12,76,3]],
    [[0,71,4],[5,67,2],[8,64,2],[11,67,1],[13,71,2]],
    [[0,72,5],[7,71,2],[10,69,4]],
    [[0,65,3],[4,69,2],[7,72,3],[11,76,2],[14,74,2]],
    [[0,74,4],[6,69,2],[9,65,2],[12,62,3]],
    [[2,64,1],[4,69,4],[10,71,4]],
    [[0,68,4],[6,64,4],[11,68,2],[14,71,2]]
  ];
  const grooves = [
    [[0,0,2.8],[3,12,0.8],[6,0,1.5],[8,7,1.3],[10,12,2.5],[14,0,1.6]],
    [[0,0,4.8],[6,12,1.7],[9,0,2.3],[12,7,1.4],[15,12,0.8]],
    [[0,0,1.8],[2,0,1.2],[5,12,1.3],[7,10,1.2],[10,7,3.4],[14,0,1.6]],
    [[0,0,3.8],[5,12,1.2],[7,0,2.3],[10,12,1.8],[13,0,1.3],[15,12,0.8]]
  ];

  function instruments(ctx) {
    const rate = 24000, bank = Object.create(null);
    let seed = 89163;
    const rand = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 2147483648 - 1;
    const {exp, sin, tanh} = Math;
    function make(name, seconds, fn) {
      const b = bank[name] = ctx.createBuffer(1, Math.ceil(seconds * rate), rate);
      const a = b.getChannelData(0);
      let prev = 0, lo = 0, mid = 0;
      for (let i = 0; i < a.length; i++) {
        const n = rand();
        lo += (n - lo) * .036;
        mid += (n - mid) * .31;
        a[i] = fn(i/rate, n, lo, mid-lo, (n-prev)*.5) * Math.min(1, (a.length-i)/80);
        prev = n;
      }
    }
    // Break kit. Exponential pitch dives, an offset handclap and brushed hats.
    make('kick', .46, (t,n) => tanh(1.5 * sin(tau*(50*t + 2.3*(1-exp(-69*t)))) * exp(-10*t)) + n*.2*exp(-390*t));
    make('snare', .33, (t,n,l,m,h) => .57*sin(tau*(182*t+.95*(1-exp(-115*t))))*exp(-30*t) +
      (1.1*m + .44*h) * (exp(-17*t) + (t>.011 ? .44*exp(-19*(t-.011)) : 0)));
    make('clap', .38, (t,n,l,m,h) => (1.6*m+.5*h) * (t<.023 ? exp(-200*(t%.008)) : .65*exp(-16*(t-.023))));
    make('hat', .4, (t,n,l,m,h) => (h + .22*m + .11*sin(33100*t)*sin(23800*t)) * (.6*exp(-15*t)+.46*exp(-160*t)));
    make('wash', 1.9, (t,n,l,m,h) => (.69*h+.52*m)*exp(-2.3*t)*(.9+.1*sin(74*t)));
    make('tom', .33, t => sin(tau*(118*t + 1.5*(1-exp(-48*t))))*exp(-14*t));
    // Tuned instruments use one reference pitch and sample-rate transposition.
    make('bass', 1.3, t => {
      const p = tau * (55*t+.056*(1-exp(-105*t)));
      return tanh(1.05*sin(p) + (.26*sin(2*p)+.16*sin(3*p)+.12*sin(5*p)+.08*sin(7*p))*exp(-7*t)) * exp(-1.55*t);
    });
    make('tines', 2.6, t => {
      const p = tau*261.626*t;
      return (.61*sin(p+1.4*exp(-9*t)*sin(2.002*p)) + .35*sin(.996*p) + .12*sin(3*p)*exp(-7*t)) * exp(-2.5*t);
    });
    make('pluck', 1.2, t => {
      const p = tau*440*t + .034*sin(t*34);
      return (.64*sin(p+.51*sin(2*p)*exp(-13*t))+.25*sin(1.005*p)+.17*sin(2*p)+.06*sin(3*p))*exp(-5.7*t);
    });
    make('reed', 1.6, t => {
      const p = tau*(440*t-.21*(1-exp(-80*t))) + .066*sin(34*t);
      return (.49*sin(p)+.31*sin(1.006*p)+.19*sin(2*p)+.14*sin(3*p)+.08*sin(5*p)*exp(-9*t)) * exp(-1.5*t);
    });
    make('bell', 2.4, t => {
      const p = tau*523.251*t;
      return (.58*sin(p)+.22*sin(.998*p)+.18*sin(p*2.008)*exp(-4*t)+.11*sin(p*3.03)*exp(-9*t)) * exp(-3.4*t);
    });
    // Suitcase foley. The belt has recurring joints, the wheels have
    // independent bearings and the wind has no audible fixed pitch.
    make('belt', 2, (t,n,l,m) => {
      const joint = exp(-(t%.125)*66);
      return l*.88 + .08*sin(tau*64*t) + joint*(m*.64+sin(tau*168*t)*.14);
    });
    make('air', 2.3, (t,n,l,m) => (l*1.4+.26*m)*(.9+.07*sin(12*t)+.04*sin(23*t)));
    make('roll', 1, (t,n,l,m,h) => (m*.69 + .12*h) * (.34 + .64*exp(-58*(t%.05))) + .04*sin(tau*273*t));
    make('slam', .65, (t,n,l,m,h) => tanh((m*1.9+n*.26+sin(tau*(75*t+1.22*(1-exp(-72*t)))))*1.65) * exp(-12*t)
      + (sin(2800*t)+sin(4478*t)+sin(6703*t))*.088*exp(-7*t));
    make('zip', .7, (t,n,l,m,h) => (l*2+m*.45+h*.09)*sin(Math.PI*t/.7)**2);
    make('scrape', .49, (t,n,l,m,h) => {
      const p = tau*(904*t - 136*t*t) + .68*sin(t*150);
      return (.82*m+.28*h+.096*sin(p)+.08*sin(1.51*p)) * (.73+.28*sin(t*82))*exp(-5.1*t);
    });
    make('jet', 2, (t,n,l,m) => l*1.83 + m*.18 +
      .24*sin(tau*91*t)+.092*sin(tau*137*t)+.039*sin(tau*728*t+.17*sin(tau*23*t)));
    return bank;
  }

  window.makeAudio = function makeAudio() {
    let ctx, bank, master, fxBus, score, drive, timer, next, cursor = 0;
    let state = 'menu', silent = false, distance = 0, direction = 0, sector = 0;
    let last = Object.create(null);
    const gain = (value, out) => {
      const g = ctx.createGain();
      g.gain.value = value;
      g.connect(out);
      return g;
    };
    function pan(source, p, out) {
      if (p && ctx.createStereoPanner) {
        const s = ctx.createStereoPanner();
        s.pan.value = p;
        source.connect(s);
        s.connect(out);
      } else source.connect(out);
    }
    function play(name,t,vol,pitch=1,len=0,p=0,out=score,end=0) {
      const a = ctx.createBufferSource();
      a.buffer = bank[name];
      a.playbackRate.setValueAtTime(pitch,t);
      if (end) a.playbackRate.exponentialRampToValueAtTime(end,t+len);
      const g = gain(0,out);
      pan(a,p,g);
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(vol,t+(name==='reed' ? .014 : name==='bass' ? .006 : .0015));
      if (len) {
        g.gain.setValueAtTime(vol,t+len);
        g.gain.exponentialRampToValueAtTime(.00001,t+len+(name==='bass' ? .037 : .091));
      }
      a.start(t);
      if (len) a.stop(t+len+.1);
    }
    function engine(name,p,filter) {
      const a = ctx.createBufferSource();
      a.buffer = bank[name];
      a.loop = true;
      const g = gain(0,master);
      if (filter) {
        const f = ctx.createBiquadFilter();
        f.frequency.value = filter;
        a.connect(f);
        pan(f,p,g);
      } else pan(a,p,g);
      a.start();
      return (amp,pitch) => {
        g.gain.setTargetAtTime(amp,ctx.currentTime,.066);
        a.playbackRate.setTargetAtTime(pitch,ctx.currentTime,.045);
      };
    }
    function tick(speedMps,steer,boosting,progress01) {
      distance = clamp(progress01 || 0);
      direction = Math.max(-1,Math.min(1,steer || 0));
      if (!drive || silent || state !== 'race') return;
      const v = clamp(speedMps/21), skid = Math.abs(direction)*v;
      drive[0](.046 + .23*v, .62 + 1.46*v);
      drive[1](.24*v*v + (boosting ? .21 : 0), .44 + v*.96);
      drive[2](.072*v + .16*skid, .66 + v*1.65 + .16*skid);
      drive[3](.068*v + .15*skid, .59 + v*1.67 + .13*skid);
      // The nearby jet swells through the open doors as the belt reaches the apron.
      drive[4](.199*clamp((distance-.806)*21), .73+distance*.26-.11*clamp((distance-.92)*14));
    }

    function sequence(k,t) {
      const menu = state === 'menu', bar = Math.floor(k/16)%8, s = k%16;
      // Lock changes to downbeats so a section transition cannot split a chord.
      if (!s) sector = menu ? -1 : distance<.157 ? 0 : distance<.324 ? 1 : distance<.471 ? 2 : distance<.67 ? 3 : distance<.823 ? 4 : 5;
      const dark = sector === 3, climax = sector === 5;
      const beat = menu ? step*1.36 : step;
      const middle = sector===2 || dark;
      const root = (middle ? bridgeRoots : roots)[bar];
      const chord = (middle ? bridgeKeys : keys)[bar], fill = bar===7 && s>=10;
      const stab = (strength,duration) => {
        chord.forEach((n,i) => play('tines',t+i*.007,strength,ratio(n-60),duration,(i-1.5)*.29));
      };
      if (menu) {
        if (s===0 || s===10) {
          stab(s ? .055 : .092, s ? .51 : 1.12);
          play('bass',t,.166,ratio(root+(s ? 12 : 0)-33),s ? .26 : .78);
        }
        if (s===0 || s===6) play('kick',t,.126,.97);
        if (s===4 || s===12) play('clap',t,.054,.79);
        if (s%4===2) play('hat',t,.047,1.1,.033,.42);
        if (bar%2===0) for (const [when,n] of hook[bar]) {
          if (s===when) play('bell',t,.068,ratio(n-72),0,-.24);
        }
        return;
      }
      // A syncopated break becomes a four-on-the-floor sprint outside.
      if (s===0 && bar%4===0) play('wash',t,.168,1,0,.28);
      if ((climax ? s%4===0 : (bar%2 ? [0,3,7,10] : [0,6,8,11]).includes(s)) && !fill)
        play('kick',t,s===0 ? .48 : .415);
      if (s===4 || s===12) {
        play('snare',t,.303,.99);
        play('clap',t+.012,.174,1.05,0,-.18);
      } else if (!dark && (s===15 || (s===9 && bar%2))) play('snare',t,.083,1.14,.044,.18);
      if (fill) play('tom',t,.185,1.54-(s-10)*.17,0,(s-12)*.21);
      if (s%2===0 || (s%4===3 && !dark)) {
        const open = s%4===2 && !dark;
        play('hat',t,open ? .145 : s%2 ? .057 : .085,open ? .97 : 1.22,open ? .122 : .021,s%2 ? -.36 : .32);
      }
      if (climax && s%4===2) play('wash',t,.063,1.57,.132,-.49);

      for (const [when,n,len] of grooves[bar%4]) if (when===s && !fill)
        play('bass',t,.352,ratio(root+(root===35 && n===7 ? 6 : n)-33),len*beat-.012);
      if ((bar%2 ? [2,7,10] : [2,5,10,14]).includes(s) && !fill)
        stab(dark ? .061 : .091, s===10 ? .214 : .086);
      if ((sector===1 || dark || sector===4 || climax) && s%2===0) {
        const n = chord[[0,2,1,3,2,1,3,1][s/2]] + (dark ? 0 : 12);
        play('pluck',t,dark ? .127 : .074,ratio(n-69),.138,(s%4 ? 1 : -1)*.52);
      }
      if (!dark && (sector!==1 || bar%2===0)) {
        for (const [when,n,len] of (middle ? bridge : hook)[bar]) if (s===when) {
          const voice = sector===0 || sector===4 ? 'pluck' : 'reed';
          play(voice,t,.162,ratio(n-69),len*beat,-.11);
          play(voice,t+3*beat,.042,ratio(n-69),len*beat,.59);
          if (climax) play('reed',t+.011,.073,ratio(n-81),len*beat,.24);
        }
      }
    }

    function schedule() {
      const now = ctx.currentTime, beat = state==='menu' ? 1.36*step : step;
      if (next < now) next = now+.01;
      while (next < now+.21) {
        sequence(cursor,next+(cursor%2 ? .046*beat : 0));
        cursor = (cursor+1)%128;
        next += beat;
      }
    }
    function arrange(keepPlace=false) {
      clearInterval(timer);
      if (!keepPlace && (state==='race' || state==='menu')) cursor = 0;
      if (!ctx) return;
      const now = ctx.currentTime;
      if (score) score.gain.setTargetAtTime(0,now,.032);
      if (drive) drive.forEach(f => f(0,1));
      if (silent) return;
      if (state==='race' || state==='menu') {
        score = gain(state==='menu' ? .72 : .76,master);
        next = now+.028;
        schedule();
        timer = setInterval(schedule,58);
      } else if (!keepPlace && (state==='win' || state==='lose')) {
        const win = state==='win';
        const notes = win ? [69,72,76,79,81] : [72,71,67,64];
        notes.forEach((n,i) => play('bell',now+.16+i*(win ? .105 : .21),.231,ratio(n-72),0,(i-2)*.14,fxBus));
        keys[win ? 1 : 0].forEach((n,i) => play('tines',now+.57+i*.024,.147,ratio(n-60),0,0,fxBus));
      }
    }
    function mode(name) {
      if (state===name) return;
      const resume = state==='pause' && name==='race';
      state = name;
      if (name==='countdown') distance = 0;
      arrange(resume);
    }
    function mute(on) {
      if (silent===!!on) return;
      silent = !!on;
      if (master) {
        master.gain.setTargetAtTime(silent ? 0 : .88,ctx.currentTime,.016);
        arrange(true);
      }
    }
    function unlock() {
      if (ctx) {
        if (ctx.state!=='running') ctx.resume().catch(()=>{});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ctx = new AC({latencyHint:'interactive'}); } catch (_) { return; }
      ctx.resume().catch(()=>{});
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 10;
      comp.ratio.value = 4;
      comp.attack.value = .003;
      comp.release.value = .13;
      comp.connect(ctx.destination);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 29;
      hp.connect(comp);
      master = gain(silent ? 0 : .88,hp);
      fxBus = gain(.94,master);
      bank = instruments(ctx);
      drive = [engine('belt',0,1210),engine('air',0,3400),engine('roll',-.5,4100),engine('roll',.5,4100),engine('jet',-.28,1890)];
      arrange();
    }

    function fx(name,value,kind) {
      if (!ctx || silent) return;
      const t = ctx.currentTime + .005;
      if (t-(last[name] ?? -1) < (name==='hit' ? .134 : .035)) return;
      last[name] = t;
      const one = (id,v,r=1,len=0,p=0,dt=0,end=0) => play(id,t+dt,v,r,len,p,fxBus,end);
      const notes = (ns,gap,v) => ns.forEach((n,i) => one('bell',v,ratio(n-72),0,0,i*gap));
      switch (name) {
        case 'select': one('pluck',.176,1.33,.047); one('clap',.083,2,.028); break;
        case 'accept': notes([76,81],.098,.25); break;
        case 'beep': one('bell',.38,1,.121); one('tom',.137,1.1); break;
        case 'go': notes([84,88],.086,.287); one('wash',.223,.9); break;
        case 'hit': {
          const side = direction*.46, pitch = .88+Math.random()*.27;
          if (kind==='rail') {
            one('slam',.38,pitch*1.28,.12,side);
            one('scrape',.66,pitch,.46,side,.012,.66);
          } else if (kind==='bag') {
            one('tom',.36,.81,.16,side);
            one('clap',.21,.48,.14,side);
          } else if (kind==='box') {
            one('kick',.45,.86);
            one('clap',.47,pitch*.51,.28,side);
            one('slam',.33,pitch*.68,.17,side,.042);
          } else {
            one('slam',.74,pitch,0,side);
            one('kick',.35,.81); one('clap',.247,.66,.15,.24,.076);
          }
          break;
        }
        case 'pad':
        case 'boost':
          one('zip',.68,.61,.67,-.36,0,1.83);
          one('zip',.45,.78,.51,.39,.069,2.48);
          one('reed',.153,.26,.39,0,0,1.18);
          if (name==='pad') notes([69,76],.073,.213);
          break;
        case 'repair': notes([72,76,79,84],.064,.238); break;
        case 'jump': one('zip',.54,.97,.35,0,0,2.14); one('tom',.23,1,.11,0,0,2); break;
        case 'land': one('slam',.39,.63,.176); one('kick',.29,1.14); break;
        case 'pass': one('zip',.51,2,.49,.66,0,.53); break;
        case 'gate': notes([76,72],.163,.215); one('zip',.27,1.83); break;
        case 'alert': one('reed',.172,1.06,.095); one('reed',.153,.94,.092,0,.165); break;
        case 'finish': one('wash',.28,.94); one('kick',.46); break;
      }
    }
    return {unlock, mute, mode, tick, fx};
  };
})();
