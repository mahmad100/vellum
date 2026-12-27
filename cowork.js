// Cowork: he throws away his moustache, turns into a baby cowboy, pulls a huge keyboard out of his pocket and mocks you
// while you work. His hands stretch to every key you press. What he says is in banter.js; `kit` is the set of tools
// buddy.js lends to this file. Which key you press only decides where his hands go. Keys are never kept, saved or sent.
const Cowork = (() => {
  const { TAU, INK, STAND, FACES, rand, pick, mix, clamp, ease } = Draw;
  const ROWS = [['1234567890', 'Backspace'], ['QWERTYUIOP'], ['ASDFGHJKL', 'Enter'], ['ZXCVBNM', 'Comma', 'Period'], ['', 'Space']];
  const SIGNS = { Backspace: '⌫', Enter: '⏎', Comma: ',', Period: '.', Space: '' };
  const KEYS = [['clack', 'Clack', 'keyClack'], ['type', 'Typewriter', 'keyType'], ['banjo', 'Banjo', 'keyBanjo'], ['quack', 'Duck', 'keyQuack'], ['toot', 'Rude', 'keyToot'], ['mix', 'Surprise', null], ['off', 'Off', null]];
  // For each level: how many keys he lets pass between two remarks. And how often he has an idea of his own, in seconds.
  const LEVELS = [['Barely', 45], ['Annoying', 24], ['Very', 13], ['Unbearable', 6]], OFTEN = [['Rarely', 120, 12], ['Sometimes', 45, 7], ['A lot', 18, 4], ['Nonstop', 2.5, 1.5]]; // the last number is for Unpredictable
  const VOICES = [['button', 'Button, a boy'], ['mouse', 'Mouse, a girl'], ['none', 'No voice']]; // without a voice he only has his bubble
  const BEYOND = [['off', 'Off'], ['keys', 'My typing'], ['mouse', 'My mouse']]; // what he notices on your other screens (away.js). Never both: they'd pull him two ways
  const SEAT = 2.5, SIT = { lean: 0.04, armF: [0.5, 1], armB: [0.1, 0.7], legF: [1.42, 1.3], legB: [1.2, 1.36] }; // how big he is while he sits by the keyboard
  const OUT = (p) => 1 - (1 - p) ** 3, next = (list, id) => list[(list.findIndex(([k]) => k === id) + 1) % list.length][0];

  let kit, speakers, board = null, caps, ends, done, order, deck, tray, calm = true, playing = false; // playing: he's in the middle of a habit
  let lastAt, presses, quietAt, ideaAt, same = [], script = [];  // same: a key, and how often it came in a row. script: what's left of a monologue
  let held, down, hands, lastFrame, gone, fall, sucked, keyedAt = -1e4, noisy = false, feeling = null, pokes = 0, pokedAt = -1e5, count = 0, strokes = { x: 0, way: 0, turns: 0, at: 0 }; // count: how many keys this time // keyedAt: your last key. lastAt also counts his own

  const prefs = () => ({ level: 2, humor: 'sarcastic', keys: 'clack', wild: false, often: 0, mess: false, name: '', spot: null, beyond: 'off', voice: 'button', ...kit.prefs });
  const change = (part) => { kit.save({ ...prefs(), ...part }); label(); };
  const level = () => LEVELS[clamp(prefs().level, 1, 4) - 1], often = () => clamp(prefs().often || prefs().level, 1, 4), pace = () => OFTEN[often() - 1]; // until you choose, he's as busy as he is annoying
  // ---------- Where everything goes ----------
  // They start in the middle of the calendar, with the keyboard a quarter turn to the right. You can drag him, drag the
  // keyboard and turn it; the keyboard's place is remembered. where: the keyboard's place, chair: the seat you gave him (both as parts of the window; null is
  // the usual place). turn: its angle in degrees, on its way to turnTo. rest: the seat he's in. zoom makes it fit the window.
  let where, chair, turn, turnTo, rest, shown, area, moving, seated, speed, spin, tilt, dip; // speed, spin, tilt and dip: how the keyboard is moving
  // A point on the ground under the keyboard, as you see it: u to the right, d away from you. The numbers match buddy.css.
  const SLOPE = (56 * Math.PI) / 180;
  const ground = (u, d) => { const s = 900 / (900 + d * Math.sin(SLOPE)); return [u * s, -356.4 + (344.4 - d * Math.cos(SLOPE)) * s]; };
  function box(angle) { const a = (angle * Math.PI) / 180, all = [[-320, -150], [320, -150], [320, 150], [-320, 150]].map(([x, y]) => ground(x * Math.cos(a) - y * Math.sin(a), 320 - x * Math.sin(a) - y * Math.cos(a))), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]); return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) + 14 }; }
  const lowest = () => (board?.querySelector('.dock').getBoundingClientRect().top ?? innerHeight - 80) - 10; // he never sits on the buttons
  const within = (v, a, b) => (a > b ? (a + b) / 2 : clamp(v, a, b));
  function spots() {
    const chip = kit.chips()[0], r = area = (chip && (Marks.scrollerOf(chip) ?? chip.closest('[role="main"]')))?.getBoundingClientRect() ?? area ?? { left: 0, width: innerWidth, top: 64, bottom: innerHeight }, bottom = Math.min(r.bottom, innerHeight - 84), zoom = clamp((bottom - r.top) / 640, 0.62, 1.15), b = box(turnTo), mid = r.left + r.width / 2;
    const x = within(where ? where[0] * innerWidth : mid + 56 * zoom, 8 - b.left * zoom, innerWidth - 8 - b.right * zoom), y = within(where ? where[1] * innerHeight : clamp(mix(r.top, bottom, 0.5) + 175 * zoom, 260, bottom - 6), 70 - b.top * zoom, innerHeight - 84 - b.bottom * zoom);
    return { zoom, keys: [x, y], seat: chair ? [clamp(chair[0] * innerWidth, 62, innerWidth - 62), clamp(chair[1] * innerHeight, 170, lowest())] : beside(x, y, zoom) };
  }
  // His seat: halfway along the keyboard, on the space bar's side. If that's in front, where he'd hide the keys, or outside
  // the window, he takes the other side.
  function beside(x, y, zoom) {
    const low = Math.min(innerHeight - 90, lowest()), a = (turnTo * Math.PI) / 180, sides = [1, -1].map((side) => { const out = -Math.sin(a) * side, back = -Math.cos(a) * side, [u, v] = ground(150 * out, 320 + 150 * back); return { back, at: [x + u * zoom + 76 * out * Math.max(zoom, 0.9), y + v * zoom + 46 * out * out + (back < 0 ? -172 : -6) * back - (back > 0 ? 44 * Math.abs(out) * back : 0)] }; });
    const fits = ({ at }) => at[0] >= 62 && at[0] <= innerWidth - 62 && at[1] >= 165 && at[1] <= low, { at } = sides.find((s) => s.back > -0.5 && fits(s)) ?? sides.find(fits) ?? sides.find((s) => s.back > -0.5); return [clamp(at[0], 62, innerWidth - 62), clamp(at[1], 165, Math.max(165, low))];
  }
  // Without his keyboard he just stays where he is.
  const seat = () => (deck || chair || !rest ? spots().seat : [clamp(rest[0], 62, innerWidth - 62), clamp(rest[1], 170, Math.max(170, lowest()))]), floor = () => (rest ?? seat())[1];
  // One step of a spring: how fast it is (w) and how soon it's still (z, 1 is without a swing). Returns the new place and speed.
  function springy(x, v, to, w, z, dt) { const n = Math.max(1, Math.ceil(dt / 6)), h = Math.min(dt, 60) / 1000 / n; for (let i = 0; i < n; i++) { v += (w * w * (to - x) - 2 * z * w * v) * h; x += v * h; } return [x, v]; }
  // The keyboard has weight: it leans as you swing it, slides on when you let go, and gives a little under his fists.
  function place(dt = 0) {
    placedAt = performance.now();
    const { zoom, keys } = spots(), stage = board.querySelector('.stage'); shown ??= [...keys]; const was = [...shown];
    if (moving) { shown = [...keys]; if (dt) speed = speed.map((v, i) => mix(v, ((shown[i] - was[i]) / dt) * 1000, 1 - Math.exp(-dt / 60))); } else for (const i of [0, 1]) [shown[i], speed[i]] = springy(shown[i], speed[i], keys[i], 13, 0.8, dt);
    if (moving !== 'turn') [turn, spin] = springy(turn, spin, turnTo, 12, 0.62, dt); if (Math.abs(turn - turnTo) < 0.05 && Math.abs(spin) < 1) { turn = turnTo; spin = 0; }
    [tilt.at, tilt.v] = springy(tilt.at, tilt.v, moving === 'drag' ? clamp(speed[0] * 0.006, -9, 9) : 0, 15, 0.32, dt); [dip.at, dip.v] = springy(dip.at, dip.v, moving === 'drag' ? -11 : 0, 30, 0.42, dt);
    const at = `${shown[0].toFixed(1)} ${shown[1].toFixed(1)} ${zoom.toFixed(3)} ${turn.toFixed(1)} ${tilt.at.toFixed(2)} ${dip.at.toFixed(1)}`; if (stage.dataset.at === at) return; stage.dataset.at = at; const [x, y] = shown, a = (turn * Math.PI) / 180;
    Object.assign(stage.style, { left: `${x - 170}px`, top: `${y - 330}px`, scale: zoom, rotate: `${tilt.at.toFixed(2)}deg`, translate: `0 ${dip.at.toFixed(1)}px` }); for (const [name, v] of [['--turn', `${turn}deg`], ['--sx', Math.sin(a).toFixed(3)], ['--sy', Math.cos(a).toFixed(3)]]) stage.style.setProperty(name, v); // sx and sy: which way is down, for the light and the shadows
  }
  function thump(power = 1) { const { zoom, keys } = spots(), b = box(turn), [x, y] = shown ?? keys; dip.v += 260 * power; for (const k of [0.12, 0.5, 0.88]) kit.puff(x + mix(b.left, b.right, k) * zoom, y + (b.bottom - 14) * zoom, 0.35 * power + 0.1, '#c9b08c'); if (shown && rest) quake(power); }
  // You take hold of the keyboard, or of the brass dial that turns it. A key only becomes a drag once you move.
  function hold(e) {
    const knob = e.target.closest('.turn'), k = e.target.closest('[data-key]'), code = k?.dataset.key; if (!knob && !e.target.closest('.deck')) return; const { keys, zoom } = spots(), mid = [keys[0], keys[1] + ground(0, 320)[1] * zoom], angle = (m) => (Math.atan2((m.clientY - mid[1]) * 1.9, m.clientX - mid[0]) * 180) / Math.PI;
    if (code) press(code); board.setPointerCapture(e.pointerId); let was = angle(e), free = turnTo, seen = performance.now(), flick = 0;
    const move = (m) => {
      if (m.pointerId !== e.pointerId) return; const dx = m.clientX - e.clientX, dy = m.clientY - e.clientY; if (!moving) { if (Math.hypot(dx, dy) < 6) return; if (code) held.delete(code); moving = knob ? 'turn' : 'drag'; board.classList.add('moving'); shift(); }
      if (knob) { const now = angle(m), d = ((now - was + 540) % 360) - 180, near = Math.round((free + d) / 90) * 90; free += d; was = now; const t = performance.now(); flick = mix(flick, (d / Math.max(4, t - seen)) * 1000, 0.4); seen = t; turn = turnTo = Math.abs(free - near) < 7 ? near : free; } else where = [(keys[0] + dx) / innerWidth, (keys[1] + dy) / innerHeight], seen = performance.now();
    };
    const drop = (m) => { if (m.pointerId !== e.pointerId) return; for (const [type, f] of [['pointermove', move], ['pointerup', drop], ['pointercancel', drop]]) board?.removeEventListener(type, f); if (code) held?.delete(code); if (!board) return; if (moving) {
      const live = performance.now() - seen < 70; moving = null; board.classList.remove('moving'); if (!live) speed = [0, 0]; else speed = speed.map((v) => clamp(v, -2200, 2200)); // let go while it moves, and it slides or spins on
      if (knob) { spin = live ? clamp(flick, -900, 900) : 0; const end = turnTo + spin * 0.16, near = Math.round(end / 90) * 90; turnTo = Math.abs(end - near) < 14 ? near : end; } else where = [(shown[0] + speed[0] * 0.13) / innerWidth, (shown[1] + speed[1] * 0.13) / innerHeight];
      const at = spots().keys; where = [at[0] / innerWidth, at[1] / innerHeight]; keep(); thump(); kit.sfx('land', 0.4);
    } else if (knob && m.type === 'pointerup') quarter(); };
    for (const [type, f] of [['pointermove', move], ['pointerup', drop], ['pointercancel', drop]]) board.addEventListener(type, f);
  }
  // The keyboard goes somewhere else, so he has to get up and follow it.
  function shift() { chair = null; asleep = false; dropHat(); feels(-0.12); stirred = performance.now(); hands.clear(); if (order === null) order = 'back'; script = []; remark('moved', 1500); }
  // The keyboard's place is saved, so it's there next time.
  const keep = () => change({ spot: { at: where, turn: ((turnTo % 360) + 360) % 360 } });
  function recall() { const spot = prefs().spot, fine = (v) => Number.isFinite(v); where = Array.isArray(spot?.at) && spot.at.length === 2 && spot.at.every(fine) ? spot.at : null; turn = turnTo = fine(spot?.turn) ? spot.turn : 90; }
  function center() { where = null; turnTo += ((90 - turnTo + 540) % 360 + 360) % 360 - 180; change({ spot: null }); kit.sfx('whoosh'); if (deck) shift(); }
  function quarter() { turnTo = (Math.round(turnTo / 90) - 1) * 90; keep(); kit.sfx('whoosh'); shift(); }
  async function follow() {
    const { me } = kit; let was = performance.now(); me.voiceAt = null; me.before = () => { const t = performance.now(), dt = Math.min(60, t - was); was = t; if (board) moveHands(t, dt); }; // he keeps typing on the way
    await kit.play(230, (p) => { me.pose = { ...SIT, lean: 0.34 * ease(p), armF: [0.5, 0.3], armB: [-0.5, -0.2], legF: [mix(1.42, 0.9, p), mix(1.3, -0.5, p)], legB: [mix(1.2, 0.7, p), mix(1.36, -0.6, p)] }; me.look = heart < -0.3 ? FACES.furious : FACES.shocked; }); // gathers his legs under him
    me.grow = 1.9; me.squashing -= 4; await kit.play(170, (p) => { me.lift = Math.sin(p * Math.PI) * 12; me.pose = STAND; }); me.lift = 0; me.look = heart < -0.3 ? FACES.stern : FACES.calm;
    await kit.walkTo(...seat(), 0.5 + heart * 0.12); me.dir = shown && shown[0] < me.x ? -1 : 1; rest = [me.x, me.y];
    await kit.play(150, (p) => { me.pose = { ...STAND, lean: 0.2 * p, armF: [-0.5 * p, -0.3], armB: [-0.8 * p, -0.5], legF: [0.8 * p, -0.7 * p], legB: [0.6 * p, -0.8 * p] }; me.grow = SEAT; }); // feels for the ground, and drops
    await kit.play(210, (p) => { me.lift = Math.sin(p * Math.PI) * 10; me.pose = SIT; }); me.lift = 0; me.before = null; me.squashing += 4.5; kit.puff(me.x, me.y, 0.3, '#c9b08c'); if (!typing()) kit.sfx('boing', 0.7);
  }
  // You pick him up, and put him down somewhere else, or throw him.
  function lift() { if (!board) return false; if (!seated) { if (order === null) order = 'back'; return false; } const { me } = kit; dropHat(); fly = null; asleep = false; stirred = performance.now(); hands.clear(); feeling = null; me.blink = false; me.shake = me.yawn = 0; me.grab = null; me.cover = false; me.paci = false; me.voiceAt = null; me.hang = 92 * me.size * 0.64; script = []; remark('carried', 1500); return true; }
  function sit() {
    if (!board) return; const { me } = kit, v = [clamp(me.vx, -1900, 1900), clamp(me.vy, -1700, 1500)]; kit.settle(); script = [];
    // A throw is when your hand was still moving
    if (Math.hypot(...v) > 480 && performance.now() - me.gripAt < 90) { const H = tallness(); fly = { x: me.x + Math.sin(me.rot) * H, y: me.y - Math.cos(me.rot) * H, vx: v[0], vy: v[1] - 180, spin: clamp(v[0] / 170, -11, 11), ground: clamp(me.grip[1] + me.hang + 70 + Math.max(0, v[1]) * 0.12, 200, lowest()), hits: 0 }; feels(0.08); if (!typing()) kit.sfx('whoosh'); remark('thrown', 1400); return; }
    chair = [me.grip[0] / innerWidth, (me.grip[1] + me.hang) / innerHeight]; rest = seat(); // under your pointer, however he was swinging
    me.squashing += 4; if (!typing()) kit.sfx('boing', 0.7); kit.puff(me.x, me.y, 0.5, '#c9b08c'); remark('settled', 1600);
  }
  // Through the air he turns around his middle, bounces off the ground and the sides, and rolls until he's still.
  const tallness = () => 45 * kit.me.size * 0.64;
  function flight(now, dt) {
    const { me, g } = kit, H = tallness(), n = Math.max(1, Math.ceil(dt / 5)), h = dt / 1000 / n; me.dir = fly.vx < -40 ? -1 : fly.vx > 40 ? 1 : me.dir;
    for (let i = 0; i < n; i++) {
      if (!fly.hits) me.squashing -= Math.min(1, Math.hypot(fly.vx, fly.vy) / 1600) * 65 * h; fly.vy += 2100 * h; fly.x += fly.vx * h; fly.y += fly.vy * h; me.rot += fly.spin * h; const low = fly.ground - H * (0.72 + 0.28 * Math.abs(Math.cos(me.rot)));
      if (fly.x < H || fly.x > innerWidth - H) { fly.x = clamp(fly.x, H, innerWidth - H); if (Math.abs(fly.vx) > 120) { me.squashing -= 5; if (!typing()) kit.sfx('boing', 0.6); kit.sparks(fly.x, fly.y, 6, ['#ffd34d', '#fff'], 0.5); } fly.vx *= -0.55; fly.spin *= -0.6; }
      if (fly.y >= low && fly.vy >= 0) {
        fly.y = low; if (fly.vy > 170) { const hard = Math.min(1, fly.vy / 900), keys = under(fly.x, fly.ground - 4); fly.hits++; if (keys) { fly.back = true; dip.v += 420 * hard; tilt.v += clamp((fly.x - shown[0]) / 150, -1, 1) * 70 * hard; mash(keys); } if (fly.vy > 430) loseHat(fly.vx * 0.55, -300 - 260 * hard); me.squashing += 4 + hard * 6; kit.puff(fly.x, fly.ground, 0.3 + hard * 0.5, '#c9b08c'); if (!typing()) kit.sfx(fly.hits === 1 ? 'land' : 'boing', fly.hits === 1 ? 0.5 : 0.5 + hard * 0.4); fly.vy *= keys ? -0.58 : -0.4; fly.vx *= 0.72; fly.spin = mix(fly.spin, fly.vx / H, 0.7); } else { fly.vy = 0; fly.vx *= Math.exp(-3.4 * h); const up = Math.round(me.rot / TAU) * TAU; fly.spin += ((Math.abs(fly.vx) > 130 ? 0 : 130 * (up - me.rot)) - 13 * (fly.spin - (Math.abs(fly.vx) > 130 ? fly.vx / H : 0))) * h; }
      }
    }
    me.x = fly.x - Math.sin(me.rot) * H; me.y = fly.y + Math.cos(me.rot) * H; const high = clamp((fly.ground - fly.y) / 400, 0, 1), k = Math.sin(now / 70); g.fillStyle = `rgb(0 0 0 / ${0.2 * (1 - high * 0.7)})`; g.beginPath(); g.ellipse(fly.x, fly.ground, 42 * (1 - high * 0.5), 6 * (1 - high * 0.5), 0, 0, TAU); g.fill();
    me.look = fly.hits ? FACES.out : FACES.shocked; me.yawn = fly.hits ? 0 : 0.6; me.pose = fly.hits ? { ...SIT, armF: [1.2, 1.6], armB: [-1, -1.4] } : { lean: 0, armF: [2.2 + k * 0.6, 2.5], armB: [-2.2 + k * 0.6, -2.5], legF: [0.9 + k * 0.4, 0.4], legB: [-0.7 + k * 0.4, -0.5] };
    if (fly.vy === 0 && Math.abs(fly.vx) < 26 && Math.abs(me.rot - Math.round(me.rot / TAU) * TAU) < 0.06) { me.rot = me.yawn = 0; me.y = fly.ground; if (fly.back || under(me.x, me.y - 4)) { chair = null; rest = [me.x, me.y]; } else { chair = [me.x / innerWidth, me.y / innerHeight]; rest = seat(); } fly = null; feeling = { key: 'dizzy', from: now, until: now + 2100 }; if (!typing()) kit.sfx('birds'); }
  }
  // ---------- Things that touch ----------
  // The key, or else the wood, of his keyboard at a place on screen. Never on it, never in the way: null.
  const under = (x, y) => { if (!deck) return null; const hit = document.elementsFromPoint(x, y).find((e) => board.contains(e) && e.closest('.deck')); return hit ? hit.closest('[data-key]') ?? hit : null; };
  // He comes down on the keys, and several go down at once.
  function mash(near) { const c = near.getBoundingClientRect(), all = [...board.querySelectorAll('[data-key]')].map((k) => { const r = k.getBoundingClientRect(); return [Math.hypot(r.x - c.x, r.y - c.y), k.dataset.key]; }).sort((a, b) => a[0] - b[0]); const now = performance.now(); all.slice(0, 4).forEach(([, code], i) => { keyAt(code).classList.add('down'); down.set(code, now + i * 35); }); click(); }
  // The keyboard runs into him: slowly it shoves him along, fast it bowls him over.
  function bump(now, dt) {
    const { me } = kit, v = Math.hypot(...speed); if (v < 25 || fly) { const at = `${Math.round(me.x)} ${Math.round(me.y)} ${deck} ${board.querySelector('.stage').dataset.at}`; if (at !== touchedAt) { touchedAt = at; touching = Boolean(under(me.x, me.y - 6)); } return; } const on = Boolean(under(me.x, me.y - 6)); if (!on) { touching = false; return; } if (touching && v < 520) return; // he was already on it: then it slides under him
    if (v > 520 && now > safeAt) { const H = tallness(); safeAt = now + 1800; touching = true; asleep = false; stirred = now; me.voiceAt = null; dropHat(); hands.clear(); me.grab = null; feeling = null; script = []; fly = { x: me.x, y: me.y - H, vx: clamp(speed[0] * 0.75, -1100, 1100), vy: -430 + clamp(speed[1] * 0.3, -350, 100), spin: clamp(speed[0] / 130, -10, 10), ground: clamp(me.y + clamp(speed[1] * 0.12, -60, 60), 200, lowest()), hits: 0, back: true }; feels(-0.15); kit.sparks(me.x, me.y - H, 9, ['#ffd34d', '#fff'], 0.7); if (!typing()) kit.sfx('boing', 1); remark('bowled', 1500); return; }
    me.x = clamp(me.x + (speed[0] * dt) / 1000, 45, innerWidth - 45); me.y = clamp(me.y + (speed[1] * dt) / 1000, 170, lowest()); rest = [me.x, me.y]; me.speed.lean = (me.speed.lean ?? 0) + Math.sign(speed[0] || 1) * me.dir * 0.12; if (now - puffed > 140) { puffed = now; kit.puff(me.x, me.y, 0.16, '#c9b08c'); }
  }
  // When the keyboard comes down, everything near it hops: him, and the events under it.
  function quake(power) {
    if (seated && !fly && !kit.me.held && rest && shown && Math.hypot(rest[0] - shown[0], rest[1] - shown[1]) < 520) hop.v += 190 * power; const { zoom } = spots(), b = box(turn), [x, y] = shown;
    for (const chip of kit.chips()) { const r = Marks.restBox(chip); if (r.right > x + b.left * zoom - 30 && r.left < x + b.right * zoom + 30 && r.bottom > y + b.top * zoom - 30 && r.top < y + b.bottom * zoom + 30) kit.hit(chip, [r.x + rand(-0.3, 0.3) * r.w, r.bottom], [rand(-0.3, 0.3), -1], rand(70, 120) * power); }
  }

  // ---------- His hat ----------
  // A hard knock sends it flying. Once he's himself again he stretches out an arm and puts it back on. lid: the hat while it's off.
  const hatSize = () => kit.me.size * 0.64 * 1.95, crown = () => [kit.me.x + 2 * kit.me.dir, kit.me.y - 67 * kit.me.size * 0.64];
  function loseHat(vx, vy, from = null) { const { me } = kit; if (lid || me.bare || !Toon?.hat || Draw.style === 'stick') return; const [x, y] = fly ? [fly.x + Math.sin(me.rot) * 25, fly.y - Math.cos(me.rot) * 25] : from ?? crown(); me.bare = true; const way = me.x < 260 ? 1 : me.x > innerWidth - 260 ? -1 : Math.sign(vx) || 1; lid = { x, y, vx: from ? vx : way * clamp(Math.abs(vx), 230, 420), vy, rot: me.rot, spin: rand(5, 9) * (Math.random() < 0.5 ? -1 : 1), ground: clamp((fly?.ground ?? floor()) + rand(-6, 16), 180, lowest()), down: 0, hand: null, t0: 0, size: hatSize() }; }
  function hatFalls(now, dt) {
    if (!lid) return; const { g } = kit, s = lid.size, n = Math.max(1, Math.ceil(dt / 6)), h = dt / 1000 / n;
    if (!lid.hand) lid.size = mix(lid.size, hatSize(), 1 - Math.exp(-dt / 220)); // it fits him again once he has shrunk
    if (!lid.hand) for (let i = 0; i < n; i++) {
      const flat = Math.abs(Math.cos(lid.rot)), drag = lid.vy > 0 ? 2.6 * flat : 0.6; lid.vy += (1500 - drag * lid.vy) * h; lid.vx *= Math.exp(-1.1 * h); lid.x += lid.vx * h; lid.y += lid.vy * h; lid.rot += lid.spin * h; // it sails when it's flat
      if (lid.x < 50 || lid.x > innerWidth - 50) { lid.x = clamp(lid.x, 50, innerWidth - 50); lid.vx *= -0.6; }
      if (lid.y >= lid.ground - 4 * s) { lid.y = lid.ground - 4 * s; if (lid.vy > 130) { lid.vy *= -0.36; lid.spin *= 0.5; lid.vx *= 0.7; if (!typing()) kit.sfx('land', 0.2); kit.puff(lid.x, lid.ground, 0.2, '#c9b08c'); } else { lid.vy = 0; lid.vx *= Math.exp(-6 * h); const up = Math.round(lid.rot / TAU) * TAU; lid.spin += (150 * (up - lid.rot) - 11 * lid.spin) * h; if (Math.abs(lid.vx) < 12 && Math.abs(lid.spin) < 0.3) lid.down ||= now; } } // wobbles till it lies still
    }
    if (!lid.hand) { const far = clamp((lid.ground - lid.y) / 300, 0, 1); g.fillStyle = `rgb(0 0 0 / ${0.2 * (1 - far * 0.7)})`; g.beginPath(); g.ellipse(lid.x, lid.ground, 19 * s * (1 - far * 0.4), 5, 0, 0, TAU); g.fill(); } Toon.hat(g, lid.x, lid.y, lid.rot, s);
  }
  function dropHat() { if (lid?.hand) Object.assign(lid, { hand: null, down: 0, vx: 0, vy: 0 }); }
  function fetchHat(now) {
    const { me } = kit; if (!lid) return; if (feeling || moving || hands.size || typing()) return dropHat(); if (!lid.hand && !(lid.down && now - lid.down > 350)) return; const home = lap('armF');
    if (!lid.hand) { lid.hand = [...home]; lid.t0 = now; lid.from = [lid.x, lid.y]; if (!typing()) kit.sfx('stretch'); } const p = (now - lid.t0) / 480, top = crown(); me.peek = clamp(((lid.x - me.x) * me.dir) / 200, -1, 1); me.high = 0.7; me.look = FACES.stern; me.paci = false; ideaAt = Math.max(ideaAt, now + 2500);
    if (p < 1) lid.hand = [mix(home[0], lid.from[0], ease(p)), mix(home[1], lid.from[1], ease(p)) - Math.sin(p * Math.PI) * 26];
    else { const q = Math.min(1, (p - 1) / 0.85), e = q * q * (3 - 2 * q); lid.size = mix(lid.size, hatSize(), q); lid.x = mix(lid.from[0], top[0], e); lid.y = mix(lid.from[1], top[1], e) - Math.sin(q * Math.PI) * 38; lid.rot = Math.sin(q * Math.PI) * -0.5 * me.dir; lid.hand = [lid.x, lid.y]; if (q === 1) { lid = null; me.bare = false; me.grab = null; me.squashing += 5; me.flopping += 5; if (!typing()) kit.sfx('pop'); if (!talks() && Math.random() < 0.7) remark('hat', 1500); return; } }
    me.grab = { armF: lid.hand }; me.slack = null;
  }
  // No time to pick it up: it hops back on by itself.
  function wearHat() { if (!lid) return; const { x, y, rot } = lid, up = Math.round(rot / TAU) * TAU, s = hatSize(), { me } = kit; lid = null; kit.effect(300, (p) => { const [a, b] = crown(), e = ease(p); if (p === 1) { me.bare = false; me.squashing += 3; } else Toon.hat(kit.g, mix(x, a, e), mix(y, b, e) - Math.sin(p * Math.PI) * 50, mix(rot, up, e), s); }); }

  // ---------- What he makes of your hand ----------
  // He watches how the mouse comes at him. After you've been mean he ducks when it's fast; once he adores you he leans in.
  function sense(now, dt) {
    const at = kit.pointer; if (!at || !dt) return; const { me } = kit, was = paw.at ?? at, middle = [me.x, me.y - 32 * me.size], far = (p) => Math.hypot(p[0] - middle[0], p[1] - middle[1]), v = ((far(was) - far(at)) / dt) * 1000; paw.v = mix(paw.v, v, 1 - Math.exp(-dt / 45)); paw.at = [...at]; paw.far = far(at); if (paw.v > 60 || paw.v < -60) paw.moved = now;
    if (heart < 0.02 && paw.v > 650 && paw.far < 240 && !feeling && !moving && now > paw.shy) { paw.shy = now + 2600; asleep = false; stirred = now; feeling = { key: 'flinch', from: now, until: now + 1150 }; me.squashing += 5; if (Math.random() < 0.55) remark('flinch', 1400); }
  }
  // Tears are real drops: they roll off, splash on the ground and leave a puddle that dries.
  function weep(now, dt) {
    const { me, g } = kit, crying = feeling?.key === 'cry', hurting = feeling?.key === 'hurt'; wet = clamp(wet + (crying ? dt / 2600 : hurting ? dt / 9000 : -dt / 14_000), 0, 1); if (wet < 0.01) { pool = null; return; } if (crying || hurting || !pool) pool = [me.x + 12 * me.dir, me.y]; const [px, py] = pool;
    g.fillStyle = `rgb(108 195 242 / ${0.5 * Math.min(1, wet * 2)})`; g.beginPath(); g.ellipse(px, py + 3, 18 + 46 * wet, 3 + 6 * wet, 0, 0, TAU); g.fill(); g.fillStyle = `rgb(255 255 255 / ${0.5 * wet})`; g.beginPath(); g.ellipse(px + 14, py + 1, 9 * wet, 1.6 * wet, 0, 0, TAU); g.fill();
    if ((crying || hurting) && now > dripAt) { dripAt = now + (crying ? rand(40, 90) : rand(420, 700)); const side = Math.random() < 0.5 ? -1 : 1, s = me.size * 0.64; World.add({ shape: 'drop', color: '#6cc3f2', x: me.x + (5 + side * 14) * s * 0.8 * me.dir, y: me.y - 44 * s, vx: side * (crying ? rand(50, 190) : rand(5, 20)), vy: crying ? rand(-240, -80) : 10, size: rand(2.2, 3.8), weight: 0.8, drag: 0.3, bounce: 0.12, vturn: 0, floor: me.y + rand(-3, 9), life: 1.6 }); }
    if (!crying && !hurting && wet > 0.25 && now > sobAt) { sobAt = now + rand(1500, 2600); hop.v += 95; me.squashing -= 4; me.speed.lean = (me.speed.lean ?? 0) - 1.6; } // the hiccups that come after
  }
  const event = () => kit.upcoming().find((e) => !gone.has(Marks.keyOf(e.chip)));
  const left = () => Math.max(0, Math.ceil((ends - Date.now()) / 60_000));
  // ---------- How he feels ----------
  // heart: from -1 (you're mean) to 1 (he adores you); it slowly goes back to content. pep: how fast you're typing, 0 to 1.
  // hot: how long you've kept that up. stirred: when he last had something to do; leave him alone and he nods off.
  let heart = 0.3, pep = 0, hot = 0, stirred = 0, asleep = false, fly = null, eyes = 0, puffed = 0;
  let sulkAt = 0, facing = 1, placedAt = 0, touchedAt = '', doing = null; // doing: which habit he is in the middle of
  let wentAt = 0, edgeAt = 0; // when your mouse left the window, and when he may run after it again
  let lid = null, touching = false, safeAt = 0, hop = { at: 0, v: 0 }, wet = 0, pool = null, dripAt = 0, sobAt = 0, dart = { x: 0, y: 0, next: 0 }, paw = { at: null, v: 0, far: 1e4, moved: 0, shy: 0, hug: 0 }; // hop: a jolt lifts him. wet: how much he has cried. dart: small jumps of his eyes. paw: your mouse
  const feels = (change) => { heart = clamp(heart + change, -1, 1); };
  // How he feels when he says it; joy if it isn't here.
  const MOODS = { eyes: 'sad', bye: 'sad', hurt: 'sad', cry: 'sad', poke: 'shocked', carried: 'shocked', mash: 'shocked', caught: 'joy', moved: 'cross', tantrum: 'cross', no: 'cross', nag: 'cross', nap: 'sleepy', pet: 'sleepy', milk: 'sleepy', soothed: 'sad', phone: 'cross', thrown: 'shocked', bowled: 'shocked', flinch: 'sad', hug: 'sleepy', hat: 'joy', landed: 'cross', sulk: 'cross', phew: 'sleepy', woke: 'shocked' }; let mood = 'joy';
  // While you type, the only sound is the keys: he says his lines in the bubble, without a voice.
  const typing = () => performance.now() - keyedAt < 2500;
  // Says a line. One in parts is a little act: he says the next part when he's done with this one.
  function remark(key, ms = 2300, text = null, how = '') { // how: 'loud' even while you type, or only his 'lips'
    if (key) mood = MOODS[key] ?? 'joy';
    const [said, ...more] = (text ?? Banter.line(key, prefs().humor, { task: event() ? kit.short(event().chip) : undefined, n: left(), me: prefs().name })).split('|');
    if (text === null) script = more; const time = Math.max(ms, 800 + said.length * 50); const mute = how === 'lips' || (how !== 'loud' && typing()); if (!mute) noisy = true; (mute ? kit.mouth : kit.say)(said, time, false, '', kit.me.young ? [1.12, 1.6] : [1, 1], mood); quietAt = performance.now() + time + (more.length || script.length ? 60 : 900);
  }
  // Which actor has a recording of this line, or null: then he only moves his lips.
  const actor = (text) => { const who = prefs().voice; return Voice.recorded(text, who) ? who : null; };
  const talks = () => Boolean(kit.me.line?.mouth?.live?.()); // he's still saying something out loud
  const goOn = (now) => { if (script.length && now > quietAt - 40 && !talks()) { const [line, ...rest] = script; script = rest; remark(null, 1500, line); return true; } return false; };

  // ---------- The keyboard ----------
  const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
  const cap = (id, sign, act, className = '') => { const b = el('button', { type: 'button', className, onclick: () => { act(); b.blur(); label(); } }, icon(sign), el('span')); caps.set(id, b); return b; };
  function open() {
    caps = new Map(); const keys = el('div', { className: 'deck' }), habits = el('div', { className: 'panel habits', hidden: true }), knobs = el('div', { className: 'panel knobs', hidden: true }), mixer = kit.soundPanel(), inKnobs = kit.soundPanel(); speakers = [mixer, inKnobs]; // the sound controls have their own button, and are in Settings too
    for (const [row, ...extra] of ROWS) keys.append(el('div', { className: 'row' }, ...[...row].map((c) => key(`${/\d/.test(c) ? 'Digit' : 'Key'}${c}`, c)), ...extra.map((code) => key(code, SIGNS[code]))));
    keys.append(el('button', { type: 'button', className: 'turn', title: 'Turn me', ariaLabel: 'Turn the keyboard', onclick: (e) => { if (!e.detail) quarter(); } }, el('span'))); // a dial in the wood: click for a quarter turn, or turn it
    for (const [id, name, sign] of HABITS) { habits.append(cap(id, sign, () => ask(id))); caps.get(id).lastChild.textContent = name; }
    const name = el('input', { type: 'text', maxLength: 20, value: prefs().name, placeholder: 'Your name', ariaLabel: 'What he calls you', autocomplete: 'off', spellcheck: false });
    name.onchange = () => { const mine = name.value.trim(); if (mine === prefs().name) return; change({ name: mine }); if (!board) return; board.classList.remove('asking'); if (mine) show(null); if (mine) remark('named'); }; name.onkeydown = (e) => { if (e.key === 'Enter') name.blur(); };
    knobs.append(cap('often', 'clock', () => { change({ often: (often() % 4) + 1 }); plan(); }), cap('mess', 'broom', () => { change({ mess: !prefs().mess }); if (!prefs().mess) sweep(); remark(prefs().mess ? 'messy' : 'tidied'); }), cap('level', 'flame', () => { const was = clamp(prefs().level, 1, 4); change({ level: (was % 4) + 1 }); remark(prefs().level > was ? 'worse' : 'meek'); plan(); }), cap('humor', 'poster', () => { change({ humor: next(HUMORS, prefs().humor) }); remark('bored'); }), cap('keys', 'sound', () => { change({ keys: next(KEYS, prefs().keys) }); click(); }), cap('voice', 'note', () => { change({ voice: next(VOICES, prefs().voice) }); kit.hush(); remark('hello'); }), cap('center', 'target', center), el('label', {}, 'He calls you', name), el('output'), inKnobs, el('div', { className: 'beyond' }, cap('beyond', 'window', () => { change({ beyond: next(BEYOND, prefs().beyond) }); remark(prefs().beyond === 'off' ? 'meek' : 'worse'); }), el('p', {}, 'On your other screens he can mock your typing or follow your mouse. He only learns how many keys you press, never which. Keep the calendar visible. ', el('b')))); askHelper();
    board = el('div', { id: 'vellum-buddy-keyboard', role: 'toolbar', ariaLabel: 'Cowork' }, el('div', { className: 'stage' }, el('div', { className: 'plane' }, keys)), el('div', { className: 'dock' }, habits, knobs, el('div', { className: 'panel mixer', hidden: true }, mixer), el('button', { type: 'button', className: 'shut', title: 'Close', ariaLabel: 'Close', hidden: true, onclick: (e) => { e.currentTarget.blur(); show(null); } }, icon('close')),
      el('div', { className: 'front' }, cap('deck', 'keyboard', () => { lay(!deck); if (deck) remark('letters'); }), cap('tray', 'tongue', () => show(tray === 'habits' ? null : 'habits')), cap('kill', 'dynamite', () => ask('kill')), cap('wild', 'dice', () => { change({ wild: !prefs().wild }); remark(prefs().wild ? 'wild' : 'meek'); plan(); }), cap('undo', 'undo', () => { revive(); remark('back'); }), cap('knobs', 'sliders', () => show(tray === 'knobs' ? null : 'knobs')), cap('leave', 'door', () => { done = 'bye'; }), cap('mixer', 'sound', () => show(tray === 'mixer' ? null : 'mixer')), cap('mute', 'mute', () => kit.toggleSound(), 'mute'))));
    board.onpointerdown = (e) => { if (e.target.closest('input')) return; e.preventDefault(); if (e.button === 0) hold(e); }; // preventDefault leaves the cursor in the text you're writing
    document.body.append(board); kit.me.floor = ground0; deck = true; tray = null; place(); thump(0.6); label();
    board.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }); // holding Enter on the dial would save dozens of times
    addEventListener('keydown', typed, true); addEventListener('keyup', released, true); addEventListener('blur', letGo);
  }
  const key = (code, sign) => { const k = el('i', {}, el('b', { textContent: sign })); k.dataset.key = code; return k; };
  const keyAt = (code) => board?.querySelector(`[data-key="${code}"]`);
  // Where a key is on screen, or null when the keyboard is off: a folded key still has a place in the layout.
  function spotOf(code) { if (!deck) return null; const r = keyAt(code)?.getBoundingClientRect(); return r?.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }
  // Puts the keyboard down or away, and opens one of the three panels.
  function lay(out) { if (deck === out) return; deck = out; board.classList.toggle('folded', !deck); letGo(); down.clear(); board.querySelectorAll('.down').forEach((k) => k.classList.remove('down')); if (!deck) for (const h of hands.values()) { h.state = 'home'; h.t0 = performance.now(); } if (!deck && order === null && (doing === 'mock' || doing === 'nap')) order = 'back'; if (deck && playing && !chair) rest = null; kit.sfx(deck ? 'unfold' : 'whoosh'); label(); }
  // With a list of buttons open he moves up if he can. Where there's no room, he lets your clicks through to them.
  function giveWay() { kit.me.through = Boolean(tray && kit.me.y > lowest() + 12); } // buddy.js reads it on every frame
  // Whether he can notice your other screens at all. Asked again each time you open Settings: you may have just installed the helper.
  const askHelper = () => Away.news().then((text) => { const line = board?.querySelector('.beyond b'); if (line) line.textContent = text; });
  const covered = (spot) => { if (!tray || !spot) return false; const r = board.querySelector(`.panel.${tray}`).getBoundingClientRect(); return spot[0] > r.left - 12 && spot[0] < r.right + 12 && spot[1] > r.top - 12 && spot[1] < r.bottom + 12; }; // is this key under an open list? Then his arms stay off it
  function show(which) { if (which === 'knobs') askHelper(); tray = which; for (const name of ['habits', 'knobs', 'mixer']) board.querySelector(`.panel.${name}`).hidden = tray !== name; board.querySelector('.shut').hidden = !tray; if (playing && deck) rest = null; kit.sfx('pop'); label(); }
  function label() {
    if (!board) return; const p = prefs(), set = (id, text, on) => { const b = caps.get(id); if (b.lastChild.textContent !== text) b.lastChild.textContent = text; if (on !== undefined && b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', on); };
    set('deck', 'Keyboard', deck); set('tray', 'Annoy me', tray === 'habits'); set('kill', 'Get rid of it'); set('wild', 'Unpredictable', p.wild); set('undo', 'Bring it back'); set('center', 'Center it'); set('knobs', 'Settings', tray === 'knobs'); set('leave', 'Go away'); for (const s of speakers) s.sync(); set('mixer', 'Sound', tray === 'mixer'); set('mute', kit.sound ? 'Mute all' : 'Muted', !kit.sound); caps.get('mute').title = kit.sound ? 'Mute everything' : 'Turn the sound back on'; if (caps.get('undo').hidden !== !gone.size) caps.get('undo').hidden = !gone.size;
    set('often', `Antics: ${pace()[0]}`); set('mess', `Leave a mess: ${p.mess ? 'On' : 'Off'}`, p.mess); set('level', `Annoyance: ${level()[0]}`); set('humor', `Humor: ${HUMORS.find(([id]) => id === p.humor)?.[1] ?? 'Sarcastic'}`); set('keys', `Keys: ${KEYS.find(([id]) => id === p.keys)?.[1] ?? 'Clack'}`);
    set('voice', `Voice: ${VOICES.find(([id]) => id === p.voice)?.[1] ?? 'Button, a boy'}`); set('beyond', `Other screens: ${BEYOND.find(([id]) => id === p.beyond)?.[1] ?? 'Off'}`); const time = `${left()} min left`, out = board.querySelector('output'); if (out.textContent !== time) out.textContent = time;
  }
  function close() {
    if (!board) return; kit.settle(); tray = null; giveWay(); const old = board; board = null; old.style.pointerEvents = 'none'; if (old.dataset.packed) old.remove(); else old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).onfinish = () => old.remove();
    revive(); fall?.cancel(); fall = null; removeEventListener('keydown', typed, true); removeEventListener('keyup', released, true); removeEventListener('blur', letGo);
  }

  // ---------- Your typing ----------
  const standIns = new Map(); // keys his board doesn't have, and the ones he hits instead
  const NOT_TEXT = /^(checkbox|radio|range|color|button|submit|reset|file|image)$/, CHOICES = 'button, a, input, summary, ' + ['button', 'link', 'checkbox', 'radio', 'switch', 'tab', 'option', 'combobox', 'treeitem'].map((r) => `[role="${r}"]`).join(', ') + ', [role^="menuitem"]';
  // Whether you're writing something there. A checkbox is an input too, but not a place to write.
  const inText = ({ target: t }) => Boolean(t?.isContentEditable || t?.closest?.('textarea, select') || (t?.closest?.('input') && !NOT_TEXT.test(t.type)));
  // What happens to a key: 'leave' it alone, 'copy' it (you're writing, and he imitates you) or 'take' it from Google.
  function verdict(e) {
    if (!e.key || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.target?.type === 'password') return 'leave';
    if (e.key.length !== 1 && !['Backspace', 'Delete', 'Enter'].includes(e.key)) return 'leave';
    if (inText(e)) return 'copy'; return /^( |Enter)$/.test(e.key) && e.target?.closest?.(CHOICES) ? 'leave' : 'take'; // Space and Enter still work on buttons, menus and checkboxes
  }
  const letGo = () => { held.clear(); standIns.clear(); };
  const released = (e) => { held.delete(standIns.get(e.code) ?? e.code); standIns.delete(e.code); if (e.key === 'Meta') letGo(); }; // a Mac doesn't say when a key is let go while ⌘ is down
  function typed(e) {
    const what = verdict(e); if (what === 'leave') return;
    if (!deck) { keyedAt = stirred = performance.now(); if (noisy) { noisy = false; kit.hush(); } return; } // without his keyboard he only keeps quiet while you write
    if (what === 'take') { e.preventDefault(); e.stopImmediatePropagation(); } // or Google would take a letter as a shortcut: Backspace deletes an event
    if (!e.repeat) standIns.set(e.code, press(e.code === 'Delete' ? 'Backspace' : e.code));
  }
  function press(code, far = false) { // far: you're typing in another app
    const now = performance.now(), all = [...board.querySelectorAll('[data-key]')].map((k) => k.dataset.key), want = keyAt(code) ? code : pick(all), quick = now - lastAt < 170;
    held.set(want, now); same = same[0] === want ? [want, same[1] + 1] : [want, 1]; lastAt = keyedAt = stirred = now; presses++; pep = Math.min(1, pep + 0.045); feels(0.0012);
    if (asleep) { asleep = false; feeling = { key: 'woke', from: now, until: now + 1100 }; kit.me.squashing -= 7; remark('woke', 1500); } if (noisy) { noisy = false; kit.hush(); } // cuts off whatever he was saying or doing
    if (prefs().wild && !seated && playing && order === null) { strike(want, now); if (milestone(++count)) cheer(); return want; } // Unpredictable: he's too busy to stop for your work
    if (order === null) order = 'back'; // drops whatever he was doing
    send(prefs().wild && Math.random() < 0.15 ? pick(all) : want, now); // sometimes he'd rather press another one
    if (milestone(++count)) { cheer(); return want; }
    // He has something to say about it
    if (now < quietAt || script.length) return want; const [, patience] = level(), chance = (k) => Math.random() < k / Math.sqrt(patience);
    if (far) { if (presses >= patience) { presses = Math.floor(rand(0, patience / 3)); remark(Math.random() < 0.7 ? 'elsewhere' : quick ? 'fast' : 'mock', 1500); } return want; } // he can't see what you're writing, so he doesn't pretend to
    if (held.size > 2 && chance(3)) remark('mash'); else if (same[1] === 4 && chance(3)) remark('stuck'); else if (want === 'Backspace' && chance(1.6)) remark('typo'); else if (want === 'Enter' && chance(2)) remark('enter');
    else if (presses >= patience) { presses = Math.floor(rand(0, patience / 3)); remark(quick && Math.random() < 0.3 ? 'fast' : Math.random() < 0.6 ? 'mock' : 'type', 1500); }
    return want;
  }
  // You're typing in another app. The helper only knows how many keys, so he makes up which: letters and the space bar.
  const LETTERS = [...'QWERTYUIOPASDFGHJKLZXCVBNM'].map((c) => `Key${c}`);
  function elsewhere(n) {
    if (!board || document.hidden || !calm) return; const now = performance.now(); if (!deck) { keyedAt = stirred = now; if (noisy) { noisy = false; kit.hush(); } return; }
    for (let i = 0; i < Math.min(n, 4); i++) setTimeout(() => { if (!board || !deck || !calm || document.hidden) return; const code = Math.random() < 0.16 ? 'Space' : pick(LETTERS.filter((c) => !held.has(c))); press(code, true); setTimeout(() => held.delete(code), 65); }, i * 28);
  }
  function click() { const id = prefs().keys, name = id === 'mix' ? pick(KEYS.filter((k) => k[2]))[2] : KEYS.find((k) => k[0] === id)?.[2]; if (name) kit.sfx(name); }
  // A hand comes down on a key.
  function strike(code, now) { const k = deck && keyAt(code); if (!k) return; k.classList.add('down'); down.set(code, now); if (code === 'Enter' && prefs().keys === 'type') kit.sfx('keyBell'); click(); kit.me.squashing += 0.5; kit.me.speed.lean = (kit.me.speed.lean ?? 0) + 0.45; dip.v += 42; if (shown) tilt.v += clamp((k.getBoundingClientRect().x - shown[0]) / 150, -1, 1) * 9; }
  function liftKeys(now) { for (const [code, at] of down) if ((!held.has(code) && now - at > 85) || now - at > 8000) { keyAt(code)?.classList.remove('down'); down.delete(code); held.delete(code); } }

  // ---------- His hands ----------
  // Each hand goes to a key in a little arc, holds it as long as you do, then hovers there for the next one. Only when both
  // are holding a key does he use his head and feet.
  const lap = (part) => { const { me } = kit, s = me.size * 0.64, x = { armF: 22, armB: 12, legF: 26, legB: 24, head: 3 }[part], y = { armF: 15, armB: 17, legF: 5, legB: 5, head: 48 }[part]; return [me.x + x * s * me.dir, me.y - y * s]; };
  function send(code, now) {
    const to = spotOf(code); if (!to) return; if (covered(to)) { strike(code, now); return; } const busy = (h) => h && (h.state === 'go' || (h.state === 'down' && held.has(h.code) && h.code !== code));
    const holding = (h) => (h?.state === 'down' || h?.state === 'go') && held.has(h.code) && h.code !== code, far = (part) => Math.hypot((hands.get(part)?.at ?? lap(part))[0] - to[0], (hands.get(part)?.at ?? lap(part))[1] - to[1]);
    const arms = ['armF', 'armB'], free = arms.filter((p) => !busy(hands.get(p))).sort((a, b) => far(a) - far(b) + (last.hand === a ? 70 : last.hand === b ? -70 : 0)); // takes turns, unless the other one is far away
    let part = free[0] ?? arms.filter((p) => !holding(hands.get(p))).sort((a, b) => hands.get(a).t0 - hands.get(b).t0)[0] ?? ['head', 'legF', 'legB'].find((p) => !busy(hands.get(p))); if (!part) return;
    const h = hands.get(part), from = h ? [...h.at] : lap(part); if (h?.state === 'go') strike(h.code, now); // you're too quick for him: that one is hit in passing
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]); hands.set(part, { code, from, at: from, t0: now, ms: clamp(46 + long * 0.11, 52, 105), high: 10 + Math.min(34, long * 0.12), state: 'go' }); last.hand = part;
  }
  const last = { hand: null, idea: null };
  function moveHands(now, dt) {
    const { me, g } = kit, grab = {}, slack = {}, near = (h, to, ms) => { const k = 1 - Math.exp(-dt / ms); h.at = [mix(h.at[0], to[0], k), mix(h.at[1], to[1], k)]; };
    for (const [part, h] of hands) {
      const up = part === 'head' ? 26 : part[0] === 'l' ? 5 : 4, spot = h.state === 'home' ? null : spotOf(h.code), to = spot && [spot[0], spot[1] - up];
      if (h.state !== 'home' && (!to || (h.state !== 'go' && covered(spot)))) { h.state = 'home'; h.t0 = now; }
      if (h.state === 'go') { const p = clamp((now - h.t0) / h.ms, 0, 1), e = ease(p); h.at = [mix(h.from[0], to[0], e), mix(h.from[1], to[1], e) - Math.sin(p ** 0.75 * Math.PI) * h.high]; if (p === 1) { h.state = 'down'; h.t0 = now; strike(h.code, now); if (part === 'head') kit.sparks(...spot, 6, ['#ffd34d', '#fff']); } }
      else if (h.state === 'down') { near(h, [to[0], to[1] + 4], 14); if (!held.has(h.code) && now - h.t0 > 75) { h.state = part === 'armF' || part === 'armB' ? 'hover' : 'home'; h.t0 = now; } }
      else if (h.state === 'hover') { near(h, [to[0] + Math.sin(now / 260 + (part === 'armF' ? 0 : 2)) * 3, to[1] - 17 + Math.sin(now / 190 + (part === 'armF' ? 0 : 1.6)) * 3], 55); if (now - lastAt > 1300) { h.state = 'home'; h.t0 = now; } }
      else { // lets go, and it snaps back like elastic
        const rest = lap(part); h.v ??= [0, 0]; for (const i of [0, 1]) [h.at[i], h.v[i]] = springy(h.at[i], h.v[i], rest[i], 17, 0.5, dt); if (Math.hypot(h.at[0] - rest[0], h.at[1] - rest[1]) < 7 && Math.hypot(...h.v) < 170) { hands.delete(part); me.squashing += 1.2; continue; }
      }
      if (h.state !== 'home') h.v = null; const root = lap(part), middle = [(root[0] + h.at[0]) / 2, (root[1] + h.at[1]) / 2]; h.mid ??= { at: [...middle], v: [0, 0] }; for (const i of [0, 1]) [h.mid.at[i], h.mid.v[i]] = springy(h.mid.at[i], h.mid.v[i], middle[i], 25, 0.24, dt); // the middle of the arm lags behind, and wobbles
      slack[part] = [clamp((h.mid.at[0] - middle[0]) * 1.5, -80, 80), clamp((h.mid.at[1] - middle[1]) * 1.5, -80, 80)]; grab[part] = h.at;
      const reach = Math.hypot(h.at[0] - root[0], h.at[1] - root[1]); if (reach > 30 && part !== 'head') { const up = clamp(spot ? spot[1] - h.at[1] : 24, 3, 60), end = [h.at[0] + 7 + up * 0.25, (spot ? spot[1] : h.at[1] + up) + 5], from = [root[0] + 6, root[1] + 16]; g.save(); g.lineCap = 'round'; g.strokeStyle = g.fillStyle = 'rgb(30 12 0 / 0.17)'; g.lineWidth = 11; g.beginPath(); g.moveTo(...from); g.quadraticCurveTo((from[0] + end[0]) / 2 + slack[part][0] * 0.4, (from[1] + end[1]) / 2 + 6, ...end); g.stroke(); g.beginPath(); g.ellipse(...end, 11 - up * 0.07, 7 - up * 0.05, 0, 0, TAU); g.fill(); g.restore(); } // his arms cast a shadow on the keys
    }
    me.grab = hands.size ? grab : null; me.slack = hands.size ? slack : null;
  }

  // ---------- Sitting beside it ----------
  const plan = () => { const [, seconds, wild] = pace(); ideaAt = performance.now() + 1000 * (prefs().wild ? wild : seconds) * rand(0.6, 1.3); }; // Unpredictable: one thing after another
  function sitting(now, dt) {
    const { me } = kit, [sx, sy] = (rest ??= seat()), k = 1 - Math.exp(-dt / 130), working = hands.size > 0 || now - lastAt < 1500, talking = Boolean(me.line); me.x = mix(me.x, sx, k); me.y = mix(me.y, sy, k); me.dir = facing = deck ? (shown && shown[0] < me.x ? -1 : 1) : kit.pointer && Math.abs(kit.pointer[0] - me.x) > 40 ? Math.sign(kit.pointer[0] - me.x) : facing; me.grow = SEAT; me.quick = false; place(dt); giveWay(); me.rot = Math.abs(me.rot) < 0.002 ? 0 : me.rot * Math.exp(-dt / 70); bump(now, dt); if (fly) return; sense(now, dt); weep(now, dt);
    hop.v -= 1500 * (dt / 1000); hop.at += hop.v * (dt / 1000); if (hop.at <= 0) { if (hop.v < -70) me.squashing += Math.min(5, -hop.v / 45); hop.at = 0; hop.v = 0; } me.lift = hop.at;
    me.cover = false; me.blink = false; me.yawn = 0; me.squashing += Math.sin(now / (asleep ? 900 : 620)) * dt * (asleep ? 0.02 : 0.011); // breathes
    heart += ((0.15 - heart) * dt) / 70000; pep *= Math.exp(-dt / 2500); if (pep > 0.5) hot += dt; if (now > dart.next) dart = { x: rand(-0.16, 0.16), y: rand(-0.14, 0.14), next: now + rand(500, 2300) };
    const look = (to, high = 0) => { const k = 1 - Math.exp(-dt / 48); eyes = mix(eyes, clamp(to + dart.x, -1, 1), k); me.peek = eyes; me.high = mix(me.high ?? 0, clamp(high + dart.y, -1, 1), k); }; me.pupil = mix(me.pupil ?? 1, moving || held.size > 2 ? 0.72 : 1 + clamp(heart, -0.3, 1) * 0.24, 1 - Math.exp(-dt / 260)); // eyes jump, they don't glide; pupils grow for someone he likes
    const s = me.size * 0.64, kick = Math.sin(now / 300), turn = Math.floor(now / 5200) % 5; me.voiceAt = [me.x + 8 * me.dir, me.y - 91 * s];
    if (moving) { me.grab = null; me.paci = false; me.look = heart < -0.4 ? FACES.furious : FACES.shocked; look(clamp((shown[0] - me.x) / 200, -1, 1) * me.dir); me.pose = { ...SIT, lean: 0.14, armF: [1.7 + kick * 0.15, 1.9], armB: [1.4 - kick * 0.15, 1.8] }; return; } // hey, that's his
    moveHands(now, dt); let pose = SIT; const target = hands.get(last.hand)?.at;
    if (working) { // his impression of you: nose in the air, head going from side to side
      const act = script.length || talking; pose = { ...SIT, lean: (act ? Math.sin(now / 165) * 0.13 : 0.1) + 0.04, legF: [1.42, 1.3 + Math.max(0, Math.sin(now / 120)) * 0.25], legB: [1.2, 1.36 + Math.max(0, -Math.sin(now / 120)) * 0.25] }; me.paci = false;
      const glum = heart < -0.3; pose.lean += Math.sin(now / 120) * 0.05 * pep;
      me.look = held.size > 2 ? FACES.shocked : act ? (Math.floor(now / 900) % 3 === 2 ? FACES.nyah : glum ? FACES.stern : FACES.smug) : pep > 0.55 ? { ...FACES.stern, tongue: 0.8 } : glum ? FACES.tired : FACES.joy; look(target ? clamp(((target[0] - me.x) * me.dir) / 420, 0, 1) : 0.4, target ? clamp((target[1] - me.y + 80) / 200, -0.6, 1) : 0); // his tongue is out when he has to hurry
    } else {
      if (hot > 6000 && now - lastAt > 1500 && !feeling && !talking) { hot = 0; feeling = { key: 'phew', from: now, until: now + 1900 }; remark('phew', 1700); } if (pep < 0.1) hot = 0;
      const quiet = now - Math.max(lastAt, stirred, 0), drowsy = clamp((quiet - 30_000) / 9000, 0, 1); me.paci = !talking; me.look = !talking ? FACES.calm : heart > -0.05 ? FACES.joy : mood === 'sad' || mood === 'shocked' ? FACES.puppy : FACES.stern; look(kit.pointer ? clamp((kit.pointer[0] - me.x) / 260, -1, 1) * me.dir : 0, kit.pointer ? clamp((kit.pointer[1] - me.y + 80) / 220, -1, 1) : 0);
      if (drowsy > 0 && !talking) { // nods off: a yawn, a few jerks, and he's gone
        const nod = drowsy < 1 ? Math.max(0, Math.sin(drowsy * 15)) ** 3 : 1; me.yawn = drowsy < 0.25 ? Math.sin((drowsy / 0.25) * Math.PI) : 0; me.paci = !me.yawn; me.look = FACES.tired; me.blink = drowsy === 1 || nod > 0.5; look(0); pose = { ...SIT, lean: 0.05 + nod * 0.3 + (drowsy === 1 ? Math.sin(now / 900) * 0.03 : 0), armF: [0.4, 0.7], armB: [0.2, 0.5] };
        if (drowsy === 1) { if (!asleep) { asleep = true; ideaAt = Math.max(ideaAt, now + 14_000); } if (now - puffed > 1500) { puffed = now; const x = me.x + 34 * me.dir, y = me.y - 62 * me.size, big = rand(15, 26); kit.effect(2400, (q) => write('z', x + q * 30 * me.dir + Math.sin(q * 7) * 6, y - q * 66, big * (0.6 + q * 0.6), '#5d7fa8', Math.sin(q * Math.PI))); } }
      } else if (heart < -0.35 && !talking) { // sulks with his back to you, and checks whether you're sorry
        const glance = now % 5200 < 1100; me.paci = false; me.dir *= glance ? 1 : -1; me.look = glance ? FACES.puppy : FACES.furious; look(glance ? 0.4 : 0.9); pose = { ...SIT, lean: 0.12, armF: [0.62, 2.15], armB: [0.5, 2.05] };
      } else if (heart > 0.55 && !talking) { // hums, and swings his legs
        me.look = FACES.joy; me.paci = false; pose = { ...SIT, lean: Math.sin(now / 380) * 0.13, armF: [0.55, 1.1 + kick * 0.15], armB: [0.2, 0.8 - kick * 0.15], legF: [1.42, 1.25 + Math.max(0, kick) * 0.5], legB: [1.2, 1.3 + Math.max(0, -kick) * 0.5] };
        if (now - puffed > 1300) { puffed = now; const x = me.x + rand(-30, 40), y = me.y - 66 * me.size, sign = pick(['♪', '♫']), color = pick(['#c9412f', '#d99a2b', '#1f5fa8']); kit.effect(1700, (q) => write(sign, x + Math.sin(q * 6) * 9, y - q * 55, 19, color, Math.sin(q * Math.PI))); }
      } else if (turn === 1) pose = { ...SIT, lean: Math.sin(now / 420) * 0.12, armF: [0.9 + kick * 0.25, 1.6], armB: [0.5 - kick * 0.25, 1.3], legF: [1.42, 1.35 + Math.max(0, kick) * 0.3], legB: [1.2, 1.36 + Math.max(0, -kick) * 0.3] }; // rocks and claps
      else if (turn === 3) { pose = { ...SIT, lean: -0.18, armF: [1.7 + kick * 0.2, 2.2 + kick * 0.3], legF: [1.6, 1.75], legB: [1.3, 1.6] }; } // grabs at the air
      else pose = { ...SIT, lean: 0.03 + Math.sin(now / 900) * 0.03 };
      if (me.paci && !drowsy && now - sucked > 4300 && now - lastAt > 8000) { sucked = now; if (level()[1] < 40) kit.sfx('suck'); }
    }
    if (!working && !drowsing(now) && !feeling && heart > 0.4) { const near = paw.far < 280 && now - paw.moved < 6000 ? 1 - paw.far / 280 : 0; if (near) pose = { ...pose, lean: pose.lean + clamp((paw.at[0] - me.x) / 130, -1, 1) * me.dir * near * 0.3 }; } // leans over to you
    me.pose = pose; if (feeling) feel(now); fetchHat(now);
  }
  const drowsing = (now) => now - Math.max(lastAt, stirred, 0) > 30_000;
  // One stretch of time in one of his habits. It ends early as soon as you want something else.
  const act = async (ms, step = () => {}) => { if (order !== null || done) return; noisy = true; await kit.play(ms, (p) => { if (!typing()) noisy = true; /* whatever sounds next is cut by your next key */ liftKeys(performance.now()); const enough = step(p, performance.now()) === true; if (Date.now() >= ends) done ??= 'over'; return enough || order !== null || Boolean(done); }); };
  const off = () => order !== null || Boolean(done);
  const finish = (step) => act(4000, (p, now) => { step?.(p, now); return !talks(); }); // lets him say all of his line before the next one
  const still = () => { const { me } = kit; Object.assign(me, { quick: false, grab: null, slack: null, after: null, hidden: null, voiceAt: null, rot: 0, lift: 0, shake: 0, mouth: null, blink: false, yawn: 0, paci: false, cover: false, peek: null, pose: STAND, look: FACES.calm }); };
  const stand = (size, y = Math.max(floor(), Math.min(innerHeight - 90, 60 + 68 * size))) => { const { me } = kit; me.grow = Math.min(size, (y - 60) / 68); me.y = mix(me.y, y, 0.3); me.x = mix(me.x, clamp(me.x, 34 * size, innerWidth - 34 * size), 0.12); };
  const home = async () => { const { me } = kit, [x, y] = seat();
    if (y - me.y > 200 && !done) { const top = me.y; me.voiceAt = null; await kit.play(420, (p) => { me.y = mix(top, y, p * p); me.look = FACES.shocked; me.pose = { ...STAND, armF: [2.3, 2.6], armB: [-2.3, -2.6] }; }); me.squashing += 8; kit.sfx('land', 0.7); kit.puff(me.x, y, 0.8, '#c9b08c'); } // down from the ceiling
    if (Math.hypot(me.x - x, me.y - y) > 40 && !done) { me.grow = 1.9; me.voiceAt = null; await kit.walkTo(x, y, 0.55); } };

  // ---------- Growing down, and up again ----------
  async function shave() {
    const { me } = kit, face = () => [me.x + 6 * me.dir * me.size, me.y - 66 * me.size]; me.dir = 1; me.grow = 1.7; remark('shave', 2300);
    await kit.play(650, (p) => { me.look = FACES.smug; const k = ease(p); me.pose = { ...STAND, armF: [mix(0.25, 1.35, k), mix(0.5, 2.75, k)], armB: [mix(-0.3, 1.05, k), mix(-0.1, 2.6, k)] }; });
    for (const pull of [1.3, 1.5]) { kit.sfx('stretch'); await kit.play(380, (p) => { const k = Math.sin(p * Math.PI); me.stache = 1 + (pull - 1) * k; me.shake = k * 1.6; me.look = FACES.stern; me.pose = { ...STAND, lean: -0.1 * k, armF: [1.35 + 0.12 * k, 2.75 - 0.3 * k], armB: [1.05, 2.6] }; }); }
    me.stache = 0; me.shake = 0; kit.sfx('rip'); const [x, y] = face(), vx = 260, vy = -620; me.look = FACES.shocked;
    kit.effect(1500, (p) => { const t = p * 1.5; Toon.moustache(kit.g, x + vx * t, y + vy * t + 900 * t * t, t * 11, me.size * 1.1); });
    await kit.play(420, (p) => { me.quick = true; me.pose = { ...STAND, lean: 0.16, armF: [mix(1.5, 1.9, p), mix(2.2, 1.7, p)], armB: [-0.4, -0.2] }; }); me.quick = false;
    await kit.play(300, (p) => { me.shake = p * 2; me.squash = 0.12 * p; }); me.shake = 0; kit.sfx('poof', 1); kit.puff(me.x, me.y - 40, 1.2, '#f3ead6'); kit.sparks(me.x, me.y - 50, 18, ['#ffd34d', '#fff', '#8fd3f7'], 0.9); me.young = 1; me.grow = 2.1; me.squashing -= 5;
    await kit.play(700, (p) => { me.look = p < 0.45 ? FACES.shocked : FACES.joy; me.lift = Math.abs(Math.sin(p * TAU)) * 16 * (1 - p); me.pose = { ...STAND, armF: [2.2, 2.6], armB: [-2.2, -2.6] }; }); me.lift = 0;
  }
  // The keyboard while he carries it, before it's put down.
  function toy(x, y, turn, size) { const { g } = kit; g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); g.lineJoin = 'round'; const box = (bx, by, w, h, r, color, line) => { g.beginPath(); g.roundRect(bx, by, w, h, r); g.fillStyle = color; g.strokeStyle = INK; if (line) { g.lineWidth = line; g.stroke(); } g.fill(); }; box(-50, -22, 100, 44, 7, '#7d5230', 4); for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) if (r < 3 || c === 0 || c === 8) box(-45 + c * 10.1, -18 + r * 9.4, 8.4, 7.4, 2, '#fff3da', 1); box(-34.9, 10.2, 69, 7.4, 2, '#fff3da', 1); g.restore(); }
  // Out of his pocket it comes, far too big to have been in there. He carries it over his head to the middle of the calendar and throws it down.
  async function unpack() {
    const { me } = kit, s = () => me.size * 0.64; let out = 0; me.dir = 1; await kit.play(520, (p) => { me.look = FACES.smug; me.pose = { ...STAND, lean: 0.12, armF: [0.25 + Math.sin(p * 26) * 0.1, -0.45] }; }); kit.sfx('boing', 1); // digs around
    const over = () => [me.x, me.y - (me.lift ?? 0) - 116 * s()], pocket = () => [me.x + 10 * s(), me.y - 18 * s()], at = () => [mix(pocket()[0], over()[0], out) + Math.sin(out * Math.PI) * 50, mix(pocket()[1], over()[1], out)];
    me.before = () => { const [x, y] = at(), w = 34 * (0.3 + out * 0.7) * s(); me.grab = { armF: [x + w, y + 12 * s()], armB: [x - w, y + 12 * s()] }; }; me.after = () => { const [x, y] = at(); toy(x, y, Math.sin(performance.now() / 130) * 0.07 + (1 - out) * -1.4, (0.25 + out * 0.95) * s()); };
    await kit.play(480, (p) => { out = ease(p); me.look = FACES.joy; me.pose = STAND; }); out = 1; me.voiceAt = null; me.grow = 1.9; await kit.walkTo(...seat(), 0.62); me.dir = 1;
    await kit.play(260, (p) => { me.pose = { ...STAND, lean: -0.22 * p }; }); const from = over(), { keys, zoom } = spots(), to = [keys[0], keys[1] - 130 * zoom]; me.before = me.after = null; me.grab = null; kit.sfx('whoosh'); me.pose = { ...STAND, lean: 0.35, armF: [1.7, 1.6], armB: [1.4, 1.5] };
    await kit.play(380, (p) => { toy(mix(from[0], to[0], p), mix(from[1], to[1], p * p) - Math.sin(p * Math.PI) * 70, p * TAU * 1.25, mix(1.2 * s(), 2.4 * zoom, p)); });
    open(); const stage = board.querySelector('.stage'); kit.sfx('unfold'); kit.sfx('land', 0.6); for (const side of [-90, 0, 90]) kit.puff(keys[0] + side * zoom, keys[1] - 20, 0.5, '#c9b08c');
    stage.animate([{ scale: zoom * 0.45, opacity: 0.6 }, { scale: zoom * 1.07, opacity: 1, offset: 0.45 }, { scale: zoom * 0.975, offset: 0.72 }, { scale: zoom }], { duration: 480, easing: 'ease-out' });
    await kit.play(300, (p) => { me.lift = Math.sin(p * Math.PI) * 26; me.pose = SIT; me.grow = SEAT; me.look = FACES.joy; }); me.lift = 0; me.squashing += 4; kit.sfx('boing', 0.7); // plops down
  }
  async function pack() {
    const { me } = kit; if (!board) return; const stage = board.querySelector('.stage'), r = stage.getBoundingClientRect(), { zoom } = spots(); board.dataset.packed = 'yes'; kit.sfx('whoosh'); board.classList.add('leaving');
    if (deck) stage.animate([{ scale: zoom, translate: '0 0' }, { scale: zoom * 1.05, translate: '10px -14px', offset: 0.25 }, { scale: 0.03, translate: `${me.x + 8 - r.x - r.width / 2}px ${me.y - 30 - r.bottom}px`, rotate: '-60deg', opacity: 0.6 }], { duration: 460, easing: 'ease-in', fill: 'forwards' }); await kit.play(460, () => { me.pose = { ...STAND, armF: [0.3, -0.4] }; me.grow = 2.1; });
  }
  // The moustache comes flying back, and with it the cowboy.
  async function regrow(quick = false) {
    const { me } = kit, from = [me.x + 420, -40]; me.grow = 1.7; me.paci = false; me.voiceAt = null; if (!quick) { me.look = FACES.shocked; me.pose = { ...STAND, armF: [2.1, 2.5] }; }
    let p1 = 0; me.after = () => { const e = p1 * p1; if (p1 < 1) Toon.moustache(kit.g, mix(from[0], me.x + 8 * me.size, e), mix(from[1], me.y - 44 * me.size, e), (1 - p1) * 12, me.size); }; await kit.play(quick ? 380 : 560, (p) => { p1 = p; me.dir = 1; });
    me.after = null; me.stache = 1; me.young = 0; me.grow = kit.SIZE; kit.sfx('slap'); kit.sfx('poof', 0); kit.puff(me.x, me.y - 40, 1.1, '#f3ead6'); me.squashing += 3; await kit.play(420, () => { me.look = FACES.stern; me.pose = { ...STAND, lean: -0.08 }; });
  }

  // ---------- His habits ----------
  const HABITS = [
    ['mock', 'Mock me', 'keyboard'], ['nag', 'Are we done?', 'clock'], ['eyes', 'Puppy eyes', 'eyes'], ['raspberry', 'Tongue out', 'tongue'], ['squirt', 'Squirt gun', 'drop'], ['knock', 'Knock', 'hand'], ['fog', 'Draw on glass', 'sparkle'],
    ['chase', 'Chase mouse', 'lasso'], ['sing', 'Sing', 'note'], ['roll', 'Roll around', 'auto'], ['prod', 'Poke event', 'dagger'], ['tantrum', 'Tantrum', 'burst'], ['nap', 'Nap', 'moon'],
    ['money', 'Count money', 'money'], ['planes', 'Paper planes', 'paper'], ['bubbles', 'Bubbles', 'bubbles'], ['milk', 'Milk break', 'milk'], ['phone', 'Call Mama', 'phone'], ['paint', 'Crayons', 'crayon'], ['dance', 'Dance', 'dance'], ['sneeze', 'Sneeze', 'puff'], ['slip', 'Banana', 'banana'], ['stampede', 'Cousins', 'horseshoe'], ['ceiling', 'Ceiling', 'upside'], ['edge', 'Find my mouse', 'window'], ['giant', 'Too close', 'magnifier'], ['any', 'Surprise me', 'dice'],
  ];
  const write = (text, x, y, size, color, alpha) => { const { g } = kit; g.save(); g.globalAlpha = clamp(alpha, 0, 1); g.font = `700 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#fff'; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); g.restore(); };
  // Things he plays with
  const inked = (d, color, width = 1.4) => { const { g } = kit, p = new Path2D(d); g.fillStyle = color; g.fill(p); g.strokeStyle = INK; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(p); };
  function bill(x, y, turn, size, face = 1) { const { g } = kit; g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size * (Math.abs(face) < 0.15 ? 0.15 : face)); inked('M-19-10H19V10H-19z', face < 0 ? '#86bb78' : '#9ccf8b'); g.strokeStyle = '#4d8a48'; g.lineWidth = 1; g.strokeRect(-15.5, -6.5, 31, 13); g.beginPath(); g.arc(0, 0, 5.4, 0, TAU); g.fillStyle = '#d9efcd'; g.fill(); if (face > 0) { g.fillStyle = '#35703a'; g.font = '800 9px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('$', 0, 3.2); } g.restore(); }
  function plane(x, y, turn, size) { const { g } = kit; g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, Math.abs(turn) > Math.PI / 2 ? -size : size); inked('M17 0L-14-12-8 0z', '#fff'); inked('M17 0L-8 0-12 8z', '#d5dbe6'); inked('M17 0L-8 0-7 12-2 5z', '#eef1f6'); g.restore(); }
  // What he's paid in. Every so many keys he celebrates, but without a sound: you're typing.
  const milestone = (n) => n === 100 || n === 250 || n === 500 || (n > 0 && n % 1000 === 0);
  function cheer() {
    const { me } = kit; script = []; remark(null, 2800, Banter.line('streak', prefs().humor, { n: count, me: prefs().name })); me.squashing += 5; kit.sparks(me.x, me.y - 90, 36, ['#ffd34d', '#ef2b55', '#1f5fa8', '#5c8a3a'], 1.3);
    for (let i = 0; i < 9; i++) { const x = me.x + rand(-20, 20), dx = rand(-170, 170), spin = rand(-2, 2), y = me.y - 100; kit.effect(rand(1700, 2500), (q) => { kit.g.globalAlpha = clamp((1 - q) * 4, 0, 1); bill(x + dx * OUT(q), y - 260 * q + 480 * q * q, Math.sin(q * 9 + spin) * 0.7, 0.9, Math.cos(q * 14 + spin)); }); }
  }
  // You stroke him: the mouse goes back and forth over him.
  function pet(e) {
    if (!seated || kit.me.held) return; const now = performance.now(), d = e.clientX - strokes.x; if (Math.abs(d) > 5) { const way = Math.sign(d); if (now - strokes.at > 700) strokes.turns = 0; if (way !== strokes.way) { strokes.turns++; strokes.at = now; } strokes.way = way; strokes.x = e.clientX; } if (strokes.turns < 4) return;
    const crying = feeling && feeling.key !== 'pet'; if (feeling?.key === 'pet') { feeling.until = Math.max(feeling.until, now + 900); feels(0.004); return; } if (crying) kit.hush(); pokes = 0; script = []; feels(0.4); asleep = false; stirred = now; feeling = { key: 'pet', from: now, until: now + 2600, heart: 0 }; kit.me.shake = kit.me.yawn = 0; ideaAt = Math.max(ideaAt, now + 6000); remark(crying ? 'soothed' : 'pet', 2300);
  }
  const antics = Antics({ get kit() { return kit; }, act: (...a) => act(...a), stand: (...a) => stand(...a), remark: (...a) => remark(...a), off: () => off(), leave: (...a) => leave(...a), loseHat: (...a) => loseHat(...a), inked, SIT, messy: () => prefs().mess, name: () => prefs().name.toUpperCase(), floor: () => floor(), deckAt: () => (deck ? shown : null), finish: (...a) => finish(...a) });
  const CRAZY = ['sneeze', 'slip', 'stampede', 'ceiling', 'giant'];
  const DO = {
    milk: antics.milk, bubbles: antics.bubbles, paint: antics.paint, sneeze: antics.sneeze, slip: antics.slip, stampede: antics.stampede, ceiling: antics.ceiling, giant: antics.giant,
    // Pretends to be you, on his own keyboard
    async mock() {
      lay(true); remark('mock', 1600); const all = [...board.querySelectorAll('[data-key]')].map((k) => k.dataset.key); let due = 0, was = performance.now(); const start = was;
      await act(9000, (p, now) => { const dt = Math.min(60, now - was); was = now; if (now > due) { due = now + rand(90, 210); const c = pick(all); held.set(c, now); send(c, now); setTimeout(() => held.delete(c), 60); lastAt = now; } goOn(now); sitting(now, dt); return !script.length && now - start > 1500 && now > quietAt - 500; });
      lastAt = 0;
    },
    async raspberry() { const { me } = kit; remark('raspberry', 1700); await act(900, () => { stand(4); me.look = FACES.smug; me.pose = STAND; }); if (off()) return; kit.sfx('raspberry');
      await act(1900, (p, now) => { stand(4.6); me.look = FACES.nyah; const w = Math.sin(now / 75) * 0.25; me.pose = { ...STAND, lean: Math.sin(now / 210) * 0.12, armF: [1.7, 2.9 + w], armB: [-1.7, -2.9 + w] }; if (Math.random() < 0.3) kit.sparks(me.x + 14 * me.size * me.dir * 0.64, me.y - 47 * me.size * 0.64, 1, ['#bfe6f7', '#e8f7fd'], 1.2, [me.dir, -0.2]); }); },
    // He follows your mouse with it, and that's what he hits
    async squirt() {
      const { me } = kit, aim = () => { const [x, y] = kit.pointer ?? [innerWidth * 0.6, innerHeight * 0.35]; return [clamp(x, 4, innerWidth - 4), clamp(y, 4, innerHeight - 4)]; }; let shots = 0, was = performance.now(), to = aim(), muzzle = null; remark('squirt');
      me.after = ([x, y]) => { const { g } = kit, s = me.size * 0.75, a = Math.atan2(to[1] - y, to[0] - x), flip = Math.abs(a) > Math.PI / 2; muzzle = [x + Math.cos(a) * 22 * s, y + Math.sin(a) * 22 * s]; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, flip ? -s : s); g.lineJoin = 'round'; const part = (d, color) => { const p = new Path2D(d); g.fillStyle = color; g.fill(p); g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke(p); }; part('M-5-1L3-1 1 9Q-3 11-6 8z', '#ff8a24'); part('M-7-9H13Q17-8 17-5T13-1H-7Q-9-5-7-9z', '#54c06a'); part('M17-6.500H22V-3.500H17z', '#ff8a24'); part('M-3-9C-4-16 8-16 7-9z', '#8fd3f7'); g.restore(); };
      await act(7000, (p, now) => { const dt = Math.min(60, now - was), goal = aim(), k = 1 - Math.exp(-dt / 45); was = now; to = [mix(to[0], goal[0], k), mix(to[1], goal[1], k)]; stand(3); me.look = FACES.joy; if (Math.abs(to[0] - me.x) > 25) me.dir = to[0] >= me.x ? 1 : -1; me.peek = 0.7;
        const up = clamp(Math.PI / 2 + Math.atan2(me.y - 30 * me.size - to[1], Math.abs(to[0] - me.x)), 0.45, 2.8); me.pose = { ...STAND, lean: -0.05, armF: [up, up] };
        if (muzzle && p > 0.1 && Math.floor(p * 16) > shots) { shots = Math.floor(p * 16); const from = muzzle; kit.sfx('squirt'); me.squashing += 0.8; me.speed.lean = (me.speed.lean ?? 0) - 1.2;
          kit.effect(240, (q) => { const { g } = kit, end = aim(), arc = Math.min(40, Math.hypot(end[0] - from[0], end[1] - from[1]) * 0.12); for (let i = 0; i < 9; i++) { const e = clamp(q * 1.35 - i * 0.04, 0, 1); if (!e || e === 1) continue; g.fillStyle = i % 2 ? '#8fd3f7' : '#5cb8e6'; g.beginPath(); g.arc(mix(from[0], end[0], e), mix(from[1], end[1], e) - Math.sin(e * Math.PI) * arc, 6 - i * 0.5, 0, TAU); g.fill(); } if (q === 1) splash(...end); }); } });
      me.after = null; me.peek = null;
    },
    // Throws his savings in the air
    async money() {
      const { me } = kit, wide = Math.min(420, innerWidth * 0.3); let thrown = 0; remark('money', 2800); kit.sfx('keyBell'); me.after = ([x, y]) => { for (let i = 0; i < 4; i++) bill(x + i * 2, y - 8 - i * 4, -0.2 + i * 0.12, me.size * 0.42); };
      await act(7000, (p, now) => { stand(3); const up = (now / 420) % 1; me.look = p > 0.5 ? FACES.joy : FACES.smug; me.pose = { ...STAND, lean: Math.sin(now / 300) * 0.08, armF: [1.4 + up * 1.2, 2.2 + up * 0.7], armB: [-1.4 - up, -2.4] };
        if (p < 0.88 && Math.floor(p * 34) > thrown) { thrown++; if (thrown % 3 === 0) kit.sfx('paper'); const from = [me.x + 20 * me.dir, me.y - 40 * me.size], to = rand(-wide, wide), sway = rand(3, 6), size = rand(0.8, 1.3), spin = rand(-2, 2); const flat = rand(-1.4, 1.4), drop = Math.min(rand(210, 440), lowest() - from[1]), land = [clamp(from[0] + to + rand(-20, 20), 20, innerWidth - 20), from[1] + drop]; if (prefs().mess) World.after(2.6, () => leave(() => bill(...land, flat, size, 0.55))); kit.effect(rand(2300, 3100), (q) => { kit.g.globalAlpha = clamp((1 - q) * 5, 0, 1); bill(from[0] + to * OUT(q) + Math.sin(q * sway * 3) * 22, from[1] - 330 * q + (330 + drop) * q * q, Math.sin(q * sway * 3 + spin) * 0.7, size, Math.cos(q * sway * 4)); }); } });
    },
    // Paper planes, aimed at your events
    async planes() {
      const { me } = kit; remark('planes', 2400); me.after = null;
      for (let i = 0; i < 5 && !off(); i++) {
        const near = kit.chips().filter((c) => { const b = Marks.boxOf(c); return b.y > 90 && b.y < innerHeight - 110 && b.x > 20 && b.x < innerWidth - 20; }), chip = near.length ? pick(near) : null, b = chip && Marks.restBox(chip), to = b ? [b.x, b.y] : [rand(80, innerWidth - 80), rand(120, 400)]; let gone = false;
        await act(1150, (p) => { stand(2.8); me.dir = to[0] >= me.x ? 1 : -1; me.look = p < 0.45 ? FACES.smug : FACES.joy; me.pose = { ...STAND, lean: p < 0.45 ? -0.15 : 0.16, armF: p < 0.45 ? [2.3, 2.9] : [1.5, 1.4], armB: [-0.5, 0.2] }; me.after = gone ? null : ([x, y]) => plane(x, y - 4, me.dir > 0 ? -0.3 : Math.PI + 0.3, 1.1);
          if (p > 0.45 && !gone) { gone = true; kit.sfx('paper'); const from = [me.x + 30 * me.dir, me.y - 45 * me.size], loop = rand(34, 60), at = (q) => { const e = clamp((q - 0.3) / 0.35, 0, 1), a = e * TAU; return [mix(from[0], to[0], q) + Math.sin(a) * loop * me0, mix(from[1], to[1], q) - Math.sin(q * Math.PI) * 90 - (1 - Math.cos(a)) * loop]; }, me0 = me.dir;
            kit.effect(1500, (q) => { const [x, y] = at(q), [nx, ny] = at(Math.min(1.02, q + 0.02)); kit.g.strokeStyle = 'rgb(120 130 150 / 0.45)'; kit.g.setLineDash([4, 6]); kit.g.lineWidth = 1.6; kit.g.beginPath(); for (let k = Math.max(0, q - 0.22); k < q; k += 0.012) kit.g.lineTo(...at(k)); kit.g.stroke(); kit.g.setLineDash([]); plane(x, y, Math.atan2(ny - y, nx - x), 1.1); if (q === 1) { kit.sfx('tap'); kit.puff(x, y, 0.3, '#fff'); leave(() => plane(x, y + 3, me0 > 0 ? 0.5 : Math.PI - 0.5, 1.1)); if (chip?.isConnected) kit.hit(chip, to, [me0, 0.3], 150); } }); } });
      }
    },
    // Reports you to Mama, on a toy phone
    async phone() {
      const { me } = kit; const ear = () => [me.x - 11 * me.size * me.dir, me.y - 35 * me.size];
      me.after = () => { const { g } = kit, s = me.size * 0.62, [x, y] = ear(); g.save(); g.translate(x, y); g.scale(-s * me.dir, s); g.rotate(0.3); g.lineJoin = 'round'; for (const [color, w] of [[INK, 11], ['#ef4d5a', 7.5]]) { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(-5, -13); g.quadraticCurveTo(3, 0, -5, 13); g.stroke(); } g.fillStyle = '#ffd34d'; for (const y2 of [-4, 0, 4]) { g.beginPath(); g.arc(-1, y2, 1.2, 0, TAU); g.fill(); } g.restore(); };
      kit.sfx('ring'); await act(1300, (p, now) => { stand(2.9); me.look = FACES.calm; me.shake = (now / 300) % 1 < 0.5 ? 0.6 : 0; me.grab = { armB: ear() }; me.pose = STAND; }); me.shake = 0; if (off()) return; remark('phone', 1700);
      await act(12000, (p, now) => { stand(2.9); goOn(now); const talk = Boolean(me.line); me.look = script.length ? (Math.floor(now / 1400) % 2 ? FACES.stern : FACES.calm) : FACES.smug; me.peek = 0.8; me.grab = { armB: ear() }; me.pose = { ...STAND, armF: talk ? [1, 1.7 + Math.sin(now / 110) * 0.4] : [0.75, -0.75], armB: [-0.8, 0.7] }; return !script.length && now > quietAt - 300; }); me.peek = me.grab = null;
    },
    async dance() {
      const { me } = kit; let beat = 0; remark('dance', 2400);
      await act(7200, (p, now) => { stand(2.9); const t = p * 7200 / 230, k = Math.sin(t * Math.PI / 2), move = Math.floor(t / 8) % 3; me.look = move === 2 ? FACES.smug : FACES.joy; me.lift = Math.abs(Math.sin(t * Math.PI / 2)) * 10; me.quick = true; if (move === 1) me.dir = Math.floor(t / 2) % 2 ? 1 : -1;
        me.pose = [{ ...STAND, lean: k * 0.2, armF: [1.6 + k, 2.2 + k * 0.7], armB: [-1.6 + k, -2.2 + k * 0.7], legF: [0.2 + Math.max(0, k) * 0.5, 0.1], legB: [-0.2 + Math.min(0, k) * 0.5, -0.1] }, { ...STAND, lean: 0.06, armF: [2.6, 2.9 + k * 0.2], armB: [-0.7, 0.8], legF: [0.35, Math.max(0, k) * 0.5] }, { ...STAND, lean: -0.1 + k * 0.08, armF: [0.8, 2.4 + k * 0.5], armB: [0.8, 2.4 - k * 0.5], legF: [0.3, 0.3], legB: [-0.3, -0.2] }][move];
        if (Math.floor(t) > beat) { beat = Math.floor(t); if (!typing()) kit.sfx('keyBanjo'); if (beat % 2 === 0) { me.squashing += 1.5; const x = me.x + rand(-60, 60), y = me.y - 130, color = pick(['#c9412f', '#1f5fa8', '#d99a2b']), sign = pick(['♪', '♫']); kit.effect(1300, (q) => write(sign, x, y - q * 80, 24, color, 1 - q)); } } });
      me.lift = 0; me.quick = false;
    },
    async eyes() {
      const { me } = kit; remark('eyes', 3400); const beg = (size, sway) => (p, now) => { stand(size); me.look = FACES.puppy; me.pose = { ...SIT, lean: 0.06 + Math.sin(now / 800) * sway, armF: [0.9, 2.9], armB: [-0.6, 2.8] }; };
      await act(5200, beg(5.2, 0.05)); if (!off()) { remark('eyes', 2800); await act(3600, beg(6.6, 0.08)); }
    },
    async roll() {
      const { me } = kit, middle = me.x, room = Math.min(middle - 80, innerWidth - middle - 80, 480), aside = room < 160, out = middle > innerWidth / 2 ? -1 : 1, far = aside ? Math.min(480, innerWidth - 240) * out : room, ground = floor(); /* at the edge he only rolls the open way, and back */ remark('roll'); kit.sfx('whoosh');
      await act(4200, (p) => { me.grow = 2.4; const high = 24 * me.size * 0.64, x = middle + Math.sin(ease(p) * (aside ? Math.PI : TAU)) * far; me.rot = (x - middle) / high; me.look = FACES.joy; me.x = x - high * Math.sin(me.rot); me.y = ground - high + high * Math.cos(me.rot); me.voiceAt = [clamp(x, 90, innerWidth - 90), ground - 76 * me.size * 0.64 - 20]; me.pose = { lean: 0.7, armF: [0.9, 1.5], armB: [0.8, 1.4], legF: [2.1, -0.3], legB: [1.9, -0.5] }; });
      me.x = clamp(me.x, 80, innerWidth - 80); me.y = floor(); me.rot = 0; me.voiceAt = null; if (!off()) kit.sfx('birds'); await act(1400, (p, now) => { stand(2.2); me.look = FACES.out; me.pose = { ...STAND, lean: Math.sin(now / 160) * 0.22 }; }); // dizzy
    },
    async knock() {
      const { me } = kit; let raps = 0, fist = null; remark('knock', 3000); await act(700, () => { stand(5); me.look = FACES.shocked; }); me.after = (hand) => { fist = hand; };
      await act(4400, (p, now) => { stand(5); const beat = Math.floor(p * 14), on = beat % 7 < 3, q = (p * 14) % 1; me.look = on ? FACES.shocked : FACES.stern; me.pose = { ...STAND, lean: 0.1, armF: on ? [1.5, 2 - Math.sin(q * Math.PI) * 0.5] : [1.3, 2.3], armB: [-0.3, 0.2] }; if (on && beat !== raps && q > 0.4) { raps = beat; kit.sfx('knock'); const at = fist; if (at) kit.effect(420, (r) => { const { g } = kit; g.globalAlpha = 1 - r; for (const k of [1, 0.6]) { g.strokeStyle = k === 1 ? '#fff' : INK; g.lineWidth = k === 1 ? 5 : 2; g.beginPath(); g.arc(...at, 12 + r * 44, 0, TAU); g.stroke(); } }); } });
    },
    async fog() {
      const { me } = kit, side = me.x > 300 ? -1 : 1; me.dir = side; remark('fog', 2800); await act(1200, (p) => { stand(4); me.look = FACES.calm; me.mouth = 1; me.pose = { ...STAND, lean: 0.12 * p }; }); me.mouth = null; if (off()) return; kit.sfx('breath', 0.7);
      const x = me.x + 200 * side, y = Math.max(190, floor() - 220), lines = [[[-28, -18], [-28, -6]], [[28, -18], [28, -6]], Array.from({ length: 13 }, (_, i) => { const a = 0.35 + (i / 12) * (Math.PI - 0.7); return [-Math.cos(a) * 42, 4 + Math.sin(a) * 34]; })]; let drawn = 0, shown = 0;
      const mist = (alpha) => { const { g } = kit; g.save(); g.globalAlpha = alpha; const f = g.createRadialGradient(x, y, 20, x, y, 105); f.addColorStop(0, 'rgb(225 236 242 / 0.96)'); f.addColorStop(0.7, 'rgb(225 236 242 / 0.8)'); f.addColorStop(1, 'rgb(225 236 242 / 0)'); g.fillStyle = f; g.beginPath(); g.arc(x, y, 105, 0, TAU); g.fill(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#3f525c'; g.lineWidth = 8; lines.forEach((points, i) => { const upTo = Math.ceil(clamp(drawn * 3 - i, 0, 1) * (points.length - 1)); if (!upTo) return; g.beginPath(); points.slice(0, upTo + 1).forEach(([a, b], n) => (n ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b))); g.stroke(); }); g.restore(); };
      me.before = () => mist(shown); await act(700, (p) => { stand(4); shown = p; }); if (!off()) kit.sfx('squeak', true); let at = null;
      await act(2400, (p) => { stand(4); const was = Math.floor(drawn * 3); drawn = p; if (Math.floor(p * 3) > was && p < 1) kit.sfx('squeak', was % 2 === 1); const line = lines[Math.min(2, Math.floor(p * 3))], f = ((p * 3) % 1) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(f)), goal = [x + mix(line[i][0], line[i + 1][0], f - i), y + mix(line[i][1], line[i + 1][1], f - i)]; at = at ? [mix(at[0], goal[0], 0.35), mix(at[1], goal[1], 0.35)] : lap('armF'); me.look = FACES.joy; me.grab = { armF: at }; });
      me.grab = null; await act(2000, () => { stand(4); me.look = FACES.smug; me.pose = STAND; }); me.before = null; if (prefs().mess) leave(() => mist(kit.g.globalAlpha * 0.6)); else kit.effect(700, (p) => mist((1 - p) * shown));
    },
    async chase() {
      const { me } = kit, start = performance.now(); let was = start, caught = 0, told = false, run = 0, lost = 0; remark('chase');
      await act(8000, (p, now) => {
        const dt = Math.min(50, now - was); was = now; me.grow = 1.9; lost = kit.outside ? lost + dt : 0; if (lost > 350) return true; const [px, py] = kit.pointer ?? [innerWidth / 2, innerHeight / 2]; me.quick = true;
        if (caught && !told && !talks()) { told = true; remark('caught'); }
        if (caught) { const k = 1 - Math.exp(-dt / 45); me.x = mix(me.x, px, k); me.y = mix(me.y, clamp(py + 62, 120, innerHeight + 60), k); const t = now / 90; me.look = FACES.joy; me.pose = { lean: clamp((px - me.x) / 60, -0.4, 0.4), armF: [2.8, 3], armB: [-2.8, -3], legF: [Math.sin(t) * 0.6, 0.2], legB: [-Math.sin(t) * 0.6, -0.2] }; return; } // hangs on to it
        const dx = px - me.x, dy = py + 60 - me.y, far = Math.hypot(dx, dy), pace = Math.min(far, 0.5 * dt); if (far > 1) { me.x += (dx / far) * pace; me.y = clamp(me.y + (dy / far) * pace, 120, innerHeight + 60); } if (Math.abs(dx) > 4) me.dir = dx > 0 ? 1 : -1;
        run += pace; me.look = FACES.joy; me.lift = Math.abs(Math.sin(run / 34)) * 9; me.pose = { ...Draw.walkPose(run / 11), armF: [1.7, 2.1], armB: [1.5, 2] };
        if (far < 14 && now - start > 900) { caught = now; me.lift = 0; kit.sfx('pop'); }
      });
      me.lift = 0; me.quick = false; if (kit.outside && !off()) return DO.edge(); if (!off()) { const at = [me.x, me.y]; await act(420, (p) => { me.x = clamp(at[0], 60, innerWidth - 60); me.y = mix(at[1], Math.max(floor(), at[1]), p * p); }); me.squashing += 3; kit.sfx('boing', 0.5); }
    },
    // Your mouse has left the window. He runs to where it went, presses himself against the glass and waits for you.
    async edge() {
      const { me } = kit; let was = performance.now(), run = 0, there = 0, raps = 0, inside = 0, away = Boolean(kit.outside), back = false, wall = null; remark('edge', 2300);
      // Which side it's on, and where he stands there. way: which way is out, sideways and down.
      const goal = () => {
        const [x, y] = kit.outside ?? kit.pointer ?? [innerWidth, innerHeight / 2], dx = Math.max(-x, x - innerWidth, 0), dy = Math.max(-y, y - innerHeight, 0);
        if (!wall || kit.outside) wall = dy > dx * 1.2 || (dy && wall?.[1] && dy > dx * 0.8) ? [0, y < 0 ? -1 : 1] : [x < innerWidth / 2 ? -1 : 1, 0]; // in a corner he doesn't change his mind all the time
        return wall[0] ? [wall[0] < 0 ? 72 : innerWidth - 72, clamp(y + 80, 190, lowest())] : [clamp(x, 80, innerWidth - 80), wall[1] < 0 ? 215 : lowest()];
      };
      await act(9000, (p, now) => {
        const dt = Math.min(50, now - was), [x, y] = goal(), dx = x - me.x, dy = y - me.y, far = Math.hypot(dx, dy); was = now; if (kit.outside) { away = true; inside = 0; } else if (away) { inside += dt; if (inside > 200) { back = true; return true; } }
        if (far > (there ? 90 : 8)) { // runs after it
          there = 0; me.grab = me.before = me.voiceAt = null; me.grow = 2.1; me.quick = true; const pace = Math.min(far, 0.62 * dt); me.x += (dx / far) * pace; me.y += (dy / far) * pace; if (Math.abs(dx) > 4) me.dir = dx > 0 ? 1 : -1; run += pace; me.look = FACES.joy; me.peek = 0.9; me.lift = Math.abs(Math.sin(run / 34)) * 9; me.pose = { ...Draw.walkPose(run / 11), armF: [1.7, 2.1], armB: [1.5, 2] }; return;
        }
        if (!there) { there = now; me.lift = 0; me.quick = false; me.squashing += 9; me.dir = wall[0] || me.dir; kit.sfx('knock'); const [a, b] = wall[0] ? [wall[0] < 0 ? 4 : innerWidth - 4, me.y - 80] : [me.x, wall[1] < 0 ? 6 : innerHeight - 6]; kit.sparks(a, b, 7, ['#ffd34d', '#fff'], 0.5, [-wall[0], -wall[1]]); } // straight into the glass
        const k = 1 - Math.exp(-dt / 110), s = 0.64 * me.size, t = now - there, beat = Math.floor(t / 1500), rap = t > 1200 && t % 1500 < 420, tap = rap ? Math.abs(Math.sin(((t % 1500) / 420) * TAU)) : 0, sway = Math.sin(now / 420) * 7; me.x = mix(me.x, x, k); me.y = mix(me.y, y, k); me.grow = SEAT;
        me.look = t < 700 ? FACES.shocked : Math.floor(t / 2600) % 2 ? FACES.stern : FACES.puppy; me.peek = wall[0] ? 1 : clamp(Math.sin(now / 900), -0.5, 0.5); me.high = wall[1] || clamp(((kit.pointer?.[1] ?? me.y) - me.y + 80) / 220, -1, 1); me.pupil = 1.2; me.pose = { ...STAND, lean: wall[0] ? 0.2 : 0 };
        if (wall[0]) { const e = wall[0] < 0 ? 13 : innerWidth - 13; me.grab = { armF: [e - wall[0] * tap * 26, me.y - 70 * s + sway], armB: [e, me.y - 24 * s - sway] }; } // both hands on the glass
        else { const e = wall[1] < 0 ? 7 : innerHeight - 7; me.grab = { armF: [me.x + 34 * me.dir + sway, e - wall[1] * tap * 26], armB: [me.x - 30 * me.dir + sway, e] }; }
        if (rap && beat !== raps && tap < 0.4 && t % 1500 > 150) { raps = beat; kit.sfx('knock'); }
        me.voiceAt = wall[1] < 0 ? [clamp(me.x + 170, 130, innerWidth - 130), me.y - 20 * s] : null;
        const mist = wall[0] ? clamp(t / 900, 0, 1) * (0.42 + Math.sin(now / 620) * 0.14) : 0; me.before = () => { const { g } = kit, a = wall[0] < 0 ? 0 : innerWidth, b = me.y - 44 * s, f = g.createRadialGradient(a, b, 4, a, b, 62); f.addColorStop(0, `rgb(215 230 238 / ${mist})`); f.addColorStop(1, 'rgb(215 230 238 / 0)'); g.fillStyle = f; g.beginPath(); g.arc(a, b, 62, 0, TAU); g.fill(); }; // his breath on the glass
      });
      me.grab = me.before = me.voiceAt = me.peek = null; me.high = me.lift = 0; me.pupil = 1; me.quick = false; if (!back || off()) return; feels(0.05); remark('returned', 1700);
      await act(1300, (p) => { me.grow = SEAT; me.look = FACES.joy; me.lift = Math.abs(Math.sin(p * TAU)) * 22 * (1 - p); me.pose = { ...STAND, armF: [2.4, 2.8], armB: [-2.4, -2.8] }; }); me.lift = 0;
    },
    async sing() {
      const { me } = kit; let note = 0; remark('sing', 3000); kit.sfx('guitar');
      me.after = () => { const { g } = kit, s = me.size * 0.8; g.save(); g.translate(me.x + 6 * me.dir * s, me.y - 28 * s); g.scale(me.dir * s, s); g.rotate(-0.5); g.strokeStyle = INK; g.lineWidth = 1.4; g.fillStyle = '#7a4622'; g.fillRect(4, -2, 34, 4); g.strokeRect(4, -2, 34, 4); g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fillStyle = '#f6ead0'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#a8793a'; g.stroke(); g.lineWidth = 0.6; g.strokeStyle = INK; for (const o of [-1.2, 0, 1.2]) { g.beginPath(); g.moveTo(-7, o); g.lineTo(37, o); g.stroke(); } g.restore(); };
      await act(6300, (p, now) => { stand(2.8); me.look = FACES.joy; me.yawn = Math.abs(Math.sin(now / 170)) * 0.8; me.pose = { ...STAND, lean: Math.sin(now / 260) * 0.14, armF: [0.7, 1 + Math.sin(now / 62) * 0.35], armB: [-0.4, 1.4], legF: [0.2, Math.max(0, Math.sin(now / 130)) * 0.4] }; if (Math.floor(p * 16) > note) { note++; const x = me.x + rand(-50, 50), y = me.y - 150, sign = pick(['♪', '♫', '♬']), color = pick(['#c9412f', '#1f5fa8', '#d99a2b']); kit.effect(1500, (q) => write(sign, x + Math.sin(q * 7) * 14, y - q * 90, 26, color, 1 - q)); } });
      if (off()) kit.hush();
    },
    async nag() {
      const { me } = kit; remark(Math.random() < 0.3 && left() ? 'time' : 'nag', 1300); let i = 0; const many = script.length; me.voiceAt = null;
      for (;;) { await act(many ? 1700 : 3000, (p, now) => { stand(many ? 2.4 + i * 1.5 : 3.4); me.look = [FACES.calm, FACES.stern, FACES.tired, FACES.furious][i] ?? FACES.stern; me.pose = { ...STAND, lean: 0.05 * i, armF: [0.75, -0.75], armB: [-0.8, 0.7], legF: [0.35, 0.3 + Math.max(0, Math.sin(now / 80)) * 0.3] }; }); await act(4000, () => !talks()); if (!script.length || off()) return; i++; const [line, ...rest] = script; script = rest; kit.sfx('boing', 0.4 + i * 0.2); remark(null, 1300, line); }
    },
    async prod() {
      const e = event(), chip = e?.chip.isConnected ? e.chip : null, { me } = kit; if (!chip) return DO.nag(); await kit.reveal(chip); if (off()) return; me.grow = 1.9; me.voiceAt = null;
      const start = Marks.restBox(chip), side = start.left > 90 ? 1 : -1; let b = start; const spot = () => [side > 0 ? b.left : b.right, clamp(b.y, Math.min(b.top + 14, innerHeight - 130), Math.max(150, Math.min(b.bottom - 10, innerHeight - 130)))]; // where his finger lands
      const stance = () => { const [x, y] = spot(); return [x - 40 * side, clamp(y + 46, 160, innerHeight - 90)]; }; await kit.walkTo(...stance(), 0.6); if (off()) return; me.dir = side; kit.cast(chip); remark('prod', 2800); let pokes = 0;
      await act(4600, (p) => { const q = (p * 7) % 1, n = Math.floor(p * 7), jab = q < 0.35; if (chip.isConnected) b = Marks.restBox(chip); const [x, y] = spot(), at = stance(); me.x = mix(me.x, at[0], 0.3); me.y = mix(me.y, at[1], 0.3); me.dir = side; me.quick = true; me.look = n > 4 ? FACES.joy : FACES.smug; me.pose = { ...STAND, lean: jab ? 0.2 : 0.04, armF: [0.9, 2.3] }; me.grab = jab ? { armF: [x + 7 * side, y] } : null; if (jab && n >= pokes) { pokes = n + 1; kit.sfx('boing', 0.5 + (n % 3) * 0.2); kit.hit(chip, [x, y], [side, -0.5], 125); kit.sparks(x, y, 4, ['#ffd34d', '#fff'], 0.4, [-side, -0.6]); } return b.bottom < 80 || b.top > innerHeight - 70; }); // you scrolled it away
      me.grab = null; kit.uncast(); me.quick = false;
    },
    // He throws himself about until the whole week shakes
    async tantrum() {
      const { me } = kit; let beat = 0; remark('tantrum', 2600); const shake = () => { for (const chip of kit.chips()) { const b = Marks.restBox(chip); kit.hit(chip, [b.x + rand(-0.3, 0.3) * b.w, b.bottom], [rand(-0.4, 0.4), -1], rand(110, 220)); } };
      await act(3000, (p, now) => { stand(3.6); me.look = FACES.bawl; me.yawn = 0.6 + Math.sin(now / 90) * 0.4; const k = Math.sin(p * TAU * 6); me.lift = Math.abs(k) * 16; me.pose = { lean: k * 0.1, armF: [1.8 + k * 0.8, 2 + k], armB: [-1.8 + k * 0.8, -2 + k], legF: [0.5 + Math.max(0, k) * 0.7, 0.1], legB: [-0.2 + Math.max(0, -k) * 0.7, -0.1] }; if (Math.floor(p * 12) > beat) { beat = Math.floor(p * 12); kit.sfx('land', 0.7); kit.puff(me.x, me.y, 0.4, '#c9b08c'); if (beat % 3 === 1) shake(); } }); if (off()) { kit.hush(); return; }
      me.yawn = 0; me.lift = 0; await act(1400, () => { stand(2.6); me.look = FACES.smug; me.pose = STAND; }); // …and it never happened
    },
    async nap() {
      const { me } = kit; let snores = 0; lay(true); remark('nap', 2300); const ground = floor(); await act(1500, (p, now) => { me.grow = SEAT; me.look = FACES.tired; me.blink = p > 0.5; me.pose = { ...SIT, lean: Math.sin(p * 5) * 0.12 + p * 0.2 }; }); let hand = lap('armF'); if (off()) return; kit.sfx('keyClack');
      await act(6500, (p, now) => { me.blink = true; me.paci = true; me.look = FACES.calm; me.y = ground; me.pose = { ...SIT, lean: 0.5 + Math.sin(now / 700) * 0.04 }; const to = spotOf('KeyZ'); if (to) { hand = [mix(hand[0], to[0], 0.12), mix(hand[1], to[1] - 3, 0.12)]; me.grab = { armF: hand }; } else me.grab = null; if (Math.floor(p * 4) >= snores) { snores++; kit.sfx('snore'); if (snores > 1) strike('KeyZ', now); kit.effect(1900, (q) => write('z', me.x + 40 + q * 34, me.y - 110 - q * 70, 18 + q * 20, '#1f5fa8', 1 - q)); } });
      me.grab = null; me.blink = false; me.paci = false; if (off()) return; remark('woke'); await act(1300, () => { me.look = FACES.shocked; me.pose = { ...SIT, armF: [2.4, 2.8], armB: [-2.4, -2.8] }; });
    },
    // Pretends to destroy what's on now, or else the next event. In your calendar nothing changes.
    async kill() {
      const e = event(), chip = e?.chip; if (!chip) { remark('nothing'); return act(1800, () => stand(2.2)); } const id = Marks.keyOf(chip), { me } = kit; remark(Math.random() < 0.5 ? 'comb' : 'kill', 1700); await act(1500, () => { stand(2.2); me.look = FACES.smug; me.pose = STAND; }); await finish(); if (off()) return;
      let killed = false; calm = false; board.classList.add('away');
      try {
        await regrow(true); await kit.wreck(chip); me.floor = ground0; const now = Marks.chipFor(id);
        if (now) { const b = Marks.boxOf(now); kit.sfx('boom'); kit.explosion(b.x, clamp(b.y, 120, innerHeight - 60), 1); fall = now.animate([{ translate: '0 0', rotate: '0deg', opacity: 1 }, { translate: '40px -50px', rotate: '12deg', opacity: 1, offset: 0.25 }, { translate: '130px 520px', rotate: '110deg', opacity: 0 }], { duration: 800, easing: 'ease-in', fill: 'forwards' }); await kit.play(800); gone.set(id, kit.short(now)); hide(); fall.cancel(); fall = null; killed = true; }
      } finally { calm = true; board?.classList.remove('away'); if (board) me.floor = ground0; } // the move cleared it
      kit.uncast(); me.young = 1; me.stache = 0; me.grow = 1.9; kit.sfx('poof', 1); kit.puff(me.x, me.y - 40, 1, '#f3ead6'); label(); if (killed) remark('killed', 2800); // it may have got away: you went to another week
    },
  };
  // A splash on the glass that slowly runs down.
  function splash(x, y) {
    kit.sfx('splat'); const blobs = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + rand(-0.3, 0.3), r = rand(9, 24); return [Math.cos(a) * r, Math.sin(a) * r, rand(4, 9)]; }), long = [rand(30, 80), rand(20, 60)], side = [rand(-10, -3), rand(3, 11)];
    kit.effect(2600, (p) => { const { g } = kit, k = Math.min(1, p * 14); g.globalAlpha = Math.min(1, (1 - p) * 2.2) * 0.8; const shape = new Path2D(); shape.arc(x, y, 14 * k, 0, TAU); for (const [bx, by, r] of blobs) { shape.moveTo(x + bx * k + r, y + by * k); shape.arc(x + bx * k, y + by * k, r * k, 0, TAU); } long.forEach((l, i) => { const end = y + 8 + l * OUT(p); shape.roundRect(x + side[i] - 2.5, y, 5, end - y, 2.5); shape.moveTo(x + side[i] + 4, end); shape.arc(x + side[i], end, 4, 0, TAU); }); g.fillStyle = '#7cc6ea'; g.fill(shape); g.globalAlpha *= 0.8; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 5, y - 6, 5 * k, 3 * k, -0.6, 0, TAU); g.fill(); if (p === 1) leave((c) => { c.globalAlpha *= 0.28; c.fillStyle = '#5b9cc0'; c.fill(shape); }); });
  }

  // ---------- What he leaves behind ----------
  // Normally everything he drops fades away, after a while if it's wet. With "Leave a mess" it stays, up to a point.
  let mess = [];
  function leave(draw, ms = 0) { if (!board || (!prefs().mess && !ms)) return; mess.push({ draw, until: prefs().mess ? Infinity : performance.now() + ms }); const lasting = mess.filter((m) => m.until === Infinity); if (lasting.length > 60) lasting[0].until = performance.now() + 600; }
  function sweep() { if (mess.length) kit.sfx('whoosh'); mess.forEach((m, i) => { m.until = Math.min(m.until, performance.now() + 500 + i * 18); }); }
  function ground0() { const now = performance.now(), dt = Math.min(60, now - (ground0.was ?? now)), { g } = kit; ground0.was = now; mess = mess.filter((m) => m.until > now); for (const m of mess) { g.save(); g.globalAlpha = clamp((m.until - now) / 500, 0, 1); m.draw(g); g.restore(); } tombs(); hatFalls(now, dt); drift(now); }
  // The keyboard lives its own life: it can be dragged, turned and knocked while he is busy with something else.
  function drift(now) { const dt = now - placedAt; if (!board || dt < 8) return; place(Math.min(60, dt)); liftKeys(now); giveWay(); if (!seated) label(); }

  // ---------- Events he got rid of ----------
  // They're only hidden, by their id, because Google redraws events all the time. A tombstone keeps the place, so you still see something is on.
  let veil = null;
  function hide() { veil ??= document.head.appendChild(document.createElement('style')); veil.textContent = [...gone.keys()].map((k) => { const [id, day] = [k.slice(0, k.lastIndexOf('|')), k.slice(k.lastIndexOf('|') + 1)]; return `[role="main"] [data-datekey="${CSS.escape(day)}"] [data-eventchip][data-eventid="${CSS.escape(id)}"] { visibility: hidden !important; }`; }).join('\n'); }
  function revive() { gone?.clear(); veil?.remove(); veil = null; if (board) label(); }
  function tombs() {
    if (!gone.size) return; const { g } = kit;
    for (const [id, name] of gone) {
      const chip = Marks.chipFor(id); if (!chip) continue; const b = Marks.restBox(chip), area = (Marks.scrollerOf(chip) ?? chip.closest('[role="main"]')).getBoundingClientRect(), s = clamp(Math.min(b.h / 62, b.w / 80), 0.4, 1.3);
      g.save(); g.beginPath(); g.rect(area.x, area.y, area.width, area.height); g.clip(); g.translate(b.x, b.bottom); g.scale(s, s);
      const stone = new Path2D('M-25 0V-32Q-25-54 0-54 25-54 25-32V0z'); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(stone); g.fillStyle = '#a9adb0'; g.fill(stone); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(stone);
      g.fillStyle = '#3f4548'; g.textAlign = 'center'; g.font = '800 13px Georgia, serif'; g.fillText('R.I.P.', 0, -33); g.font = '600 8.500px system-ui, sans-serif'; g.fillText(name, 0, -19, 44); g.fillStyle = '#5c8a3a'; for (const x of [-26, -14, 9, 22]) { g.beginPath(); g.moveTo(x - 4, 1); g.lineTo(x - 2, -8); g.lineTo(x, 0); g.lineTo(x + 3, -6); g.lineTo(x + 5, 1); g.fill(); } g.restore();
    }
  }

  // ---------- The session ----------
  const ask = (id) => { order = prefs().wild && Math.random() < 0.25 ? 'no' : id; };
  // Is the event on screen? When it isn't, he leaves it alone unless you asked: he never scrolls your calendar by himself.
  const inView = () => { const chip = event()?.chip, y = chip && Marks.restBox(chip).y; return Boolean(chip) && y > 130 && y < innerHeight - 130; };
  const idea = () => { const near = inView(), all = Object.keys(DO).filter((k) => k !== last.idea && k !== 'edge' && (near || (k !== 'prod' && k !== 'kill')) && (deck || (k !== 'mock' && k !== 'nap')) && (k !== 'kill' || (prefs().wild && Math.random() < 0.5))); return (last.idea = pick(prefs().wild ? [...all, ...CRAZY.filter((k) => k !== last.idea), ...CRAZY.filter((k) => k !== last.idea)] : all)); }; // Unpredictable likes the crazy ones best
  async function run(tools) {
    kit = tools; const { me } = kit, now = new Date(), minutes = now.getHours() * 60 + now.getMinutes(), current = kit.upcoming().find((e) => e.start <= minutes && e.end > minutes); kit.settle();
    ends = Date.now() + (current ? (current.end - minutes) * 60_000 - now.getSeconds() * 1000 : 25 * 60_000); // until the event ends, or 25 minutes
    done = null; order = null; playing = false; mess = []; antics.clear(); presses = 0; lastAt = keyedAt = -1e4; chair = rest = shown = area = moving = fly = null; speed = [0, 0]; spin = 0; tilt = { at: 0, v: 0 }; dip = { at: 0, v: 0 }; heart = 0.3; pep = hot = eyes = 0; asleep = false; lid = null; me.bare = false; touching = false; safeAt = wet = 0; hop = { at: 0, v: 0 }; paw = { at: null, v: 0, far: 1e4, moved: 0, shy: 0, hug: 0 }; stirred = performance.now(); recall(); seated = false; feeling = null; pokes = count = 0; strokes.turns = 0; quietAt = sucked = wentAt = edgeAt = 0; same = []; script = []; held = new Map(); down = new Map(); hands = new Map(); gone = new Map(); last.hand = last.idea = null; calm = true;
    await kit.walkTo(Math.max(me.x, 110), me.y, 0.6); await shave(); await unpack(); if (prefs().name) remark('hello'); else { board.classList.add('asking'); show('knobs'); remark('who', 4000); } plan();
    while (!done) {
      lastFrame = performance.now();
      await kit.play(1e9, () => {
        const t = performance.now(), dt = Math.min(60, t - lastFrame); lastFrame = t; liftKeys(t); label(); goOn(t); if (Date.now() >= ends) done ??= 'over'; if (order === 'back') order = null; seated = true; wentAt = kit.outside ? wentAt || t : 0;
        if (me.held) { place(dt); me.look = FACES.shocked; ideaAt = Math.max(ideaAt, t + 3500); return Boolean(done); }
        if (fly) { place(dt); flight(t, dt); ideaAt = Math.max(ideaAt, t + 4000); return Boolean(done); } sitting(t, dt);
        if (!moving && !fly && order === null && feeling?.key !== 'dizzy' && !(lid && !typing())) { const to = seat(); if (Math.hypot(to[0] - rest[0], to[1] - rest[1]) > 12) order = 'walk'; } // his seat isn't here any more
        if ((!prefs().wild && (hands.size || held.size || t - Math.max(lastAt, keyedAt) < 1800)) || script.length || me.line || moving || lid || feeling || board.contains(document.activeElement)) ideaAt = Math.max(ideaAt, t + (prefs().wild || often() === 4 ? 700 : 3500)); else if (wentAt && t - wentAt > 2500 && t > edgeAt) { edgeAt = t + 1000 * Math.max(20, pace()[1] * 3); order = 'edge'; } else if (t > ideaAt) { plan(); asleep = false; if (heart < -0.35 && t > sulkAt) { sulkAt = t + 14_000; stirred = t; remark('sulk', 2600); } else if (Math.random() < (prefs().wild || often() === 4 ? 0.08 : 0.35)) { stirred = t; remark('bored', 2600); } else order = idea(); }
        return Boolean(done) || order !== null;
      });
      seated = false; hop = { at: 0, v: 0 }; me.high = 0; me.pupil = 1; wearHat(); if (done) break; let what = order; order = null;
      if (what === 'walk') { still(); me.grow = 1.9; await follow(); plan(); continue; } script = []; if (what !== 'mock') hands.clear(); still(); me.pose = SIT;
      if (what === 'no') { remark('no', 1600); await act(1500, () => { me.grow = SEAT; me.look = FACES.nyah; me.pose = SIT; }); if (order !== null) continue; what = idea(); } if (what === 'any') what = idea();
      playing = true; doing = what; const folded = !deck; try { await DO[what]?.(); } finally { playing = false; doing = null; } if (folded && deck && (what === 'mock' || what === 'nap')) lay(false); /* he only borrowed it */ asleep = false; stirred = performance.now(); if (what !== 'mock') { still(); me.before = null; if (order === 'back') me.grow = SEAT; else await home(); } plan();
    }
    wearHat(); const over = done === 'over'; seated = asleep = false; fly = null; if (me.held) me.moved = true; me.held = me.pressed = false; kit.settle(); still(); me.before = null; script = []; me.x = clamp(me.x, 62, innerWidth - 62); me.y = clamp(me.y, 170, Math.max(170, lowest())); remark(over ? 'over' : 'bye', 2300);
    if (over) { kit.sfx('fanfare'); kit.sparks(me.x, me.y - 90, 50, ['#ffd34d', '#ef2b55', '#1f5fa8', '#5c8a3a'], 1.7); }
    await kit.play(1500, () => { me.grow = 2.1; me.look = over ? FACES.joy : FACES.bawl; me.pose = over ? { ...STAND, armF: [2.6, 2.9], armB: [-2.6, -2.9] } : { ...STAND, lean: 0.12, armF: [1.2, 2.6], armB: [0.8, 2.5] }; }); if (talks()) await kit.play(4000, () => !talks()); /* a grown man doesn't finish a baby's line */ revive(); await pack(); close(); await regrow();
  }
  // You clicked him, and he takes it personally: first he's startled and tells Mama, then he's hurt, and then he cries.
  function poke() {
    const { me } = kit, now = performance.now(); kit.settle(); if (!board || !calm) return; me.squashing += 6; // while he blows up the event he's a grown man
    if (feeling?.key === 'cry' && now < feeling.until) return; // he's busy crying
    pokes = now - pokedAt < 9000 ? pokes + 1 : 1; pokedAt = now; keyedAt = -1e4; /* you've stopped typing, so you hear him */ const key = pokes < 3 ? 'poke' : pokes < 5 ? 'hurt' : 'cry'; if (key === 'cry') pokes = 0; feels(key === 'poke' ? -0.16 : -0.24); asleep = false; stirred = now;
    if (!seated && order === null) order = 'back'; script = []; kit.hush(); kit.loud('boing', 0.9); feeling = { key, from: now, until: now + { poke: 2300, hurt: 3000, cry: 4200 }[key] }; ideaAt = Math.max(ideaAt, feeling.until + 3000);
    kit.sparks(me.x, me.y - 50 * me.size, 6, ['#ffd34d', '#fff'], 0.5); remark(key, feeling.until - now - 300, null, 'loud');
  }
  // How it shows, while he sits there.
  function feel(now) {
    const { me } = kit; me.cover = false; const p = (now - feeling.from) / (feeling.until - feeling.from), sob = Math.sin(now / 95); me.paci = false; me.peek = 0.2;
    if (feeling.key === 'poke') { me.look = p < 0.3 ? FACES.shocked : FACES.furious; me.pose = p < 0.3 ? { ...SIT, lean: -0.24, armF: [2.2, 2.6], armB: [-1.6, -2.2] } : { ...SIT, lean: 0.1, armF: [1.75, 1.7 + sob * 0.12], armB: [0.3, 0.9] }; } // points at you
    else if (feeling.key === 'hurt') { me.look = FACES.puppy; me.shake = 0.5; me.pose = { ...SIT, lean: -0.1 + Math.sin(now / 420) * 0.05, armF: [0.9, 2.7], armB: [0.5, 2.4] }; } // hugs himself, lip trembling
    else if (feeling.key === 'dizzy') { // stars around his hat
      me.look = p < 0.75 ? FACES.out : FACES.stern; me.pose = { ...SIT, lean: Math.sin(now / 170) * 0.2 * (1 - p), armF: [1.1, 0.6], armB: [-0.7, -0.3] }; for (let i = 0; i < 4; i++) { const a = now / 260 + (i / 4) * TAU; write('★', me.x + Math.cos(a) * 46, me.y - 54 * me.size + Math.sin(a) * 11, 13 + Math.sin(a) * 4, '#f6b93b', Math.min(1, (1 - p) * 4)); } if (p > 0.6 && !feeling.told) { feeling.told = true; remark('landed', 1900); }
    } else if (feeling.key === 'phew') { me.look = p < 0.55 ? FACES.tired : FACES.joy; me.yawn = p > 0.55 && p < 0.8 ? 0.5 : 0; const wipe = Math.sin(Math.min(1, p / 0.55) * Math.PI * 2) * 0.25; me.pose = { ...SIT, lean: -0.14, armF: p < 0.55 ? [1.9 + wipe, 2.9] : [0.4, 0.6], armB: [-0.3, 0.1] }; } // wipes his brow
    else if (feeling.key === 'woke') { me.look = FACES.shocked; me.pose = { ...SIT, lean: -0.2, armF: [2.3, 2.7], armB: [-2.3, -2.7] }; }
    else if (feeling.key === 'flinch') { const down = Math.min(1, p * 7) * (p > 0.72 ? (1 - p) / 0.28 : 1); me.look = p < 0.72 ? FACES.shocked : FACES.puppy; me.blink = p < 0.5; me.peek = p < 0.72 ? -0.6 : 0.8; me.shake = down * 0.9; me.cover = true; const s = me.size * 0.64, face = (part, x, y) => { const at = lap(part); return [mix(at[0], me.x + (x - 9 * down) * s * me.dir, down), mix(at[1], me.y - y * s, down)]; }; me.grab = { armF: face('armF', 17, 41), armB: face('armB', 4, 37) }; me.slack = null; me.pose = { ...SIT, lean: -0.3 * down, legF: [1.75, 1.1], legB: [1.6, 1.2] }; } // hides behind his arms, then peeks
    else if (feeling.key === 'hug') { // wraps both arms around your mouse
      const at = kit.pointer, near = at && Math.hypot(at[0] - me.x, at[1] - me.y + 80) < 340; if (!near) feeling.until = Math.min(feeling.until, now + 120); me.look = FACES.joy; me.pose = { ...SIT, lean: 0.16 + Math.sin(now / 260) * 0.05 };
      if (near) { const q = Math.min(1, p * 5) * Math.min(1, (1 - p) * 6), squeeze = 9 + Math.sin(now / 200) * 2.5, a = lap('armF'), b = lap('armB'); feeling.hold ??= [...at]; feeling.hold = [mix(feeling.hold[0], at[0], 0.35), mix(feeling.hold[1], at[1], 0.35)]; const [x, y] = feeling.hold; me.grab = { armF: [mix(a[0], x + squeeze * me.dir + 5, ease(q)), mix(a[1], y + 13, ease(q))], armB: [mix(b[0], x - squeeze * me.dir + 5, ease(q)), mix(b[1], y + 5, ease(q))] }; me.slack = null; }
    } else if (feeling.key === 'pet') { // leans into your hand
      me.look = FACES.joy; me.pose = { ...SIT, lean: Math.sin(now / 210) * 0.1, armF: [0.7, 1.9], armB: [0.4, 1.7], legF: [1.42, 1.3 + Math.max(0, Math.sin(now / 160)) * 0.35] };
      if (now - feeling.heart > 330) { feeling.heart = now; const x = me.x + rand(-45, 45), y = me.y - 50 * me.size, color = pick(['#ef4d6b', '#ff8fab', '#c9412f']); kit.effect(1300, (q) => write('♥', x + Math.sin(q * 6) * 8, y - q * 70, 20, color, 1 - q)); }
    } else { me.look = FACES.bawl; me.yawn = 0.55 + sob * 0.35; me.pose = { ...SIT, lean: -0.12 + sob * 0.06, armF: [2.1 + sob * 0.3, 2.5], armB: [-2.1 - sob * 0.3, -2.5], legF: [1.42, 1.2 + Math.max(0, sob) * 0.4], legB: [1.2, 1.2 + Math.max(0, -sob) * 0.4] }; }
    if (p >= 1) { const was = feeling.key; feeling = null; me.shake = 0; me.yawn = 0; if (was === 'hug' || was === 'flinch') me.grab = null; if (was === 'pet' && heart > 0.45 && paw.far < 260 && now > paw.hug) { paw.hug = now + 25_000; feeling = { key: 'hug', from: now, until: now + 2600 }; if (!talks()) remark('hug', 2000); } }
  }

  const quiet = (sound) => Boolean(board) && typing() && !sound.startsWith('key'); // while you type you only hear the keys, whatever he or an event is up to
  return { run, close, elsewhere, actor, hello: () => remark('hello'), quiet, inText, verdict, habits: Object.keys(DO), HABITS, poke, pet, lift, sit, get open() { return Boolean(board); }, get calm() { return Boolean(board) && calm; } };
})();
