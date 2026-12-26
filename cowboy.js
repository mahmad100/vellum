// The cartoon look: a proper cowboy on the same skeleton as the stick figure in draw.js, so every move works with both.
const Toon = (() => {
  const { TAU, INK, STAND, FACES, mix, clamp, joint } = Draw;
  const OUTFITS = {
    foreman: { shirt: '#c9412f', check: '#8f2419', vest: '#6a4426', vestDark: '#4a2d17', pants: '#4a72b5', pantsDark: '#35558c', boots: '#7a4622', glove: '#e0ab66', scarf: '#f4bd35', skin: '#f3c79c', hair: '#5a3117', star: true },
    rival: { shirt: '#6b6376', check: '#4d4657', vest: '#2a2730', vestDark: '#1a181f', pants: '#403c49', pantsDark: '#2d2a34', boots: '#1d1b21', glove: '#38343f', scarf: '#8e3cc2', skin: '#e9d3bd', hair: '#1f1b22', curl: true },
    worker: { shirt: '#5d83a8', check: null, vest: '#ff8a24', vestDark: '#dd6a0c', stripes: true, pants: '#56657a', pantsDark: '#414e60', boots: '#b98545', glove: '#f3d9a0', scarf: null, skin: '#e8b588', hair: '#3a2416', hard: true, clean: true },
  };
  OUTFITS.bandit = { ...OUTFITS.rival, shirt: '#3d4a3f', check: '#28332a', vest: '#3b2a20', vestDark: '#291c14', scarf: '#c22f3a', hair: '#1f1b22', curl: false, masked: true };
  const BY_HAT = { '#26262b': 'rival', '#d9a400': 'worker', '#2f6fb3': 'worker', '#b3352b': 'worker' };
  const P = (d) => new Path2D(d);
  const HEART = P('M0 8C-14-2-7-11 0-4 7-11 14-2 0 8z'), STAR = P('M0-4.200L1.200-1.300 4.200-1.300 1.900 .700 2.700 3.700 0 1.900-2.700 3.700-1.900 .700-4.200-1.300-1.200-1.300z');
  const BOOT = P('M-3.900-7.500L3.700-7.500 3.900-2C6.500-1.500 9.500-.800 9.800 2.200L9.800 4-4.600 4-4.200-1z'), SOLE = P('M-4.700 3L9.900 3 9.900 4.800 1.500 4.800 .800 3.900-.600 3.900-1.200 5.200-4.700 5.200z');
  const TORSO = P('M-6.800 2L-8-19Q-7.500-25.500-2-25.500L3-25.500Q8.800-25.500 8.600-19L7 2z');
  const CROWN = P('M-9.500 0C-10.500-8-9-15.500-4-14 -1.500-12 1.500-12 4-14 9.500-15.500 10.800-8 10 0z'), BRIM = P('M-19-4.500C-13 1.500-7 1-1 1.200 6 1.400 14 1 20-5 18 2 10 4.400 1 4.400-9 4.400-17 2.500-19-4.500z');
  const HELMET = P('M-11 1C-12-13 11-14 11.500 1z'), PEAK = P('M-11.500-.500L17 .200Q18 2.800 15 3L-11.500 2.800z');
  const move = (path, x, y, angle = 0) => { const out = new Path2D(); out.addPath(path, new DOMMatrix().translate(x, y).rotate((angle * 180) / Math.PI)); return out; };

  // Draws one standing at (x, y) and returns where the front hand is on screen. wind blows the scarf back, flop swings
  // the hat, squash flattens him when he lands.
  function figure(g, { x, y, dir = 1, size = 1.2, pose = STAND, hat = '#7a4a2c', face = FACES.stern, blink = false, rot = 0, tip = 0, mouth = null, talk = 0, gaze = 0, wind = 0, flop = 0, squash = 0, lift = 0, outfit = BY_HAT[hat] ?? 'foreman' }) {
    const o = OUTFITS[outfit], now = performance.now(), reach = ([a, b]) => Math.cos(a) * 15 + Math.cos(b) * 15, up = Math.PI - pose.lean;
    const hip = [0, -Math.max(reach(pose.legF), reach(pose.legB), 3) - 5], neck = joint(hip, up, 25), shoulder = joint(hip, up, 20.5), head = joint(neck, up - (pose.lean > 0.5 ? 0.15 : 0), 11 + talk * 0.8);
    y -= lift; g.save(); g.translate(x, y); g.rotate(rot);
    if (!rot) { g.fillStyle = 'rgb(0 0 0 / 0.2)'; g.beginPath(); g.ellipse(0, 1 + lift, 17 * (1 - Math.min(lift / 80, 0.55)) * size * (1 + squash), 3.4, 0, 0, TAU); g.fill(); }
    g.scale(dir * size * (1 + squash * 0.6), size * (1 - squash)); g.lineCap = g.lineJoin = 'round';

    // Everything is collected first, so one light halo can go behind the whole body.
    const parts = [], limb = (from, [a, b], length, width, color) => { const mid = joint(from, a, length), end = joint(mid, b, length), p = new Path2D(); p.moveTo(...from); p.lineTo(...mid); p.lineTo(...end); parts.push({ p, width, color }); return end; };
    const shape = (p, color, line = 1.3) => { parts.push({ p, color, line }); return p; };
    const leg = (from, angles, color) => { const foot = limb(from, angles, 15, 8.2, color), lifted = clamp(-(foot[1] + 5) / 7, 0, 1), turn = -angles[1] * mix(0.2, 1, lifted); shape(move(BOOT, ...foot, turn), o.boots); shape(move(SOLE, ...foot, turn), '#2c1a0e', 0.6); };
    const arm = (from, angles, color) => { const end = limb(from, angles, 11, 6.6, color), a = angles[1], c = joint(end, a, -1.5), across = [Math.cos(a) * 3.6, -Math.sin(a) * 3.6], cuff = new Path2D(); cuff.moveTo(c[0] - across[0], c[1] - across[1]); cuff.lineTo(c[0] + across[0], c[1] + across[1]);
      const fist = new Path2D(), at = joint(end, a, 1.6), thumb = joint(end, a + 1.1, 3.6); fist.ellipse(...at, 4, 4.4, -a, 0, TAU); shape(fist, o.glove); const t = new Path2D(); t.ellipse(...thumb, 1.7, 2.6, -a - 0.7, 0, TAU); shape(t, o.glove, 1); parts.push({ p: cuff, width: 2.6, color: o.glove }); return end; };
    const back = joint(shoulder, up + Math.PI / 2, 2.5), front = joint(shoulder, up - Math.PI / 2, 1.5);
    if (o.scarf) for (const k of [0, 1]) { const a = -1.25 - clamp(wind, -0.4, 1.3) * 0.6 + Math.sin(now / 110 + k * 1.7) * (0.08 + Math.abs(wind) * 0.22) + k * 0.35, m = joint(neck, a, 8), e = joint(m, a + Math.sin(now / 90 + k) * (0.1 + Math.abs(wind) * 0.4), 8), p = new Path2D(); p.moveTo(...neck); p.quadraticCurveTo(...m, ...e); parts.push({ p, width: 4 - k, color: o.scarf }); }
    arm(back, pose.armB, o.check ?? '#48688a'); leg([hip[0] - 1.6, hip[1]], pose.legB, o.pantsDark); leg([hip[0] + 1.8, hip[1]], pose.legF, o.pants);
    const torso = shape(move(TORSO, ...hip, pose.lean), o.shirt), behind = parts.length;
    const hand = arm(front, pose.armF, o.shirt);
    const tilt = pose.lean * 0.55 - rot * 0.1, HM = new DOMMatrix().translate(...head).rotate((tilt * 180) / Math.PI), jaw = 11.8 + talk * 2.6, skull = P(`M-10.500-3C-10.500-13 10.500-13 11-3 11.600 5 8.500 ${jaw} 1.500 ${jaw} -6 ${jaw}-10.500 5-10.500-3z`);
    const hatM = new DOMMatrix().translate(...head).rotate((tilt * 180) / Math.PI).translate(0, -8.6 - tip * 11).rotate(((flop - tip * 0.5) * 180) / Math.PI);
    g.strokeStyle = 'rgb(255 255 255 / 0.88)';
    for (const { p, width = 0 } of parts) { g.lineWidth = width + 4.8; g.stroke(p); }
    const outline = new Path2D(); outline.addPath(skull, HM); if (hat) for (const p of o.hard ? [HELMET, PEAK] : [CROWN, BRIM]) outline.addPath(p, hatM); g.lineWidth = 4.8; g.stroke(outline);
    const paint = ({ p, width, color, line }) => { if (width) { g.strokeStyle = INK; g.lineWidth = width + 2.4; g.stroke(p); g.strokeStyle = color; g.lineWidth = width; g.stroke(p); } else { g.fillStyle = color; g.fill(p); g.strokeStyle = INK; g.lineWidth = line; g.stroke(p); } };
    parts.slice(0, behind).forEach(paint);

    // Clothes
    g.save(); g.clip(torso); g.translate(...hip); g.rotate(pose.lean); const breath = Math.sin(now / 900) * 0.35;
    if (o.check) { g.strokeStyle = o.check; g.globalAlpha = 0.6; g.lineWidth = 1.1; g.beginPath(); for (const cx of [-5, -1, 3, 7]) { g.moveTo(cx, -27); g.lineTo(cx, 3); } for (const cy of [-21, -16, -11, -6, -1]) { g.moveTo(-10, cy); g.lineTo(10, cy); } g.stroke(); g.globalAlpha = 1; }
    g.strokeStyle = INK; g.lineWidth = 1; g.fillStyle = o.vest; for (const d of [`M-10-27L.500-27 ${2.5 + breath}-13 1.500 3-10 3z`, `M10-27L5.500-27 ${6 + breath}-13 5.500 3 10 3z`]) { const p = P(d); g.fill(p); g.stroke(p); }
    if (o.stripes) { g.fillStyle = '#fff3a8'; g.fillRect(-10, -14, 20, 2.6); g.fillRect(-10, -8, 20, 2.6); }
    g.fillStyle = 'rgb(0 0 0 / 0.16)'; g.fillRect(-10, -27, 4.4, 30);
    g.fillStyle = '#2f1c10'; g.fillRect(-10, -1.8, 20, 4.2); g.fillStyle = '#f2c14a'; g.fillRect(1.6, -2, 4.6, 4.4); g.fillStyle = '#8a6414'; g.fillRect(2.9, -0.8, 2, 2);
    if (o.star) { g.translate(-3, -15.5); g.fillStyle = '#ffd34d'; g.fill(STAR); g.strokeStyle = '#8a6414'; g.lineWidth = 0.7; g.stroke(STAR); }
    g.restore(); g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke(torso);
    if (o.scarf) { g.save(); g.translate(...neck); g.rotate(pose.lean); const knot = P('M-7-1.500Q1 2.500 8.500-2L8 2Q5 7.500 3 10 0 6-6.500 2.500z'); g.fillStyle = o.scarf; g.fill(knot); g.stroke(knot); g.fillStyle = 'rgb(255 255 255 / 0.75)'; for (const [dx, dy] of [[-3, 1.4], [1, 3], [4.5, 2.2], [2.6, 6]]) { g.beginPath(); g.arc(dx, dy, 0.7, 0, TAU); g.fill(); } g.restore(); }

    // Head
    g.save(); g.translate(...head); g.rotate(tilt); mug(g, o, skull, face, { blink, mouth, talk, gaze, now });
    if (hat) {
      g.save(); g.translate(0, -8.6 - tip * 11); g.rotate(flop - tip * 0.5); g.strokeStyle = INK; g.lineWidth = 1.3; g.fillStyle = hat;
      if (o.hard) { g.fill(HELMET); g.stroke(HELMET); g.fillStyle = 'rgb(255 255 255 / 0.35)'; g.beginPath(); g.ellipse(-3, -7, 2, 3.4, 0.5, 0, TAU); g.fill(); g.fillStyle = hat; g.fill(PEAK); g.stroke(PEAK); }
      else {
        g.fill(CROWN); g.save(); g.clip(CROWN); g.fillStyle = 'rgb(0 0 0 / 0.22)'; g.fillRect(-12, -17, 6.5, 20); g.fillStyle = outfit === 'rival' ? o.scarf : '#2f1a0e'; g.fillRect(-12, -4.4, 24, 3.6); g.fillStyle = 'rgb(255 255 255 / 0.18)'; g.beginPath(); g.ellipse(4.5, -9, 1.8, 3.4, -0.2, 0, TAU); g.fill(); g.restore(); g.stroke(CROWN);
        g.fillStyle = hat; g.fill(BRIM); g.stroke(BRIM);
      }
      g.restore();
    } else { g.fillStyle = o.hair; g.strokeStyle = INK; g.lineWidth = 1.2; const tuft = P('M-10-5C-11-13-4-14-2-11-1-15 4-14 4-11 8-14 11-10 10.500-6 5-9-4-9-10-5z'); g.fill(tuft); g.stroke(tuft); }
    brows(g, o, face); g.restore();
    parts.slice(behind).forEach(paint);
    g.restore();
    const hx = hand[0] * dir * size, hy = hand[1] * size; return [x + hx * Math.cos(rot) - hy * Math.sin(rot), y + hx * Math.sin(rot) + hy * Math.cos(rot)];
  }

  function brows(g, o, f) {
    const y = -5.2 - f.lift * 1.8; g.lineCap = 'round';
    for (const [color, width] of [[INK, 3.8], [o.hair, 2.4]]) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); for (const [outer, inner] of [[-2.4, 2.4], [9.8, 5.6]]) { g.moveTo(outer, y - f.brow * 1.1); g.quadraticCurveTo((outer + inner) / 2, y - 0.9 - f.lift * 0.6, inner, y + f.brow * 1.7); } g.stroke(); }
  }
  function mug(g, o, skull, f, { blink, mouth, talk, gaze, now }) {
    g.lineCap = g.lineJoin = 'round'; g.fillStyle = o.skin; g.fill(skull);
    g.save(); g.clip(skull); if (!o.clean) { g.fillStyle = 'rgb(70 40 25 / 0.16)'; g.beginPath(); g.ellipse(2, 11, 13, 8.5, 0, 0, TAU); g.fill(); } // stubble
    g.fillStyle = o.hair; g.fillRect(-12, -12, 5.6, 12.5); g.fillStyle = 'rgb(60 25 10 / 0.2)'; g.fillRect(-12, -12, 26, 5.6);
    if (f.red > 0.02) { g.fillStyle = `rgb(225 30 20 / ${f.red * 0.55})`; g.fillRect(-14, -14, 30, 32); }
    if (f.blush > 0.02) { g.fillStyle = `rgb(240 70 100 / ${f.blush * 0.5})`; for (const bx of [-3.4, 9.6]) { g.beginPath(); g.ellipse(bx, 4.2, 2.8, 1.8, 0, 0, TAU); g.fill(); } } g.restore();
    g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke(skull); g.fillStyle = o.skin; g.beginPath(); g.ellipse(-7, 1.4, 2.4, 3.3, 0, 0, TAU); g.fill(); g.lineWidth = 1.1; g.stroke();
    // Eyes
    [[0.9, 2.8], [7.3, 2.5]].forEach(([ex, r], i) => {
      const y = -0.4, shut = blink || (f.eyes === 'wink' && i === 1), arc = (up) => { g.lineWidth = 1.7; g.beginPath(); g.moveTo(ex - r, y + up); g.quadraticCurveTo(ex, y - up * 2.4, ex + r, y + up); g.stroke(); };
      if (f.eyes === 'cross') { g.lineWidth = 1.8; g.beginPath(); g.moveTo(ex - 2, y - 2); g.lineTo(ex + 2, y + 2); g.moveTo(ex + 2, y - 2); g.lineTo(ex - 2, y + 2); g.stroke(); return; }
      if (shut) return arc(f.eyes === 'wink' ? 1 : -0.5); if (f.eyes === 'happy') return arc(1);
      if (f.eyes === 'heart') { const beat = 0.36 + Math.max(0, Math.sin(now / 130)) * 0.07; g.save(); g.translate(ex, y + 0.4); g.scale(beat, beat); g.fillStyle = '#ef2b55'; g.fill(HEART); g.lineWidth = 2.6; g.stroke(HEART); g.restore(); return; }
      const wide = f.eyes === 'wide', eye = new Path2D(); eye.ellipse(ex, y, r + (wide ? 0.5 : 0), wide ? 4.3 : 3.3, 0, 0, TAU); g.fillStyle = '#fff'; g.fill(eye);
      g.save(); g.clip(eye); const px = ex + 0.6 + gaze * 1.2; g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(px, y + 0.3, wide ? 1.1 : 1.7, 0, TAU); g.fill(); if (!wide) { g.fillStyle = '#fff'; g.beginPath(); g.arc(px + 0.6, y - 0.4, 0.55, 0, TAU); g.fill(); }
      if (f.eyes === 'half') { g.fillStyle = o.skin; g.fillRect(ex - 5, y - 5, 10, 4.9); g.fillStyle = 'rgb(90 40 20 / 0.2)'; g.fillRect(ex - 5, y - 5, 10, 4.9); g.lineWidth = 1.3; g.beginPath(); g.moveTo(ex - 4, y); g.lineTo(ex + 4, y); g.stroke(); } g.restore(); g.lineWidth = 1.1; g.stroke(eye);
    });
    // Mouth, moustache, nose
    const s = (f.smile + 1) / 2;
    if (mouth !== null) { const r = 1 + mouth * 2.6; g.beginPath(); g.ellipse(6.5, 8.2, r * 0.9, r, 0, 0, TAU); g.fillStyle = '#3a1512'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = '#c0604f'; g.stroke(); g.strokeStyle = INK; }
    else if (talk > 0.05) {
      const m = new Path2D(); m.ellipse(4.2, 8.1 + talk * 0.9, 2.8 + talk * 1.3, 0.6 + talk * 2.9, 0, 0, TAU); g.fillStyle = '#4a1210'; g.fill(m); g.save(); g.clip(m); g.fillStyle = '#e8636a'; g.beginPath(); g.ellipse(4.4, 11 + talk * 1.6, 2.8, 2, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(0, 5, 9, 2.1 + talk * 0.4); g.restore(); g.lineWidth = 1.1; g.stroke(m);
    } else { g.lineWidth = 1.4; g.beginPath(); g.moveTo(1.6, mix(9.6, 7.8, s)); g.quadraticCurveTo(4.6, mix(7.6, 10.4, s), 7.6, mix(9.8, 7.6, s)); g.stroke(); }
    if (o.curl) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(5, 5.4); g.quadraticCurveTo(0, 7.4, -2.6, 5); g.quadraticCurveTo(-3.6, 3.2, -1.8, 3.2); g.moveTo(6.4, 5.4); g.quadraticCurveTo(11.4, 7.4, 13.6, 5); g.quadraticCurveTo(14.4, 3.2, 12.6, 3.2); g.stroke(); }
    else if (!o.clean) { const lift = talk * 0.9, t = mix(8.6, 4.4, s) - lift, hair = P(`M5.500 ${4 - lift}C2 ${3 - lift}-1.500 ${4 - lift}-4.500 ${t}-2 ${t + 2.6} 2.500 ${8.6 - lift} 5.500 ${7 - lift} 8.500 ${8.6 - lift} 12.500 ${t + 2.4} 14.600 ${t - 0.2} 12 ${4 - lift} 9 ${3 - lift} 5.500 ${4 - lift}z`); g.fillStyle = o.hair; g.fill(hair); g.lineWidth = 1.1; g.stroke(hair); g.strokeStyle = 'rgb(255 255 255 / 0.2)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(1, 5 - lift); g.lineTo(-1, 6.4 - lift); g.moveTo(9.5, 5 - lift); g.lineTo(11.4, 6.2 - lift); g.stroke(); g.strokeStyle = INK; }
    g.fillStyle = o.skin; g.beginPath(); g.ellipse(6.4, 2.6, 3.5, 2.9, 0.1, 0, TAU); g.fill(); g.fillStyle = 'rgb(225 90 60 / 0.3)'; g.fill(); g.lineWidth = 1.1; g.stroke(); g.fillStyle = 'rgb(255 255 255 / 0.65)'; g.beginPath(); g.ellipse(7.3, 1.5, 1, 0.65, 0.3, 0, TAU); g.fill();
    if (o.masked) { const m = P(`M-10.500 2.500Q2 4.500 12 1.500L10.500 9Q8 ${16 + talk * 3} 3 ${19 + talk * 3}Q-5 15-9.500 9z`); g.fillStyle = o.scarf; g.fill(m); g.lineWidth = 1.2; g.stroke(m); g.fillStyle = 'rgb(255 255 255 / 0.7)'; for (const [dx, dy] of [[-5, 6], [0, 8.5], [5, 6.5], [2, 13]]) { g.beginPath(); g.arc(dx, dy + talk, 0.8, 0, TAU); g.fill(); } }
    if (f.sweat > 0.05) for (const k of [0, 0.5]) { const p = (now / 900 + k) % 1; g.globalAlpha = f.sweat * Math.sin(p * Math.PI); g.fillStyle = '#6cc3f2'; g.beginPath(); g.ellipse(-9 - p * 3, -5 + p * 13, 1.3, 2.1, 0.2, 0, TAU); g.fill(); g.lineWidth = 0.6; g.stroke(); g.globalAlpha = 1; }
    if (f.red > 0.4) for (const k of [0, 0.33, 0.66]) { const p = (now / 650 + k) % 1; g.fillStyle = `rgb(255 255 255 / ${(1 - p) * 0.85})`; g.beginPath(); g.arc(-10 - p * 13, 0 - p * 7, 1.6 + p * 4, 0, TAU); g.fill(); } // steam from his ears
  }
  return { figure };
})();
