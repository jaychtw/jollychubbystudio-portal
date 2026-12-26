/*
 * Truck PA, engine and street sounds. No external recordings or MIDI files.
 * Public-domain score sources for the two reduced, octave-adjusted PA loops:
 *
 * Ludwig van Beethoven, Für Elise, WoO 59. Ludwig Nohl (ed.), Neue Briefe
 * Beethovens, J.G. Cotta, Stuttgart, 1867, pp. 28–29. IMSLP #103834.
 * https://commons.wikimedia.org/wiki/File:IMSLP103834-PMLP14377-F%C3%BCr_Elise,_Beethoven-WoO.059,_1867.pdf
 *
 * Tekla Bądarzewska-Baranowska, La prière d'une vierge, Op. 4.
 * La Lyre du nord, St Petersburg, plate С. 165 Л., pp. 3–5. IMSLP #12042.
 * 19th-century engraving, catalogued as 1856 by the Internet Archive.
 * https://archive.org/details/imslp-prire-dune-vierge-op4-bdarzewska-baranowska-tekla
 */
(() => {
  'use strict';
  const RATE = 24000, TAU = Math.PI * 2, scores = [], clips = [];
  const hz = key => 440 * Math.pow(2, (key - 69) / 12);

  // Scores use a clock local to each piece. Each event has an onset, piano
  // key (MIDI numbering), sounding length and strength. All rendering is local.
  function elise(add) {
    let t = 0;
    function phrase(lead, left = [], sustain = 2) {
      lead.forEach((key, i) => {
        if (key) add(t + i, key, i ? 1 : sustain, i === 0 ? 1 : i === 3 ? .88 : .78);
      });
      left.forEach((key, i) => add(t + i, key + 12, 1.7, .46));
      t += lead.length;
    }
    const a = [45,52,57], e = [40,52,56];
    function refrain(exit) {
      phrase([76,75], [], 1);
      phrase([76,75,76,71,74,72], [], 1);
      phrase([69,0,0,60,64,69], a);
      phrase([71,0,0,64,68,71], e);
      phrase([72,0,0,64,76,75], a);
      phrase([76,75,76,71,74,72], [], 1);
      phrase([69,0,0,60,64,69], a);
      phrase([71,0,0,64,72,71], e);
      phrase(exit ? [69,0,0,71,72,74] : [69,0,0,0], a);
    }
    refrain(false);
    refrain(true);
    phrase([76,0,0,67,77,76], [48,55,60], 3);
    phrase([74,0,0,65,76,74], [43,55,59], 3);
    phrase([72,0,0,64,74,72], a, 3);
    phrase([71,0,0,64,76,64], [40,52,64]);
    phrase([76,76,88,75,76,75], [], 1);
    phrase([76,75,76,75], [], 1);
    refrain(false);
    return [t, .146];
  }

  function prayer(add) {
    // Twelve ticks per quarter preserve both triplets and dotted eighths.
    let t = 0;
    function run(start, lengths, keys, strength = 1) {
      let p = t + start;
      keys.forEach((key, i) => {
        const len = lengths[i] || lengths[0];
        add(p, key, len, strength * (.83 + .17 * (p % 12 === 0)));
        p += len;
      });
    }
    function comp(bass, chord, offbeats) {
      add(t, bass, 11, .44);
      add(t, bass + 12, 11, .30);
      offbeats.forEach(p => chord.forEach(key => add(t + p, key, 7, .17)));
    }
    function arch(first) {
      comp(first ? 39 : 34, first ? [58,63,67] : [53,58,62], [12,30,36]);
      run(4, [4,4,4,4,4,18,6], first ? [58,63,67,70,75,79,77] : [50,53,58,62,65,74,72]);
      t += 48;
      comp(first ? 44 : 39, first ? [60,63,68] : [58,63,67], [12,30,36]);
      run(0, [9,3,4,4,4,12], first ? [77,75,75,74,72,72] : [72,70,70,68,67,67]);
      t += 48;
    }
    arch(true);
    arch(false);
    arch(true);
    comp(34, [53,58,62], [12]);
    run(4, [4], [50,53,58,62,65]);
    t += 24;
    comp(39, [58,63,67], [12]);
    run(4, [4], [55,58,63,67,70]);
    t += 24;
    comp(34, [53,58,62], [12]);
    run(0, [3,3,3,3,3,3,3,3,12], [70,72,70,72,70,72,69,70,75], .86);
    t += 48;
    // The descending octaves and pause of the Andante lead back into the theme.
    [75,74,72,70,68,67,65,63].forEach((key, i) => {
      if (i) run(-1.2, [1.1], [key + 1], .48);
      run(0, [11], [key], .86);
      run(0, [10], [key - 12], .36);
      t += 12;
    });
    [39,51,58,63,67].forEach(key => add(t, key, 7, .28));
    t += 48;
    [39,51,58,63,67,70].forEach(key => add(t, key, 34, .27));
    return [t + 48, 60 / (110 * 12)];
  }

  // Print one loop per melody. Variable-rate playback stays sample-accurate
  // across dropped frames and changes tempo without restarting the tune.
  function render(id) {
    if (scores[id]) return scores[id];
    const notes = [];
    const [length, tick] = (id ? prayer : elise)((...note) => notes.push(note));
    const pcm = new Float32Array(Math.round(RATE * length * tick));
    const wave = new Float32Array(4096);
    for (let i = 0; i < wave.length; i++) {
      const p = i / wave.length * TAU;
      wave[i] = Math.sin(p) + (id ? .31 : .18) * Math.sin(2*p + .32)
        + (id ? .105 : .24) * Math.sin(3*p) + .067*Math.sin(4*p) + .04*Math.sin(5*p);
    }
    for (const [start, key, len, vol] of notes) {
      const first = Math.round(start * tick * RATE);
      const sustain = Math.min(.83, tick * len * .79);
      const step = hz(key) * 4096 / RATE;
      const strength = vol * (key > 77 ? .84 : 1) * .315;
      const decay = Math.exp(-3.35 / RATE);
      let phase = 0, ring = 1;
      for (let i = 0; i < (sustain + .105) * RATE; i++) {
        const elapsed = i / RATE;
        const env = Math.min(1, elapsed * 175) * (.35 + .65 * ring)
          * Math.pow(Math.max(0, 1 - Math.max(0, elapsed - sustain) / .105), 2);
        // The near-unison reed and short inharmonic strike recall a chime
        // cartridge playing through a pair of slightly mismatched horns.
        const sample = wave[phase & 4095] + .159 * wave[(phase * 1.004) & 4095]
          + .12 * ring * ring * wave[(phase * 2.018) & 4095];
        pcm[(first + i) % pcm.length] += sample * strength * env;
        phase += step;
        ring *= decay;
      }
    }
    return scores[id] = pcm;
  }

  let ctx, master, mix, pa, paGain, echo, engine, motorGain, wind, skid, chassis;
  let noise, hornWave, song, muted = false, racing = false, previewEnd = 0;
  let lastSpin = false, warpEnd = 0, activeSong = -1, state = {};
  const lastSound = Object.create(null);
  function gain(value, target) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(target);
    return g;
  }
  function filter(type, frequency, q, target) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(target);
    return f;
  }
  function smooth(param, value, time = .032) {
    if (Math.abs(param._target - value) < .0001) return;
    param._target = value;
    param.setTargetAtTime(value, ctx.currentTime, time);
  }
  function periodic(partials) {
    return ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
  }
  function noiseSource(target) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.connect(target);
    return src;
  }
  function setup() {
    master = gain(muted || document.hidden ? 0 : .83, ctx.destination);
    mix = ctx.createDynamicsCompressor();
    mix.threshold.value = -14;
    mix.knee.value = 9;
    mix.ratio.value = 3.8;
    mix.attack.value = .003;
    mix.release.value = .16;
    mix.connect(master);
    noise = ctx.createBuffer(1, RATE * 2, RATE);
    const pcm = noise.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) pcm[i] = Math.random() * 2 - 1;
    hornWave = periodic([0,1,.95,.69,.61,.45,.23,.15,.12,.103,.05]);

    // Short metal horn colour, then a reflected sound from across the road.
    paGain = gain(0, mix);
    const colour = filter('lowpass', 3440, .42, paGain);
    pa = filter('highpass', 225, .68, colour);
    echo = gain(.13, mix);
    const delay = ctx.createDelay(.5);
    delay.delayTime.value = .176;
    const reflected = filter('lowpass', 2150, .62, echo);
    const feedback = gain(.24, delay);
    delay.connect(reflected);
    reflected.connect(feedback);
    paGain.connect(delay);

    // The fixed motor and tyre nodes tick over quietly at idle. No sources
    // or audio buffers are allocated by the per-frame driving controls.
    chassis = gain(0, mix);
    motorGain = gain(0, chassis);
    const exhaust = filter('lowpass', 450, .32, motorGain);
    engine = ctx.createOscillator();
    engine.setPeriodicWave(periodic([0,.86,.57,.43,.16,.27,.12,.09,.1,.04,.065]));
    engine.frequency.value = 43;
    engine.connect(exhaust);
    engine.start();
    const vibration = ctx.createOscillator();
    vibration.frequency.value = 13;
    vibration.connect(gain(1.25, engine.frequency));
    vibration.start();
    wind = gain(0, chassis);
    noiseSource(filter('lowpass', 680, .23, wind)).start();
    skid = gain(0, chassis);
    noiseSource(filter('bandpass', 1230, 2.1, skid)).start(.0, .63);
    document.addEventListener('visibilitychange', () => setMuted(muted));
  }
  function unlock() {
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        ctx = new Context({latencyHint: 'interactive'});
        setup();
      } catch {
        ctx = null;
        return;
      }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function setMuted(value) {
    muted = !!value;
    if (master) smooth(master.gain, muted || document.hidden ? 0 : .83, .012);
  }
  function stopSong() {
    if (!song) return;
    smooth(song.fader.gain, 0, .012);
    song.stop(ctx.currentTime + .07);
    song = null;
    activeSong = -1;
  }
  function startSong(melody, preview = false) {
    stopSong();
    activeSong = melody === 1 ? 1 : 0;
    if (!clips[activeSong]) {
      const data = render(activeSong);
      const clip = ctx.createBuffer(1, data.length, RATE);
      clip.getChannelData(0).set(data);
      clips[activeSong] = clip;
      scores[activeSong] = null;
    }
    song = ctx.createBufferSource();
    song.buffer = clips[activeSong];
    song.loop = !preview;
    song.fader = gain(1, pa);
    song.connect(song.fader);
    song.start();
    if (preview) {
      const duration = activeSong ? 4.35 : 4.62;
      previewEnd = ctx.currentTime + duration;
      song.fader.gain.setTargetAtTime(0, previewEnd - .28, .066);
      song.stop(previewEnd);
    }
  }
  function preview(melody) {
    unlock();
    if (!ctx || muted || racing) return;
    startSong(melody, true);
    smooth(paGain.gain, .78);
    smooth(echo.gain, .22);
  }
  function stopPreview() {
    if (!previewEnd) return;
    previewEnd = 0;
    stopSong();
  }

  function update(dt, s) {
    if (!ctx) return;
    state = s;
    if (!s.active) {
      if (racing) {
        stopSong();
        smooth(chassis.gain, 0);
        smooth(paGain.gain, 0);
        smooth(echo.gain, 0);
        racing = false;
        lastSpin = false;
        warpEnd = 0;
      }
      if (previewEnd && ctx.currentTime > previewEnd) stopPreview();
      return;
    }
    const id = s.melody === 1 ? 1 : 0;
    if (!racing || activeSong !== id) {
      stopPreview();
      startSong(id);
      smooth(chassis.gain, 1);
      racing = true;
    }
    const now = ctx.currentTime, v = Math.min(Math.abs(s.speed || 0), 62);
    const tempo = Math.max(1, Math.min(2, s.tempo || 1));
    if (s.spin && !lastSpin) {
      warpEnd = now + .64;
      sfx('skid');
    }
    lastSpin = !!s.spin;
    const wobble = Math.max(0, (warpEnd - now) / .64);
    smooth(song.playbackRate, tempo * (1 - wobble * (.37 + .24 * Math.sin(41 * now))), .035);
    smooth(paGain.gain, s.pit ? (s.crank ? 1.06 : .84) : tempo > 1 ? .67 : .75);
    smooth(echo.gain, s.pit ? (s.crank ? .51 : .4) : .1, .08);
    const gear = v < 8 ? 0 : v < 16 ? 1 : v < 25 ? 2 : 3;
    const rpm = 42 + 2.6 * v - 13 * gear + (s.gas ? 13 : 0);
    smooth(engine.frequency, rpm, .085);
    smooth(motorGain.gain, (s.gas ? .127 : .075) + (tempo > 1 ? .043 : 0), .06);
    smooth(wind.gain, Math.min(.22, v * .0057), .13);
    smooth(skid.gain, (s.drift || s.spin) ? Math.min(.22, v * .009) : 0, .075);
  }

  function envelope(at, duration, peak, attack, hold = .11) {
    const amp = gain(0, mix);
    const curve = amp.gain;
    curve.setValueAtTime(0, at);
    curve.linearRampToValueAtTime(peak, at + attack);
    curve.exponentialRampToValueAtTime(peak * .8, at + Math.max(attack, duration * hold));
    curve.exponentialRampToValueAtTime(.0001, at + duration);
    return amp;
  }
  function tone(at, from, to, duration, vol, wave = 'sine', hold = .2) {
    const src = ctx.createOscillator();
    if (typeof wave === 'string') src.type = wave;
    else src.setPeriodicWave(wave);
    src.frequency.setValueAtTime(from, at);
    src.frequency.exponentialRampToValueAtTime(to, at + duration);
    src.connect(envelope(at, duration, vol, .007, hold));
    src.start(at);
    src.stop(at + duration + .01);
  }
  function burst(at, from, to, duration, vol, q = .62, attack = .004) {
    const band = filter('bandpass', from, q, envelope(at, duration, vol, attack));
    band.frequency.setValueAtTime(from, at);
    band.frequency.exponentialRampToValueAtTime(to, at + duration);
    const src = noiseSource(band);
    src.start(at, Math.random());
    src.stop(at + duration + .01);
  }
  function honk(at, high, length) {
    for (const f of [high, high * 1.254])
      tone(at, f * .987, f * 1.013, length, .13, hornWave, .76);
    burst(at, 1900, 610, .13, .09);
  }
  function sfx(name) {
    if (!ctx || muted || document.hidden) return;
    const t = ctx.currentTime;
    const cooldown = name === 'crash' || name === 'skid' ? .24 : name === 'horn' ? .3 : .07;
    if (t - lastSound[name] < cooldown) return;
    lastSound[name] = t;
    switch (name) {
      case 'select':
        burst(t, 2000, 340, .046, .1);
        tone(t, 410, 750, .094, .113, 'triangle');
        break;
      case 'count':
      case 'go': {
        const go = name === 'go';
        const f = go ? 988 : 494;
        tone(t, f, f, go ? .52 : .21, .175, 'triangle', .64);
        tone(t, f * 2, f * 2, go ? .44 : .14, .053);
        break;
      }
      case 'boost': {
        const lag = state.melody === 1 ? .24 : .035;
        burst(t, 3300, 770, .085, .44);
        tone(t, 860, 246, .069, .113, 'triangle');
        tone(t, 87, 503, lag + .19, .08, 'triangle');
        burst(t + lag, 195, 3400, .93, .51, .5, .084);
        tone(t + lag, 148, 36, .59, .31);
        break;
      }
      case 'crash':
        warpEnd = t + .48;
        tone(t, 168, 38, .35, .38);
        burst(t, 1090, 80, .36, .75);
        burst(t + .033, 3450, 380, .31, .33, 2);
        tone(t + .04, 537, 342, .31, .08, 'triangle');
        break;
      case 'skid':
        burst(t, 2340, 300, .31, .63, 4);
        burst(t + .14, 470, 2700, .24, .39, 3);
        tone(t, 712, 166, .25, .098, 'triangle');
        break;
      case 'pit':
        tone(t, 784, 784, .52, .158);
        tone(t + .18, 523.25, 523.25, .72, .18);
        break;
      case 'catch':
        burst(t, 855, 105, .137, .41);
        tone(t, 174, 61, .16, .17);
        tone(t + .045, 770, 1185, .148, .096, 'triangle');
        break;
      case 'jam':
        [317, 576, 832, 1228, 1973].forEach((f, i) => tone(t, f, f*.92, .5 - i*.053, .106 - i*.015));
        burst(t, 1455, 274, .49, .57);
        burst(t + .143, 673, 110, .28, .45);
        tone(t + .15, 167, 48, .58, .146, hornWave);
        break;
      case 'pop':
        tone(t, 180, 1720, .099, .25);
        tone(t + .046, 376, 80, .17, .224);
        burst(t + .06, 3240, 378, .139, .57);
        break;
      case 'horn':
        honk(t, 292, .36);
        break;
      case 'granny':
        honk(t, 365, .15);
        honk(t + .167, 440, .237);
        break;
      case 'finish':
        burst(t, 399, 1160, 1.15, .34, .37, .104);
        honk(t, 262, .27);
        honk(t + .23, 394, .68);
        break;
      case 'unlock':
        honk(t, 370, .163);
        honk(t + .23, 370, .205);
        break;
      case 'empty':
        tone(t, 179, 90, .166, .135, hornWave);
        tone(t + .105, 117, 85, .162, .11, hornWave);
        break;
    }
  }

  if (window.requestIdleCallback) {
    window.requestIdleCallback(() => {
      if (!clips[0]) render(0);
      window.requestIdleCallback(() => { if (!clips[1]) render(1); });
    });
  }
  window.audioGame = {unlock, setMuted, update, sfx, preview, stopPreview};
})();
