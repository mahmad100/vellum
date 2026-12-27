// Click the calendar logo to pick another icon, or the writing beside it to change what it says and how it looks.
const NAMES = [
  'Slide Into My Slots', 'Come to Bed', 'Book Me Hard', 'Your Place or Mine?', 'Free Tonight, Are You?', 'Block Me Off All Night', 'Long, Hard Days', 'Tight Schedule', 'Morning Quickie', 'Back-to-Back Action',
  'Pencil Me In, Deep', 'Do Me First', 'Spread My Schedule', 'Fully Booked & Bothered', 'Open All Night Long', 'Touch My Time Slots', 'Recurring Pleasure', 'After Hours Only', 'Squeeze Me In', 'I Finish Early',
  'Clothing Optional', 'Tie Me Down', 'On Top of Everything', 'Harder Deadlines', 'Overlapping Events', 'Nooner at Noon', 'Undress to Impress', 'Naughty To-Do List', 'Wet Weekend', 'Do It Twice Daily',
];
const NAME_FONTS = [
  ['', 'Match theme'], ['"Vellum Rye", serif', 'Wild West'], ['"Snell Roundhand", cursive', 'Love letter'], ['"Brush Script MT", cursive', 'Brush script'], ['"Savoye LET", cursive', 'Lipstick'], ['Zapfino, cursive', 'Zapfino'], ['"Marker Felt", fantasy', 'Marker'], ['Chalkduster, fantasy', 'Chalk'],
  ['"Bradley Hand", cursive', 'Handwritten'], ['Didot, serif', 'Fashion magazine'], ['"Bodoni 72", serif', 'Bodoni'], ['Copperplate, serif', 'Copperplate'], ['"American Typewriter", serif', 'Typewriter'], ['Futura, sans-serif', 'Futura'], ['Impact, sans-serif', 'Impact'], ['Phosphate, sans-serif', 'Club sign'], ['"Party LET", cursive', 'Party'], ['Papyrus, fantasy', 'Papyrus'], ['"Comic Sans MS", cursive', 'Comic Sans'],
];
const NAME_EFFECTS = [['none', 'Plain'], ['glow', 'Soft glow'], ['neon', 'Neon sign'], ['gold', 'Gold'], ['outline', 'Outline'], ['shadow', 'Retro shadow'], ['wiggle', 'Wiggle']];
const LogoPicker = (() => {
  let box = null, before = null; // before: what had the keyboard focus
  const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
  const put = (changes) => { Object.assign(settings, changes); store(changes); }; // the page redraws when the setting changes
  function close() { if (box?.contains(document.activeElement)) (before?.isConnected ? before : document.getElementById('vellum-buddy'))?.focus({ preventScroll: true }); box?.remove(); box = null; removeEventListener('pointerdown', outside, true); removeEventListener('keydown', keys, true); }
  const outside = (e) => { if (!box.contains(e.target) && !onLogo(e.target)) close(); };
  const keys = (e) => { if (e.key === 'Escape') { close(); e.stopPropagation(); e.preventDefault(); } else if (box.contains(e.target)) e.stopPropagation(); }; // Google's shortcuts must not hear the name being typed
  // Shows a change at once and saves it a moment later: Chrome limits how often settings may be saved.
  let later = 0, unsaved = {};
  const soon = (changes) => { Object.assign(settings, changes); Object.assign(unsaved, changes); drawHeaderLogo(new Date()); clearTimeout(later); later = setTimeout(() => { const all = unsaved; unsaved = {}; store(all); }, 400); };
  const hex = (name, other) => { const c = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return /^#[0-9a-f]{6}$/i.test(c) ? c : other; };
  const row = (text, ...what) => make('label', {}, make('span', { textContent: text }), ...what);
  const button = (text, act, props = {}) => make('button', { type: 'button', textContent: text, onclick: (e) => { e.preventDefault(); act(e.currentTarget); }, ...props });

  function icons() {
    const mark = () => { for (const b of designs.children) b.setAttribute('aria-pressed', b.dataset.id === settings.logo); };
    const designs = make('div', { className: 'designs' }, ...LOGOS.map(([id, name]) => {
      const b = make('button', { type: 'button', onclick: () => { put({ logo: id }); mark(); } }, drawLogo(id === 'theme' ? THEME_LOGO[document.documentElement.dataset.vellumTheme] ?? 'seal' : id, new Date()), name); b.dataset.id = id; return b;
    })); mark();
    const color = make('input', { type: 'color', value: settings.logoColor || hex('--vl-desk-accent', '#c9412f') }); color.oninput = () => soon({ logoColor: color.value });
    return [designs, row('Color', color, button('Use theme color', () => soon({ logoColor: '' })))];
  }
  function writing() {
    const text = make('input', { type: 'text', maxLength: 40, placeholder: 'Write your own…', value: settings.nameDaily ? '' : settings.logoText }), ideas = make('div', { className: 'ideas' });
    const mark = () => { for (const b of ideas.children) b.setAttribute('aria-pressed', !settings.nameDaily && b.textContent === settings.logoText); daily.checked = settings.nameDaily; };
    const say = (name) => { text.value = name; soon({ logoText: name, nameDaily: false }); mark(); };
    const daily = make('input', { type: 'checkbox' }); daily.onchange = () => { soon({ nameDaily: daily.checked }); text.value = daily.checked ? '' : settings.logoText; mark(); };
    text.oninput = () => { soon({ logoText: text.value, nameDaily: false }); mark(); };
    ideas.append(...NAMES.map((name) => button(name, () => say(name)))); mark();
    const select = (key, list) => { const s = make('select', {}, ...list.map(([id, name]) => new Option(name, id, false, id === settings[key]))); s.onchange = () => soon({ [key]: s.value }); return s; };
    const size = make('input', { type: 'range', min: 14, max: 38, value: settings.nameSize }); size.oninput = () => soon({ nameSize: Number(size.value) });
    const color = make('input', { type: 'color', value: settings.nameColor || '#ff4f81' }); color.oninput = () => soon({ nameColor: color.value });
    const toggle = (key, letter, name) => { const b = button(letter, () => { soon({ [key]: !settings[key] }); b.setAttribute('aria-pressed', settings[key]); }, { className: key, ariaLabel: name }); b.setAttribute('aria-pressed', settings[key]); return b; };
    return [
      make('label', {}, text, button('Surprise me', () => { let next; do next = NAMES[Math.floor(Math.random() * NAMES.length)]; while (next === settings.logoText); say(next); })), ideas,
      make('label', { className: 'daily' }, daily, 'A new one every day'),
      row('Font', select('nameFont', NAME_FONTS), toggle('nameBold', 'B', 'Bold'), toggle('nameItalic', 'I', 'Italic')), row('Size', size), row('Style', select('nameEffect', NAME_EFFECTS)),
      row('Color', color, button('Use theme color', () => soon({ nameColor: '' }))),
      button('Back to plain “Calendar”', () => { soon({ logoText: '', nameDaily: false, nameFont: '', nameColor: '', nameSize: 22, nameBold: false, nameItalic: false, nameEffect: 'none' }); show('writing'); }, { className: 'reset' }),
    ];
  }
  let tabs, page;
  function show(which) { for (const t of tabs.children) t.setAttribute('aria-pressed', t.dataset.tab === which); page.replaceChildren(...(which === 'icon' ? icons() : writing())); }
  function open(which = 'icon') {
    if (box) return close(); if (!connected()) return; // Vellum was updated: nothing can be saved until you refresh
    before = document.activeElement;
    tabs = make('div', { className: 'tabs' }, ...[['icon', 'Icon'], ['writing', 'Writing']].map(([id, name]) => { const b = button(name, () => show(id)); b.dataset.tab = id; return b; })); page = make('div');
    box = make('div', { id: 'vellum-logo-picker', role: 'dialog', ariaLabel: 'Calendar logo', tabIndex: -1 }, make('div', { className: 'head' }, tabs, make('button', { type: 'button', className: 'shut', title: 'Close', ariaLabel: 'Close', onclick: close }, icon('close'))), page); show(which);
    document.body.append(box); const at = (document.getElementById('vellum-logo') ?? document.querySelector('header .gb_jd > img'))?.getBoundingClientRect();
    box.style.left = `${Math.max(10, (at?.left ?? 60) - 6)}px`; box.style.top = `${(at?.bottom ?? 56) + 10}px`;
    addEventListener('pointerdown', outside, true); addEventListener('keydown', keys, true); box.focus({ preventScroll: true });
  }

  // Puts the chosen words beside the icon, dressed up. Words that are too wide get smaller until they fit.
  let worn = '', size = 22;
  // Has a long line pushed Google's buttons past the right edge, or the month under the now / next pill?
  function crowded() {
    const right = (e) => { const r = e.getBoundingClientRect(); return r.width ? r.right : 0; }, pill = document.getElementById('vellum-upnext')?.getBoundingClientRect(), month = document.querySelector('header .UyW9db');
    return [...document.querySelectorAll('header button, header a')].some((e) => right(e) > innerWidth) || Boolean(size > 17 && pill?.width && month && right(month) > pill.left - 6);
  }
  function write(label, date) {
    const s = settings, on = s.enabled, day = Math.floor((date - date.getTimezoneOffset() * 60_000) / 86_400_000);
    const name = (on && (s.nameDaily ? NAMES[(day * 7) % NAMES.length] : s.logoText.trim())) || label.dataset.vellumName, room = Math.round(Math.min(420, innerWidth * 0.3));
    const look = JSON.stringify([on, name, s.nameFont, s.nameColor, s.nameSize, s.nameBold, s.nameItalic, s.nameEffect, room, status.theme]); if (look === worn && label.textContent === name && !(on && name !== label.dataset.vellumName && size > 12 && crowded())) return; worn = look;
    label.textContent = name; label.dataset.vellumEffect = on ? s.nameEffect : 'none';
    const css = (key, value) => (on && value ? label.style.setProperty(key, value, 'important') : label.style.removeProperty(key));
    css('font-family', s.nameFont); css('color', !['gold', 'outline', 'neon'].includes(s.nameEffect) && s.nameColor); /* those color themselves, with --name */ css('font-weight', s.nameBold && '800'); css('font-style', s.nameItalic && 'italic'); css('white-space', 'nowrap'); css('--name', s.nameColor);
    size = s.nameSize; css('font-size', size === 22 ? '' : `${size}px`);
    if (on) { const width = () => { const r = document.createRange(); r.selectNodeContents(label); return r.getBoundingClientRect().width; }; while (size > 12 && (width() > room || (name !== label.dataset.vellumName && crowded()))) css('font-size', `${--size}px`); }
  }
  // The icon in the header, ours or Google's, and the writing beside it.
  const onLogo = (target) => target.closest?.('#vellum-logo, header .gb_jd > img, header [data-vellum-name]');
  function attach(holder) {
    if ('vellumPicker' in holder.dataset) return; holder.dataset.vellumPicker = '';
    holder.addEventListener('click', (e) => { if (!settings.enabled || !onLogo(e.target)) return; e.preventDefault(); e.stopPropagation(); open(e.target.closest('[data-vellum-name]') ? 'writing' : 'icon'); }, true);
  }
  return { open, attach, write };
})();
