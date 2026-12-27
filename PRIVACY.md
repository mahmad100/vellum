# Privacy

Last updated: December 27, 2026

**In short: Vellum has no server, account, analytics, ads or tracking. Your events never leave your computer.**

## What Vellum reads

Vellum runs only on `calendar.google.com`. It reads the titles and times of the events shown on the page, to follow your word rules, show what's now and next, and let the Foreman work on an event. Titles stay in this computer's memory. They are never saved and never sent over the internet. With **Live AI**, a sentence that names an event also passes through the extension's own hidden page, which makes the speech. Vellum doesn't use Google's API, doesn't ask for access to your Google account, and never changes your calendar.

During Cowork, while his keyboard is out, Vellum notices which key you press in the calendar tab, only to decide where the Foreman's hands go. While it's away, he only notices that you're writing, so he stays quiet. Keys are never kept, saved or sent. It can't see keys you press in other tabs or apps.

**Other screens**, in Cowork's Settings, is off until you switch it on, and needs a small helper that you install on your Mac yourself (the `helper` folder; its code is there to read). The helper tells Vellum one of two things, whichever you chose, and only while a calendar tab is visible and asks for it:

- **My typing**, during Cowork only: *how many* keys were pressed anywhere on your Mac. Never which keys, and not in which app. The letters he hits are made up.
- **My mouse:** where the mouse is on your screens. Not what's under it, and not your clicks.

It's used right away and forgotten: never saved, never sent over the internet. The helper needs none of the Mac's special permissions, and stops when it isn't needed. `helper/uninstall.command` removes it.

## What Vellum stores

| What | Where | Leaves this computer? |
|---|---|---|
| Your settings: theme, rules and their words, the writing beside the logo, sound, mood, Cowork choices, the name he calls you and where his keyboard is | Chrome sync storage | Yes, if you use Chrome sync: Google carries them to your other computers |
| The name of the last theme your rules chose, so a reload doesn't flash | Chrome local storage | No |
| The Live AI speech model, only if you choose it | Chrome's cache | No |
| The Foreman's marks (such as whip marks and posters) and which event they're on | Chrome local storage | No |

Marks are saved with Google's ID for the event, not its title. That ID can contain the address of the calendar it belongs to. The broom button removes all marks. Removing Vellum from Chrome deletes everything it stored on the computer, except the helper, if you installed it: remove that with `helper/uninstall.command`.

## Voices

- **Voice actors (the default):** recordings that come with Vellum. Nothing is downloaded or sent.
- **Live AI:** only if you choose it, Vellum downloads the Kokoro speech model from Hugging Face (about 330 MB, once), and a small file for each voice the first time it speaks. As with any download, Hugging Face sees your IP address. The speech is then made on your computer; the words are never sent.
- **Your Mac's voices:** only voices installed on the computer. Chrome's online voices are never used, because they would send the words away.

## Permissions

- **Access to `calendar.google.com`:** to restyle the page and draw on it.
- **`storage`:** to remember your settings and the marks.
- **`nativeMessaging`:** to talk to the helper on your Mac, if you installed it. Without it, nothing happens.
- **`offscreen`:** a hidden page of the extension that plays the voices, and the sound effects until your first click in the calendar.

## Screen sharing

The writing beside the logo and the marks are visible to anyone who can see your screen. So is Cowork: the keys you press light up on his keyboard, also while you write in a text box (never in a password field), and his remarks can contain your name and the event you're working on. With **Other screens** on **My typing**, people can also see that you're typing in another app, and how fast. Switch his keyboard off, or end Cowork, before you share your screen. When the Foreman speaks up on his own, he skips his two suggestive moods.

## Questions

Open an issue on GitHub. Please don't put calendar details or screenshots of real events in it.
