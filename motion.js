// How people move: pure numbers, no drawing. Feet are placed first and the knees follow, so a foot on the ground stays put.
const Motion = (() => {
  const TAU = Math.PI * 2, BONE = 15, SCALE = 1.2; // leg segment in drawing units, and the size he's drawn at
  const mix = (a, b, p) => a + (b - a) * p, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (p) => p * p * (3 - 2 * p);
  // Angles of a leg from the hip to a foot at (x, y), knee pointing forward.
  function leg(x, y) { const d = Math.min(Math.hypot(x, y), BONE * 2 - 0.05), base = Math.atan2(x, y), bend = Math.acos(d / (BONE * 2)); return [base + bend, base - bend]; }
  // Faster means longer steps, not just quicker ones. In px per step, at a speed in px per second.
  const stepAt = (speed) => clamp(speed * 0.15, 34, 112);
  // The pose at a point in the cycle (1 is two steps). Long steps become a run: both feet leave the ground, arms bend, he leans in.
  function gait(cycle, step = 42) {
    const run = smooth(clamp((step - 42) / 50, 0, 1)), planted = Math.min(0.58, 39 / (2 * step)), half = (planted * 2 * step) / SCALE / 2, hip = mix(25, 24, run);
    const foot = (at) => {
      const u = ((at % 1) + 1) % 1; if (u < planted) return [mix(half, -half, u / planted), 0]; // on the ground: straight back at walking speed
      const q = (u - planted) / (1 - planted); return [mix(-half, half, smooth(q)), Math.sin(q * Math.PI) ** 0.8 * mix(6, 13, run)];
    };
    const pose = (at) => { const [x, up] = foot(at); return leg(x, hip - up); }, swing = Math.cos(cycle * TAU - planted * Math.PI), elbow = mix(0.5, 1.6, run), arm = (s) => [s * mix(0.5, 0.95, run), s * mix(0.5, 0.8, run) + elbow];
    const air = 0.5 - planted, u = (((cycle % 0.5) + 0.5) % 0.5 - planted) / Math.max(air, 0.01); // after one foot leaves and before the other lands
    return { pose: { lean: mix(0.09, 0.3, run), armF: arm(-swing), armB: arm(swing), legF: pose(cycle), legB: pose(cycle + 0.5) }, lift: air > 0 && u > 0 ? 4 * u * (1 - u) * (1 + 7 * run) : 0, run };
  }
  // Speeds up, keeps going, brakes. p runs 0 to 1 over `ms`; gives the part of the way done and the speed, where 1 is the average.
  function travel(p, ms) {
    const a = Math.min(0.35, 240 / ms), b = Math.min(0.35, 200 / ms), top = 1 / (1 - (a + b) / 2);
    if (p < a) return [(top * p * p) / (2 * a), (top * p) / a, 1];
    if (p > 1 - b) { const q = 1 - p; return [1 - (top * q * q) / (2 * b), (top * q) / b, -1]; }
    return [top * (p - a / 2), top, 0];
  }
  return { leg, gait, stepAt, travel, SCALE, BONE };
})();
if (typeof module !== 'undefined') module.exports = { Motion };
