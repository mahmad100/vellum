// The Foreman's sound effects, generated on the fly. Each sound gets an audio context, an output and a start time.
// The tune he whistles while sweeping: [pitch, start, length], in seconds.
const WHISTLE = [[988, 0, 0.5], [1175, 0.55, 0.3], [1319, 0.9, 0.75], [1175, 1.75, 0.28], [988, 2.08, 0.28], [880, 2.4, 0.95]];
// How round his mouth is at a moment of the tune, from 0 (closed) to 1. High notes make a smaller hole, long ones a bigger one.
function whistleMouth(seconds) {
  for (const [pitch, start, length] of WHISTLE) {
    const p = (seconds - start) / length;
    if (p >= 0 && p <= 1) return Math.min(1, Math.sin(p * Math.PI) ** 0.6 * (0.45 + length * 0.75) * (1000 / pitch) ** 0.7);
  }
  return 0;
}

const SOUNDS = (() => {
  const TINY = 0.0001, rand = (a, b) => a + Math.random() * (b - a);
  // Volume that swells to a peak and dies away.
  function fade(c, out, t, peak, length, attack = 0.008) {
    const v = c.createGain();
    v.gain.setValueAtTime(TINY, t); v.gain.exponentialRampToValueAtTime(peak, t + attack); v.gain.exponentialRampToValueAtTime(TINY, t + length);
    v.connect(out); return v;
  }
  function filter(c, out, type, frequency, q = 0.7) { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = q; f.connect(out); return f; }
  // Filtered noise: cracks, booms, whooshes.
  function noise(c, out, t, { type = 'bandpass', from, to = from, q = 0.8, peak, length, attack }) {
    const size = Math.ceil(c.sampleRate * length), buffer = c.createBuffer(1, size, c.sampleRate), data = buffer.getChannelData(0), source = c.createBufferSource();
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const f = filter(c, fade(c, out, t, peak, length, attack), type, from, q);
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
    source.buffer = buffer; source.connect(f); source.start(t);
  }
  // A pitched note that can slide and wobble. soft is a low-pass cutoff that takes the buzz off.
  function tone(c, out, t, { type = 'sine', from, to = from, peak, length, attack, wobble = 0, rate = 6, soft }) {
    const o = c.createOscillator(), end = fade(c, out, t, peak, length, attack);
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    if (wobble) { const w = c.createOscillator(), depth = c.createGain(); w.frequency.value = rate; depth.gain.value = wobble; w.connect(depth).connect(o.frequency); w.start(t); w.stop(t + length); }
    o.connect(soft ? filter(c, end, 'lowpass', soft) : end); o.start(t); o.stop(t + length);
  }
  // A plucked string: a burst of noise that rings through a short, slowly dulling loop.
  function pluck(c, out, t, frequency, peak, length = 1.6) {
    const rate = c.sampleRate, size = Math.ceil(rate * length), period = Math.round(rate / frequency), buffer = c.createBuffer(1, size, rate), d = buffer.getChannelData(0), source = c.createBufferSource(), v = c.createGain();
    let smooth = 0;
    for (let i = 0; i < size; i++) d[i] = i < period ? (smooth = smooth * 0.5 + (Math.random() - 0.5)) : (d[i - period] + d[Math.max(0, i - period - 1)]) * 0.498;
    v.gain.setValueAtTime(peak, t); v.gain.setValueAtTime(peak, t + length * 0.7); v.gain.linearRampToValueAtTime(0, t + length);
    source.buffer = buffer; source.connect(v).connect(out); source.start(t);
  }
  // A wordless voice: a buzz shaped by the two resonances of a mouth. `open` is how open the mouth is, in hertz.
  function vowel(c, out, t, { from, to = from, open = 700, peak, length, attack = 0.03, wobble = 0, rate = 7 }) {
    for (const [hz, k] of [[open, 1], [open * 2.3, 0.5]]) tone(c, filter(c, out, 'bandpass', hz, 2.2), t, { type: 'sawtooth', from, to, peak: peak * k, length, attack, wobble, rate });
  }
  // A little lamb: a soft, woolly voice behind a mouth that opens and closes. shake is how much it trembles, like a bleat.
  function bleat(c, out, t, { from, to = from, open = 800, peak, length, shake = 0.3, rate = 9 }) {
    const wool = filter(c, fade(c, out, t, peak * 0.45, length, Math.min(0.06, length * 0.3)), 'lowpass', 1500, 0.4), trem = c.createGain(), lfo = c.createOscillator(), deep = c.createGain(), bend = c.createGain(), mouth = filter(c, trem, 'bandpass', 380, 0.9);
    mouth.frequency.setValueAtTime(380, t); mouth.frequency.linearRampToValueAtTime(open, t + length * 0.35); mouth.frequency.linearRampToValueAtTime(420, t + length); // m-eh-m
    trem.gain.value = 1 - shake / 2; trem.connect(wool); lfo.frequency.value = rate; deep.gain.setValueAtTime(0, t); deep.gain.linearRampToValueAtTime(shake / 2, t + length * 0.4); lfo.connect(deep).connect(trem.gain); bend.gain.value = from * shake * 0.05; lfo.connect(bend);
    for (const [type, k] of [['triangle', 1], ['sawtooth', 0.28]]) { const o = c.createOscillator(), v = c.createGain(); v.gain.value = k; o.type = type; o.frequency.setValueAtTime(from * 0.94, t); o.frequency.exponentialRampToValueAtTime(from, t + length * 0.25); o.frequency.exponentialRampToValueAtTime(to, t + length); bend.connect(o.frequency); o.connect(v).connect(mouth); o.start(t); o.stop(t + length); }
    lfo.start(t); lfo.stop(t + length);
  }
  // Slow, absent-minded whistling: one voice sliding from note to note, with some breath in it.
  function whistle(c, out, t) {
    const o = c.createOscillator(), v = c.createGain(), w = c.createOscillator(), depth = c.createGain();
    v.gain.setValueAtTime(0, t); o.frequency.setValueAtTime(WHISTLE[0][0] * 0.94, t); w.frequency.value = 5.2; depth.gain.setValueAtTime(2, t);
    for (const [f, at, length] of WHISTLE) {
      const s = t + at; o.frequency.setTargetAtTime(f * rand(0.996, 1.004), s, 0.035); v.gain.setTargetAtTime(0.26, s, 0.035); v.gain.setTargetAtTime(length > 0.6 ? 0.2 : 0.03, s + length * 0.8, 0.05); depth.gain.setTargetAtTime(length > 0.6 ? 13 : 3, s + 0.2, 0.12);
      noise(c, out, s, { from: f * 1.6, q: 1.2, peak: 0.035, length: length + 0.05, attack: 0.05 });
    }
    v.gain.setTargetAtTime(0, t + 3.25, 0.07); w.connect(depth).connect(o.frequency); o.connect(v).connect(out); o.start(t); w.start(t); o.stop(t + 3.8); w.stop(t + 3.8);
  }
  return {
    pop: (c, o, t) => tone(c, o, t, { from: 340, to: 720, peak: 0.28, length: 0.11 }),
    whoosh: (c, o, t) => noise(c, o, t, { from: 350, to: 1900, q: 1.1, peak: 0.6, length: 0.3, attack: 0.16 }),
    crack: (c, o, t) => { noise(c, o, t, { from: 3200, to: 1400, q: 0.5, peak: 0.85, length: 0.11, attack: 0.002 }); tone(c, o, t, { from: 420, to: 110, peak: 0.25, length: 0.12, attack: 0.002 }); },
    charge: (c, o, t) => { for (const k of [1, 1.5, 2.01]) tone(c, o, t, { type: 'triangle', from: 80 * k, to: 420 * k, peak: 0.16, length: 1.65, attack: 1.4, wobble: 7, rate: 9 }); },
    megaCrack: (c, o, t) => {
      noise(c, o, t, { from: 2600, to: 700, q: 0.4, peak: 0.95, length: 0.3, attack: 0.002 }); tone(c, o, t, { from: 120, to: 34, peak: 0.8, length: 1.1 });
      for (let i = 0; i < 14; i++) tone(c, o, t + 0.1 + rand(0, 0.9), { from: rand(1900, 4200), peak: 0.045, length: 0.4 }); // falling glass
    },
    planes: (c, o, t) => { for (const f of [82, 84.5, 123]) tone(c, o, t, { type: 'sawtooth', from: f * 1.18, to: f * 0.82, peak: 0.17, length: 4.1, attack: 1.9, wobble: 2, rate: 17, soft: 520 }); tone(c, o, t + 0.8, { from: 1300, to: 420, peak: 0.05, length: 1.2, attack: 0.25 }); },
    boom: (c, o, t) => { noise(c, o, t, { type: 'lowpass', from: 900, to: 60, peak: 0.75, length: 1 }); tone(c, o, t, { from: 90, to: 30, peak: 0.7, length: 0.7 }); },
    fuse: (c, o, t) => noise(c, o, t, { from: 4200, to: 6200, q: 0.6, peak: 0.16, length: 1.35, attack: 0.2 }),
    thud: (c, o, t) => { tone(c, o, t, { from: 190, to: 70, peak: 0.6, length: 0.16 }); noise(c, o, t, { from: 900, peak: 0.25, length: 0.05 }); },
    hoof: (c, o, t) => { tone(c, o, t, { from: rand(250, 330), to: 130, peak: 0.42, length: 0.1 }); noise(c, o, t, { from: 750, peak: 0.2, length: 0.05 }); },
    whinny: (c, o, t) => { const mouth = filter(c, o, 'bandpass', 1500, 0.8); tone(c, mouth, t, { type: 'sawtooth', from: 1000, to: 430, peak: 0.42, length: 1.15, attack: 0.09, wobble: 85, rate: 11 }); noise(c, o, t + 0.95, { from: 500, to: 260, q: 1.5, peak: 0.3, length: 0.35, attack: 0.08 }); },
    swirl: (c, o, t) => { for (let i = 0; i < 6; i++) noise(c, o, t + i * 0.25, { from: 420, to: 900, q: 1.6, peak: 0.9, length: 0.27, attack: 0.13 }); },
    creak: (c, o, t) => tone(c, filter(c, o, 'bandpass', 700, 2.5), t, { type: 'sawtooth', from: 95, to: 165, peak: 0.6, length: 0.42, attack: 0.15, wobble: 14, rate: 27 }),
    sizzle: (c, o, t) => noise(c, o, t, { from: 5200, to: 2600, q: 0.5, peak: 0.26, length: 1.3, attack: 0.03 }),
    guitar: (c, o, t) => [[98, 196, 247, 294], [131, 196, 262, 330], [147, 220, 294, 370], [98, 196, 247, 392]].forEach((chord, bar) => [0, 1, 2, 3, 2, 1].forEach((s, i) => pluck(c, o, t + bar * 1.5 + i * 0.25, chord[s], 0.3))),
    call: (c, o, t) => { tone(c, o, t, { from: 1150, to: 1750, peak: 0.26, length: 0.24, attack: 0.04 }); tone(c, o, t + 0.26, { from: 1800, to: 1050, peak: 0.26, length: 0.42, attack: 0.05 }); },
    tick: (c, o, t) => { tone(c, o, t, { from: 660, peak: 0.24, length: 0.35 }); tone(c, o, t, { from: 1320, peak: 0.06, length: 0.2 }); },
    shot: (c, o, t) => { noise(c, o, t, { type: 'lowpass', from: 3600, to: 180, peak: 0.95, length: 0.45, attack: 0.002 }); tone(c, o, t, { from: 150, to: 45, peak: 0.5, length: 0.25 }); },
    sadTrombone: (c, o, t) => [233, 220, 208, 196].forEach((f, i) => tone(c, o, t + i * 0.34, { type: 'sawtooth', from: f, to: i === 3 ? f * 0.88 : f * 0.985, peak: 0.36, length: i === 3 ? 1.2 : 0.36, attack: 0.06, wobble: i === 3 ? 6 : 1, soft: 900 })),
    fanfare: (c, o, t) => [[392, 0, 0.2], [523, 0.16, 0.2], [659, 0.32, 0.2], [784, 0.48, 0.9], [523, 0.48, 0.9], [659, 0.48, 0.9]].forEach(([f, at, length]) => tone(c, o, t + at, { type: 'sawtooth', from: f, peak: 0.3, length, attack: 0.02, wobble: 2, soft: 2200 })),
    whistle,
    shing: (c, o, t) => { for (const [f, k] of [[2100, 0.09], [3150, 0.07], [4700, 0.04]]) tone(c, o, t, { from: f * 0.8, to: f, peak: k, length: 0.9, attack: 0.09 }); noise(c, o, t, { from: 3000, to: 6500, q: 1.2, peak: 0.2, length: 0.28, attack: 0.12 }); },
    slice: (c, o, t) => { noise(c, o, t, { from: 5200, to: 900, q: 0.7, peak: 0.55, length: 0.22, attack: 0.01 }); tone(c, o, t + 0.02, { from: 2600, to: 1900, peak: 0.07, length: 0.6 }); },
    stab: (c, o, t) => { noise(c, o, t, { from: 1500, to: 350, q: 0.8, peak: 0.45, length: 0.12, attack: 0.004 }); tone(c, o, t, { from: 180, to: 65, peak: 0.55, length: 0.17 }); },
    swell: (c, o, t) => tone(c, o, t, { from: 110, to: 330, peak: 0.34, length: 0.95, attack: 0.55, wobble: 14, rate: 9 }),
    slap: (c, o, t) => { noise(c, o, t, { from: 1900, to: 750, q: 0.45, peak: 1, length: 0.13, attack: 0.002 }); tone(c, o, t, { from: 260, to: 90, peak: 0.5, length: 0.13 }); noise(c, o, t + 0.09, { from: 900, to: 500, q: 0.8, peak: 0.16, length: 0.25 }); },
    engine: (c, o, t) => { for (const f of [46, 69, 93]) tone(c, o, t, { type: 'sawtooth', from: f * 1.7, to: f, peak: 0.3, length: 1.5, attack: 0.2, wobble: 5, rate: 15, soft: 380 }); },
    screech: (c, o, t) => { tone(c, filter(c, o, 'bandpass', 1500, 1.4), t, { type: 'sawtooth', from: 1250, to: 820, peak: 0.24, length: 0.65, attack: 0.05, wobble: 45, rate: 31 }); noise(c, o, t, { from: 2300, to: 1300, q: 1, peak: 0.24, length: 0.6, attack: 0.05 }); },
    peelout: (c, o, t) => { noise(c, o, t, { from: 1300, to: 2300, q: 1, peak: 0.26, length: 0.75, attack: 0.06 }); for (const f of [55, 82, 110]) tone(c, o, t, { type: 'sawtooth', from: f, to: f * 2.6, peak: 0.3, length: 1.7, attack: 0.25, wobble: 6, rate: 19, soft: 520 }); },
    honk: (c, o, t) => { for (const at of [0, 0.19]) for (const f of [349, 440]) tone(c, o, t + at, { type: 'sawtooth', from: f, peak: 0.24, length: at ? 0.36 : 0.13, attack: 0.012, soft: 1300 }); },
    horn: (c, o, t) => { for (const f of [98, 124, 147]) tone(c, o, t, { type: 'sawtooth', from: f, to: f * 0.98, peak: 0.3, length: 1.5, attack: 0.12, soft: 480 }); },
    cannon: (c, o, t) => { noise(c, o, t, { type: 'lowpass', from: 1400, to: 90, peak: 0.8, length: 0.5, attack: 0.003 }); tone(c, o, t, { from: 130, to: 38, peak: 0.6, length: 0.4 }); },
    flyby: (c, o, t) => { for (const f of [92, 95, 138]) tone(c, o, t, { type: 'sawtooth', from: f * 1.25, to: f * 0.75, peak: 0.24, length: 3, attack: 1.2, wobble: 2, rate: 17, soft: 560 }); },
    chopper: (c, o, t) => { for (let i = 0; i < 46; i++) { const k = Math.sin(((i + 1) / 47) * Math.PI) ** 0.6; noise(c, o, t + i * 0.092, { from: 240, to: 110, q: 0.9, peak: 0.05 + 1.9 * k, length: 0.085, attack: 0.012 }); } },
    gun: (c, o, t) => { noise(c, o, t, { from: 1700, to: 500, q: 0.6, peak: 0.4, length: 0.08, attack: 0.002 }); tone(c, o, t, { from: 210, to: 80, peak: 0.25, length: 0.07 }); },
    pistol: (c, o, t) => { noise(c, o, t, { type: 'lowpass', from: 3200, to: 260, peak: 0.6, length: 0.26, attack: 0.002 }); tone(c, o, t, { from: 170, to: 55, peak: 0.35, length: 0.16 }); },
    ping: (c, o, t) => { const f = rand(1500, 2300); tone(c, o, t, { from: f, to: f * 0.55, peak: 0.16, length: 0.4, attack: 0.003 }); },
    sprout: (c, o, t) => { tone(c, o, t, { from: 130, to: 520, peak: 0.32, length: 0.5, attack: 0.1, wobble: 18, rate: 13 }); noise(c, o, t + 0.25, { from: 2200, to: 3800, q: 0.6, peak: 0.2, length: 0.5, attack: 0.15 }); },
    missile: (c, o, t) => { noise(c, o, t, { from: 260, to: 1100, q: 0.5, peak: 0.6, length: 1.4, attack: 0.35 }); tone(c, o, t + 1.7, { from: 1700, to: 380, peak: 0.16, length: 1.2, attack: 0.4 }); },
    nuke: (c, o, t) => { noise(c, o, t, { type: 'lowpass', from: 1500, to: 45, peak: 1, length: 4, attack: 0.01 }); noise(c, o, t + 0.25, { type: 'lowpass', from: 320, to: 60, peak: 0.9, length: 3.6, attack: 0.7 }); tone(c, o, t, { from: 72, to: 24, peak: 0.9, length: 2.4, attack: 0.02 }); },
    clink: (c, o, t) => { const f = rand(1300, 1900); tone(c, o, t, { from: f, peak: 0.13, length: 0.28, attack: 0.003 }); tone(c, o, t, { from: f * 2.4, peak: 0.04, length: 0.14, attack: 0.003 }); },
    sweep: (c, o, t) => noise(c, o, t, { from: 1500, to: 3200, q: 0.6, peak: 0.16, length: 0.34, attack: 0.14 }),
    snore: (c, o, t) => { noise(c, o, t, { from: 150, to: 290, q: 3.5, peak: 3, length: 0.75, attack: 0.5 }); noise(c, o, t + 0.78, { from: 850, to: 450, q: 2, peak: 0.2, length: 0.55, attack: 0.18 }); },
    // A sleazy, slow saxophone lick.
    sax: (c, o, t) => {
      const horn = filter(c, filter(c, o, 'peaking', 1100, 1.2), 'lowpass', 2100, 1.4);
      for (const [f, at, length, bend] of [[294, 0, 0.3, 0.94], [349, 0.27, 0.26, 1], [440, 0.5, 0.95, 0.9], [392, 1.42, 0.24, 1], [349, 1.63, 0.26, 1], [311, 1.86, 0.3, 1], [294, 2.12, 1.25, 1.06]]) {
        for (const [k, peak] of [[1, 0.36], [1.004, 0.22]]) { const osc = c.createOscillator(), v = fade(c, horn, t + at, peak, length + 0.08, 0.05), w = c.createOscillator(), depth = c.createGain(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f * k * bend, t + at); osc.frequency.setTargetAtTime(f * k, t + at, 0.06); w.frequency.value = 5.4; depth.gain.setValueAtTime(0, t + at); depth.gain.linearRampToValueAtTime(f * 0.014, t + at + length); w.connect(depth).connect(osc.frequency); osc.connect(v); osc.start(t + at); w.start(t + at); osc.stop(t + at + length + 0.1); w.stop(t + at + length + 0.1); }
        noise(c, o, t + at, { from: f * 5, q: 0.8, peak: 0.02, length, attack: 0.04 });
      }
    },
    // Dun dun DUNNN: a soap-opera organ after a shocking line.
    organ: (c, o, t) => {
      const pipes = filter(c, o, 'lowpass', 1900, 0.8);
      for (const [at, length, notes, peak] of [[0, 0.2, [147, 175, 220], 0.12], [0.26, 0.2, [147, 175, 220], 0.12], [0.54, 1.7, [104, 147, 208, 247, 294], 0.13]]) for (const n of notes) for (const [k, part] of [[1, 1], [2, 0.5], [3.01, 0.22]]) tone(c, pipes, t + at, { type: 'triangle', from: n * k, peak: peak * part, length, attack: 0.02 });
    },
    // Bow-chicka-wow-wow: a funky guitar through a wah pedal.
    wah: (c, o, t) => {
      const strum = (at, length, from, to, peak, chord = [196, 247, 294, 349]) => { const f = filter(c, o, 'bandpass', from, 3.2); f.frequency.setValueAtTime(from, t + at); f.frequency.exponentialRampToValueAtTime(to, t + at + length * 0.55); f.frequency.exponentialRampToValueAtTime(from, t + at + length); for (const n of chord) tone(c, f, t + at, { type: 'sawtooth', from: n, peak, length, attack: 0.012 }); };
      strum(0, 0.34, 420, 900, 0.34, [98, 147, 196]); strum(0.36, 0.07, 1700, 1900, 0.3); strum(0.5, 0.07, 1500, 1700, 0.3); strum(0.68, 0.5, 420, 1900, 0.36); strum(1.24, 0.75, 380, 2100, 0.36);
      for (const [at, f] of [[0, 98], [0.68, 73], [1.24, 98]]) tone(c, o, t + at, { type: 'triangle', from: f, peak: 0.34, length: 0.42, soft: 420 });
    },
    // The needle gets dragged off the record.
    scratch: (c, o, t) => { noise(c, o, t, { from: 900, to: 3600, q: 1.6, peak: 0.7, length: 0.16, attack: 0.02 }); noise(c, o, t + 0.15, { from: 3800, to: 500, q: 1.6, peak: 0.8, length: 0.32, attack: 0.02 }); tone(c, filter(c, o, 'bandpass', 1200, 1), t + 0.02, { type: 'sawtooth', from: 280, to: 1100, peak: 0.25, length: 0.14 }); tone(c, filter(c, o, 'bandpass', 1200, 1), t + 0.16, { type: 'sawtooth', from: 1200, to: 120, peak: 0.28, length: 0.3 }); },
    // An old spring, down or up.
    squeak: (c, o, t, up) => tone(c, filter(c, o, 'bandpass', 1500, 1.6), t, { type: 'sawtooth', from: up ? 760 : 1050, to: up ? 1180 : 690, peak: 0.55, length: 0.2, attack: 0.04, wobble: 26, rate: 38 }),
    // ---- The event itself. p is the pitch of whoever plays it: high for the heroine, low for the accountant. ----
    wake: (c, o, t, p = 1) => { tone(c, o, t, { from: 190 * p, to: 640 * p, peak: 0.26, length: 0.17, wobble: 30, rate: 22 }); tone(c, o, t + 0.13, { from: 880 * p, peak: 0.1, length: 0.16 }); },
    tuck: (c, o, t, p = 1) => tone(c, o, t, { from: 620 * p, to: 170 * p, peak: 0.2, length: 0.16 }),
    gulp: (c, o, t, p = 1) => { tone(c, o, t, { from: 270 * p, to: 130 * p, peak: 0.36, length: 0.13 }); tone(c, o, t + 0.13, { from: 150 * p, to: 360 * p, peak: 0.3, length: 0.12 }); },
    chatter: (c, o, t, p = 1) => { for (let i = 0; i < 11; i++) noise(c, o, t + i * 0.062, { from: i % 2 ? 2300 : 3000, q: 3, peak: 0.55, length: 0.035, attack: 0.002 }); vowel(c, o, t + 0.05, { from: 430 * p, to: 390 * p, open: 480, peak: 0.16, length: 0.65, attack: 0.1, wobble: 26, rate: 15 }); },
    yelp: (c, o, t, p = 1) => { vowel(c, o, t, { from: 400 * p, to: 720 * p, open: 850, peak: 0.5, length: 0.11, attack: 0.01 }); vowel(c, o, t + 0.08, { from: 720 * p, to: 330 * p, open: 900, peak: 0.5, length: 0.26, attack: 0.02 }); },
    sob: (c, o, t, p = 1) => { for (const at of [0, 0.17]) noise(c, o, t + at, { from: 1500, to: 3000, q: 1.6, peak: 0.24, length: 0.14, attack: 0.08 }); [0.42, 0.72, 0.98].forEach((at, i) => vowel(c, o, t + at, { from: (520 - i * 45) * p, to: (400 - i * 45) * p, open: 620, peak: 0.36, length: 0.25, attack: 0.04, wobble: 16, rate: 11 })); },
    birds: (c, o, t) => { for (let i = 0; i < 6; i++) tone(c, o, t + i * 0.17 + (i % 2 ? -0.05 : 0), { from: rand(2300, 2700), to: rand(3200, 3900), peak: 0.17, length: 0.08, attack: 0.012 }); },
    grumble: (c, o, t, p = 1) => { [[0, 175], [0.2, 150], [0.36, 185]].forEach(([at, f]) => vowel(c, o, t + at, { from: f * p, to: f * 0.82 * p, open: 430, peak: 0.42, length: 0.19, wobble: 14, rate: 27 })); noise(c, o, t + 0.55, { from: 3600, to: 5200, q: 0.7, peak: 0.12, length: 0.4, attack: 0.04 }); }, // and steam
    gasp: (c, o, t, p = 1) => { noise(c, o, t, { from: 700, to: 2700, q: 1.3, peak: 0.42, length: 0.36, attack: 0.26 }); vowel(c, o, t + 0.05, { from: 420 * p, to: 640 * p, open: 900, peak: 0.16, length: 0.3, attack: 0.2 }); },
    giggle: (c, o, t, p = 1) => { for (let i = 0; i < 5; i++) vowel(c, o, t + i * 0.115, { from: (590 + (i % 2) * 70 - i * 18) * p, to: (490 - i * 18) * p, open: 780, peak: 0.36, length: 0.1, attack: 0.012 }); },
    sparkle: (c, o, t) => [1568, 2093, 2637, 3136].forEach((f, i) => tone(c, o, t + i * 0.075, { from: f, peak: 0.075, length: 0.5, attack: 0.004 })),
    sigh: (c, o, t, p = 1) => { vowel(c, o, t, { from: 390 * p, to: 240 * p, open: 560, peak: 0.24, length: 0.75, attack: 0.14 }); noise(c, o, t + 0.1, { from: 1100, to: 600, q: 0.9, peak: 0.07, length: 0.7, attack: 0.2 }); },
    strain: (c, o, t, p = 1) => vowel(c, o, t, { from: 200 * p, to: 290 * p, open: 400, peak: 0.44, length: 0.6, attack: 0.12, wobble: 13, rate: 21 }),
    // Off it goes, and down it comes. k is how hard, 0 to 1: heavier landings are lower, longer and louder.
    launch: (c, o, t, k = 0.5) => { tone(c, o, t, { from: 330, to: 620 + 800 * k, peak: 0.13, length: 0.2 + 0.2 * k, attack: 0.03, wobble: 12, rate: 9 }); noise(c, o, t, { from: 500, to: 1900, q: 1, peak: 0.2 * k, length: 0.25, attack: 0.08 }); },
    land: (c, o, t, k = 0.5) => { tone(c, o, t, { from: 230 - 80 * k, to: 80 - 30 * k, peak: 0.2 + 0.45 * k, length: 0.12 + 0.12 * k, attack: 0.003 }); noise(c, o, t, { type: 'lowpass', from: 1200, to: 200, peak: 0.1 + 0.3 * k, length: 0.09 + 0.1 * k, attack: 0.003 }); tone(c, o, t + 0.03, { type: 'triangle', from: 210 - 60 * k, to: 150 - 45 * k, peak: 0.12 + 0.08 * k, length: 0.22 + 0.2 * k, wobble: 34, rate: 13 }); }, // with a boing in it
    // ---- The huge keyboard he types along on. ----
    // A soft, deep "thock": the cap hits the board, the case hums along, and the key ticks as it comes back up.
    // The key hits the bottom, with a little body under it, and clicks again on the way up.
    keyClack: (c, o, t) => { const k = rand(0.94, 1.07); noise(c, o, t, { from: 2600 * k, to: 1500, q: 0.8, peak: 0.5, length: 0.03, attack: 0.001 }); noise(c, o, t, { from: 620 * k, to: 380, q: 1.1, peak: 0.5, length: 0.045, attack: 0.001 }); tone(c, o, t, { from: 150 * k, to: 95, peak: 0.09, length: 0.04, attack: 0.002 }); noise(c, o, t + 0.07, { from: 3600 * k, q: 1.4, peak: 0.13, length: 0.016, attack: 0.001 }); },
    keyType: (c, o, t) => { noise(c, o, t, { from: rand(3000, 3900), to: 1500, q: 0.8, peak: 0.42, length: 0.035, attack: 0.001 }); tone(c, o, t, { type: 'triangle', from: 330, to: 95, peak: 0.28, length: 0.06, attack: 0.002 }); },
    keyBell: (c, o, t) => { tone(c, o, t, { from: 2350, peak: 0.07, length: 0.9, attack: 0.002 }); tone(c, o, t, { from: 4700, peak: 0.02, length: 0.5, attack: 0.002 }); },
    keyBanjo: (c, o, t) => pluck(c, o, t, [196, 247, 294, 330, 392, 494, 587][Math.floor(rand(0, 7))], 0.2, 0.7),
    keyQuack: (c, o, t) => { const f = rand(330, 440); vowel(c, o, t, { from: f * 1.15, to: f * 0.72, open: 1050, peak: 0.42, length: 0.14, attack: 0.012, wobble: 24, rate: 46 }); },
    keyToot: (c, o, t) => { const f = rand(72, 135); tone(c, filter(c, o, 'bandpass', 420, 0.9), t, { type: 'sawtooth', from: f, to: f * rand(0.7, 1.35), peak: 0.38, length: rand(0.12, 0.34), attack: 0.012, wobble: f * 0.22, rate: rand(24, 38) }); },
    knock: (c, o, t) => { tone(c, o, t, { from: 420, to: 190, peak: 0.5, length: 0.08, attack: 0.002 }); tone(c, o, t, { from: 1450, to: 1200, peak: 0.12, length: 0.16, attack: 0.002 }); noise(c, o, t, { from: 1800, peak: 0.25, length: 0.03, attack: 0.001 }); },
    // ---- The baby cowboy ----
    rip: (c, o, t) => { for (let i = 0; i < 9; i++) noise(c, o, t + i * 0.019, { from: 1700 + i * 260, q: 1.3, peak: 0.5, length: 0.024, attack: 0.001 }); tone(c, o, t + 0.17, { from: 260, to: 900, peak: 0.3, length: 0.12, attack: 0.004 }); },
    stretch: (c, o, t) => tone(c, o, t, { type: 'triangle', from: 210, to: 430, peak: 0.2, length: 0.3, attack: 0.07, wobble: 9, rate: 24, soft: 900 }),
    boing: (c, o, t, k = 1) => { tone(c, o, t, { from: 170 * k + 40, to: 340 * k + 50, peak: 0.19, length: 0.26, attack: 0.012, wobble: 26, rate: 17 }); },
    // A puff of magic, with a little run of bells: up when he gets small, down when he grows again.
    poof: (c, o, t, up = 1) => { noise(c, o, t, { type: 'lowpass', from: 2600, to: 240, peak: 0.42, length: 0.42, attack: 0.012 }); const bells = [784, 988, 1175, 1568, 1976]; (up > 0.5 ? bells : [...bells].reverse()).forEach((f, i) => { tone(c, o, t + 0.05 + i * 0.055, { from: f, peak: 0.1, length: 0.42, attack: 0.003 }); tone(c, o, t + 0.05 + i * 0.055, { from: f * 3, peak: 0.018, length: 0.18, attack: 0.002 }); }); },
    unfold: (c, o, t) => { tone(c, o, t, { from: 150, to: 620, peak: 0.26, length: 0.36, attack: 0.05, wobble: 16, rate: 15 }); for (let i = 0; i < 8; i++) noise(c, o, t + 0.1 + i * 0.034, { from: 1300 + i * 120, q: 1.8, peak: 0.24, length: 0.02, attack: 0.001 }); tone(c, o, t + 0.42, { from: 150, to: 82, peak: 0.42, length: 0.13, attack: 0.003 }); },
    // "Nyah nyah nyah-nyah nyah", the tune every child knows.
    nyah: (c, o, t) => [[392, 0, 0.2], [330, 0.23, 0.2], [440, 0.46, 0.13], [392, 0.6, 0.18], [330, 0.82, 0.42]].forEach(([f, at, length], i) => bleat(c, o, t + at, { from: f, to: f * 1.03, open: 950, peak: 0.6, length: length + 0.03, shake: i === 4 ? 0.55 : 0.1 })),
    raspberry: (c, o, t) => { for (let i = 0; i < 26; i++) { const k = Math.sin(((i + 1) / 27) * Math.PI) ** 0.5; noise(c, o, t + i * 0.033 + rand(0, 0.006), { from: rand(330, 520), to: 240, q: 1, peak: 0.1 + 0.62 * k, length: 0.027, attack: 0.003 }); } },
    wail: (c, o, t) => [[0, 0.8], [1, 0.65], [1.8, 1.1]].forEach(([at, length], i) => { bleat(c, o, t + at, { from: 470 + i * 25, to: 330 - i * 10, open: 980, peak: 0.7, length, shake: 0.7, rate: 7.5 }); noise(c, o, t + at + length, { from: 700, to: 1300, q: 1.2, peak: 0.05, length: 0.14, attack: 0.09 }); }), // sobs, and sniffs in between
    suck: (c, o, t) => { for (const at of [0, 0.19]) { noise(c, o, t + at, { from: 900, to: 1700, q: 3, peak: 0.13, length: 0.07, attack: 0.03 }); tone(c, o, t + at + 0.06, { from: 330, to: 520, peak: 0.06, length: 0.04, attack: 0.004 }); } },
    squirt: (c, o, t) => { noise(c, o, t, { from: 2400, to: 4200, q: 1.1, peak: 0.24, length: 0.2, attack: 0.02 }); tone(c, o, t, { from: 620, to: 1250, peak: 0.07, length: 0.12, attack: 0.01 }); },
    splat: (c, o, t) => { noise(c, o, t, { type: 'lowpass', from: 1500, to: 260, peak: 0.36, length: 0.12, attack: 0.002 }); tone(c, o, t + 0.02, { from: 520, to: 190, peak: 0.14, length: 0.1, attack: 0.004 }); },
    // The baby has no words, only bleats and hums: one for every few letters, and how he feels is in the tune.
    babble: (c, o, t, text = '', mood = 'joy') => {
      const [base, end, length, gap, most, shake] = { joy: [330, 1.12, 0.17, 0.2, 5, 0.15], sad: [345, 0.76, 0.42, 0.47, 3, 0.6], cross: [265, 0.84, 0.19, 0.22, 5, 0.3], shocked: [430, 1.22, 0.2, 0.26, 3, 0.2], sleepy: [235, 0.86, 0.45, 0.6, 2, 0.1] }[mood] ?? [330, 1.12, 0.17, 0.2, 5, 0.15];
      const count = Math.min(most, Math.max(2, Math.round(String(text).length / 7)));
      for (let i = 0; i < count; i++) { const last = i === count - 1, f = base * rand(0.93, 1.08) * (i % 2 ? 1.08 : 1); bleat(c, o, t + i * gap + rand(0, 0.02), { from: f, to: f * (last || mood !== 'joy' ? end : rand(0.93, 1.05)), open: rand(620, 980), peak: 0.62, length: length * (last ? 1.9 : 1), shake: last ? Math.max(0.5, shake) : shake }); }
    },
    paper: (c, o, t) => { noise(c, o, t, { from: 1500, to: 2600, q: 0.9, peak: 0.13, length: 0.07, attack: 0.015 }); noise(c, o, t + 0.06, { from: 2200, to: 1100, q: 0.9, peak: 0.1, length: 0.09, attack: 0.02 }); },
    tap: (c, o, t) => { tone(c, o, t, { from: 260, to: 150, peak: 0.14, length: 0.07, attack: 0.004 }); noise(c, o, t, { from: 1100, peak: 0.08, length: 0.03, attack: 0.002 }); },
// A soap film bursting is hardly more than a tick; big ones are a little lower.
    bubble: (c, o, t, r = 18) => { noise(c, o, t, { from: 5200 - r * 45, to: 2400, q: 1.2, peak: 0.13, length: 0.022, attack: 0.001 }); tone(c, o, t, { from: 1250 - r * 14, to: 1900 - r * 20, peak: 0.05, length: 0.035, attack: 0.002 }); },
    breath: (c, o, t, long = 1) => { noise(c, o, t, { from: 620, to: 480, q: 0.7, peak: 0.13, length: long, attack: Math.min(0.2, long * 0.3) }); noise(c, o, t, { from: 1900, to: 1500, q: 0.6, peak: 0.035, length: long, attack: Math.min(0.2, long * 0.3) }); },
    // Drinking: a wet pull at the teat; and then he swallows, while air glugs into the bottle.
    suckle: (c, o, t) => { noise(c, o, t, { from: 700, to: 1500, q: 2.2, peak: 0.26, length: 0.13, attack: 0.05 }); noise(c, o, t + 0.13, { from: 2300, peak: 0.13, length: 0.018, attack: 0.002 }); },
    swig: (c, o, t) => { tone(c, o, t, { from: 185, to: 96, peak: 0.24, length: 0.1, attack: 0.015 }); noise(c, o, t, { type: 'lowpass', from: 420, to: 180, peak: 0.12, length: 0.09, attack: 0.01 }); for (let i = 0; i < 3; i++) { const f = rand(230, 300) + i * 38; tone(c, o, t + 0.13 + i * rand(0.07, 0.1), { from: f, to: f * 1.7, peak: 0.1 - i * 0.02, length: 0.06, attack: 0.01 }); } },
    ahh: (c, o, t) => { bleat(c, o, t, { from: 330, to: 235, open: 1050, peak: 0.5, length: 0.75, shake: 0.05 }); noise(c, o, t + 0.08, { from: 1300, to: 700, q: 0.7, peak: 0.07, length: 0.75, attack: 0.15 }); },
    bottle: (c, o, t) => { for (const [at, k] of [[0, 1], [0.11, 0.5], [0.19, 0.25]]) { for (const f of [2350, 3720, 5480]) tone(c, o, t + at, { from: f, peak: 0.05 * k, length: 0.13, attack: 0.001 }); tone(c, o, t + at, { from: 420, to: 330, peak: 0.1 * k, length: 0.04, attack: 0.002 }); } },
    // Wax over paper: a hiss that swells and dies with every movement of his hand, rough because the paper catches the crayon.
    // One call is one line: how long it takes, how often it changes direction, and how thick it is.
    crayon: (c, o, t, length = 0.3, turns = 1, width = 2.5) => {
      const rate = c.sampleRate, size = Math.ceil(rate * length), buffer = c.createBuffer(1, size, rate), d = buffer.getChannelData(0), source = c.createBufferSource(), v = c.createGain(), press = rand(0.8, 1.1); let grain = 0.5, goal = 0.5, wait = 0;
      for (let i = 0; i < size; i++) { if (--wait <= 0) { wait = rate * rand(0.0006, 0.0035); goal = Math.random() ** 1.6; } grain += (goal - grain) * 0.12; const p = i / size, speed = 0.18 + 0.82 * Math.abs(Math.sin(p * Math.PI * turns)) ** 0.6; d[i] = (Math.random() * 2 - 1) * speed * (0.25 + grain) * Math.min(1, i / 180, (size - i) / 400); }
      v.gain.value = (0.13 + Math.min(width, 6) * 0.017) * press; v.connect(o); source.buffer = buffer; const body = c.createGain(), hiss = c.createGain(); body.gain.value = 0.8; hiss.gain.value = 0.55; body.connect(v); hiss.connect(v); source.connect(filter(c, body, 'bandpass', 900 + 500 / Math.max(1, width), 0.7)); source.connect(filter(c, hiss, 'bandpass', 3400, 0.5)); source.start(t);
    },
    munch: (c, o, t) => { noise(c, o, t, { type: 'lowpass', from: 1300, to: 500, peak: 0.2, length: 0.07, attack: 0.004 }); for (const at of [0.2, 0.36, 0.52]) { noise(c, o, t + at, { from: 620, to: 950, q: 1.6, peak: 0.1, length: 0.07, attack: 0.02 }); tone(c, o, t + at + 0.05, { from: 210, to: 150, peak: 0.05, length: 0.05, attack: 0.01 }); } },
    achoo: (c, o, t) => { bleat(c, o, t, { from: 520, to: 700, open: 900, peak: 0.6, length: 0.12, shake: 0 }); noise(c, o, t + 0.1, { from: 3400, to: 900, q: 0.5, peak: 0.6, length: 0.42, attack: 0.006 }); bleat(c, o, t + 0.12, { from: 560, to: 240, open: 1200, peak: 0.9, length: 0.4, shake: 0.1 }); },
    slip: (c, o, t) => { tone(c, o, t, { from: 420, to: 1500, peak: 0.13, length: 0.2, attack: 0.01 }); noise(c, o, t, { from: 1500, to: 3200, q: 2, peak: 0.1, length: 0.16, attack: 0.02 }); },
    falling: (c, o, t) => tone(c, o, t, { from: 1500, to: 480, peak: 0.1, length: 0.6, attack: 0.03, wobble: 14, rate: 9 }),
    tada: (c, o, t) => { for (const [at, f] of [[0, 523], [0.13, 523], [0.13, 659], [0.13, 784]]) tone(c, o, t + at, { type: 'triangle', from: f, peak: 0.1, length: at ? 0.5 : 0.11, attack: 0.008 }); },
    burp: (c, o, t) => bleat(c, o, t, { from: 128, to: 92, open: 620, peak: 1.5, length: 0.6, shake: 0.85, rate: 24 }),
    ring: (c, o, t) => { for (const at of [0, 0.62]) for (let i = 0; i < 7; i++) tone(c, o, t + at + i * 0.055, { from: i % 2 ? 1175 : 988, peak: 0.09, length: 0.09, attack: 0.004 }); },
    heehee: (c, o, t) => { for (let i = 0; i < 4; i++) bleat(c, o, t + i * 0.13, { from: 430 - i * 14, to: 385 - i * 14, open: 820, peak: 0.5, length: 0.12, shake: 0 }); },
    // Soft, low nonsense, about one murmur per syllable, shaped by the two resonances of a mouth.
    mumble: (c, o, t, text = '') => { const count = Math.min(7, Math.max(1, Math.round(text.length / 4.5))), warm = filter(c, o, 'lowpass', 850, 0.5); for (let i = 0; i < count; i++) { const f = rand(108, 140) * (1 - i * 0.015), open = rand(360, 560); for (const [hz, peak] of [[open, 0.26], [open * 2.1, 0.07]]) tone(c, filter(c, warm, 'bandpass', hz, 1.8), t + i * 0.145, { type: 'triangle', from: f * 1.03, to: f * 0.93, peak: peak * 1.5, length: 0.2, attack: 0.06 }); } },
  };
})();

