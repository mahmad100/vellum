const test = require('node:test');
const assert = require('node:assert');
const { SOUNDS } = require('../sounds.js');
const source = require('node:fs').readFileSync(`${__dirname}/../buddy.js`, 'utf8'), draw = require('node:fs').readFileSync(`${__dirname}/../draw.js`, 'utf8');

// Stands in for the browser's audio: complains about anything a real one would refuse.
function fakeAudio() {
  let nodes = 0; const ok = (...n) => n.forEach((v) => assert.ok(Number.isFinite(v), `not a number: ${v}`));
  const param = () => ({ value: 0, setValueAtTime: ok, linearRampToValueAtTime: ok, setTargetAtTime: ok, exponentialRampToValueAtTime(v, t) { ok(v, t); assert.ok(v > 0, `ramp to ${v}`); } });
  const node = () => { nodes++; return { gain: param(), frequency: param(), Q: param(), connect: (to) => to, start: ok, stop: ok }; };
  return { c: { sampleRate: 8000, createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createBuffer: (_, size) => ({ getChannelData: () => new Float32Array(size) }) }, count: () => nodes };
}
test('every sound can be played, at any pitch or strength', () => {
  for (const [name, play] of Object.entries(SOUNDS)) for (const x of [undefined, 0.05, 0.55, 1.15]) { const { c, count } = fakeAudio(); play(c, {}, 1, name === 'mumble' ? 'hello there' : x); assert.ok(count() > 0, name); }
});
test('every sound that is asked for exists, and every feeling has one', () => {
  for (const [, name] of source.matchAll(/(?:sfx|once)\('(\w+)'/g)) assert.ok(SOUNDS[name], name);
  const noises = Object.fromEntries([...source.match(/const NOISES = \{(.*)\};/)[1].matchAll(/(\w+): \['(\w+)'/g)].map((m) => [m[1], m[2]]));
  const feelings = [...draw.match(/const MOODS_OF_EVENT = \{([\s\S]*?)\n  \};/)[1].matchAll(/(\w+): \{/g)].map((m) => m[1]);
  assert.ok(feelings.length >= 11); for (const f of feelings) assert.ok(SOUNDS[noises[f]], `${f} is silent`);
});
