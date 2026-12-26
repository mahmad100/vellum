const test = require('node:test');
const assert = require('node:assert');
const { World } = require('../physics.js');

// Runs one body until it is still and reports how far it went.
function run(w, h, hit, fps = 60) {
  World.clear(); const far = { up: 0, side: 0, turn: 0 }; let ended = false, time = 0;
  const b = World.body('a', w, h, (x, y, a) => { far.up = Math.max(far.up, -y); if (Math.abs(x) > Math.abs(far.side)) far.side = x; if (Math.abs(a) > Math.abs(far.turn)) far.turn = a; }, () => { ended = true; });
  World.push(b, ...hit);
  while (!ended && time < 8) { World.step(1 / fps); time += 1 / fps; }
  return { ...far, ended, time };
}

test('a hit event flies, lands and comes back to rest', () => {
  const r = run(170, 110, [0, 0, 200, -500]);
  assert.ok(r.up > 50 && r.up < 80, `up ${r.up}`); assert.ok(r.side > 5); assert.ok(r.ended && r.time < 3, `time ${r.time}`);
});
test('big events move less than small ones', () => {
  assert.ok(run(170, 40, [0, 0, 0, -400]).up > 2 * run(170, 220, [0, 0, 0, -400]).up);
});
test('off-center hits spin it the right way and centered ones do not', () => {
  assert.ok(run(170, 110, [-60, 0, 0, -400]).turn > 0.03); // lifted on the left: turns clockwise
  assert.ok(run(170, 110, [60, 0, 0, -400]).turn < -0.03);
  assert.equal(run(170, 110, [0, 0, 0, -400]).turn, 0);
});
test('it moves the same at any frame rate', () => {
  const a = run(170, 110, [40, 0, 300, -500], 120), b = run(170, 110, [40, 0, 300, -500], 30);
  assert.ok(Math.abs(a.up - b.up) < 3 && Math.abs(a.time - b.time) < 0.2);
});
test('throws land where they are aimed', () => {
  const [vx, vy] = World.throwTo([10, 500], [400, 200], 0.8);
  assert.ok(Math.abs(10 + vx * 0.8 - 400) < 1e-6 && Math.abs(500 + vy * 0.8 + (World.GRAVITY * 0.64) / 2 - 200) < 1e-6);
});
test('many hits at once cannot throw it out of view', () => {
  World.clear(); let up = 0; const b = World.body('a', 170, 110, (x, y) => { up = Math.max(up, -y); });
  for (let i = 0; i < 7; i++) World.push(b, 0, 0, 0, -500);
  for (let i = 0; i < 120; i++) World.step(1 / 60);
  assert.ok(up > 150 && up < 230, `up ${up}`);
});
test('a hard landing bounces, flattens and reports how hard it was; a soft one just settles', () => {
  const fall = (push) => { World.clear(); let lands = [], flat = 0, ended = false; const b = World.body('a', 170, 110, (x, y, a, s) => { flat = Math.max(flat, s); }, () => { ended = true; }, (v) => lands.push(v)); World.push(b, 0, 0, 0, push); for (let i = 0; i < 240 && !ended; i++) World.step(1 / 60); return { lands, flat, ended }; };
  const hard = fall(-700), soft = fall(-120);
  assert.ok(hard.lands.length >= 2 && hard.lands[1] < hard.lands[0] * 0.4, `${hard.lands}`); assert.ok(hard.flat > 0.03 && hard.flat < 0.2, `flat ${hard.flat}`);
  assert.equal(soft.lands.length, 1); assert.ok(hard.ended && soft.ended);
});
test('debris comes to rest on the floor', () => {
  World.clear(); World.add({ x: 0, y: 0, vx: 200, vy: -200, shape: 'chunk', weight: 1, drag: 0.5, life: 9, floor: 50 }); let last; const g = new Proxy({}, { get: (_, k) => (k === 'translate' ? (x, y) => { last = [x, y]; } : () => {}), set: () => true });
  for (let i = 0; i < 180; i++) World.step(1 / 60); World.draw(g); const at = last; for (let i = 0; i < 30; i++) World.step(1 / 60); World.draw(g);
  assert.ok(Math.abs(last[1] - 50) < 0.5 && Math.abs(last[0] - at[0]) < 1); World.clear();
});
