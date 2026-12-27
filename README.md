# Vellum for Calendar

Version 0.31.1, last updated December 27, 2026.

A Chrome extension that gives Google Calendar themes, and can switch them by itself depending on the time or what's on your calendar right now.

![The Foreman whips an event, and it answers back](docs/foreman.jpg)

## Install

1. Download the ZIP from the [latest release](https://github.com/mahmad100/vellum/releases/latest) and unzip it. Keep the `vellum` folder somewhere it can stay: Chrome runs Vellum from there.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `vellum` folder.
4. Refresh Google Calendar.

After changing a file, click the reload arrow on Vellum's card, then refresh the calendar.

## Themes

| Theme | Look |
|---|---|
| Vellum | Calm off-white paper, serif dates |
| Notebook | Study notes: wooden desk, blue ink, red margin line, handwriting |
| Outlaw | Red sunset, amber accents, Western lettering. Inspired by my favorite game ever, Red Dead Redemption 2 by Rockstar Games |
| GTA 6 | Beach sunset with palms, neon pink on dark purple |
| Claude | Ivory around a white page, clay accent, round corners |
| Python | Dark code editor with a `>>>` prompt |
| Jupyter | White cells, orange accent, `In [ ]:` prompt |
| Terminal | Black trading screen, amber type |
| Broadsheet | Salmon newsprint, claret accent |

## Switching

Click the Vellum icon. Pick a theme to keep it, or choose **Auto** to use rules:

- **Words:** matches the title of a timed event happening right now. Separate words with commas. Whole words only, in any case.
- **Time:** a daily time range. It can run past midnight.

The first matching rule from the top wins; ↑ moves a rule up. If nothing matches, the "rest of the time" theme is used.

Today's events can only be read in Day or Week view with today showing. In other views Vellum uses what it last saw in that tab. All-day events are ignored, and the computer and calendar should be in the same time zone.

## Lines and edges

In the popup, **Lines and edges** changes the current-time line (style, thickness, color, time or dot marker) and the colored left edge of events (style, thickness, color).

## Declutter, extras and animations

- **Declutter:** choose which of 11 parts of Google Calendar to hide.
- **Now and next:** the header shows the current event, time left, and what's next. Needs a window wider than 1400 px.
- **Spotlight today:** dims the other days until you point at them.
- **Animations:** events drift in when you change week, lift when you point at them, and themes crossfade. Some themes have their own touch, such as a blinking cursor in Python. Turns itself off if your Mac is set to reduce motion.

## Calendar icon and name

Click the icon at the top left of the calendar, the word beside it, or **Logo** in the Foreman's menu.

- **Icon:** 12 designs, with your own color. **Match theme** changes the design with the theme.
- **Writing:** your own words (up to 40 characters), 30 cheeky ready-made ones, or a new one every day. 19 fonts, bold, italic, size, color and 7 styles such as neon, gold and wiggle. Long lines shrink so Google's buttons stay on screen. **Back to plain "Calendar"** undoes it all.

The writing is always visible, also when you share your screen.

## The Foreman

A cartoon cowboy who lives in the corner and bosses your events around. He works on whatever is happening now or, if nothing is, the next event today; pick another event in his menu, or drag him onto one. If nothing is left today, or today isn't on screen, the menu says which event he'll use instead.

- **Click** him (or press ⌥F) for his 21 moves and Cowork (below). Click him again, or press Esc, to stop a move.
- **Battleship** is a small game: pick the cannon, plane, helicopter or nuke (keys 1 to 4) and click the calendar to strike. Four hits sink an event. Press Done or Esc to leave.
- **Hostage:** a bandit sent by the Deadline ties up the cowboy's PS5, movies and gym until you agree to do the task. Promise twice, because he won't believe you the first time. The PS5 goes first.
- **At start** in his menu: one random move each time the calendar opens, with sound, silent, or not at all. It leaves no marks, and Thirsty and No Shame use the cowboy's normal lines for it.
- **Voice** in his menu: Voice actors (recorded, the default), live AI, the Mac's voices, or just mumbling.
- **Sound** is the same everywhere: in the popup, at the top of his menu, and in Cowork's bar and Settings. The big button silences everything. Under it, **Sound effects** and **Actors** each have a slider, and a speaker to click to mute just that one.
- **Drag** him to an empty spot to give him a new home.
- **Mood** in his menu changes how he talks: Cowboy, Smooth Talker, The Boss, Thirsty and No Shame (both innuendo, nothing explicit), Hothead, or Mood Swings (a mix). When he speaks up on his own, the two spicy moods fall back to his normal lines, in case someone else can see your screen.
- **Thirsty and No Shame** come with a wah-wah guitar when he struts in, a sleazy saxophone after his last word, pleased noises, a record scratch on "EXCUSE me?!", and now and then suspicious squeaking before he hangs a Wanted poster. In Thirsty the event is a stuffy accountant, in No Shame a soap-opera diva in her fifties with her own organ sting; in all the other moods it's an anime heroine ("KYAAA!", "BAKA!").
- **The event answers back** and acts: while he works on it, it has a face, arms and legs. It watches him nervously, flinches when hit, then cries, sulks, sees stars or cheers, depending on the move. Its lines are `CRIES` in `lines.js`, its feelings per move are `ACTING` in `buddy.js`, and the drawings are `mug` and `limbs` in `draw.js`.
- **The event makes noises** for each feeling (gulps, yelps, sobs, giggles, tweeting birds), and when it flies and lands. They follow **Sound effects**, and stay quiet when he reacts to an event starting. They are `NOISES` in `buddy.js`.
- **Everything has weight:** he walks, runs and skids to a stop; events bounce when they land and make the ones around them hop; smoke drifts, debris rolls and confetti settles.
- **Marks stay** on the event (whip marks, craters, posters, campfires, holes) until you press the broom button next to him. They survive a refresh.

He also reacts when an event starts or the next one is five minutes away. Then he is silent and leaves no marks. Your events only look like they move; he never changes the calendar. Mute him in his menu, or switch him off under **Extras**.

### Cowork

**Cowork with me** in his menu: he throws away his moustache, turns into a baby cowboy, pulls a keyboard out of his pocket, carries it to the middle of the calendar and mocks you while you work, until the current event ends, or for 25 minutes if nothing is on. You can keep using the calendar. **Go away** or Esc ends it.

- **Keyboard:** his hands stretch to every key you press. If both are holding a key, his head and feet help. He only notices keys in the calendar tab. While the keyboard is out, Google's own keyboard shortcuts are off, so a stray key can't delete an event; typing in text boxes works as usual. The button puts it away, so you can reach the events under it.
- **Moving things:** the first time, they start in the middle of the calendar. The keyboard's place and angle are remembered; **Center it** in Settings puts it back. Drag the keyboard to move it. The brass dial beside the space bar turns it: click for a quarter turn, or turn it to any angle. Let go while it's moving and it slides on. He gets up and walks after it. Drag him to seat him anywhere; his hands still reach. You can throw him, too: he loses his hat, fetches it with a long arm, and presses the keys he lands on. Push the keyboard into him and he's shoved along, or bowled over.
- **Annoy me** lists his 26 habits, such as counting his money, calling Mama about you and drawing you as a potato. He also does them on his own.
- **Get rid of it** destroys the current event, or the next one, with one of his moves. It's pretend: a tombstone keeps the place, and the event returns with **Bring it back** or when Cowork ends.
- **Unpredictable:** he does one thing after another, likes the crazy ones best, doesn't stop for your typing, sometimes does something else than you asked, and may get rid of events.
- **Sound**: the sliders for sound effects and actors. **Mute all** beside it silences everything at once, keys included, and turns red.
- **Settings:** how often he does things (**Antics**: rarely, sometimes, a lot or nonstop), **Leave a mess** (off: what he drops fades away; on: drawings, paper planes, money, peels and puddles pile up until you turn it off), how annoying he is, his humor, the sound of the keys, the name he calls you, what he notices on your **other screens** (below), and **Center it**. While you type, the keys are the only sound: his remarks stay in the bubble.

Click him and he tells Mama on you. Keep doing it and he's hurt, and then he cries. Move the mouse back and forth over him to pet him; it also comforts him. He remembers how you treat him for a while: he sulks with his back to you and ducks when your mouse comes at him fast, or he hums, leans over to you and hugs your mouse. Leave him alone and he falls asleep. After 100, 250 and 500 keys, and every 1,000, he celebrates. He only counts them, and forgets the count when Cowork ends.

He has two voice actors: **Button**, a shy little boy, and **Mouse**, a tiny little girl. Pick one under **Voice** in Settings, or **No voice**: then you only read what he says. They're made by a computer from a description, not copied from a real child. The bubble uses your name, but out loud he says “you” or leaves it out. His voice doesn't depend on **Voice** in the Foreman's menu; muting **Actors** silences him too.

### Other screens

For when you have more than one screen. Chrome doesn't let the calendar see anything outside its own page, so this needs a small helper on your Mac:

1. Double-click `helper/install.command`. It builds the helper on your Mac and tells Chrome about it. It needs Apple's free command line tools, and offers to install them. If macOS won't open the file, type `bash ` in Terminal, drag the file in and press Return. If macOS asks whether Terminal may access data from other apps, choose **Allow**: the helper has to be registered in Chrome's folder. Wait until it says **Done**.
2. During Cowork, open **Settings** and click **Other screens** at the bottom until it shows what you want. It's one at a time, because he can't be in two places at once:
   - **My typing:** he mocks your typing in other apps. The helper only knows how many keys you press, never which, so he makes up the letters.
   - **My mouse:** his eyes follow it to your other screens, also outside Cowork. In Cowork he runs to the side it went to, presses himself against the glass and knocks until you come back.

The text beside the button says whether the helper is installed. Keep the calendar visible on one of your screens: Chrome pauses him when its window is covered. If you move the Vellum folder, install the helper again. `helper/uninstall.command` removes it. It works with Google Chrome on a Mac only; everything else in Vellum works without it.

## Privacy

No server, account, analytics or tracking. Event titles and times are read from the page, stay on this computer, and are never saved or sent. In Cowork he notices your keys to imitate them, but they are never kept, saved or sent; anyone watching your screen can see them light up. If you install the helper and switch it on, he also learns how many keys you press in other apps (never which) and where your mouse is. Settings are kept in Chrome sync; the Foreman's marks stay on this computer. The full policy is in [PRIVACY.md](PRIVACY.md).

## Files

- `themes.js`: theme list, default rules, and the logic that picks a theme (`node --test` runs its tests)
- `themes.css`: each theme's colors and fonts
- `theme.css`: shared styling. Section 5 holds selectors that use Google's generated class names, so check there first if an update breaks something
- `extras.css`: now/next line, spotlight and animations
- `lines.js`: everything he says: short scripts for each move, by mood
- `cowboy.js`: how he is drawn, a cartoon cowboy on the same skeleton as the old stick figure (His look in the popup switches back)
- Hostage and Javelin are in `buddy.js` like the other moves; the answer buttons are `answer()`. `greet()` plays one random move each time the calendar opens, with or without sound (At start in his menu)
- `logopicker.js`: click the calendar logo (or Logo in his menu) to pick another one, or the writing beside it to change the words, font, size, color and style. The ready-made cheeky ones are in `NAMES`
- `voice.js`: moves mouths and says lines with feeling, using the recordings, live AI voices, the Mac's own voices, or none (Voice in his menu)
- `voices/`: every line, recorded once with Qwen3-TTS (Apache 2.0) and filed under a code made from who says it and the line in `lines.js`; `clips.js` lists the codes. A line you change or add has no recording, so it's mumbled until it is recorded. Lines with an event's name are recorded without it
- `tools/voices/`: records new lines (see below)
- `ai/`: plays the recordings, and holds the live AI voices, borrowed from the Wren extension. `engine.js` is a hidden page that runs the Kokoro model on the graphics chip. The first use downloads the model from Hugging Face (about 330 MB, then kept); lines and event names never leave the computer. `background.js` connects it to the calendar. The bundled code includes eSpeak NG (GPL-3.0, see `ai/NOTICES.md`)
- `motion.js`: how people walk, run, speed up and brake. Feet are placed first and the knees follow
- `physics.js`: weight, speed, spin, bounce and gravity for events, debris, smoke and confetti
- `panel.js`, `panel.css`: the settings (`popup.html`) in a panel on the calendar, because Chrome's own popup always has sharp corners
- `soundpanel.js`, `sound.css`: the sound controls, shared by the popup, his menu and Cowork
- `sounds.js`: all sound effects, his and the event's, generated in code
- `buddy.js`, `buddy.css`: the Foreman, his moves and menu
- `battle.js`: the Battleship game
- `cowork.js`: Cowork: the keyboard, his moods, most of his habits (`DO`) and how annoying each level is (`LEVELS`). `antics.js` holds the big habits: milk, bubbles, crayons and the silly ones. `banter.js` holds what he says there, by kind of humor
- `away.js`: what he notices outside the calendar, with the helper in `helper/` (`vellum-helper.swift`, and the files that install and remove it)
- `marks.js`: what he leaves behind
- `logo.js`: calendar icon designs
- `icons.js`: line icons for his menu and the popup
- `draw.js`: shared drawing code
- `content.js`: applies the theme to the page
- `test/`: tests, run with `node --test`. One fails if any line has no recording by the right character, another if a foot slides while he walks, another if one of the event's feelings has no sound
- `docs/`: [how Vellum works](docs/architecture.md), [how Cowork works](docs/cowork.md), [testing and adding things](docs/testing.md), and the picture above
- `tools/playground/`: a stand-in calendar with made-up events, to try and photograph things on
- `assets/`: Rye font (OFL), the Outlaw wallpaper and the GTA 6 sunset (see Credits)

## Recording new lines

All 871 lines in `lines.js`, and four in `buddy.js`, are recorded, and so is everything in `banter.js` that the baby says out loud, in both his voices. What he says right after you press a key (`SILENT` in `banter.js`) isn't, because he's silent then. If you change or add a line, it is mumbled, or for the baby silent, until you record it. In short, from `tools/voices/`:

1. Once: make a Python environment, `pip install mlx-audio` (0.6.13 was used) and download `mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit` (3.1 GB) with `HF_HOME=hf`, so it lands in `tools/voices/hf`. Needs a Mac with Apple silicon. Delete `hf` and the environment afterwards, so they don't sync to OneDrive.
2. `node script.js ../..` lists every line. A line with `{task}` or `{n}` also needs a version without it under `NAMELESS` in that file.
3. `python record.py` (for the baby: `python baby.py`) records only what's missing, about 5 to 12 seconds a line. A baby line with a name or number needs a version without it under `NAMELESS` in `babylines.js`. To redo a line, take its code out of `info.json` and `steady.json` first; for the baby, out of `baby.json`, and delete its file in `voices/`.
4. `python tighten.py` shortens long silent gaps, then `python pack.py ../../voices` adds the new recordings to Vellum, then `node audit.js ../..` shows what is still missing.

Who sounds like what is written in `voice.py` (`OLD` is the Foreman) and `record.py` (`HER` is the anime heroine, `grump` the accountant, `diva` the soap-opera star). Every Foreman line is asked for as the same deep old man and checked by pitch, or he drifts into a younger voice. The bandit and the three in the Drive-thru car are checked too (`DEEP` in `voice.py`).

## Development

There is no build step. `npm test` (or `node --test`) runs the tests and needs Node 20 or later; there is nothing to install. Start with [how Vellum works](docs/architecture.md), and see [testing and adding things](docs/testing.md) before you finish. Changes are listed in `CHANGELOG.md`. When you change the version, change it in `manifest.json`, `package.json` and at the top of this file.

## License

GPL-3.0-or-later (see `LICENSE`), because the bundled speech code includes eSpeak NG, which requires it. Third-party parts keep their own licenses: see `ai/NOTICES.md` and `assets/rye-OFL.txt`.

## Credits

The Outlaw theme and the Foreman are inspired by my favorite game ever, **Red Dead Redemption 2** by Rockstar Games. The Outlaw wallpaper (`assets/outlaw.jpg`) is artwork from that game. It belongs to Rockstar Games and is **not** covered by this project's license. If you are the rights holder and want it removed, please open an issue.

The GTA 6 theme is inspired by **Grand Theft Auto VI**, also by Rockstar Games. Its sunset (`assets/sunset.svg`) was drawn for Vellum and isn't from the game. The Claude theme is inspired by **Claude** by Anthropic.

This is a free, non-commercial fan project. It is not affiliated with or endorsed by Rockstar Games, Take-Two Interactive, Anthropic or Google. Red Dead Redemption, Grand Theft Auto, Claude and Google Calendar are trademarks of their owners.

The voices were made with Qwen3-TTS; live speech uses Kokoro. Details are in `ai/NOTICES.md`.
