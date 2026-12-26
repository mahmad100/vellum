// Opens the stand-in calendar in a hidden Chrome and runs a script against it. See docs/testing.md.
//   node --experimental-websocket tools/playground/drive.mjs tools/playground/example.mjs [port]
// CHROME can hold the path of the browser. Pictures and the browser's own files go to a temporary folder.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [script, port = 9333] = process.argv.slice(2), out = fs.mkdtempSync(path.join(os.tmpdir(), 'vellum-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${out}/profile`, '--allow-file-access-from-files', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
let socket;
try {
  let tab; for (let i = 0; i < 50 && !tab; i++) { await wait(200); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* still starting */ } }
  if (!tab) throw new Error('Chrome did not start');
  socket = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { socket.onopen = r; });
  let count = 0; const waiting = new Map(); socket.onmessage = (m) => { const answer = JSON.parse(m.data); waiting.get(answer.id)?.(answer); waiting.delete(answer.id); };
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++count, r); socket.send(JSON.stringify({ id: count, method, params })); });
  // Runs code in the page. Its scripts share one scope, so Cowork, Marks, World and the rest can be reached by name.
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'error in the page'); return r.result?.result?.value; };
  const shot = async (name) => { const file = path.join(out, `${name}.png`); fs.writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')); console.log('picture', file); };
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const press = async (key, ms = 60) => { const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key === ' ' ? 'Space' : key; await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: key.length === 1 ? key : undefined }); await wait(ms); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code }); };
  const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const at = (selector) => ev(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  const click = async (selector) => { const [x, y] = await at(selector); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
  const drag = async ([x, y], [a, b]) => { await mouse('mousePressed', x, y); for (let i = 1; i <= 12; i++) { await mouse('mouseMoved', x + ((a - x) * i) / 12, y + ((b - y) * i) / 12); await wait(25); } await mouse('mouseReleased', a, b); };
  const button = (text, inside) => ev(`[...document.querySelectorAll(${JSON.stringify(`${inside} button`)})].find((b) => b.textContent.startsWith(${JSON.stringify(text)})).click()`);
  const move = async (text) => { await click('#vellum-buddy'); await wait(400); await button(text, '#vellum-buddy-menu'); }; // one of the moves in his menu
  const cap = (text) => button(text, '#vellum-buddy-keyboard'); // one of the buttons of Cowork
  const cowork = async () => { await ev(`__saved.cowork = { level: 1, humor: 'brat', keys: 'clack', wild: false, name: 'Sam' }; load()`); await move('Cowork'); await wait(8500); };
  await send('Page.enable'); await size(1300, 880); await send('Page.navigate', { url: new URL('index.html', import.meta.url).href }); await wait(2500);
  await (await import(pathToFileURL(path.resolve(script)))).default({ ev, shot, size, press, mouse, at, click, drag, move, cap, cowork, wait, send });
  const errors = await ev('__errors'); console.log(errors.length ? `ERRORS ${JSON.stringify(errors, null, 1)}` : 'no errors in the page'); if (errors.length) process.exitCode = 1;
} finally { socket?.close(); chrome.kill(); }
