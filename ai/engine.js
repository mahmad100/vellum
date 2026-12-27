// The voices. This hidden page plays the recordings in voices/, and can also make new lines live: it runs the Kokoro speech model on the graphics chip, turns lines into sound and plays
// them with feeling. The model is downloaded once from Hugging Face; the words themselves never leave this computer.
// Based on the engine in the Wren extension.
let env = null; // the speech model's code is big, so it's only loaded when somebody picks the live voices

let status = { state: 'idle', percent: 0 }, model = null, lost = null;
const clips = new Map(), queue = []; let working = false; // finished and coming clips; the model makes one at a time
let latest = null, playing = null, context = null;

async function load() {
  if (status.state === 'loading' || status.state === 'ready') return;
  status = { state: 'loading', percent: 0 };
  try {
    const { KokoroTTS, env: settings } = await import('./kokoro.bundle.js'); env = settings; env.allowLocalModels = false; env.backends.onnx.wasm.wasmPaths = new URL('./ort/', import.meta.url).href;
    if (!(await navigator.gpu?.requestAdapter())) throw new Error('This browser can’t use the graphics chip right now. Restarting Chrome may help.');
    model = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'webgpu', progress_callback: (p) => { if (p.status === 'progress' && p.file?.endsWith('.onnx')) status.percent = Math.floor(p.progress); } });
    const device = await env.backends.onnx.webgpu?.device;
    lost = device?.lost.then((info) => { fail(new Error(`The graphics chip restarted: ${info.message || info.reason}`)); throw new Error('lost'); }); lost?.catch(() => {});
    await limited(model.generate('Ready.', { voice: 'am_fenrir' })); // the first one is slow, so get it over with
    status = { state: 'ready', percent: 100 };
  } catch (e) { fail(e); }
}
function fail(e) { console.warn('Vellum voices:', e); status = { state: 'failed', percent: 0, error: e.message }; model = null; lost = null; clips.clear(); for (const job of queue.splice(0)) job.no(e); }
// The model gives no answer at all if the graphics chip restarts, so don't wait forever.
function limited(work) { let timer; return Promise.race([work, lost, new Promise((_, no) => { timer = setTimeout(() => no(new Error('The voice stopped responding.')), 25000); })].filter(Boolean)).finally(() => clearTimeout(timer)); }

// ---------- Making clips ----------
const nameOf = (c) => `${c.voice}|${c.speed}|${c.text}`;
function clip(c, urgent = false) {
  const name = nameOf(c); let job = clips.get(name);
  if (!job) {
    job = { c, name }; job.done = new Promise((yes, no) => { job.yes = yes; job.no = no; }); job.done.catch(() => { if (clips.get(name) === job) clips.delete(name); });
    clips.set(name, job); queue.push(job); if (clips.size > 80) clips.delete(clips.keys().next().value);
  }
  if (urgent && queue.includes(job)) { queue.splice(queue.indexOf(job), 1); queue.unshift(job); }
  work(); return job.done;
}
async function work() {
  if (working) return; working = true;
  while (queue.length && model) {
    const job = queue.shift();
    try { const made = await limited(model.generate(job.c.text, { voice: job.c.voice, speed: job.c.speed })); job.yes(trim(made.audio, made.sampling_rate)); } catch (e) { job.no(e); }
  }
  working = false;
}
// Cuts the silence off both ends, so people answer each other promptly.
function trim(samples, rate) {
  let a = 0, b = samples.length - 1; while (a < b && Math.abs(samples[a]) < 0.012) a++; while (b > a && Math.abs(samples[b]) < 0.012) b--;
  return { samples: samples.slice(Math.max(0, a - rate * 0.03), Math.min(samples.length, b + rate * 0.08)), rate };
}
// How loud it is, 30 times a second, from 0 to 1. Mouths follow this.
function loudness({ samples, rate }) {
  const step = Math.floor(rate / 30), out = []; for (let i = 0; i < samples.length; i += step) { let sum = 0; const end = Math.min(i + step, samples.length); for (let k = i; k < end; k++) sum += samples[k] ** 2; out.push(Math.sqrt(sum / (end - i))); }
  const top = Math.max(...out, 0.001); return out.map((v) => Math.round(Math.min(1, (v / top) * 1.25) * 100) / 100);
}

