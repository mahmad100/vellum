const test = require('node:test');
const assert = require('node:assert');
const { HUMORS, BANTER, Banter } = require('../banter.js');
const { SOUNDS } = require('../sounds.js'), { DEFAULTS } = require('../themes.js');
const read = (f) => require('node:fs').readFileSync(`${__dirname}/../${f}`, 'utf8'), source = read('cowork.js') + read('antics.js'), icons = read('icons.js');
const kinds = HUMORS.map(([id]) => id).filter((id) => id !== 'mix');

test('every moment has lines in every humor, and they fit in the bubble', () => {
  for (const [key, all] of Object.entries(BANTER)) { assert.deepEqual(Object.keys(all), kinds, key); for (const line of Object.values(all).flat()) for (const part of line.split('|')) assert.ok(part.length <= 44, `${key}: ${part}`); }
});
test('every line he asks for exists, and every line is used', () => {
  const asked = [...source.matchAll(/(?:remark|Banter\.line)\('(\w+)'/g)].map((m) => m[1]);
  for (const key of asked) assert.ok(BANTER[key], key); assert.deepEqual(Object.keys(BANTER).filter((k) => !source.includes(`'${k}'`)), []);
});
test('he goes through all his lines before he repeats one', () => {
  const pool = BANTER.type.brat, said = pool.map(() => Banter.line('type', 'brat')); assert.equal(new Set(said).size, pool.length); assert.notEqual(Banter.line('type', 'brat'), said.at(-1));
  const any = Banter.line('time', 'mix', { n: '{n}' }); assert.ok(Object.values(BANTER.time).flat().includes(any), any);
});
test('names and minutes are filled in', () => {
  assert.equal(Banter.line('time', 'brat', { n: 1 }), '1 minute left! That’s FOREVER!'); assert.ok(!Banter.line('kill', 'dramatic', { task: 'Pay $& now' }).includes('{'));
  assert.ok(Banter.line('named', 'brat', { me: 'Sam' }).startsWith('Sam! Sam!'));
  for (let i = 0; i < 5; i++) { assert.ok(!Banter.line('mock', 'brat', { me: 'Sam' }).includes('{')); assert.ok(!Banter.line('mock', 'dramatic').includes('{')); }
});
test('every habit has a move and an icon, every sound exists, and the settings are valid', () => {
  for (const [, id, sign] of source.match(/const HABITS = \[([\s\S]*?)\n  \];/)[1].matchAll(/\['(\w+)', '[^']+', '(\w+)'\]/g)) { if (id !== 'any') assert.match(source, new RegExp(`async (function )?${id}\\(\\)`)); assert.match(icons, new RegExp(`^  ${sign}: `, 'm')); }
  for (const [, name] of source.matchAll(/sfx\('(\w+)'/g)) assert.ok(SOUNDS[name], name); for (const [, name] of source.matchAll(/'(key[A-Z]\w+)'/g)) assert.ok(SOUNDS[name] || name === 'keyboard', name);
  assert.ok(HUMORS.some(([id]) => id === DEFAULTS.cowork.humor) && DEFAULTS.cowork.level >= 1 && DEFAULTS.cowork.level <= 4);
});
test('every script in the extension can be read by the browser', () => {
  const { content_scripts: parts } = JSON.parse(read('manifest.json')); for (const file of new Set(parts.flatMap((p) => p.js))) assert.doesNotThrow(() => new (require('node:vm').Script)(read(file), { filename: file }), file);
});
test('both of his voices have a recording of everything he says out loud', (t) => {
  const { CLIPS } = require('../voices/clips.js'), { SILENT } = require('../banter.js'), { Voice } = require('../voice.js'), silent = [];
  for (const who of ['button', 'mouse']) for (const [key, all] of Object.entries(BANTER)) if (!SILENT.has(key)) for (const line of Object.values(all).flat()) for (const part of line.split('|')) if (!CLIPS.has(Voice.idOf(who, part))) silent.push(`${who}: ${part}`);
  assert.deepEqual(silent, []);
});
test('a recording is found by the line as it was written, before your name went in', () => {
  const said = Banter.line('poke', 'brat', { me: 'Sam' }), line = Banter.written(said); assert.ok(BANTER.poke.brat.includes(line), line); assert.ok(!said.includes('{'));
  const [first] = Banter.line('phone', 'sarcastic', { me: 'Sam' }).split('|'); assert.ok(BANTER.phone.sarcastic.some((l) => l.split('|')[0] === Banter.written(first)));
});
test('a | in a title or a name does not cut his line in two', () => {
  for (const [key, all] of Object.entries(BANTER)) for (const line of all.brat) { const said = Banter.line(key, 'brat', { task: 'Team | Sync', me: 'Sam|x', n: 5 }); assert.ok(!said.includes('Team |') && !said.includes('Sam|'), `${line}: ${said}`); }
});
