/* Taiwan Brawl • Night Market Shuffle
   Original 16-step arrangements and locally synthesized instruments.
   No fetches or streamed sound. Spoken lines need an installed Mandarin voice. */
(() => {
  'use strict';
  const SR = 32000, {exp, min, max, tanh, sin, abs, floor, PI} = Math;
  const wave = p => sin(2 * PI * p);
  const tri = p => 4 * abs(p - floor(p + .5)) - 1;
  const clip = v => max(-1, min(1, v));
  const cache = Object.create(null);
  let ctx, master, out, room, fxBus, band;
  let mode = 'off', muted = false, timer, tick = 0, next = 0;
  let seed = 101;
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648) - 1;

  // Two one-pole filters turn noise into air, drumskin, steam or crisp metal.
  function noise(lo, hi) {
    let a = 0, b = 0;
    return () => { a += hi * (rand() - a); b += lo * (a - b); return a - b; };
  }
  function sample(length, hz, fn) {
    const x = new Float32Array(Math.ceil(SR * length));
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      x[i] = clip(fn(t, t * hz)) * min(1, t * 3400, (length - t) * 85);
    }
    return x;
  }
  function render(key) {
    const soft = noise(.018, .21), hiss = noise(.23, .98), edge = noise(.065, .53);
    let phase = 0, b = 0;
    switch (key) {
      case 'suona': // Reed scoop, pitch wobble and a bright nasal formant.
        return sample(1.9, 392, (t, p) => {
          const v = .065 * wave(5.85*t) * min(1, t*5);
          const q = p - .68 * (1-exp(-44*t)) + v;
          const reed = wave(q) + .58*wave(q*2) + .36*wave(q*3) + .43*wave(q*4)
            + .24*wave(q*5) + .22*wave(q*6) + .08*wave(q*7) + .045*wave(q*9);
          return (.78*tanh(reed) + .1*edge()) * (1-exp(-95*t)) *
            (.72 + .24*exp(-9*t) + .05*wave(5.85*t));
        });
      case 'flute':
        return sample(1.8, 523.251, (t, p) => {
          const q = p - .09*(1-exp(-73*t)) + .061*wave(5.1*t)*min(1,t*7);
          return (.62*wave(q) + .17*wave(2*q) + .09*wave(3*q) + .16*edge()
            + .04*wave(q*6.013)) * (1-exp(-58*t)) + .22*hiss()*exp(-81*t);
        });
      case 'lute':
        return sample(1.65, 261.626, (t, p) => {
          const q = p + .17*(1-exp(-46*t));
          const body = .47*wave(q) + .28*wave(q*1.004) + .19*wave(q*2.003);
          const wire = .22*wave(q*3.013) + .17*wave(q*4.021) + .18*wave(q*6.062);
          return body*exp(-3.3*t) + wire*exp(-9.7*t) + .55*edge()*exp(-63*t);
        });
      case 'keys':
        return sample(2.8, 261.626, (t, p) => {
          const bend = .34*exp(-9*t)*wave(2*p);
          return (.42*wave(p+bend) + .24*wave(1.005*p+bend) + .21*tri(.996*p)
            + .11*wave(2.02*p)) * (.72 + .28*exp(-10*t))*exp(-1.8*t);
        });
      case 'bass':
        return sample(1.4, 65.406, (t,p) => {
          const q = p + .11*(1-exp(-115*t)), slap = exp(-20*t);
          return tanh(.92*wave(q) + .28*wave(2*q) + .20*tri(2.004*q+.22)
            + (.42*wave(3*q) + .26*wave(4*q) + .66*soft())*slap) * exp(-1.44*t);
        });
      case 'dagu':
        return sample(.92, 92, (t, p) => {
          const q = p + 1.3*(1-exp(-53*t));
          return tanh(1.14*wave(q)+.41*wave(1.474*q)+.31*wave(2.28*q)+.48*soft())
            * exp(-6.5*t) + .45*edge()*exp(-74*t);
        });
      case 'luo': // Rising pitch and inharmonic, slowly beating metal partials.
        return sample(2.6, 258, (t,p) => {
          const q = p - 6*(1-exp(-6.5*t));
          const ring = .34*wave(q)+.24*wave(q*1.018)+.15*wave(q*1.52)+.16*wave(q*2.28);
          const splash = .16*wave(3.47*p)+.13*wave(4.967*p)+.10*wave(6.66*p)+.72*edge();
          return ring*exp(-1.55*t)*(1-exp(-37*t)) + splash*exp(-4.23*t) + .39*hiss()*exp(-19*t);
        });
      case 'block':
        return sample(.25, 724, (t,p) => (.76*wave(p) + .42*wave(1.53*p) + edge())*exp(-33*t));
      case 'kick':
        return sample(.55, 49, (t,p) => tanh(1.86*wave(p+2.4*(1-exp(-58*t)))) * exp(-8.8*t)
          + .86*hiss()*exp(-245*t));
      case 'clap':
        return sample(.4, 202, (t,p) => {
          const t2 = max(0,t-.029);
          return .58*wave(p+.61*(1-exp(-51*t)))*exp(-26*t)
            + (1.44*edge()+.85*hiss())*(t<.029 ? exp(-120*(t%.0095)) : exp(-17*t2));
        });
      case 'hat':
        return sample(.24, 4100, (t,p) => (1.12*hiss()+.27*wave(p)*wave(1.4*p))*exp(-28*t));
      case 'cymbal':
        return sample(1.58, 3750, (t,p) => (hiss()+.48*edge()+.31*wave(p)*wave(.379*p)*wave(1.183*p))
          * exp(-3.55*t));
      case 'impact':
        return sample(.55, 71, (t,p) => tanh(1.72*wave(p + 2.29*(1-exp(-69*t))) + 2.15*soft())
          * exp(-11*t) + .76*edge()*exp(-61*t));
      case 'snap':
        return sample(.26, 216, (t,p) => tanh(2.67*edge()+1.2*hiss()+.72*wave(p+1.36*(1-exp(-95*t))))
          * (exp(-38*t)+(t>.022?.58*exp(-57*(t-.022)):0)));
      case 'whoosh':
        return sample(.36, 0, t => {
          const env = min(1,t*9)**2 * exp(-15*max(0,t-.111));
          b += (.043+.35*env)*(rand()-b);
          return (1.06*b + 1.28*soft() + .16*wave(531*t-710*t*t))*env;
        });
      case 'rumble':
        return sample(1.55, 39, (t,p) => tanh(1.36*wave(p+5.6*(1-exp(-31*t))) + 3.71*soft()
          + .94*edge()*exp(-11*t)) * exp(-3.57*t));
      case 'rise':
        return sample(.61, 0, t => {
          const p = 86*t+269*t*t+274*t*t*t;
          return (.3*wave(p)+.24*tri(1.013*p)+1.16*soft()+.51*hiss()) * min(1,t*6)*exp(-18*max(0,t-.39));
        });
      case 'steel':
        return sample(.88, 562, (t,p) => (.45*wave(p)+.21*wave(1.419*p)+.25*wave(2.668*p)
          +.12*wave(4.531*p))*exp(-7.7*t) + .92*hiss()*exp(-56*t));
      case 'chime':
        return sample(1.17, 880, (t,p) => (.59*wave(p) + .23*wave(p*1.003))*exp(-3.81*t)
          + .12*wave(2*p)*exp(-8*t) + .065*wave(3.56*p)*exp(-14*t));
      case 'scooter':
        return sample(.96, 0, t => {
          const throttle = 1 - exp(-9*t);
          const pass = .5 + .5*tanh(13*(t-.41));
          phase += (58+98*throttle-63*pass+3*wave(8*t))/SR;
          const motor = .64*wave(phase)+.34*tri(2*phase)+.39*wave(3*phase)+.15*wave(6*phase);
          return tanh(1.45*motor+soft()+.57*edge()*(.65+.35*wave(phase)))
            * min(1,t*8) * (.5+.45*wave(t*.89)) * exp(-5*max(0,t-.48));
        });
      case 'horn':
        return sample(.19, 396, (t,p) => (.51*tri(p)+.4*tri(1.229*p)+.14*wave(3*p))
          * min(1,t*120,(.19-t)*28));
      case 'steam':
        return sample(.77, 0, t => (.75*hiss()+edge()+.37*soft()) * (1-exp(-56*t)) * exp(-5.2*t));
      case 'drop':
        return sample(.18, 340, (t,p) => .81*wave(p+1623*t*t)*exp(-22*t) + .49*soft()*exp(-53*t));
      case 'zap':
        return sample(.38, 116, (t,p) => (.66*tri(p+41*(1-exp(-28*t)))+.54*hiss())*exp(-10*t));
      case 'glitch':
        return sample(.42, 0, t => {
          if (floor(t*SR)%53===0) b = rand();
          return (.46*wave(t*[172,547,95,277,1037,390][floor(t*35)%6])+.65*b)*exp(-4*t);
        });
      case 'scan':
        return sample(.134, 1800, (t,p) => (.76*wave(p)+.16*wave(p*3))*min(1,t*380,(.134-t)*42));
      case 'drone':
        return sample(.76, 0, t => {
          phase += (105+86*(1-exp(-18*t))+5*wave(6*t))/SR;
          return (.39*tri(phase)+.34*tri(phase*1.07)+.6*soft()) * (.6+.38*wave(23*t))
            * min(1,t*9,(.76-t)*3);
        });
      default: throw new Error('Unknown synth voice: '+key);
    }
  }

  // Prepare a single voice per idle turn. A gesture still gates playback.
  const warm = ['lute','keys','kick','bass','clap','flute','dagu','hat','block','chime','luo',
    'suona','cymbal','impact','snap','whoosh','rumble','rise','steel','scooter','horn','steam',
    'drop','zap','glitch','scan','drone'];
  const defer = window.requestIdleCallback ? fn => window.requestIdleCallback(fn) :
    window.setTimeout ? fn => window.setTimeout(fn,32) : null;
  function precompute() {
    const key = warm.shift();
    if (!muted && !cache[key]) cache[key] = render(key);
    if (warm.length) defer(precompute);
  }
  if (defer) defer(precompute);

  function source(key, when, speed, level, pan, hold, bus, endPan) {
    let pcm = cache[key] || render(key);
    if (pcm instanceof Float32Array) {
      const buf = ctx.createBuffer(1, pcm.length, SR);
      buf.getChannelData(0).set(pcm);
      pcm = cache[key] = buf;
    }
    const player = ctx.createBufferSource();
    player.buffer = pcm;
    player.playbackRate.value = speed;
    const amp = ctx.createGain();
    amp.gain.value = level;
    player.connect(amp);
    if ((pan || endPan!=null) && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = clip(pan);
      if (endPan!=null && stereo.pan.linearRampToValueAtTime) {
        stereo.pan.setValueAtTime(clip(pan),when);
        stereo.pan.linearRampToValueAtTime(clip(endPan),when+.62/speed);
      }
      amp.connect(stereo);
      stereo.connect(bus);
    } else amp.connect(bus);
    player.start(when);
    if (hold) {
      const release = key === 'keys' ? .12 : key === 'bass' ? .035 : .071;
      amp.gain.setValueAtTime(level, when + hold);
      amp.gain.exponentialRampToValueAtTime(.00001, when + hold + release);
      player.stop(when + hold + release);
    }
  }
  const root = {bass:36, keys:60, lute:60, suona:67, flute:72, chime:81};
  function note(key, midi, t, level, pan, hold, bus = band) {
    source(key,t,2**((midi-root[key])/12),level,pan,hold,bus);
  }

  // G minor pentatonic. A market stroll for character select, racing temple
  // percussion for combat, and a G major cadence for the last round.
  const voicings = {
    g:[31,55,58,62,65], e:[39,55,58,62,67], f:[41,57,60,65,67],
    d:[38,54,57,60,67], c:[36,55,58,63,67], b:[34,53,58,62,67],
    G:[31,55,59,62,69], C:[36,55,60,64,67], D:[38,54,57,62,66]
  };
  const fightChanges = 'gefcgefd'+'gefcgebd'+'cegfcebd'+'gegfcfed';
  const menuChanges = 'befgbefd'+'gcefcefd';
  // Each phrase is a list of [sixteenth, MIDI, duration in sixteenths].
  const fightLine = [
    [[0,79,2],[3,77,1],[4,74,2],[7,70,1],[8,72,2],[11,74,3],[15,77,1]],
    [[0,79,4],[6,74,2],[9,70,1],[10,67,3]],
    [[0,72,1],[2,74,1],[3,77,3],[7,74,1],[8,72,2],[11,70,1],[12,72,3]],
    [[0,67,5],[8,70,2],[10,72,2],[13,74,2]],
    [[0,79,2],[3,77,1],[4,74,2],[7,70,1],[8,72,2],[11,74,3],[15,77,1]],
    [[0,79,3],[4,82,2],[7,79,2],[10,77,2],[12,74,3]],
    [[0,70,2],[3,72,1],[4,74,3],[8,77,2],[10,74,2],[13,72,1],[14,70,2]],
    [[0,69,3],[4,72,2],[6,74,4],[14,74,1],[15,77,1]]
  ];
  const bridge = [
    [[0,67,2],[3,70,1],[4,72,4],[10,70,2],[12,67,2]],
    [[0,63,6],[8,67,3],[12,70,3]],
    [[0,74,4],[6,72,2],[8,70,3],[12,67,2],[15,70,1]],
    [[0,72,3],[4,74,6],[14,65,2]],
    [[0,67,2],[3,70,1],[4,72,3],[8,75,2],[11,74,3],[15,72,1]],
    [[0,70,4],[6,67,2],[8,70,2],[10,72,1],[12,74,3]],
    [[0,77,4],[6,74,2],[8,70,3],[12,72,3]],
    [[0,69,2],[3,72,2],[6,74,5],[12,74,1],[14,77,2]]
  ];
  const market = [
    [[0,70,2],[3,74,2],[6,77,2],[10,79,1],[12,77,3]],
    [[0,74,4],[6,70,2],[8,67,3],[14,70,1]],
    [[0,72,2],[3,74,1],[4,77,3],[8,72,3],[12,70,2]],
    [[0,67,5],[10,65,2],[13,67,2]],
    [[0,70,2],[3,74,2],[6,77,2],[10,79,1],[12,82,3]],
    [[0,79,3],[4,77,1],[6,74,1],[8,70,4],[13,67,2]],
    [[0,65,2],[3,67,1],[4,70,2],[6,72,2],[10,74,3]],
    [[0,72,3],[4,69,2],[6,74,6],[14,62,1],[15,65,1]]
  ];
  const fanfare = [
    [[0,67,2],[3,71,1],[4,74,2],[7,79,4],[12,74,2]],
    [[0,76,3],[4,79,2],[6,81,3],[10,79,2],[12,76,2]],
    [[0,74,2],[3,76,2],[6,78,2],[8,81,3],[12,86,3]],
    [[0,79,10]]
  ];
  function score(step,t,d) {
    const fight = mode === 'fight', win = mode === 'victory';
    const bar = (step>>4) % (fight ? 32 : win ? 4 : 16), s = step%16;
    const end = win && bar === 3;
    if (end && s) return;
    const key = (fight ? fightChanges : win ? 'GCDG' : menuChanges)[bar];
    const [base,...chord] = voicings[key];
    const quiet = fight && bar >= 16 && bar < 20;
    const breakbeat = !win && bar%8 === 7 && s >= 10;
    const fill = !win && bar%4 === 3 && s >= 12;
    const hit = (instrument,level,rate = 1,pan = 0) => source(instrument,t,rate,level,pan,0,band);
    const line = win ? fanfare[bar] : !fight ? market[bar%8] :
      bar>=16 && bar<24 ? bridge[bar%8] : fightLine[bar%8];
    for (const [at,m,n] of line) {
      if (s!==at) continue;
      const hold = (n-.18)*d;
      const reed = win || (fight && (bar<8 || bar>=24 || (bar>=20 && bar%2===1)));
      const solo = reed ? 'suona' : 'flute';
      const pitch = !fight && bar>=8 && bar%2===0 ? m+12 : m;
      const level = reed ? .119 : .145;
      // Short grace notes and an answering plucked string move independently.
      if ((s===0 || s===8) && n>=3 && !end) {
        note(solo,pitch-(pitch%12===7 ? 2 : 3),t,level*.72,-.13,.035);
        note(solo,pitch,t+.045,level,-.13,hold-.045);
      } else note(solo,pitch,t,level,-.13,hold);
      if (n >= 2 || !reed) note('lute',pitch-12,t+.009,.118,.35);
      if (n >= 3) note(solo,pitch,t+3*d,.032,.53,min(hold,d*1.8));
      if (bar>=24 || win) note('keys',m-12,t,.112,-.44,hold);
    }
    if (!s || (!breakbeat && (fight ? s===6 || s===11 : s===7 || s===12))) {
      chord.forEach((m,i) => note('keys',m,t+i*.004,s?.106:.084,(i-1.5)*.38,
        d*(end?13:!s?4.6:1.36)));
    }
    if (!breakbeat) {
      if ((fight && !quiet ? [0,3,6,8,10,14] : [0,6,8,14]).includes(s)) {
        const low = base+(s===6 ? 12 : s===10 || (s===8 && !fight) ? 7 : 0);
        note('bass',low,t,fight?.246:.212,0,d*(end?11:s%4?1.37:fight?2.42:4));
      }
      if ((s%4===2 || (s===15 && bar%2)) && !win) {
        const m = chord[[2,0,1,3][s>>2]]+(s===14 ? 12 : 0);
        note('lute',m,t,.126,s%8===2?.42:-.35);
      }
      if (!s || s===8 || (fight && !quiet && (s===6 || s===11 || (s===14 && bar%2))))
        hit('kick',fight?.263:.184);
      if (s===4 || s===12) hit('clap',fight?.174:.107,fight?.94:1.04,-.05);
      if (!(s%2) || (s===15 && bar%2)) hit('hat',s%4===2?.092:.046,s%4===2?.9:1.2,.43);
      if (s===3 || s===10 || (s===13 && bar%2)) hit('block',.085,s===10?1.12:.78,-.53);
      if (fight && (!s || s===3 || s===9 || (s===14 && bar%2===0)))
        hit('dagu',!s?.182:.128,s===9?1.23:s===3?1.45:.91,s%2?-.25:.23);
    }
    if (!s && (bar%8===0 || win)) {
      hit('luo',win?.23:.135,win?1.14:.97,-.29);
      hit('cymbal',.097,.94,.43);
    }
    if (fill && (fight || bar%8===7)) hit('dagu',.147+.02*(s-12),1.61-.21*(s-12),.32*(s-13.5));
    if (breakbeat && s===10) hit('luo',.18,1.34,.31);
  }

  function bus(level) {
    const gain = ctx.createGain();
    gain.gain.value = level;
    gain.connect(master);
    gain.connect(room);
    return gain;
  }
  function fade(node) {
    if (!node) return;
    node.gain.cancelScheduledValues?.(ctx.currentTime);
    node.gain.setTargetAtTime(0,ctx.currentTime,.018);
    setTimeout(() => node.disconnect(),180);
  }
  const bandGain = .81;
  function duck(length) {
    if (!band || !band.gain.cancelScheduledValues) return;
    const t = ctx.currentTime;
    band.gain.cancelScheduledValues(t);
    band.gain.setTargetAtTime(.37,t,.038);
    band.gain.setTargetAtTime(bandGain,t+length,.21);
  }
  function schedule() {
    const d = 15 / (mode==='fight' ? 138 : mode==='victory' ? 126 : 104);
    if (next < ctx.currentTime-.065) next = ctx.currentTime+.012;
    while (next < ctx.currentTime+.15) {
      if (mode==='victory' && tick>=64) {
        clearInterval(timer);
        timer = null;
        return;
      }
      const swing = tick%2 ? d*(mode==='menu'?.185:.065) : 0;
      score(tick++,next+swing,d);
      next += d;
    }
  }
  function stopMusic() {
    clearInterval(timer);
    timer = null;
    fade(band);
    band = null;
  }
  function startMusic() {
    if (!ctx || mode==='off' || timer || muted || document.hidden) return;
    band = bus(bandGain);
    tick = 0;
    next = ctx.currentTime+.045;
    timer = setInterval(schedule,39);
    schedule();
  }

  // Keep all spoken feedback device-local. The visual quip is always present.
  let line, reply;
  function quietVoice() {
    reply = null;
    if (!line) return;
    try { window.speechSynthesis.cancel(); } catch {}
    line = null;
  }
  function speak(text,id) {
    if (!text || !window.SpeechSynthesisUtterance) return;
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices().filter(v => v.localService &&
        /^(zh([-_](TW|Hant|CN|Hans|SG))?|cmn)([-_]|$)/i.test(v.lang) &&
        !/([-_](HK|MO)|yue)/i.test(v.lang));
      if (!voices.length) return;
      const tw = voices.filter(v => /[-_](TW|Hant)/i.test(v.lang));
      const pool = tw.length ? tw : voices;
      const preferred = id===1 ? /Mei[j-]?ia|美佳|Flo|Sandy|Hanhan|Yating|美嘉/i :
        /Eddy|Reed|Rocko|YunJhe|Danny|Zhiwei/i;
      if (line && text.length<=3) {
        if (line.text.length<=3) reply = {text,id,expires:ctx.currentTime+.55};
        return;
      }
      quietVoice();
      const say = new window.SpeechSynthesisUtterance(text);
      say.voice = pool.find(v => preferred.test(v.name)) || pool[0];
      say.lang = say.voice.lang;
      say.rate = id===1 ? 1.23 : 1.04;
      say.pitch = id===1 ? 1.21 : .83;
      say.volume = .89;
      say.onend = say.onerror = () => {
        if (line!==say) return;
        line = null;
        const pending = reply;
        reply = null;
        if (pending && ctx.currentTime<pending.expires && !muted && !document.hidden)
          speak(pending.text,pending.id);
      };
      line = say;
      synth.speak(say);
      duck(text.length<=3 ? .38 : 1.24);
    } catch { line = null; }
  }
  function music(name) {
    const track = ['fight','menu','victory'].includes(name) ? name : 'off';
    if (mode===track) return;
    stopMusic();
    mode = track;
    if (mode==='menu') quietVoice();
    startMusic();
  }
  function sync() {
    if (!ctx) return;
    const silent = muted || document.hidden;
    out.gain.setTargetAtTime(silent ? 0 : .88,ctx.currentTime,.012);
    if (silent) {
      stopMusic();
      quietVoice();
      fade(fxBus);
      fxBus = null;
    } else {
      if (!fxBus) fxBus = bus(.87);
      startMusic();
    }
  }
  function mute(value) { muted = !!value; sync(); }
  function unlock() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try { ctx = new Audio({latencyHint:'interactive'}); } catch { return; }
      out = ctx.createGain();
      out.connect(ctx.destination);
      master = ctx.createDynamicsCompressor();
      master.threshold.value = -10;
      master.knee.value = 9;
      master.ratio.value = 7;
      master.attack.value = .0017;
      master.release.value = .135;
      master.connect(out);
      // Short stereo alley reflections, with a dry transient in front.
      room = ctx.createGain();
      room.gain.value = .119;
      const reverb = ctx.createConvolver();
      const ir = ctx.createBuffer(2,Math.round(ctx.sampleRate*.67),ctx.sampleRate);
      for (let ch=0; ch<2; ch++) {
        const x = ir.getChannelData(ch);
        for (let i=0; i<x.length; i++) {
          const t = i/ctx.sampleRate;
          x[i] = t>.018 ? rand()*exp(-8.64*t) : 0;
        }
      }
      reverb.buffer = ir;
      room.connect(reverb);
      reverb.connect(master);
      document.addEventListener('visibilitychange',sync);
      try { window.speechSynthesis?.getVoices(); } catch {}
      sync();
    }
    if (ctx.state==='suspended' || ctx.state==='interrupted') ctx.resume().catch(() => {});
  }

  let lastHover = -1;
  function play(name, fighter=0, pan=0, event={}) {
    if (!ctx || muted || document.hidden || !fxBus) return;
    const t = ctx.currentTime+.003;
    if (name==='hover') {
      if (t-lastHover<.044) return;
      lastHover = t;
    }
    const id = (fighter|0)&7, spot = clip(pan || 0)*.72, direction = event.dir || (spot>0 ? -1 : 1);
    const pitch = [1.08,.96,.74,.89,1.07,.91,1.21,1.12][id], drift = 1+rand()*.048;
    const move = event.move || ['scooter','tea','slipper','seal','whip','feed','volley','wafer'][id];
    const fx = (key,gain,rate=1,delay=0,where=spot,endPan) =>
      source(key,t+delay,rate,gain,where,0,fxBus,endPan);
    const melody = (instrument,notes,gap,gain,delay=0,hold=0) =>
      notes.forEach((m,i) => note(instrument,m,t+delay+gap*i,gain*(1-i*.054),
        spot+(i%2?.135:-.135),hold,fxBus));
    const splash = (scale=1) => {
      fx('steam',.38*scale,.79);
      for (let n=0; n<6; n++) fx('drop',.137*scale,1+.57*rand(),n*.027,spot+.32*rand());
    };
    const rev = () => {
      fx('scooter',.245,1.04*drift,.005,spot-.36*direction,.9*direction);
      fx('scooter',.17,.94*drift,.093,spot-.59*direction,.63*direction);
      fx('horn',.123,1.1*drift,.08);
    };
    const glitch = () => { fx('glitch',.34); fx('zap',.23,.87,.045); fx('rumble',.35,1.26,.09); };
    const chime = () => melody('chime',[83,79],.196,.32);

    function special() {
      fx('whoosh',.235,1.36*pitch);
      switch (move) {
        case 'scooter': rev(); break;
        case 'rush': fx('snap',.32,1.22); fx('scooter',.137,1.66); break;
        case 'slide': fx('steam',.25,.82); fx('whoosh',.24,.91); break;
        case 'tea': splash(.76); fx('drop',.26,.62,.11); break;
        case 'flurry': fx('steel',.29,1.48); fx('steam',.24); break;
        case 'crepe': fx('steam',.34,1.24); fx('steel',.18,1.02,.068); break;
        case 'slipper':
          for (let n=0;n<5;n++) fx('whoosh',.25,2.26-n*.16,.066+n*.103,spot+n*.19*direction);
          break;
        case 'driver': fx('steel',.24,.58); fx('rumble',.32,1.57,.07); break;
        case 'chug': for (let i=0;i<3;i++) fx('drop',.31,.55-.086*i,i*.108); break;
        case 'seal': fx('block',.36,1.03); fx('luo',.23,1.9,.074); break;
        case 'cleave': fx('steel',.32,.7); fx('whoosh',.34,.65); break;
        case 'trance': fx('dagu',.47,.79); fx('luo',.37,.87,.096); break;
        case 'whip': fx('steam',.23,1.63); fx('snap',.44,1.7,.177); break;
        case 'egg': fx('drop',.24,.84); fx('block',.18,1.36,.072); break;
        case 'parry': fx('scan',.085,1.36); break;
        case 'feed': fx('clap',.18,.75); fx('block',.18,.65,.063); break;
        case 'duster': fx('steam',.24,1.56); fx('whoosh',.24,1.12,.063); break;
        case 'bag': fx('clap',.17,.56); fx('whoosh',.35,.79); break;
        case 'volley': melody('keys',[67,74,82],.067,.213); break;
        case 'glass': fx('zap',.22,1.13); fx('steel',.2,1.91,.132); break;
        case 'strobe': fx('rise',.19,1.52); break;
        case 'wafer': fx('zap',.24,1.25); fx('steel',.125,1.77); break;
        case 'drone': fx('drone',.54); fx('scan',.092,1.24,.156); break;
        case 'green': melody('keys',[67,71,74,79],.064,.194); break;
        case 'glitch': fx('glitch',.22,1.45); break;
      }
    }
    // Contact drives each of the six cinematic beats, including the finisher.
    function cinematicHit(n) {
      const last = n===6;
      fx('impact',last?.73:.44,(last?.71:1.27-.072*n)*drift);
      fx('snap',last?.53:.31,drift,.006);
      if (last) {
        fx('rumble',.58,.91,.026);
        fx('cymbal',.24,.76,.025);
        fx('luo',.21,1.26,.094);
      }
      switch (id) {
        case 0:
          if (n===1 || n===3 || n===5) rev();
          else fx('horn',.121,n===2?1.23:.92);
          break;
        case 1:
          if (last) splash(1.52);
          else if (n===1) { fx('steam',.42,.62); fx('steel',.17); }
          else fx('steel',.18,1.36+n*.14);
          break;
        case 2:
          if (n===2) fx('rumble',.53,.83);
          if (n===3) fx('scooter',.35,.56);
          if (n===4 || n===5) fx('scan',.132,.48);
          if (last) fx('steel',.43,.53);
          break;
        case 3:
          fx('dagu',.34,1.37-n*.1);
          fx('whoosh',.29,.92,0,n%2?-.55:.55);
          if (n===1 || last) fx('luo',.27,.74);
          if (n===1 || n===3) fx('steam',.33,.48);
          break;
        case 4:
          if (n===1) { fx('scan',.183); fx('zap',.177); }
          if (n===2) fx('steel',.24,.49);
          if (n===3) { fx('drone',.34,.86); fx('chime',.208,1.32,.23); }
          if (n===4) splash();
          if (last) fx('block',.5,.68);
          break;
        case 5:
          fx('clap',.23,.56+rand()*.23);
          if (n%2) splash(.53);
          else fx('block',.25,.89+rand()*.39);
          break;
        case 6:
          fx('zap',.29,.73+n*.141,0,n%2?-.54:.54);
          fx('steel',.18,1.64+rand()*.32);
          if (last) fx('steam',.53,.53);
          break;
        case 7:
          if (n===1 || last) glitch();
          else if (n%2===0) fx('steel',.29,.57);
          else melody('keys',[76,72,67],.049,.214);
          break;
      }
    }
    switch (name) {
      case 'hover': fx('block',.139,1.57); break;
      case 'select': melody('lute',[67,74,79],.04,.232); fx('block',.122,1.03); break;
      case 'random': melody('lute',[70,72,74,77,79],.043,.191); break;
      case 'cancel': melody('lute',[72,67],.061,.185); break;
      case 'pause': quietVoice(); fade(fxBus); fxBus=bus(.87); melody('keys',[79,74],.066,.206); break;
      case 'start': fx('dagu',.47,.91); fx('luo',.256,1.17); melody('lute',[62,67,70,74,77,79],.048,.224); break;
      case 'vs':
        fx('whoosh',.61,.66,0,-.59); fx('whoosh',.55,.81,.064,.59);
        fx('rumble',.44,.95,.24); fx('steel',.227,.84,.24); break;
      case 'round':
        fx('dagu',.49,1.06); fx('dagu',.38,1.34,.13); fx('luo',.365,.96,.22); break;
      case 'fight':
        fx('rumble',.44,1.14); fx('snap',.41,.93); fx('cymbal',.24,.87);
        melody('suona',[67,74,79],.053,.14,0,.126); break;
      case 'jump': fx('whoosh',.268,1.67*pitch); break;
      case 'land': fx('impact',.32,1.24*pitch*drift); fx('hat',.17,.57,.031); break;
      case 'dash': fx('whoosh',.35,1.38*drift); if (id===6) fx('zap',.12,1.44); break;
      case 'swing':
        fx('whoosh',event.heavy?.38:.273,(event.heavy?1.12:1.89)*pitch*drift);
        if (id===1 || id===2 || id===3) fx('steel',id===1?.115:.071,1.36*pitch*drift);
        break;
      case 'shot':
        if (move==='scooter') fx('scooter',.158,1.36*drift,.008,spot-.28*direction,.84*direction);
        else if (move==='drone' || move==='wafer') fx('zap',.181,1.63*drift);
        else if (move==='volley') fx('drop',.184,1.86*drift);
        else fx('whoosh',.18,2.05*drift);
        break;
      case 'light': case 'heavy': case 'hit':
        if (event.super && event.beat) { cinematicHit(event.beat); break; }
        if (name==='heavy') {
          fx('impact',.68,.83*drift); fx('snap',.51,.89*drift,.01);
          fx('kick',.315,.85,.021); fx('whoosh',.26,.85,.027);
        } else {
          fx('impact',.478,1.34*drift); fx('snap',.357,1.31*drift,.006);
        }
        if (move==='tea' || move==='egg') splash(.89);
        if (move==='flurry' || move==='cleave') fx('steel',.172,pitch*1.14*drift);
        if (move==='driver') fx('rumble',.37,1.11);
        if (event.armor) fx('steel',.28,.65);
        break;
      case 'block': case 'clash':
        fx('steel',.224,1.26*drift); fx('snap',.19,1.43); fx('impact',.285,1.35); break;
      case 'parry':
        duck(.56);
        if (id===4 || move==='parry') chime();
        else { fx('zap',.28,.87); melody('chime',[79,82,86],.043,.197); }
        break;
      case 'buff': melody('lute',[67,72,77,79],.064,.173); break;
      case 'grab': fx('steel',.17,.71); fx('rise',.23,.96); break;
      case 'status':
        if (event.status==='stunned') melody('keys',[72,67,62],.085,.164);
        if (event.status==='sealed') fx('luo',.238,1.48);
        if (event.status==='full') melody('lute',[67,62,55],.076,.196);
        if (move==='glitch') fx('glitch',.21,1.6);
        break;
      case 'backfire': glitch(); break;
      case 'special': if (!event.super) { special(); break; }
        // Also accept an unmodified simulation event for super start-up.
      case 'super':
        duck(.56);
        fx('rise',.43,1.18); fx('dagu',.46,.81); fx('luo',.29,1.27,.054);
        melody('lute',[62,67,70,74,79],.06,.23); break;
      case 'cinematic': duck(1.82); break;
      case 'quip': speak(event.line,id); break;
      case 'combo': case 'full': melody('lute',[74,79],.051,.191); break;
      case 'ko':
        fx('rumble',.61,.78); fx('snap',.49,.7); fx('luo',.41,.78,.104);
        fx('dagu',.38,1.21,.383); fx('cymbal',.18,.72,.388); break;
      case 'victory': melody('lute',[67,71,74,79],.081,.238); fx('cymbal',.152,1.07); break;
      case 'time': fx('block',.29,1.08); fx('block',.29,1.08,.124); fx('luo',.27,.87,.236); break;
    }
  }
  window.SFX = {unlock,music,mute,play};
})();
