// The settings on your calendar. A popup is a window of Chrome's own, with sharp corners no extension can change. So on the
// calendar, the button in the toolbar opens the same page (popup.html) in a panel of ours. background.js passes on the click.
const Panel = (() => {
  const HOME = chrome.runtime?.getURL?.('') ?? '';
  let box = null, frame = null, timer = 0, before = null; // before: what had the keyboard focus
  const tell = (panel) => { try { chrome.runtime.sendMessage({ type: 'panel', panel }).catch(() => {}); } catch { /* Vellum was updated; this page needs a refresh */ } };
  function close(back = false) { // back: give the focus back; a click somewhere else already chose where it goes
    if (!box) return; clearTimeout(timer); frame.blur(); /* what you were typing there is saved when it loses the focus */ document.removeEventListener('visibilitychange', left); removeEventListener('pointerdown', outside, true); removeEventListener('keydown', key, true); removeEventListener('message', hear);
    const old = box; box = frame = null; old.classList.add('closing'); setTimeout(() => old.remove(), 160); if (back && before?.isConnected) before.focus({ preventScroll: true }); before = null;
  }
  const left = () => { if (document.hidden) close(); }; // in another tab you may change the same settings
  const outside = (e) => { if (!box.contains(e.target)) close(); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } };
  // The page inside says how tall it is, and when you press Esc there.
  function hear({ source, origin, data }) {
    if (!frame || source !== frame.contentWindow || !HOME.startsWith(`${origin}/`)) return;
    if (data.close) { close(true); return; }
    if (!(data.height > 0)) return;
    box.style.height = `${Math.ceil(data.height)}px`; if (timer) { clearTimeout(timer); timer = 0; box.classList.add('ready'); frame.focus({ preventScroll: true }); }
  }
  function toggle() {
    if (box) { close(true); return; } if (!document.body) return; before = document.activeElement;
    box = document.createElement('div'); box.id = 'vellum-panel'; frame = document.createElement('iframe'); frame.title = 'Vellum'; frame.src = `${HOME}popup.html`; box.append(frame);
    addEventListener('pointerdown', outside, true); addEventListener('keydown', key, true); addEventListener('message', hear); document.addEventListener('visibilitychange', left); document.body.append(box);
    timer = setTimeout(() => { close(); tell(false); }, 2500); // it didn't load: back to Chrome's own popup
  }
  tell(true); addEventListener('pageshow', (e) => { if (e.persisted) tell(true); });
  return { toggle };
})();
