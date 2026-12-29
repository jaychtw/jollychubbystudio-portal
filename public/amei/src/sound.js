// The house and the fields. No audio files, music, speech or network access.
(() => {
  'use strict';
  let ac, master, white, beds, nextBird, sleepTimer;
  let enabled = false, paused = false, room = 0, step = 0;
  const random = (a, b) => a + (b - a) * Math.random();
  const last = Object.create(null);
  const limits = { step: .075, land: .115, climb: .1, push: .21, ring: .95 };
  const levels = [
    // Air, cicadas, crickets. The kitchen and phone are further inside.
    [.025, .013, 0], [.018, .007, 0], [.029, .014, 0],
    [.018, .006, 0], [.022, .002, .014], [.018, 0, .01]
  ];

  function gain(out, level) {
    const g = ac.createGain();
    g.gain.value = level;
    g.connect(out);
    return g;
  }
  function pan(out, position) {
    if (!ac.createStereoPanner) return out;
    const p = ac.createStereoPanner();
    p.pan.value = position;
    p.connect(out);
    return p;
  }
  function band(out, freq, q) {
    const b = ac.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = freq;
    b.Q.value = q;
    b.connect(out);
    return b;
  }
  function fade(node, level, seconds) {
    node.gain.setTargetAtTime(level, ac.currentTime, seconds);
  }
  function buffer(seconds, sample) {
    const b = ac.createBuffer(1, Math.floor(seconds * 24000), 24000);
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; ++i) data[i] = sample(i / 24000);
    return b;
  }
  function noiseSource(b, out) {
    const n = ac.createBufferSource();
    n.buffer = b;
    n.loop = true;
    n.connect(out);
    return n;
  }
  // Several independently breathing bands avoid a single repeating field loop.
  function breeze(out, b, hz, q, cycle, weight, position) {
    const amp = gain(pan(out, position), weight);
    const swells = ac.createOscillator();
    swells.frequency.value = 1 / cycle;
    swells.connect(gain(amp.gain, weight * .56));
    const n = noiseSource(b, band(amp, hz, q));
    n.start(0, random(0, b.duration));
    swells.start();
  }
  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ac = new Audio();
    master = gain(ac.destination, 0);
    const noise = () => random(-1, 1);
    white = buffer(3.73, noise);
    // Rapid, slightly irregular pulses under the cicadas' long swells.
    const hum = buffer(2.97, t =>
      noise() * (.54 + .46 * Math.sin(630 * t + 8 * Math.sin(7 * t))));
    const night = buffer(4.37, t => {
      const pulse = Math.sin(159 * t + 1.3 * Math.sin(13 * t));
      const group = Math.max(0, Math.sin(8.62 * t + .7 * Math.sin(6 * t)));
      return noise() * group * (.5 + .5 * pulse);
    });
    beds = levels[room].map(value => gain(master, value));
    breeze(beds[0], white, 295, .8, 7.79, 1.65, -.14);
    breeze(beds[0], white, 810, .93, 12.39, .54, .38);
    breeze(beds[1], hum, 3280, 7, 6.53, 1.34, -.49);
    breeze(beds[1], hum, 4640, 13, 10.92, .95, .64);
    breeze(beds[2], night, 3990, 43, 8.21, 2.9, -.43);
    breeze(beds[2], night, 4480, 37, 5.21, 1.8, .67);
  }

  function envelope(out, t, amplitude, attack, duration) {
    const g = gain(out, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amplitude, t + attack);
    g.gain.exponentialRampToValueAtTime(amplitude * .001, t + duration);
    return g;
  }
  function brush(out, t, freq, q, amp, duration, attack = .005) {
    const n = noiseSource(white, band(envelope(out,t,amp,attack,duration), freq, q));
    n.start(t, random(0, white.duration));
    n.stop(t + duration);
  }
  function partial(out, t, freq, amp, duration, downward = .99) {
    const osc = ac.createOscillator();
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * downward, t + duration * .4);
    osc.connect(envelope(out, t, amp, .002, duration));
    osc.start(t);
    osc.stop(t + duration);
  }

  function bird() {
    if (!enabled || paused || room > 3) return;
    const out = pan(beds[0], random(-.83, .83));
    const f = random(2030, 3340);
    let t = ac.currentTime + .02;
    const count = Math.floor(random(2, 5));
    for (let i = 0; i < count; ++i) {
      const d = random(.076, .161);
      const osc = ac.createOscillator();
      const pitch = f * random(.83, 1.06);
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * random(1.1, 1.38), t + d*.38);
      osc.frequency.exponentialRampToValueAtTime(pitch * random(.76, 1), t + d);
      osc.connect(envelope(out, t, random(.16, .28), d*.33, d));
      osc.start(t);
      osc.stop(t + d);
      brush(out, t, pitch, 4, .19, d, d*.31);
      t += d + random(.018, .096);
    }
    nextBird = setTimeout(bird, random(7400, 17100));
  }

  // A soft, wide timber resonance with an inharmonic upper tap.
  function timber(t, freq, amp) {
    const f = freq * random(.96, 1.04);
    partial(master, t, f, amp, .25, .89);
    partial(master, t, f*1.68, amp*.57, .134, .96);
    partial(master, t, f*3.26, amp*.33, .094);
    brush(master, t, f*3.9, 1.6, amp*2.8, .11, .002);
    brush(master, t+.017, f*1.57, 1.2, amp, .28);
  }
  function fx(name) {
    if (!enabled || paused || !master) return;
    const t = ac.currentTime + .005;
    if (t - last[name] < (limits[name] || .045)) return;
    last[name] = t;
    switch (name) {
      case 'knock': timber(t, 352, .071); break;
      case 'answer': timber(t, 166, .128); break;
      case 'wood': timber(t, 220, .052); break;
      case 'step':
        step ^= 1;
        brush(master, t, random(650, 1130), .69, .115, .104);
        brush(master, t+.022, 2170, .82, .043, .117);
        partial(master, t+.007, step ? 228 : 199, .021, .092, .64);
        break;
      case 'land':
        timber(t, 161, .044);
        brush(master, t, 1120, .65, .12, .188);
        break;
      case 'jump':
        brush(master, t, 1470, .75, .084, .22, .021);
        brush(master, t+.025, 602, .66, .068, .21, .046);
        break;
      case 'climb':
        brush(master, t, random(490, 720), 1.8, .115, .172, .026);
        brush(master, t+.014, 2360, 1.2, .054, .136, .01);
        break;
      case 'push':
        brush(master, t, 340, 2.1, .29, .45, .044);
        brush(master, t, 1070, 1.6, .07, .34, .07);
        break;
      case 'paper':
      case 'cloth': {
        const paper = name === 'paper';
        for (let i = 0; i < 6; ++i)
          brush(master, t + i*.044, random(780, 2370) * (paper ? 1.75 : .66),
            1.13, random(.048, .094), paper ? .135 : .315, paper ? .012 : .055);
        break;
      }
      case 'rice':
        for (let i = 0; i < 16; ++i) {
          const at = t + random(0, .29);
          brush(master, at, random(1800, 4300), 1, .086, .038, .001);
          partial(master, at, random(660, 1590), .012, .029);
        }
        break;
      case 'button':
        for (let i = 0; i < 3; ++i) {
          const at = t + [0,.081,.129][i], a = .045 * Math.pow(.56, i);
          partial(master, at, 839, a, .072);
          partial(master, at, 2183, a*.75, .082);
          brush(master, at, 2290, .86, a*2, .05);
        }
        break;
      case 'ring':
        // Alternating bells on a Bakelite telephone.
        for (let i = 0; i < 12; ++i) {
          const at = t + i*.052;
          const f = (i % 2 ? 954 : 1126) * random(.996, 1.004);
          partial(master, at, f, .031, .31, 1);
          partial(master, at, f*2.63, .014, .17, 1);
          partial(master, at, f*4.16, .006, .103, 1);
          brush(master, at, 1200, .75, .066, .04, .001);
        }
        break;
    }
  }

  function roomChange(index) {
    room = levels[index] ? index : 0;
    if (!beds) return;
    beds.forEach((node,i) => fade(node, levels[room][i], .53));
    clearTimeout(nextBird);
    if (enabled && !paused && room < 4) nextBird = setTimeout(bird, random(2800, 8400));
  }
  function sync() {
    if (!master) return;
    clearTimeout(sleepTimer);
    clearTimeout(nextBird);
    if (enabled && !paused) {
      if (ac.state !== 'running') ac.resume().catch(() => {});
      fade(master, .78, .085);
      if (room < 4) nextBird = setTimeout(bird, random(2200, 6900));
    } else {
      fade(master, 0, .02);
      sleepTimer = setTimeout(() => {
        if (!enabled || paused) ac.suspend().catch(() => {});
      }, 700);
    }
  }
  window.ameiSound = {
    enable(on) {
      enabled = !!on;
      if (enabled && !ac) {
        try { init(); } catch (_) { master = null; }
      }
      sync();
    },
    room: roomChange,
    suspend(on) { paused = !!on; sync(); },
    fx
  };
})();
