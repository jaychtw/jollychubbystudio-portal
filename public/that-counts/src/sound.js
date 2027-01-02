/* That Counts?! — location sound. All samples are synthesized in memory.
   A few asynchronous, unequal-length loops keep the sound moving without
   running a DSP/timer callback on every frame of gameplay. */
(() => {
  'use strict';
  const SR = 22050, PI = Math.PI, tau = 2 * PI;
  let seed = 19862026;
  const random = () => (.5 + (seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 4294967296);
  const pick = (a, b) => a + random() * (b - a);
  const wave = seconds => new Float32Array(Math.ceil(seconds * SR));
  const at = seconds => Math.round(seconds * SR);

  function mix(out, input, t = 0, gain = 1) {
    const offset = at(t), n = Math.min(out.length - offset, input.length);
    for (let i = Math.max(0, -offset); i < n; ++i) out[offset + i] += input[i] * gain;
  }

  // Exponentially damped modes and a brief pitch drop give the materials
  // their own resonances. The decay parameter is time to -60 dB.
  function ring(out, t, hz, gain, decay, drop = 0, attack = .0009) {
    const o = at(t), n = Math.min(out.length - o, at(decay)), a = attack * SR;
    let amp = gain, phase = 0, extra = drop;
    const fade = Math.exp(-6.908 / (SR * decay)), bend = Math.exp(-1 / (SR * .011));
    for (let i = 0; i < n; ++i) {
      phase += tau * (hz + extra) / SR;
      out[i + o] += Math.sin(phase) * amp * Math.min(1, i / a);
      extra *= bend;
      amp *= fade;
    }
  }

  // Noise through a pair of conjugate poles. Envelope peaks at fraction p.
  function band(out, t, duration, hz, width, gain, p = .055) {
    const o = at(t), n = Math.min(out.length - o, at(duration));
    const r = Math.exp(-PI * width / SR), w = tau * hz / SR;
    const a = 2 * r * Math.cos(w), b = r * r;
    const inGain = gain * Math.sqrt(6 * (1 - b)) * Math.sin(w);
    let y = 0, prev = 0;
    for (let i = 0; i < n; ++i) {
      const val = a * y - b * prev + (2 * random() - 1) * inGain;
      prev = y; y = val;
      const f = i / n, env = f < p ? f / p : (1 - f) / (1 - p);
      out[o + i] += val * env * env;
    }
  }

  function impact(out, t, volume, modes, pitch = 1) {
    for (const [hz, g, decay] of modes) ring(out, t, hz * pitch, g * volume, decay);
    band(out, t, .032, 2140, 2800, .12 * volume);
    band(out, t, .045, 535, 520, .18 * volume);
  }

  // Sports whistle, including the irregular interruptions of a moving pea.
  function whistle(out, t, length, gain, freq) {
    const o = at(t), n = Math.min(out.length - o, at(length));
    let phase = 0, trill = 0;
    for (let i = 0; i < n; ++i) {
      const s = i / SR, u = i / n;
      const pressure = Math.min(1, s * 67, (length - s) * 40);
      trill += tau / SR * (42 + 8 * Math.sin(s * 46) + pick(-6, 6));
      phase += tau / SR * freq * (.865 + .135 * pressure + .011 * Math.sin(14 * u) +
        .017 * Math.sin(trill) + pick(-.065, .065));
      out[o + i] += gain * pressure * (.68 + .32 * Math.sin(trill)) *
        (Math.sin(phase) + .19 * Math.sin(phase * 2.017) + pick(-.23, .23));
    }
    band(out, t, length, freq, 890, gain * .21, .27);
  }

  function clap(out, t, volume) {
    const h = pick(680, 1300);
    band(out, t, .039, h, 500, volume);
    band(out, t + .004, .056, 2900, 3200, .52 * volume);
    band(out, t + .013, .036, h * .82, 570, .37 * volume);
  }

  // Short overlapping voiced vowels with independently changing pitch and
  // formants. No recorded speech or words. A gentler register at the tables.
  function* voices(out, fans) {
    const dur = out.length / SR;
    const vowels = fans ? [[616, 970], [800, 1230], [403, 823], [545, 984]] :
      [[310, 1600], [715, 1150], [480, 1720], [510, 927], [360, 894], [497, 1430]];
    const count = fans ? 12 : 11;
    for (let k = 0; k < count; ++k) {
      yield;
      const fundamental = fans ? pick(169, 340) : pick(103, 218);
      const size = pick(.91, 1.17), vol = fans ? pick(.097, .203) : pick(.147, .378);
      let phase = random();
      for (let t = pick(0, .72); t < dur - .05;) {
        const d = fans ? pick(.38, 1.5) : pick(.118, .296);
        const o = at(t), n = Math.min(out.length - o, at(d));
        const [f1, f2] = vowels[Math.floor(random() * vowels.length)];
        const a = (1 + .043 * random()) * size;
        const r = Math.exp(-PI * 124 / SR), z = Math.exp(-PI * 223 / SR);
        const c1 = 2 * r * Math.cos(tau * f1 * a / SR);
        const c2 = 2 * z * Math.cos(tau * f2 * a / SR);
        const bend = pick(-.2, .27), pitch = fundamental * pick(.91, 1.11) / SR;
        const g = vol * pick(.5, 1.25) * (f1 / 600);
        let x = 0, xx = 0, y = 0, yy = 0;
        for (let i = 0; i < n; ++i) {
          const u = i / n;
          phase += pitch * (1 + u * bend);
          let v = 0;
          if (phase >= 1) { phase -= 1; v += pick(.75, 1); }
          const nx = c1 * x - r * r * xx + v, ny = c2 * y - z * z * yy + v;
          xx = x; x = nx; yy = y; y = ny;
          out[o + i] += g * Math.min(1, 7 * u, 3.1 * (1 - u)) * (x + .62 * y);
        }
        t += d + (random() < .23 ? pick(.21, 1.33) : pick(.008, .041));
      }
    }
  }

  function swell(out, t, d, gain, rise) {
    for (const [hz, width, g] of [[156, 180, .38], [312, 230, .6], [535, 173, .83],
      [728, 162, .66], [1040, 269, .45], [1570, 377, .24], [2360, 820, .13]]) {
      band(out, t, d, hz * pick(.92, 1.08), width, g * gain, rise);
    }
  }

  function chirrup(out, t, freq, chirps) {
    let phase = 0;
    for (let k = 0; k < chirps; ++k) {
      const d = pick(.058, .159), o = at(t), n = Math.min(out.length - o, at(d));
      const f = freq * pick(.94, 1.11), sweep = pick(-720, 370);
      for (let i = 0; i < n; ++i) {
        const u = i / n, env = 4 * u * (1 - u);
        phase += tau * (f + sweep * u + 240 * env) / SR;
        out[o + i] += .21 * env * env * (Math.sin(phase) + .153 * Math.sin(2 * phase));
      }
      t += d + pick(.028, .115);
    }
  }

  const china = [[1026, .26, .149], [1650, .38, .31], [2715, .29, .39],
    [3599, .23, .26], [5120, .12, .08]];
  const cup = [[1840, .42, .56], [3270, .33, .32], [5730, .12, .122]];
  function dishes(out, t, vol) {
    const modes = random() > .3 ? china : cup, f = pick(.79, 1.15);
    impact(out, t, vol, modes, f);
    impact(out, t + pick(.054, .133), vol * .52, modes, f * .995);
    if (random() > .5) {
      impact(out, t + .23, vol * .37, china, f * 1.44);
      band(out, t + .226, .16, 2460, 1460, vol * .073);
    }
  }

  const loopTime = { tables: 7.783, court: 12.51, dishes: 16.18, stands: 8.554, fans: 11.953 };
  function* environment(name, d) {
    const out = wave(d);
    if (name === 'tables' || name === 'stands') {
      const stadium = name === 'stands';
      yield* voices(out, stadium);
      for (let t = 0; t < d; t += pick(.56, 1.15)) {
        yield;
        swell(out, t, pick(1.89, 3.7), stadium ? pick(.97, 1.43) : pick(.62, .92), pick(.3, .65));
      }
    } else if (name === 'court') {
      const bugs = wave(d);
      for (let t = 0; t < d; t += pick(.44, 1.89)) {
        yield;
        band(out, t, 4.2, 219, 282, .51, .53);
        band(out, t, 4.2, 680, 600, .23, .53);
        band(bugs, t, pick(1.5, 4), pick(3910, 4740), 394, .079, .64);
      }
      for (let i = 0; i < out.length; ++i) {
        if (!(i % 48000)) yield;
        out[i] += bugs[i] * (.64 + .36 * Math.sin(i * (tau * 68 / SR)));
      }
      chirrup(out, pick(.65, 2.3), pick(1800, 2200), 3);
      chirrup(out, pick(7.9, 9.7), 2260, 2);
      // A distant scooter passes in the side street.
      let a = 0;
      for (let i = 0; i < out.length; ++i) {
        if (!(i % 16000)) yield;
        const x = i / SR - 5.7, p = 1 / (1 + x * x * .62);
        a += tau / SR * (98 + p * 17 - (x / (1 + Math.abs(x))) * 12);
        out[i] += p * .22 * (Math.sin(a) + Math.sin(a * 2) + .57 * Math.cos(a * 4));
      }
    } else if (name === 'dishes') {
      for (let t = pick(.6, 1.64); t < d - .4; t += pick(.8, 3.5)) {
        yield;
        dishes(out, t, pick(.38, 1));
      }
    } else if (name === 'fans') {
      for (let i = 0; i < 17; ++i) {
        const gap = pick(.248, .453), count = Math.floor(pick(3, 9)), level = pick(.08, .38);
        let t = pick(.31, d - 1.86);
        for (let j = 0; j < count; ++j, t += gap + pick(-.021, .021)) clap(out, t, level);
      }
      whistle(out, pick(1, 9), pick(.22, .53), .12, pick(1680, 2300));
    }
    return out;
  }

  const plastic = [[183, .51, .143], [342, .44, .193], [582, .42, .192],
    [740, .26, .131], [1188, .18, .122], [2031, .12, .087]];
  function snap(out, t, g) {
    band(out, t, .019, 3800, 2350, g * .41);
    ring(out, t, 751, .4 * g, .039, 591);
    band(out, t + .016, .036, 1600, 1570, g * .29);
    band(out, t + .066, .041, 618, 672, g * .44);
    ring(out, t + .067, 473, .61 * g, .049);
    band(out, t + .068, .083, 3800, 2113, g * .18);
  }
  function whoop(out, t, d, vol, rise) {
    const pitch = pick(192, 402), incoming = pick(.71, .87), o = at(t), n = Math.min(out.length - o, at(d));
    const shape = pick(.38, .78), length = pick(1.24, 2.11);
    let phase = 0;
    for (let i = 0; i < n; ++i) {
      const f = i / n, k = Math.min(f / shape, (1 - f) / (1 - shape));
      const voice = rise ? Math.sqrt(k) : 1 - f;
      phase += tau / SR * pitch * (incoming + .58 * voice + .029 * Math.sin(f * 25));
      out[o+i] += vol * Math.min(1, k * length) * (.5 * Math.sin(phase) + .84 * Math.sin(phase * 2) + .32 * Math.sin(phase * 3));
    }
  }
  function* reaction(out, name) {
    const score = name === 'score', cheers = name !== 'lose';
    const d = out.length / SR - .26;
    swell(out, .02, d, .92, .084);
    for (let i = 0; i < (cheers ? 13 : 7); ++i) {
      yield;
      whoop(out, pick(.094, i < 4 ? .36 : d * .57), pick(.53, 1.38), pick(.31, .84), cheers);
    }
    if (cheers) {
      swell(out, .093, d * .89, 1, .29);
      whistle(out, pick(.39, .59), .49, .58, pick(1840, 2190));
      whistle(out, pick(1.19, 1.46), .264, .39, 2076);
    } else {
      band(out, .25, d * .93, 387, 143, 1.1, .25);
      band(out, .31, d * .86, 693, 128, .88, .32);
    }
    for (let i = 0; i < (cheers ? 24 : 6); ++i) {
      if (!(i % 4)) yield;
      const gap = pick(.185, .34), amp = pick(.45, 1.22) * (score ? 1 : 2);
      for (let t = pick(.17, .64); t < d * pick(.67, .98); t += gap + pick(-.012, .012))
        clap(out, t, amp * (1 - t / d));
    }
  }

  // Duration (including reflections) and conservative peak per action.
  const limits = {
    tap:[.21,.21], whistle:[.93,.21], camera:[.48,.28], kick:[.46,.66], bounce:[.26,.42],
    chair:[.65,.49], shoe:[.38,.39], paper:[.51,.25], catch:[.46,.45], score:[3.83,.51],
    lose:[2.86,.44], applause:[3.52,.46], replay:[.76,.39], stamp:[.53,.56], flash:[.57,.29],
    jump:[.43,.32], step:[.29,.26], clink:[1,.24], squeak:[.29,.18]
  };
  function event(name) {
    const x = wave(limits[name][0]);
    switch (name) {
      case 'tap':
        ring(x, 0, 491, .38, .058, 222);
        band(x, 0, .027, 2200, 2040, .16);
        ring(x, .009, 903, .21, .046); break;
      case 'whistle':
        whistle(x, 0, .32, .86, 2920);
        whistle(x, .392, .121, .77, 3060); break;
      case 'camera':
        snap(x, 0, 1); snap(x, .145, .55); break;
      case 'kick':
        band(x, 0, .052, 1250, 1410, .19);
        band(x, .003, .091, 329, 410, .38);
        ring(x, 0, 88, .95, .238, 175);
        ring(x, .015, 169, .34, .153, 68);
        band(x, .022, .121, 2960, 2640, .044); break;
      case 'bounce':
        ring(x, 0, 132, .81, .143, 192);
        ring(x, .004, 272, .47, .116, 60);
        band(x, 0, .055, 1300, 1120, .17); break;
      case 'chair':
        impact(x, 0, 1, plastic);
        impact(x, .028, .47, plastic, .94);
        impact(x, .126, .55, plastic, .97);
        impact(x, .193, .22, plastic);
        band(x, .037, .227, 683, 478, .086, .4); break;
      case 'shoe':
        band(x, 0, .09, 266, 410, .58);
        band(x, .028, .06, 1366, 2270, .41);
        ring(x, .028, 240, .5, .148, 43);
        band(x, .112, .054, 480, 781, .21); break;
      case 'paper':
        for (let i = 0; i < 32; ++i)
          band(x, pick(.014, .307), pick(.018, .116), pick(1720, 4500), 1830, pick(.013, .12), .22);
        band(x, 0, .26, 773, 843, .33, .67);
        band(x, .243, .129, 1385, 552, .21, .29); break;
      case 'catch':
        ring(x, 0, 117, .72, .19, 54);
        band(x, 0, .074, 525, 640, .31);
        clap(x, .025, .36);
        band(x, .036, .17, 272, 380, .23); break;
      case 'replay':
        band(x, 0, .52, 246, 208, .28, .66);
        band(x, .09, .486, 1751, 1890, .089, .47);
        band(x, .282, .411, 680, 830, .091);
        ring(x, .294, 72, .56, .393, 156, .003);
        snap(x, .298, .34); break;
      case 'stamp':
        ring(x, 0, 84, 1, .316, 98);
        impact(x, 0, 1, [[197,.62,.171],[321,.44,.146],[1360,.19,.091]]);
        band(x, .002, .077, 2500, 3240, .26);
        impact(x, .107, .21, plastic, 1.7); break;
      case 'flash':
        band(x, 0, .309, 3564, 2600, .27, .16);
        band(x, .045, .249, 911, 1330, .43);
        snap(x, .06, 1); break;
      case 'jump':
        band(x, 0, .217, 863, 885, .19, .44);
        band(x, .058, .251, 3490, 2370, .089, .25);
        band(x, .085, .139, 193, 300, .48); break;
      case 'step':
        band(x, 0, .093, 194, 230, .46);
        ring(x, .011, 106, .63, .133, 32);
        band(x, .019, .111, 1180, 1500, .14);
        band(x, .052, .076, 3670, 2020, .053); break;
      case 'clink': dishes(x, 0, .8); break;
      case 'squeak':
        ring(x, 0, 1279, .48, .116, -417, .016);
        ring(x, .021, 2067, .22, .088, -320, .006);
        band(x, .009, .115, 1507, 540, .096); break;
    }
    return x;
  }

  let ctx, bus, location = 'title', muted = false, hidden = false, generation = 0;
  const loops = new Map(), active = new Set(), cache = new Map(), last = new Map();
  const rooms = {
    title:     {court:.011, tables:.009, dishes:.049},
    courtyard: {tables:.023, court:.015, dishes:.125},
    ceremony:  {stands:.036, fans:.151},
    match:     {stands:.024, fans:.089},
    committee: {tables:.009},
    ending:    {court:.018, tables:.009, dishes:.067},
    pause:     {}
  };
  function* render(name, loop, stadium = false) {
    const key = name + (stadium && !loop ? '_hall' : '');
    if (cache.has(key)) return cache.get(key);
    const wide = ['score','lose','applause'].includes(name);
    const length = loop ? loopTime[name] : limits[name][0], n = at(length);
    const sample = ctx.createBuffer(2, n, SR);
    let dry = null, peak = 0, power = 0;
    for (let side = 0; side < 2; ++side) {
      const dst = sample.getChannelData(side);
      if (loop) dry = yield* environment(name, length + 1.37);
      else if (wide) {
        dry = wave(length);
        yield* reaction(dry, name);
      } else if (!side) dry = event(name);
      yield;
      const result = wave(dry.length / SR);
      mix(result, dry);
      // Unequal left/right early reflections give impacts a sense of scale.
      const space = stadium ? 2.35 : 1;
      mix(result, dry, space * (side ? .013 : .018), .173);
      mix(result, dry, space * (side ? .031 : .026), .107);
      mix(result, dry, space * (side ? .041 : .057), -.077);
      mix(result, dry, space * (side ? .076 : .084), .06);
      if (loop) {
        yield;
        // Discard the attack and equal-power crossfade the join.
        const fade = at(.37), off = at(.94);
        for (let i = 0; i < n; ++i) {
          const f = .5 * PI * i / fade;
          dst[i] = i < fade ? result[off+i] * Math.sin(f) + result[off+n+i] * Math.cos(f)
                            : result[off+i];
        }
      } else {
        dst.set(result.subarray(0,n));
        for (let i = 0; i < 321; ++i) dst[n-1-i] *= i / 321;
      }
      yield;
      for (let i = 0; i < n; ++i) {
        peak = Math.max(peak, Math.abs(dst[i]));
        power += dst[i] ** 2;
      }
    }
    const sparse = name === 'dishes' || name === 'fans';
    const norm = loop ? (sparse ? .91 / peak : 1 / Math.sqrt(power / (2*n))) : limits[name][1] / peak;
    for (let i = 0; i < 2; ++i) {
      const arr = sample.getChannelData(i);
      for (let j = 0; j < n; ++j) arr[j] *= norm;
    }
    if (cache.has(key)) return cache.get(key);
    cache.set(key, sample);
    return sample;
  }
  function target(node, value, fade) {
    node.gain.setTargetAtTime(value, ctx.currentTime, fade);
  }
  function retire(entry, fade) {
    if (entry.end) return;
    entry.end = true;
    target(entry.gain, 0, fade);
    entry.src.stop(ctx.currentTime + fade * 6);
  }
  function spawn(name, loop, amount, rate) {
    const samples = render(name, loop, !!rooms[location].stands);
    let item = samples.next();
    while (!item.done) item = samples.next();
    const buffer = item.value;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    const entry = {src, gain, name};
    src.buffer = buffer; src.loop = loop; src.playbackRate.value = rate;
    src.connect(gain); gain.connect(bus);
    gain.gain.value = loop ? 0 : amount;
    if (loop) target(gain, amount, .32);
    else active.add(entry);
    src.onended = () => { active.delete(entry); src.disconnect(); gain.disconnect(); };
    src.start(0, loop ? random() * buffer.duration : 0);
    return entry;
  }
  function syncScene() {
    if (!ctx) return;
    const id = ++generation;
    const quiet = muted || hidden || location === 'pause';
    const layers = quiet ? {} : rooms[location];
    target(bus, quiet ? 0 : .92, quiet ? .015 : .05);
    for (const [key, entry] of loops) {
      if (layers[key]) target(entry.gain, layers[key], .2);
      else { retire(entry, quiet ? .025 : .18); loops.delete(key); }
    }
    for (const entry of active)
      if (quiet || entry.src.buffer.duration > 1) retire(entry, quiet ? .016 : .1);
    // Slice expensive synthesis into small tasks, then reuse the buffers.
    const pending = Object.keys(layers).filter(name => !loops.has(name));
    if (layers.stands) pending.push('score', 'lose', 'applause');
    let task = null;
    function next() {
      if (id !== generation || !pending.length) return;
      const name = pending[0], loop = !!layers[name];
      if (!task) task = render(name, loop, !!layers.stands);
      const clock = () => performance.now(), before = clock();
      do {
        if (task.next().done) {
          if (loop) loops.set(name, spawn(name, true, layers[name], 1));
          pending.shift();
          task = null;
          break;
        }
      } while (clock() - before < 3);
      if (pending.length) setTimeout(next, 6);
    }
    if (pending.length) setTimeout(next, 15);
  }
  function start() {
    try {
      if (!ctx) {
        const Engine = window.AudioContext || window.webkitAudioContext;
        if (!Engine) return;
        ctx = new Engine();
        bus = ctx.createGain(); bus.gain.value = 0;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -9; limiter.knee.value = 5;
        limiter.ratio.value = 8; limiter.attack.value = .002; limiter.release.value = .18;
        bus.connect(limiter); limiter.connect(ctx.destination);
        if (typeof document !== 'undefined' && document.addEventListener) {
          hidden = !!document.hidden;
          document.addEventListener('visibilitychange', () => {
            hidden = !!document.hidden; syncScene();
          });
        }
        syncScene();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch (_) { /* Game remains playable when audio is unavailable. */ }
  }
  function mute(value) {
    if (muted !== !!value) { muted = !!value; syncScene(); }
  }
  function scene(name) {
    if (!Object.prototype.hasOwnProperty.call(rooms, name) || location === name) return;
    location = name; syncScene();
  }
  const gap = { bounce:.055, step:.087, kick:.057, score:.34, lose:.34, applause:.65, whistle:.34, chair:.104 };
  function play(name, amount = 1) {
    if (!ctx || !bus || hidden || muted || location === 'pause' || !Object.prototype.hasOwnProperty.call(limits, name) ||
        !Number.isFinite(amount) || amount <= 0) return;
    const now = ctx.currentTime;
    if (now - (last.get(name) ?? -1) < (gap[name] || .037)) return;
    last.set(name, now);
    const variation = ['step', 'chair', 'bounce', 'shoe', 'clink', 'kick', 'catch'].includes(name) ? .116 : .027;
    spawn(name, false, Math.min(1.15, amount), pick(1 - variation, 1 + variation));
  }
  window.Soundscape = Object.freeze({start, mute, scene, play});
})();
