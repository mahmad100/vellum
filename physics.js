// A small physics world. Every event that gets hit becomes a body with mass (from its size), speed and spin; it flies
// under gravity, lands on its own slot, and is pulled back to rest. Debris falls and bounces in the same world.
// Units: pixels, seconds, radians. A push of 100 moves an average event at 100 px/s.
const World = (() => {
  const GRAVITY = 1800, STEP = 1 / 240, TAU = Math.PI * 2;
  let bodies = new Map(), bits = [], later = [], left = 0;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));

  // `show(x, y, angle)` moves the real thing, `end()` lets go of it once it's still.
  function body(key, w, h, show = () => {}, end = () => {}) {
    if (!bodies.has(key)) { const mass = clamp((w * h) / (170 * 110), 0.4, 3.2); bodies.set(key, { mass, spin: (mass * (w * w + h * h)) / 3, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, show, end }); }
    return bodies.get(key);
  }
  // An impulse at an offset from the middle: off-center hits also spin it. Returns the change in spin.
  function push(b, dx, dy, jx, jy) {
    b.vx = clamp(b.vx + jx / b.mass, -900, 900); b.vy = clamp(b.vy + jy / b.mass, -900, 900); // at most 225 px up, so it stays in view
    const turn = (dx * jy - dy * jx) / b.spin; b.va = clamp(b.va + turn, -6, 6);
    return turn;
  }
  function move(b, dt) {
    const air = b.y < -0.5;
    b.vx += (-(air ? 60 : 220) * b.x - (air ? 2 : 13) * b.vx) * dt;
    b.vy += (b.y < 0 ? GRAVITY : -1400 * b.y - 24 * b.vy) * dt; // free fall, then a springy landing
    b.va += (-(air ? 60 : 260) * b.a - (air ? 1.5 : 9) * b.va) * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
  }
  const still = (b) => Math.abs(b.x) < 0.2 && Math.abs(b.y) < 0.4 && Math.abs(b.vx) < 5 && Math.abs(b.vy) < 12 && Math.abs(b.a) < 0.003 && Math.abs(b.va) < 0.05;
  function fly(p, dt) {
    p.age += dt; p.vy += GRAVITY * p.weight * dt; const slow = Math.exp(-p.drag * dt); p.vx *= slow; p.vy *= slow;
    p.x += p.vx * dt; p.y += p.vy * dt; p.turn += p.vturn * dt;
    if (p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy *= -0.42; p.vx *= 0.6; p.vturn *= 0.5; }
  }
  function step(dt) {
    left = Math.min(left + dt, 0.1);
    while (left >= STEP) {
      left -= STEP;
      for (const l of later) l.wait -= STEP;
      const due = later.filter((l) => l.wait <= 0); if (due.length) { later = later.filter((l) => l.wait > 0); due.forEach((l) => l.run()); }
      for (const b of bodies.values()) move(b, STEP);
      for (const p of bits) fly(p, STEP);
    }
    bits = bits.filter((p) => p.age < p.life);
    for (const [key, b] of bodies) if (still(b)) { b.end(); bodies.delete(key); } else b.show(b.x, b.y, b.a);
  }
  // How hard a blast pushes at a distance, from 1 down to 0.
  const falloff = (distance, reach) => { const k = 1 / (1 + (distance / reach) ** 2); return k < 0.05 ? 0 : k; };
  // The launch speed that takes something from one point to another in `time` seconds, under gravity.
  const throwTo = (from, to, time) => [(to[0] - from[0]) / time, (to[1] - from[1]) / time - (GRAVITY * time) / 2];
  const fallTime = (height) => Math.sqrt((2 * Math.max(height, 1)) / GRAVITY);

  function draw(g) {
    for (const p of bits) {
      g.save(); g.globalAlpha = Math.min(1, ((p.life - p.age) / p.life) * 3); g.translate(p.x, p.y); g.fillStyle = p.color;
      if (p.shape === 'spark') { g.strokeStyle = p.color; g.lineWidth = p.size; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-p.vx * 0.018, -p.vy * 0.018); g.stroke(); } // streaks along its path
      else { g.rotate(p.turn); if (p.shape === 'shell') g.fillRect(-3.5, -1.5, 7, 3); else g.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2); }
      g.restore();
    }
  }
  const add = (p) => { if (bits.length < 500) bits.push({ age: 0, life: 0.8, weight: 0.6, drag: 1.5, floor: Infinity, turn: Math.random() * TAU, vturn: (Math.random() - 0.5) * 24, size: 2, shape: 'spark', ...p }); };
  return {
    GRAVITY, body, push, step, draw, add, falloff, throwTo, fallTime,
    after: (wait, run) => { later.push({ wait, run }); },
    degrees: (key) => ((bodies.get(key)?.a ?? 0) * 360) / TAU,
    get moving() { return bodies.size + bits.length + later.length > 0; },
    clear() { for (const b of bodies.values()) b.end(); bodies.clear(); bits = []; later = []; left = 0; },
  };
})();
if (typeof module !== 'undefined') module.exports = { World };
