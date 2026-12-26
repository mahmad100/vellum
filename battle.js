// Battleship: a ship sails in, you pick a weapon and click the calendar to strike. Everything here is drawn
// by the Foreman's stage; `kit` is the set of tools buddy.js lends to this file.
const Battle = (() => {
  const { TAU, rand, pick, mix, clamp, ease, shout, plane } = Draw;
  const WEAPONS = [['shell', 'Cannon', 'burst'], ['plane', 'Plane', 'plane'], ['chopper', 'Helicopter', 'chopper'], ['nuke', 'Nuke', 'nuke']];
  const SINK = 4; // hits it takes to sink an event
  let kit, sea = null, hud, weapon, done, aim, nuking, hits, misses, damage, ship;

  const water = () => innerHeight - 30;
  const distance = (b, x, y) => Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));

  // ---------- Damage ----------
  // Marks belong to events, so one that lands on empty calendar hangs on to the closest event.
  function land(x, y, radius, power, kind, extra) {
    if (!sea) return []; // the battle is over
    const all = kit.chips().map((chip) => ({ chip, d: distance(Marks.restBox(chip), x, y) })).sort((a, b) => a.d - b.d);
    if (all[0]) kit.mark(kind, all[0].chip, x, y, extra);
    const struck = all.filter((e) => e.d <= radius).map((e) => e.chip);
    if (struck.length) hits++; else misses++;
    const sunk = [];
    for (const chip of struck) {
      const key = Marks.keyOf(chip), before = damage.get(key) ?? 0;
      damage.set(key, before + power);
      if (before < SINK && before + power >= SINK) sunk.push(chip);
    }
    if (sunk.length) sink(sunk);
    score();
    return struck;
  }
  function sink(chips) {
    const b = Marks.restBox(chips[0]), name = chips.length > 1 ? `${chips.length} events` : kit.short(chips[0]);
    for (const chip of chips) Marks.tilt(chip, pick([-1, 1]) * rand(4, 6));
    setTimeout(() => kit.effect(2000, (p) => shout(kit.g, `YOU SUNK ${name.toUpperCase()}!`, clamp(b.x, 240, innerWidth - 240), clamp(b.top - 14, 150, innerHeight - 160), 32, '#1f5fa8', p)), nuking ? 1500 : 250);
  }
  const verdict = (x, y, struck) => sea && kit.effect(900, (p) => shout(kit.g, struck.length ? 'HIT!' : 'MISS!', x, y - 34, 26, struck.length ? '#e2371b' : '#6b7a8c', p));

  // ---------- Weapons ----------
  const FIRE = {
    shell(x, y) {
      const from = [ship.x + 74, water() - 66]; kit.sfx('cannon'); kit.puff(...from, 0.7, '#b9b4ae'); kit.sparks(...from, 8, ['#ffe27a', '#ff9b21'], 0.7, [1, -1]);
      let landed = false; ship.recoil = 13; const time = 0.75 + Math.hypot(x - from[0], y - from[1]) / 3200, [vx, vy] = World.throwTo(from, [x, y], time);
      kit.effect(time * 1000, (p) => {
        const g = kit.g, t = p * time, px = from[0] + vx * t, py = from[1] + vy * t + (World.GRAVITY * t * t) / 2;
        g.fillStyle = '#26262b'; g.strokeStyle = 'rgb(255 255 255 / 0.8)'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 6, 0, TAU); g.stroke(); g.fill();
        if (p === 1 && !landed && sea) { landed = true; kit.sfx('boom'); kit.explosion(x, y, 1.1); const s = land(x, y, 6, 1, 'crater', { size: rand(26, 34) }); verdict(x, y, s); }
      });
    },
    plane(x, y) {
      kit.sfx('flyby'); const height = clamp(y - 180, 100, innerHeight), SPEED = 640, bombs = [-96, -48, 0, 48, 96].map((dx) => ({ x: x + dx, y: y + rand(-14, 14) })), from = Math.min(-160, x - 96 - kit.lead(y - height, SPEED) - 60), to = innerWidth + 160; let any = [];
      kit.effect(((to - from) / SPEED) * 1000, (p) => {
        const nose = mix(from, to, p), high = height + Math.sin(p * 11) * 5; plane(kit.g, nose, high, 1.15, performance.now());
        bombs.forEach((b, i) => {
          if (b.gone || nose < b.x - kit.lead(b.y - high - 14, SPEED)) return;
          b.gone = true; kit.drop(nose, high + 14, SPEED, b.y, (bx, by) => { kit.sfx('boom'); kit.explosion(bx, by, 0.8); any = any.concat(land(bx, by, 4, 1, 'crater', { size: rand(18, 26) })); if (i === 4) verdict(x, y, any); });
        });
      });
    },
    chopper(x, y) {
      kit.sfx('chopper'); let rounds = 0, any = []; const side = x > innerWidth / 2 ? -1 : 1, hx = x + 150 * side, hy = Math.max(120, y - 105);
      kit.effect(4400, (p) => {
        const g = kit.g, now = performance.now(), enter = ease(clamp(p / 0.28, 0, 1)), leave = ease(clamp((p - 0.74) / 0.26, 0, 1));
        const cx = mix(mix(side > 0 ? innerWidth + 140 : -140, hx, enter), side > 0 ? innerWidth + 160 : -160, leave), cy = mix(mix(70, hy, enter), 50, leave) + Math.sin(now / 260) * 4, tilt = (0.16 * (1 - enter) - 0.2 * leave) * side;
        Draw.chopper(g, cx, cy, leave > 0.05 ? side : -side, tilt, now);
        const due = Math.floor(clamp((p - 0.3) / 0.42, 0, 1) * 18);
        while (sea && rounds < due) {
          rounds++; const bx = x + rand(-44, 44), by = y + rand(-26, 26), nose = [cx - 44 * side, cy + 14]; kit.sfx('gun');
          kit.casing(cx, cy + 20, water(), side); const odd = rounds % 2, final = rounds === 18;
          kit.shoot(nose, [bx, by], (way) => { kit.sparks(bx, by, 4, ['#ffe27a', '#ff9b21'], 0.45, [-way[0], -way[1]]); if (odd) { const s = land(bx, by, 0, 0.5, 'bullet', {}); any = any.concat(s); s.forEach((c) => kit.hit(c, [bx, by], way, 150)); } if (final) verdict(x, y, any); });
        }
      });
    },
    nuke(x, y) {
      nuking = true; score(); kit.tell('battle.nuke', null, 2600, true); kit.sfx('missile'); const from = [ship.x - 62, water() - 50]; let landed = false;
      kit.effect(2900, (p) => {
        const g = kit.g, now = performance.now(), pulse = (now / 500) % 1;
        g.strokeStyle = '#e2371b'; g.lineWidth = 3; for (const r of [150, 150 * pulse]) { g.globalAlpha = r === 150 ? 0.7 : 1 - pulse; g.setLineDash(r === 150 ? [10, 8] : []); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1;
        if (p < 0.45) { const q = (p / 0.45) ** 2; Draw.missile(g, from[0], mix(from[1], -120, q), 0, now); if (Math.random() < 0.5) kit.puff(from[0], mix(from[1], -120, q) + 40, 0.4, '#cfcac2'); }
        else if (p > 0.62) { const q = ((p - 0.62) / 0.38) ** 2; Draw.missile(g, x, mix(-120, y, q), Math.PI, now); }
        if (p === 1 && !landed) { landed = true; blast(x, y); }
      });
    },
  };
  function blast(x, y) {
    if (!sea) { nuking = false; return; }
    kit.sfx('nuke'); const radius = 150;
    const edge = Array.from({ length: 40 }, () => rand(0.84, 1.1));
    land(x, y, radius, SINK, 'hole', { size: radius, edge }); kit.blast(x, y, 1300, 240, 900); // the ring and the push travel together
    kit.sparks(x, y, 60, ['#3b3632', '#e2371b', '#ff9b21', '#ffe27a'], 3);
    kit.effect(4200, (p) => Draw.mushroom(kit.g, x, y + 30, p));
    kit.effect(1100, (p) => { kit.g.fillStyle = '#fffbe8'; kit.g.globalAlpha = 0.9 * (1 - ease(p)); kit.g.fillRect(0, 0, innerWidth, innerHeight); });
    setTimeout(() => { nuking = false; score(); }, 2600);
  }

  // ---------- Controls ----------
  function score() {
    if (!sea) return;
    hud.querySelector('output').textContent = `${hits} hit${hits === 1 ? '' : 's'} · ${misses} miss${misses === 1 ? '' : 'es'}`;
    for (const b of hud.querySelectorAll('[data-weapon]')) { b.setAttribute('aria-pressed', b.dataset.weapon === weapon); b.disabled = b.dataset.weapon === 'nuke' && nuking; }
  }
  function choose(index) { if (WEAPONS[index]) { weapon = WEAPONS[index][0]; score(); } }
  function fire(e) {
    if (weapon === 'nuke' && nuking) return;
    const first = kit.chips()[0], area = first && (Marks.scrollerOf(first) ?? first.closest('[role="main"]')).getBoundingClientRect();
    if (!area || e.clientX < area.left || e.clientX > area.right || e.clientY < area.top || e.clientY > Math.min(area.bottom, water() - 20)) return kit.tell('range', null, 1500);
    FIRE[weapon](e.clientX, e.clientY);
  }
  function open() {
    const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
    sea = make('div', { id: 'vellum-buddy-sea' });
    sea.onpointermove = (e) => { aim = [e.clientX, e.clientY]; };
    sea.onpointerleave = () => { aim = null; };
    sea.onclick = fire;
    sea.onwheel = (e) => { const first = kit.chips()[0]; if (first) Marks.scrollerOf(first)?.scrollBy(0, e.deltaY); };
    hud = make('div', { id: 'vellum-buddy-hud', role: 'toolbar', ariaLabel: 'Battleship' }, ...WEAPONS.map(([id, name, sign], i) => {
      const b = make('button', { type: 'button', title: `${name} (${i + 1})`, onclick: () => choose(i) }, icon(sign), name); b.dataset.weapon = id; return b;
    }), make('output'), make('button', { type: 'button', className: 'leave', textContent: 'Done', onclick: () => { done = true; } }));
    document.body.append(sea, hud); score();
  }
  function close() { sea?.remove(); hud?.remove(); sea = null; }

  function reticle(x, y, r, color, turn) {
    const g = kit.g; g.save(); g.translate(x, y); g.rotate(turn); g.lineCap = 'round';
    for (const [c, w] of [['rgb(255 255 255 / 0.9)', 5], [color, 2.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; g.moveTo(Math.cos(a + 0.35) * r, Math.sin(a + 0.35) * r); g.arc(0, 0, r, a + 0.35, a + 1.22); g.moveTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5)); g.lineTo(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6)); } g.stroke(); }
    g.restore();
  }

  async function run(tools) {
    kit = tools; const { me, play, talk } = kit, chip = kit.target();
    if (chip) await kit.reveal(chip);
    await talk('battle.aboard', chip, 1600); await kit.walkTo(-70, me.y, 0.9);
    weapon = 'shell'; done = nuking = false; aim = null; hits = misses = 0; damage = new Map(); ship = { x: -280 };
    const sail = (x) => { ship.x = x; me.x = x - 14; me.y = water() - 62 + Math.sin(performance.now() / 620) * 2.5; me.dir = 1; };
    me.before = () => Draw.ship(kit.g, ship.x, water() + Math.sin(performance.now() / 620) * 2.5, performance.now());
    me.after = () => Draw.waves(kit.g, water() - 6, performance.now());
    sail(-280); kit.sfx('horn'); const berth = clamp(innerWidth * 0.27, 210, 460);
    await play(2100, (p) => sail(mix(-280, berth, 1 - (1 - p) ** 2)));
    await talk('battle.aim', chip, 4200); open();
    await play(1e9, () => {
      ship.recoil = (ship.recoil ?? 0) * 0.94; sail(berth - ship.recoil); const now = performance.now(); // pushed back by its own cannon
      me.pose = aim ? { ...Draw.STAND, armF: [clamp(Math.PI / 2 + Math.atan2(me.y - 50 - aim[1], Math.max(40, aim[0] - me.x)), 0.4, 2.9), clamp(Math.PI / 2 + Math.atan2(me.y - 50 - aim[1], Math.max(40, aim[0] - me.x)), 0.4, 2.9)] } : Draw.STAND;
      if (chip?.isConnected && !(damage.get(Marks.keyOf(chip)) > 0)) { const b = Marks.restBox(chip); reticle(b.x, clamp(b.y, 210, water() - 60), 26 + Math.sin(now / 240) * 3, '#1f5fa8', now / 900); }
      if (aim) reticle(...aim, weapon === 'nuke' ? 34 : 17, '#e2371b', weapon === 'nuke' ? now / 500 : 0);
      return done; // true ends this step
    });
    close(); await talk(hits ? 'battle.win' : 'battle.miss', { n: hits }, 2600); kit.sfx('horn');
    await play(2600, (p) => sail(mix(berth, innerWidth + 300, p * p)));
    me.before = me.after = null; me.x = -40;
  }
  // 1 to 4 choose a weapon. Returns whether the key was used.
  function key(e) { if (!sea || !WEAPONS[Number(e.key) - 1]) return false; choose(Number(e.key) - 1); return true; }
  return { run, close, key };
})();
