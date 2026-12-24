// All sound is made locally. Audio is unlocked by the first user gesture.
(() => {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  let ctx, effects, music, hiss, waves, timer;
  let soundOn = true, musicOn = false, away = false;
  let beat = 0, next = 0;
  const lastPlayed = new Map();
  const visible = () => !away && !document.hidden;

  function gain(value, output) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  }

  function prepare() {
    ctx = new Context();
    next = 0;
    lastPlayed.clear();
    const master = gain(.8, ctx.destination);
    effects = gain(soundOn ? 1 : 0, master);
    music = gain(musicOn ? .55 : 0, master);
    // A pair of quiet room reflections without a continuously running reverb.
    for (const [time, level] of [[.047, .115], [.129, .065]]) {
      const reflection = ctx.createDelay(.2);
      reflection.delayTime.value = time;
      music.connect(reflection);
      reflection.connect(gain(level, master));
    }
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const wave = (...partials) => ctx.createPeriodicWave(
      new Float32Array(partials.length + 1), new Float32Array([0, ...partials])
    );
    waves = {
      nylon: wave(1, .31, .13, .045, .033, .01),
      reed: wave(1, .53, .27, .16, .073, .047, .043, .021),
      felt: wave(1, .054, .15, .007, .04)
    };
    ctx.onstatechange = schedule;
  }

  function unlock() {
    if (!Context || !visible() || !(soundOn || musicOn)) return;
    try {
      if (!ctx || ctx.state === 'closed') prepare();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      schedule();
    } catch {
      // A browser may prevent audio until the next direct interaction.
      ctx = null;
    }
  }

  function levels() {
    if (!ctx) return;
    const t = ctx.currentTime;
    effects.gain.setTargetAtTime(soundOn ? 1 : 0, t, .01);
    music.gain.setTargetAtTime(musicOn ? .55 : 0, t, .045);
    schedule();
  }

  function visibility() {
    if (!ctx || ctx.state === 'closed') return;
    if (!visible()) {
      schedule();
      ctx.suspend().catch(() => {});
    } else {
      unlock();
    }
  }
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', () => { away = true; visibility(); });
  window.addEventListener('pageshow', () => { away = false; visibility(); });

  function envelope(output, t, length, volume, attack, hold = 0) {
    const env = gain(0, output);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + attack);
    if (hold) env.gain.linearRampToValueAtTime(volume * .81, t + attack + hold);
    env.gain.exponentialRampToValueAtTime(.0001, t + length);
    return env;
  }

  // Frequencies in a contour are spaced evenly over the note.
  function note(t, shape, pitch, length, volume, attack = .007, hold = 0, bus = effects) {
    const source = ctx.createOscillator();
    if (waves[shape]) source.setPeriodicWave(waves[shape]);
    else source.type = shape;
    const hz = source.frequency;
    if (Array.isArray(pitch)) {
      hz.setValueAtTime(pitch[0], t);
      for (let i = 1; i < pitch.length; i++) {
        hz.exponentialRampToValueAtTime(pitch[i], t + length * i / (pitch.length - 1));
      }
    } else hz.setValueAtTime(pitch, t);
    source.connect(envelope(bus, t, length, volume, attack, hold));
    source.start(t);
    source.stop(t + length + .01);
  }

  function rustle(t, centre, length, volume, attack = .008) {
    const noise = ctx.createBufferSource();
    noise.buffer = hiss;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centre;
    filter.Q.value = .8;
    noise.connect(filter);
    filter.connect(envelope(effects, t, length, volume, attack, length * .18));
    noise.start(t, Math.random() * (1 - length), length);
  }

  const hz = key => 440 * Math.pow(2, (key - 69) / 12);
  function sparkle(t, keys, interval) {
    keys.forEach((key, i) => {
      const start = t + i * interval;
      note(start, 'felt', hz(key), .57, .103);
      note(start, 'sine', hz(key) * 2.006, .19, .023);
    });
  }

  function hello(t, kind) {
    switch (kind) {
      case 'dog':
        for (const [offset, pitch] of [[0, 455], [.21, 368]]) {
          note(t + offset, 'reed', [pitch * .55, pitch, pitch * .69, 135, 98], .19, .17, .021, .058);
          rustle(t + offset + .03, 890, .16, .114);
        }
        break;
      case 'cat':
        note(t, 'reed', [320, 483, 584, 574, 540, 384, 280, 236], .59, .109, .092, .24);
        note(t + .05, 'sine', [850, 1177, 1030, 570, 480], .5, .028, .041, .155);
        break;
      case 'bird':
        [0, .112, .283].forEach((offset, i) => {
          note(t + offset, 'sine', [1250, i === 1 ? 2170 : 1840, 1420, 1100], .134, .062, .024, .028);
        });
        break;
      case 'hen':
        [0, .134, .36].forEach((offset, i) => {
          note(t + offset, 'reed', [265, 698, 450, 274], i === 2 ? .2 : .102, .146, .014, .032);
          rustle(t + offset, 1200, .081, .086);
        });
        break;
      case 'pony':
        note(t, 'reed', [299, 425, 615, 679, 605, 498, 405], .442, .101, .092, .18);
        for (let i = 0; i < 4; i++) {
          note(t + .32 + i * .082, 'reed', [512 - i * 54, 570 - i * 62, 360 - i * 48], .125, .102 - .013 * i, .016, .041);
        }
        rustle(t + .54, 625, .265, .103, .057);
        break;
    }
  }

  function play(name, kind) {
    if (!soundOn || !visible()) return;
    if (!ctx || ctx.state !== 'running') unlock();
    if (!ctx || !effects) return;
    const t = ctx.currentTime + .009;
    // Keep rapid taps responsive without piling up longer sounds.
    const spacing = name === 'hello' ? .31 : name === 'tap' || name === 'pop' ? .042 : .095;
    if (t - (lastPlayed.get(name) ?? -1) < spacing) return;
    lastPlayed.set(name, t);
    switch (name) {
      case 'tap': note(t, 'felt', [760, 460, 326], .103, .112, .004); break;
      case 'pop': note(t, 'sine', [310, 721, 870], .136, .143, .009, .034); break;
      case 'success': sparkle(t, [72, 76, 79, 81, 84], .098); break;
      case 'chime': sparkle(t, [74, 81, 86], .108); break;
      case 'coin': sparkle(t, [83, 88], .069); break;
      case 'camera':
        [0, .089].forEach((offset, i) => {
          rustle(t + offset, 2660, .065, .203);
          note(t + offset, 'triangle', [i ? 765 : 520, 110], .075, .157, .003);
        });
        break;
      case 'eat':
        [0, .196, .39].forEach((offset, i) => {
          rustle(t + offset, 2040 - i * 229, .154, .128);
          rustle(t + offset + .031, 3680, .053, .082);
          note(t + offset, 'felt', [216 + i * 32, 132], .114, .118);
        });
        break;
      case 'wash':
        rustle(t, 1560, .64, .081, .137);
        [353, 460, 376, 584, 704].forEach((f, i) => {
          note(t + i * .113, 'sine', [f, f * 1.72, f * 2.1], .126, .087, .01, .024);
        });
        break;
      case 'sleep':
        [76, 72, 67].forEach((n, i) => note(t + .312 * i, 'felt', hz(n), 1.27, .085, .09));
        break;
      case 'stroke':
        rustle(t, 731, .33, .067, .063);
        note(t, 'felt', [285, 412, 443], .334, .073, .077);
        break;
      case 'hello': hello(t, kind); break;
    }
  }

  // "Window Seat" – a little 6/8 tune. Chord voicings run from bass upwards.
  const chords = {
    F: [41, 53, 57, 60, 64], C: [48, 55, 58, 62, 64],
    Dm: [38, 53, 57, 60, 65], Bb: [46, 53, 57, 62, 65],
    Am: [45, 52, 55, 60, 64], Gm: [43, 53, 58, 62, 65],
    A: [45, 52, 55, 61, 64], Cs: [48, 55, 58, 62, 65]
  };
  const verse = [
    ['F', 69, 0, 72, 74, 0, 72], ['C', 67, 0, 0, 0, 64, 67],
    ['Dm', 69, 0, 0, 65, 0, 62], ['Bb', 65, 0, 0, 0, 0, 67],
    ['Am', 69, 0, 72, 76, 0, 72], ['Dm', 74, 0, 0, 69, 0, 65],
    ['Gm', 67, 0, 69, 70, 0, 74], ['C', 72, 0, 0, 0, 0, 67]
  ];
  const score = [
    ...verse,
    ['Bb', 70, 0, 69, 65], ['F', 69, 0, 0, 0, 0, 72],
    ['Gm', 74, 0, 72, 70, 0, 67], ['A', 69, 0, 0, 0, 0, 73],
    ['Dm', 74, 0, 0, 77, 0, 76], ['Bb', 74, 0, 0, 70, 0, 69],
    ['Cs', 67, 0, 0, 65], ['C', 64, 0, 0, 0, 65, 67],
    ...verse,
    ['Bb', 70, 0, 0, 74, 0, 72], ['Am', 69, 0, 0, 67, 0, 64],
    ['Dm', 65, 0, 0, 69, 0, 72], ['Gm', 70, 0, 0, 0, 69, 67],
    ['Cs', 65, 0, 0, 67], ['C', 64, 0, 67, 72, 0, 70],
    ['F', 69, 0, 0, 65], ['F']
  ];
  function musicStep(t) {
    const bar = Math.floor(beat / 6);
    const step = beat % 6;
    const [chord, ...tune] = score[bar];
    const picking = bar % 2 ? [0, 2, 4, 1, 3, 2] : [0, 1, 3, 2, 4, 3];
    const pitch = hz(chords[chord][picking[step]]);
    if (bar < 31 || step < 3) {
      note(t, 'nylon', pitch, step === 0 ? 1.58 : .82, step === 0 ? .135 : step === 3 ? .079 : .055, .012, 0, music);
    }
    if (tune[step]) {
      const melody = hz(tune[step]);
      note(t, 'felt', melody, 1.34, .098, .026, 0, music);
      note(t + .01, 'sine', melody * 2.003, .48, .025, .018, 0, music);
      if (bar >= 16 && bar < 24 && step === 0) {
        note(t + .24, 'sine', melody * 2, 1.06, .037, .08, 0, music);
      }
    }
    beat = (beat + 1) % (score.length * 6);
  }

  // The audio clock determines tempo. Only the short scheduling window uses a timer.
  function schedule() {
    clearTimeout(timer);
    if (!ctx || !musicOn || !visible() || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (next < now) next = now + .04;
    while (next < now + .29) {
      musicStep(next);
      next += 60 / (76 * 3);
    }
    timer = setTimeout(schedule, 125);
  }

  window.PetAudio = {
    unlock, play,
    setSound(value) { soundOn = !!value; levels(); },
    setMusic(value) {
      musicOn = !!value;
      if (musicOn) unlock();
      levels();
    }
  };
})();
