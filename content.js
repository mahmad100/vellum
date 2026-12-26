// Applies the current theme to Google Calendar. To follow your word rules it reads the titles and
// times of today's events from the page. They stay in this tab's memory: never saved, never sent.
let settings = null;
let status = null;
let fading = false; // a theme crossfade is running
let seen = { key: null, events: [] }; // last look at today, kept for month view or other weeks

// Google numbers each day column: years since 1970, month and day packed into one integer.
const dayKey = (d) => String(((d.getFullYear() - 1970) << 9) | ((d.getMonth() + 1) << 5) | d.getDate());

function todaysEvents(date) {
  const key = dayKey(date);
  if (seen.key !== key) seen = { key, events: [] };
  const column = document.querySelector(`[role="main"] [role="gridcell"][data-column-index][data-datekey="${key}"]`);
  const box = column?.getBoundingClientRect();
  if (Buddy.moving) return seen.events; // he may be shaking the events we'd measure
  if (!box || box.height < 600) return seen.events; // only day and week columns are drawn to scale
  const toTime = (y) => Math.round((((y - box.top) / box.height) * 1440 + 1) / 5) * 5;
  seen.events = [...column.querySelectorAll('[data-eventchip]')].map((chip) => {
    const r = Marks.restBox(chip); // ignores whatever the Foreman is doing to it
    const title = chip.querySelector('.KcY3wb') ?? chip; // generated class name; falls back to all the text
    return { title: title.textContent, start: toTime(r.top), end: toTime(r.bottom + 1), chip };
  });
  return seen.events;
}

// What the Foreman should work on, first choice first. Worked out fresh, so it's never a minute old.
const todaysLineUp = (now = new Date()) => lineUp(now.getHours() * 60 + now.getMinutes(), todaysEvents(now));

// The calendar icon and its name, top left. .gb_jd is Google's generated class for the pair.
function drawHeaderLogo(date) {
  const holder = document.querySelector('header .gb_jd > img')?.parentElement, label = holder?.querySelector(':scope > span');
  if (!holder) return;
  LogoPicker.attach(holder);
  const id = !settings.enabled ? 'google' : settings.logo === 'theme' ? THEME_LOGO[status.theme] : settings.logo;
  const look = `${id} ${date.toDateString()}`, old = document.getElementById('vellum-logo');
  if (id === 'google') old?.remove();
  else if (!old?.isConnected || old.dataset.look !== look) {
    const svg = drawLogo(id, date); svg.id = 'vellum-logo'; svg.dataset.look = look;
    old?.remove(); holder.prepend(svg);
  }
  document.documentElement.dataset.vellumLogo = id;
  if (!label) return;
  label.dataset.vellumName ??= label.textContent;
  LogoPicker.write(label, date);
}

const canAnimate = () => settings?.enabled && settings.animate && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;

// The small "now / next" line in the header.
function drawUpNext(minutes, { current, next }) {
  let bar = document.getElementById('vellum-upnext');
  if (!settings.enabled || !settings.upNext || !(current || next)) return bar?.remove();
  if (!bar) {
    if (!document.body) return;
    bar = document.createElement('div');
    bar.id = 'vellum-upnext';
    bar.append(document.createElement('b'), document.createElement('span'), document.createElement('i'));
    document.body.append(bar);
  }
  const parts = [
    current ? current.title : 'Free',
    [current && `${duration(current.end - minutes)} left`, next && `${next.title} in ${duration(next.start - minutes)}`].filter(Boolean).join('  ·  '),
  ];
  parts.forEach((text, i) => { if (bar.children[i].textContent !== text) bar.children[i].textContent = text; });
  bar.style.setProperty('--vl-progress', current ? (minutes - current.start) / (current.end - current.start) : 0);
}

// False once Vellum has been reloaded or updated: this copy can no longer read or save settings.
const connected = () => Boolean(chrome.runtime?.id);

