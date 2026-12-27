# Checking your work, and adding things

## Tests

`npm test` needs only Node and takes a second. It loads all scripts in order as Chrome does, and checks among other things that every line has a recording, every sound exists, every habit can be done, no foot slides, and which keys Cowork takes.

## The playground

`tools/playground/index.html` is a stand-in for Google Calendar with made-up events. Open it in Chrome to try things by hand, or drive it with a script:

```
node --experimental-websocket tools/playground/drive.mjs tools/playground/example.mjs
```

It takes pictures and fails if anything went wrong in the page. Run several at once with a different port as last argument, but measure speed with only one running. `example.mjs` shows how a script looks, and `drive.mjs` what it can use.

The playground has no helper. `__away({ n: 2 })` pretends you pressed two keys in another app, and `__away({ x, y })` that the mouse is there on the screen; `__wants` is what the page asked for. Headless Chrome thinks it has the focus, so replace `document.hasFocus` first.

It isn't the real thing. Check on calendar.google.com after changes to `theme.css`, Google's class names, anything about dialogs, and month and schedule view. After reloading Vellum in `chrome://extensions`, refresh the calendar too.

## Not checked on the real calendar yet

Everything up to 0.28.1 was tested on the playground only. Still to try on calendar.google.com: Sword (the lower half of a cut event), reloading during an event (the theme shouldn't flash), Esc in Google's dialogs, and month and schedule view. Sounds need a person to listen. From 0.29.0: typing in another app, and the mouse on a second screen, also one to the left or above, and with the page zoomed. From 0.30.0: the settings panel that the toolbar button opens, and the baby's voices in Cowork. From 0.31.0: the GTA 6 and Claude themes. Take things off this list once they're checked.

## Making a release

1. Update the version and the changelog (below), then commit and push.
2. Make the ZIP. It leaves out the tests and the recording scripts: `git archive --format=zip --prefix=vellum/ -o vellum.zip HEAD -- . ':(exclude)test' ':(exclude)tools' ':(exclude).gitignore' ':(exclude).gitattributes'`
3. Unzip it and try it in Chrome with **Load unpacked**.
4. `gh release create v1.2.3 vellum.zip --title "Vellum 1.2.3" --notes-file notes.md`, with the install steps and what's new.

The picture at the top of the README (`docs/foreman.jpg`) is the playground, dressed up as a calendar with made-up events, in the GTA 6 theme.

## Before you finish

- Look at pictures, not only at numbers.
- Try it interrupted: a key, a click on him, Esc, and the keyboard dragged or switched off half way.
- Try the stick figure, a dark theme, sound off and a 900 by 600 window.
- Update the version in `manifest.json`, `package.json` and `README.md`, and add to `CHANGELOG.md`.
- Never put real events or names in tests, pictures or examples.

## Adding…

**A setting:** `DEFAULTS` in `themes.js`, then where you use it, and its control in the popup or a menu. Inside `cowork`: also `prefs()`. If it says something about the user, PRIVACY.md.

**A theme:** `THEMES` in `themes.js`, its colors in `themes.css`, its logo in `THEME_LOGO`.

**A move:** an async function in `buddy.js`, its button in `ACTS`, its lines in `lines.js` (every mood) and `BEATS`, and recordings (see README). Start with `const chip = await approach(…); if (!chip) return;`. Leave marks with `scar()`, which keeps them on the event.

**A habit in Cowork:** a function in `DO` (or in `antics.js`), a row in `HABITS` with its own icon, lines in `banter.js` for all three humors, and the number in README. If it's wild, add it to `CRAZY`.

**A sound:** `SOUNDS` in `sounds.js`. The name must be new: JavaScript silently keeps only the last of two. Compare its loudness with similar ones.
