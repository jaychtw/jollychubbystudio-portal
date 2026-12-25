// The sky is quiet between gestures. Each effect is a short, self-contained
// stereo buffer so a phone can play a whole tumble with one audio source.
(() => {
  'use strict';

  const rate = 24000, tau = 2 * Math.PI;
  const lengths = {
    tap: .11, select: .28, start: .53, open: .4, close: .22,
    steam: .55, flip: .6, gust: .92, dip: .49, puff: .43,
    grace: 2.5, wobble: 1.97, early: 2.5, late: 2.5, photo: .36, unlock: 1.23
  };
  const outcomes = ['grace', 'early', 'late', 'wobble'];
  // Base pitch and vocal tract scale.
  const voices = {
    bear: [248, .91], frog: [328, .86], panda: [378, 1.15], robot: [292, 1.03],
    dumpling: [344, .93], kitten: [501, 1.19], cloud: [406, 1.07], puppy: [444, 1],
    starship: [471, 1.22]
  };

  // Two-pole bandpass with unity-ish peak, used for rustles and vowel formants.
  function band(hz, width) {
    const r = Math.exp(-Math.PI * width / rate), a = 2 * r * Math.cos(tau * hz / rate);
    let p = 0, q = 0, x1 = 0, x2 = 0;
    return x => {
      const y = (1 - r) * (x - x2) + a * p - r * r * q;
      x2 = x1; x1 = x; q = p; p = y;
      return y;
    };
  }

  function render(event, hugger, friend) {
    const count = Math.ceil(rate * lengths[event]);
    const buffer = context.createBuffer(2, count, rate);
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
    let seed = 7919;
    const noise = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) / 2147483648);

    function layer(at, seconds, level, pan, sample) {
      const base = Math.round(at * rate), n = Math.round(seconds * rate);
      const l = level * Math.sqrt(1 - pan), r = level * Math.sqrt(1 + pan);
      for (let i = 0; i < n && base + i < count; i++) {
        const x = sample(i / rate, i / n);
        left[base + i] += x * l;
        right[base + i] += x * r;
      }
    }

    function pip(at, time, from, to, gain, pan = 0, decay = 4) {
      const damping = Math.exp(-decay / Math.round(time * rate));
      let phase = 0, envelope = 1;
      layer(at, time, gain, pan, (t, u) => {
        const f = 1 - u;
        phase += tau / rate * (to + (from - to) * f * f * f);
        const env = Math.min(1, t * 230, f * 12) * envelope;
        envelope *= damping;
        return env * (Math.sin(phase) + .13 * Math.sin(2 * phase));
      });
    }

    function air(at, time, hz, gain, pan = 0, attack = .26) {
      const filter = band(hz, hz * .82);
      layer(at, time, gain, pan, (t, u) =>
        filter(noise()) * Math.min(1, u / attack) * (1 - u) ** 1.65);
    }

    function cushion(at, weight) {
      pip(at, .25, 210, 74, .235 * weight);
      air(at, .22, 469, .42 * weight, 0, .1);
      air(at + .025, .35, 1810, .18 * weight, .22, .08);
    }

    function glint(time, duration, hz, gain, pan) {
      pip(time, duration, hz, hz, gain, pan, 3.3);
      pip(time, duration * .31, hz * 2.43, hz * 2.42, gain * .27, pan);
    }

    // An aspirated onset, then a voiced pulse through two rounded formants.
    // Each 'ha' has a distinct arc and lets air out before the next one.
    function voice(id, at, duration, pitch, gain, pan, breath = false) {
      const [baseHz, tract] = voices[id];
      if (id === 'starship') {
        pip(at + .018, breath ? .25 : .095, 760 * pitch, 1360 * pitch, .17 * gain, pan, 2.9);
      }
      const f1 = band((breath ? 460 : 1035) * tract, 310);
      const f2 = band((breath ? 1230 : 1930) * tract, 490);
      let phase = 0;
      layer(at, duration, gain, pan, (t, u) => {
        const arc = breath ? 1.18 - .19 * u + .04 * Math.sin(tau * u)
          : 1.04 + .35 * Math.sin(3.7 * u) - .10 * u;
        const hz = baseHz * pitch * (arc + .018 * Math.sin(41 * t));
        phase += tau * hz / rate;
        const s = Math.sin(phase);
        let pulse = s / (1.13 + .89 * Math.cos(phase));
        if (id === 'robot') pulse *= .74 + .26 * Math.cos(559 * t);
        if (id === 'starship') pulse *= .64 + .36 * Math.cos(903 * t);
        if (id === 'frog') pulse *= .75 + .25 * Math.cos(172 * t);
        const mouth = Math.min(1, Math.max(0, (u - .085) * 8)) * (1 - u);
        const source = pulse * mouth + noise() * ((breath ? .58 : .18) + .41 * Math.exp(-10 * u));
        const vowel = .49 * f1(source) + .57 * f2(source) + .30 * mouth * s;
        return vowel * Math.min(1, u * 20) * (1 - u ** 2);
      });
    }

    function giggle(id, at, pan, rhythm, pitch) {
      rhythm.forEach((gap, i) => {
        if (gap > 0) voice(id, at, Math.min(.28, gap * .85),
          pitch * (1.18 + .09 * Math.sin(4.39 * i) - .029 * i), .39 - .022 * i, pan);
        at += Math.abs(gap);
      });
    }

    switch (event) {
      case 'tap':
        pip(0, .09, 730, 475, .115);
        air(0, .05, 2600, .135, 0, .035);
        break;
      case 'select':
        pip(0, .12, 414, 758, .14);
        glint(.052, .22, 1042, .055, .16);
        break;
      case 'start':
        air(0, .48, 1290, .49, -.25, .39);
        pip(.045, .41, 322, 797, .083, .14, 2.1);
        break;
      case 'open':
        air(0, .38, 1080, .54, -.6);
        air(.025, .36, 1570, .39, .6);
        pip(.02, .24, 260, 413, .048);
        break;
      case 'close':
        air(0, .21, 815, .81, .26);
        air(.01, .18, 1630, .52, -.26);
        break;
      case 'steam':
        air(0, .43, 2770, .39, -.56, .09);
        air(.093, .43, 2190, .4, .53, .12);
        pip(0, .31, 1200, 1610, .039);
        break;
      case 'puff':
        // Two little braking jets, with a low engine note under each hiss.
        for (const [time, pan] of [[0, -.36], [.172, .36]]) {
          pip(time, .155, 218, 88, .117, pan);
          air(time, .197, 790, .69, pan, .067);
          air(time + .012, .237, 1960, .27, pan, .12);
        }
        break;
      case 'flip':
        air(0, .43, 1950, .53, .46, .32);
        pip(.03, .27, 510, 1260, .057, .27, 1.45);
        air(.19, .38, 1240, .55, -.52);
        pip(.23, .24, 1260, 480, .053, -.3);
        break;
      case 'gust':
        air(0, .88, 780, .61, -.51, .4);
        air(.19, .71, 1430, .32, .55, .38);
        break;
      case 'dip':
        pip(0, .18, 685, 270, .105, -.12, 1.7);
        pip(.133, .33, 294, 870, .112, .14);
        break;
      case 'grace':
        cushion(0, .68);
        [587, 740, 880, 1319].forEach((hz, i) =>
          glint(.052 + i * .059, 2.31 - .21 * i, hz, .091 - i * .009, -.42 + .28 * i));
        voice(hugger, .35, .93, .92, .109, -.33, true);
        voice(friend, .63, .97, .87, .074, .33, true);
        air(.64, 1.16, 1270, .15, .1);
        break;
      case 'wobble':
        cushion(0, .67);
        pip(.025, .24, 385, 931, .115, -.29, 1.8);
        pip(.25, .24, 815, 487, .09, .31);
        giggle(friend, .52, .36, [.14, .15, .29], .94);
        giggle(hugger, .77, -.31, [.23, .24, .34], .93);
        break;
      case 'early':
        pip(0, .22, 883, 265, .21, .1, 2.8);
        pip(.027, .32, 219, 526, .115, -.18);
        cushion(.247, .8);
        cushion(.54, .48);
        giggle(friend, .33, .39, [.16, .135, .15, .245, -.11, .15, .165, .24], 1.02);
        giggle(hugger, .61, -.43, [.24, .18, .175, -.20, .21, .165, .31], 1.09);
        break;
      case 'late':
        cushion(0, 1.12);
        air(.08, .53, 1020, .73, -.5);
        air(.26, .56, 1310, .49, .58);
        cushion(.38, .53);
        giggle(hugger, .23, -.42, [.31, .22, .19, .27, -.14, .22, .27], .99);
        giggle(friend, .48, .37, [.16, .17, .27, -.09, .19, .17, .2, .29], 1.06);
        break;
      case 'photo':
        air(0, .066, 3000, .58, -.2, .05);
        pip(0, .05, 546, 276, .13);
        air(.089, .079, 1560, .74, .24, .036);
        air(.1, .25, 2410, .17);
        break;
      case 'unlock':
        glint(0, 1.19, 790, .109, -.36);
        glint(.048, 1.05, 1185, .088, .32);
        glint(.079, .92, 1580, .073, -.17);
        break;
    }
    return buffer;
  }

  let context, master, muted = false, level = 1, round = 0;
  const cache = new Map(), playing = new Set();
  const has = (map, key) => Object.prototype.hasOwnProperty.call(map, key);

  function volume(value) {
    if (!Number.isFinite(value)) return;
    level = Math.min(1, Math.max(0, value));
    if (master) master.gain.setTargetAtTime(level, context.currentTime, .012);
  }

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || muted) return;
    try {
      if (!context || context.state === 'closed') {
        context = new Audio();
        master = context.createGain();
        master.gain.value = level;
        master.connect(context.destination);
        cache.clear();
        playing.clear();
        // Start a silent buffer inside the first gesture on mobile Safari.
        const primer = context.createBufferSource();
        primer.buffer = context.createBuffer(1, 1, context.sampleRate);
        primer.connect(context.destination);
        primer.start();
      }
      if (context.state !== 'running' && context.resume) context.resume().catch(() => {});
    } catch { /* Silent play when the browser denies audio. */ }
  }

  function stop() {
    round++;
    if (!context) return;
    const now = context.currentTime;
    for (const {source, gain} of playing) {
      gain.gain.setValueAtTime(1, now);
      gain.gain.linearRampToValueAtTime(0, now + .012);
      source.stop(now + .014);
    }
    playing.clear();
  }

  function effect(event, hugger, friend) {
    const key = outcomes.includes(event) ? event + hugger + friend : event;
    if (!cache.has(key)) {
      if (cache.size >= 18) cache.delete(cache.keys().next().value);
      cache.set(key, render(event, hugger, friend));
    }
    return cache.get(key);
  }

  // Schedule one buffer per idle period during the approach, well ahead
  // of the timing window. Playback also works without idle callbacks.
  function prepare(hugger, friend) {
    const current = ++round;
    function next(i) {
      if (i >= outcomes.length) return;
      const warm = () => {
        if (round !== current || muted || !context || context.state === 'closed') return;
        effect(outcomes[i], hugger, friend);
        next(i + 1);
      };
      if (window.requestIdleCallback) window.requestIdleCallback(warm, {timeout: 280});
      else window.setTimeout(warm, 140);
    }
    next(0);
  }

  function play(event, hugger = 'bear', friend = 'dumpling') {
    if (muted || !has(lengths, event)) return;
    if (!context || context.state !== 'running') unlock();
    if (!context || !master || context.state === 'closed') return;
    if (!has(voices, hugger)) hugger = 'bear';
    if (!has(voices, friend)) friend = 'dumpling';
    const source = context.createBufferSource(), gain = context.createGain();
    const active = {source, gain};
    source.buffer = effect(event, hugger, friend);
    source.connect(gain);
    gain.connect(master);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      playing.delete(active);
    };
    source.start();
    playing.add(active);
    if (event === 'start') prepare(hugger, friend);
  }

  window.HugSound = {
    unlock, play, stop, volume,
    mute(value) {
      muted = !!value;
      if (muted) stop();
      else unlock();
    }
  };
})();
