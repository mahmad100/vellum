const $ = (id) => document.getElementById(id);
let settings;

const save = (changes) => {
  Object.assign(settings, changes);
  return chrome.storage.sync.set(changes).then(() => setTimeout(showStatus, 150), () => { $('status').textContent = 'Not saved: too many changes at once. Try again in a minute.'; }); // let the page react first
};
let later = 0, waiting = null;
const flush = () => { clearTimeout(later); const changes = waiting; waiting = null; if (changes) save(changes); };
addEventListener('pagehide', () => { document.activeElement?.blur(); flush(); }); // a box you're still typing in saves when it loses the focus
const soon = (changes) => { Object.assign(settings, changes); waiting = changes; clearTimeout(later); later = setTimeout(flush, 400); }; // not on every letter: Chrome limits how often settings may be saved

function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function themeSelect(value, onchange, node = element('select')) {
  node.replaceChildren(...THEMES.map((t) => new Option(t.name, t.id, false, t.id === value)));
  node.onchange = () => onchange(node.value);
  return node;
}

// Gives the popup the colors of a theme.
function wear({ swatch: [, paper, ink, accent] }) {
  const { style } = document.documentElement;
  for (const [name, color] of Object.entries({ paper, ink, accent })) style.setProperty(`--${name}`, color);
  style.setProperty('--on-accent', readableOn(accent));
  style.colorScheme = parseInt(paper.slice(1, 3), 16) < 128 ? 'dark' : 'light';
}

// Asks the open calendar tab which theme is showing and why.
async function showStatus() {
  let status = null;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    status = await chrome.tabs.sendMessage(tab.id, 'vellum-status');
  } catch { /* the current tab isn't Google Calendar */ }
  const active = status?.theme ?? (settings.auto ? null : settings.theme);
  for (const card of document.querySelectorAll('#themes button')) card.setAttribute('aria-pressed', card.dataset.id === active);
  const theme = THEMES.find((t) => t.id === active), name = theme?.name;
  wear(settings.enabled && theme ? theme : THEMES[0]);
  drawLogos(active);
  $('status').textContent = !settings.enabled ? 'Vellum is off'
    : status ? `${name}: ${status.reason}`
    : 'Open or refresh Google Calendar to see the current theme';
}

function drawThemes() {
  $('themes').prepend(...THEMES.map(({ id, name, blurb, credit = '', swatch: [desk, paper, ink, accent] }) => {
    const bar = (color, width) => { const i = element('i'); i.style.background = color; i.style.width = width; return i; };
    const sheet = element('span', { className: 'sheet' }, bar(accent, '45%'), bar(ink, '80%'));
    const art = element('span', { className: 'art' }, sheet);
    sheet.style.background = paper;
    art.style.background = desk;
    const card = element('button', { type: 'button', className: 'card', title: credit }, art, element('span', { className: 'label' }, name, element('small', { textContent: blurb })));
    card.dataset.id = id;
    card.onclick = () => { $('auto').checked = false; save({ theme: id, auto: false }); drawRules(); };
    return card;
  }));
}

function drawLogos(theme) {
  const box = $('logos'), color = settings.logoColor;
  for (const [name, value] of [['--lg', color], ['--lg-on', color && readableOn(color)]]) if (value) box.style.setProperty(name, value); else box.style.removeProperty(name);
  if (!box.children.length) box.append(...LOGOS.map(([id, name]) => { const b = element('button', { type: 'button', onclick: () => save({ logo: id }) }, element('span'), name); b.dataset.id = id; return b; }));
  for (const b of box.children) {
    b.setAttribute('aria-pressed', b.dataset.id === settings.logo);
    b.firstChild.replaceWith(drawLogo(b.dataset.id === 'theme' ? THEME_LOGO[theme] ?? 'seal' : b.dataset.id, new Date()));
  }
}

// `focus`: which rule, and which of its controls, keeps the keyboard focus.
function drawRules(focus = null) {
  $('rules-section').hidden = !settings.auto;
  const edit = (index, change) => save({ rules: settings.rules.map((r, i) => (i === index ? { ...r, ...change } : r)) });
  $('rules').replaceChildren(...settings.rules.map((rule, i) => {
    const what = element('span', { className: 'what' });
    if (rule.type === 'words') {
      what.append(element('input', { type: 'text', value: rule.words, placeholder: 'gym, meeting', ariaLabel: 'Words in the event title, separated by commas', onchange: (e) => edit(i, { words: e.target.value }) }));
    } else {
      const time = (key, label) => element('input', { type: 'time', value: rule[key], ariaLabel: label, onchange: (e) => e.target.value && edit(i, { [key]: e.target.value }) });
      what.append(time('from', 'From'), '–', time('to', 'To'));
    }
    const up = element('button', { type: 'button', textContent: '↑', title: 'Move up', ariaLabel: 'Move rule up', disabled: i === 0, onclick: () => {
      const rules = [...settings.rules];
      [rules[i - 1], rules[i]] = [rules[i], rules[i - 1]];
      save({ rules }); drawRules([i - 1, i === 1 ? 'select' : '[aria-label="Move rule up"]']);
    } });
    const remove = element('button', { type: 'button', textContent: '×', title: 'Remove', ariaLabel: 'Remove rule', onclick: () => {
      save({ rules: settings.rules.filter((_, n) => n !== i) }); drawRules([Math.min(i, settings.rules.length - 1), '[aria-label="Remove rule"]']);
    } });
    const label = rule.type === 'words' ? [element('span', { textContent: 'Words' })] : []; // the times need the room and speak for themselves
    return element('div', { className: 'rule' }, ...label, what, themeSelect(rule.theme, (theme) => edit(i, { theme }), element('select', { ariaLabel: 'Theme for this rule' })), up, remove);
  }));
  if (focus) ($('rules').children[focus[0]]?.querySelector(focus[1]) ?? document.querySelector('[data-add]')).focus();
}

