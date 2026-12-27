# How Cowork works

`Cowork.run(kit)` is a move like any other, only much longer: until the current event ends, or 25 minutes. `cowork.js` has the keyboard, the feelings and most habits, `antics.js` the big habits, `banter.js` what he says.

## One session

`run()` resets everything → `shave()` (moustache off) → `unpack()` (`open()` builds the keyboard) → **the loop** → goodbye → `pack()` → `close()` → `regrow()`.

The loop is one endless `kit.play` in which he sits (`seated`). On each frame he is exactly one of: held by you, in the air (`flight`), or `sitting`. It ends when `done` or `order` is set.

| State | Meaning |
|---|---|
| `order` | What to do next: `'back'` (drop what you're doing), `'walk'` (his seat has moved), `'no'` (he refuses), or a habit |
| `done` | `'bye'` or `'over'`: the session is ending |
| `playing`, `doing` | He is in a habit, and which |
| `deck` | The keyboard is out |
| `where`, `turnTo`, `chair` | Where the keyboard and he should be. `shown` and `turn` follow with a spring; `rest` is where he really sits |
| `moving`, `fly`, `lid` | You're dragging the keyboard; he's in the air; his hat is off |
| `hands`, `held`, `down` | Which limb goes to which key; keys you hold; keys drawn as pressed |
| `feeling` | One reaction with an end time (poke, cry, dizzy, hug…), shown while he sits |
| `heart`, `pep`, `hot`, `asleep` | Slow moods: how much he likes you, how fast you type, how long already, asleep |

## Rules

- **`deck` is the only truth about the keyboard.** When it's off, it still has a place in the page's layout, so never measure a key without checking `deck` (`spotOf`, `under` and `strike` do). He stays where he is, doesn't reach for keys, and doesn't get it out by himself.
- Every habit is a chain of `await act(ms, step)`. `act` returns at once when he should stop, and **the code after it still runs**: check `off()` before a sound, a line or an effect.
- Whatever a habit changes on `me` must be reset in both `still()` and `tidy()` (in `buddy.js`).
- The keyboard's springs, lifted keys and the hat are kept going on every frame by `ground0()`, whatever he's doing.
- **While you type you only hear keys.** `Cowork.quiet` guards effects and voices. `kit.loud` is only for when you click him.
- He's a baby (`me.young`). `actor(text)` gives the voice that has a recording of a line (`cowork.voice`: `'button'` or `'mouse'`), or null: then he only moves his lips. Don't add sounds that imitate a voice (giggles, sighs, bleats): next to real voices they sound like a robot. Never let the next line start while `talks()`.
- During "Get rid of it" he's a grown man again (`calm` is false), and can't be poked.
- His seat keeps clear of the buttons (`lowest()`), and clicks go through him to an open list (`giveWay()`).
- "Leave a mess" is off by default. Draw anything that lies around with `leave(draw, ms)`, never with an effect of your own.

## Keys

`verdict(e)` decides what happens to a key, and is tested in `test/extension.test.js`:
- `leave`: passwords, shortcuts with ⌘, Ctrl or ⌥, arrows and Esc, and Space or Enter on a button, menu or checkbox. Nothing happens.
- `copy`: you're writing in a text box. The key goes where it should, and he imitates it.
- `take`: anywhere else. Google never sees it, because there Backspace would delete an event.

With the keyboard away nothing is taken.

Typing in another app arrives as a number (`elsewhere(n)`), and he hits that many made-up letters. Such a key goes through `press(code, true)`, which skips remarks about what you wrote, like a typo: he can't know.

## Your mouse on another screen

When `kit.outside` has been set for 2.5 seconds and he has nothing to do, he does the habit `edge`; `edgeAt` keeps him from doing it all the time. `chase` turns into it when your mouse escapes. He never picks it as an idea of his own, but you can ask for it, also without the helper.

## What he says

`BANTER` in `banter.js`: key → humor (`brat`, `sarcastic`, `dramatic`) → lines. A line has at most 44 characters; `|` starts a new bubble. `{me}`, `{task}` and `{n}` are filled in; without a name he calls you “Mister Important”. Recordings are filed under the line as it's written, before the names go in (`Banter.written`). Every key must be used in `cowork.js` or `antics.js`, or a test fails.

## Drawing him

`lap()`, `crown()`, `hatSize()` (in `cowork.js`) and `lips()` (in `antics.js`) repeat the baby's proportions from `cowboy.js`. Change `HEAD`, `LEG` or `TALL` there, and check these too. `me.grab` stretches a limb to a place on screen; `me.cover` puts his arms in front of his face. A new option for `Toon.figure` needs an answer in `stick` in `draw.js` as well.
