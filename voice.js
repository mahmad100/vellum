// Talking. Every line moves a mouth; with voices on, it is also said out loud, by recorded voice actors (voices/, played by ai/engine.js),
// by live AI voices (also ai/engine.js) or by the Mac's voices. Everything runs on this computer. Chrome's online voices are never used: they would send the words, and your events' names, away.
const Voice = (() => {
  // Who sounds like what. The first installed name wins; pitch and speed keep them apart if they end up sharing one.
  const PARTS = {
    foreman: { names: ['Rocko', 'Ralph', 'Reed', 'Fred', 'Alex', 'Daniel'], pitch: 0.75, rate: 1.05, ai: ['am_fenrir', 0.96, 1] },
    event: { names: ['Junior', 'Kathy', 'Flo', 'Samantha'], pitch: 1.3, rate: 1.15, ai: ['af_bella', 1.1, 1.05] },
    grump: { names: ['Grandpa', 'Albert', 'Daniel'], pitch: 1, rate: 1.05, ai: ['bm_fable', 1.04, 1.05] }, // the event in Thirsty
    diva: { names: ['Grandma', 'Moira', 'Samantha'], pitch: 0.8, rate: 0.95, ai: ['bf_emma', 0.94, 0.95] }, // the event in No Shame
    button: { names: [], pitch: 1, rate: 1, ai: ['af_bella', 1, 1] }, mouse: { names: [], pitch: 1, rate: 1, ai: ['af_bella', 1, 1] }, // the baby in Cowork, a boy or a girl. Only recorded: without a recording he's silent
    rival: { names: ['Albert', 'Grandpa', 'Fred', 'Daniel'], pitch: 0.9, rate: 0.85, ai: ['bm_fable', 1, 0.92] },
    bandit: { names: ['Fred', 'Ralph', 'Daniel'], pitch: 0.6, rate: 0.95, ai: ['bm_george', 0.97, 1] },
    worker: { names: ['Eddy', 'Fred', 'Daniel'], pitch: 1.1, rate: 1.05, ai: ['am_michael', 1, 1] },
    bag: { names: ['Fred', 'Eddy', 'Daniel'], pitch: 1.25, rate: 1.05, ai: ['am_puck', 1, 1] },
    ski: { names: ['Ralph', 'Reed', 'Daniel'], pitch: 0.5, rate: 0.95, ai: ['am_michael', 0.94, 0.97] },
    bandana: { names: ['Daniel', 'Reed', 'Alex'], pitch: 0.95, rate: 1.15, ai: ['bm_george', 1, 1.05] }, // ai: voice, pitch, speed
  };
  // How a feeling sounds: speed, pitch, loudness, and noises that may slip out before the words.
  const EMOTIONS = {
    stern: [1, 0.95, 1], calm: [0.94, 1, 0.9], joy: [1.12, 1.3, 1, 'Ha ha!', 'Woo hoo!'], smug: [0.86, 0.88, 0.95, 'Heh heh heh.'], wink: [0.9, 1.12, 0.9, 'Hey, you.'], love: [0.82, 1.2, 0.85, 'Aww.', 'Mmm.'],
    hot: [0.88, 1.25, 0.9, 'Phew.', 'Oh my.'], scared: [1.28, 1.45, 1, 'Aah!', 'Oh no, oh no.'], shocked: [1.12, 1.4, 1, 'Whoa!'], furious: [1.18, 1.15, 1, 'Argh!'], tired: [0.74, 0.78, 0.8, 'Ugh.'], hurt: [1.05, 1.25, 1, 'Ow ow ow!', 'Ouch!'],
  };
  // Splits a line into phrases and gives each its own delivery: shouts jump up, questions rise, and what trails off slows down.
  function perform(text, name, feel, noise) {
    const [rate, pitch, loud, ...noises] = EMOTIONS[feel] ?? EMOTIONS.stern, own = new Set(name.split(/\s+/)), parts = text.match(/[^.!?…]+[.!?…]*[”’]?/g) ?? [text];
    const said = parts.filter((p) => /[a-z0-9]/i.test(p)).map((p, i) => {
      const shout = (p.match(/[A-Z][A-Z’'-]+/g) ?? []).some((w) => !own.has(w)), wobble = feel === 'scared' || feel === 'hurt' ? (i % 2 ? 0.9 : 1.1) : 1;
      let r = rate, t = pitch * wobble, l = loud;
      if (shout) { t *= 1.14; r *= 1.05; l *= 1.2; } if (/\?/.test(p)) t *= 1.12; if (/!/.test(p)) { t *= 1.06; l *= 1.1; } if (/…/.test(p)) { r *= 0.8; t *= 0.93; }
      return { words: spoken(p.trim(), name), rate: r, pitch: t, loud: l };
    });
    if (noise && noises.length) said.unshift({ words: noises[Math.floor(Math.random() * noises.length)], rate: rate * 0.95, pitch: pitch * 1.1, loud });
    return said;
  }

  let kind = 'off', volume = 0.5, current = null, ai = { state: 'idle' }, warming = null, listener = () => {}, count = 0;
  const now = () => performance.now();

  // Shouted words are written in capitals, which would be read out letter by letter. An event's name keeps its own.
  function spoken(text, name = '') {
    const own = new Set(name.split(/\s+/));
    return text.replace(/[A-Z][A-Z’'-]+/g, (word) => (own.has(word) ? word : word.toLowerCase())).replace(/’/g, "'").replace(/[“”]/g, '').replace(/…(?=[?!])/g, '').replace(/…/g, ', ').replace(/^[\s,]+/, '');
  }
  // How far a mouth opens for a letter: wide for vowels, shut for m, b and p.
  const open = (letter = ' ') => (/[ao]/i.test(letter) ? 1 : /[eiuy]/i.test(letter) ? 0.65 : /[mbp\s.,!?]/i.test(letter) ? 0 : 0.3);
  const shape = (text, i) => { const k = Math.floor(i), f = i - k; return k < 0 || k >= text.length ? 0 : open(text[k]) * (1 - f) + open(text[k + 1]) * f; };

  // ---------- AI voices ----------
  // What the engine needs for a line. The same line always gives the same answer, so it can be made ahead of time.
  function plan(text, who, { name = '', tone = [1, 1], feel = 'stern' } = {}) {
    const [voice, base, speed] = PARTS[who].ai, [rate, high, loud] = EMOTIONS[feel] ?? EMOTIONS.stern, own = new Set(name.split(/\s+/));
    const shout = (text.match(/[A-Z][A-Z’'-]+/g) ?? []).some((w) => !own.has(w)), pitch = base * (1 + (tone[1] * high - 1) * 0.1);
    let words = text.replace(/[A-Z][A-Z’'-]+/g, (w) => (own.has(w) ? w : w.toLowerCase())).replace(/’/g, "'").replace(/[“”]/g, '').replace(/^[…\s]+/, '').replace(/…/g, '...').replace(/\bi\b/g, 'I'); words = words.charAt(0).toUpperCase() + words.slice(1);
    // A higher pitch also plays faster, so the line is spoken that much slower to begin with.
    return { text: words, voice, speed: Math.round(clamp((speed * tone[0] * (1 + (rate - 1) * 0.6)) / pitch, 0.8, 1.25) * 20) / 20, pitch: Math.round(pitch * 1000) / 1000, gain: loud * (shout ? 1.25 : 1), feel };
  }
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const ask = async (what, more = {}) => { try { return (await chrome.runtime.sendMessage({ type: 'voice', do: what, ...more })) ?? { state: 'failed' }; } catch (e) { return { state: 'failed', error: e.message }; } };
  // Gets the model ready, downloading it the first time. `tell` hears how it's going.
  function warm(tell = () => {}) {
    if (kind !== 'live') return; listener = tell; // whoever asked last hears about it
    warming ??= (async () => {
      const began = now(); ai = await ask('load');
      while (ai.state === 'loading' && kind === 'live') { if (now() - began > 700) listener(ai); await new Promise((r) => setTimeout(r, 400)); ai = await ask('status'); }
      warming = null; if (kind === 'live') listener(ai);
    })();
  }
  // Makes the lines of a scene while he is still walking over.
  function prepare(lines) {
    if (kind === 'acted') ask('fetch', { clips: lines.map(([text, who]) => clipOf(text, who)).filter(Boolean) });
    if (kind === 'live' && ai.state === 'ready') ask('prepare', { lines: lines.map(([text, who, how]) => plan(text, who, how)) }); }
  function sayAI(track, text, who, how, clip, missed) {
    if (current) { current.over = true; if (current.held.length) speechSynthesis.cancel(); } current = track; // the engine cuts off its own last line
    const id = `${asked}-${++count}`, line = clip ? { clip, gain: 1 } : plan(text, who, how);
    ask('speak', { id, ...line, gain: line.gain * volume * (clip ? 2 : 1.9) }).then((r) => {
      if (!clip && r.state !== 'ready') ai = r;
      if (!clip && r.state === 'idle' && !track.over) { warm(listener); track.at = now(); track.levels = undefined; setTimeout(() => { track.over = true; }, (text.length / track.pace) * 1000); return void missed(); } // the hidden page had closed: mumble this one and wake it for the next
      if (track.over) return; if (!r.length) { track.over = true; return void (clip && !r.skipped && missed()); } // a recording that won't play is mumbled
      Object.assign(track, { at: now(), asked: now(), levels: r.levels, length: r.length * 1000 }); setTimeout(() => { track.over = true; }, r.length * 1000);
    });
  }
  // ---------- Recordings ----------
  const idOf = (who, line) => { let h = 2166136261; for (const c of `${who}|${line}`) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
  const BABIES = new Set(['button', 'mouse']);
  const clipOf = (text, who) => { const id = idOf(who, BABIES.has(who) ? Banter.written(text) : typeof Lines === 'undefined' ? text : Lines.written(text)); return typeof CLIPS !== 'undefined' && CLIPS.has(id) ? id : null; };
  const asked = Math.random().toString(36).slice(2); // tells tabs apart

  function choose(names) {
    const local = speechSynthesis.getVoices().filter((v) => v.localService && /^en/i.test(v.lang));
    for (const name of names) { const found = local.find((v) => v.name.startsWith(name)); if (found) return found; }
    return local[0] ?? null;
  }
  // Starts a line and returns a function that tells how open the mouth is right now, from 0 to 1.
  function say(text, who = 'foreman', { quiet = false, name = '', tone = [1, 1], feel = 'stern', missed = () => {} } = {}) {
    const part = PARTS[who], baby = BABIES.has(who), loud = (kind !== 'off' || baby) && volume && !quiet, clip = loud && (kind === 'acted' || baby) ? clipOf(text, who) : null, smart = clip || (loud && kind === 'live' && ai.state === 'ready'), voice = loud && !smart && (kind === 'mac' || (kind === 'live' && ai.state === 'failed')) && globalThis.navigator?.userActivation?.hasBeenActive !== false ? choose(part.names) : null; // the Mac's voices step in if the AI ones can't start. Chrome keeps them silent until you click in the page
    const track = { words: spoken(text, name), index: 0, at: voice || smart ? null : now(), pace: 17, over: false, asked: now(), held: [] };
    if (smart) sayAI(track, text, who, { name, tone, feel }, clip, missed);
    if (voice) {
      stop(); current = track; const phrases = perform(text, name, feel, text.length < 34 && Math.random() < 0.45);
      phrases.forEach((p, i) => {
        const u = new SpeechSynthesisUtterance(p.words); track.held.push(u); // held on to, or Chrome may drop it halfway
        Object.assign(u, { voice, lang: voice.lang, volume: Math.min(1, volume * 1.7 * p.loud), rate: part.rate * tone[0] * p.rate, pitch: Math.min(2, part.pitch * tone[1] * p.pitch) });
        u.onstart = () => { Object.assign(track, { words: p.words, index: 0, at: now(), asked: now(), pace: 14 * u.rate }); }; u.onboundary = (e) => { track.index = e.charIndex; track.at = now(); }; // each word puts the mouth back in step
        u.onend = u.onerror = () => { if (i === phrases.length - 1) track.over = true; };
        speechSynthesis.speak(u);
      });
    }
    const mouth = () => (track.over || track.at === null ? 0 : track.levels ? track.levels[Math.floor(((now() - track.at) / track.length) * track.levels.length)] ?? 0 : shape(track.words, track.index + ((now() - track.at) / 1000) * track.pace));
    mouth.voiced = Boolean(voice || smart); mouth.live = () => track === current && !track.over; return mouth;
  }
  function stop() { if (!current) return; const smart = !current.held.length; current.over = true; current = null; if (smart) ask('stop'); else speechSynthesis.cancel(); }
  return {
    recorded: (text, who) => (kind === 'acted' || BABIES.has(who)) && volume > 0 && Boolean(clipOf(text, who)),
    say, stop, spoken, shape, perform, plan, warm, prepare, idOf,
    // 'acted' (recordings), 'live' (AI), 'mac' or 'off'
    set(which, percent) { const ended = which === 'off' && kind !== 'off'; kind = which; volume = percent / 100; if (ended || !volume) stop(); /* the baby has his own actors, also when the Foreman only mumbles */ if (kind === 'off') return; speechSynthesis.getVoices(); }, // the first call makes Chrome load them
    get on() { return kind !== 'off'; },
    get natural() { return kind === 'acted' || (kind === 'live' && ai.state === 'ready'); },
    // Still talking? A voice that never starts, or never says it's finished, doesn't hold anybody up.
    get busy() { return Boolean(current && !current.over && now() - current.asked < (current.at === null ? (current.held.length ? 1500 : 5000) : 9000)); },
  };
})();
if (typeof module !== 'undefined') module.exports = { Voice };
