// Passes lines from the calendar to the hidden page that has the AI voices, and opens that page when it's needed.
let opening = null;
async function open() {
  if (opening) return opening; // Chrome lists the page before it is ready to listen
  if ((await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length) return;
  opening ??= chrome.offscreen.createDocument({ url: 'ai/engine.html', reasons: ['AUDIO_PLAYBACK', 'WORKERS'], justification: 'Makes and plays the Foreman’s voice on this computer.' }).finally(() => { opening = null; });
  await opening;
}
chrome.runtime.onMessage.addListener((m, sender, answer) => {
  if (m.type !== 'voice') return;
  open().then(() => chrome.runtime.sendMessage({ ...m, type: null, target: 'engine' })).then(answer, (e) => answer({ state: 'failed', error: e.message }));
  return true;
});

// ---------- Beyond the calendar ----------
// Passes on what the helper on this Mac tells: how many keys were pressed (never which) and where the mouse is.
// The helper runs only while a calendar tab wants to hear from it. Nothing is kept.
const listeners = new Map(); // each tab's connection, and what it wants
let helper = null;
function arrange() {
  const all = [...listeners.values()], wish = { keys: all.some((w) => w.keys), mouse: all.some((w) => w.mouse) };
  if (!wish.keys && !wish.mouse) { helper?.disconnect(); helper = null; return; }
  if (!helper) {
    const mine = helper = chrome.runtime.connectNative('com.vellum.helper');
    mine.onMessage.addListener((m) => { if (helper === mine) for (const port of listeners.keys()) port.postMessage(m); });
    mine.onDisconnect.addListener(() => { void chrome.runtime.lastError; if (helper !== mine) return; helper = null; for (const port of listeners.keys()) port.disconnect(); listeners.clear(); }); // not installed, or it stopped: the tabs try again later
  }
  helper.postMessage(wish);
}
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'away') return;
  const tab = port.sender?.tab?.id; listeners.set(port, {});
  if (tab !== undefined) chrome.tabs.getZoom(tab).then((zoom) => { if (listeners.has(port)) port.postMessage({ zoom }); }, () => {});
  port.onMessage.addListener((wish) => { listeners.set(port, wish); arrange(); });
  port.onDisconnect.addListener(() => { void chrome.runtime.lastError; if (listeners.delete(port)) arrange(); });
});
chrome.tabs.onZoomChange.addListener(({ tabId, newZoomFactor: zoom }) => { for (const port of listeners.keys()) if (port.sender?.tab?.id === tabId) port.postMessage({ zoom }); });
// Is the helper on this Mac there, and does it know this copy of Vellum? Cowork's settings ask when they open.
chrome.runtime.onMessage.addListener((m, sender, answer) => {
  if (m.type !== 'helper') return;
  chrome.runtime.sendNativeMessage('com.vellum.helper', {}).then(() => answer('ready'), ({ message }) => answer(/forbidden/i.test(message) ? 'stranger' : /not found/i.test(message) ? 'missing' : 'broken'));
  return true;
});

// ---------- The button in the toolbar ----------
// On the calendar it opens the settings in a panel with round corners (panel.js). Everywhere else, and when that doesn't work,
// it opens Chrome's own popup. Chrome forgets this choice by itself when the tab goes to another page.
const popup = (tabId, on) => chrome.action.setPopup({ tabId, popup: on ? 'popup.html' : '' });
const openPopup = (tabId) => popup(tabId, true).then(() => chrome.action.openPopup?.()).catch(() => {}); // older versions of Chrome can't open it for you: click again
chrome.runtime.onMessage.addListener((m, sender) => { if (m.type !== 'panel' || !sender.tab) return; if (m.panel) popup(sender.tab.id, false).catch(() => {}); else openPopup(sender.tab.id); });
chrome.action.onClicked.addListener((tab) => { chrome.tabs.sendMessage(tab.id, 'vellum-panel').catch(() => openPopup(tab.id)); });
