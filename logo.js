// Designs for the calendar icon in the header, shared by the page and the popup. All show today's date.
// They are colored by two CSS variables: --lg (main color) and --lg-on (text on top of it).
const LOGOS = [['theme', 'Match theme'], ['google', 'Google'], ['tearoff', 'Tear-off'], ['stack', 'Pages'], ['seal', 'Wax seal'], ['flip', 'Flip clock'], ['tile', 'Soft tile'], ['ring', 'Month ring'], ['blossom', 'Blossom'], ['sunset', 'Sunset'], ['badge', 'Sheriff'], ['hat', 'Foreman']];
const THEME_LOGO = { vellum: 'seal', notebook: 'stack', outlaw: 'badge', gta: 'sunset', claude: 'blossom', python: 'tile', jupyter: 'ring', terminal: 'flip', broadsheet: 'tearoff' };

// Black or white, whichever is easier to read on a #rrggbb color.
function readableOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff';
}

function drawLogo(id, date) {
  const h = (tag, attributes = {}, ...children) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, v); e.append(...children); return e; };
  const MAIN = 'var(--lg)', ON = 'var(--lg-on)', PAPER = '#fffdf8', INK = '#2f2a23', SERIF = 'Georgia, serif', SANS = 'system-ui, sans-serif';
  const dark = (k) => `color-mix(in srgb, var(--lg) ${k}%, #000)`, light = (k) => `color-mix(in srgb, var(--lg) ${k}%, #fff)`;
  const day = date.getDate(), days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const word = (options) => date.toLocaleDateString([], options).toUpperCase().slice(0, 3);
  const text = (value, y, size, fill, extra = {}) => h('text', { x: 24, y, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 700, 'font-family': SANS, fill, ...extra }, String(value));
  const box = (x, y, width, height, rx, fill, extra = {}) => h('rect', { x, y, width, height, rx, fill, ...extra });
  const gradient = (name, from, to) => h('linearGradient', { id: `vellum-${name}`, x1: 0, y1: 0, x2: 0.4, y2: 1 }, h('stop', { offset: 0, 'stop-color': from }), h('stop', { offset: 1, 'stop-color': to }));
  // A closed outline that waves between two radii, for the seal and the star.
  const wavy = (points, r1, r2, smooth) => { const at = (i, r) => { const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2; return `${(24 + Math.cos(a) * r).toFixed(2)} ${(24 + Math.sin(a) * r).toFixed(2)}`; }; let d = `M${at(0, smooth ? (r1 + r2) / 2 : r1)}`; for (let i = 1; i <= points * 2; i++) d += smooth ? `Q${at(i - 0.5, i % 2 ? r1 + 1 : r2 - 1)} ${at(i, (r1 + r2) / 2)}` : `L${at(i, i % 2 ? r2 : r1)}`; return `${d}z`; };
  const page = (top) => [box(7, 9, 34, 34, 7, PAPER, { stroke: 'rgb(0 0 0 / 0.16)' }), h('path', { d: 'M7 19v-3a7 7 0 0 1 7-7h20a7 7 0 0 1 7 7v3z', fill: MAIN }), ...(top ? [text(top, 17, 7.5, ON, { 'letter-spacing': 0.8 })] : [])];
  const designs = {
    google: () => [box(6, 6, 36, 36, 9, '#3b82f6'), h('path', { d: 'M9 12a6 6 0 0 1 6-6h18a6 6 0 0 1 6 6z', fill: '#8ab8ff' }), text(day, 32, 19, '#fff')],
    tearoff: () => [...page(word({ weekday: 'short' })), text(day, 37, 18.5, INK), ...[15, 33].map((x) => box(x - 1.5, 5, 3, 7, 1.5, '#8d8478'))],
    stack: () => [box(9, 8, 31, 33, 5, dark(78), { transform: 'rotate(9 24 24)' }), box(9, 8, 31, 33, 5, light(55), { transform: 'rotate(-5 24 24)' }), h('path', { d: 'M12 8h24a4 4 0 0 1 4 4v18L30 41H12a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z', fill: PAPER, stroke: 'rgb(0 0 0 / 0.14)' }), h('path', { d: 'M40 30L30 41v-7a4 4 0 0 1 4-4z', fill: light(45) }), text(word({ month: 'short' }), 17, 7, '#8a5a3a', { 'letter-spacing': 1 }), text(day, 33, 17, INK, { 'font-family': SERIF })],
    seal: () => [h('path', { d: wavy(11, 22.5, 18.5, true), fill: MAIN }), h('circle', { cx: 24, cy: 24, r: 14.500, fill: dark(88), stroke: dark(68), 'stroke-width': 1.2 }), h('path', { d: 'M11.500 17A15 15 0 0 1 24 8.500', fill: 'none', stroke: 'rgb(255 255 255 / 0.4)', 'stroke-width': 2, 'stroke-linecap': 'round' }), text(day, 30, 17, ON, { 'font-family': SERIF })],
    flip: () => [box(5, 8, 38, 33, 8, '#17181b', { stroke: 'rgb(255 255 255 / 0.18)' }), box(8, 11, 32, 13, 4, '#2b2d32'), box(8, 25, 32, 13, 4, '#222428'), text(day, 33.2, 24, light(62), { 'font-family': 'ui-rounded, system-ui, sans-serif' }), h('path', { d: 'M5 24.500h38', stroke: '#17181b', 'stroke-width': 0.9, opacity: 0.75 }), box(4, 21.500, 3, 6, 1.5, '#5b5e66'), box(41, 21.500, 3, 6, 1.5, '#5b5e66')],
    tile: () => [h('defs', {}, gradient('tile', light(72), dark(88))), box(5, 5, 38, 38, 12, 'url(#vellum-tile)'), h('path', { d: 'M8 20C8 12 12 8 20 8h8c6 0 10 2 11.500 7C30 13 17 14 8 20z', fill: 'rgb(255 255 255 / 0.22)' }), text(word({ weekday: 'short' }), 17, 7.5, ON, { 'letter-spacing': 1, opacity: 0.85 }), text(day, 35, 19, ON, { 'font-family': 'ui-rounded, system-ui, sans-serif' })],
    ring: () => [h('circle', { cx: 24, cy: 24, r: 18, fill: PAPER, stroke: light(28), 'stroke-width': 5 }), h('circle', { cx: 24, cy: 24, r: 18, fill: 'none', stroke: MAIN, 'stroke-width': 5, 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': `${((day / days) * 100).toFixed(1)} 100`, transform: 'rotate(-90 24 24)' }), text(day, 30, 16.5, INK)],
    blossom: () => [...Array.from({ length: 8 }, (_, i) => h('ellipse', { cx: 24, cy: 11, rx: 7.2, ry: 9.5, fill: i % 2 ? light(62) : light(82), transform: `rotate(${i * 45} 24 24)` })), h('circle', { cx: 24, cy: 24, r: 11.5, fill: '#fff6d8', stroke: '#f2cf6b', 'stroke-width': 1.5 }), text(day, 29, 14, '#6b4a1c')],
    sunset: () => [h('defs', {}, gradient('sky', '#5b3f8c', '#ff9a5a'), h('clipPath', { id: 'vellum-frame' }, box(5, 5, 38, 38, 12, '#000'))), h('g', { 'clip-path': 'url(#vellum-frame)' }, box(5, 5, 38, 38, 0, 'url(#vellum-sky)'), h('circle', { cx: 24, cy: 26, r: 12.5, fill: '#ffe2a0' }), h('path', { d: 'M5 34c7-6 12-5 18-1s13 1 20-4v16H5z', fill: '#a8456b' }), h('path', { d: 'M5 39c9-4 17-3 24 0s10 0 14-2v8H5z', fill: '#5a2a58' })), text(day, 30, 15.5, '#6b2f4a')],
    badge: () => [h('path', { d: wavy(6, 22, 13.5, false), fill: MAIN, stroke: dark(62), 'stroke-width': 1.6, 'stroke-linejoin': 'round' }), ...Array.from({ length: 6 }, (_, i) => h('circle', { cx: 24, cy: 3.400, r: 2.4, fill: MAIN, stroke: dark(62), 'stroke-width': 1.2, transform: `rotate(${i * 60} 24 24)` })), h('circle', { cx: 24, cy: 24, r: 11.5, fill: light(70), stroke: dark(62), 'stroke-width': 1.2 }), text(day, 29.300, 14.5, '#3a2410', { 'font-family': SERIF })],
    hat: () => [h('g', { transform: 'translate(0 4)' }, ...page('')), text(day, 40, 17, INK), h('path', { d: 'M14 13C13 4 17 2 20 4c2 1.500 6 1.500 8 0 3-2 7 0 6 9z', fill: '#8a552f', stroke: '#3a2010', 'stroke-width': 1.4 }), h('path', { d: 'M3 11c8 7 34 7 42 0-3 8-10 9.500-21 9.500S6 19 3 11z', fill: '#7a4a2c', stroke: '#3a2010', 'stroke-width': 1.4, 'stroke-linejoin': 'round' })],
  };
  return h('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' }, ...designs[id]());
}
