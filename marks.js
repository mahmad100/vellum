// Everything the Foreman leaves behind: whip marks, craters, posters, campfires. Each mark is tied to one
// event, follows it when you scroll, and stays until you clean up. They are saved on this computer with the
// event's ID (never its title), so they survive a refresh.
const Marks = (() => {
  const { TAU, INK, rand, mix, clamp, ease, spring, stroke, figure, palm, blade, flames, tool, STAND } = Draw;
  let marks = [], tilts = new Map(), found = new Map(), missed = new Map();
  let shown = false, listening = false;
  let saving = 0; // several marks can land at once, so save a moment later
  const store = () => { clearTimeout(saving); saving = setTimeout(saveNow, 250); };
  const saveNow = () => { saving = 0; if (chrome.runtime?.id) chrome.storage.local.set({ marks: { list: marks.filter((m) => !m.leaving).map(({ born, age, ...m }) => m), tilts: [...tilts], tab } }); };

  // Google redraws an event whenever it likes and throws the old element away. So every event he has touched is remembered by
  // its key: `live` finds the element that is on the page now, and measuring one that's gone gives its last place.
  const keys = new WeakMap(), places = new WeakMap(), tab = Math.random().toString(36).slice(2);
  const keyOf = (chip) => { if (!chip.isConnected && keys.has(chip)) return keys.get(chip); const key = `${chip.dataset.eventid}|${chip.closest('[data-datekey]')?.dataset.datekey}`; if (chip.isConnected) keys.set(chip, key); return key; };
  const live = (chip) => (chip.isConnected ? chip : keys.has(chip) ? chipFor(keys.get(chip)) : null);
  const measured = (chip, look) => { const now = live(chip); if (!now) return places.get(chip) ?? { x: 0, y: 0, w: 0, h: 0, left: 0, right: 0, top: 0, bottom: 0 }; if (now === chip) keyOf(chip); const box = look(now); places.set(chip, box); return box; };
  function chipFor(key) {
    let chip = found.get(key);
    if (chip?.isConnected) return chip;
    if (performance.now() - (missed.get(key) ?? -1e4) < 500) return null; // that week isn't on screen; don't search every frame
    const id = key.slice(0, key.lastIndexOf('|'));
    chip = [...document.querySelectorAll(`[role="main"] [role="gridcell"][data-column-index] [data-eventchip][data-eventid="${CSS.escape(id)}"]`)].find((c) => keyOf(c) === key);
    if (chip) found.set(key, chip); else { found.delete(key); missed.set(key, performance.now()); }
    return chip ?? null;
  }
  const titleOf = (chip) => { const t = (chip.querySelector('.KcY3wb') ?? chip).textContent.trim(); return t.length > 16 ? `${t.slice(0, 15).trim()}…` : t; };
  function scrollerOf(chip) {
    let e = chip.parentElement;
    while (e && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement;
    return e;
  }
  // Center on screen plus the untilted size.
  const boxOf = (chip) => measured(chip, boxNow), restBox = (chip) => measured(chip, restNow);
  function boxNow(chip) {
    const r = chip.getBoundingClientRect(), w = chip.offsetWidth, h = chip.offsetHeight, x = r.left + r.width / 2, y = r.top + r.height / 2;
    return { x, y, w, h, left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 };
  }

  // Where the event sits when it isn't tilted or flying through the air.
  function restNow(chip) {
    const parent = chip.offsetParent?.getBoundingClientRect();
    if (!parent) return boxNow(chip);
    const w = chip.offsetWidth, h = chip.offsetHeight, left = parent.left + chip.offsetLeft, top = parent.top + chip.offsetTop;
    return { x: left + w / 2, y: top + h / 2, w, h, left, top, right: left + w, bottom: top + h };
  }

  // An event cut in two: the event keeps its top, and a lifeless copy of it shows the bottom, slid aside.
  const halves = new Map(), LOOKS = ['background-image', 'background-color', 'color', 'font', 'border', 'border-radius', 'box-shadow', 'opacity', 'padding'];
  // The theme's rules only reach real events, so the copy wears the event's finished look.
  function dress(half, chip) {
    const originals = [chip, ...chip.querySelectorAll('*')];
    [half, ...half.querySelectorAll('*')].forEach((e, i) => { if (!originals[i] || !e.style) return; const look = getComputedStyle(originals[i]); for (const name of LOOKS) e.style.setProperty(name, look.getPropertyValue(name), 'important'); });
  }
  function split(m) {
    const chip = chipFor(m.key), old = halves.get(m.key), theme = document.documentElement.dataset.vellumTheme, shape = chip && [chip.offsetLeft, chip.offsetTop, chip.offsetWidth, chip.offsetHeight, chip.textContent].join();
    if (old && (m.leaving || old.shape !== shape || old.chip !== chip || old.theme !== theme || !old.half.isConnected)) { old.half.remove(); old.chip.style.clipPath = ''; halves.delete(m.key); }
    if (m.leaving || !chip) return;
    if (!halves.has(m.key)) {
      const half = chip.cloneNode(true); dress(half, chip);
      for (const e of [half, ...half.querySelectorAll('*')]) for (const { name } of [...e.attributes]) if (!['class', 'style'].includes(name)) e.removeAttribute(name); // Google must not take it for an event
      half.setAttribute('aria-hidden', 'true'); half.dataset.vellumHalf = '';
      Object.assign(half.style, { clipPath: 'polygon(-5% 63%, 105% 39%, 105% 130%, -5% 130%)', pointerEvents: 'none', translate: '9px 11px', rotate: '3.5deg', transformOrigin: '80% 100%' });
      chip.after(half); halves.set(m.key, { chip, half, theme, shape, again: performance.now() + 900 });
      if (performance.now() - m.born < 500) half.animate([{ translate: '0 0', rotate: '0deg' }, { translate: '9px 11px', rotate: '3.5deg' }], { duration: 650, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    }
    const made = halves.get(m.key);
    if (made.again && performance.now() > made.again) { made.again = 0; dress(made.half, chip); } // colors fade when the theme changes; copy them once settled
    if (!chip.style.clipPath) chip.style.clipPath = 'polygon(-5% -30%, 105% -30%, 105% 37%, -5% 61%)';
  }
  const parts = (chip) => { const half = halves.get(keyOf(chip))?.half; return half ? [chip, half] : [chip]; }; // everything that has to move together
  const mend = () => { for (const { chip, half } of halves.values()) { half.remove(); chip.style.clipPath = ''; } halves.clear(); };

  // Each painter draws around (0, 0). age is in milliseconds, box is the event's size.
  const PAINT = {
    slash(g, m) {
      g.rotate(m.angle); const grow = ease(Math.min(1, m.age / 90)), l = 25 * grow;
      g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -7, l, 0); g.quadraticCurveTo(0, -1, -l, 0); g.closePath();
      g.fillStyle = '#a3231b'; g.strokeStyle = 'rgb(255 255 255 / 0.7)'; g.lineWidth = 1.5; g.stroke(); g.fill();
    },
    cracks(g, m) {
      const shown = ease(Math.min(1, m.age / 260)) * 8;
      for (const points of m.lines) {
        const path = new Path2D(); points.slice(0, 1 + Math.ceil(shown)).forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
        g.lineJoin = 'round'; g.strokeStyle = 'rgb(255 255 255 / 0.75)'; g.lineWidth = 2.6; g.stroke(path); g.strokeStyle = 'rgb(35 35 42 / 0.6)'; g.lineWidth = 1.1; g.stroke(path);
      }
    },
    crater(g, m, now) {
      const r = m.size * ease(Math.min(1, m.age / 200)), burn = g.createRadialGradient(0, 0, 1, 0, 0, r);
      burn.addColorStop(0, 'rgb(25 20 16 / 0.8)'); burn.addColorStop(0.55, 'rgb(50 38 28 / 0.45)'); burn.addColorStop(1, 'rgb(50 38 28 / 0)');
      g.fillStyle = burn; g.beginPath(); g.ellipse(0, 0, r, r * 0.7, 0, 0, TAU); g.fill();
      for (let i = 0; i < 3; i++) { const p = ((now / 2600) + i / 3 + m.seed) % 1; g.fillStyle = `rgb(90 84 80 / ${0.28 * Math.sin(p * Math.PI)})`; g.beginPath(); g.arc(Math.sin(p * 5 + i) * 5, -p * 44, 3 + p * 8, 0, TAU); g.fill(); }
    },
    // A handprint, with the event blushing around it. It throbs at first, then stays red.
    slap(g, m, now, box) {
      const fresh = Math.exp(-m.age / 3500), throb = 1 + Math.sin(now / 170) * 0.12 * fresh;
      g.save(); g.translate(-m.dx, -m.dy); g.beginPath(); g.roundRect(-box.w / 2, -box.h / 2, box.w, box.h, 6); g.clip(); g.translate(m.dx, m.dy);
      const reach = Math.max(box.w, 90) * 0.85 * throb, red = g.createRadialGradient(0, 0, 4, 0, 0, reach); red.addColorStop(0, `rgb(240 30 40 / ${0.5 + fresh * 0.25})`); red.addColorStop(0.55, `rgb(245 60 60 / ${0.3 + fresh * 0.2})`); red.addColorStop(1, 'rgb(250 90 80 / 0.06)'); g.fillStyle = red; g.fillRect(-600, -600, 1200, 1200);
      g.globalAlpha *= 0.62; palm(g, 0, 0, m.size, m.angle, '#c4121f', null); g.restore();
      if (fresh > 0.05) for (let i = 0; i < 3; i++) { const p = (now / 1100 + i / 3) % 1; g.globalAlpha = fresh * Math.sin(p * Math.PI) * 0.8; g.strokeStyle = '#e2371b'; g.lineWidth = 2; g.lineCap = 'round'; const x = (i - 1) * 26, y = -box.h / 2 - m.dy - 4 - p * 20; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 5, y - 5, x, y - 10); g.quadraticCurveTo(x - 5, y - 15, x, y - 20); g.stroke(); } // heat
    },
    dagger(g, m) {
      const wobble = Math.sin(m.age / 28) * 0.2 * Math.exp(-m.age / 260);
      g.fillStyle = 'rgb(30 20 16 / 0.55)'; g.beginPath(); g.ellipse(0, 0, 3, 7, 0, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.rect(m.dir > 0 ? -80 : 0, -60, 80, 120); g.clip(); g.scale(-m.dir, 1); g.rotate(-0.28 + wobble); blade(g, 32, 0, Math.PI, 48); g.restore();
    },
    cut(g, m, now, box) {
      const flash = Math.exp(-m.age / 260); if (flash < 0.02) return; // the halves themselves are real elements, see split()
      g.globalAlpha *= flash; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 7 * flash; g.shadowColor = '#bfe3ff'; g.shadowBlur = 18; g.beginPath(); g.moveTo(-box.w / 2 - 50, box.h * 0.12 + 14); g.lineTo(box.w / 2 + 50, -box.h * 0.12 - 14); g.stroke();
    },
    tracks(g, m, now, box) {
      g.save(); g.translate(-m.dx, 0); g.beginPath(); g.rect(-box.w / 2, -20, box.w * Math.min(1, m.age / 220), 30); g.clip(); g.strokeStyle = 'rgb(25 22 22 / 0.5)'; g.lineWidth = 6; g.setLineDash([5, 3]);
      for (const y of [-7, 3]) { g.beginPath(); g.moveTo(-box.w / 2, y); g.bezierCurveTo(-box.w / 6, y - 5, box.w / 6, y + 5, box.w / 2, y - 1); g.stroke(); } g.restore();
    },
    bullet(g, m) {
      g.rotate(m.seed * TAU); g.strokeStyle = 'rgb(40 36 34 / 0.55)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.26 + m.seed, r = 7 + ((i * 7 + m.seed * 10) % 5); g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
      g.fillStyle = '#a9a49c'; g.beginPath(); g.arc(0, 0, 4.4, 0, TAU); g.fill(); g.fillStyle = '#1c1816'; g.beginPath(); g.arc(0, 0.4, 3.2, 0, TAU); g.fill();
    },
    // Burned right through: scorched paper, a glowing ragged edge, darkness below.
    hole(g, m, now) {
      const r = m.size * ease(Math.min(1, m.age / 500)), fresh = Math.exp(-m.age / 9000), n = m.edge.length;
      const outline = (k, dy = 0) => { const p = new Path2D(); m.edge.forEach((e, i) => { const a = (i / n) * TAU, d = r * e * k; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d + dy); }); p.closePath(); return p; };
      const scorch = g.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.45); scorch.addColorStop(0, 'rgb(28 16 8 / 0.95)'); scorch.addColorStop(0.35, 'rgb(70 38 16 / 0.7)'); scorch.addColorStop(1, 'rgb(120 70 30 / 0)');
      g.fillStyle = scorch; g.beginPath(); g.arc(0, 0, r * 1.45, 0, TAU); g.fill();
      const rim = outline(1); g.fillStyle = '#4a2c18'; g.fill(rim);
      g.save(); g.clip(rim); const deep = g.createRadialGradient(0, r * 0.25, r * 0.1, 0, r * 0.12, r); deep.addColorStop(0, `rgb(${mix(70, 190, fresh)} ${mix(22, 70, fresh)} 12)`); deep.addColorStop(0.45, '#1a0c08'); deep.addColorStop(1, '#070405'); g.fillStyle = deep; g.fill(outline(0.95, r * 0.07)); g.restore();
      g.lineJoin = 'round'; g.shadowColor = '#ff7a18'; g.shadowBlur = 16; g.lineWidth = 2.5; g.strokeStyle = `rgb(255 ${130 + 40 * Math.sin(now / 300)} 40 / ${0.5 + 0.18 * Math.sin(now / 420) + fresh * 0.3})`; g.stroke(rim); g.shadowBlur = 0;
      for (let i = 0; i < 5; i++) { const p = (now / 3800 + i / 5) % 1; g.fillStyle = `rgb(70 64 60 / ${0.3 * Math.sin(p * Math.PI)})`; g.beginPath(); g.arc(Math.sin(i * 2.2 + p * 3) * r * 0.5, -p * r * 0.9, 9 + p * 20, 0, TAU); g.fill(); }
    },
    hoof(g, m) { g.rotate(m.angle); g.strokeStyle = 'rgb(80 50 28 / 0.65)'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 6, 0.7, TAU - 0.7); g.stroke(); },
    rope(g, m, now, box) {
      const tight = ease(Math.min(1, m.age / 350)), w = mix(box.w + 40, box.w + 4, tight) / 2, gap = Math.min(15, box.h / 5);
      for (const y of [-gap, 0, gap]) {
        const path = new Path2D(); path.moveTo(-w, y - 3); path.quadraticCurveTo(0, y + 6, w, y - 1); stroke(g, path, 3.6, '#a87b45');
        g.strokeStyle = 'rgb(90 58 24 / 0.7)'; g.lineWidth = 3; g.setLineDash([1.5, 5]); g.stroke(path); g.setLineDash([]);
      }
      const knot = new Path2D(); knot.ellipse(-6, 3, 6, 4, 0.6, 0, TAU); knot.ellipse(6, 3, 6, 4, -0.6, 0, TAU); knot.moveTo(0, 4); knot.lineTo(-7, 18); knot.moveTo(0, 4); knot.lineTo(8, 16); stroke(g, knot, 3, '#a87b45');
    },
    javelin(g, m) { // still quivering after it lands; the tip is buried
      const quiver = Math.sin(m.age / 22) * 0.16 * Math.exp(-m.age / 380); g.rotate(quiver); g.fillStyle = 'rgb(0 0 0 / 0.45)'; g.beginPath(); g.ellipse(0, 0, 7, 3.5, 0, 0, TAU); g.fill();
      g.beginPath(); g.rect(-160, -160, 320, 162); g.clip(); Draw.javelin(g, 0, 8, m.dir > 0 ? 0.62 : Math.PI - 0.62, 96);
    },
    poster(g, m) {
      g.scale(m.scale, m.scale); g.rotate(-0.05 + Math.sin(m.age / 260) * 0.12 * Math.exp(-m.age / 700));
      g.shadowColor = 'rgb(0 0 0 / 0.3)'; g.shadowBlur = 7; g.shadowOffsetY = 3; g.fillStyle = '#ecd9ab'; g.fillRect(-42, -46, 84, 96); g.shadowColor = 'transparent';
      g.strokeStyle = '#8a6a34'; g.lineWidth = 1.5; g.strokeRect(-38, -42, 76, 88);
      g.fillStyle = '#3a2410'; g.textAlign = 'center'; g.font = '900 17px Rockwell, "Vellum Rye", Georgia, serif'; g.fillText('WANTED', 0, -24, 70);
      g.font = '700 13px Georgia, serif'; g.fillText(m.title ?? '', 0, 4, 70); g.font = '10px Georgia, serif'; g.fillText('DONE OR DONE', 0, 21, 70);
      g.font = '800 11px Georgia, serif'; g.fillText('Reward: a nap', 0, 38, 70);
      g.fillStyle = '#55524e'; g.beginPath(); g.arc(0, -40, 3, 0, TAU); g.fill();
    },
    brand(g, m) {
      g.rotate(-0.09); const heat = Math.exp(-m.age / 2500);
      g.shadowColor = `rgb(255 120 20 / ${heat})`; g.shadowBlur = 16 * heat;
      g.strokeStyle = g.fillStyle = `rgb(${mix(74, 255, heat)} ${mix(40, 130, heat)} ${mix(20, 30, heat)} / 0.85)`;
      g.lineWidth = 3; g.beginPath(); g.roundRect(-36, -15, 72, 30, 6); g.stroke(); g.font = '900 20px Rockwell, "Vellum Rye", Georgia, serif'; g.textAlign = 'center'; g.fillText('DO IT', 0, 7);
    },
    fire(g, m, now) { flames(g, 0, 0, spring(Math.min(1, m.age / 700)) * 1.15, now); },
    fallen(g, m) { Draw.hostage(g, 0, 0, m.who, { hit: 1, way: m.way }); }, // a hostage who didn't make it
    tomb(g, m) {
      const up = ease(Math.min(1, m.age / 500)); g.beginPath(); g.rect(-60, -80, 120, 80); g.clip(); g.translate(0, (1 - up) * 70);
      const stone = new Path2D(); stone.moveTo(-31, 0); stone.lineTo(-31, -36); stone.quadraticCurveTo(-31, -62, 0, -62); stone.quadraticCurveTo(31, -62, 31, -36); stone.lineTo(31, 0); stone.closePath();
      stroke(g, stone, 2, '#4b4b50'); g.fillStyle = '#a9a9b0'; g.fill(stone); g.fillStyle = '#2e2e33'; g.textAlign = 'center';
      g.font = '900 15px Georgia, serif'; g.fillText('RIP', 0, -40); g.font = '700 8.5px Georgia, serif'; g.fillText('Procrastination', 0, -26, 56); g.font = 'italic 8px Georgia, serif'; g.fillText('“five more min”', 0, -13, 56);
      g.fillStyle = '#5f8b45'; for (const x of [-34, -22, 20, 31]) { g.beginPath(); g.moveTo(x - 4, 0); g.lineTo(x, -9); g.lineTo(x + 4, 0); g.fill(); }
    },
    crew(g, m, now, box) {
      const w = Math.min(box.w - 8, 170), pop = spring(Math.min(1, m.age / 600));
      g.save(); g.beginPath(); g.rect(-w / 2, -9, w, 9); g.clip(); g.fillStyle = '#f2c21a'; g.fillRect(-w / 2, -9, w, 9); // hazard tape
      g.fillStyle = INK; for (let x = -w / 2 - 10; x < w / 2; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, 0); g.lineTo(x + 16, -9); g.lineTo(x + 8, -9); g.fill(); } g.restore();
      ['#d9a400', '#2f6fb3', '#b3352b'].slice(0, w > 120 ? 3 : w > 70 ? 2 : 1).forEach((hat, i, all) => {
        const beat = (now / 900 + i * 0.37) % 1, arm = beat < 0.6 ? mix(1.2, -2.5, ease(beat / 0.6)) : mix(-2.5, 1.2, ((beat - 0.6) / 0.4) ** 3), x = (i - (all.length - 1) / 2) * 46 - 8;
        const hand = figure(g, { x, y: -8, size: 0.62 * pop, hat, pose: { ...STAND, lean: 0.12 + (arm > 0 ? 0.12 : 0), armF: [arm, arm] } });
        tool(g, hand, arm + 0.1, 11 * pop, 6);
      });
    },
    stamp(g, m) {
      const p = Math.min(1, m.age / 220), s = mix(2.6, 1, ease(p)); g.globalAlpha *= p * 0.9; g.rotate(-0.2); g.scale(s, s);
      g.strokeStyle = g.fillStyle = '#1f8a46'; g.lineWidth = 3; g.beginPath(); g.roundRect(-42, -17, 84, 34, 7); g.stroke(); g.lineWidth = 1; g.beginPath(); g.roundRect(-38, -13, 76, 26, 4); g.stroke();
      g.font = '900 22px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText('DONE!', 0, 8);
    },
  };
  const LIVELY = new Set(['slap', 'crater', 'hole', 'fire', 'crew']); // these keep moving

  function adopt(saved) {
    for (const key of tilts.keys()) { const chip = chipFor(key); if (chip) chip.style.rotate = ''; }
    marks = saved.list.map((m) => ({ ...m, born: -1e6 })); tilts = new Map(saved.tilts); // long since landed
  }
  return {
    keyOf, chipFor, live, parts, boxOf, restBox, scrollerOf,
    get count() { return marks.filter((m) => !m.leaving).length + tilts.size; },
    get lively() { const now = performance.now(); return marks.some((m) => LIVELY.has(m.kind) || m.leaving || now - m.born < 1500 || (m.kind === 'brand' && now - m.born < 9000)); },
    // x and y are on screen; one-of-a-kind marks replace the previous one on the same event.
    add(kind, chip, x, y, extra = {}, single = false) {
      if (!live(chip)) return; // deleted, or another week is on screen
      const key = keyOf(chip), box = restBox(chip);
      if (single) marks = marks.filter((m) => m.kind !== kind || m.key !== key);
      marks.push({ kind, key, dx: x - box.x, dy: y - box.y, born: performance.now(), seed: Math.random(), ...extra });
      if (marks.length > 160) marks.shift();
      store();
    },
    crackLines: () => Array.from({ length: 13 }, (_, i) => {
      let a = (i / 13) * TAU + rand(-0.2, 0.2), x = 0, y = 0; const points = [[0, 0]];
      for (let n = 0; n < 8; n++) { a += rand(-0.35, 0.35); x += Math.cos(a) * rand(26, 74); y += Math.sin(a) * rand(26, 74); points.push([x, y]); }
      return points;
    }),
    tilt(chip, degrees) { chip = live(chip); if (!chip) return; if (tilts.size > 200) tilts.delete(tilts.keys().next().value); tilts.set(keyOf(chip), degrees); chip.style.rotate = `${degrees}deg`; store(); },
    clear() {
      const now = performance.now();
      for (const m of marks) m.leaving ??= now + rand(0, 250);
      for (const key of tilts.keys()) { const chip = chipFor(key); if (chip) chip.style.rotate = ''; }
      tilts.clear(); store();
    },
    // Takes the marks off the page but keeps them saved, for when he is switched off.
    hide() { if (saving) { clearTimeout(saving); saveNow(); } for (const key of tilts.keys()) { const chip = chipFor(key); if (chip) chip.style.rotate = ''; } mend(); marks = []; tilts.clear(); shown = false; },
    async load() {
      shown = true;
      if (!listening) { listening = true; chrome.storage.onChanged.addListener((changes, area) => { const saved = changes?.marks?.newValue; if (area === 'local' && saved && saved.tab !== tab && shown && !saving) adopt(saved); }); } // another calendar tab made or cleaned up a mess
      const { marks: saved } = await chrome.storage.local.get('marks');
      if (!saved || marks.length || tilts.size) return;
      adopt(saved);
    },
    draw(g, now) {
      marks = marks.filter((m) => !m.leaving || now - m.leaving < 500);
      for (const [key, degrees] of tilts) { const chip = chipFor(key), want = `${degrees}deg`; if (chip && chip.style.rotate !== want) chip.style.rotate = want; } // Google may have redrawn it
      for (const [key, { chip, half }] of halves) if (!marks.some((m) => m.kind === 'cut' && m.key === key)) { half.remove(); chip.style.clipPath = ''; halves.delete(key); } // its mark is gone: make the event whole
      for (const m of marks) if (m.kind === 'cut') split(m);
      if (!marks.length) return;
      const first = marks.map((m) => chipFor(m.key)).find(Boolean);
      if (!first) return;
      const scroller = (scrollerOf(first) ?? first.closest('[role="main"]')).getBoundingClientRect();
      g.save(); g.beginPath(); g.rect(scroller.left, Math.max(scroller.top, 0), scroller.width, scroller.height); g.clip(); // don't draw over the header
      const boxes = new Map();
      for (let m of marks) {
        const chip = chipFor(m.key); if (!chip) continue; // that week isn't on screen
        if (!boxes.has(m.key)) boxes.set(m.key, boxOf(chip));
        const box = boxes.get(m.key), away = m.leaving ? clamp((now - m.leaving) / 500, 0, 1) : 0;
        m.age = now - m.born;
        g.save(); g.translate(box.x, box.y); g.rotate((((tilts.get(m.key) ?? 0) + World.degrees(m.key)) * Math.PI) / 180); g.translate(m.dx, m.dy - ease(away) * 14);
        g.globalAlpha = 1 - away; if (m.kind === 'poster') m = { ...m, title: titleOf(chip) };
        PAINT[m.kind](g, m, now, box); g.restore();
      }
      g.restore();
    },
  };
})();
