// One clock drives both views and the catch. All times are in seconds.
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const LEAD = 0.38, LAG = 0.40, BAND = 0.10;

  function ease(a, b, t) {
    const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  }
  function pulse(center, radius, t) {
    return 1 - ease(0, radius, Math.abs(t - center));
  }

  // Each knot is [time, remaining altitude, signed vertical velocity].
  // Hermite interpolation keeps velocity continuous, including the false stop.
  function path(end, knots, approachVelocity) {
    knots.push([end - LEAD, BAND, approachVelocity], [end, 0, 0]);
    return { end, knots };
  }
  const paths = {
    dumpling: path(4.4, [[0, 1, -0.035], [2.6, 0.69, -0.24]], -0.52),
    kitten: path(5.2, [[0, 1, -0.19], [2.8, 0.53, -0.13], [3.5, 0.45, -0.14]], -0.37),
    cloud: path(6.4, [[0, 1, -0.11], [1.5, 0.79, -0.16], [2.42, 0.70, -0.08],
      [3.7, 0.46, -0.155], [4.46, 0.395, -0.08]], -0.31),
    puppy: path(5.6, [[0, 1, -0.08], [2.13, 0.57, -0.31], [3.22, 0.18, 0], [4, 0.36, 0]], -0.40),
    starship: path(5, [[0, 1, -0.08], [2.42, 0.50, -0.512], [3.30, 0.257, -0.025],
      [3.77, 0.25, -0.02]], -0.344)
  };

  function altitude({ end, knots }, t) {
    if (t > end) {
      // A little hang time, then drift past the arms into the lap.
      const exit = end + LAG;
      if (t > exit) return Math.max(-1, -BAND - 2 * BAND / LAG * (t - exit));
      return -BAND * ((t - end) / (exit - end)) ** 2;
    }
    let i = 1;
    while (t > knots[i][0]) i++;
    const [a, from, va] = knots[i - 1], [b, to, vb] = knots[i];
    const span = b - a, u = (t - a) / span;
    return from * (1 - u) ** 2 * (1 + 2 * u) + to * u * u * (3 - 2 * u)
      + span * u * (1 - u) * ((1 - u) * va - u * vb);
  }

  function sample(id, elapsed) {
    const t = Math.max(0, elapsed);
    const z = altitude(paths[id], t);
    let x = 0, y = 0, angle = 0, stretch = 1, cue = 0;
    switch (id) {
      case 'dumpling': {
        // A heavy drop and a puff of steam at the sudden brake.
        cue = pulse(4.08, 0.36, t);
        stretch += 0.118 * ease(1.8, 4, t) * (1 - ease(4, 4.26, t)) - 0.056 * pulse(4.25, 0.15, t);
        break;
      }
      case 'kitten': {
        const glide = ease(-0.9, 3.45, t), flip = ease(3.46, 4.80, t);
        x = (-0.33 + 0.46 * glide) * (1 - flip);
        y = 0.026 * Math.sin(glide * TAU) - 0.048 * Math.sin(Math.PI * flip);
        angle = (0.31 - 0.55 * glide) * (1 - flip) + TAU * flip;
        cue = pulse(4.13, 0.67, t);
        stretch += 0.063 * cue;
        break;
      }
      case 'cloud': {
        const wind = TAU * t / 3.55 + 0.34, fade = 1 - ease(4.25, 6.02, t);
        x = 0.158 * Math.sin(wind) * fade;
        y = 0.018 * Math.cos(2 * wind) * fade;
        angle = -0.135 * Math.cos(wind) * fade;
        stretch += 0.021 * Math.sin(2 * wind) * fade;
        cue = pulse(1.69, 0.68, t) + pulse(3.39, 0.72, t);
        break;
      }
      case 'puppy': {
        const fade = 1 - ease(4.28, 5.22, t);
        x = (0.064 * Math.cos(3.5 * t) + 0.016 * Math.sin(11 * t)) * fade;
        y = 0.012 * Math.sin(8 * t) * fade;
        angle = (0.17 * Math.sin(9 * t) - 0.08 * Math.cos(4 * t)) * fade;
        cue = pulse(3.22, 0.39, t);
        stretch += 0.038 * Math.cos(12 * t) * fade - 0.096 * cue + 0.06 * pulse(4.92, 0.4, t);
        break;
      }
      case 'starship': {
        // Come in tail-first, trim sideways during the burn, then settle upright.
        const steer = ease(0.8, 3.18, t), settle = ease(3.18, 4.60, t);
        x = (0.133 - 0.175 * steer) * (1 - settle);
        angle = (0.165 - 0.275 * ease(2.32, 3.02, t)) * (1 - settle);
        y = -0.012 * pulse(3.54, 0.54, t);
        cue = pulse(2.88, 0.51, t) + 0.62 * pulse(4.70, 0.30, t);
        stretch += 0.054 * pulse(2.42, 0.84, t) - 0.036 * pulse(3.2, 0.31, t);
        break;
      }
    }
    return { x, y, z, angle, stretch, cue };
  }

  function duration(id) { return paths[id].end; }
  function judge(id, elapsed) {
    const end = duration(id);
    if (elapsed < end - 0.72) return 'early';
    if (elapsed > end + 0.74) return 'late';
    if (elapsed < end - LEAD || elapsed > end + LAG) return 'wobble';
    return 'grace';
  }

  // Seconds after input. Both the landing sound and the compression
  // start at contact, after the paws have swept in from their open pose.
  function impactAt(result) {
    if (result === 'early') return .238;
    if (result === 'late') return .085;
    return .25;
  }

  globalThis.Flight = Object.freeze({ duration, sample, judge, impactAt });
})();