const Sfx = (() => {
  let context, master, room, bus, on = true, volume = 0.5, sent = false; // sent: the hidden page may still be playing something for this tab
  // Chrome keeps a page silent until you click in it. Until then, the hidden page (ai/engine.js) makes the sounds.
  const blocked = () => typeof chrome !== 'undefined' && location.protocol !== 'chrome-extension:' && navigator.userActivation?.hasBeenActive === false;
  const away = (what, more) => { try { chrome.runtime.sendMessage({ type: 'voice', do: what, ...more }).catch(() => {}); } catch { /* Vellum was updated; this page needs a refresh */ } };
  function open() {
    context = new AudioContext(); master = context.createGain(); master.gain.value = volume;
    master.connect(context.createDynamicsCompressor()).connect(context.destination); // keeps several bombs from distorting
    // A little room echo glues the sounds together.
    const size = Math.round(context.sampleRate * 0.9), echo = context.createBuffer(2, size, context.sampleRate);
    for (const side of [0, 1]) { const d = echo.getChannelData(side); let smooth = 0; for (let i = 0; i < size; i++) { smooth = smooth * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = smooth * (1 - i / size) ** 3; } }
    room = context.createConvolver(); room.buffer = echo; const wet = context.createGain(); wet.gain.value = 0.22; room.connect(wet).connect(master);
  }
  return {
    set(enabled, percent) { const was = on; on = enabled; volume = percent / 100; if (master) master.gain.value = volume; if (was && !on) this.hush(); },
    get on() { return on; },
    play(name, ...args) {
      if (!on || !volume) return;
      if (blocked()) { sent = true; return void away('sfx', { name, args: args.map((a) => (typeof a === 'string' && a.includes(' ') ? 'x'.repeat(a.length) : a)), volume }); } // a mumble only needs to know how long a line is, so its words stay in this tab
      if (!context) open();
      if (context.state === 'suspended') context.resume();
      if (!bus) { bus = context.createGain(); bus.connect(master); bus.connect(room); }
      SOUNDS[name](context, bus, context.currentTime + 0.01, ...args);
    },
    // Fades out whatever is playing or still scheduled.
    hush() { if (sent) { sent = false; away('hush'); } if (!bus) return; const old = bus; bus = null; old.gain.setTargetAtTime(0, context.currentTime, 0.03); setTimeout(() => old.disconnect(), 250); },
    rest() { context?.suspend(); }, // frees the speakers between moves
  };
})();
if (typeof module !== 'undefined') module.exports = { SOUNDS };