// ---------- Recordings ----------
const tapes = new Map();
function tape(id) {
  if (!tapes.has(id)) {
    const made = fetch(chrome.runtime.getURL(`voices/${id}.m4a`)).then((r) => r.arrayBuffer()).then((b) => new OfflineAudioContext(1, 1, 24000).decodeAudioData(b)).then((b) => ({ samples: b.getChannelData(0), rate: b.sampleRate }));
    made.catch(() => tapes.delete(id)); tapes.set(id, made); if (tapes.size > 60) tapes.delete(tapes.keys().next().value);
  }
  return tapes.get(id);
}

// ---------- Playing them with feeling ----------
// Only a touch: anything stronger makes a natural voice sound fake.
const FEELINGS = { scared: { shake: [6.5, 14] }, hurt: { shake: [5.5, 16], slide: 0.98 }, joy: { slide: 1.015 }, tired: { slide: 0.97 } };
function play(sound, { pitch, gain, feel }) {
  hush(); context ??= new AudioContext(); if (context.state === 'suspended') context.resume();
  const { shake, slide = 1 } = FEELINGS[feel] ?? {}, t = context.currentTime + 0.02, buffer = context.createBuffer(1, sound.samples.length, sound.rate); buffer.copyToChannel(sound.samples, 0);
  const source = context.createBufferSource(), out = context.createGain(), length = buffer.duration / pitch / ((1 + slide) / 2); source.buffer = buffer; out.gain.value = gain;
  source.playbackRate.setValueAtTime(pitch, t); source.playbackRate.linearRampToValueAtTime(pitch * slide, t + length);
  let tremble = null; if (shake) { tremble = context.createOscillator(); const depth = context.createGain(); tremble.frequency.value = shake[0]; depth.gain.value = shake[1]; tremble.connect(depth).connect(source.detune); tremble.start(t); }
  source.connect(out).connect(context.createDynamicsCompressor()).connect(context.destination); source.start(t);
  const mine = playing = { stop() { out.gain.setTargetAtTime(0, context.currentTime, 0.02); source.stop(context.currentTime + 0.1); } };
  source.onended = () => { tremble?.stop(); out.disconnect(); if (playing === mine) playing = null; };
  return length;
}
function hush() { playing?.stop(); playing = null; }

const DO = {
  sfx: ({ name, args, volume }) => { Sfx.set(volume * 100, volume * 100); Sfx.play(name, ...args); return {}; },
  hush: () => { Sfx.hush(); return {}; },
  status: () => status,
  load: () => { load(); return status; },
  prepare: ({ lines }) => { if (status.state !== 'ready') return status; for (const job of queue.splice(0)) { clips.delete(job.name); job.no(new Error('not needed')); } for (const l of lines) clip(l).catch(() => {}); return status; },
  stop: () => { latest = null; hush(); return status; },
  fetch: ({ clips }) => { for (const id of clips) tape(id).catch(() => {}); return status; },
  async speak(line) {
    if (line.clip) {
      latest = line.id; hush();
      try { const sound = await tape(line.clip); if (latest !== line.id) return { skipped: true }; return { length: play(sound, { pitch: 1, gain: line.gain }), levels: loudness(sound) }; } catch (e) { return { error: e.message }; }
    }
    if (status.state !== 'ready') return status;
    latest = line.id; hush();
    try { const sound = await clip(line, true); if (latest !== line.id) return { state: 'ready', skipped: true }; return { state: 'ready', length: play(sound, line), levels: loudness(sound) }; }
    catch (e) { return { ...status, error: e.message, skipped: true }; }
  },
};
// Give the memory back after ten quiet minutes.
let rest = 0; const touch = () => { clearTimeout(rest); rest = setTimeout(() => close(), 600_000); }; touch();
chrome.runtime.onMessage.addListener((m, sender, answer) => { if (m.target !== 'engine' || !DO[m.do]) return; touch(); Promise.resolve(DO[m.do](m)).then(answer); return true; });
