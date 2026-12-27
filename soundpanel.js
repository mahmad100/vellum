// The sound controls: one switch that silences everything, and under it the effects and the actors, each with its own
// speaker to click and its own slider. The popup, the Foreman's menu and Cowork all use this one.
const SoundPanel = (() => {
  const ROWS = [['effects', 'volume', 'Sound effects'], ['actors', 'voiceVolume', 'Actors']];
  // get() gives the settings. change(changes, final) applies them; final is false while a slider is still moving, so not every
  // step is saved. sample(which) lets you hear 'effects' or 'actors'.
  function build({ get, change, sample }) {
    const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
    const all = make('button', { type: 'button', className: 'all', onclick: () => { change({ sound: !get().sound }, true); sync(); if (get().sound) sample('effects'); } });
    const rows = ROWS.map(([on, level, name]) => {
      const value = () => get()[level] ?? get().volume; // until you move it, the actors are as loud as the effects
      const speaker = make('button', { type: 'button', className: 'speaker', onclick: () => { const wanted = !(get().sound && get()[on] && value() > 0); change({ [on]: wanted, ...(wanted && { sound: true }), ...(wanted && !value() && { [level]: 50 }) }, true); sync(); if (wanted) sample(on); } }); // asking for one of them while everything is muted turns the sound back on
      const slider = make('input', { type: 'range', min: 0, max: 100, step: 5, ariaLabel: `${name}: volume` }), move = (final) => { change({ ...(on === 'effects' && { voiceVolume: get().voiceVolume ?? get().volume }), /* the actors stay as loud as they were */ [level]: Number(slider.value), [on]: slider.value > 0, ...(slider.value > 0 && { sound: true }) }, final); sync(); };
      let dragged = false, later = 0; const done = () => { clearTimeout(later); later = 0; move(true); sample(on); }; // with the arrow keys it's saved when you pause: Chrome limits how often settings may be saved
      slider.onpointerdown = () => { dragged = true; }; slider.onkeydown = () => { dragged = false; }; slider.onblur = () => { if (later) done(); };
      slider.oninput = () => move(false); slider.onchange = () => { if (dragged) { done(); slider.blur(); } else { clearTimeout(later); later = setTimeout(done, 400); } };
      return { on, name, value, speaker, slider, row: make('div', { className: 'channel' }, speaker, make('span', { textContent: name }), slider) };
    });
    const panel = make('div', { className: 'vellum-sound', role: 'group', ariaLabel: 'Sound' }, all, ...rows.map((r) => r.row)); let shown = '';
    function sync() {
      const s = get(), key = JSON.stringify([s.sound, ...rows.map((r) => [s[r.on], r.value()])]); if (key === shown) return; shown = key;
      panel.classList.toggle('silent', !s.sound); all.replaceChildren(icon(s.sound ? 'sound' : 'mute'), s.sound ? 'Mute everything' : 'All muted'); all.setAttribute('aria-pressed', !s.sound); all.title = s.sound ? 'Not a sound from Vellum' : 'Turn the sound back on';
      for (const { on, name, value, speaker, slider, row } of rows) { const heard = s.sound && s[on] && value() > 0, hint = `${heard ? 'Mute' : 'Unmute'} ${name.toLowerCase()}`; row.classList.toggle('off', !heard); speaker.replaceChildren(icon(heard ? 'sound' : 'mute')); speaker.title = speaker.ariaLabel = hint; if (Number(slider.value) !== value()) slider.value = value(); }
    }
    sync(); panel.sync = sync; return panel;
  }
  return { build };
})();
