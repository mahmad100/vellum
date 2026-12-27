const test = require('node:test');
const assert = require('node:assert');
const { Voice } = require('../voice.js');

test('shouting is read as words and event names keep their capitals', () => {
  assert.equal(Voice.spoken('MOVE, NASA! MOVE!', 'NASA'), 'move, NASA! move!');
  assert.equal(Voice.spoken('…I’M FINE!'), "i'm fine!");
});
test('mouths open on vowels, close on m, b and p, and stop at the end', () => {
  assert.equal(Voice.shape('ma', 0), 0); assert.equal(Voice.shape('ma', 1), 1 * 1); assert.equal(Voice.shape('ma', 5), 0);
});
test('every phrase gets its own delivery', () => {
  const [ask, trail, shout] = Voice.perform('Really? Well… GET OUT!', '', 'stern'), calm = Voice.perform('Fine.', '', 'stern')[0];
  assert.ok(ask.pitch > calm.pitch && trail.rate < calm.rate && shout.pitch > ask.pitch && shout.loud > calm.loud);
  assert.equal(shout.words, 'get out!'); assert.equal(Voice.perform('NASA is here.', 'NASA', 'stern')[0].loud, 1);
  assert.equal(Voice.perform('No.', '', 'furious', true).length, 2); assert.deepEqual(Voice.perform('…', '', 'tired'), []);
});
test('an AI line is the same every time, and a high voice is not a fast one', () => {
  const how = { name: 'NASA', feel: 'furious' }, a = Voice.plan('MOVE, NASA!', 'event', how);
  assert.deepEqual(a, Voice.plan('MOVE, NASA!', 'event', how)); assert.match(a.text, /ove, NASA!$/); assert.ok(a.pitch > 1 && a.pitch < 1.25 && a.speed <= 1.25);
  assert.ok(Voice.plan('Fine, then.', 'foreman', { feel: 'tired' }).pitch < Voice.plan('Fine, then.', 'foreman', { feel: 'scared' }).pitch);
});
test('without voices a line still moves the mouth', () => {
  const mouth = Voice.say('aaaaaaaaaa'); assert.equal(mouth.voiced, false); assert.ok(mouth() > 0.9); assert.equal(Voice.busy, false);
});

test('every line has a recording by whoever says it', { skip: !require('node:fs').existsSync(`${__dirname}/../voices/clips.js`) }, () => {
  const { VOICES, BEATS, YELLS, CRIES, HURT } = require('../lines.js'), { CLIPS } = require('../voices/clips.js'), source = require('node:fs').readFileSync(`${__dirname}/../buddy.js`, 'utf8');
  const others = [...source.match(/const OTHERS = \{(.*)\};/)[1].matchAll(/(\w+): \['(\w+)'/g)].reduce((all, [, beat, who]) => ({ ...all, [beat]: who }), {}), silent = [];
  const check = (who, line) => { if (!CLIPS.has(Voice.idOf(who, line))) silent.push(`${who}: ${line}`); };
  for (const v of Object.values(VOICES)) {
    const event = v.partner ?? 'event';
    for (const [move, scripts] of Object.entries(v.scenes)) for (const script of scripts) script.forEach((line, i) => { const who = others[BEATS[move][i]] ?? 'foreman'; check(who === 'event' ? event : who, line); });
    for (const line of Object.values(v.lines).flat()) check('foreman', line);
    for (const line of [...Object.values(CRIES).flatMap((c) => c[event] ?? []), ...(event === 'diva' ? [] : HURT.flatMap(([, lines]) => lines))]) check(event, line);
  }
  for (const line of Object.values(YELLS)) check('event', line);
  assert.deepEqual(silent, []);
});
