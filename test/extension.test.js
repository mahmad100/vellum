const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), vm = require('node:vm');
const file = (f) => `${__dirname}/../${f}`, read = (f) => fs.readFileSync(file(f), 'utf8');
const manifest = JSON.parse(read('manifest.json')), scripts = manifest.content_scripts[0].js;

// Loads the content scripts the way Chrome does: in order, in one shared scope. Anything they touch in the page is a stand-in.
function page() {
  const anything = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : anything()), apply: () => anything(), construct: () => anything(), set: () => true });
  const storage = { get: async () => ({}), set: async () => {}, remove: async () => {} };
  const world = { console, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, requestAnimationFrame: () => 0, performance, addEventListener() {}, removeEventListener() {}, innerWidth: 1300, innerHeight: 880, document: anything(), navigator: {}, location: { protocol: 'https:' }, matchMedia: () => ({ matches: false, addEventListener() {} }), MutationObserver: class { observe() {} disconnect() {} }, ResizeObserver: class { observe() {} disconnect() {} }, Path2D: class { addPath() {} }, DOMMatrix: class { translate() { return this; } rotate() { return this; } scale() { return this; } }, CSS: { escape: String }, chrome: { runtime: { id: 'x', getURL: String, sendMessage: async () => ({}), onMessage: { addListener() {} } }, storage: { sync: storage, local: storage, onChanged: { addListener() {} } } } };
  world.window = world.globalThis = world; vm.createContext(world); for (const f of scripts) vm.runInContext(read(f), world, { filename: f });
  return (code) => vm.runInContext(code, world);
}
const run = page();