function update() {
  if (!settings) return;
  if (!connected()) return Buddy.stop(); // refreshing the page brings in the new copy
  const root = document.documentElement;
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const events = settings.enabled ? todaysEvents(now) : [];
  status = pickTheme(settings, minutes, events);
  const agenda = upNext(minutes, events);
  drawUpNext(minutes, agenda);
  for (const old of document.querySelectorAll('[data-vellum-current]')) if (old !== agenda.current?.chip) delete old.dataset.vellumCurrent;
  if (agenda.current) agenda.current.chip.dataset.vellumCurrent = '';
  root.classList.toggle('vellum', settings.enabled);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (settings.enabled && settings.buddy && settings.animate && !reduced) {
    Sfx.set(settings.sound, settings.volume); Voice.set(settings.sound ? settings.voice : 'off', settings.volume);
    Buddy.start(settings, (changes) => { if (!connected()) return; Object.assign(settings, changes); chrome.storage.sync.set(changes); });
    Buddy.greet(settings.opening !== 'off');
    if (settings.buddyReacts) Buddy.notice(minutes, agenda);
  } else { Buddy.greet(false); Buddy.stop(); }
  Object.assign(root.dataset, {
    vellumHide: settings.enabled && settings.declutter ? settings.hidden.join(' ') : '',
    vellumSpotlight: settings.spotlight,
    vellumAnimate: settings.animate,
    vellumBusy: Boolean(agenda.current),
    vellumNow: settings.nowStyle,
    vellumMarker: settings.nowMarker,
    vellumEdge: settings.edgeStyle,
  });
  const setTheme = () => { root.dataset.vellumTheme = status.theme; };
  const changing = root.dataset.vellumTheme && root.dataset.vellumTheme !== status.theme;
  if (changing && !fading && canAnimate() && document.startViewTransition) {
    fading = true; // starting a second crossfade would abort the first with an error
    document.startViewTransition(setTheme).finished.finally(() => { fading = false; });
  } else setTheme();
  const setVar = (name, value) => (value ? root.style.setProperty(name, value) : root.style.removeProperty(name));
  setVar('--vl-now', settings.nowColor);
  setVar('--vl-now-text', settings.nowColor && readableOn(settings.nowColor));
  setVar('--vl-time', JSON.stringify(now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })));
  setVar('--vl-now-width', `${settings.nowWidth}px`);
  drawHeaderLogo(now);
  setVar('--vl-logo', settings.logoColor);
  setVar('--vl-logo-on', settings.logoColor && readableOn(settings.logoColor));
  setVar('--vl-edge-color', settings.edgeColor);
  setVar('--vl-edge-width', `${settings.edgeWidth}px`);
}

const load = () => chrome.storage.sync.get(DEFAULTS).then((s) => { if (s.voice === 'ai') s.voice = 'acted'; settings = s; update(); }); // 'ai' is from before the recordings
load();
chrome.storage.onChanged.addListener(load);
chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  if (message === 'vellum-status') { update(); reply(status); }
});

// When you move to another week, day or month, its events drift in, one column after another.
let shown = { view: null, until: 0, ids: new Set() };
function floatEventsIn() {
  const views = document.querySelectorAll('[role="main"] [data-start-date-key]');
  const last = views[views.length - 1];
  if (!last) return;
  const view = `${last.dataset.startDateKey}-${last.dataset.endDateKey}`;
  if (view !== shown.view) shown = { view, until: performance.now() + 900, ids: new Set() };
  if (performance.now() > shown.until || !canAnimate()) return;
  for (const chip of last.querySelectorAll('[data-eventchip]')) {
    const column = Number(chip.closest('[data-column-index]')?.dataset.columnIndex ?? 0);
    const id = `${column} ${chip.dataset.eventid}`;
    if (shown.ids.has(id)) continue; // Google rebuilds events mid-slide; animate each one once
    shown.ids.add(id);
    chip.animate(
      [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }],
      { duration: 380, delay: column * 35, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' },
    );
  }
}

// Re-check when the calendar redraws (at most once a second), every 30 s, and when you come back to the tab.
let queued = false;
new MutationObserver(() => {
  floatEventsIn();
  if (queued) return;
  queued = true;
  setTimeout(() => { queued = false; update(); }, 1000);
}).observe(document.documentElement, { childList: true, subtree: true });
setInterval(update, 30_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
