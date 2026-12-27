// The Foreman: a stick-figure cowboy who bosses your events around. Everything is drawn on a canvas or
// played as an animation, so events only look like they move; nothing in the calendar changes.
const Buddy = (() => {
  const { FACES, blendFace, TAU, STAND, rand, pick, mix, clamp, ease, spring, walkPose, springPose, stroke, figure, bubble, shout, horse, plane, tool, Rope } = Draw;

  const ACTS = [
    ['keyboard', 'Cowork with me', () => Cowork.run(kit), 'full'],
    ['whip', 'Whip', whip], ['burst', 'Mega whip', ultra], ['plane', 'Airstrike', airstrike], ['dynamite', 'Dynamite', dynamite],
    ['horseshoe', 'Ride through', ride], ['lasso', 'Lasso', lasso], ['poster', 'Wanted poster', poster], ['flame', 'Brand it', brand],
    ['tent', 'Campfire', camp], ['hardhat', 'Send the crew', crew], ['target', 'Duel', duel], ['done', 'It’s done!', celebrate], ['hand', 'Big slap', slap], ['sword', 'Sword', slash], ['dagger', 'Backstab', backstab], ['moon', 'Nap', nap], ['javelin', 'Javelin', javelin], ['hostage', 'Hostage', hostage],
    ['tree', 'Shootout', shootout], ['ship', 'Battleship', () => Battle.run(kit)], ['car', 'Drive-thru', driveThru],
  ];
  const STOPPED = Symbol('stopped'), SIZE = 1.2, TALL = 84; // from his feet to the middle of his head

  let stage, paper, g, ink, handle, broom, menu, me, home, save = () => {}, live = {}, mixer = { sound: true, effects: true, volume: 50, actors: true, voiceVolume: null }, mood = 'classic', speech = 'mac', scene = null;
  let resized = false; // the window changed, and he still has to go to his place in it
  let busy = false, tasks = [], effects = [], lastFrame = 0, scrolledAt = 0;
  let chosen = null;          // key of the event you picked for him; null means whatever is on now or next
  let homing = false, subject = null, goneAt = 0, ticking = 0; // homing: walking home, which can't be stopped. subject: the event he is working on
  let own = false;            // his opening scene: it can have sound, but leaves nothing behind and keeps it decent
  let opening = 'sound', coworking = {};
  let aloud = false;          // sounds and lasting marks are only for moves you start
  let last = null, warned = null, quipAt = 0;
  const sfx = (...args) => { if (aloud && !Cowork.quiet(args[0])) Sfx.play(...args); };
  const mark = (...args) => { if (aloud && !own) Marks.add(...args); };
  // The same for a hit on the event itself. If you scrolled during the move, it still lands on the event and not beside it.
  const scar = (kind, chip, x, y, ...more) => { const b = Marks.restBox(chip); mark(kind, chip, clamp(x, b.left - 60, b.right + 60), clamp(y, b.top - 60, b.bottom + 60), ...more); };

  // ---------- The event as a character ----------
  // While he works on an event, it has a face, arms and legs: an anime heroine, an accountant in Thirsty, a soap-opera diva in No Shame.
  // For each move: how it feels before he strikes, after, and while it talks (Draw.mug knows the feelings).
  const ACTING = {
    whip: ['wary', 'cry', 'cry'], ultra: ['scared', 'dizzy', 'shock'], airstrike: ['scared', 'dizzy', 'mad'], dynamite: ['wary', 'dizzy', 'dizzy'], ride: ['wary', 'dizzy', 'mad'], lasso: ['wary', 'strain', 'mad'], poster: ['wary', 'mad', 'mad'], brand: ['scared', 'cry', 'cry'],
    camp: ['cozy', 'cozy', 'hopeful'], crew: ['wary', 'strain', 'mad'], duel: ['wary', 'wary', 'cry'], shootout: ['mad', 'cry', 'cry'], celebrate: ['hopeful', 'joy', 'joy'], slap: ['wary', 'dizzy', 'cry'], slash: ['wary', 'shock', 'mad'], backstab: ['hopeful', 'cry', 'cry'],
    javelin: ['wary', 'dizzy', 'cry'], hostage: ['scared', 'scared', 'mad'], driveThru: ['wary', 'dizzy', 'cry'],
  };
  // Where its face goes, from the middle (parts of its width and height, then size), when the move leaves something in the middle.
  const ASIDE = { poster: [-0.24, 0, 0.85], brand: [0.2, -0.25, 0.8], crew: [0.2, -0.24, 0.8], duel: [-0.2, 0, 0.9] };
  let task = null, playing = '';
  // The noise it makes with each feeling, and after how many ms it may do it again (up to twice) if the feeling lasts.
  const NOISES = { wary: ['gulp'], scared: ['chatter', 2600], ouch: ['yelp'], cry: ['sob', 2900], dizzy: ['birds', 1900], mad: ['grumble', 3400], shock: ['gasp'], joy: ['giggle', 3000], hopeful: ['sparkle'], cozy: ['sigh', 4200], strain: ['strain', 1700] };
  const partner = () => (scene?.voice ?? VOICES[mood])?.partner, pitch = () => ({ grump: 0.55, diva: 0.8 }[partner()] ?? 1.15);
  let heard = {};
  // The same sound twice within a moment is just louder, so the second one is dropped.
  function once(name, gap, ...args) { const now = performance.now(); if (now - (heard[name] ?? -1e4) < gap) return; heard[name] = now; sfx(name, ...args); }
  // It never makes noises over its own words, and doesn't repeat itself while someone else talks.
  function noises(now) {
    if (task.leaving || now < task.talking || (task.since === task.born && now - task.born < 700)) return; const [name, again] = NOISES[task.feel] ?? []; if (!name) return;
    if (task.voiced !== task.since && name !== 'yelp' && (now - task.since < 400 || me.line?.mouth.live())) return; // only pain is instant: the rest waits until the hitting and talking stop
    if (task.voiced !== task.since) { task.voiced = task.since; task.times = 0; } else if (!again || task.times > 2 || now - task.noise < again || me.line?.mouth.live()) return;
    task.times++; task.noise = now; once(name, name === 'yelp' ? 900 : 300, pitch());
  }
  function cast(chip) { subject = chip; const now = performance.now(), base = ACTING[playing]?.[0] ?? 'wary'; task = { chip, base, feel: base, since: now, until: 0, born: now, mouth: null, talking: 0, up: false, leaving: 0, voiced: 0, times: 0, noise: now }; once('wake', 300, pitch()); }
  // Changes how it feels: for a moment, or from now on.
  function feels(feel, ms = 0) { if (!task) return; const now = performance.now(); if (!ms) task.base = feel; if (feel !== task.feel || feel === 'ouch') task.since = now; task.feel = feel; task.until = ms ? now + ms : 0; }
  function drawTask(now) {
    if (!task) return; if (task.leaving && now - task.leaving > 260 || !Marks.live(task.chip)) { task = null; return; } task.chip = Marks.live(task.chip);
    if (task.until && now > task.until) { task.until = 0; if (task.feel !== task.base) { task.feel = task.base; task.since = now; } }
    noises(now);
    const box = Marks.boxOf(task.chip), rest = Marks.restBox(task.chip), [ax, ay, as] = rest.h < 44 && rest.w > 90 ? [0.26, 0, 1] : ASIDE[playing] ?? [0, 0, 1], size = clamp(Math.min(rest.h / 54, rest.w / 66), 0.62, 1.5) * as, since = (now - task.since) / 1000, y = clamp(box.y, 170, innerHeight - 40) - box.y + 3 * size;
    const grow = task.leaving ? 1 - (now - task.leaving) / 260 : spring(Math.min(1, (now - task.born) / 380)), pop = 1 + 0.22 * Math.exp(-7 * since) * Math.cos(20 * since), k = Math.max(0.01, grow * pop);
    const dx = me.x - box.x, dy = me.y - 60 - box.y, far = Math.hypot(dx, dy) || 1, gaze = task.up ? [clamp(dx / far, -1, 1) * 0.4, -1] : [dx / far, clamp(dy / far, -1, 1)], who = { grump: 'clerk', diva: 'diva' }[partner()] ?? 'star';
    g.save(); g.translate(box.x, box.y); g.rotate((((parseFloat(task.chip.style.rotate) || 0) + World.degrees(Marks.keyOf(task.chip))) * Math.PI) / 180);
    const small = clamp(Math.min(rest.h, rest.w) / 62, 0.5, 1.15); g.globalAlpha = clamp(grow, 0, 1); Draw.limbs(g, rest.w, rest.h, small * clamp(grow, 0.01, 1.1), task.feel, clamp(y + 6, -rest.h / 2, rest.h / 2 - 6), who); const hair = who === 'diva'; g.translate(ax * rest.w, y + clamp(ay * rest.h, -34, 34) + (hair && !ay ? 9 * size : 0)); // room for her hair
    Draw.mug(g, size * k * (hair ? 0.84 : 1), task.feel, { talk: now < task.talking ? task.mouth?.() ?? 0 : 0, gaze, who, since }); g.restore();
  }

  // ---------- Short-lived effects ----------
  const effect = (ms, draw) => effects.push({ start: performance.now(), ms, draw });
  // The bubble of somebody else's line: it stays up for as long as they're still saying it, however long that takes.
  const spoken = (ms, mouth, draw) => { const e = { start: performance.now(), ms, draw: (p) => { if (mouth.live()) e.ms = Math.max(e.ms, (performance.now() - e.start) / 0.88); draw(p); } }; effects.push(e); };
  // Sparks fly out all around, or in a cone when `toward` gives a direction.
  function sparks(x, y, count, colors, power = 1, toward = null) {
    const main = toward && Math.atan2(toward[1], toward[0]);
    for (let i = 0; i < count; i++) { const a = main === null ? rand(0, TAU) : main + rand(-0.7, 0.7), v = rand(90, 420) * power ** 0.8; World.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color: pick(colors), size: rand(1.4, 3) * Math.sqrt(power), life: rand(0.35, 0.8), drag: 2.4, floor: y + rand(30, 120) }); }
  }
  // Bits of the event itself, in its own color.
  function debris(chip, x, y, count, power = 1, toward = [0, -1]) {
    const color = getComputedStyle(Marks.live(chip) ?? chip).backgroundColor, main = Math.atan2(toward[1], toward[0]), floor = Math.min(Marks.restBox(chip).bottom + 26, innerHeight - 6);
    for (let i = 0; i < count; i++) { const a = main + rand(-1, 1), v = rand(120, 520) * power; World.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, size: rand(2, 5), shape: 'chunk', life: rand(0.9, 1.7), weight: 1, drag: 0.5, floor: floor + rand(-6, 8) }); }
  }
  function puff(x, y, size = 1, color = '#4a4541') {
    for (let i = 0; i < (size < 0.4 ? 3 : 7 + 7 * size); i++) { const a = rand(0, TAU), v = rand(20, 190) * size; World.add({ shape: 'smoke', x: x + Math.cos(a) * 14 * size, y: y + Math.sin(a) * 10 * size, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 30 * size, size: rand(12, 25) * size ** (size > 1 ? 0.6 : 0.9), life: rand(0.8, 1.6) * (0.6 + 0.4 * Math.min(size, 2)), weight: rand(-0.09, -0.04), drag: 2.8, color, alpha: size < 0.4 ? 0.7 : 0.6 }); }
  }
  function explosion(x, y, size = 1) {
    puff(x, y, size); World.after(0.12, () => puff(x, y - 14 * size, size * 0.8, '#6b625b')); // smoke keeps coming as the fire dies
    // A fireball of separate lobes: white-hot for a moment, then yellow, orange and red from the outside in, rising as it cools.
    const lobes = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + rand(-0.3, 0.3); return [Math.cos(a) * rand(12, 26), Math.sin(a) * rand(10, 22), rand(13, 22), rand(0.75, 1)]; }); lobes.push([0, 0, 25, 1]);
    effect(560, (p) => {
      const out = 1 - (1 - p) ** 4, glow = g.createRadialGradient(x, y, 0, x, y, 120 * size); g.globalAlpha = (1 - p) ** 2 * 0.7; glow.addColorStop(0, 'rgb(255 210 120 / 0.9)'); glow.addColorStop(1, 'rgb(255 150 40 / 0)'); g.fillStyle = glow; g.fillRect(x - 120 * size, y - 120 * size, 240 * size, 240 * size); g.globalAlpha = 1;
      for (const [color, big, dies] of [['#c92f17', 1, 1], ['#ff8a1c', 0.76, 0.8], ['#ffe27a', 0.48, 0.55], ['#ffffff', 0.34, 0.2]]) { if (p >= dies) continue; const left = 1 - 0.45 * (p / dies) ** 3; g.globalAlpha = Math.min(1, (1 - p / dies) * 3.5); g.fillStyle = color; for (const [lx, ly, r, life] of lobes) { g.beginPath(); g.arc(x + lx * size * (0.4 + out), y + (ly * (0.4 + out) - 16 * p) * size, Math.max(0, r * size * big * (0.5 + 0.7 * out) * left * life), 0, TAU); g.fill(); } }
    });
    for (let i = 0; i < 7 * size; i++) World.add({ x, y, vx: rand(-260, 260) * size ** 0.5, vy: rand(-520, -180) * size ** 0.5, color: pick(['#ff9b21', '#ffcf5a']), size: rand(1.2, 2.2), life: rand(0.9, 1.6), weight: 0.45, drag: 0.9, floor: y + rand(40, 120) }); // embers
    sparks(x, y, 14 * size, ['#3b3632', '#e2371b', '#ff9b21'], 1.3 * size); blast(x, y, 430 * size, 70 * size);
  }
  // A shock wave: it reaches near events first and pushes them hardest, away from where it went off.
  function blast(x, y, power, reach, speed = 1100) {
    effect((reach * 3.4 * 1000) / speed, (p) => { g.globalAlpha = (1 - p) * 0.55; g.strokeStyle = '#fff'; g.lineWidth = 1 + 7 * (1 - p); g.beginPath(); g.arc(x, y, reach * 3.4 * p, 0, TAU); g.stroke(); });
    for (const chip of chips()) {
      const b = Marks.boxOf(chip), home = Marks.restBox(chip), near = [clamp(x, b.left, b.right), clamp(y, b.top, b.bottom)], direct = x > home.left && x < home.right && y > home.top && y < home.bottom, d = Math.hypot(near[0] - x, near[1] - y), k = World.falloff(d, reach); if (!k) continue;
      World.after(d / speed, () => { hit(chip, near, [(b.x - x) / b.w, Math.min(0, (b.y - y) / b.h) - 1], power * k, direct); if (direct) debris(chip, ...near, Math.min(12, 4 + power / 100), 0.7 + power / 1200); });
    }
  }

  // ---------- Events on the page ----------
  const titleOf = (chip) => (chip.querySelector('.KcY3wb') ?? chip).textContent.trim();
  const drawn = () => [...document.querySelectorAll('[role="main"] [role="gridcell"][data-column-index] [data-eventchip][role="button"]')].filter((c) => c.offsetHeight > 0);
  const chips = () => drawn().filter((c) => c.offsetHeight > 12);
  const isToday = (chip) => chip.closest('[role="gridcell"]')?.dataset.datekey === dayKey(new Date());
  // What's on now or, if nothing is, the next event today. Google may have redrawn an event since it was measured, so it's looked up by its id.
  function upcoming() {
    const today = drawn().filter(isToday); // very short events count too
    for (const { chip } of todaysLineUp()) { const shown = today.find((c) => c === chip) ?? today.find((c) => c.dataset.eventid === chip.dataset.eventid); if (shown) return shown; }
    return null;
  }
  // The event he works on: your pick, else what's on now or next, else the last one today.
  const target = () => (chosen && Marks.chipFor(chosen)) || automatic();
  function automatic() { const all = chips(); return upcoming() ?? all.filter(isToday).at(-1) ?? all[0] ?? null; }
  // Says which event that is, and why, so the menu never promises one event and picks another.
  function automaticLabel() {
    const chip = automatic(), next = upcoming(); if (!chip) return 'No events on screen';
    const why = next ? ('vellumCurrent' in next.dataset ? 'Now' : 'Whatever’s next today') : isToday(chip) ? 'Nothing left today, so the last one' : document.querySelector(`[role="main"] [role="gridcell"][data-column-index][data-datekey="${dayKey(new Date())}"]`) ? 'Nothing on today, so the first one' : 'Today isn’t on screen, so the first one';
    return why === 'Now' ? `Now: ${titleOf(chip)}` : `${why} (${titleOf(chip)})`;
  }
  // The middle of the part of the event you can see.
  function middle(chip) { const b = Marks.boxOf(chip); return [b.x, mix(Math.max(b.top, 205), Math.min(b.bottom, innerHeight - 20), 0.5)]; }
  // Hits an event at a point on screen. `toward` is the direction and `speed` how fast an average event would be sent off.
  // A lasting hit leaves it a little crooked, in the direction it was spun.
  function hit(chip, [x, y], toward, speed, lasting = false) {
    chip = Marks.live(chip); if (!chip) return; const acting = task && Marks.live(task.chip) === chip;
    if (acting && speed >= 100) { task.base = ACTING[playing]?.[1] ?? 'cry'; if (speed >= 110 && task.base !== 'joy') { if (task.feel !== 'ouch' || performance.now() - task.since > 350) feels('ouch', speed > 500 ? 900 : 600); } else if (task.base === 'joy') feels('joy'); }
    const box = Marks.boxOf(chip), long = Math.hypot(...toward) || 1; let motion = null;
    const body = World.body(Marks.keyOf(chip), box.w, box.h, (dx, dy, a, s) => {
      const shown = Marks.live(chip); if (!shown) return; if (motion && !motion[0].effect.target.isConnected) motion = null; // redrawn while it flew
      const now = { translate: `${dx}px ${dy + (box.h / 2) * s}px`, rotate: `${a}rad`, scale: `${1 + s * 0.5} ${1 - s}` }; // flattens against its bottom edge
      motion ??= Marks.parts(shown).map((el) => { const m = el.animate([now, now], { duration: 1000, fill: 'both', composite: 'add' }); m.pause(); return m; }); // added on top of any lasting tilt
      for (const m of motion) m.effect.setKeyframes([now, now]);
    }, () => { for (const m of motion ?? []) m.cancel(); }, (v) => landed(chip, v));
    const turn = World.push(body, clamp(x - box.x, -box.w / 2, box.w / 2), clamp(y - box.y, -box.h / 2, box.h / 2), (toward[0] / long) * speed, (toward[1] / long) * speed);
    if (acting && toward[1] < 0 && speed >= 250) once('launch', 400, clamp(speed / 900 / body.mass, 0.15, 1));
    if (!aloud || own || !lasting) return;
    const was = parseFloat(chip.style.rotate) || 0, now = clamp(was + clamp(turn * 1.3, -2.4, 2.4), -3, 3);
    body.a += ((was - now) * TAU) / 360; Marks.tilt(chip, now); // it doesn't jump: it settles into the new angle
  }
  // An event comes down hard: dust shoots out from under it, and the ones around it feel the thump. Those hops are too small to set off more.
  function landed(chip, speed) {
    if (speed > 150 && chip.isConnected) once('land', speed > 350 ? 70 : 220, clamp((speed - 100) / 700, 0.05, 1)); // every touchdown, softer each bounce
    if (speed < 260 || !chip.isConnected) return; const b = Marks.restBox(chip), k = clamp((speed - 200) / 600, 0.1, 1) * clamp((b.w * b.h) / 18700, 0.6, 1.5);
    for (let i = 0; i < 4 + 8 * k; i++) { const side = i % 2 ? 1 : -1; World.add({ shape: 'smoke', x: b.x + side * b.w * rand(0.2, 0.5), y: b.bottom, vx: side * rand(40, 190) * k, vy: rand(-45, -5), size: rand(8, 16), life: rand(0.45, 0.9), weight: -0.03, drag: 3.6, color: '#c9b08c', alpha: 0.8 * Math.min(1, k + 0.3) }); }
    for (const other of chips()) { if (other === chip) continue; const o = Marks.restBox(other), d = Math.hypot(o.x - clamp(o.x, b.left, b.right), o.y - clamp(o.y, b.top, b.bottom)) - Math.min(o.w, o.h) / 2; if (d < 90) World.after(Math.max(0, d) / 900, () => hit(other, [o.x + (b.x - o.x) * 0.3, o.top], [0, -1], 95 * k * (1 - Math.max(0, d) / 120))); }
  }
  const nudge = (chip) => { const b = Marks.restBox(chip); hit(chip, [b.x + pick([-1, 1]) * b.w * 0.3, b.top], [rand(-1, 1), -0.8], 150); };
  // A bullet that takes time to arrive, and what it does when it gets there.
  function shoot(from, to, land, speed = 2600) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]), tail = 70 / Math.max(long, 1); let there = false;
    effect((long / speed) * 1000, (p) => {
      g.strokeStyle = '#ffd65c'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(...at(from, to, Math.max(0, p - tail))); g.lineTo(...at(from, to, p)); g.stroke();
      if (p === 1 && !there) { there = true; land([(to[0] - from[0]) / long, (to[1] - from[1]) / long]); }
    });
  }
  const at = (a, b, p) => [mix(a[0], b[0], p), mix(a[1], b[1], p)];
  const casing = (x, y, floor, side = 1) => World.add({ x, y, vx: rand(-170, -60) * side, vy: rand(-330, -190), color: '#d9a63a', shape: 'shell', life: 1.5, weight: 1, drag: 0.3, floor: floor + rand(-3, 3) });
  // A bomb let go by a plane keeps the plane's speed, so it has to be dropped well before the target.
  const lead = (height, speed) => speed * World.fallTime(height);
  function drop(x, y, speed, ground, land) {
    const time = World.fallTime(ground - y); let there = false;
    effect(time * 1000, (p) => {
      const t = p * time, vy = World.GRAVITY * t; g.save(); g.translate(x + speed * t, y + (vy * t) / 2); g.rotate(Math.atan2(vy, speed) - Math.PI / 2); g.fillStyle = '#2f3327'; g.beginPath(); g.ellipse(0, 0, 5, 11, 0, 0, TAU); g.fill(); g.fillRect(-6, -14, 12, 5); g.restore();
      if (p === 1 && !there) { there = true; land(x + speed * time, ground); }
    });
  }

  // ---------- Building blocks for moves ----------
  const play = (ms, step = () => {}) => new Promise((done, fail) => tasks.push({ start: performance.now(), ms, step, done, fail }));
  // Says a line out loud if voices are on, or mumbles it. Returns how open the mouth is, as it goes.
  const utter = (text, who, name, tone, feel) => { const baby = me.young && who === 'foreman', actor = baby && Cowork.actor(text); if (actor) who = actor; const mouth = Voice.say(text, who, { quiet: !aloud || (baby && !actor) || Cowork.quiet('voice'), name, tone, feel, missed: () => { if (!baby) sfx('mumble', text); } }); if (!mouth.voiced && !baby) sfx('mumble', text); return mouth; };
  const mouth = (text, ms = 2400) => { const now = performance.now(); me.line = { text, hot: false, from: now, until: now + ms, mouth: Voice.say(text, 'foreman', { quiet: true }) }; }; // only moves his lips
  const say = (text, ms = 2400, hot = false, ...how) => { const now = performance.now(); me.line = { text, hot, from: now, until: now + ms, mouth: utter(text, 'foreman', ...how) }; };
  const readTime = (text) => (Voice.natural && aloud ? 800 + text.length * 58 : Voice.on && aloud ? 1400 + text.length * 72 : 850 + text.length * 42);
  const recite = async (ms, mouth, step) => { await play(ms, step); if (mouth.live()) await play(9000, () => { step(); return !mouth.live() || !Voice.busy; }); }; // his mouth keeps moving until the line is over
  const free = () => (Voice.busy ? play(9000, () => !Voice.busy) : null); // people let each other finish
  const talk = async (...args) => { await free(); tell(...args); };
  // How he looks when he says something, if it isn't just his mood.
  const FEEL = {
    'hostage.start': 'scared', 'hostage.end': 'stern', refused: 'shocked', 'javelin.end': 'smug', grab: 'shocked', stop: 'tired', 'airstrike.start': 'scared', 'dynamite.start': 'scared', 'drive.start': 'scared', 'drive.end': 'shocked', 'shootout.start': 'scared', 'shootout.back': 'shocked', 'battle.nuke': 'scared', 'battle.miss': 'tired',
    'nap.start': 'tired', 'nap.end': 'shocked', 'done.start': 'joy', 'clean.end': 'joy', 'camp.start': 'calm', 'camp.end': 'calm', 'backstab.start': 'joy', 'battle.win': 'joy', 'dynamite.end': 'smug', 'airstrike.end': 'smug', 'lasso.end': 'smug', 'slap.end': 'smug', 'sword.end': 'smug', 'ultra.end': 'joy', 'backstab.end': 'smug',
  };
  const feelFor = (key, voice, text) => (voice.hot ? 'furious' : voice.faces && !/^(scared|shocked)$/.test(FEEL[key]) ? voice.faces[text.length % voice.faces.length] : FEEL[key] ?? 'stern');
  // Who says each moment that isn't his, and how they feel about it.
  const OTHERS = { event: ['event', 'hurt'], thanks: ['event', 'joy'], rival: ['rival', 'tired'], demand: ['bandit', 'furious'], doubt: ['bandit', 'smug'], oath: ['bandit', 'stern'], free: ['bandit', 'calm'], workers: ['worker', 'tired'], first: ['bag', 'smug'], second: ['ski', 'smug'], third: ['bandana', 'furious'], bye: ['ski', 'joy'] };
  // Lets the AI voices work ahead: every line of the coming scene, said the way it will be said.
  function rehearse(act) {
    const move = { celebrate: 'done', slash: 'sword', driveThru: 'drive', cleanUp: 'clean' }[act.name] ?? act.name; if (!BEATS[move] || !aloud) return;
    const chip = target(), name = chip ? short(chip) : '', { voice } = scene;
    Voice.prepare(BEATS[move].map((beat) => { const key = `${move}.${beat}`, text = scene.line(key, { task: name || undefined }), [part, feel] = OTHERS[beat] ?? ['foreman', feelFor(key, voice, text)], who = part === 'event' ? voice.partner ?? part : part, rider = Draw.RIDERS.some((r) => r.mask === who); return [text, who, { name, tone: who === 'foreman' || rider ? voice.tone : undefined, feel: rider && voice.hot ? 'furious' : feel }]; }));
  }
  const steamy = () => Boolean(aloud && scene?.voice.discreet);
  const look = (name) => { me.look = FACES[name]; };
  const resting = () => (VOICES[mood] ?? VOICES.classic).rest ?? 'stern';
  // Says one of his lines in the chosen mood. In the sweet moods a few hearts drift up.
  function tell(key, chip = null, ms = 2400, hot = false) {
    const cast = (busy && scene) || Lines.open(mood, !aloud || own), { voice } = cast, text = cast.line(key, chip?.nodeType ? { task: short(chip) } : chip && typeof chip === 'object' ? chip : typeof chip === 'object' ? { task: undefined } : chip); // an event, or the words to fill in
    const feel = feelFor(key, voice, text); look(feel);
    say(text, Math.max(ms, readTime(text)), hot || Boolean(voice.hot), chip && typeof chip === 'object' ? chip.task ?? (chip.nodeType ? short(chip) : '') : '', voice.tone, feel);
    if (voice.hearts) for (let i = 0; i < 4; i++) { const dx = rand(-26, 26), wait = i * 0.12, size = rand(5, 8); effect(1700, (p) => { const q = clamp((p - wait) / (1 - wait), 0, 1); if (!q) return; const x = me.x + dx + Math.sin(q * 7 + i) * 5, y = me.y - 70 - q * 62; g.globalAlpha = Math.sin(q * Math.PI); g.translate(x, y); g.scale(size / 8, size / 8); const heart = new Path2D('M0 8C-14-2-7-11 0-4 7-11 14-2 0 8z'); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(heart); g.fillStyle = '#e8436e'; g.fill(heart); }); }
  }
  const face = (x) => { me.dir = x >= me.x ? 1 : -1; };

  async function walkTo(x, y, speed = 0.42) {
    const from = [me.x, me.y], distance = Math.hypot(x - me.x, y - me.y);
    if (distance < 4) return;
    face(x); const ms = distance / speed + 220; let gone = 0, cycle = 0, steps = 0, skid = false;
    try {
      await play(ms, (p) => {
        const [q, v, push] = Motion.travel(p, ms), pace = (v * distance * 1000) / ms, step = Motion.stepAt(pace); cycle += (q * distance - gone) / (2 * step); gone = q * distance;
        const { pose, lift, run } = Motion.gait(cycle, step); me.x = mix(from[0], x, q); me.y = mix(from[1], y, q); me.lift = lift; me.quick = p < 0.96;
        me.pose = { ...pose, lean: pose.lean + (push > 0 ? 0.12 : push < 0 ? -0.24 * run - 0.08 : 0) }; // leans into the start, and back to brake
        if (Math.floor(cycle * 2) !== steps) { steps = Math.floor(cycle * 2); if (distance > 60) puff(me.x + 6 * me.dir, me.y - 1, 0.14 + 0.16 * run, '#c9b08c'); }
        if (push < 0 && !skid) { skid = true; if (run > 0.4) for (let i = 0; i < 6; i++) World.add({ shape: 'smoke', x: me.x + rand(0, 16) * me.dir, y: me.y - 2, vx: rand(60, 200) * me.dir, vy: rand(-50, -10), size: rand(5, 10), life: rand(0.4, 0.8), weight: -0.03, drag: 3.5, color: '#c9b08c' }); }
      });
    } finally { me.lift = 0; }
    me.pose = STAND; me.quick = false;
  }
  // Scrolls the event into view if needed.
  function scrollTo(chip) {
    const scroller = Marks.scrollerOf(chip), b = Marks.boxOf(chip);
    if (!scroller || (b.top <= innerHeight - 90 && b.bottom >= 250)) return false;
    const s = scroller.getBoundingClientRect(); scroller.scrollBy({ top: b.top - s.top - s.height * 0.3, behavior: 'smooth' });
    return true;
  }
  async function reveal(chip) { if (scrollTo(chip)) await play(700); }
  // Shows which event you picked in the menu: scrolls to it, outlines it and gives it a little push.
  let pointing = 0;
  function pointOut(chip) {
    clearTimeout(pointing); pointing = setTimeout(() => {
      if (!chip.isConnected || busy || !stage) return;
      face(Marks.boxOf(chip).x); nudge(chip); chip.dataset.vellumDrop = ''; setTimeout(() => { delete chip.dataset.vellumDrop; }, 1400);
    }, scrollTo(chip) ? 700 : 0);
  }
  // Walks up beside the event he's working on.
  async function approach(gap = 58) {
    const chip = target();
    if (!chip) { say('No events here to boss around.'); await play(1200); return null; }
    await reveal(chip); cast(chip);
    const [x, y] = middle(chip), box = Marks.boxOf(chip), left = box.left - gap;
    await walkTo(left > 20 ? left : box.right + gap, clamp(y + 36, 130, innerHeight - 14), 0.55);
    face(x); if (steamy() && Math.random() < 0.6) { sfx('wah'); await play(1500, (p) => { me.pose = { ...STAND, lean: Math.sin(p * Math.PI * 4) * 0.13, armF: [0.7, 2.2], armB: [-0.7, -2.2] }; }); me.pose = STAND; } // struts in
    return chip;
  }
  const STRIKE = (a, lean = 0.2) => ({ ...STAND, lean, armF: [a, a] });

  // Winds up, throws the rope's end at a point, then lets it fall.
  async function lash(tip, onHit, slow = 1) {
    me.quick = true;
    await play(300 * slow, (p) => { const a = mix(0.4, -2.7, ease(p)); me.pose = { ...STAND, lean: -0.22 * ease(p), armF: [a, a - 0.4] }; });
    sfx('whoosh'); const from = me.rope.tip;
    await play(170 * slow, (p) => { const q = p * p, a = mix(-2.7, 1.5, ease(p)); me.pose = { ...STAND, lean: mix(-0.22, 0.32, p), armF: [a, a + 0.1] }; me.pull = [mix(from[0], tip[0], q), mix(from[1], tip[1], q) - Math.sin(p * Math.PI) * 46]; });
    onHit(); me.pull = tip; await play(90); me.pull = null; me.quick = false;
    await play(330 * slow, (p) => { me.pose = { ...STAND, lean: mix(0.3, 0, ease(p)), armF: [mix(1.5, 0.4, ease(p)), mix(1.6, 0.6, ease(p))] }; });
  }
  const holdRope = (length) => { me.rope = new Rope([me.x, me.y - 45], length); };

  // ---------- Moves ----------
  async function whip(moment = 'whip.start') {
    const chip = await approach(); if (!chip) return;
    await talk(moment, chip, 2600);
    holdRope();
    for (let i = 0; i < 3; i++) {
      const [x, y] = middle(chip), tip = [x + rand(-30, 30), y + rand(-18, 18)];
      await lash(tip, () => { sfx('crack'); hit(chip, tip, [me.dir, -0.5], 330); scar('slash', chip, ...tip, { angle: rand(-0.7, 0.7) }); sparks(...tip, 10, ['#ffb347', '#e2371b', '#fff2b0'], 1, [me.dir, -0.6]); effect(650, (p) => shout(g, 'CRACK!', tip[0], tip[1] - 20, 22, '#e2371b', p)); });
    }
    if (moment === 'whip.start') { await cry(chip, 'whip'); await talk('whip.end', chip, 1800); await play(1300); }
  }
  async function ultra() {
    const chip = await approach(); if (!chip) return;
    holdRope(); await talk('ultra.start', chip, 1600, true); sfx('charge');
    await play(1600, (p) => {
      me.pose = { ...STAND, lean: -0.15, armF: [-2.6, -2.9], armB: [2.5, 2.8] }; me.shake = p * 2.5;
      g.save(); g.lineCap = 'round'; g.strokeStyle = '#ff9b21'; g.lineWidth = 2.5; // gathering power
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + p * 2.4, k = (p * 3 + i / 5) % 1, r = mix(125, 42, k); g.globalAlpha = p * Math.sin(k * Math.PI); g.beginPath(); g.moveTo(me.x + Math.cos(a) * r, me.y - 38 + Math.sin(a) * r); g.lineTo(me.x + Math.cos(a) * (r + 18), me.y - 38 + Math.sin(a) * (r + 18)); g.stroke(); }
      g.restore();
    });
    me.shake = 0; const tip = middle(chip);
    await lash(tip, () => {
      sfx('megaCrack'); scar('cracks', chip, ...tip, { lines: Marks.crackLines() }, true); hit(chip, tip, [me.dir * 0.6, -1], 620, true); blast(...tip, 170, 110); debris(chip, ...tip, 12, 1.1); sparks(...tip, 40, ['#ffb347', '#e2371b', '#fff2b0'], 2.4);
      effect(480, (p) => { g.strokeStyle = '#fff'; g.globalAlpha = (1 - p) * 0.8; g.lineWidth = 14 * (1 - p); g.beginPath(); g.arc(...tip, 320 * (1 - (1 - p) ** 3), 0, TAU); g.stroke(); });
      effect(2000, (p) => shout(g, 'MEGA ULTRA CRACK!', clamp(tip[0], 260, Math.max(260, innerWidth - 260)), Math.max(120, tip[1] - 125), 46, '#e2371b', p));
    }, 1.3);
    await play(1100); await cry(chip, 'ultra'); await talk('ultra.end', chip); await play(900);
  }
  async function airstrike() {
    const chip = await approach(150); if (!chip) return;
    await talk('airstrike.start', chip, 3800, true); sfx('planes'); if (task) task.up = true;
    const duck = { lean: 0.9, armF: [2.4, 3], armB: [2.2, 2.9], legF: [1.1, -1], legB: [0.6, -1.3] }, box = Marks.boxOf(chip), [cx, cy] = middle(chip);
    const tall = Math.min(box.h, innerHeight - 260) / 2 - 12, SPEED = 640, from = -720, to = innerWidth + 440;
    const bombs = Array.from({ length: 7 }, (_, i) => ({ x: cx + (i / 6 - 0.5) * 0.8 * box.w, y: cy + rand(-1, 1) * Math.max(0, tall) })); // a stick of bombs walks across it
    await play(((to - from) / SPEED) * 1000, (p) => {
      me.pose = duck; const now = performance.now(), nose = mix(from, to, p), high = 112 + Math.sin(p * 9) * 8;
      plane(g, nose, high, 1.25, now); plane(g, nose - 210, 172 + Math.sin(p * 9 + 1) * 8, 0.95, now + 300);
      bombs.forEach((b, i) => {
        if (b.gone || nose < b.x - lead(b.y - high - 14, SPEED)) return;
        b.gone = true; drop(nose, high + 14, SPEED, b.y, (x, y) => { sfx('boom'); explosion(x, y); if (i % 2 === 0) scar('crater', chip, x, y, { size: rand(20, 32) }); });
      });
    });
    me.pose = STAND; if (task) task.up = false; await cry(chip, 'airstrike'); await talk('airstrike.end', chip); await play(1300);
  }
  async function dynamite() {
    const chip = await approach(30); if (!chip) return;
    const [bx, by] = [clamp(Marks.boxOf(chip).left + 26, 20, innerWidth), me.y - 4], dir = me.dir; let fuse = 1;
    const tnt = () => {
      g.save(); g.translate(bx, by); for (const x of [-8, 0, 8]) { g.fillStyle = '#c9302c'; g.strokeStyle = '#5c1210'; g.lineWidth = 1.3; g.beginPath(); g.roundRect(x - 4, -24, 8, 24, 2); g.fill(); g.stroke(); } g.fillStyle = '#2a2320'; g.fillRect(-13, -15, 26, 4); g.restore();
      const end = [mix(bx, me.x, fuse), mix(by - 24, me.y - 6, fuse)], path = new Path2D(); path.moveTo(bx, by - 24); path.quadraticCurveTo((bx + end[0]) / 2, by + 4, ...end); stroke(g, path, 1.6, '#6b5a48');
      if (fuse < 1 && Math.random() < 0.6) sparks(...end, 2, ['#ffe27a', '#ff9b21'], 0.35);
    };
    me.before = tnt; me.pose = { ...STAND, lean: 0.8, armF: [1, 1.1], legF: [0.8, -0.6], legB: [0.3, -0.8] }; sfx('thud'); await play(500);
    await walkTo(clamp(me.x - dir * 130, 30, innerWidth - 30), me.y, 0.4); face(bx);
    await talk('dynamite.start', chip, 1900, true); await play(500); sfx('fuse');
    await play(1300, (p) => { fuse = 1 - ease(p); me.pose = { ...STAND, lean: -0.2, armF: [2.5, 3.6], armB: [2.4, 3.4] }; });
    me.before = null; sfx('boom'); sfx('megaCrack'); explosion(bx + 20 * dir, by - 20, 2.2); scar('crater', chip, bx + 14 * dir, by - 12, { size: 46 });
    effect(1100, (p) => shout(g, 'KABOOM!', bx, Math.max(110, by - 120), 50, '#e2371b', p));
    const stood = me.x, flung = clamp(me.x - dir * 46, 20, innerWidth - 20); // the shock wave reaches him too
    await play(1500, (p) => { const q = clamp((p - 0.06) * 3, 0, 1); me.x = mix(stood, flung, 1 - (1 - q) ** 3); me.tip = Math.sin(q * Math.PI) * 1.4; const k = Math.max(0, 1 - q); me.pose = { ...STAND, lean: -0.7 * Math.sin(q * Math.PI), armF: [0.4 + 1.8 * k, 0.6 + 2 * k], armB: [-0.3 - 1.6 * k, -0.5 - 1.8 * k], legF: [0.2 + 0.5 * k, 0] }; }); me.tip = 0;
    me.pose = STAND; await cry(chip, 'dynamite'); await talk('dynamite.end', chip); await play(1000);
  }
  async function ride() {
    const chip = await approach(200); if (!chip) return;
    const [cx, cy] = middle(chip), y = clamp(cy + 50, 210, innerHeight - 30), box = Marks.boxOf(chip), prints = [0.15, 0.32, 0.5, 0.68, 0.85].map((k) => box.left + k * box.w);
    await walkTo(-60, me.y, 1); await talk('ride.start', chip, 4200); sfx('whinny'); let beat = 0, struck = false;
    await play(3600, (p) => {
      const t = p * 72; me.x = mix(-120, innerWidth + 150, p); me.y = y - 38 + Math.sin(t) * 3; me.dir = 1; me.pose = { lean: 0.15 + Math.sin(t) * 0.06, armF: [0.9, 1.4], armB: [-2.4 + Math.sin(t) * 0.25, -2.8], legF: [0.9, -0.2], legB: [0.7, -0.4] };
      const step = Math.floor((t / TAU) * 4); if (step !== beat) { beat = step; if (step % 4) sfx('hoof'); if (step % 2) puff(me.x - 46, y - 4, 0.35, '#c9a77c'); } // three hoofbeats and a gap: a gallop
      me.before = () => horse(g, me.x - 2, y, t); me.saddle = () => horse(g, me.x - 2, y, t, true);
      if (!struck && me.x > box.left - 30) { struck = true; hit(chip, [box.left, y - 20], [0.75, -1], 640, true); debris(chip, box.left, y - 10, 9, 0.9, [1, -1]); }
      while (prints.length && me.x > prints[0] + 40) { const px = prints.shift(); scar('hoof', chip, px, y - 6 + (prints.length % 2) * 13, { angle: rand(-0.3, 0.3) }); }
    });
    me.before = me.saddle = null; me.x = -40; me.pose = STAND; await cry(chip, 'ride'); // it yells after him
  }
  async function lasso() {
    const chip = await approach(95); if (!chip) return;
    holdRope(120); await talk('lasso.start', chip, 2200); sfx('swirl');
    const loop = (x, y, w, h) => { const path = new Path2D(); path.ellipse(x, y, w, h, 0, 0, TAU); stroke(g, path, 2.4, '#a87b45'); };
    await play(1500, (p) => { const a = p * 24; me.pose = { ...STAND, armF: [2.7 + Math.sin(a) * 0.15, 3] }; me.pull = [me.x + Math.cos(a) * 34, me.y - 118 + Math.sin(a) * 9]; loop(...me.pull, 22, 7); });
    const [x, y] = middle(chip), from = me.pull, box = Marks.boxOf(chip); me.quick = true; sfx('whoosh');
    await play(330, (p) => { const a = mix(2.8, 1.5, ease(p)); me.pose = STRIKE(a, 0.25); me.pull = [mix(from[0], x, p), mix(from[1], y, p) - Math.sin(p * Math.PI) * 40]; loop(...me.pull, mix(22, box.w / 2 + 14, p), mix(7, 18, p)); });
    scar('rope', chip, box.x, y, {}, true); sfx('crack'); me.pull = [me.dir > 0 ? box.left : box.right, y]; me.quick = false;
    for (let i = 0; i < 3; i++) { hit(chip, me.pull, [-me.dir, -0.12], 420); sfx('creak'); await play(520, (p) => { const k = Math.sin(p * Math.PI); me.pose = { lean: -0.25 - k * 0.35, armF: [1.5, 1.6], armB: [1.3, 1.5], legF: [0.6, 0.3], legB: [0.1, -0.5] }; }); }
    if (aloud && !own) Marks.tilt(chip, -2 * me.dir);
    me.pull = null; me.rope = null; me.pose = STAND; await cry(chip, 'lasso'); await talk('lasso.end', chip); await play(1500);
  }
  async function hammer(times, onHit) {
    me.after = (hand) => tool(g, hand, me.shown.armF[1] + 0.2, 15, 6, me.dir);
    for (let i = 0; i < times; i++) { await play(260, (p) => { me.pose = STRIKE(mix(1.3, -2.2, ease(p)), 0); }); me.quick = true; await play(110, (p) => { me.pose = STRIKE(mix(-2.2, 1.5, p * p)); }); me.quick = false; onHit(i); await play(90); }
    me.after = null; me.pose = STAND;
  }
  // Suspicious noises from behind the event. He's only hanging a sign.
  async function squeaks(chip) {
    const from = [me.x, me.y], b = Marks.boxOf(chip), top = Math.max(b.top, 150), low = top + 58; let n = 0;
    await walkTo(b.x, top + 90, 0.5); me.hidden = top; me.y = low;
    await play(5200, (p) => {
      const pace = p < 0.6 ? p * 10 : 6 + (p - 0.6) * 25, beat = Math.floor(pace); me.y = low + Math.abs(Math.sin(pace * Math.PI)) * 12; if (beat === n) return; n = beat;
      sfx('squeak', n % 2); if (n % 2) { sfx('thud'); hit(chip, [b.x, top + 8], [0, 1], 120); } const x = b.x + rand(-50, 50); effect(600, (q) => shout(g, n % 2 ? 'THUMP' : 'SQUEAK', x, top - 70 - q * 20, 15, '#7a4a2c', q));
    });
    await play(600); me.y = low - 10; look('shocked'); await talk('caught', null, 2300); await play(2200); await free(); me.hidden = null; me.y = top + 90; await walkTo(...from, 0.6); face(b.x);
  }
  async function poster() {
    const chip = await approach(34); if (!chip) return;
    const b = Marks.boxOf(chip), [, y] = middle(chip), scale = clamp((b.h - 10) / 100, 0.55, 1), x = me.dir > 0 ? b.right - 46 * scale - 3 : b.left + 46 * scale + 6;
    if (steamy() && Math.random() < 0.35) await squeaks(chip);
    await talk('poster.start', chip, 2600); scar('poster', chip, x, clamp(y + 10, b.top + 50 * scale, Math.max(b.top + 50 * scale, b.bottom - 52 * scale)), { scale }, true);
    await hammer(3, () => { sfx('thud'); hit(chip, [x, b.top + 20], [me.dir, 0.3], 170); });
    await cry(chip, 'poster'); await talk('poster.end', chip, 2000); await play(1700);
  }
  async function brand() {
    const chip = await approach(48); if (!chip) return;
    const [x, y] = middle(chip), tip = [x, y + 6];
    me.after = ([hx, hy]) => { const at = me.pull ?? [hx + 34 * me.dir, hy - 12], rod = new Path2D(); rod.moveTo(hx, hy); rod.lineTo(...at); stroke(g, rod, 3, '#55524e'); g.save(); g.shadowColor = '#ff7a18'; g.shadowBlur = 14; g.fillStyle = '#ff7a18'; g.beginPath(); g.roundRect(at[0] - 9, at[1] - 6, 18, 12, 3); g.fill(); g.restore(); };
    await talk('brand.start', chip, 2000); me.pose = STRIKE(1.2, 0); await play(800);
    const from = [me.x + 50 * me.dir, me.y - 60];
    await play(260, (p) => { me.pose = STRIKE(1.5, 0.35 * p); me.pull = [mix(from[0], tip[0], ease(p)), mix(from[1], tip[1], ease(p))]; });
    sfx('sizzle'); hit(chip, tip, [me.dir, 0], 230); scar('brand', chip, ...tip, {}, true); let n = 0;
    await play(1100, (p) => { if (p * 6 > n) { n++; puff(tip[0] + rand(-20, 20), tip[1], 0.5, '#8c8680'); } });
    await play(350, (p) => { me.pull = [mix(tip[0], from[0], ease(p)), mix(tip[1], from[1], ease(p))]; me.pose = STRIKE(1.2, 0.35 * (1 - p)); });
    me.after = me.pull = null; me.pose = STAND; await cry(chip, 'brand'); await talk('brand.end', chip); await play(1300);
  }
  async function camp() {
    const chip = await approach(44); if (!chip) return;
    const b = Marks.boxOf(chip), fx = me.dir > 0 ? b.left + 30 : b.right - 30;
    scar('fire', chip, fx, me.y - 2, {}, true); sfx('sizzle'); await talk('camp.start', chip, 2800); await play(900); sfx('guitar'); let n = 0;
    me.after = ([hx, hy]) => { g.save(); g.translate(hx - 4 * me.dir, hy + 1); g.scale(me.dir, 1); g.rotate(-0.35); g.fillStyle = '#b8732f'; g.strokeStyle = '#4a2a12'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(-3, 0, 9, 8, 0, 0, TAU); g.ellipse(7, 0, 6, 6, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#4a2a12'; g.fillRect(12, -2, 24, 3.4); g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.fill(); g.restore(); };
    await play(7200, (p) => {
      const s = Math.sin(p * 90) * 0.18; me.pose = { lean: 0.08 + Math.sin(p * 22) * 0.05, armF: [0.35 + s, 1.5 + s], armB: [0.7, 1.9], legF: [1.35, 0.1], legB: [1.1, -0.3] };
      if (p * 11 > n) { n++; const nx = me.x + rand(-6, 16), char = pick(['♪', '♫']); effect(1700, (q) => { g.globalAlpha = Math.sin(q * Math.PI); g.font = '700 17px system-ui'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillStyle = '#7a4a2c'; const y = me.y - 62 - q * 52, x = nx + Math.sin(q * 5) * 9; g.strokeText(char, x, y); g.fillText(char, x, y); }); }
    });
    me.after = null; me.pose = STAND; await cry(chip, 'camp'); await talk('camp.end', chip); await play(1400);
  }
  async function crew() {
    const chip = await approach(70); if (!chip) return;
    const b = Marks.boxOf(chip), floor = Math.min(b.bottom - 3, innerHeight - 24), line = scene.line('crew.workers');
    await talk('crew.start', chip, 2600); sfx('call'); await play(500);
    const gang = ['#d9a400', '#2f6fb3', '#b3352b'].map((hat, i) => ({ hat, x: b.x + (i - 1) * 46 - 8, from: b.x + (b.x < innerWidth / 2 ? -1 : 1) * (innerWidth / 2 + 60 + i * 50) }));
    await play(1900, (p) => gang.forEach((w, i) => figure(g, { x: mix(w.from, w.x, ease(p)), y: floor - 8, dir: Math.sign(w.x - w.from), size: 0.72, hat: w.hat, pose: walkPose((ease(p) * Math.abs(w.x - w.from)) / 8 + i) })));
    scar('crew', chip, b.x, floor, {}, true); let hits = 0, workers = null;
    await free(); await play(Math.max(3800, readTime(line) / 0.6),  (p) => { const n = Math.floor(p * 11); if (n !== hits) { hits = n; sfx('clink'); hit(chip, [b.x + ((n % 3) - 1) * 46, floor - 26], [pick([-1, 1]), -0.4], 110); } if (p > 0.15) workers ??= utter(line, 'worker', '', undefined, 'tired'); if (p > 0.15 && p < 0.78) bubble(g, line, b.x - 50, floor - 80); });
    await talk('crew.end', chip, 2200); await play(1200);
  }
  async function duel() {
    const chip = await approach(130); if (!chip) return;
    const y = me.y, side = me.dir, goal = clamp(me.x + 330 * side, 60, innerWidth - 60), start = goal + 500 * side, rival = { outfit: 'rival', x: start, y, dir: -side, hat: '#26262b', pose: STAND, line: null, rot: 0 }, cx = (me.x + goal) / 2;
    me.before = () => {
      figure(g, rival); g.save(); g.font = '700 12px system-ui, sans-serif'; g.textAlign = 'center'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.fillStyle = Draw.INK; g.strokeText('Procrastination', rival.x, y + 19); g.fillText('Procrastination', rival.x, y + 19); g.restore();
      if (rival.line) bubble(g, rival.line, rival.x, y - 118);
    };
    await play(1500, (p) => { rival.x = mix(start, goal, ease(p)); rival.pose = walkPose((ease(p) * Math.abs(goal - start)) / 13.4); });
    rival.pose = STAND; rival.line = scene.line('duel.rival'); rival.face = FACES.smug; { const mouth = utter(rival.line, 'rival', '', undefined, 'tired'); await recite(readTime(rival.line), mouth, () => { rival.talk = mouth(); }); rival.talk = 0; await free(); } rival.face = FACES.shocked;
    for (const n of ['3', '2', '1']) { sfx('tick'); await play(700, (p) => shout(g, n, cx, y - 125, 80, '#e0b400', p)); }
    rival.line = null; let shot = false; me.quick = true;
    me.after = ([hx, hy]) => { g.save(); g.translate(hx, hy); g.scale(side, 1); g.fillStyle = '#3a3a40'; g.beginPath(); g.roundRect(-2, -5, 17, 5, 1.5); g.roundRect(-2, -3, 6, 9, 1.5); g.fill(); g.restore(); };
    await play(1000, (p) => {
      shout(g, 'DRAW!', cx, y - 125, 64, '#e2371b', p); me.pose = { ...STAND, lean: -0.08, armF: [1.55, 1.55] };
      if (!shot && p > 0.22) { shot = true; sfx('shot'); sparks(me.x + 50 * side, me.y - 50, 8, ['#ffe27a', '#ff9b21'], 0.6); rival.hat = null; rival.face = FACES.out; effect(1500, (q) => { g.translate(goal + 50 * q * side, y - 92 - 70 * Math.sin(q * Math.PI) + 90 * q); g.rotate(q * 9); g.fillStyle = '#26262b'; g.beginPath(); g.roundRect(-13, 0, 26, 3, 1.5); g.roundRect(-6, -9, 12, 9, 2); g.fill(); }); }
      if (p > 0.24) { const q = (p - 0.24) / 0.42; rival.rot = (q < 1 ? q * q : 1 - Math.abs(Math.sin((q - 1) * 5)) * 0.09 * Math.max(0, 1.8 - q)) * 1.5 * side; } // topples, then bounces once
    });
    me.quick = false; me.after = null; me.pose = STAND; sfx('sadTrombone'); feels('joy'); await talk('duel.end', chip, 2600); await play(1300);
    await play(450, (p) => { g.globalAlpha = 1; rival.y = y + p * 60; }); me.before = null;
    const b = Marks.boxOf(chip); scar('tomb', chip, clamp(goal, b.left + 36, b.right - 36), Math.min(b.bottom - 2, Math.max(y, b.top + 66)), {}, true); await play(1100);
  }
  // Hides behind a tree that wasn't there a second ago and shoots it out with your event.
  async function shootout() {
    const chip = await approach(150); if (!chip) return;
    const dir = me.dir, x = me.x, ground = me.y, trunk = x + 12 * dir; let grow = 0, sway = 0, armed = false;
    const leaves = () => { const bits = Array.from({ length: 5 }, () => [trunk + rand(-45, 45), ground - rand(120, 185), rand(0, 6)]); effect(1500, (p) => { g.globalAlpha = 1 - p; g.fillStyle = '#4c8b3a'; for (const [lx, ly, r] of bits) { g.beginPath(); g.ellipse(lx + Math.sin(p * 9 + r) * 12, ly + p * 110, 5, 2.4, r + p * 6, 0, TAU); g.fill(); } }); };
    me.after = ([hx, hy]) => { if (armed) { g.save(); g.translate(hx, hy); g.scale(dir, 1); g.fillStyle = '#3a3a40'; g.beginPath(); g.roundRect(-2, -5, 19, 5, 1.5); g.roundRect(-2, -3, 6, 9, 1.5); g.fill(); g.restore(); } if (grow) Draw.tree(g, trunk, ground + 4, grow, sway); };
    await talk('shootout.start', chip, 1500, true); sfx('sprout'); await play(750, (p) => { grow = Math.max(0.01, spring(p)); });
    grow = 1; const HIDE = { lean: 0.05, armF: [0.3, 2.6], armB: [0.2, 2.4], legF: [0.1, 0.05], legB: [-0.05, 0] }, AIM = { ...STAND, lean: 0.2, armF: [1.55, 1.55], armB: [1.3, 1.6] };
    const slide = (to, pose) => { const from = me.x; me.pose = pose; return play(230, (p) => { me.x = mix(from, to, ease(p)); }); };
    await slide(trunk, HIDE); await play(350);
    for (let round = 0; round < 3; round++) {
      armed = true; await slide(trunk + 30 * dir, AIM);
      for (let i = 0; i < 3; i++) {
        const [cx, cy] = middle(chip), b = Marks.restBox(chip), to = [cx + rand(-0.36, 0.36) * b.w, cy + rand(-0.3, 0.3) * Math.min(b.h, 130)], muzzle = [me.x + 42 * dir, me.y - 52];
        sfx('pistol'); sparks(...muzzle, 4, ['#ffe27a', '#ff9b21'], 0.35, [dir, 0]); casing(me.x + 24 * dir, me.y - 54, ground, dir);
        shoot(muzzle, to, (way) => { sparks(...to, 5, ['#ffe27a', '#e2371b'], 0.5, [-way[0], -way[1] - 0.4]); debris(chip, ...to, 2, 0.5, [-way[0], -0.6]); scar('bullet', chip, ...to); hit(chip, to, way, 190); });
        me.quick = true; await play(70, () => { me.pose = { ...AIM, armF: [1.95, 2] }; }); me.quick = false; me.pose = AIM; await play(130);
      }
      await slide(trunk, HIDE); armed = false; if (round === 2) break;
      if (round === 0) { feels('mad', 2600); await talk('shootout.back', chip, 1700, true); }
      for (let i = 0; i < 3; i++) { const b = Marks.boxOf(chip), edge = dir > 0 ? b.left : b.right, y = ground - rand(35, 95); sfx('pistol'); const gun = [edge, y + rand(-20, 20)]; hit(chip, gun, [dir, 0], 130); // it recoils too
        shoot(gun, [trunk + 12 * dir, y], () => { sfx('ping'); sparks(trunk + 12 * dir, y, 6, ['#8a5a33', '#d9b27c'], 0.6, [dir, -0.4]); leaves(); }); await play(190, (p) => { sway = Math.sin(p * 12) * 0.03 * (1 - p); }); }
      await play(300);
    }
    await play(350); await cry(chip, 'shootout'); await talk('shootout.end', chip, 2300); await slide(trunk + 34 * dir, STAND); await play(1000);
    await play(380, (p) => { grow = Math.max(0.01, 1 - ease(p)); }); me.after = null; await play(400);
  }
  // Words from the event itself.
  // An event talks, and shows how it feels about it.
  const reply = (chip, text, ms = 1700, feel = 'scared') => {
    if (/^EXCUSE me/.test(text)) { if (aloud) Sfx.hush(); sfx('scratch'); } // the music stops dead
    const b = Marks.restBox(chip), mouth = utter(text, scene?.voice.partner ?? 'event', short(chip), undefined, feel === 'joy' ? 'joy' : 'hurt'), now = performance.now();
    if (me.line) me.line.until = Math.min(me.line.until, now + 140); // his bubble makes way for this one, unless he is still talking
    if (!task || Marks.live(task.chip) !== Marks.live(chip)) cast(chip); Object.assign(task, { mouth, talking: now + ms }); feels(feel !== 'scared' ? feel : ACTING[playing]?.[2] ?? 'cry', ms); hit(chip, [b.x, b.bottom - 2], [0, -1], 80); // a little hop
    if (scene?.voice.partner === 'diva' && feel !== 'joy' && !task.stung) { const own = task; own.stung = true; setTimeout(() => { if (task === own && aloud) sfx('organ'); }, ms - 150); } // dun dun DUNNN, once a move
    const own = task; spoken(ms, mouth, (p) => { if (mouth.live()) own.talking = Math.max(own.talking, performance.now() + 150); bubble(g, text, b.x, Math.max(130, b.top - 4), false, Math.max(0.01, p < 0.25 ? spring(p / 0.25) : p > 0.9 ? (1 - p) * 10 : 1)); });
  };
  // The far side of the event, or this side again if there's no room over there.
  const across = (chip, gap) => { const b = Marks.boxOf(chip), x = me.dir > 0 ? b.right + gap : b.left - gap; return x > 24 && x < innerWidth - 24 ? x : me.x; };

  async function slap() {
    const chip = await approach(74); if (!chip) return;
    const b = Marks.boxOf(chip), spot = middle(chip), dir = me.dir, big = clamp(Math.max(b.w, 110) / 62, 1.8, 3.6), SKIN = '#ffd9b8'; let size = 0.22, at = null, angle = 0, color = SKIN;
    me.after = ([hx, hy]) => { const [x, y] = at ?? [hx, hy - 6]; if (at) { const arm = new Path2D(); arm.moveTo(hx, hy); arm.quadraticCurveTo((hx + x) / 2, (hy + y) / 2 - 14, x, y + 30 * size); stroke(g, arm, 3.4); } Draw.palm(g, x, y, size, angle, color); };
    await talk('slap.start', chip, 1700); await play(900, (p) => { me.pose = STRIKE(mix(0.4, 1.4, ease(p)), 0); });
    sfx('swell'); const back = [me.x - 74 * dir, Math.max(150, me.y - 120)];
    await play(1000, (p) => { const a = mix(1.4, -2.3, ease(Math.min(1, p * 1.6))); me.pose = { ...STAND, lean: -0.25 * ease(p), armF: [a, a] }; size = mix(0.22, big, spring(p) * ease(Math.min(1, p * 1.8))); at = [mix(me.x + 20 * dir, back[0], ease(p)), mix(me.y - 60, back[1], ease(p))]; angle = -0.5 * dir * ease(p); me.shake = p; });
    me.shake = 0; me.quick = true; sfx('whoosh'); await play(210);
    await play(120, (p) => { me.pose = STRIKE(mix(-2.3, 1.5, p), mix(-0.25, 0.4, p)); at = [mix(back[0], spot[0], p), mix(back[1], spot[1], p * p)]; angle = mix(-0.5, 0.25, p) * dir; });
    sfx('slap'); hit(chip, [spot[0], spot[1] - Math.min(26, b.h / 4)], [dir, -0.8], 950, true); debris(chip, ...spot, 6, 1, [dir, -0.5]); scar('slap', chip, ...spot, { size: Math.min(big, Math.max(0.8, b.h / 84)) * 0.8, angle: 0.25 * dir }, true); sparks(...spot, 26, ['#fff2b0', '#ffb347', '#ff6b6b'], 1.9, [dir, -0.2]);
    effect(900, (p) => shout(g, 'SLAP!', spot[0], Math.max(120, spot[1] - 95), 58, '#e2371b', p)); color = '#ff9d8a';
    await play(170); me.quick = false; if (!scene.voice.discreet) { reply(chip, YELLS.slap, 1000, 'ouch'); await play(1000); await free(); } { const hurt = scene.line('slap.event'); reply(chip, hurt, Math.max(2000, readTime(hurt))); }
    await play(620, (p) => { size = mix(big, 0.3, ease(p)); at = [mix(spot[0], me.x + 26 * dir, ease(p)), mix(spot[1], me.y - 52, ease(p))]; angle = 0.25 * dir * (1 - p); me.pose = STRIKE(1.4, 0.4 * (1 - p)); });
    at = null; await play(700); await talk('slap.end', chip, 2200);
    await play(2000, (p) => { const s = Math.sin(p * 44) * 0.2; me.pose = { ...STAND, armF: [1.3 + s, 2.2 + s] }; size = 0.3; }); // shakes out his sore hand
    me.after = null; me.pose = STAND;
  }

  // One cut, a dramatic pause, and then it falls apart.
  // The event answers for itself, with a face, once he's done talking. Then it's his turn again.
  async function cry(chip, move) {
    const text = Lines.cry(move, scene.voice.partner ?? 'event', titleOf(chip)); if (!text) return;
    await free(); const ms = Math.max(1500, readTime(text)); reply(chip, text, ms, move === 'done' || move === 'sworn' ? 'joy' : move === 'refused' ? 'cry' : 'scared'); await play(ms); await free();
  }
  const insult = async (chip) => { if (scene.voice.discreet) return; await free(); reply(chip, YELLS.baka, 1300, 'mad'); await play(1400); };
  async function slash() {
    const chip = await approach(80); if (!chip) return;
    const dir = me.dir, from = me.x, to = across(chip, 80), [x, y] = middle(chip); let angle = -1.2, shine = 0;
    me.after = ([hx, hy]) => { Draw.blade(g, hx, hy, dir > 0 ? angle : Math.PI - angle, 74, dir); if (shine) { const k = 40 + shine * 34, px = hx + Math.cos(angle) * k * dir, py = hy + Math.sin(angle) * k, s = Math.sin(shine * Math.PI) * 13; g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = i % 2 ? s * 0.22 : s; g.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } g.fill(); } };
    sfx('shing'); await talk('sword.start', chip, 1600); await play(1500, (p) => { me.pose = { ...STAND, lean: 0.12, armF: [1.9, 2.2], legF: [0.5, 0], legB: [-0.5, -0.4] }; shine = p; });
    shine = 0; me.quick = true; sfx('slice');
    await play(130, (p) => { me.x = mix(from, to, p); angle = mix(-1.2, 0.5, p); me.pose = { lean: 0.5, armF: [1.5, 1.6], armB: [-1, -1.2], legF: [1, 0.3], legB: [-0.8, -1.1] }; const px = me.x; for (const k of [30, 60, 90]) { g.globalAlpha = 0.25; g.fillStyle = '#bfe3ff'; g.fillRect(px - k * dir, me.y - 70, 26, 60); } });
    effect(260, (p) => { const b = Marks.restBox(chip); g.globalAlpha = 1 - p; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 6 * (1 - p) + 1; g.beginPath(); g.moveTo(b.left - 60, y + 26); g.lineTo(b.right + 60, y - 26); g.stroke(); });
    me.quick = false; me.pose = { ...STAND, lean: 0.25, armF: [0.9, 1.1], legF: [0.6, 0.1], legB: [-0.5, -0.4] }; angle = 0.7; await play(350); if (!scene.voice.discreet) reply(chip, YELLS.gasp, 900, 'shock'); await play(950); // nobody moves
    scar('cut', chip, x, y, {}, true); if (aloud && !own) Marks.tilt(chip, -2); sfx('thud'); hit(chip, [x + 40 * dir, y], [dir, -0.5], 300); debris(chip, x, y, 8, 0.7, [dir, -0.6]); sparks(x, y, 14, ['#ffffff', '#bfe3ff', '#dfe6ec'], 1, [dir, -0.3]);
    await play(500); me.pose = STAND; angle = 1.2; await cry(chip, 'sword'); await talk('sword.end', chip, 2500); await play(1700); await insult(chip); sfx('shing'); await play(300); me.after = null;
  }

  // A long run-up, a big throw, and it sticks in the event, quivering.
  async function javelin() {
    const chip = await approach(330); if (!chip) return;
    const dir = me.dir, [tx, ty] = middle(chip), pole = ([hx, hy], a = -0.12) => Draw.javelin(g, hx + 46 * dir, hy - 6, dir > 0 ? a : Math.PI - a);
    me.after = (hand) => pole(hand); me.pose = { ...STAND, armF: [2.2, 2.9] }; await talk('javelin.start', chip, 2200); await free();
    const back = clamp(me.x - 90 * dir, 40, innerWidth - 40), from = me.x; await play(700, (p) => { me.x = mix(from, back, ease(p)); me.pose = { ...walkPose((-ease(p) * Math.abs(back - from)) / 13.4), lean: -0.05, armF: [2.4, 2.9] }; }); await play(420, () => { me.pose = { ...STAND, lean: -0.32, armF: [-2.7, -2.4], armB: [1.4, 1.5], legF: [0.5, 0.2] }; });
    const line = clamp(tx - 230 * dir, 60, innerWidth - 60), run = Math.abs(line - back); sfx('swell'); me.quick = true; let steps = 0;
    await play(Math.max(500, run / 0.42), (p) => { const q = p * p * 0.5 + p * 0.5, go = Motion.gait((q * run) / 150, 75); me.x = mix(back, line, q); me.lift = p < 1 ? go.lift : 0; me.pose = { ...go.pose, lean: 0.05, armF: [-2.6, -2.3], armB: [1.3, 1.5] }; const n = Math.floor(p * run / 34); if (n !== steps) { steps = n; puff(me.x - 10 * dir, me.y - 2, 0.3, '#c9b08c'); } });
    me.after = null; sfx('whoosh'); me.pose = { ...STAND, lean: 0.55, armF: [1.5, 1.4], armB: [-1.1, -1.2], legF: [0.9, 0.3], legB: [-0.8, -1.1] };
    const sx = me.x + 30 * dir, sy = me.y - 96, goal = [tx - 6 * dir, ty], high = 120, at = (p) => [mix(sx, goal[0], p), mix(sy, goal[1], p) - 4 * high * p * (1 - p)];
    const fly = 620; effect(fly, (p) => { const [x, y] = at(p), [x2, y2] = at(p + 0.02), a = Math.atan2(y2 - y, x2 - x); for (const k of [1, 2, 3]) { const [gx, gy] = at(Math.max(0, p - k * 0.035)); g.globalAlpha = 0.16 / k; Draw.javelin(g, gx, gy, a); } g.globalAlpha = 1; if (p < 1) Draw.javelin(g, x, y, a); });
    await play(fly); me.quick = false; sfx('stab'); scar('javelin', chip, ...goal, { dir }, true); hit(chip, goal, [dir, 0.4], 620, true); debris(chip, ...goal, 9, 0.8, [-dir, -1]); sparks(...goal, 10, ['#ffe27a', '#dfe6ec'], 0.8, [-dir, -0.6]);
    if (!aloud || own) effect(2600, (p) => { g.globalAlpha = Math.min(1, (1 - p) * 5); Draw.javelin(g, goal[0], goal[1] + 6, dir > 0 ? 0.62 : Math.PI - 0.62, 96); });
    await play(700); me.pose = { ...STAND, armF: [2.5, 2.8], armB: [-2.5, -2.8] }; await cry(chip, 'javelin'); await talk('javelin.end', chip, 2400); await play(1700); me.pose = STAND;
  }

  // Buttons you answer with, above whoever is asking. Gives the answer, or null if nobody clicks in time.
  async function answer(x, y, choices, ms) {
    let said = null; const box = document.createElement('div'); box.id = 'vellum-buddy-answer'; box.setAttribute('role', 'group');
    for (const [id, text] of choices) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = () => { said = id; }; box.append(b); }
    box.style.left = `${clamp(x, 130, innerWidth - 130)}px`; box.style.top = `${clamp(y, 60, innerHeight - 60)}px`; const bar = document.createElement('i'); bar.style.animationDuration = `${ms}ms`; box.append(bar); document.body.append(box);
    try { await play(ms, () => said !== null); } finally { box.remove(); } return said;
  }
  // The Deadline's bandit has the cowboy's PS5, movies and gym. Say yes in time or he shoots one; he won't believe the yes either.
  async function hostage() {
    const chip = await approach(150); if (!chip) return;
    // The standoff happens beyond the event, or under or above it when there's no room, so nobody stands in front of its face.
    const b = Marks.boxOf(chip), side = me.dir, beyond = side > 0 ? innerWidth - b.right : b.left, under = b.bottom + 235 < innerHeight, over = !under && b.top > 366, beside = beyond > 330 || (!under && !over);
    if (!beside) { await walkTo(me.x, under ? b.bottom + 134 : b.top - 60, 0.5); me.dir = side; }
    const y = me.y, stand = clamp(beside ? (side > 0 ? b.right : b.left) + 252 * side : me.x + 330 * side, 150, innerWidth - 150), start = side > 0 ? innerWidth + 90 : -90, him = { x: start, y, dir: -side, hat: '#33302b', outfit: 'bandit', pose: STAND, face: FACES.furious, talk: 0, line: null }, kinds = [['gym', 'His gym'], ['movies', 'His movies'], ['ps5', 'His PS5']]; // the bandit works for the Deadline: he takes the cowboy's things, the PS5 goes first
    const lot = kinds.map(([kind, name], i) => ({ kind, name, x: start, home: stand - (66 + i * 60) * side, fear: 1, hit: 0, joy: 0, way: -side })); let gun = 0, flash = 0;
    me.before = () => {
      for (const h of lot) { g.save(); if (h.gone) { g.globalAlpha = 1 - h.gone; g.translate(0, -60 * h.gone); } Draw.hostage(g, h.x, y, h.kind, h); g.restore(); if (h.hit) continue; g.save(); g.font = '700 11px system-ui, sans-serif'; g.textAlign = 'center'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineJoin = 'round'; g.fillStyle = Draw.INK; const ty = y + 15; g.strokeText(h.name, h.x, ty); g.fillText(h.name, h.x, ty); g.restore(); }
      const [hx, hy] = figure(g, him); if (gun) { g.save(); g.translate(hx, hy); g.scale(him.dir, 1); g.fillStyle = '#3a3a40'; g.beginPath(); g.roundRect(-2, -5, 17, 5, 1.5); g.roundRect(-2, -3, 6, 9, 1.5); g.fill(); if (flash > performance.now()) { g.fillStyle = '#ffd34d'; g.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = i % 2 ? 5 : 14; g.lineTo(24 + Math.cos(a) * r, -3 + Math.sin(a) * r); } g.fill(); } g.restore(); }
      if (him.line) bubble(g, him.line, him.x, y - 118, him.loud);
    };
    const speak = async (beat, feel, loud = false) => { await free(); him.face = FACES[feel]; him.loud = loud; him.line = scene.line(`hostage.${beat}`); const mouth = utter(him.line, 'bandit', '', undefined, feel); await recite(readTime(him.line), mouth, () => { him.talk = mouth(); }); him.talk = 0; await free(); };
    const shoot = async () => { // a cartoon ending: it keels over with its tongue out
      const h = lot.filter((l) => !l.hit).at(-1); if (!h) return; him.line = null; him.pose = { ...STAND, armF: [1.35, 1.35] }; await play(420); sfx('shot'); flash = performance.now() + 90; him.pose = { ...STAND, lean: -0.15, armF: [1.8, 1.9] };
      sparks(h.x, y - 26, 12, ['#ffe27a', '#ff9b21', '#ffffff'], 0.8, [-side, -0.6]); puff(h.x, y - 20, 0.5, '#e9e2d2'); me.look = FACES.shocked; for (const l of lot) l.fear = 2; await play(500, (p) => { h.hit = Math.max(0.01, p); }); sfx('sadTrombone'); feels('shock', 1300); shout2(`My ${h.name.slice(4)}!`); await play(1300); him.pose = { ...STAND, armF: [1.2, 1.5] };
    };
    const shout2 = (text) => { me.line = { text: text.toUpperCase(), hot: true, from: performance.now(), until: performance.now() + 1700, mouth: utter(text, 'foreman', '', scene.voice.tone, 'shocked') }; };
    await play(1700, (p) => { const q = ease(p); him.x = mix(start, stand, q); him.pose = walkPose((q * Math.abs(stand - start)) / 13.4); lot.forEach((h) => { h.x = mix(start, h.home, q); }); }); him.pose = { ...STAND, armF: [1.2, 1.5] }; gun = 1; me.pose = { ...STAND, armF: [2.4, 2.8], armB: [-2.4, -2.8] };
    await talk('hostage.start', chip, 2400); await play(1100);
    await speak('demand', 'furious', true); { const said = him.line; him.line = null; await cry(chip, 'hostage'); him.line = said; } const ask = (choices) => answer(him.x, !beside && under ? y + 48 : y - 194, choices, 9000);
    if ((await ask([['yes', 'Yes! I’ll do it!'], ['no', 'Nope']])) !== 'yes') await shoot();
    await speak('doubt', 'smug'); await shoot(); // he never believes you the first time
    let sworn = false; for (let i = 0; i < 2 && !sworn; i++) { await speak('oath', i ? 'furious' : 'stern', i > 0); sworn = (await ask([['promise', 'I promise. For real.'], ['no', 'Make me']])) === 'promise'; if (!sworn) { if (!lot.some((h) => !h.hit)) break; await shoot(); } }
    him.line = null; gun = 0; him.pose = STAND;
    if (sworn) { await speak('free', 'calm'); for (const h of lot) if (!h.hit) Object.assign(h, { joy: 1, fear: 0 }); sfx('fanfare'); await play(1200); } // a kept promise frees whoever is left
    him.line = null; him.dir = side; const gone = side > 0 ? innerWidth + 120 : -120; me.pose = STAND; await play(1500, (p) => { him.x = mix(stand, gone, p * p); him.pose = walkPose((p * p * Math.abs(gone - stand)) / 13.4); });
    feels(sworn ? 'joy' : 'cry'); await talk(sworn ? 'hostage.end' : 'refused', chip, 2600); await cry(chip, sworn ? 'sworn' : 'refused'); const stay = aloud && !own; // the fallen lie there until you clean up
    await play(2000, (p) => { const q = ease(clamp((p - 0.3) / 0.7, 0, 1)); for (const h of lot) if (!h.hit) h.x = mix(h.home, gone, q); else if (!stay) h.gone = p; });
    for (const h of lot) if (h.hit) mark('fallen', chip, h.home, y, { who: h.kind, way: h.way }); me.before = null;
  }

  // Three masked fellas in a lowrider pull up, place their order, and leave in a hurry.
  async function driveThru() {
    const chip = await approach(44); if (!chip) return;
    await talk('drive.start', chip, 1700); await play(1100);
    const b = Marks.boxOf(chip), [cx, cy] = middle(chip), dir = b.left - 165 > 135 ? 1 : -1, stop = dir > 0 ? b.left - 165 : Math.min(innerWidth - 135, b.right + 165), road = clamp(cy + 52, 190, innerHeight - 16);
    // He takes cover on the side they aren't coming from.
    const cover = dir > 0 ? b.right + 46 : b.left - 46; if (cover > 24 && cover < innerWidth - 24) await walkTo(cover, me.y, 0.75); face(cx);
    const DUCK = { lean: 0.9, armF: [2.4, 3], armB: [2.2, 2.9], legF: [1.1, -1], legB: [0.6, -1.3] }, begin = dir > 0 ? -180 : innerWidth + 180, finish = dir > 0 ? innerWidth + 220 : -220;
    // The body of the car sits on springs: it dips when they brake, squats when they pull away and rocks with every shot.
    const car = { x: begin, spin: 0, hop: 0, tilt: 0, aim: [null, null, null], talk: [0, 0, 0] }, mouths = [null, null, null], ride = { pitch: 0, turn: 0, lift: 0, rise: 0, slow: 0, x: begin, at: performance.now() }; let muzzles = [];
    me.pose = DUCK; me.before = () => {
      const now = performance.now(), dt = clamp((now - ride.at) / 1000, 0.001, 0.05), speed = ((car.x - ride.x) * dir) / dt; ride.at = now; ride.x = car.x; ride.slow += (speed - ride.slow) * (1 - Math.exp(-dt / 0.14));
      const want = clamp((ride.slow - speed) * 0.00022, -0.09, 0.09);
      for (let i = 0; i < 8; i++) { const h = dt / 8; ride.turn += (260 * (want - ride.pitch) - 9 * ride.turn) * h; ride.pitch += ride.turn * h; ride.rise += (-420 * ride.lift - 11 * ride.rise) * h; ride.lift += ride.rise * h; }
      muzzles = Draw.lowrider(g, car.x, road, { ...car, talk: mouths.map((m) => m?.() ?? 0), hop: Math.max(-5, car.hop + ride.lift), tilt: car.tilt + ride.pitch, dir, now });
    };
    const roll = (x, grip = 1) => { car.spin += (((x - car.x) * dir) / 17) * grip; car.x = x; };
    const speak = (seat, beat) => { const text = scene.line(`drive.${beat}`, { task: short(chip) }), ms = readTime(text), x = () => car.x + Draw.RIDERS[seat].x * dir; mouths[seat] = utter(text, Draw.RIDERS[seat].mask, short(chip), scene.voice.tone, scene.voice.hot || beat === 'third' ? 'furious' : beat === 'bye' ? 'joy' : 'smug'); spoken(ms, mouths[seat], (p) => bubble(g, text, x(), road - 104, seat === 2 || Boolean(scene.voice.hot), Math.max(0.01, p < 0.2 ? spring(p / 0.2) : p > 0.92 ? (1 - p) * 12 : 1))); return ms - 80; };
    const bounce = (p, times, height) => { car.hop = Math.abs(Math.sin(p * Math.PI * times)) * height; car.tilt = p === 1 ? 0 : Math.sin(p * Math.PI * times) * 0.03; };

    // Steady speed, then even braking to a stop: v² = 2ad, so nothing jumps.
    const cruise = (stop - begin) / 1.05, brake = stop - cruise * 0.3;
    sfx('engine'); await play(750, (p) => roll(mix(begin, brake, p)));
    sfx('screech'); for (const wx of [-80, 80]) puff(car.x + wx, road - 6, 0.7, '#cfcac2');
    await play(600, (p) => roll(mix(brake, stop, 1 - (1 - p) ** 2), 0.25)); sfx('honk'); // wheels nearly locked
    await play(500, (p) => bounce(p, 2, 9));
    await free(); await play(speak(0, 'first')); await free(); await play(speak(1, 'second'), (p) => bounce(p, 3, 5)); await free(); speak(2, 'third');
    const up = () => Math.atan2(cy - (road - 66), Math.abs(cx - car.x));
    await play(620, (p) => { car.aim = car.aim.map(() => mix(1, up(), spring(p))); }); // guns out
    let fired = 0; const TOTAL = 27, kick = [0, 0, 0];
    await play(2100, (p) => {
      car.aim = car.aim.map((_, i) => { kick[i] *= 0.86; return up() + Math.sin(p * 40 + i * 2) * 0.07 - kick[i]; });
      while (fired < p * TOTAL) {
        const seat = fired % 3, muzzle = muzzles[seat], n = fired++; if (!muzzle) continue;
        const box = Marks.restBox(chip), to = [cx + rand(-0.44, 0.44) * box.w, cy + rand(-0.4, 0.4) * Math.min(box.h, 170)];
        sfx('gun'); kick[seat] += 0.16; ride.turn -= 0.16; ride.rise += rand(-14, 14); sparks(...muzzle, 3, ['#ffe27a', '#ff9b21'], 0.35, [dir, 0]); casing(car.x + Draw.RIDERS[seat].x * dir, road - 72, road, dir);
        shoot(muzzle, to, (way) => { sparks(...to, 4, ['#ffe27a', '#e2371b'], 0.45, [-way[0], -way[1] - 0.4]); debris(chip, ...to, 2, 0.5, [-way[0], -0.7]); hit(chip, to, way, 130); if (n % 2 === 0) scar('bullet', chip, ...to); });
      }
    });
    const ouch = scene.line('drive.event'); await play(250); await free(); reply(chip, ouch, readTime(ouch)); await play(450, (p) => { car.aim = car.aim.map((a) => (p === 1 ? null : a + 0.06)); });
    await play(readTime(ouch) - 700); await free(); await play(speak(1, 'bye') - 500);
    sfx('peelout'); for (let i = 0; i < 3; i++) puff(car.x - 90 * dir, road - 6, 0.9, '#cfcac2');
    let over = false; const box = Marks.restBox(chip), near = dir > 0 ? box.left : box.right, wheels = [80, -80];
    await play(1350, (p) => {
      roll(mix(stop, finish, p * p)); if (p < 0.35) car.spin += 0.5; // tires slip until they bite
      while (wheels.length && (car.x + wheels[0] * dir - near) * dir > 0) { const front = wheels.shift() > 0; hit(chip, [near, box.bottom], [0.35 * dir, -1], front ? 430 : 300, front); ride.rise += 210; ride.turn += front ? -1.1 : 1.1; sfx('thud'); } // front wheels, then back wheels
      if (!over && (car.x - cx) * dir > 0) { over = true; scar('tracks', chip, cx, clamp(road - 8, box.top + 14, box.bottom - 8), {}, true); }
    });
    me.before = null; me.pose = STAND; await play(450); await talk('drive.end', chip, 2400); await play(1800);
  }

  async function backstab() {
    const chip = await approach(44); if (!chip) return;
    const [, y] = middle(chip);
    await talk('backstab.start', chip, 2000); await play(1300, (p) => { const s = Math.sin(p * 26) * 0.18; me.pose = STRIKE(1.45 + s, 0.12); }); { await free(); const thanks = scene.line('backstab.thanks'); reply(chip, thanks, readTime(thanks), 'joy'); } hit(chip, [Marks.boxOf(chip).x, y - 20], [me.dir, -0.6], 90); await play(1300);
    const goal = across(chip, 50), from = me.x, ground = me.y, low = Math.min(innerHeight - 14, ground + 34); // sneaks around it on tiptoe, whistling
    face(goal); sfx('whistle'); await play(2900, (p) => { const q = p + Math.sin(p * Math.PI * 12) * 0.012; me.x = mix(from, goal, q); me.y = mix(ground, low, Math.sin(p * Math.PI)); const w = walkPose((q * Math.abs(goal - from)) / 13.4); me.pose = { ...w, lean: 0.3, armF: [1.2, 2.5], armB: [1, 2.4] }; me.mouth = whistleMouth(p * 2.9); });
    me.mouth = null; Sfx.hush(); const b = Marks.boxOf(chip); face(b.x); let angle = -1.9;
    me.after = ([hx, hy]) => { Draw.blade(g, hx, hy, me.dir > 0 ? angle : Math.PI - angle, 34, me.dir); };
    sfx('shing'); await play(520, (p) => { const a = mix(0.8, -2.7, ease(p)); me.pose = { ...STAND, lean: -0.15 * p, armF: [a, a - 0.2] }; });
    await play(260); me.quick = true; await play(90, (p) => { const a = mix(-2.7, 1.45, p); me.pose = STRIKE(a, 0.35 * p); angle = mix(-1.9, 0.2, p); });
    me.quick = false; me.after = null; const edge = me.dir > 0 ? b.left + 2 : b.right - 2; sfx('stab'); scar('dagger', chip, edge, y, { dir: me.dir }, true); hit(chip, [edge, y], [me.dir, -0.15], 560, true); debris(chip, edge, y, 6, 0.6, [-me.dir, -0.5]); sparks(edge, y, 8, ['#dfe6ec', '#ffb347'], 0.7, [-me.dir, -0.3]);
    { const hurt = scene.line('backstab.event'); reply(chip, hurt, readTime(hurt)); await play(1900); } await talk('backstab.end', chip, 2400); me.pose = STAND; await play(1900); await insult(chip);
  }
  async function celebrate() {
    const chip = await approach(50); if (!chip) return;
    await talk('done.start', chip, 3000); sfx('fanfare');
    await play(420, (p) => { me.pose = STRIKE(mix(0.3, -2.6, ease(p)), -0.1); }); const [x, y] = middle(chip);
    me.quick = true; await play(130, (p) => { me.pose = STRIKE(mix(-2.6, 1.5, p * p)); }); me.quick = false; sfx('thud'); hit(chip, [x, y], [0, 1], 620); scar('stamp', chip, x, y + 6, {}, true);
    for (let i = 0; i < 90; i++) World.add({ shape: 'paper', x, y, vx: rand(-620, 620), vy: rand(-900, -250), color: pick(['#e2371b', '#ffb347', '#2f6fb3', '#1f8a46', '#8e24aa']), size: rand(5, 9), life: rand(2.8, 4.2), weight: rand(0.2, 0.34), drag: rand(2.2, 3.4), sway: rand(4, 8), vturn: rand(-4, 4), bounce: 0, floor: Math.min(me.y + rand(-4, 14), innerHeight - 4) }); // confetti
    await play(1900, (p) => { const u = (p * 3) % 1, k = p < 1 ? 4 * u * (1 - u) : 0; me.lift = k * 32; // three real jumps: his shadow stays on the ground
      me.pose = { lean: 0, armF: [2.7, 3], armB: [-2.7, -3], legF: [0.3 + k * 0.4, 0.1 - k * 0.6], legB: [-0.3 - k * 0.4, -0.1 - k * 0.3] }; me.tip = k; });
    me.lift = 0; me.tip = 0; me.pose = STAND; await cry(chip, 'done'); await play(500);
  }
  async function nap() {
    await talk('nap.start', null, 1900); await play(1800); if (steamy()) { await talk('sit', null, 1500); await play(1500); await free(); } let z = 0;
    const behind = me.dir > 0 ? me.x : innerWidth - me.x; if (behind < TALL + 44 && innerWidth - behind > behind) me.dir = -me.dir; // he falls over backwards: turn around when that's off the screen
    const stood = me.y, bed = Math.min(stood, innerHeight - 32); // lying down he needs some room under him too
    await play(7000, (p) => {
      me.rot = -1.5 * ease(Math.min(1, p * 9)) * me.dir; me.y = mix(stood, bed, ease(Math.min(1, p * 9))); me.blink = true; me.pose = { ...STAND, armF: [2.6, 3], armB: [2.4, 2.9] };
      if (p * 6 > z) { z++; if (z > 1) sfx('snore'); const zx = me.x - 62 * me.dir; effect(2000, (q) => { g.globalAlpha = Math.sin(q * Math.PI); g.font = `800 ${12 + q * 13}px system-ui`; g.strokeStyle = '#fff'; g.lineWidth = 3; g.fillStyle = '#5d7fb0'; const zy = me.y - 24 - q * 55, x = zx + Math.sin(q * 6) * 8; g.strokeText('Z', x, zy); g.fillText('Z', x, zy); }); }
    });
    await play(450, (p) => { me.rot = -1.5 * (1 - ease(p)) * me.dir; me.y = mix(bed, stood, ease(p)); }); me.rot = 0; me.blink = false; await talk('nap.end'); await play(900);
  }
  async function cleanUp() {
    const ms = 3700; look('calm'); // nobody whistles angrily
    me.after = ([hx, hy]) => { const end = [hx + 16 * me.dir, me.y - 3], stick = new Path2D(); stick.moveTo(hx - 8 * me.dir, hy - 18); stick.lineTo(...end); stroke(g, stick, 2.6, '#8a6a34'); g.fillStyle = '#d9b45b'; g.strokeStyle = '#7a5a20'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(end[0] - 3, end[1] - 8); g.lineTo(end[0] + 9 * me.dir, end[1] + 3); g.lineTo(end[0] - 9 * me.dir, end[1] + 3); g.closePath(); g.fill(); g.stroke(); };
    Marks.clear(); sfx('whistle'); let n = 0;
    let notes = 0;
    await play(ms, (p) => {
      const at = (p * ms) / 1000; me.mouth = whistleMouth(at - 0.03);
      while (notes < WHISTLE.length && at >= WHISTLE[notes][1]) { // a note drifts off with every note he whistles
        const char = pick(['♪', '♫']), nx = me.x + 14 * me.dir, ny = me.y - 82; notes++;
        effect(1500, (q) => { const x = nx + (q * 34 + Math.sin(q * 7) * 6) * me.dir, y = ny - q * 46; g.globalAlpha = Math.sin(q * Math.PI); g.font = '700 18px system-ui'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillStyle = '#7a4a2c'; g.strokeText(char, x, y); g.fillText(char, x, y); });
      }
      const s = Math.sin((p * ms) / 97) * 0.4; me.pose = { ...STAND, lean: 0.25, armF: [0.5 + s, 0.8 + s], armB: [0.7 + s, 1 + s] }; if ((p * ms) / 520 > n) { n++; sfx('sweep'); puff(me.x + 34 * me.dir, me.y - 2, 0.35, '#b9a98c'); } });
    me.after = null; me.mouth = null; await talk('clean.end', null, 1700);
    await play(900, (p) => { me.pose = STRIKE(mix(0.6, 2.8, spring(p)), -0.05); me.tip = Math.sin(p * Math.PI); });
    me.tip = 0; me.pose = STAND;
  }
  const short = (chip) => { const t = titleOf(chip) || 'This'; return t.length > 16 ? `${t.slice(0, 15).trim()}…` : t; };

  // What battle.js needs from here.
  // Sound: the switch for everything, and the effects and the actors apart. While a slider moves it isn't saved yet, but the page's own settings (live) know it: they're read again every second, and would pull the slider back.
  function tune(changes, final = true) { Object.assign(mixer, changes); Object.assign(live, changes); if (final) save(changes); const loud = loudness(mixer); Sfx.set(loud.effects, loud.actors); Voice.set(loud.actors ? speech : 'off', loud.actors); }
  const toggleSound = () => tune({ sound: !mixer.sound });
  const soundPanel = () => SoundPanel.build({ get: () => mixer, change: tune, sample: (which) => { if (which === 'effects') Sfx.play('pop'); else if (Cowork.open) Cowork.hello(); else if (!busy) { aloud = true; tell('hello'); } } });
  const kit = { toggleSound, soundPanel, loud: (...args) => { if (aloud) Sfx.play(...args); }, get sound() { return mixer.sound; }, get g() { return g; }, get me() { return me; }, get prefs() { return coworking; }, save: (cowork) => { coworking = cowork; save({ cowork }); }, get pointer() { return pointer; }, get outside() { return beyond; }, SIZE, wreck, settle: () => { handle.blur(); }, cast, uncast: () => { if (task) task.leaving = performance.now(); }, mouth, hush: () => { Sfx.hush(); Voice.stop(); }, upcoming: () => { const today = drawn().filter(isToday); return today.length ? todaysLineUp().map((e) => ({ ...e, chip: today.find((c) => c === e.chip) ?? today.find((c) => c.dataset.eventid === e.chip.dataset.eventid) })).filter((e) => e.chip) : []; }, play, say, effect, sfx, mark, sparks, puff, explosion, blast, hit, shoot, drop, lead, casing, chips, target, reveal, walkTo, tell, talk, short: (chip) => short(chip) };

  // In the suggestive moods, a sleazy saxophone after his last word, and sometimes a pleased noise.
  async function encore(act) {
    if (!steamy() || !BEATS[act.name] && ![slash, celebrate, driveThru].includes(act) || act === nap) return;
    await free(); look('wink'); sfx('sax'); if (Math.random() < 0.5) { await play(500); tell('noise', null, 1600); }
    await play(2700, (p) => { me.pose = { ...STAND, lean: Math.sin(p * Math.PI * 4) * 0.12, armF: [0.9, 2.4], armB: [-0.5, -1.4] }; }); me.pose = STAND; await free();
  }
  async function perform(act, ...args) {
    if (!stage) return;
    if (busy) await halt();
    const mine = stage; busy = true; closeMenu(); subject = null; me.yawn = me.tip = 0;
    scene = Lines.open(mood, !aloud || own); playing = act.name; task = null; rehearse(act);
    try { await act(...args); await encore(act); await play(350); if (task) once('tuck', 300, pitch()); } catch (e) { if (e !== STOPPED) console.error('Vellum: a move failed', e); } // he still walks home
    finally { Battle.close(); Cowork.close(); if (task) task.leaving = performance.now(); if (stage === mine) tidy(); }
    if (stage !== mine) return;
    homing = true; subject = null;
    try { await walkTo(...spot(), 0.7); me.dir = 1; } catch (e) { if (e !== STOPPED) throw e; } finally { homing = false; me.quick = false; }
    busy = false; setTimeout(() => { if (!busy && !menu) Sfx.rest(); }, 2500);
  }
  // Ends the current move, then lets the waiting code finish.
  async function halt() { cancel(); await null; await new Promise((r) => setTimeout(r)); if (tasks.length) { const back = tasks; tasks = []; for (const t of back) t.fail(STOPPED); await new Promise((r) => setTimeout(r)); } }
  function cancel() { const old = tasks; tasks = []; Sfx.hush(); Voice.stop(); for (const t of old) t.fail(STOPPED); }
  function stopNow() { if (homing) return; cancel(); tell('stop', null, 1600); }

  // Everything he may have changed about himself during a move goes back to normal.
  const tidy = () => Object.assign(me, { hidden: null, floor: null, before: null, saddle: null, after: null, rope: null, pull: null, grab: null, voiceAt: null, young: 0, stache: 1, paci: false, peek: null, high: 0, pupil: 1, bare: false, cover: false, grow: SIZE, rot: 0, lift: 0, shake: 0, tip: 0, yawn: 0, slack: null, through: false, held: false, pressed: false, blink: false, quick: false, mouth: null, look: FACES[resting()], pose: STAND });
  // For Cowork: one of his own moves at random, on this event. It leaves no marks and keeps it decent, since he may do it unasked.
  async function wreck(chip) {
    const act = pick([ultra, airstrike, dynamite, ride, slap, slash, javelin, shootout, driveThru]), was = chosen;
    chosen = Marks.keyOf(chip); own = true; scene = Lines.open(mood, true); playing = act.name; task = null; rehearse(act);
    try { await act(); } finally { chosen = was; own = false; if (task) task.leaving = performance.now(); if (stage) tidy(); }
  }

  // ---------- Life on the page ----------
  const spot = () => [clamp(home.x * innerWidth, 30, innerWidth - 30), clamp(home.y * innerHeight, 110, innerHeight - 12)];
  function fit(canvas) { const w = Math.round(innerWidth * devicePixelRatio), h = Math.round(innerHeight * devicePixelRatio); if (canvas.width === w && canvas.height === h) return false; canvas.width = w; canvas.height = h; return true; }
  // One mistake in a drawing must not take the rest of the picture with it, frame after frame. False if it failed.
  function safely(draw, ...args) { try { draw(...args); return true; } catch (e) { console.error('Vellum: a drawing failed', e); return false; } }
  const wipe = (c) => { c.reset(); c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, innerWidth, innerHeight); };
  let paperUsed = false;

  // While you carry him he hangs from the pointer like a pendulum; let go and he swings to a stop.
  function swing(dt) {
    if (me.held && me.grip) {
      const LONG = me.hang ?? TALL, b = me.bob, steps = Math.max(1, Math.round(dt * 240)), h = dt / steps, [fx, fy] = me.pin; me.pin = [...me.grip];
      for (let i = 1; i <= steps; i++) {
        const most = 480 * h, // not enough to swing over the top
           px = mix(fx, me.grip[0], i / steps), py = mix(fy, me.grip[1], i / steps), vx = clamp((b.x - b.px) * 0.992, -most, most), vy = clamp((b.y - b.py) * 0.992, -most, most); b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + World.GRAVITY * h * h;
        const d = Math.hypot(b.x - px, b.y - py) || 1; b.x = px + ((b.x - px) / d) * LONG; b.y = py + ((b.y - py) / d) * LONG;
      }
      me.x = b.x; me.y = b.y; const was = me.rot; me.rot = Math.atan2(me.grip[0] - b.x, b.y - me.grip[1]); me.spin = mix(me.spin ?? 0, clamp((me.rot - was) / Math.max(dt, 0.004), -8, 8), 0.4);
    } else if (me.loose && !busy) { const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { me.spin += (-210 * me.rot - 9 * me.spin) * h; me.rot += me.spin * h; } if (Math.abs(me.rot) < 0.01 && Math.abs(me.spin) < 0.15) { me.rot = me.spin = 0; me.loose = false; } }
  }
  // While he has nothing to do, his eyes follow the pointer.
  let pointer = null, beyond = null; const watch = (e) => { pointer = [e.clientX, e.clientY]; beyond = null; Away.seen(e); };
  // Your mouse on another screen or over another window, if away.js can tell. pointer stays inside the page; beyond is where it really is, or null.
  function follow(at) { if (!at) { beyond = null; return; } const [x, y] = at; pointer = [clamp(x, 0, innerWidth), clamp(y, 0, innerHeight)]; beyond = x < 0 || y < 0 || x > innerWidth || y > innerHeight ? [x, y] : null; }
  const gaze = () => (busy || pointer === null ? 0 : clamp((pointer[0] - me.x) / 260, -1, 1) * me.dir);
  // Little things he does while he waits, one every few seconds.
  function idle(now) {
    const b = Math.sin(now / 900), rest = { ...STAND, lean: b * 0.035, armF: [0.2, 0.55 + b * 0.08], armB: [-0.25, 0.15 - b * 0.06] }, turn = Math.floor(now / 6000) % 6, p = (now % 6000) / 2600, on = p < 1 ? Math.sin(p * Math.PI) ** 0.5 : 0; me.yawn = 0; if (!me.loose) me.tip = 0;
    if (!on) return rest;
    if (turn === 0) { me.tip = p > 0.35 && p < 0.7 ? 0.35 * Math.sin(((p - 0.35) / 0.35) * Math.PI) : 0; return { ...rest, lean: 0.1, armF: [1.7, 3.1] }; }                     // tips his hat
    if (turn === 1) return { ...rest, legF: [0.35, 0.3 + Math.max(0, Math.sin(now / 95)) * 0.3], armF: [0.75, -0.75], armB: [-0.8, 0.7], lean: -0.06 };                            // hands on his hips, tapping his foot
    if (turn === 2) { me.yawn = clamp(Math.sin(p * Math.PI) * 1.3, 0, 1); return { ...rest, lean: -0.2, armF: [2.5, 2.9], armB: [-2.5, -2.9] }; }                                      // a big stretch and a yawn
    if (turn === 3) return { ...rest, lean: 0.12, armF: [0.7, 2.1], armB: [0.1, 0.4] };                                                                                          // checks his watch
    if (turn === 4) return { ...rest, lean: Math.sin(now / 190) * 0.1, legF: [0.2, 0.1], armF: [0.4 + Math.sin(now / 190) * 0.4, 0.9], armB: [-0.4 + Math.sin(now / 190) * 0.4, 0.2] }; // sways to a tune in his head
    return { ...rest, armF: [1.9, 2.75 + Math.sin(now / 60) * 0.12], lean: 0.04 };                                                                                               // scratches his chin
  }
  // What isn't bone lags behind: his hat rocks, his scarf blows back, and he squashes when he lands.
  function loosen(dt) {
    dt = Math.max(dt, 0.001);
    const high = me.y - (me.lift ?? 0), was = me.was ?? [me.x, high], vx = clamp((me.x - was[0]) / dt, -2500, 2500), vy = clamp((high - was[1]) / dt, -2500, 2500), k = 1 - Math.exp(-dt / 0.05), hit = me.vy > 160 && vy < me.vy * 0.4 ? me.vy : 0; me.was = [me.x, high];
    const jerk = clamp(vx - me.vx, -900, 900) * me.dir; me.vx += (vx - me.vx) * k; me.vy = vy; me.wind = clamp((me.vx * me.dir) / 420, -0.4, 1.4); if (hit && !me.held) me.squashing += Math.min(hit / 90, 5);
    const n = 6, h = Math.min(dt, 0.06) / n;
    for (let i = 0; i < n; i++) { me.flopping += (-420 * (me.flop + clamp(me.vx * me.dir * 0.00022, -0.2, 0.2)) - 11 * me.flopping - jerk * 0.012) * h; me.flop += me.flopping * h; me.squashing += (-900 * me.squash - 17 * me.squashing) * h; me.squash += me.squashing * h; }
    me.flop = clamp(me.flop, -0.5, 0.5); me.squash = clamp(me.squash, -0.18, 0.28);
  }
  function frame(now) {
    if (!stage) return;
    ticking = requestAnimationFrame(frame);
    if (busy && subject && !homing && !Cowork.open && !Marks.live(subject)) { goneAt ||= now; if (now - goneAt > 700) { subject = null; cancel(); } } else goneAt = 0; // the event was deleted, or you went to another week
    const active = busy || me.held || me.hover || effects.length || World.moving || me.line || now - scrolledAt < 250 || now < me.settle;
    if (!active && now - lastFrame < 32) return; // a slower tick is plenty while he just stands there
    const dt = Math.min(now - lastFrame, 100); lastFrame = now;
    World.step(dt / 1000); swing(dt / 1000);
    fit(paper); if (fit(stage)) { resized = true; if (menu) { me.x = clamp(me.x, 30, innerWidth - 30); me.y = clamp(me.y, 110, innerHeight - 12); placeMenu(); } } if (resized && !busy && !menu && !me.held) { resized = false; [me.x, me.y] = spot(); }
    if (Marks.count || Marks.lively || paperUsed) { wipe(ink); Marks.draw(ink, now); paperUsed = Marks.count > 0 || Marks.lively; }
    wipe(g);
    for (const task of [...tasks]) {
      if (!tasks.includes(task)) continue;
      const p = clamp((now - task.start) / task.ms, 0, 1);
      g.save();
      let over = p === 1;
      try { over = task.step(p) === true || over; } // a step can end early by returning true
      catch (e) { tasks = tasks.filter((t) => t !== task); task.fail(e); }
      g.restore();
      if (!tasks.includes(task)) continue;
      if (over) { tasks = tasks.filter((t) => t !== task); task.done(); }
    }
    for (const hook of ['floor', 'before']) if (me[hook]) { g.save(); if (!safely(me[hook])) me[hook] = null; g.restore(); } drawTask(now);
    let pose = me.pose;
    if (!busy && !me.held) {
      pose = me.hover || menu ? { ...STAND, armF: [2.5 + Math.sin(now / 130) * 0.3, 2.9 + Math.sin(now / 130) * 0.3] } : idle(now);
      if (me.hover || menu) me.yawn = 0;
    }
    me.shown = springPose(me.shown, pose, me.speed, dt, me.quick); loosen(dt / 1000);
    me.turn = mix(me.turn ?? me.dir, me.dir, 1 - Math.exp(-dt / 42)); const facing = Math.abs(me.turn) < 0.22 ? 0.22 * me.dir : me.turn; // turns around instead of flipping over
    if (now > (me.blinks ?? 0)) me.blinks = now + (Math.random() < 0.18 ? 260 : rand(1800, 6200)), me.shut = now + 120; // people don't blink like clockwork
    me.seen = blendFace(me.seen, me.look, 1 - Math.exp(-dt / 70));
    me.growing = (me.growing + (me.grow - me.size) * 0.0031 * Math.min(dt, 34)) * Math.exp(-dt / 62); me.size = Math.max(0.3, me.size + me.growing * Math.min(dt, 34) / 16); me.baby = mix(me.baby, me.young, 1 - Math.exp(-dt / 90)); if (Math.abs(me.baby - me.young) < 0.004) me.baby = me.young; const big = (me.size / SIZE) * (1 - 0.29 * me.baby); // growing overshoots a little, like everything else
    const jitter = me.shake ? rand(-me.shake, me.shake) : 0;
    g.save(); if (me.hidden) { g.beginPath(); g.rect(0, 0, innerWidth, me.hidden); g.clip(); } // only what sticks out above the event
    const hand = figure(g, { size: me.size, baby: me.baby, stache: me.stache, paci: me.paci, cover: me.cover, grab: me.grab ?? {}, slack: me.slack, x: me.x + jitter, y: me.y, lift: me.lift ?? 0, dir: facing, pose: me.shown, rot: me.rot, tip: me.tip, mouth: me.mouth, face: me.seen, talk: Math.max(me.yawn ?? 0, me.line?.mouth() ?? 0), gaze: me.peek ?? gaze(), high: me.high ?? 0, pupil: me.pupil ?? 1, ...(me.bare ? { hat: null } : null), blink: me.blink || (me.yawn ?? 0) > 0.4 || now < me.shut, wind: me.wind, flop: me.flop, squash: me.squash }); g.restore();
    if (me.saddle) { g.save(); if (!safely(me.saddle)) me.saddle = null; g.restore(); }
    if (me.rope) { me.rope.step(hand, dt, me.pull); me.rope.draw(g); }
    if (me.after) { g.save(); if (!safely(me.after, hand)) me.after = null; g.restore(); }
    World.smoke(g); const showing = effects; effects = effects.filter((e) => now - e.start < e.ms); // the last frame is always drawn, at exactly 1
    for (const e of showing) { g.save(); if (!safely(e.draw, clamp((now - e.start) / e.ms, 0, 1))) effects = effects.filter((other) => other !== e); g.restore(); }
    World.draw(g);
    if (me.line) {
      if (me.line.mouth.live() && Voice.busy && me.line.until < now + 300) me.line.until = now + 300; // the words stay up while he says them
      const { from, until, text, hot } = me.line;
      if (now < until) bubble(g, text, ...(me.voiceAt ?? [me.x, me.y - 118 * big]), hot, Math.max(0.01, Math.min(spring(Math.min(1, (now - from) / 420)), (until - now) / 140))); else me.line = null;
    }
    handle.style.translate = `${me.x - 36}px ${me.y - 118}px`; handle.style.scale = big; handle.style.pointerEvents = Cowork.open && (me.hidden || me.through || big > 3.3) ? 'none' : ''; // when he's huge he doesn't catch the clicks meant for what's behind him
    const hide = busy || me.held || Boolean(menu) || !Marks.count; if (broom.hidden !== hide) broom.hidden = hide;
    broom.style.translate = `${me.x + 30}px ${me.y - 34}px`;
  }

  // ---------- Menu ----------
  function closeMenu(goHome = false) {
    if (!menu) return;
    const old = menu; menu = null; old.classList.add('closing'); setTimeout(() => old.remove(), 160); setTimeout(() => { if (!busy && !menu) Sfx.rest(); }, 2500);
    if (goHome && !busy && Math.hypot(me.x - spot()[0], me.y - spot()[1]) > 5) perform(async () => {});
  }
  // Tells you how the AI voices are coming along, in a bubble, and says hello when they're new.
  const voiceNews = (greet) => ({ state, percent }) => {
    if (!stage || busy || speech !== 'live') return;
    const sign = (text) => { const now = performance.now(), silent = () => 0; silent.live = () => false; me.line = { text, hot: false, from: me.line?.from ?? now, until: now + 2500, mouth: silent }; };
    if (state === 'loading') sign(percent < 100 ? `Gettin’ my new voice… ${percent}%` : 'Clearin’ my throat…'); else if (state === 'failed') sign('New voice won’t start. Keepin’ the old one.'); else if (greet) { aloud = true; tell('hello'); }
  };
  function placeMenu() {
    const w = menu.offsetWidth, h = menu.offsetHeight, right = me.x + 44 + w < innerWidth - 8, x = right ? me.x + 44 : Math.max(8, me.x - 44 - w), y = Math.max(8, Math.min(me.y - h + 10, innerHeight - h - 8));
    menu.classList.toggle('over', !right && me.x - 44 - w < 8); // no room beside him: then it lies in front of him
    Object.assign(menu.style, { left: `${x}px`, top: `${y}px`, transformOrigin: `${right ? 0 : 100}% ${clamp(me.y - 50 - y, 0, h)}px` }); // grows out of him
  }
  function openMenu() {
    if (menu) return closeMenu(true);
    aloud = true; Voice.warm(voiceNews(false)); Sfx.play('pop'); me.settle = performance.now() + 400;
    const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
    menu = make('div', { id: 'vellum-buddy-menu', role: 'dialog', ariaLabel: 'The Foreman', tabIndex: -1 });
    // Which event to work on
    const select = make('select', { ariaLabel: 'Event to work on' });
    // A browser says nothing when you choose what's already selected. So what the closed box shows is a hidden copy,
    // and every real choice counts, also the same one again.
    const fill = () => {
      const listed = new Set(), mine = chosen && Marks.chipFor(chosen), list = [[automaticLabel(), '']];
      for (const chip of chips().sort((a, b) => isToday(b) - isToday(a))) { const key = Marks.keyOf(chip), day = chip.closest('[role="gridcell"]').dataset.columnIndex, name = titleOf(chip), id = `${day} ${name}`; if (!name || listed.has(id) && key !== chosen) continue; listed.add(id); if (isToday(chip) || key === chosen) list.push([name, key]); }
      const value = mine ? chosen : '', box = new Option(mine ? titleOf(mine) : list[0][0], value, true, true); box.hidden = true;
      select.replaceChildren(box, ...list.map(([name, key]) => new Option(key === value ? `✓ ${name}` : name, key)));
    };
    fill();
    select.onchange = () => { chosen = select.value || null; const chip = target(); fill(); if (chip) pointOut(chip); };
    const moods = make('select', { ariaLabel: 'His mood' }); moods.append(...MOODS.map(([id, name]) => new Option(name, id, false, id === mood)));
    moods.onchange = () => { mood = moods.value; save({ mood }); aloud = true; tell('hello'); };
    const grid = make('div', { className: 'acts' }, ...ACTS.map(([sign, name, act, wide], i) => {
      const b = make('button', { type: 'button', onclick: () => { aloud = true; perform(act); } }, icon(sign), name);
      b.style.setProperty('--i', i); if (wide) b.classList.add(wide); return b;
    }));
    const voices = make('select', { ariaLabel: 'His voice' }); voices.append(...[['acted', 'Voice actors'], ['live', 'Live AI (330 MB, once)'], ['mac', 'Robot (your Mac’s)'], ['off', 'Just mumbling']].map(([id, name]) => new Option(name, id, false, id === speech))), sound = soundPanel();
    voices.onchange = () => {
      speech = voices.value; aloud = true; save({ voice: speech }); tune({ sound: true, actors: true }); sound.sync(); // you want to hear them
      if (speech !== 'live') { tell('hello'); return; }
      Voice.warm(voiceNews(true));
    };
    const start = make('select', { ariaLabel: 'What he does when the calendar opens' }); start.append(...[['sound', 'A random scene, with sound'], ['silent', 'A random scene, silent'], ['off', 'Nothing']].map(([id, name]) => new Option(name, id, false, id === opening)));
    start.onchange = () => { opening = start.value; save({ opening }); };
    menu.append(make('button', { type: 'button', className: 'shut', title: 'Close', ariaLabel: 'Close', onclick: () => { closeMenu(true); handle.focus({ preventScroll: true }); } }, icon('close')), sound, make('div', { className: 'choices' }, make('label', { className: 'target' }, make('span', { textContent: 'Work on' }), select), make('label', { className: 'target' }, make('span', { textContent: 'Mood' }), moods), make('label', { className: 'target' }, make('span', { textContent: 'Voice' }), voices), make('label', { className: 'target' }, make('span', { textContent: 'At start' }), start)), grid, make('div', { className: 'foot' }, make('button', { type: 'button', className: 'clean', disabled: !Marks.count, onclick: () => { aloud = true; perform(cleanUp); } }, icon('broom'), 'Clean up'), make('button', { type: 'button', className: 'logo', onclick: () => { closeMenu(true); LogoPicker.open(); } }, icon('calendar'), 'Logo')));
    document.body.append(menu);
    placeMenu();
    menu.focus({ preventScroll: true }); // so Tab goes to his moves
  }

  const outside = (e) => { if (menu && !menu.contains(e.target) && e.target !== handle) closeMenu(true); };
  const typing = Cowork.inText;
  function keys(e) {
    if (e.key === 'Escape' && document.getElementById('vellum-logo-picker')) return; // that Esc closes the logo picker
    if (!typing(e) && !e.metaKey && !e.ctrlKey && !e.altKey && Battle.key(e)) { e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'Escape' && Cowork.open && (typing(e) || e.target.closest?.('[role="dialog"], [role="menu"], [role="listbox"]'))) return; // that Esc is for the text box, or for Google's window
    else if (e.key === 'Escape' && (menu || busy) && aloud) { if (menu) { closeMenu(true); handle.focus({ preventScroll: true }); } else stopNow(); e.stopPropagation(); e.preventDefault(); }
    else if (e.altKey && e.code === 'KeyF' && !typing(e)) { e.preventDefault(); e.stopPropagation(); if (busy) stopNow(); else openMenu(); }
  }
  const scrolled = () => { scrolledAt = performance.now(); };

  // Click for the menu (or to stop him), drag to give him a new home, or drop him on an event to work on it.
  function makeHandle() {
    handle = document.createElement('button'); handle.id = 'vellum-buddy'; handle.type = 'button'; handle.ariaLabel = 'The Foreman: open menu'; handle.title = 'Click me, or drop me on an event (⌥F)';
    let from = null, over = null;
    const under = (e) => document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest('[role="main"] [role="gridcell"][data-column-index] [data-eventchip][role="button"]')).find(Boolean) ?? null;
    const highlight = (chip) => { if (chip === over) return; if (over) delete over.dataset.vellumDrop; over = chip; if (chip) chip.dataset.vellumDrop = ''; };
    const hint = handle.title; handle.onpointerenter = () => { me.hover = true; handle.title = Cowork.open ? '' : hint; }; handle.onpointerleave = () => { me.hover = false; me.settle = performance.now() + 400; };
    handle.onpointerdown = (e) => { if (e.button === 0 && (!busy || Cowork.open)) { from = [e.clientX, e.clientY]; me.pressed = true; handle.setPointerCapture(e.pointerId); if (Cowork.open) e.preventDefault(); } }; // in Cowork, your cursor stays in the text you're writing
    handle.onpointermove = (e) => {
      if (!from && Cowork.open) return Cowork.pet(e);
      if (!from || !me.pressed || (!me.held && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6)) return;
      const working = Cowork.open; if (!me.held && working && !Cowork.lift()) return; if (!me.held && !working) me.hang = null;
      if (!me.held) { me.held = true; aloud = true; me.grip = me.pin = [e.clientX, e.clientY]; const y = e.clientY + (me.hang ?? TALL); me.bob = { x: e.clientX, y, px: e.clientX, py: y }; closeMenu(); if (!working) tell('grab', null, 2500, true); }
      const t = performance.now() / 90; me.grip = [e.clientX, e.clientY]; me.gripAt = performance.now();
      Object.assign(me, { pose: { lean: 0, armF: [2.7 + Math.sin(t) * 0.3, 2.9], armB: [-2.7, -2.9 - Math.sin(t) * 0.3], legF: [Math.sin(t) * 0.6, 0.2], legB: [-Math.sin(t) * 0.6, -0.2] } });
      if (!working) highlight(under(e));
    };
    handle.onpointerup = handle.onpointercancel = (e) => {
      from = null; me.pressed = false; if (!me.held) return;
      const chip = e.type === 'pointerup' ? over : null; highlight(null);
      if (Cowork.open) { Object.assign(me, { held: false, moved: true }); Cowork.sit(); return; }
      Object.assign(me, { held: false, moved: true, loose: true, pose: STAND, settle: performance.now() + 600 });
      if (chip) { chosen = Marks.keyOf(chip); nudge(chip); tell('drop', chip); openMenu(); return; }
      home = { x: me.grip[0] / innerWidth, y: Math.min(me.grip[1] + TALL, innerHeight - 12) / innerHeight }; [me.x, me.y] = spot(); tell('home'); save({ buddyHome: home });
    };
    handle.onclick = () => { if (me.moved) me.moved = false; else if (Cowork.open) Cowork.poke(); else if (busy) stopNow(); else openMenu(); };
    handle.oncontextmenu = (e) => { e.preventDefault(); if (!busy) openMenu(); };
    broom = document.createElement('button'); Object.assign(broom, { id: 'vellum-buddy-broom', type: 'button', title: 'Clean up his mess', ariaLabel: 'Clean up his mess', hidden: true, onclick: () => { aloud = true; perform(cleanUp); } }); broom.append(icon('broom'));
  }

  function start(settings, saveSettings) {
    if (!me?.held) home = settings.buddyHome;
    Draw.style = settings.look; live = settings; for (const key of Object.keys(mixer)) mixer[key] = settings[key]; menu?.querySelector('.vellum-sound')?.sync(); mood = settings.mood; speech = settings.voice; opening = settings.opening; coworking = settings.cowork; save = saveSettings;
    if (stage || !document.body) return;
    paper = document.createElement('canvas'); paper.id = 'vellum-buddy-marks'; ink = paper.getContext('2d');
    stage = document.createElement('canvas'); stage.id = 'vellum-buddy-canvas'; g = stage.getContext('2d');
    me = { size: SIZE, grow: SIZE, growing: 0, baby: 0, young: 0, stache: 1, paci: false, peek: null, dir: 1, pose: STAND, shown: STAND, line: null, rot: 0, tip: 0, mouth: null, look: FACES[resting()], seen: FACES[resting()], settle: 0, speed: {}, wind: 0, flop: 0, flopping: 0, squash: 0, squashing: 0, was: null, vx: 0, vy: 0 };
    [me.x, me.y] = spot(); tasks = []; effects = []; busy = false; quipAt = Date.now() + 5 * 60_000;
    Marks.load(); makeHandle(); document.body.append(paper, stage, handle, broom);
    addEventListener('pointerdown', outside, true); addEventListener('keydown', keys, true); addEventListener('scroll', scrolled, { capture: true, passive: true }); addEventListener('pointermove', watch, { capture: true, passive: true });
    ticking = requestAnimationFrame(frame);
  }
  function stop() {
    if (!stage) return;
    closeMenu(); document.querySelectorAll('[data-vellum-drop]').forEach((e) => { delete e.dataset.vellumDrop; }); Voice.stop(); Battle.close(); Cowork.close(); World.clear(); Marks.hide(); for (const e of [stage, paper, handle, broom]) e.remove(); stage = null; cancelAnimationFrame(ticking); cancel(); busy = own = homing = false; effects = []; Sfx.rest(); // the move he was in ends too, or it would wait forever
    removeEventListener('pointerdown', outside, true); removeEventListener('keydown', keys, true); removeEventListener('scroll', scrolled, true); removeEventListener('pointermove', watch, true);
  }

  // Called on every refresh. He reacts when an event starts, when time is nearly up, and now and then for no reason.
  // One surprise each time the calendar opens, with sound, silent or not at all (At start in his menu).
  let greeted = false, waiting = 0, lonely = 0;
  function greet(wanted) {
    clearTimeout(waiting); if (greeted || !wanted) { if (stage && opening === 'off') greeted = true; return; } // turning it on later is for the next time you open the calendar
    if (stage && !document.hidden && !chips().length && (lonely += 1) > 90) { greeted = true; return; } // a minute without any events
    // Waits until the calendar has settled and you're looking at it.
    if (performance.now() < 2500 || !stage || busy || menu || me.held || me.pressed || document.hidden || !chips().length) { waiting = setTimeout(greet, 700, true); return; }
    greeted = true;
    const picks = [whip, ultra, airstrike, dynamite, ride, lasso, crew, duel, shootout, celebrate, slap, slash, backstab, javelin, hostage, driveThru];
    const was = chosen; chosen = null; own = true; aloud = opening === 'sound'; perform(pick(picks)).finally(() => { own = false; chosen ??= was; });
  }
  function notice(minutes, { current, next }) {
    if (!stage || busy || menu || me.held || me.pressed || document.hidden) return; // keep the news until he can act on it
    const key = current ? `${current.title}@${current.start}` : '', started = last !== null && key !== last && current && minutes - current.start <= 5; // not one that was going on already when you opened the calendar
    last = key; aloud = false;
    if (started) { chosen = null; return void perform(whip, 'now'); }
    const soon = next && next.start - minutes <= 5 ? `${next.title}@${next.start}` : null;
    if (soon && soon !== warned) { warned = soon; tell('soon', { task: next.title, n: Math.max(1, Math.round(next.start - minutes)) }, 6000); }
    else if (Date.now() > quipAt) { quipAt = Date.now() + rand(6, 12) * 60_000; tell('quip', null, 4500); }
  }

  return { start, stop, notice, greet, follow, get moving() { return busy && !Cowork.calm; } };
})();