test('all content scripts load in order and find each other', () => {
  for (const name of ['Sfx', 'Voice', 'Draw', 'Toon', 'World', 'Marks', 'Battle', 'Banter', 'Antics', 'Away', 'Cowork', 'Buddy', 'SoundPanel', 'Panel']) assert.equal(run(`typeof ${name}`) === 'undefined', false, name);
});
test('every file the manifest names exists', () => {
  const { content_scripts: [{ css, js }], background, action, icons, web_accessible_resources: open } = manifest;
  for (const f of [...css, ...js, background.service_worker, action.default_popup, ...Object.values(action.default_icon), ...Object.values(icons), ...open.flatMap((r) => r.resources)]) assert.ok(fs.existsSync(file(f)), f);
});
test('the version is the same everywhere', () => {
  assert.equal(JSON.parse(read('package.json')).version, manifest.version); assert.ok(read('CHANGELOG.md').match(/^## (\S+)/m)[1] === manifest.version);
});
test('every habit in his menu is one he can do', () => {
  const can = run('Cowork.habits'), shown = run('Cowork.HABITS'); for (const [id] of shown) if (id !== 'any') assert.ok(can.includes(id), id);
  for (const id of can) if (id !== 'kill') assert.ok(shown.some(([k]) => k === id), id); assert.ok(read('README.md').includes(`${shown.length - 1} habits`), 'README');
});
test('every sound that any file asks for exists', () => {
  const sounds = run('SOUNDS'); for (const f of scripts) for (const [, name] of read(f).matchAll(/(?:sfx|once|loud)\('(\w+)'/g)) assert.ok(sounds[name], `${f}: ${name}`);
});

// ---------- Which keys Cowork takes ----------
const at = (tag, more = {}) => ({ type: '', isContentEditable: false, ...more, closest: (list) => (list.split(',').some((s) => { const [, name, role, start] = s.trim().match(/^(\w+)$|^\[role="(\w+)"\]$|^\[role\^="(\w+)"\]$/) ?? []; return name ? name === tag : role ? role === more.role : Boolean(start && more.role?.startsWith(start)); }) ? {} : null) });
const verdict = run('Cowork.verdict'), key = (k, target, more = {}) => verdict({ key: k, target, ...more });
test('letters and Backspace never reach Google as shortcuts', () => {
  for (const target of [at('div'), at('div', { role: 'gridcell' }), at('div', { role: 'button' }), at('input', { type: 'checkbox' })]) for (const k of ['e', 'Backspace', 'Delete']) assert.equal(key(k, target), 'take', `${k} on ${target.role ?? target.type}`);
});
test('what you write is left alone, and he copies it', () => {
  for (const target of [at('input', { type: 'text' }), at('input', { type: 'search' }), at('textarea'), at('div', { isContentEditable: true })]) for (const k of ['e', 'Enter', ' ', 'Backspace']) assert.equal(key(k, target), 'copy');
});
test('buttons, menus and checkboxes still work, and passwords and shortcuts are none of his business', () => {
  for (const role of ['button', 'menuitem', 'menuitemradio', 'option', 'checkbox', 'tab']) for (const k of ['Enter', ' ']) assert.equal(key(k, at('div', { role })), 'leave', role);
  assert.equal(key(' ', at('input', { type: 'checkbox' })), 'leave'); assert.equal(key('a', at('input', { type: 'password' })), 'leave');
  for (const more of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }, { isComposing: true }]) assert.equal(key('a', at('div'), more), 'leave'); for (const k of ['Escape', 'Tab', 'ArrowDown', 'F5']) assert.equal(key(k, at('div')), 'leave');
});

test('a line mumbled before your first click keeps its words in the tab', () => {
  run(`navigator.userActivation = { hasBeenActive: false }; globalThis.passed = []; chrome.runtime.sendMessage = async (m) => { passed.push(JSON.stringify(m)); return {}; }; Sfx.set(50, 50); Sfx.play('mumble', 'Secret meeting: DONE!')`);
  assert.equal(run('passed.length'), 1); assert.ok(!/secret|meeting/i.test(run('passed[0]')));
});

// ---------- Beyond the calendar ----------
test('a place on another screen becomes a place in the page', () => {
  const at = (...a) => JSON.parse(run(`JSON.stringify(Away.inPage(${a.map((x) => JSON.stringify(x)).join(', ')}))`));
  assert.deepEqual(at([110, 187], [100, 50], [0, 87], 1), [10, 50]); assert.deepEqual(at([-500, 137], [100, 50], [0, 87], 1), [-600, 0]); // a screen to the left
  assert.deepEqual(at([300, 337], [100, 50], [0, 87], 2), [100, 100]); // zoomed in
});
test('noticing what happens outside the calendar is off until you choose it, and needs no broad permission', () => {
  assert.equal(run('DEFAULTS.cowork.beyond'), 'off');
  assert.deepEqual(manifest.permissions, ['storage', 'offscreen', 'nativeMessaging']); assert.equal(manifest.host_permissions, undefined);
});
test('the helper only counts keys, and everyone calls it by the same name', () => {
  const helper = read('helper/vellum-helper.swift').replace(/\/\/.*/g, ''); assert.ok(helper.includes('counterForEventType')); assert.doesNotMatch(helper, /tapCreate|addGlobalMonitor|keycode|IOHID|URLSession|FileManager/i);
  for (const f of ['background.js', 'helper/install.command', 'helper/uninstall.command']) assert.ok(read(f).includes('com.vellum.helper'), f);
  for (const f of ['helper/install.command', 'helper/uninstall.command']) assert.ok(fs.statSync(file(f)).mode & 0o100, `${f} can be opened`);
});
test('every recording on the list is there, and nothing else is', () => {
  const { CLIPS } = require('../voices/clips.js'), files = new Set(fs.readdirSync(file('voices')).filter((f) => f.endsWith('.m4a')).map((f) => f.slice(0, -4)));
  assert.deepEqual([...CLIPS].filter((id) => !files.has(id)), [], 'no file'); assert.deepEqual([...files].filter((id) => !CLIPS.has(id)), [], 'not on the list');
});
test('the sound controls change what they say, and nothing else', () => {
  const make = () => ({ children: [], append(...c) { this.children.push(...c); }, replaceChildren() {}, setAttribute() {}, blur() { this.onblur?.(); }, classList: { toggle() {} } }), timers = [];
  const world = vm.createContext({ document: { createElement: make }, icon: () => '', setTimeout: (f) => timers.push(f), clearTimeout() {} }); vm.runInContext(read('soundpanel.js'), world);
  const settings = { sound: true, effects: true, actors: true, volume: 50, voiceVolume: null }, saved = []; const { loudness } = require('../themes.js');
  const panel = vm.runInContext('SoundPanel', world).build({ get: () => settings, change: (c, final) => { Object.assign(settings, c); if (final) saved.push({ ...c }); }, sample() {} }), [all, effects, actors] = panel.children, slide = (row, to) => { const s = row.children[2]; s.value = to; s.oninput(); s.onchange(); };
  all.onclick(); assert.deepEqual(loudness(settings), { effects: 0, actors: 0 }); all.onclick(); assert.deepEqual(loudness(settings), { effects: 50, actors: 50 });
  effects.children[2].onpointerdown(); slide(effects, 0); assert.deepEqual(loudness(settings), { effects: 0, actors: 50 }); assert.equal(saved.at(-1).voiceVolume, 50); // the actors stay as loud as they were
  actors.children[0].onclick(); assert.equal(loudness(settings).actors, 0); actors.children[0].onclick(); assert.equal(loudness(settings).actors, 50);
  const before = saved.length; effects.children[2].onkeydown(); for (const v of [5, 10, 15]) slide(effects, v); assert.equal(saved.length, before); timers.at(-1)(); assert.equal(saved.length, before + 1); assert.equal(settings.volume, 15); // arrow keys: saved once, when you pause
});
test('the toolbar button opens the settings on the calendar', () => {
  const [, name] = read('background.js').match(/tabs\.sendMessage\(tab\.id, '([\w-]+)'\)/); assert.ok(read('content.js').includes(`message === '${name}'`)); assert.match(read('panel.js'), /popup\.html/);
});
test('a key without a name is left alone', () => { assert.equal(verdict({ target: null }), 'leave'); });
test('the baby has his own voice, whatever the Foreman’s is, unless the actors are muted', () => {
  const heard = () => run(`Voice.recorded(BANTER.poke.brat[0].split('|')[0], 'button')`), foreman = () => run(`Voice.recorded('Now it’s awake.', 'foreman')`); run('globalThis.speechSynthesis = { getVoices: () => [], cancel() {} }');
  for (const kind of ['acted', 'live', 'mac', 'off']) { run(`Voice.set('${kind}', 50)`); assert.equal(heard(), true, kind); assert.equal(foreman(), kind === 'acted', kind); run(`Voice.set('${kind}', 0)`); assert.equal(heard(), false, kind); }
});
