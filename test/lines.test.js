const test = require('node:test');
const assert = require('node:assert');
const { BEATS, VOICES, CRIES, Lines } = require('../lines.js');

const everyLine = (voice) => [...Object.values(voice.scenes).flat(2), ...Object.values(voice.lines).flat()];

test('every mood has a full script for every move', () => {
  for (const [id, voice] of Object.entries(VOICES)) {
    assert.deepEqual(Object.keys(voice.scenes).sort(), Object.keys(BEATS).sort(), id);
    for (const [move, scripts] of Object.entries(voice.scenes)) for (const s of scripts) assert.equal(s.length, BEATS[move].length, `${id} ${move}: ${s[0]}`);
  }
});

test('lines fit in the bubble and suggestive moods never name an event', () => {
  for (const [id, voice] of Object.entries(VOICES)) for (const line of everyLine(voice)) {
    assert.ok(line.length <= 44, `${id}: ${line}`);
    if (voice.hearts) assert.ok(!line.includes('{task}'), `${id}: ${line}`);
  }
});

test('one performance keeps one voice and one script, and the next one differs', () => {
  for (let i = 0; i < 40; i++) {
    const scene = Lines.open('mix'), said = BEATS.drive.map((b) => scene.line(`drive.${b}`, { task: '{task}' }));
    assert.ok(scene.voice.scenes.drive.some((s) => s.every((l, k) => l === said[k])));
  }
  assert.notEqual(Lines.open('classic').line('whip.start'), Lines.open('classic').line('whip.start'));
});

test('names and numbers are filled in', () => {
  const win = (n) => Lines.open('assertive').line('battle.win', { n });
  assert.equal(win(1), '1 hit. Acceptable.'); assert.equal(win(3), '3 hits. Acceptable.');
  assert.equal(Lines.open('classic').line('soon', { task: 'Pay $& now', n: 5 }), 'Pay $& now in 5 min. Boots on!');
});

test('spicy moods turn into the cowboy when he speaks up on his own', () => {
  for (const mood of ['thirsty', 'shameless', 'unknown']) assert.equal(Lines.open(mood, true).voice, VOICES.classic);
  assert.equal(Lines.open('angry', true).voice, VOICES.angry);
});

test('the event answers in every move where it gets hurt', () => {
  for (const [move, cries] of Object.entries(CRIES)) { assert.ok(BEATS[move] || ['sworn', 'refused'].includes(move), move); for (const line of Object.values(cries).flat()) assert.ok(line.length <= 44, line); }
  assert.ok(CRIES.whip.event.includes(Lines.cry('whip', 'event'))); assert.notEqual(Lines.cry('whip', 'grump'), Lines.cry('whip', 'grump')); assert.equal(Lines.cry('sword', 'event'), null);
});
