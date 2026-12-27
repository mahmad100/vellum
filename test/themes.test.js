// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const { THEMES, CLUTTER, DEFAULTS, upNext, lineUp, duration, inTimeRange, matchedWord, pickTheme } = require('../themes.js');
const at = (h, m = 0) => h * 60 + m;
const pick = (now, events = [], changes = {}) => pickTheme({ ...DEFAULTS, ...changes }, now, events).theme;

test('words match whole words in any case', () => {
  assert.equal(matchedWord('python Mock Exam', 'Python'), 'Python');
  assert.equal(matchedWord('Draft report', 'FT'), undefined);
  assert.equal(matchedWord('Anything', ' , '), undefined);
  assert.equal(matchedWord('Learn C++ (basics)', 'c++'), 'c++');
});
test('time ranges can pass midnight', () => {
  assert.ok(inTimeRange(at(23), '21:00', '02:00'));
  assert.ok(inTimeRange(at(1), '21:00', '02:00'));
  assert.ok(!inTimeRange(at(2), '21:00', '02:00'));
  assert.ok(!inTimeRange(at(12), '21:00', '02:00'));
});
test('only an event happening now counts', () => {
  const coding = [{ title: 'Python', start: at(13), end: at(17) }];
  assert.equal(pick(at(13), coding), 'python');
  assert.equal(pick(at(17), coding), 'vellum');
});
test('the first matching rule wins', () => {
  const late = [{ title: 'Python', start: at(21), end: at(24) }];
  assert.equal(pick(at(22), late), 'python');
  assert.equal(pick(at(22), late, { rules: [...DEFAULTS.rules].reverse() }), 'outlaw');
});
test('manual choice ignores rules, and unknown themes fall back', () => {
  assert.equal(pick(at(22), [], { auto: false, theme: 'python' }), 'python');
  assert.equal(pick(at(12), [], { fallback: 'gone' }), 'vellum');
});
test('every rule points at a real theme with styles', () => {
  const css = require('node:fs').readFileSync(`${__dirname}/../themes.css`, 'utf8');
  for (const r of DEFAULTS.rules) assert.ok(THEMES.some((t) => t.id === r.theme));
  for (const t of THEMES.slice(1)) assert.ok(css.includes(`[data-vellum-theme="${t.id}"]`), t.id);
});
test('up next picks the newest current event and the soonest later one', () => {
  const long = { title: 'Long', start: at(19), end: at(24) };
  const short = { title: 'Short', start: at(20), end: at(22) };
  const later = { title: 'Later', start: at(22), end: at(24) };
  assert.deepEqual(upNext(at(20, 5), [later, long, short]), { current: short, next: later });
  assert.deepEqual(upNext(at(9), []), { current: null, next: null });
  assert.deepEqual([duration(5), duration(60), duration(115), duration(0)], ['5m', '1h', '1h 55m', '0m']);
});
test('with nothing on, the Foreman goes to the next event, not the last one', () => {
  const [lunch, study, gym, late] = [[12, 13], [13, 17], [17, 18], [22, 24]].map(([s, e], i) => ({ title: `${i}`, start: at(s), end: at(e) }));
  assert.deepEqual(lineUp(at(10), [late, gym, study, lunch]), [lunch, study, gym, late]);
  assert.deepEqual(lineUp(at(14), [late, gym, study, lunch]), [study, gym, late]);
  assert.deepEqual(lineUp(at(24), [lunch, late]), []);
});
test('every declutter option has a style', () => {
  const css = require('node:fs').readFileSync(`${__dirname}/../theme.css`, 'utf8');
  for (const c of CLUTTER) assert.ok(css.includes(`[data-vellum-hide~="${c.id}"]`), c.id);
});

test('the sound switch silences everything, and effects and actors can be muted apart', () => {
  const { loudness, DEFAULTS } = require('../themes.js'), of = (more) => loudness({ ...DEFAULTS, ...more });
  assert.deepEqual(of({ volume: 40 }), { effects: 40, actors: 40 }); assert.deepEqual(of({ volume: 40, voiceVolume: 0 }), { effects: 40, actors: 0 });
  assert.deepEqual(of({ effects: false, voiceVolume: 80 }), { effects: 0, actors: 80 }); assert.deepEqual(of({ actors: false }), { effects: 50, actors: 0 });
  assert.deepEqual(of({ sound: false, volume: 100, voiceVolume: 100 }), { effects: 0, actors: 0 });
});
