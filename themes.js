// Theme list, default settings and the rule that picks a theme. Shared by the page and the popup.
// Colors and fonts for each theme live in themes.css under the same id.
const THEMES = [
  { id: 'vellum',     name: 'Vellum',     blurb: 'Calm paper',        swatch: ['#f1ebde', '#fbf7ee', '#2f2a23', '#8c4a32'] },
  { id: 'notebook',   name: 'Notebook',   blurb: 'Blue ink',          swatch: ['#7a4a2c', '#fbf8ef', '#1f3a68', '#b3352b'] },
  { id: 'outlaw',     name: 'Outlaw',     blurb: 'My favorite',       swatch: ['#b3141a', '#1c100d', '#ede3d1', '#ffb347'], credit: 'Inspired by Red Dead Redemption 2 by Rockstar Games, my favorite game ever. The wallpaper is their artwork.' },
  { id: 'gta',        name: 'GTA 6',      blurb: 'Neon beach',        swatch: ['#ff5c8a', '#1f1035', '#fbeaf4', '#ff8ac0'], credit: 'Inspired by Grand Theft Auto VI by Rockstar Games. The sunset is drawn for Vellum.' },
  { id: 'claude',     name: 'Claude',     blurb: 'Warm ivory',        swatch: ['#ece9de', '#ffffff', '#1f1e1c', '#a5482a'], credit: 'Inspired by Claude by Anthropic.' },
  { id: 'python',     name: 'Python',     blurb: 'Code editor',       swatch: ['#161b26', '#1e2430', '#d7deea', '#ffd43b'] },
  { id: 'jupyter',    name: 'Jupyter',    blurb: 'Lab notes',         swatch: ['#eeeeee', '#ffffff', '#212121', '#c4500c'] },
  { id: 'terminal',   name: 'Terminal',   blurb: 'Trading desk',      swatch: ['#000000', '#0b0b0b', '#e8e2d4', '#ff9f1c'] },
  { id: 'broadsheet', name: 'Broadsheet', blurb: 'Newspaper',         swatch: ['#f6e3d3', '#fff1e5', '#33302e', '#990f3d'] },
];

// Things the declutter switch can hide. The selectors are in theme.css under the same ids.
const CLUTTER = [
  { id: 'rail', name: 'App rail on the right' },
  { id: 'upgrade', name: 'Upgrade button' },
  { id: 'people', name: 'Search for people' },
  { id: 'booking', name: 'Booking pages' },
  { id: 'footer', name: 'Terms and privacy links' },
  { id: 'logo', name: 'Calendar logo' },
  { id: 'help', name: 'Help button' },
  { id: 'tasks', name: 'Calendar / Tasks switch' },
  { id: 'weeks', name: 'Week numbers' },
  { id: 'month', name: 'Mini month' },
  { id: 'others', name: 'Other calendars list' },
];

