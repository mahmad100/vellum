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
