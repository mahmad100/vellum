const test = require('node:test');
const assert = require('node:assert');
const { Motion } = require('../motion.js');

const foot = ([a, b]) => [(Math.sin(a) + Math.sin(b)) * Motion.BONE * Motion.SCALE, (Math.cos(a) + Math.cos(b)) * Motion.BONE * Motion.SCALE];

test('a foot on the ground stays where it is, walking or running', () => {
  for (const step of [34, 42, 60, 95, 112]) {
    let worst = 0, grounded = 0;
    for (let x = 0; x < step * 6; x += 0.5) {
      const [a, b] = [x, x + 0.5].map((d) => Motion.gait(d / (2 * step), step)); if (a.lift || b.lift) continue;
      for (const l of ['legF', 'legB']) {
        const [f, g] = [foot(a.pose[l]), foot(b.pose[l])], ground = Math.max(foot(a.pose.legF)[1], foot(a.pose.legB)[1]);
        if (ground - f[1] < 0.01 && g[1] > ground - 0.01) { grounded++; worst = Math.max(worst, Math.abs(0.5 + g[0] - f[0])); }
      }
    }
    assert.ok(grounded > 50, `step ${step}: ${grounded}`); assert.ok(worst < 0.02, `step ${step} slips ${worst}`);
  }
});
test('knees bend forward and long steps leave the ground', () => {
  for (let c = 0; c < 1; c += 0.02) for (const step of [34, 95]) { const { pose } = Motion.gait(c, step); assert.ok(pose.legF[0] >= pose.legF[1] && pose.legB[0] >= pose.legB[1]); }
  const high = (step) => Math.max(...Array.from({ length: 100 }, (_, i) => Motion.gait(i / 100, step).lift));
  assert.equal(high(34), 0); assert.ok(high(95) > 5);
});
test('the pose never jumps', () => {
  for (const step of [34, 60, 95]) for (let c = 0; c < 1; c += 0.002) { const a = Motion.gait(c, step).pose, b = Motion.gait(c + 0.002, step).pose; for (const l of ['armF', 'armB', 'legF', 'legB']) for (const i of [0, 1]) assert.ok(Math.abs(a[l][i] - b[l][i]) < 0.09, `${step} ${l}${i} at ${c}`); }
});
test('he starts and stops at rest and covers the whole way', () => {
  for (const ms of [250, 900, 4000]) {
    assert.deepEqual(Motion.travel(0, ms).slice(0, 2), [0, 0]); assert.deepEqual(Motion.travel(1, ms).slice(0, 2), [1, 0]);
    let last = 0; for (let p = 0; p <= 1; p += 0.01) { const [at] = Motion.travel(p, ms); assert.ok(at >= last && at - last < 0.02); last = at; }
  }
});