chrome.storage.sync.get(DEFAULTS).then((stored) => {
  settings = stored;
  for (const node of document.querySelectorAll('[data-icon]')) node.prepend(icon(node.dataset.icon));
  for (const key of ['enabled', 'declutter', 'auto']) {
    $(key).checked = settings[key];
    $(key).onchange = () => { save({ [key]: $(key).checked }); drawRules(); };
  }
  for (const key of ['upNext', 'spotlight', 'animate', 'buddy', 'buddyReacts']) {
    $(key).checked = settings[key];
    $(key).onchange = () => save({ [key]: $(key).checked });
  }
  $('mood').append(...MOODS.map(([id, name]) => new Option(name, id, false, id === settings.mood)));
  $('mood').onchange = () => save({ mood: $('mood').value });
  $('opening').value = settings.opening; $('opening').onchange = () => save({ opening: $('opening').value });
  $('look').value = settings.look; $('look').onchange = () => save({ look: $('look').value });
  $('voice').value = settings.voice === 'ai' ? 'acted' : settings.voice; $('voice').onchange = () => save({ voice: $('voice').value });
  const tune = (changes, final) => { Object.assign(settings, changes); if (final) save(changes); const loud = loudness(settings); Sfx.set(loud.effects, loud.actors); }; tune({}, false);
  $('sound-panel').append(SoundPanel.build({ get: () => settings, change: tune, sample: (which) => Sfx.play(...(which === 'effects' ? ['pop'] : ['mumble', 'Howdy, partner'])) }));
  $('clutter').append(...CLUTTER.map(({ id, name }) => {
    const box = element('input', { type: 'checkbox', id: `hide-${id}`, checked: settings.hidden.includes(id) });
    box.onchange = () => save({ hidden: box.checked ? [...settings.hidden, id] : settings.hidden.filter((h) => h !== id) });
    return element('div', { className: 'field' }, element('label', { htmlFor: box.id, textContent: name }), box);
  }));
  for (const key of ['nowStyle', 'nowMarker', 'edgeStyle', 'nowWidth', 'edgeWidth']) {
    $(key).value = settings[key];
    $(key).onchange = () => save({ [key]: key.endsWith('Width') ? Number($(key).value) : $(key).value });
  }
  $('logoText').value = settings.logoText;
  $('logoText').oninput = () => soon({ logoText: $('logoText').value, nameDaily: false });
  for (const key of ['nowColor', 'edgeColor', 'logoColor']) {
    const reset = document.querySelector(`[data-reset="${key}"]`);
    const show = () => { $(key).value = settings[key] || '#8c4a32'; reset.hidden = !settings[key]; };
    $(key).onchange = () => { save({ [key]: $(key).value }); show(); };
    reset.onclick = () => { save({ [key]: '' }); show(); };
    show();
  }
  themeSelect(settings.fallback, (fallback) => save({ fallback }), $('fallback'));
  for (const button of document.querySelectorAll('[data-add]')) {
    button.onclick = () => {
      const rule = button.dataset.add === 'words' ? { type: 'words', words: '' } : { type: 'time', from: '09:00', to: '12:00' };
      save({ rules: [...settings.rules, { ...rule, theme: 'vellum' }] });
      drawRules([settings.rules.length - 1, 'input']);
    };
  }
  $('shut').onclick = () => { if (parent !== window) parent.postMessage({ close: true }, 'https://calendar.google.com'); else window.close(); };
  $('still').hidden = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  drawThemes();
  drawRules();
  showStatus().then(() => { if (parent !== window) parent.postMessage({ height: document.body.offsetHeight }, 'https://calendar.google.com'); });
});

// In the panel on your calendar (panel.js), this page says how tall it is, and passes on Esc.
if (parent !== window) {
  const tell = (message) => parent.postMessage(message, 'https://calendar.google.com');
  new ResizeObserver(() => { if (settings) tell({ height: document.body.offsetHeight }); }).observe(document.body);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { document.activeElement?.blur(); tell({ close: true }); } });
}
