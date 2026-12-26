// Drawing helpers shared by the Foreman (buddy.js) and the marks he leaves behind (marks.js).
// g is always the 2D canvas context to draw on.
const Draw = (() => {
  const TAU = Math.PI * 2, INK = '#1d1a18';
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const mix = (a, b, p) => a + (b - a) * p;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (p) => p * p * (3 - 2 * p);                       // slow, fast, slow
  const spring = (p) => 1 - Math.cos(p * 7) * Math.exp(-p * 5);  // overshoots, then settles

  // Angles: 0 points down, positive swings forward. Each limb is [upper, lower].
  const STAND = { lean: 0, armF: [0.25, 0.5], armB: [-0.3, -0.1], legF: [0.14, 0.06], legB: [-0.16, -0.1] };
  const walkPose = (t) => {
    const s = Math.sin(t), c = Math.cos(t);
    return { lean: 0.13, armF: [-s * 0.7, -s * 0.7 + 0.6], armB: [s * 0.7, s * 0.7 + 0.6], legF: [s * 0.62, s * 0.5 - Math.max(0, -c) * 0.9], legB: [-s * 0.62, -s * 0.5 - Math.max(0, c) * 0.9] };
  };
  // Moves pose a towards pose b, so changes flow instead of jumping.
  function blend(a, b, k) {
    const limb = (n) => [mix(a[n][0], b[n][0], k), mix(a[n][1], b[n][1], k)];
    return { lean: mix(a.lean, b.lean, k), armF: limb('armF'), armB: limb('armB'), legF: limb('legF'), legB: limb('legB') };
  }

  // Every joint is a spring: limbs swing past where they're going and settle, like real ones. `speed` keeps the momentum.
  function springPose(a, b, speed, dt, quick) {
    const stiff = quick ? 72 : 17, damp = quick ? 0.95 : 0.5, n = Math.max(1, Math.ceil(dt / 6)), h = dt / 1000 / n, out = { lean: 0 };
    const go = (key, from, to) => { let x = from, v = speed[key] ?? 0; for (let i = 0; i < n; i++) { v += (stiff * stiff * (to - x) - 2 * damp * stiff * v) * h; x += v * h; } speed[key] = v; return x; };
    out.lean = go('lean', a.lean, b.lean); for (const limb of ['armF', 'armB', 'legF', 'legB']) out[limb] = [go(limb + 0, a[limb][0], b[limb][0]), go(limb + 1, a[limb][1], b[limb][1])];
    return out;
  }

  // A light halo under dark strokes keeps things readable on every theme.
  function stroke(g, path, width = 2.6, color = INK) {
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = 'rgb(255 255 255 / 0.85)'; g.lineWidth = width + 3; g.stroke(path);
    g.strokeStyle = color; g.lineWidth = width; g.stroke(path);
  }
  const joint = ([x, y], angle, length) => [x + Math.sin(angle) * length, y + Math.cos(angle) * length];

  // Draws a figure standing at (x, y) and returns where its front hand is on screen.
  // ---------- Faces ----------
  // brow: 1 is a scowl, -1 is worried. lift: raised eyebrows. smile: -1 to 1. red, blush and sweat: 0 to 1.
  const FACES = Object.fromEntries(Object.entries({
    stern: { brow: 1, smile: -0.8 }, calm: { brow: 0, lift: 0.4, smile: 0.1 }, joy: { lift: 1, smile: 1, blush: 0.3, eyes: 'happy' }, smug: { brow: 0.5, lift: 0.5, smile: 0.9, eyes: 'half' },
    wink: { lift: 0.8, smile: 1, blush: 0.6, eyes: 'wink' }, love: { brow: -0.5, lift: 0.8, smile: 0.8, blush: 1, eyes: 'heart' }, hot: { brow: -0.8, lift: 0.8, smile: 0.4, blush: 1, sweat: 1, eyes: 'heart' },
    scared: { brow: -1, lift: 1, smile: -1, sweat: 1, eyes: 'wide' }, shocked: { brow: -0.3, lift: 1.7, smile: -0.4, eyes: 'wide' }, furious: { brow: 1.5, smile: -1, red: 1, eyes: 'wide' },
    tired: { brow: -0.7, smile: -0.7, eyes: 'half' }, out: { brow: -0.6, smile: -0.9, eyes: 'cross' },
  }).map(([name, f]) => [name, { brow: 0, lift: 0, smile: 0, red: 0, blush: 0, sweat: 0, eyes: 'dot', ...f }]));
  // Slides from one face to another; the eyes switch at once, like a blink.
  const blendFace = (a, b, k) => Object.fromEntries(Object.keys(b).map((key) => [key, key === 'eyes' ? b.eyes : mix(a[key], b[key], k)]));
  const HEART = new Path2D('M0 8C-14-2-7-11 0-4 7-11 14-2 0 8z');
  // A head 8 px in radius around (0, 0), facing right. gaze moves the pupils, talk opens the mouth, mouth is for whistling.
  function visage(g, f, { blink, mouth, talk, gaze }) {
    const skull = new Path2D(); skull.arc(0, 0, 8, 0, TAU); stroke(g, skull, 2); g.fillStyle = '#fffdf8'; g.fill(skull);
    if (f.red > 0.02) { g.fillStyle = `rgb(235 50 35 / ${f.red * 0.5})`; g.fill(skull); }
    if (f.blush > 0.02) { g.fillStyle = `rgb(240 90 120 / ${f.blush * 0.55})`; for (const x of [-1.8, 6.6]) { g.beginPath(); g.ellipse(x, 2, 1.7, 1.1, 0, 0, TAU); g.fill(); } }
    g.lineCap = 'round'; g.strokeStyle = g.fillStyle = INK; g.lineWidth = 1.1;
    const y = -0.1; [0.8, 5.2].forEach((x, i) => {
      const closed = blink || (f.eyes === 'wink' && i === 1), arc = (up) => { g.beginPath(); g.moveTo(x - 1.5, y + up * 0.5); g.quadraticCurveTo(x, y - up * 1.4, x + 1.5, y + up * 0.5); g.stroke(); };
      if (f.eyes === 'cross') { g.beginPath(); g.moveTo(x - 1.3, y - 1.3); g.lineTo(x + 1.3, y + 1.3); g.moveTo(x + 1.3, y - 1.3); g.lineTo(x - 1.3, y + 1.3); g.stroke(); }
      else if (closed) arc(f.eyes === 'wink' ? 1 : -0.3);
      else if (f.eyes === 'happy') arc(1);
      else if (f.eyes === 'heart') { g.save(); g.translate(x, y + 0.3); g.scale(0.23, 0.23); g.fillStyle = '#e8294f'; g.fill(HEART); g.restore(); }
      else if (f.eyes === 'wide') { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 2.1, 0, TAU); g.fill(); g.lineWidth = 0.8; g.stroke(); g.lineWidth = 1.1; g.fillStyle = INK; g.beginPath(); g.arc(x + gaze * 0.9, y, 0.85, 0, TAU); g.fill(); }
      else { const low = f.eyes === 'half'; g.beginPath(); g.ellipse(x + gaze * 0.7, y + (low ? 0.4 : 0), 1.15, low ? 0.8 : 1.3, 0, 0, TAU); g.fill(); if (low) { g.beginPath(); g.moveTo(x - 1.7, y - 0.5); g.lineTo(x + 1.7, y - 0.5); g.stroke(); } }
    });
    g.lineWidth = 1.4; const top = -3 - f.lift * 1.1; g.beginPath();
    for (const [outer, inner] of [[-1.2, 2.2], [7.2, 3.9]]) { g.moveTo(outer, top - f.brow * 0.7); g.lineTo(inner, top + f.brow * 0.9); } g.stroke();
    if (mouth !== null) { // whistling: puckered lips around a hole that grows and shrinks
      const r = 0.7 + mouth * 2.5; g.beginPath(); g.ellipse(4, 4.1, r * 0.9, r, 0, 0, TAU); g.fillStyle = '#3a1512'; g.fill(); g.lineWidth = 1.3; g.strokeStyle = '#b5574a'; g.stroke();
    } else {
      if (talk > 0.05) { g.save(); g.clip(skull); g.beginPath(); g.ellipse(3, 4.7, 1.7 + talk * 0.7, 0.4 + talk * 2.1, 0, 0, TAU); g.fillStyle = '#4a1512'; g.fill(); g.beginPath(); g.ellipse(3, 5.4 + talk, 1.2, talk * 0.9, 0, 0, TAU); g.fillStyle = '#e0605c'; g.fill(); g.restore(); }
      const s = (f.smile + 1) / 2, up = talk * 0.7; g.lineWidth = 1.7; g.strokeStyle = INK; g.beginPath(); g.moveTo(-1, mix(4.6, 1.9, s) - up); g.quadraticCurveTo(3, mix(1, 5.2, s) - up, 7, mix(4.6, 1.9, s) - up); g.stroke(); // moustache
    }
    if (f.sweat > 0.05) { const p = (performance.now() / 900) % 1; g.globalAlpha *= f.sweat * Math.sin(p * Math.PI); g.fillStyle = '#5db4e8'; g.beginPath(); g.ellipse(-5.4, -3 + p * 7, 1.1, 1.7, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  }
  // The face an event makes while it talks.
  function mug(g, size, feel, talk) {
    const f = FACES[feel]; g.save(); g.scale(size, size); g.lineCap = 'round'; g.strokeStyle = INK;
    for (const side of [-1, 1]) {
      g.fillStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(side * 8, -6, 6, f.eyes === 'wide' ? 7.5 : 6, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(side * 7, -5, 2.4, 0, TAU); g.fill();
      g.lineWidth = 2.6; g.beginPath(); g.moveTo(side * 13, -17 - f.lift * 2 - f.brow * 2.5); g.lineTo(side * 4, -17 - f.lift * 2 + f.brow * 2.5); g.strokeStyle = '#fff'; g.lineWidth = 4.6; g.stroke(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();
    }
    g.fillStyle = '#4a1512'; g.lineWidth = 1.8; g.beginPath();
    if (f.smile > 0) { g.moveTo(-9, 6); g.quadraticCurveTo(0, 9 + talk * 3, 9, 6); g.quadraticCurveTo(0, 14 + talk * 9, -9, 6); } else g.ellipse(0, 9, 5 + talk * 3, 1.5 + talk * 6, 0, 0, TAU);
    g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
    if (f.sweat) for (const side of [-1, 1]) for (const lag of [0, 0.5]) { const p = (performance.now() / 700 + lag + (side > 0 ? 0.25 : 0)) % 1; g.globalAlpha = 1 - p * p; g.fillStyle = '#6cc3f2'; g.strokeStyle = '#fff'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(side * (11 + p * 7), -1 + p * p * 26, 2, 3, 0, 0, TAU); g.fill(); g.stroke(); } // tears
    g.restore();
  }

  // Which look to draw: 'toon' (cowboy.js) or 'stick' (below).
  let style = 'toon';
  const figure = (g, how) => (style === 'toon' && typeof Toon !== 'undefined' ? Toon.figure(g, how) : stick(g, how));
  function stick(g, { x, y, dir = 1, size = 1.2, pose = STAND, hat = '#7a4a2c', face = FACES.stern, blink = false, rot = 0, tip = 0, mouth = null, talk = 0, gaze = 0 }) {
    const reach = ([a, b]) => Math.cos(a) * 15 + Math.cos(b) * 15;
    const hip = [0, -Math.max(reach(pose.legF), reach(pose.legB), 3)];
    const neck = joint(hip, Math.PI - pose.lean, 25), shoulder = joint(hip, Math.PI - pose.lean, 21), head = joint(neck, Math.PI - pose.lean, 10);
    const body = new Path2D();
    const limb = (from, [a, b], length) => { const mid = joint(from, a, length), end = joint(mid, b, length); body.moveTo(...from); body.quadraticCurveTo(...mid, ...end); return end; };
    body.moveTo(...hip); body.lineTo(...neck);
    limb(hip, pose.legF, 15); limb(hip, pose.legB, 15); limb(shoulder, pose.armB, 11);
    const hand = limb(shoulder, pose.armF, 11);
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = 'rgb(0 0 0 / 0.13)'; if (!rot) { g.beginPath(); g.ellipse(0, 2, 15 * size, 3, 0, 0, TAU); g.fill(); }
    g.scale(dir * size, size);
    stroke(g, body, 2.8);
    g.save(); g.translate(...head); g.scale(1.25, 1.25); visage(g, face, { blink, mouth, talk, gaze });
    if (hat) {
      g.save(); g.translate(0, -7.6 - tip * 9); g.rotate(pose.lean - tip * 0.5);
      g.fillStyle = hat; g.strokeStyle = '#2a1710'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-7, -11, -2, -9); g.quadraticCurveTo(0, -7.5, 2, -9); g.quadraticCurveTo(7, -11, 6, 0); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-13, -2); g.quadraticCurveTo(0, 5, 13, -2); g.quadraticCurveTo(0, 1, -13, -2); g.fill(); g.stroke();
      g.restore();
    }
    g.restore(); g.restore();
    const hx = hand[0] * dir * size, hy = hand[1] * size;
    return [x + hx * Math.cos(rot) - hy * Math.sin(rot), y + hx * Math.sin(rot) + hy * Math.cos(rot)];
  }

  function bubble(g, text, x, y, hot = false, grow = 1) {
    g.save();
    g.font = `${hot ? 800 : 600} 13px system-ui, sans-serif`;
    const w = Math.min(g.measureText(text).width, 300) + 22;
    const left = clamp(x - w / 2, 8, Math.max(8, innerWidth - w - 8)), top = Math.max(8, y - 35), tail = clamp(x, left + 16, left + w - 16);
    g.translate(tail, top + 34); g.scale(grow, grow); g.translate(-tail, -top - 34);
    const shape = new Path2D(), right = left + w, bottom = top + 27, r = 11;
    shape.moveTo(left + r, top); shape.arcTo(right, top, right, bottom, r); shape.arcTo(right, bottom, left, bottom, r);
    shape.lineTo(tail + 6, bottom); shape.lineTo(tail, bottom + 8); shape.lineTo(tail - 6, bottom);
    shape.arcTo(left, bottom, left, top, r); shape.arcTo(left, top, right, top, r); shape.closePath();
    g.shadowColor = 'rgb(0 0 0 / 0.22)'; g.shadowBlur = 8; g.shadowOffsetY = 2; g.fillStyle = '#fffdf8'; g.fill(shape);
    g.shadowColor = 'transparent'; g.strokeStyle = INK; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke(shape);
    g.fillStyle = hot ? '#c4161c' : INK; g.textAlign = 'center'; g.fillText(text, left + w / 2, top + 18, 300);
    g.restore();
  }

  function shout(g, text, x, y, size, color, p) {
    const pop = p < 0.35 ? spring(p / 0.35) : 1;
    g.save(); g.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; g.translate(x, y - ease(p) * 10); g.rotate(-0.06); g.scale(pop, pop);
    g.font = `900 ${size}px Impact, "Arial Black", sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    g.strokeStyle = '#fff'; g.lineWidth = size / 5; g.strokeText(text, 0, 0);
    g.fillStyle = color; g.fillText(text, 0, 0); g.restore();
  }

  // near: draws only what is in front of the rider (his leg, the stirrup and the reins), so he sits on it.
  function horse(g, x, y, t, near = false) {
    const bob = Math.sin(t) * 3, nod = Math.sin(t + 0.8) * 0.09, coat = '#a5602f', dark = '#7d431d', hair = '#33180b';
    const fill = (p, color, width = 1.4) => { g.fillStyle = color; g.fill(p); g.strokeStyle = INK; g.lineWidth = width; g.stroke(p); };
    g.save(); g.translate(x, y + bob); g.rotate(Math.cos(t) * 0.05); g.scale(1.3, 1.3); g.lineCap = g.lineJoin = 'round';
    if (near) {
      const leg = new Path2D('M1-43Q9-39 7-30L5-22'); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(leg); g.strokeStyle = '#4a72b5'; g.lineWidth = 6.8; g.stroke(leg);
      fill(new Path2D('M1.500-25L8.500-24 8-19Q12-18 12.500-14.500L1-14.500z'), '#7a4622', 1.2);
      g.strokeStyle = '#2f1c10'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, -51); g.quadraticCurveTo(24, -38, 44, -52); g.stroke(); g.restore(); return;
    }
    const legs = [[-15, 0.9, true], [19, 3.4, true], [-20, 0, false], [14, 2.6, false]].map(([hx, phase, far]) => { const a = Math.sin(t + phase) * 0.75, knee = joint([hx, -24], a, 12), b = a - Math.max(0, Math.cos(t + phase)) * 0.9, foot = joint(knee, b, 11), p = new Path2D(); p.moveTo(hx, -27); p.lineTo(...knee); p.lineTo(...foot); return { p, foot, b, far }; });
    const swish = Math.sin(t * 0.9) * 5, tail = new Path2D(`M-26-37C-38-44 ${-46} ${-36 + swish} ${-52} ${-20 + swish} -44 ${-24 + swish}-38-24-25-30z`);
    const body = new Path2D('M-28-32C-29-44-14-43-2-41 8-40 14-44 20-46L28-30C24-18 8-21-4-20-18-19-27-21-28-32z');
    const M = new DOMMatrix().translate(20, -38).rotate((nod * 180) / Math.PI).translate(-20, 38), head = new Path2D(), mane = new Path2D(), ear = new Path2D();
    head.addPath(new Path2D('M12-41C18-52 24-64 34-66 40-67 44-62 48-57L54-51C56-46 52-43 47-44L38-49C35-44 32-36 27-28z'), M); mane.addPath(new Path2D('M36-68C26-70 14-58 8-41 14-43 17-44 19-48 21-50 23-53 24-57 28-58 32-62 36-68z'), M); ear.addPath(new Path2D('M31-64L32-73 37-66z'), M);
    g.strokeStyle = 'rgb(255 255 255 / 0.88)'; for (const { p } of legs) { g.lineWidth = 11; g.stroke(p); } g.lineWidth = 5; for (const p of [tail, body, head, mane, ear]) g.stroke(p);
    const leg = ({ p, foot, b, far }) => { g.strokeStyle = INK; g.lineWidth = 7.6; g.stroke(p); g.strokeStyle = far ? dark : coat; g.lineWidth = 5.4; g.stroke(p); g.save(); g.translate(...foot); g.rotate(-b); fill(new Path2D('M-3-1L3-1 4.500 4-3.500 4z'), '#2b1a12', 1); g.restore(); };
    legs.filter((l) => l.far).forEach(leg); fill(tail, hair); legs.filter((l) => !l.far).forEach(leg); fill(body, coat); fill(ear, coat); fill(head, coat); fill(mane, hair);
    g.save(); g.clip(body); g.fillStyle = 'rgb(0 0 0 / 0.15)'; g.beginPath(); g.ellipse(0, -18, 32, 7, 0, 0, TAU); g.fill(); g.restore();
    fill(new Path2D('M-13-42L13-43 11-29-11-28z'), '#c9412f', 1.2); g.strokeStyle = '#f4bd35'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-11.5, -31.5); g.lineTo(11.5, -32.5); g.stroke(); fill(new Path2D('M-11-41C-13-49-8-48-6-45L6-45C8-51 12-50 10-41z'), '#5b341a', 1.2); // blanket and saddle
    g.save(); g.transform(M.a, M.b, M.c, M.d, M.e, M.f); g.fillStyle = '#f0dcc4'; g.beginPath(); g.ellipse(51, -48, 4, 3.4, 0.7, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(52.4, -49.4, 0.9, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(39.5, -59, 2.9, 3.3, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(40.4, -58.6, 1.5, 0, TAU); g.fill();
    g.strokeStyle = '#2f1c10'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(46, -59.5); g.lineTo(44, -45.5); g.moveTo(45, -52); g.lineTo(33, -64); g.stroke(); g.lineWidth = 1.1; g.beginPath(); g.moveTo(48, -45.6); g.quadraticCurveTo(51, -45.4, 53.4, -46.6); g.stroke(); g.restore();
    g.restore();
  }

  function plane(g, x, y, size, now) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(now / 420) * 0.03); g.scale(size, size);
    g.fillStyle = '#5d6b3c'; g.strokeStyle = '#2c3419'; g.lineWidth = 2; g.lineJoin = 'round';
    const shape = (...p) => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); g.stroke(); };
    shape([-52, -4], [-66, -26], [-52, -26], [-36, -6]);
    g.beginPath(); g.ellipse(0, 0, 60, 12, 0, 0, TAU); g.fill(); g.stroke();
    shape([-14, 2], [-32, 26], [-14, 26], [16, 4]);
    g.fillStyle = '#bfe3f2'; g.beginPath(); g.ellipse(26, -8, 13, 6, 0, Math.PI, TAU); g.fill(); g.stroke();
    g.fillStyle = 'rgb(40 40 40 / 0.25)'; g.beginPath(); g.ellipse(62, 0, 2.5, 19, 0, 0, TAU); g.fill();
    g.restore();
  }

  function tree(g, x, y, grow, lean = 0) {
    g.save(); g.translate(x, y); g.rotate(lean); g.scale(grow, grow);
    const trunk = new Path2D('M-22 2C-13-4-12-14-12-30L-13-112 13-112 12-30C12-14 14-4 23 2 14-1 8 0 4 3 0-2-6-1-8 3-13 0-17 1-22 2z');
    stroke(g, trunk, 2, '#4a2a14'); g.fillStyle = '#8a5a33'; g.fill(trunk);
    g.strokeStyle = 'rgb(60 32 14 / 0.6)'; g.lineWidth = 1.5; g.stroke(new Path2D('M-5-20v-26M4-34v-30M-3-66v-22M5-84v-14'));
    const crown = new Path2D(); for (const [cx, cy, r] of [[-34, -128, 26], [34, -128, 26], [0, -122, 28], [-22, -156, 28], [23, -157, 28], [0, -178, 26]]) { crown.moveTo(cx + r, cy); crown.arc(cx, cy, r, 0, TAU); }
    stroke(g, crown, 3, '#234a1c'); g.fillStyle = '#4c8b3a'; g.fill(crown);
    g.fillStyle = 'rgb(160 210 110 / 0.35)'; for (const [cx, cy, r] of [[-26, -164, 13], [16, -170, 15], [-38, -134, 10]]) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }
    g.restore();
  }

  // Sits on the water at y, about 400 px long, facing right.
  function ship(g, x, y, now) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(now / 900) * 0.008); g.lineJoin = 'round'; g.strokeStyle = '#2b333d'; g.lineWidth = 2;
    const part = (path, color) => { const p = new Path2D(path); g.fillStyle = color; g.fill(p); g.stroke(p); };
    part('M-150-62h50v-22h-34v-18h-10v18h-6z', '#8794a3');            // aft deckhouse
    part('M8-62v-34h56v34zM18-96v-24h34v24zM30-120v-26h5v26z', '#97a4b3'); // bridge and mast
    g.fillStyle = '#ffe9a8'; for (const wx of [22, 32, 42]) g.fillRect(wx, -113, 6, 6);
    g.fillStyle = '#c8202a'; g.beginPath(); g.moveTo(35, -146); g.quadraticCurveTo(48, -150 + Math.sin(now / 160) * 3, 60, -143 + Math.sin(now / 160) * 3); g.lineTo(60, -132 + Math.sin(now / 160) * 3); g.quadraticCurveTo(48, -138, 35, -134); g.fill();
    part('M78-62v-12q0-9 10-9h22q10 0 10 9v12z', '#76838f'); g.save(); g.translate(112, -76); g.rotate(-0.42); part('M0-4h44v8H0z', '#5e6a76'); g.restore(); // turret
    part('M-200-62h412l-38 74h-344z', '#6f7d8c'); part('M-181-24h374l-18 36h-326z', '#a5342c');
    g.fillStyle = '#dfe6ee'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-130 + i * 40, -43, 4, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = '#fff'; g.font = '800 15px system-ui, sans-serif'; g.fillText('S.S. DEADLINE', 60, -30, 100);
    g.restore();
  }
  function waves(g, y, now) {
    for (const [offset, speed, color] of [[0, 1500, 'rgb(64 132 186 / 0.75)'], [10, -1100, 'rgb(36 98 155 / 0.85)']]) {
      g.fillStyle = color; g.beginPath(); g.moveTo(0, innerHeight);
      for (let x = 0; x <= innerWidth + 20; x += 20) g.lineTo(x, y + offset + Math.sin(x / 38 + (now / speed) * 4) * 4);
      g.lineTo(innerWidth, innerHeight); g.fill();
    }
  }
  function chopper(g, x, y, dir, tilt, now) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(dir * 1.15, 1.15); g.strokeStyle = '#1f2a1c'; g.lineWidth = 2; g.lineJoin = 'round';
    const part = (path, color) => { const p = new Path2D(path); g.fillStyle = color; g.fill(p); g.stroke(p); };
    part('M-22-6L-74-10-80-26-70-26-62-14-20-14z', '#566b45'); part('M-26 0C-26-16-12-20 6-20 28-20 40-8 40 2 40 12 28 16 6 16-12 16-26 12-26 0z', '#66804f'); part('M14-16C28-15 37-7 37 0H14z', '#bfe3f2'); part('M22 12h20v4H22z', '#3a3a40');
    g.stroke(new Path2D('M-8 16v9M18 16v9M-20 25h50M4-20v-9'));
    const spin = Math.abs(Math.cos(now / 28)); g.fillStyle = 'rgb(40 40 40 / 0.4)'; g.beginPath(); g.ellipse(4, -30, 18 + 46 * spin, 2.6, 0, 0, TAU); g.ellipse(-76, -20, 3 + 9 * spin, 9, 0, 0, TAU); g.fill();
    g.restore();
  }
  // Points up at angle 0.
  function missile(g, x, y, angle, now) {
    g.save(); g.translate(x, y); g.rotate(angle); g.strokeStyle = '#3a3a40'; g.lineWidth = 2; g.lineJoin = 'round';
    const f = 26 + Math.sin(now / 30) * 8; g.fillStyle = '#ff9b21'; g.beginPath(); g.moveTo(-7, 34); g.quadraticCurveTo(0, 34 + f * 2, 7, 34); g.fill(); g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(-4, 34); g.quadraticCurveTo(0, 34 + f, 4, 34); g.fill();
    const part = (path, color) => { const p = new Path2D(path); g.fillStyle = color; g.fill(p); g.stroke(p); };
    part('M-10 16l-10 18h10zM10 16l10 18H10z', '#c8202a'); part('M-10 34V-14C-10-30-3-38 0-42 3-38 10-30 10-14V34z', '#eceef0'); part('M-10-14C-10-30-3-38 0-42 3-38 10-30 10-14z', '#c8202a');
    g.fillStyle = '#26262b'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 6); g.arc(0, 6, 7, i * (TAU / 3) - 0.5, i * (TAU / 3) + 0.5); g.fill(); }
    g.restore();
  }
  // An open hand, fingers up, about 62 by 84 px at size 1, centered on (x, y).
  function palm(g, x, y, size, angle, color, outline = INK) {
    const fingers = new Path2D('M-19 6L-23-24M-7 0L-8-36M6 0L7-36M18 5L22-27M-16 22L-34 4'), pad = new Path2D('M-22 4Q0-12 22 4L20 26Q14 40 0 40-14 40-20 26z');
    g.save(); g.translate(x, y); g.rotate(angle); g.scale(size, size); g.lineCap = g.lineJoin = 'round';
    if (outline) { g.strokeStyle = outline; g.lineWidth = 15; g.stroke(fingers); g.lineWidth = 7; g.stroke(pad); }
    g.strokeStyle = g.fillStyle = color; g.lineWidth = 11; g.stroke(fingers); g.lineWidth = 3; g.stroke(pad); g.fill(pad);
    if (outline) { g.strokeStyle = 'rgb(120 60 40 / 0.4)'; g.lineWidth = 1.6; g.stroke(new Path2D('M-12 14Q0 6 14 12M-14 24Q-2 14 6 30')); }
    g.restore();
  }
  // A blade pointing along +x from its grip.
  function blade(g, x, y, angle, length, flip = 1) {
    g.save(); g.translate(x, y); g.rotate(angle); g.scale(1, flip); g.lineJoin = 'round'; const w = 2.5 + length / 28;
    const steel = new Path2D(`M8 ${-w}L${length - w * 2} ${-w}L${length} 0L${length - w * 2} ${w}L8 ${w}z`); stroke(g, steel, 1.4, '#4b5560'); g.fillStyle = '#dfe6ec'; g.fill(steel); g.fillStyle = '#aab6c1'; g.fillRect(8, 0, length - w * 2 - 8, w);
    g.fillStyle = '#c9982e'; g.strokeStyle = '#6b4a10'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(5, -w * 2.6, 4, w * 5.2, 2); g.fill(); g.stroke();
    g.fillStyle = '#5b321b'; g.beginPath(); g.roundRect(-9, -2.6, 14, 5.2, 2); g.fill(); g.stroke(); g.fillStyle = '#c9982e'; g.beginPath(); g.arc(-10, 0, 3.4, 0, TAU); g.fill(); g.stroke(); g.restore();
  }

  // Where the three riders sit in the car, from the back seat to the driver, and what they hide behind.
  const RIDERS = [{ x: -58, mask: 'bag' }, { x: -14, mask: 'ski' }, { x: 36, mask: 'bandana' }];
  // An open-top lowrider standing on (x, y), about 250 px long. aim is each rider's gun angle, or null when it's put away.
  // Returns the three muzzles.
  function lowrider(g, x, y, { dir = 1, spin = 0, hop = 0, tilt = 0, aim = [null, null, null], talk = [0, 0, 0], now = 0 }) {
    const muzzles = [];
    g.save(); g.translate(x, y); g.scale(dir, 1); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = 'rgb(0 0 0 / 0.2)'; g.beginPath(); g.ellipse(0, 1, 128, 6, 0, 0, TAU); g.fill();
    g.save(); g.translate(0, -hop); g.rotate(tilt);
    RIDERS.forEach(({ x: rx, mask }, i) => {
      const bob = Math.sin(now / 130 + i * 1.9) * 1.6, hy = -83 + bob, coat = ['#4d8a62', '#4a4a58', '#3a6fc0'][i], body = new Path2D(`M${rx - 11}-44L${rx - 10} ${hy + 19}Q${rx - 9} ${hy + 11} ${rx} ${hy + 10}Q${rx + 10} ${hy + 11} ${rx + 11} ${hy + 19}L${rx + 12}-44z`); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(body); g.fillStyle = coat; g.fill(body); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(body); g.strokeStyle = 'rgb(0 0 0 / 0.3)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(rx + 3, hy + 12); g.lineTo(rx + 3, -46); g.stroke(); // hoodies
      if (aim[i] !== null) {
        const hx = rx + 3 + Math.cos(aim[i]) * 25, gy = -66 + Math.sin(aim[i]) * 25, arm = new Path2D(); arm.moveTo(rx + 1, -65); arm.lineTo(hx, gy); stroke(g, arm, 8.4); g.strokeStyle = coat; g.lineWidth = 6; g.stroke(arm); g.fillStyle = '#26262b'; g.beginPath(); g.arc(hx, gy, 4, 0, TAU); g.fill();
        g.save(); g.translate(hx, gy); g.rotate(aim[i]); g.fillStyle = '#2b2b30'; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.roundRect(-3, -4, 23, 6, 1.5); g.roundRect(-1, -1, 5, 9, 1.5); g.roundRect(8, 1, 4, 8, 1); g.stroke(); g.fill(); g.restore();
        muzzles.push([x + (hx + Math.cos(aim[i]) * 23) * dir, y - hop + gy + Math.sin(aim[i]) * 23]);
      } else muzzles.push(null);
      const head = new Path2D(); head.arc(rx + 1, hy, 10, 0, TAU); g.strokeStyle = '#fff'; g.lineWidth = 4.5; g.stroke(head);
      const say = talk[i], scowl = aim[i] !== null, brows = (color) => { if (!scowl) return; g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); g.moveTo(rx - 1, hy - 7); g.lineTo(rx + 3.5, hy - 4.5); g.moveTo(rx + 10, hy - 7); g.lineTo(rx + 6, hy - 4.5); g.stroke(); }; // they mean business once the guns are out
      const eyes = (color, r) => { g.fillStyle = color; for (const ex of [2, 7]) { g.beginPath(); g.arc(rx + ex, hy - 1.5, r, 0, TAU); g.fill(); } };
      if (mask === 'ski') { g.fillStyle = '#1b1b1f'; g.fill(head); eyes('#fff', 2.6); eyes('#111', 1.1); g.fillStyle = '#4a1512'; g.strokeStyle = '#d9564a'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(rx + 4.5, hy + 5, 2.8, 0.3 + say * 2.6, 0, 0, TAU); g.fill(); g.stroke(); brows('#fff'); }
      if (mask === 'bandana') { g.fillStyle = '#ffe1c4'; g.fill(head); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(head); eyes(INK, 1.3); g.fillStyle = '#c8202a'; g.beginPath(); g.moveTo(rx - 9, hy + 1); g.lineTo(rx + 11, hy + 1); g.quadraticCurveTo(rx + 11 + say * 5, hy + 12, rx + 3 + say * 3, hy + 17 + say * 4); g.quadraticCurveTo(rx - 7, hy + 12, rx - 9, hy + 1); g.fill(); g.strokeStyle = '#7d1016'; g.lineWidth = 1; g.beginPath(); g.moveTo(rx, hy + 5); g.quadraticCurveTo(rx + 4, hy + 5 + say * 5, rx + 8, hy + 5); g.stroke(); brows(INK); g.fillStyle = '#23232a'; g.beginPath(); g.arc(rx + 1, hy - 3, 10.4, Math.PI, 0); g.fill(); g.fillRect(rx + 6, hy - 5, 12, 3); }
      if (mask === 'bag') { g.fillStyle = '#c89f6a'; g.strokeStyle = '#6b4a22'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(rx - 10, hy + 13); g.lineTo(rx - 9, hy - 13); for (let k = 0; k < 5; k++) g.lineTo(rx - 9 + (k + 1) * 4.2, hy - (k % 2 ? 13 : 16)); g.lineTo(rx + 13, hy + 13); g.closePath(); g.fill(); g.stroke(); eyes('#2a1c0c', 2.5); g.beginPath(); if (say > 0.05) { g.ellipse(rx + 4, hy + 7, 3, 0.6 + say * 3, 0, 0, TAU); g.fill(); } else { g.arc(rx + 4, hy + 7, 2.6, 0, Math.PI); g.stroke(); } brows('#2a1c0c'); }
    });
    const shape = (path, color) => { const p = new Path2D(path); g.fillStyle = color; g.fill(p); g.strokeStyle = '#2a1038'; g.lineWidth = 2; g.stroke(p); };
    shape('M52-50L68-74 73-74 64-50z', 'rgb(190 230 245 / 0.75)');
    shape('M-124-16C-126-34-124-46-116-49L-84-52-80-46H58L64-52 104-46C118-43 124-34 124-16z', '#7b3fa8');
    g.strokeStyle = '#ff9b21'; g.lineWidth = 3; g.stroke(new Path2D('M-112-34C-70-42-40-26 0-34S70-40 108-33')); // flame stripe
    g.fillStyle = '#d5dbe0'; g.fillRect(-126, -20, 252, 5); g.fillStyle = '#ffe9a0'; g.beginPath(); g.ellipse(117, -33, 5, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#e2371b'; g.fillRect(-122, -40, 5, 10);
    g.save(); g.translate(-18, -23); g.scale(dir, 1); g.fillStyle = '#fff'; g.font = '800 11px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('L8R G8R', 0, 0); g.restore();
    g.restore();
    for (const wx of [-80, 80]) { g.fillStyle = '#1b1b1f'; g.beginPath(); g.arc(wx, -15, 17, 0, TAU); g.fill(); g.fillStyle = '#e8edf1'; g.beginPath(); g.arc(wx, -15, 10, 0, TAU); g.fill(); g.strokeStyle = '#7d8790'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 5; k++) { const a = spin + (k * TAU) / 5; g.moveTo(wx, -15); g.lineTo(wx + Math.cos(a) * 9, -15 + Math.sin(a) * 9); } g.stroke(); }
    g.restore();
    return muzzles;
  }

  // A mushroom cloud over (x, y); p runs from 0 to 1.
  function mushroom(g, x, y, p) {
    const rise = 1 - (1 - Math.min(1, p * 1.7)) ** 3, heat = clamp(1 - p * 1.15, 0, 1), height = 250 * rise, spread = 0.45 + rise * 0.75;
    g.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1;
    const ball = (bx, by, r, shade) => { g.fillStyle = `rgb(${mix(96, 255, heat) - shade} ${mix(86, 158, heat) - shade * 1.5} ${mix(80, 40, heat) - shade * 0.6})`; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill(); };
    for (let i = 0; i < 9; i++) ball(x + Math.sin(i * 2.4 + p * 5) * 13, y - (height * i) / 9, 26 * spread + Math.abs(i - 4) * 3, 22);
    for (let i = 0; i < 9; i++) ball(x + (i - 4) * 27 * spread, y + Math.sin(i * 1.7) * 5, 21 * spread, 14);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + p * 1.6; ball(x + Math.cos(a) * 84 * spread, y - height + Math.sin(a) * 26 * spread, 38 * spread, Math.sin(a) > 0 ? 28 : 6); }
    for (let i = 0; i < 5; i++) ball(x + (i - 2) * 32 * spread, y - height - 28 * spread, 40 * spread, 0);
  }

  function flames(g, x, y, size, now) {
    g.save(); g.translate(x, y); g.scale(size, size);
    g.strokeStyle = '#5b321b'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, -5); g.moveTo(13, 0); g.lineTo(-13, -5); g.stroke();
    const glow = g.createRadialGradient(0, -10, 2, 0, -10, 40); glow.addColorStop(0, 'rgb(255 160 40 / 0.35)'); glow.addColorStop(1, 'rgb(255 160 40 / 0)'); g.fillStyle = glow; g.fillRect(-40, -50, 80, 80);
    for (const [color, w, h, s] of [['#e2371b', 12, 31, 170], ['#ff9b21', 8.5, 23, 130], ['#ffe27a', 4.5, 13, 100]]) {
      const sway = Math.sin(now / s) * 3, top = h + Math.sin(now / (s * 0.7)) * 3;
      g.fillStyle = color; g.beginPath(); g.moveTo(-w, -4); g.bezierCurveTo(-w - 2, -h * 0.5, sway - 3, -h * 0.6, sway, -top); g.bezierCurveTo(sway + 3, -h * 0.6, w + 2, -h * 0.5, w, -4); g.quadraticCurveTo(0, 1, -w, -4); g.fill();
    }
    g.restore();
  }

  // A pickaxe or hammer swung from a hand at the given arm angle. Returns the head's position.
  // The hostages: a sandwich, a pillow and a beach ball with faces. fear shakes them, hit (0 to 1) knocks them flat.
  function hostage(g, x, y, kind, { fear = 0, hit = 0, joy = 0 } = {}) {
    const now = performance.now(), fill = (p, color) => { g.fillStyle = color; g.fill(p); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(p); };
    g.save(); g.translate(x + (hit ? 0 : Math.sin(now / 28 + x) * fear * 1.3), y - Math.abs(Math.sin(now / 110 + x)) * joy * 13); g.rotate(Math.min(1, hit * 3) * 1.5); g.lineCap = g.lineJoin = 'round';
    const legs = new Path2D('M-7-9V0H-3M7-9V0H11'); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(legs); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(legs); g.save(); g.shadowColor = '#fff'; g.shadowBlur = 5;
    if (kind === 'lunch') { fill(new Path2D('M-19-10H19V-15H-19z'), '#e2b06a'); fill(new Path2D('M-21-15Q-14-10-9-15-3-10 3-15 9-10 14-15L21-15V-18H-21z'), '#6db54a'); fill(new Path2D('M-19-18H19V-22H-19z'), '#e0503c'); fill(new Path2D('M-20-22H20Q21-45 0-45-21-45-20-22z'), '#eec07c'); }
    else if (kind === 'nap') fill(new Path2D('M-21-9Q-17-26-22-44 0-39 22-44 17-26 21-9 0-13-21-9z'), '#cfe0f7');
    else { const ball = new Path2D(); ball.arc(0, -27, 19, 0, TAU); fill(ball, '#fff'); g.save(); g.clip(ball); for (const [a, c] of [[0, '#ef4f5f'], [2.1, '#ffc93c'], [4.2, '#3fa7e0']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -46); g.arc(0, -46, 50, 0.45 + a * 0.5, 0.95 + a * 0.5); g.fill(); } g.restore(); g.stroke(ball); }
    g.restore(); g.lineWidth = 1.7; g.strokeStyle = INK;
    for (const ex of [-6, 6]) { g.beginPath(); if (hit) { g.moveTo(ex - 2.5, -34); g.lineTo(ex + 2.5, -29); g.moveTo(ex + 2.5, -34); g.lineTo(ex - 2.5, -29); g.stroke(); } else if (joy) { g.arc(ex, -30, 3, Math.PI, TAU); g.stroke(); } else { g.arc(ex, -32, 4, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(ex + 1, -32, 1.5, 0, TAU); g.fill(); } }
    g.beginPath(); if (hit) { g.moveTo(-3, -24); g.lineTo(3, -24); g.stroke(); g.fillStyle = '#ef6a7a'; g.beginPath(); g.ellipse(3, -21.5, 2, 3, 0, 0, TAU); g.fill(); } else if (joy) { g.arc(0, -27, 5, 0.2, 2.9); g.stroke(); } else { g.ellipse(0, -23.500, 3, 2 + Math.abs(Math.sin(now / 70)) * 1.6, 0, 0, TAU); g.fillStyle = '#4a1210'; g.fill(); }
    if (!hit && !joy) { const rope = new Path2D('M-20-20Q0-14 20-20M-20-16Q0-10 20-16'); g.strokeStyle = INK; g.lineWidth = 4.4; g.stroke(rope); g.strokeStyle = '#d8b06c'; g.lineWidth = 2.6; g.stroke(rope); }
    g.restore();
  }
  // A javelin with its tip at (x, y), pointing along `angle`.
  function javelin(g, x, y, angle, length = 104) {
    g.save(); g.translate(x, y); g.rotate(angle); g.lineCap = 'round';
    for (const [color, width] of [['#fff', 7], [INK, 4.6], ['#d9b26a', 2.6]]) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-length, 0); g.stroke(); }
    g.strokeStyle = '#c9412f'; g.lineWidth = 4; g.beginPath(); g.moveTo(-length * 0.46, 0); g.lineTo(-length * 0.58, 0); g.stroke();
    g.fillStyle = '#dfe6ec'; g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(-15, -3.6); g.lineTo(-15, 3.6); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  function tool(g, hand, angle, length = 16, head = 9, dir = 1) {
    const path = new Path2D(), at = ([x, y], a, l) => [x + Math.sin(a) * l * dir, y + Math.cos(a) * l], end = at(hand, angle, length);
    path.moveTo(...hand); path.lineTo(...end); path.moveTo(...at(end, angle + 1.57, head)); path.lineTo(...at(end, angle - 1.57, head));
    stroke(g, path, 2.6, '#5a4a3a');
    return end;
  }

  // A rope with real physics: it swings, trails and settles by itself.
  class Rope {
    constructor([x, y], length = 105, count = 15) { this.rest = length / count; this.points = Array.from({ length: count }, (_, i) => ({ x, y: y + i * 2, px: x, py: y + i * 2 })); }
    // Pass a tip to drag the free end somewhere.
    step(hand, dt, tip) {
      const p = this.points, last = p.length - 1, t = Math.min(dt, 32) / 16;
      for (const q of p) { const vx = (q.x - q.px) * 0.95, vy = (q.y - q.py) * 0.95; q.px = q.x; q.py = q.y; q.x += vx * t; q.y += vy * t + 0.75 * t * t; }
      const rest = tip ? Math.max(this.rest, (Math.hypot(tip[0] - hand[0], tip[1] - hand[1]) / last) * 1.03) : this.rest;
      for (let n = 0; n < 14; n++) {
        [p[0].x, p[0].y] = hand; if (tip) [p[last].x, p[last].y] = tip;
        for (let i = 0; i < last; i++) {
          const a = p[i], b = p[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, off = ((d - rest) / d) * 0.5;
          a.x += dx * off; a.y += dy * off; b.x -= dx * off; b.y -= dy * off;
        }
      }
      [p[0].x, p[0].y] = hand; if (tip) [p[last].x, p[last].y] = tip;
    }
    get tip() { const q = this.points.at(-1); return [q.x, q.y]; }
    draw(g, color = '#6b3a1c', width = 2.4) {
      const p = this.points, path = new Path2D(); path.moveTo(p[0].x, p[0].y);
      for (let i = 1; i < p.length - 1; i++) path.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
      path.lineTo(p.at(-1).x, p.at(-1).y); stroke(g, path, width, color);
    }
  }

  return { TAU, INK, STAND, RIDERS, FACES, blendFace, mug, rand, pick, mix, clamp, ease, spring, walkPose, blend, springPose, set style(name) { style = name; }, stroke, joint, figure, bubble, shout, horse, plane, tree, ship, waves, chopper, missile, mushroom, palm, blade, hostage, javelin, lowrider, flames, tool, Rope };
})();
