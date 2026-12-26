/* Magnificent Mangalica • motion-synchronous Web Audio
   Optional packed media keys: audio-prep, audio-run, audio-field,
   audio-pig, audio-sheep and audio-horn. No speculative fetches.
   The interactive sound layer works without external files. */
(function (root) {
  'use strict';
  const between = (lo, hi) => lo + Math.random() * (hi - lo);
  const unit = value => Math.max(0, Math.min(1, value));
  const mix = (lo, hi, x) => lo + (hi - lo) * x;

  root.makeAudio = function makeAudio(urls = {}) {
    let ctx, out, dry, delay, noise, wind, grass, skid;
    let scene = 'menu', beforePause = 'menu', muted = false;
    let speed = 0, frameAge = 0, breath = 0, nextWisp = 1.7, nextStir = 1;
    let step = 0, lastStep = -20, lastTap = -20, lastPig = -20, lastLaunch = -20;
    const samples = Object.create(null), tracks = Object.create(null);


    function destination(pan) {
      const target = dry;
      if (!pan || !ctx.createStereoPanner) return target;
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(target);
      return p;
    }

    function target(param, value, sec) {
      param.cancelScheduledValues(ctx.currentTime);
      param.setTargetAtTime(value, ctx.currentTime, sec);
    }

    function transient(source, tail, level, start, length, attack, pan, wet = false) {
      const envelope = ctx.createGain();
      const vol = envelope.gain;
      vol.setValueAtTime(0, start);
      vol.linearRampToValueAtTime(level, start + attack);
      vol.exponentialRampToValueAtTime(0.0001, start + length);
      vol.setValueAtTime(0, start + length + 0.005);
      tail.connect(envelope);
      envelope.connect(destination(pan));
      if (wet) envelope.connect(delay);
      if (tail !== source) source.start(start, between(0, 1.7));
      else source.start(start);
      source.stop(start + length + 0.012);
    }

    // A transient can be pitched or filtered. The small random offsets ensure
    // that neighboring hits don't keep sampling the same patch of noise.
    function pulse(lo, hi, dur, level, offset = 0, wave = 'sine', pan = 0, wet = false, rise = 0.004) {
      const osc = ctx.createOscillator(), at = ctx.currentTime + offset;
      if (typeof wave === 'string') osc.type = wave;
      else osc.setPeriodicWave(wave);
      osc.frequency.setValueAtTime(lo, at);
      osc.frequency.exponentialRampToValueAtTime(hi, at + dur);
      transient(osc, osc, level, at, dur, rise, pan, wet);
    }

    function texture(hz, end, q, dur, level, offset = 0, pan = 0, rise = 0.002) {
      const sound = ctx.createBufferSource(), band = ctx.createBiquadFilter();
      const at = ctx.currentTime + offset;
      sound.buffer = noise;
      band.type = 'bandpass';
      band.Q.value = q;
      band.frequency.setValueAtTime(hz, at);
      band.frequency.exponentialRampToValueAtTime(end, at + dur);
      sound.connect(band);
      transient(sound, band, level, at, dur, rise, pan);
    }

    function continuous(hz, q, rate, pan) {
      const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = rate;
      band.type = 'bandpass';
      band.frequency.value = hz;
      band.Q.value = q;
      gain.gain.value = 0;
      source.connect(band);
      band.connect(gain);
      gain.connect(destination(pan));
      source.start(0, between(0, 2));
      return { hz: band.frequency, vol: gain.gain };
    }

    async function load(name) {
      const url = urls && urls['audio-' + name];
      if (typeof url !== 'string' || !url) return;
      try {
        const response = await fetch(url);
        if (!response.ok) return;
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        samples[name] = buffer;
        if (['prep', 'run', 'field'].includes(name)) updateTracks();
      } catch (_) {
        // File URLs may reject fetch. The local Web Audio bus stays usable.
      }
    }

    function playSample(name, vol, rate = 1, loop = false) {
      if (!samples[name]) return null;
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = samples[name];
      src.loop = loop;
      src.playbackRate.value = rate;
      gain.gain.value = loop ? 0 : vol;
      src.connect(gain);
      gain.connect(dry);
      src.start();
      return { source: src, gain: gain.gain };
    }

    function updateTracks() {
      if (!ctx || scene === 'pause') return;
      const prep = scene === 'prep', menu = scene === 'menu', run = scene === 'run';
      const levels = {
        prep: prep ? 0.48 : menu ? 0.31 : scene === 'result' ? 0.23 : 0,
        field: prep ? 0.43 : menu ? 0.27 : scene === 'result' ? 0.2 : 0,
        run: run ? 0.53 : 0
      };
      for (const name of Object.keys(levels)) {
        const level = levels[name];
        const existing = tracks[name];
        if (!level && existing) {
          target(existing.gain, 0, 0.085);
          existing.source.stop(ctx.currentTime + 0.65);
          delete tracks[name];
        } else if (level && samples[name]) {
          const handle = tracks[name] = existing || playSample(name, level, name === 'run' ? 0.86 : 1, true);
          target(handle.gain, level, name === 'run' ? 0.15 : 0.3);
        }
      }
    }

    function levels() {
      if (!ctx) return;
      target(out.gain, muted || scene === 'pause' ? 0 : 0.86, 0.014);
    }

    function unlock() {
      if (ctx) {
        if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
        return;
      }
      const Audio = root.AudioContext || root.webkitAudioContext;
      if (!Audio) return;
      try { ctx = new Audio({ latencyHint: 'interactive' }); } catch (_) { return; }
      out = ctx.createGain();
      out.gain.value = 0;
      dry = ctx.createGain();
      dry.gain.value = 1.46;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 10;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.003;
      comp.release.value = 0.18;
      dry.connect(comp);
      comp.connect(out);
      out.connect(ctx.destination);
      delay = ctx.createDelay(0.4);
      delay.delayTime.value = 0.136;
      const echo = ctx.createGain();
      echo.gain.value = 0.105;
      delay.connect(echo);
      echo.connect(dry);
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 5.23), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = between(-1, 1);
      // Join the noise bed at zero to avoid an edge across the loop point.
      for (let i = 0; i < 100; i++) {
        data[i] *= i / 100;
        data[data.length - 1 - i] *= i / 100;
      }
      wind = continuous(410, 0.63, 0.87, -0.15);
      grass = continuous(2200, 0.84, 1.06, 0.33);
      skid = continuous(800, 0.72, 1.14, 0);
      levels();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      ['prep', 'run', 'field', 'horn', 'pig', 'sheep'].forEach(load);
    }

    function mute(value) {
      muted = !!value;
      levels();
    }

    function mode(value) {
      if (scene === value) return;
      const was = scene === 'pause' ? beforePause : scene;
      if (value === 'pause') beforePause = scene;
      scene = value;
      if (scene !== 'pause' && was !== scene) {
        frameAge = 0;
        step = 0;
        breath = 0;
        nextWisp = between(1.0, 2.2);
        nextStir = between(0.5, 1.1);
        if (scene !== 'run' && scene !== 'slide') speed = 0;
      }
      levels();
      updateTracks();
      if (ctx && scene !== 'pause' && scene !== 'slide') target(skid.vol, 0, 0.05);
    }

    function foot() {
      if (ctx.currentTime - lastStep < 0.045) return;
      lastStep = ctx.currentTime;
      const power = unit(speed / 15);
      const i = step++ % 4;
      const side = (i === 1 || i === 2 ? 1 : -1) * 0.285;
      const impact = (i === 0 ? 1.02 : i === 2 ? 0.88 : 0.72) * between(0.91, 1.08);
      const grit = impact * (0.5 + 0.5 * power);
      const note = between(147, 188) + (i % 2 ? 22 : 0);
      // Cloven hooves hit twice. Each hoof closes with a dry click, then grit.
      pulse(note, 62, 0.11, 0.268 * grit, 0, 'sine', side);
      pulse(note * 3.8, note * 1.96, 0.052, 0.118 * grit, 0.003, 'triangle', side);
      texture(1340, 430, 1.5, 0.075, 0.38 * grit, 0, side);
      texture(2900, 1450, 0.96, 0.049, 0.236 * grit, between(0.008, 0.02), side);
      texture(2300, 460, 0.64, 0.17, 0.085 * grit, 0.018, side);
    }

    function rustle(offset = 0, amount = 1) {
      for (let i = 0; i < 4; i++) {
        texture(between(2100, 5200), between(700, 2400), 1.4, between(0.15, 0.46),
          between(0.044, 0.071) * amount, offset + i * 0.073, between(-0.8, 0.8), 0.029);
      }
    }

    function crunch(soft) {
      for (let i = 0; i < 8; i++) {
        const t = i * 0.024 + between(0, 0.019);
        texture(between(870, 4500), 550, 1.3, between(0.036, 0.085), soft ? 0.098 : 0.24, t);
        if (i % 3 === 0) pulse(soft ? 520 : 237, soft ? 1080 : 102, 0.083, 0.106, t, 'triangle');
      }
    }

    function sfx(name) {
      if (!ctx || muted || scene === 'pause') return;
      switch (name) {
        case 'tap':
          if (ctx.currentTime - lastTap < 0.09 || scene === 'run') return;
          lastTap = ctx.currentTime;
          pulse(654, 924, 0.094, 0.096, 0, 'sine');
          texture(3580, 1520, 1.52, 0.035, 0.11);
          break;
        case 'step': foot(); break;
        case 'acorn':
          crunch(false);
          pulse(570, 1090, 0.23, 0.109, 0.108, 'sine', 0, true);
          break;
        case 'truffle':
          crunch(false);
          for (let i = 0; i < 5; i++) pulse(680 + i * 131, 845 + i * 242, 0.24, 0.113, i * 0.054, 'sine', 0, true);
          break;
        case 'grape':
          crunch(true);
          pulse(758, 1570, 0.219, 0.115, 0.147, 'sine', 0, true);
          break;
        case 'mud':
          texture(645, 183, 0.85, 0.76, 0.56);
          texture(1700, 370, 1.13, 0.65, 0.29, 0.085);
          for (let i = 0; i < 16; i++) {
            const f = between(73, 385);
            pulse(f, f * between(1.6, 3.3), between(0.067, 0.2),
              between(0.047, 0.139), i * 0.04 + between(0, 0.036), 'sine', between(-0.38, 0.38));
          }
          break;
        case 'cellar':
          texture(2360, 590, 3.9, 1.32, 0.25, 0, -0.49, 0.117);
          texture(520, 1460, 2.15, 1.13, 0.131, 0.128, 0.55, 0.102);
          pulse(954, 1052, 1.26, 0.1, 0, 'sine', 0.3, true, 0.041);
          pulse(1613, 1540, 1.53, 0.065, 0.226, 'sine', -0.36, true, 0.065);
          break;
        case 'oak':
          for (let i = 0; i < 3; i++) {
            texture(1650, 433, 1.34, 0.305, 0.265, i * 0.16, 0.12, 0.04);
            texture(700, 290, 3, 0.279, 0.245, i * 0.16, -0.2, 0.042);
          }
          rustle(0.23, 2.2);
          pulse(370, 100, 0.107, 0.129, 0.63, 'triangle', 0.44);
          pulse(340, 120, 0.111, 0.129, 0.747, 'triangle', -0.25);
          break;
        case 'sheep':
          playSample('sheep', 0.64, between(0.958, 1.04));
          // Answer the player's heart icon with a pair of soft bell hits.
          pulse(811, 809, 0.51, 0.11, 0, 'sine', -0.15, true);
          pulse(1210, 1209, 0.7, 0.164, 0.15, 'sine', 0.12, true);
          break;
        case 'pig':
          if (ctx.currentTime - lastPig < 0.79) break;
          lastPig = ctx.currentTime;
          playSample('pig', 0.64, between(0.92, 1.072));
          // Small nuzzle and foliage movement, also used at rest.
          texture(712, 191, 1.98, 0.32, 0.31, 0, 0, 0.056);
          texture(1400, 490, 2.24, 0.24, 0.15, 0.125, 0, 0.033);
          rustle(0.04, 0.87);
          break;
        case 'go':
          pulse(813, 1670, 0.19, 0.136, 0, 'triangle', 0, true);
          texture(415, 2110, 1.6, 0.264, 0.186);
          break;
        case 'launch': {
          if (ctx.currentTime - lastLaunch < 0.45) break;
          lastLaunch = ctx.currentTime;
          playSample('horn', 0.68);
          // Pressure gate: mechanical double buzzer plus gate-latch release.
          const profile = ctx.createPeriodicWave(new Float32Array(10),
            new Float32Array([0, 1, 0.75, 0.6, 0.48, 0.41, 0.165, 0.09, 0.036, 0.017]));
          const level = samples.horn ? 0.09 : 0.34;
          pulse(235, 281, 0.325, level, 0, profile, -0.15, true, 0.03);
          pulse(328, 354, 0.889, level, 0.193, profile, 0.1, true, 0.079);
          pulse(339, 353, 0.95, level * 0.44, 0.201, 'triangle', 0.26, true, 0.072);
          pulse(161, 44, 0.53, 0.27, 0.184);
          texture(2350, 370, 0.77, 0.47, 0.34, 0.184);
          texture(217, 1840, 1.6, 0.8, 0.33, 0.017, 0.17, 0.21);
          break;
        }
        case 'slide':
          texture(2970, 550, 0.99, 0.7, 0.38);
          texture(680, 180, 0.85, 0.63, 0.42);
          pulse(692, 175, 0.63, 0.128, 0.02, 'triangle', 0, false, 0.036);
          pulse(860, 280, 0.48, 0.073, 0.044, 'triangle', 0.17, false, 0.038);
          break;
        case 'land':
          pulse(154, 37, 0.46, 0.48);
          texture(1480, 178, 0.78, 0.26, 0.48);
          texture(294, 67, 0.75, 0.36, 0.44);
          pulse(210, 90, 0.32, 0.165, 0.12, 'triangle');
          rustle(0.124, 1.5);
          break;
        case 'record': case 'unlock':
          for (let i = 0; i < (name === 'unlock' ? 7 : 4); i++) {
            const hz = 767 * Math.pow(1.154, i);
            pulse(hz, hz * 1.034, 0.53, 0.119, i * 0.081, 'sine', i % 2 ? 0.3 : -0.3, true);
            pulse(hz * 2.127, hz * 2.13, 0.28, 0.037, i * 0.081, 'sine', 0, true);
          }
          break;
      }
    }

    function update(dt, velocity) {
      if (!ctx || scene === 'pause' || muted || ctx.state !== 'running') return;
      speed = Number.isFinite(velocity) ? velocity : 0;
      const force = unit(speed / 16);
      const running = scene === 'run', sliding = scene === 'slide', fast = running || sliding;
      frameAge += dt;
      breath += dt;
      if (breath >= 0.047) {
        breath = 0;
        if (running && tracks.run) target(tracks.run.source.playbackRate, 0.862 + 0.334 * force, 0.36);
        const gust = Math.sin(frameAge * 1.51) * 0.21 + Math.cos(frameAge * 0.84) * 0.17;
        target(wind.vol, (fast ? 0.024 + 0.067 * force : 0.035) * (1 + gust), 0.126);
        target(wind.hz, fast ? mix(290, 760, force) : 305 + gust * 145, 0.135);
        target(grass.vol, fast ? 0.008 + 0.018 * force : 0.012 + 0.022 * gust, 0.12);
        target(skid.vol, sliding ? (0.045 + 0.16 * force) * between(0.82, 1.18) : 0, 0.055);
        target(skid.hz, mix(310, 1840, force) * between(0.91, 1.06), 0.03);
      }
      if (fast) return;
      nextStir -= dt;
      if (nextStir <= 0) {
        rustle(0, between(0.72, 1.25));
        nextStir = between(2.7, 6.6);
      }
      nextWisp -= dt;
      if (nextWisp <= 0) {
        // The foliage whistles softly in short gusts over the stereo bed.
        const hz = between(1720, 2850), spread = between(-0.85, 0.85);
        texture(hz, hz * 1.28, 41, 0.27, 0.32, 0, spread, 0.035);
        texture(hz * 1.12, hz * 0.81, 49, 0.31, 0.272, 0.164, spread, 0.04);
        nextWisp = between(3.2, 7.9);
      }
    }

    return { unlock, mute, mode, sfx, update };
  };
})(typeof window !== 'undefined' ? window : globalThis);
