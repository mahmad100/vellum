// What happens outside the calendar: that you're typing in another app, and where your mouse is on your other screens.
// A page can't see either, so a small helper on the Mac tells it (helper/, by way of background.js). It's one or
// the other, or neither: you choose in Cowork's Settings (cowork.beyond: 'off', 'keys' or 'mouse'). The helper only knows HOW MANY keys were pressed, never which.
const Away = (() => {
  let port = null, asked = '', failedAt = -1e9, zoom = 1, corner = null, movedAt = -1e9, wants = { keys: false, mouse: false };

  // From a place on your screens to a place in the page. corner: where the page starts, seen from the window's own corner.
  const inPage = ([x, y], win, at, scale) => [(x - win[0] - at[0]) / scale, (y - win[1] - at[1]) / scale];
  // Until your mouse has been over the page, the page is assumed to fill the window except for the bars at the top.
  const start = () => corner ?? [0, Math.max(0, outerHeight - innerHeight * zoom)];
  // Every move over the page shows exactly where it is.
  function seen(e) { movedAt = performance.now(); corner = [e.screenX - screenX - e.clientX * zoom, e.screenY - screenY - e.clientY * zoom]; }

  function hear(m) {
    if (m.zoom && m.zoom !== zoom) { zoom = m.zoom; corner = null; }
    if (document.hidden) return;
    if (m.n && wants.keys && !document.hasFocus()) Cowork.elsewhere(m.n); // with the calendar in front he sees your keys himself
    if (m.x !== undefined && wants.mouse && performance.now() - movedAt > 150) Buddy.follow(inPage([m.x, m.y], [screenX, screenY], start(), zoom)); // the page itself is quicker
  }
  function close() { const old = port; port = null; asked = ''; try { old?.disconnect(); } catch { /* Vellum was updated */ } Buddy.follow(null); }

  // Called on every refresh. Listens only while there's something to hear for: keys during Cowork, the mouse while he's on screen.
  function check(settings, here) {
    wants = { keys: Boolean(here && settings.cowork?.beyond === 'keys' && Cowork.open && !document.hidden), mouse: Boolean(here && settings.cowork?.beyond === 'mouse' && !document.hidden) };
    if (!wants.keys && !wants.mouse) return void (port && close());
    if (!wants.mouse) Buddy.follow(null);
    if (!port) {
      if (performance.now() - failedAt < 20_000) return; // no helper: look again later, you may be installing it
      try { port = chrome.runtime.connect({ name: 'away' }); } catch { return; }
      const mine = port; port.onMessage.addListener((m) => { if (port === mine) hear(m); }); port.onDisconnect.addListener(() => { void chrome.runtime?.lastError; if (port !== mine) return; failedAt = performance.now(); close(); });
    }
    const wish = JSON.stringify(wants); if (wish !== asked) { asked = wish; port.postMessage(wants); }
  }
  // What to tell you about the helper, in Cowork's settings.
  const NEWS = { ready: 'The helper is installed.', missing: 'It needs a small helper on your Mac: double-click install.command in Vellum’s “helper” folder.', stranger: 'The helper doesn’t know this copy of Vellum. Double-click install.command in its “helper” folder again.', broken: 'The helper doesn’t start. Double-click install.command in Vellum’s “helper” folder again.' };
  const news = async () => { try { return NEWS[await chrome.runtime.sendMessage({ type: 'helper' })] ?? ''; } catch { return ''; } };
  return { check, seen, inPage, news };
})();
