// Everything the baby cowboy says out loud, for both of his voices. script.js adds these to lines.json.
// Lines he only says right after you press a key aren't here: while you type he's silent (SILENT in banter.js).
const fs = require('fs');
const NAMELESS = { // with your name, or an event's, or a number: said without it
  '{me}! {me}! {me}! Hee hee!': 'You! You! You! Hee hee!', '“{me}”. Sure. We’ll go with that.': 'That’s your name? Sure. We’ll go with that.', '{me}! I’ll whisper it in my CRIB!': 'What a name! I’ll whisper it in my crib!',
  'Me {me}. Me big boss.': 'Me is you. Me big boss.', 'Ohhh, I’m {me}! I’m SOOO smart!': 'Ohhh, I’m you! I’m sooo smart!', 'Look at me! I’m {me}!': 'Look at me! I’m you!', 'I’m {me} and I’m very busy!': 'I’m you, and I’m very busy!', 'Hi, I’m {me}!': 'Hi, I’m you!',
  'Me {me}. Me press button.': 'Me is you. Me press button.', 'Me {me}. Me “open to work”.': 'Me is you. Me open to work.', 'Hello, I’m {me}. I use BIG words.': 'Hello, I’m you. I use big words.', 'I’m {me}. “Per my last email…”': 'I’m you. Per my last email...',
  'Ooh, I’m {me}. I’m “circling back”.': 'Ooh, I’m you. I’m circling back.', 'I’m {me}, and this is my process.': 'I’m you, and this is my process.', '“Quick question,” said {me}.': 'Quick question. That’s you. Always.',
  'I am {me}! Genius! VISIONARY!': 'I am you! Genius! Visionary!', 'O, I am {me}! See me SUFFER!': 'Oh, I am you! See me suffer!', 'They said, “{me}, it’s one email.”': 'They said, relax, it’s one email.', 'I, {me}, have typed a comma.': 'I have typed a comma.',
  '{me}. {me}. {me}. {me}. … Hi.': 'Hey. Hey. Hey. Hey... Hi.', 'Is {me} loading? I’ll wait.': 'Are you loading? I’ll wait.', 'If I perish, {me}, feed my teddy.': 'If I perish, feed my teddy.',
  'Hello, Mama? {me} is workin’ AGAIN.': 'Hello, Mama? They’re workin’ again.', 'Mama! {me} is lookin’ at me!': 'Mama! They’re lookin’ at me!', '{me} has been typing. Allegedly.': 'There’s been typing. Allegedly.', '{me} hasn’t smiled in HOURS!': 'Nobody’s smiled in hours!', '{me} stole me CHILDHOOD!': 'They stole me childhood!',
  'Never leave me, {me}!': 'Never leave me!', '*sniff*… hold me, {me}…': 'Hold me...', 'Mooom! {me} is HITTING me!': 'Mooom! They’re hitting me!', 'MAMA! {me} poked me!': 'Mama! They poked me!', 'Ow! Me tellin’ Mama on {me}!': 'Ow! Me tellin’ Mama on you!',
  'Mooom! {me} won’t stop TOUCHIN’ me!': 'Mooom! They won’t stop touchin’ me!', 'Mama? {me} is hitting staff again.': 'Mama? They’re hitting staff again.', 'Ow. Me writing that down, {me}.': 'Ow. Me writing that down.', 'Mooom. {me} needs a time-out.': 'Mooom. Somebody needs a time-out.', 'Hitting a baby. Bold, {me}.': 'Hitting a baby. Bold.',
  'MAMA! {me} has STRUCK me!': 'Mama! I have been struck!', 'Mooom! {me} is a MONSTER!': 'Mooom! There’s a monster!', 'BETRAYED! By {me}! Mama, LOOK!': 'Betrayed! By you! Mama, look!', '{me} did it AGAIN, Mama…': 'They did it again, Mama...', 'Why you so mean to me, {me}…': 'Why you so mean to me...',
  'Me therapist will hear about {me}.': 'Me therapist will hear about you.', 'Et tu, {me}…?': 'You too...?', 'Me only ever LOVED you, {me}…': 'Me only ever loved you...', 'WAAAAH! MAMAAAA! {me} HIT ME!': 'Waaah! Mamaaa! They hit me!', 'WAAAH! {me} is a MEANIE!': 'Waaah! You is a meanie!', 'WAAAAH! GOODBYE, CRUEL {me}!': 'Waaah! Goodbye, cruel world!',
  '“{task}”. Still here, I see.': 'Still here, I see.', 'WAKE UP, {task}! WAKE UP!': 'Wake up! Wake up!', '{n} minutes left! That’s FOREVER!': 'So many minutes left! That’s forever!', '{n} minutes left. Use one. Any one.': 'There’s minutes left. Use one. Any one.', 'Only {n} minutes left… to LIVE!': 'Only minutes left... to live!',
  '{task}! Your time has COME!': 'You there! Your time has come!', 'Say goodbye, {task}!': 'Say goodbye!',
};
const SOUND = { 'Thbbbbbt! That’s for YOU!': 'Pbbbt! That’s for you!', 'Me stare at wall. Wall is my 401(k).': 'Me stare at wall. Wall is my four oh one kay.', 'I’m not even slee… zzz': 'I’m not even sleee...', '“Hi all.” *weeps*': 'Hi all. Boo hoo hoo.' };
// How a kind of line is acted.
const HOW = { cry: 'Bawling and wailing, comical toddler tantrum.', tantrum: 'Bawling and wailing, comical toddler tantrum.', sad: 'Sad, sniffly, lip trembling, comically pitiful.', cross: 'Pouting and grumpy, sulking, trying to sound tough.', sleepy: 'Sleepy, soft and tender, quiet.', shocked: 'Surprised, soft little gasp, wide-eyed.', joy: 'Excited and cheeky, giggling.', sarcastic: 'Deadpan and dry, smug, like a tiny bored boss.', dramatic: 'Wildly dramatic, theatrical, over the top.' };
module.exports = (V, idOf) => {
  const { BANTER, SILENT } = require(V + '/banter.js'), antics = fs.readFileSync(V + '/antics.js', 'utf8'), MOODS = eval('(' + fs.readFileSync(V + '/cowork.js', 'utf8').match(/const MOODS = (\{.*?\});/)[1] + ')');
  const lines = new Map(), missing = [];
  const add = (line, key, humor) => {
    if (lines.has(line)) return; let text = SOUND[line] ?? line; if (/\{/.test(line)) { text = NAMELESS[line]; if (!text) { missing.push(line); return; } }
    text = text.replace(/\*sniff\*… ?/, '').replace(/[A-Z][A-Z’'-]+/g, (w) => (/^(HR|CEO|TV|OK|VIP|ETA)$/.test(w) ? w : w.toLowerCase())).replace(/([aeiou])\1{3,}/gi, '$1$1$1').replace(/’/g, "'").replace(/[“”]/g, '').replace(/^[…\s]+/, '').replace(/…/g, '...').replace(/\bi\b/g, 'I').replace(/(^|[.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
    lines.set(line, { text, how: HOW[key] ?? HOW[MOODS[key]] ?? HOW[humor] ?? HOW.joy });
  };
  for (const [key, all] of Object.entries(BANTER)) if (!SILENT.has(key)) for (const [humor, list] of Object.entries(all)) for (const line of list) for (const part of line.split('|')) add(part, key, humor);
  for (const [, list] of antics.matchAll(/(?:say: |pick\()\[('[^\]]*')\]/g)) for (const [, line] of list.matchAll(/'([^']*)'/g)) if (/ /.test(line)) add(line, 'painted', 'brat');
  if (missing.length) { console.error('MISSING', missing); process.exit(1); }
  return ['button', 'mouse'].flatMap((who) => [...lines].map(([line, more]) => ({ id: idOf(who, line), who, feel: 'baby', mood: 'baby', line, ...more })));
};
