// A small physics world. Every event that gets hit becomes a body with mass (from its size), speed and spin; it flies
// under gravity, lands on its own slot, and is pulled back to rest. Debris falls and bounces in the same world.
// Units: pixels, seconds, radians. A push of 100 moves an average event at 100 px/s.
const World = (() => {
  const GRAVITY = 1800, STEP = 1 / 240, TAU = Math.PI * 2;
  let bodies = new Map(), bits = [], later = [], left = 0;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));

  // `show(x, y, angle, squash)` moves the real thing, `land(speed)` tells when it hits the ground, `end()` lets go of it once it's still.
  function body(key, w, h, show = () => {}, end = () => {}, land = () => {}) {
    if (!bodies.has(key)) { const mass = clamp((w * h) / (170 * 110), 0.4, 3.2); bodies.set(key, { mass, spin: (mass * (w * w + h * h)) / 3, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, s: 0, vs: 0, show, end, land }); }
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
    if (air && b.y >= -0.5 && b.vy > 60) { // touchdown: it flattens, and bounces if it came down hard
      const speed = b.vy; b.vs += Math.min(speed / 130, 5.5); if (speed > 170) { b.y = -0.5; b.vy = -0.3 * speed; b.vx *= 0.75; b.va *= 0.7; } b.land(speed);
    }
    const stretch = air ? -Math.min(Math.abs(b.vy) / 14000, 0.05) : 0; b.vs += (-900 * (b.s - stretch) - 20 * b.vs) * dt; b.s += b.vs * dt; // long in flight, flat on landing
  }
  const still = (b) => Math.abs(b.x) < 0.2 && Math.abs(b.y) < 0.4 && Math.abs(b.vx) < 5 && Math.abs(b.vy) < 12 && Math.abs(b.a) < 0.003 && Math.abs(b.va) < 0.05 && Math.abs(b.s) < 0.003;
  function fly(p, dt) {
    if (p.shape === 'paper' && p.vy) p.vx += Math.cos(p.age * p.sway + p.turn) * 420 * dt; // paper flutters from side to side as it falls
    p.age += dt; p.vy += GRAVITY * p.weight * dt; const slow = Math.exp(-p.drag * dt); p.vx *= slow; p.vy *= slow;
    p.x += p.vx * dt; p.y += p.vy * dt; p.turn += p.vturn * dt;
    if (p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy = p.vy > 60 ? -p.vy * p.bounce : 0; p.vx *= p.vy ? 0.7 : Math.exp(-9 * dt); p.vturn = p.shape === 'paper' ? 0 : (p.vx / Math.max(p.size, 2)) * 0.7; } // loses speed, then rolls to a stop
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
    for (const [key, b] of bodies) if (still(b)) { b.end(); bodies.delete(key); } else b.show(b.x, b.y, b.a, b.s);
  }
  // How hard a blast pushes at a distance, from 1 down to 0.
  const falloff = (distance, reach) => { const k = 1 / (1 + (distance / reach) ** 2); return k < 0.05 ? 0 : k; };
  // The launch speed that takes something from one point to another in `time` seconds, under gravity.
  const throwTo = (from, to, time) => [(to[0] - from[0]) / time, (to[1] - from[1]) / time - (GRAVITY * time) / 2];
  const fallTime = (height) => Math.sqrt((2 * Math.max(height, 1)) / GRAVITY);

  // One soft round cloud per color, drawn once and then stamped; lighter towards the top left, where the light is.
  const clouds = new Map();
  function cloud(color) {
    if (!clouds.has(color)) {
      const c = new OffscreenCanvas(96, 96), k = c.getContext('2d'), soft = k.createRadialGradient(48, 48, 0, 48, 48, 48), light = k.createRadialGradient(36, 32, 0, 36, 32, 40);
      for (const [at, a] of [[0, 1], [0.45, 0.85], [0.75, 0.35], [1, 0]]) soft.addColorStop(at, `rgb(0 0 0 / ${a})`);
      light.addColorStop(0, 'rgb(255 255 255 / 0.35)'); light.addColorStop(1, 'rgb(255 255 255 / 0)');
      k.fillStyle = color; k.fillRect(0, 0, 96, 96); k.fillStyle = light; k.fillRect(0, 0, 96, 96); k.globalCompositeOperation = 'destination-in'; k.fillStyle = soft; k.fillRect(0, 0, 96, 96); clouds.set(color, c);
    }
    return clouds.get(color);
  }
  // Smoke is drawn first, behind everything else: it grows quickly, slows down in the air, drifts up and thins out.
  function smoke(g) {
    for (const p of bits) {
      if (p.shape !== 'smoke') continue; const q = p.age / p.life, r = p.size * (0.6 + 1.2 * (1 - Math.exp(-3.2 * p.age))), x = p.x + Math.sin(p.age * 2.1 + p.turn) * 5 * q;
      g.globalAlpha = p.alpha * Math.min(1, p.age * 25) * (1 - q) ** 1.3; g.drawImage(cloud(p.color), x - r, p.y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  }
  function draw(g) {
    for (const p of bits) {
      if (p.shape === 'smoke') continue;
      g.save(); g.globalAlpha = Math.min(1, ((p.life - p.age) / p.life) * 3); g.translate(p.x, p.y); g.fillStyle = p.color;
      if (p.shape === 'spark') { g.strokeStyle = p.color; g.lineWidth = p.size; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-p.vx * 0.018, -p.vy * 0.018); g.stroke(); } // streaks along its path
      else if (p.shape === 'drop') { if (p.vy) { g.rotate(Math.atan2(p.vy, p.vx) - Math.PI / 2); g.scale(1, 1 + Math.min(Math.hypot(p.vx, p.vy) / 700, 0.9)); } else g.scale(1.9, 0.35); g.beginPath(); g.arc(0, 0, p.size, 0, TAU); g.fill(); g.strokeStyle = p.line ?? '#2f7fae'; g.lineWidth = 0.7; g.stroke(); } // long as it falls, flat once it's down
      else if (p.shape === 'shell') { g.rotate(p.turn); g.fillRect(-3.5, -1.5, 7, 3); }
      else if (p.shape === 'paper') { if (p.vy) { g.rotate(p.turn); g.scale(1, Math.cos(p.age * p.sway * 1.7 + p.size)); } else g.scale(1, 0.4); g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); } // lies flat once it's down
      else { g.rotate(p.turn); g.beginPath(); for (const [x, y] of p.edge) g.lineTo(x * p.size, y * p.size); g.closePath(); g.fill(); g.strokeStyle = 'rgb(0 0 0 / 0.35)'; g.lineWidth = 0.8; g.stroke(); }
      g.restore();
    }
  }
  const jagged = () => Array.from({ length: 5 }, (_, i) => { const a = ((i + Math.random() * 0.6) / 5) * TAU, r = 0.7 + Math.random() * 0.6; return [Math.cos(a) * r, Math.sin(a) * r * 0.75]; });
  const add = (p) => { if (bits.length < 500) bits.push({ age: 0, life: 0.8, weight: 0.6, drag: 1.5, floor: Infinity, turn: Math.random() * TAU, vturn: (Math.random() - 0.5) * 24, size: 2, shape: 'spark', bounce: 0.25 + Math.random() * 0.25, alpha: 0.5, ...p, edge: p.shape === 'chunk' ? jagged() : null }); };
  return {
    GRAVITY, body, push, step, smoke, draw, add, falloff, throwTo, fallTime,
    after: (wait, run) => { later.push({ wait, run }); },
    degrees: (key) => ((bodies.get(key)?.a ?? 0) * 360) / TAU,
    get moving() { return bodies.size + bits.length + later.length > 0; },
    clear() { for (const b of bodies.values()) b.end(); bodies.clear(); bits = []; later = []; left = 0; },
  };
})();
if (typeof module !== 'undefined') module.exports = { World };