const DEFAULTS = {
  enabled: true,
  declutter: true,
  hidden: ['rail', 'upgrade', 'people', 'booking', 'footer'],
  upNext: true,        // what's on now and next, in the header
  spotlight: false,    // dim every day but today
  animate: true,
  logo: 'theme',       // calendar icon; the designs are in logo.js
  logoColor: '',
  logoText: '',        // the writing beside the icon, and how it looks
  nameDaily: false,    // a new cheeky one from NAMES (logopicker.js) every day
  nameFont: '',
  nameColor: '',
  nameSize: 22,
  nameBold: false,
  nameItalic: false,
  nameEffect: 'none',  // 'none', 'glow', 'neon', 'gold', 'outline', 'shadow' or 'wiggle'
  buddy: true,         // the Foreman
  buddyReacts: true,   // he acts on his own when events start or are coming up
  look: 'toon',        // the Foreman himself: 'toon' or 'stick'
  mood: 'classic',     // how the Foreman talks; the lines are in lines.js
  sound: true,         // the switch for everything: false is not a sound from Vellum
  effects: true,       // sound effects, only for moves you start yourself; `volume` is how loud
  actors: true,        // everyone's voice, mumbling too
  voiceVolume: null,   // how loud the actors are; null is as loud as the effects
  voice: 'acted',      // how lines are said after you start a move: 'acted' (recordings), 'live' (AI), 'mac' or 'off' (they mumble)
  volume: 50,
  opening: 'sound',    // a random scene when the calendar opens: 'sound', 'silent' or 'off'
  cowork: { level: 2, humor: 'sarcastic', keys: 'clack', wild: false, often: 0, mess: false, name: '', spot: null, beyond: 'off', voice: 'button' }, // how annoying he is while he keeps you company (cowork.js)
  buddyHome: { x: 0.065, y: 0.97 }, // share of the window's width and height
  auto: true,
  theme: 'vellum',     // used when auto is off
  fallback: 'vellum',  // used when auto is on and no rule matches
  nowStyle: 'glow',    // current-time line: glow, highlighter, comet, dotted, dashed, solid, fade, none
  nowWidth: 2,
  nowColor: '',        // '' follows the theme
  nowMarker: 'time',   // time, dot, none
  edgeStyle: 'solid',  // left edge of events: solid, dashed, dotted, double, fade
  edgeWidth: 3,        // 0 hides it
  edgeColor: '',       // '' follows the event's own color
  rules: [             // first match wins
    { type: 'words', words: 'CFA', theme: 'notebook' },
    { type: 'words', words: 'python, coding, chrome extension, spotter', theme: 'python' },
    { type: 'words', words: 'jupyter, pandas, sql, data', theme: 'jupyter' },
    { type: 'words', words: 'finance, trading, stocks, portfolio, valuation', theme: 'terminal' },
    { type: 'words', words: 'WSJ, FT, NYT, news', theme: 'broadsheet' },
    { type: 'time', from: '21:00', to: '02:00', theme: 'outlaw' },
  ],
};

// How loud the effects and the actors are right now, from 0 to 100. Everything that makes a sound asks this.
const loudness = (s) => ({ effects: s.sound && s.effects ? s.volume : 0, actors: s.sound && s.actors ? s.voiceVolume ?? s.volume : 0 });

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
};

function inTimeRange(now, from, to) {
  const a = toMinutes(from), b = toMinutes(to);
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  return a < b ? now >= a && now < b : now >= a || now < b; // second form runs past midnight
}

// Whole words only, so "FT" doesn't match "Draft".
function matchedWord(title, words) {
  return words.split(',').map((w) => w.trim()).filter(Boolean).find((word) => {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').test(title);
  });
}

// now: minutes since midnight. events: [{ title, start, end }] for today, in minutes.
function pickTheme(settings, now, events) {
  const valid = (id) => (THEMES.some((t) => t.id === id) ? id : 'vellum');
  if (!settings.auto) return { theme: valid(settings.theme), reason: 'Picked by you' };
  const current = events.filter((e) => now >= e.start && now < e.end);
  for (const rule of settings.rules) {
    if (rule.type === 'time' && inTimeRange(now, rule.from, rule.to)) {
      return { theme: valid(rule.theme), reason: `Between ${rule.from} and ${rule.to}` };
    }
    if (rule.type === 'words') {
      const word = current.map((e) => matchedWord(e.title, rule.words)).find(Boolean);
      if (word) return { theme: valid(rule.theme), reason: `“${word}” is on your calendar now` };
    }
  }
  return { theme: valid(settings.fallback), reason: 'No rule matches right now' };
}

// What's happening now and what comes after it. With overlaps, the event that started last wins.
function upNext(now, events) {
  const named = events.filter((e) => e.title.trim());
  const [current = null] = named.filter((e) => now >= e.start && now < e.end).sort((a, b) => b.start - a.start || a.end - b.end);
  const [next = null] = named.filter((e) => e.start > now).sort((a, b) => a.start - b.start);
  return { current, next };
}

// The order the Foreman goes through today: what's on now, then everything still to come, soonest first.
function lineUp(now, events) {
  const { current } = upNext(now, events), later = events.filter((e) => e.title.trim() && e.start > now).sort((a, b) => a.start - b.start);
  return current ? [current, ...later] : later;
}

function duration(minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h && `${h}h`, (m || !h) && `${m}m`].filter(Boolean).join(' ');
}

if (typeof module !== 'undefined') module.exports = { THEMES, CLUTTER, DEFAULTS, loudness, upNext, lineUp, duration, inTimeRange, matchedWord, pickTheme };
