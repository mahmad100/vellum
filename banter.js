// What the baby cowboy says while he "coworks" (cowork.js), by kind of humor. Two actors recorded them, Button and
// Mouse (tools/voices/babylines.js). {task} is the current event, {n} the minutes left.
// {me} is your name, if you told him. A | splits a line into parts he says one after the other.
// brat: an annoying little brother. sarcastic: dry as dust. dramatic: everything is a tragedy about him.
const HUMORS = [['brat', 'Little brother'], ['sarcastic', 'Sarcastic'], ['dramatic', 'Drama queen'], ['mix', 'All of them']];
const BANTER = {
  // He opens the keyboard, and while you type
  hello: {
    brat: ['Me here to WORK! Me want MONEY!', 'I’m BABY now! Hee hee!', 'I brought my OWN keyboard!', 'Goo goo. Gimme your work.'],
    sarcastic: ['Me new intern. Me already tired.', 'Now we’re the same maturity.', 'Your new boss. I’m two.', 'I had this in my pocket. Don’t ask.'],
    dramatic: ['Me leave crib for THIS?!', 'REBORN! And already exhausted!', 'So small! So full of FEELINGS!'],
  },
  letters: {
    brat: ['Mine’s BIGGER than yours!', 'Look! I’m you! I’m doin’ WORK!', 'I call the space bar!'],
    sarcastic: ['Go on. I’ll do my impression of you.', 'Ten fingers. Let’s see you use two.', 'Type something. I need material.'],
    dramatic: ['Behold! My INSTRUMENT!', 'Each key, a tiny heartbreak.', 'Tonight, we write HISTORY.'],
  },
  type: {
    brat: ['Me type! Me get PAID!', 'More words, more monies!', 'Me so busy. Me so SLEEPY.', 'Goo goo ga ga, best regards!', 'Me love capitalism! What’s that?', 'Me push button. Money come out?', 'Type type type! That’s YOU!', 'Tippy tappy tippy tappy!', 'I pressed it FIRST!', 'My turn! My turn! My turn!', 'I’m tellin’ Mom you type funny.', 'Is that a bad word? It looks bad.', 'Bet you can’t type with your nose.', 'I’m basically doin’ all the work.', 'This key’s sticky. Wasn’t me.', 'Ooooh, look who knows the ALPHABET!', '{me} typed a letter! Everybody clap!'],
    sarcastic: ['Me working. Me want a trophy.', 'Ga ga. Noted. Circling back.', 'Me charge by the letter.', 'Goo goo. Please see attached.', 'Me think me deserve equity.', 'Riveting. Do go on.', 'Bold word choice, {me}.', 'Shakespeare is shaking.', 'And they PAY you for this?', 'Another key. The crowd goes mild.', 'Sure. That’s one way to spell it.', 'I’m two, and I’d have cut that line.', 'My horse types faster. He’s retired.', 'Is this the draft? Please say yes.', 'Look at you. Using vowels and all.', 'Somewhere, an editor just shivered.'],
    dramatic: ['Me type for the CHILDREN! Me IS one!', 'Me sell soul for dental plan!', 'Money! Me hear you CALLING!', 'One more key! For the mortgage!', 'My tiny HANDS! For your EMAIL!', 'I stretch! I strike! I ACHE!', 'Tell my teddy I typed bravely.', 'Such words! I weep! Mostly boredom.', 'With every key, I lose a tooth.', 'They’ll sing of this paragraph!', 'Another letter? In THIS economy?', 'I was born to nap. Not… this.', 'O cruel vowel! We meet again!', '{me} strikes again! Literally!'],
  },
  // You're typing in another app
  elsewhere: {
    brat: ['Who you typin’ to over THERE?', 'Me hear typin’! Me type TOO!', 'Hey! The calendar’s over HERE!', 'You got ANOTHER keyboard friend?!', 'Me can’t see it. Is it about ME?', 'Lemme see! Lemme see! LEMME SEE!', 'Me copy you! Me not even LOOKING!', 'That’s not work. Me can TELL.'],
    sarcastic: ['Typing elsewhere. I’ll pretend it’s work.', 'Can’t see it. Already unimpressed.', 'Another window. How ambitious.', 'I can’t read it. Lucky me.', 'That rhythm? That’s not a report.', 'Seeing other apps now, {me}?', 'Whatever it is, make it shorter.', 'Sounds like an argument. Who’s winning?'],
    dramatic: ['You type… but not to ME!', 'There’s ANOTHER WINDOW?! Since WHEN?', 'I hear keys! From a DISTANT land!', 'Betrayed! For a SPREADSHEET!', 'Write to me sometimes, {me}!', 'So far away… and still so LOUD!', 'What does THAT app have that I don’t?'],
  },
  // Your mouse is on another screen
  edge: {
    brat: ['Where’d the mousey GO?!', 'HEY! Me can SEE you over there!', 'No fair! Me can’t go out there!', 'Lemme OUT! Me wanna come TOO!'],
    sarcastic: ['Oh, a second screen. Fancy.', 'Take your time. I live here.', 'I’m behind glass. Like a sandwich.', 'Is it nicer over there? Be honest.'],
    dramatic: ['Come BACK! It’s so COLD in here!', 'They left me! For a bigger MONITOR!', 'So close! Yet one whole SCREEN away!', 'Tell the other screen I hate it!'],
  },
  returned: {
    brat: ['MOUSEY! You came BACK!', 'Yay! Did you bring me somethin’?'],
    sarcastic: ['Oh good. You found the way home.', 'Back so soon? I’d just cheered up.'],
    dramatic: ['You RETURNED! I aged a whole HOUR!', 'I never gave up! I nearly gave up!'],
  },
  typo: {
    brat: ['Ha! You messed UP!', 'Oopsie! Somebody can’t spell!', 'I saw that. EVERYBODY saw that.'],
    sarcastic: ['Ah, the most-used key.', 'Deleting it. Finally, some quality.', 'Good call. Keep going. All of it.'],
    dramatic: ['NO! That letter had a FAMILY!', 'Gone. So young. So misspelled.', 'You erase it like you erase ME.'],
  },
  fast: {
    brat: ['Whoa whoa whoa! WAIT FOR ME!', 'Slow down! I got baby arms!', 'Tappatappatappa! AAAH!'],
    sarcastic: ['Fast AND wrong. Impressive.', 'Where’s the fire? In the grammar?', 'Look who had coffee.'],
    dramatic: ['I can’t feel my ARMS!', 'Have MERCY! I’m only TWO!', 'I see smoke! I AM the smoke!'],
  },
  mash: {
    brat: ['TWISTER! Left foot, G!', 'Ow ow ow! I’m STRETCHY!', 'Look! I’m usin’ my HEAD!'],
    sarcastic: ['That’s not a word. In any language.', 'I have bones, you know. Had.', 'Yes, use my face. Why not.'],
    dramatic: ['You’re tearin’ me APART!', 'I wasn’t BUILT for chords!', 'Is this what you WANTED?!'],
  },
  stuck: {
    brat: ['AGAIN! Do it AGAIN!', 'You already pressed that one, silly.', 'Is it broken? Did you break it?'],
    sarcastic: ['It heard you the first time.', 'That key has filed a complaint.', 'Try once more. With feeling.'],
    dramatic: ['The same key… the same PAIN.', 'Why do you HATE this one?', 'Trapped! In a loop! With YOU!'],
  },
  enter: {
    brat: ['CANNONBALL!', 'Send it! Send it! SEND IT!', 'I pushed the big one!'],
    sarcastic: ['No taking that back.', 'Sent. Unread. As is tradition.', 'A new line. Fresh regrets.'],
    dramatic: ['And so… it is DONE.', 'ENTER! Stage left!', 'There’s no going back now!'],
  },
  shave: {
    brat: ['This itchy thing? BYE!', 'Don’t need THIS no more!'],
    sarcastic: ['Meetings age me. Watch this.', 'Dressing down for the occasion.'],
    dramatic: ['Farewell, sweet whiskers!', 'I give up my MANHOOD for you!'],
  },
  who: {
    brat: ['What’s your name, big kid?'],
    sarcastic: ['And you are…? For my report.'],
    dramatic: ['Speak! What do they CALL you?'],
  },
  named: {
    brat: ['{me}! {me}! {me}! Hee hee!'],
    sarcastic: ['“{me}”. Sure. We’ll go with that.'],
    dramatic: ['{me}! I’ll whisper it in my CRIB!'],
  },
  mock: {
    brat: ['Me work. Me work SO hard.|Me want more money.|Me GREEDY! Hee hee!', 'Me {me}. Me big boss.|Me have meeting about meeting.|Me need nap AND a bonus.', 'Goo goo… quarterly REVENUE.|Ga ga… diversified PORTFOLIO.|Me poop in the budget.', 'Me like coffee. Me like MONEY.|Me no like Monday.|Me cry in the bathroom at work.', 'Me send email. Me feel TALL.|Me get no reply.|Me feel small again.', 'Me wanna be RICH, Mama!|Me type faster for more monies!|…why monies not come?', 'Me say “let’s touch base”.|Me no know what base is.|Me touch it anyway.', 'Me have five-year plan!|Year one: snack.|Year two: BIGGER snack.', 'Me networking! Me shake hands!|Me hands sticky.|Me got the job!', 'Ohhh, I’m {me}! I’m SOOO smart!|I type… and I type… and I TYPE…|…and then I need a SNACK!', 'Look at me! I’m {me}!|I got BIG important fingers!|Clicky clicky clicky! PROMOTION!', 'I’m {me} and I’m very busy!|Type type type! Email email email!|Uh oh. Forgot the attachment!', 'Hi, I’m {me}!|I work sooo hard…|…at lookin’ like I work hard!', 'Me {me}. Me press button.|Button make word.|Word make me TIRED!'],
    sarcastic: ['Me {me}. Me “open to work”.|Me not open to WORK work.|Me open to the MONEY part.', 'Me have bachelor’s degree.|Me also eat crayon.|Me see no conflict.', 'Me want raise.|Me do what? Oh. Me “synergize”.|Me take cash or cookies.', 'Goo goo, per my last email.|Ga ga, kindly advise.|Me about to bite somebody.', 'Me put “detail-oriented” on resume.|Me spell it wrong.|Me still very proud.', 'Me check bank app.|Me close bank app.|Me type VERY fast now.', 'Me buy stock. Stock go down.|Me say “long-term investor”.|Me go cry in crib.', 'Hello, I’m {me}. I use BIG words.|“Synergy.” “Leverage.” “Lunch.”|Please clap.', 'I’m {me}. “Per my last email…”|…which I also didn’t proofread.', 'Ooh, I’m {me}. I’m “circling back”.|In circles. Since Tuesday.', 'I’m {me}, and this is my process.|Type. Sigh. Delete. Repeat.|Call it “strategy”.', '“Quick question,” said {me}.|It was not quick.|It was barely a question.'],
    dramatic: ['ME WANT MONEY! Me want ALL of it!|Me fill crib with DOLLARS!|…me still be empty inside.', 'Me work! Me SUFFER! Me invoice!|Net thirty?! Me only TWO!|Me won’t live to see it!', 'Why me do this, Mama?|Rent is WHAT?!|Me type! ME TYPE!', 'Me give company best years!|Both of them!|Me get a pizza party.', 'Me climb corporate ladder!|Me not allowed on ladders!|Me climb ANYWAY!', 'I am {me}! Genius! VISIONARY!|My words shall echo for AGES!|…or till someone hits “archive”.', 'O, I am {me}! See me SUFFER!|This paragraph! It FIGHTS me!|Fetch my juice box!', 'They said, “{me}, it’s one email.”|ONE EMAIL?! It’s my MASTERPIECE!|“Hi all.” *weeps*', 'I, {me}, have typed a comma.|Was it the RIGHT comma?|I’ll never know PEACE!'],
  },
  raspberry: {
    brat: ['Nyah nyah nyah-nyah nyah!', 'Thbbbbbt! That’s for YOU!'],
    sarcastic: ['My formal response:', 'In conclusion…'],
    dramatic: ['Taste my CONTEMPT!', 'History will quote me on this:'],
  },
  comb: {
    brat: ['Fine. Grown-up time.'],
    sarcastic: ['Hold my pacifier.'],
    dramatic: ['For this… I need my MUSTACHE!'],
  },
  // Nothing is happening
  bored: {
    brat: ['Me want snack. Me want raise.', 'Is it payday? Is it payday NOW?', 'Me bored. Me start a hedge fund.', 'I’m bored. Are you bored? I’m bored.', 'Guess what. … Chicken butt.', 'I’m not touchin’ you. Not touchin’ you.', 'What’s that? What’s THAT? What’s that?', 'I made a stinky. Just kiddin’. … Or not.', 'Can we get snacks?', 'I know a song that never ends…', 'Why? … Why? … But WHY?', '{me}. {me}. {me}. {me}. … Hi.'],
    sarcastic: ['Me on the clock. You? Not so much.', 'Me bill you for this silence.', 'Goo goo. That’s “wrap it up”.', 'No rush. I’m only aging. Backwards.', 'Ah. The “thinking” face.', 'I’ve seen cacti with more hustle.', 'Blink twice if you’re working.', 'Your screen saver works harder.', 'Deep focus, or a nap? Hard to tell.', 'I’m two and I have more meetings.', 'I’d help, but watching is free.', 'Is {me} loading? I’ll wait.'],
    dramatic: ['Me stare at wall. Wall is my 401(k).', 'Time is money! Me is BROKE!', 'The silence… it’s so LOUD.', 'I had dreams once. And a pony.', 'Remember me… as I was. At nine.', 'Has it been minutes? YEARS?', 'My bottle grows cold. As do I.', 'Nobody claps for me anymore.', 'I shall now stare into the distance.', 'If I perish, {me}, feed my teddy.'],
  },
  // You took his keyboard
  moved: {
    brat: ['HEY! Me was USING that!', 'Gimme back! GIMME!', 'Me keyboard! Wait for ME!', 'Not fair! Me just sat DOWN!'],
    sarcastic: ['Oh, an office move. How fun.', 'Sure. Me legs needed that.', 'Feng shui. Very productive.', 'Me bill you for the walk.'],
    dramatic: ['They took me WORK! Me MONEY!', 'Come BACK! Me have a family!', 'EVICTED! From me own keyboard!', 'Me walk… a THOUSAND miles…'],
  },
  // You threw him...
  thrown: {
    brat: ['WHEEEEEEE!', 'Me a ROCKET!', 'AGAAAAIN!'],
    sarcastic: ['Rude. RUUUDE!', 'So THIS is a career jump!', 'Me had plans todaaaay!'],
    dramatic: ['GOODBYE, WORLD!', 'MAMAAAAA!', 'Me see the LIGHT!'],
  },
  // You drove the keyboard into him
  bowled: {
    brat: ['HEY! Me was SITTING there!', 'Beep beep? BEEP BEEP?!', 'Me got run over! By LETTERS!'],
    sarcastic: ['Check your mirrors!', 'Hit by me own job. Typical.', 'You type AND drive like this?'],
    dramatic: ['The keyboard has TURNED on me!', 'Tell Mama it was the SPACE BAR!', 'STRUCK DOWN! By the letter Q!'],
  },
  // Your mouse came at him fast, and you've been mean before
  flinch: {
    brat: ['EEP! Not the face!', 'Me sorry! Me SORRY!', 'No pokey! NO POKEY!'],
    sarcastic: ['Me not scared. Me… stretching.', 'Oh good. The finger again.', 'Easy! Me bruise like a peach.'],
    dramatic: ['Not again… please…', 'Me too young! Me too CUTE!', 'Is this the end of baby?'],
  },
  // He's had enough petting to love you
  hug: {
    brat: ['MINE. Me keep it.', 'Me love you. Don’t tell nobody.', 'Huuug! No escape!'],
    sarcastic: ['This never happened.', 'Fine. You are me favorite boss.', 'Me billing you for this hug.'],
    dramatic: ['Never leave me! NEVER!', 'Me and you. Against ALL emails.', 'Me heart is so FULL!'],
  },
  // Got his hat back
  hat: {
    brat: ['Me hat! Me precious hat!', 'No hat, no cowboy!', 'Me head was NAKED!'],
    sarcastic: ['Nobody saw that.', 'Dress code. Very strict.', 'Hat hair. Wonderful.'],
    dramatic: ['We are never parting again!', 'Without it me is just… a baby.', 'It has seen things…'],
  },
  // ...and he landed
  landed: {
    brat: ['Again! …after me head stops.', 'Me bum! Me bum hurts!', 'Me landed! Give me ten monies!'],
    sarcastic: ['Smooth landing. Zero stars.', 'Me filing for workers’ comp.', 'You throw like a manager.'],
    dramatic: ['Is me alive? IS ME ALIVE?!', 'Tell Mama… me flew…', 'Me bones! All FOUR of them!'],
  },
  // You were mean to him, and he hasn't forgotten
  sulk: {
    brat: ['Me not talkin’ to you.', 'Hmph. HMPH!', 'Say sorry. With a snack.'],
    sarcastic: ['Me fine. Everything is “fine”.', 'Me updating me resume.', 'No, no. Keep working. Alone.'],
    dramatic: ['Me heart has a DENT in it…', 'Just leave me here. In the DARK.', 'Nobody ever pets me…'],
  },
  // You typed fast for a while
  phew: {
    brat: ['Phew! Me hands is SMOKIN’!', 'Phew… me did SO good!', 'Phew! Snack break?'],
    sarcastic: ['Phew. That’s me done for the year.', 'Phew. Do we get overtime?', 'Phew. Was any of it good?'],
    dramatic: ['Phew… me nearly DIED!', 'Phew… me little arms… so TIRED…', 'Phew! Tell them me was FAST!'],
  },
  // You picked him up
  carried: {
    brat: ['WHEEEE! Higher!', 'Put me DOWN! Me tell Mama!', 'Me can FLY!'],
    sarcastic: ['Me did not approve this transfer.', 'Watch the hat. It’s vintage.', 'So this is “upward mobility”.'],
    dramatic: ['Me see me whole life! It’s SHORT!', 'Not the hat! NOT THE HAT!', 'Tell Mama me loved her!'],
  },
  // ...and put him down again
  settled: {
    brat: ['Me live here now. MINE!', 'Again! AGAIN!', 'Me arms still reach! Hee hee!'],
    sarcastic: ['Corner office. Finally.', 'Remote work. Me love it.', 'Me could be further away. Try it.'],
    dramatic: ['Me SURVIVED! Barely!', 'Banished! To HERE!', 'New land! Me claim it for Mama!'],
  },
  // His own business
  money: {
    brat: ['Me RICH! Me buy ALL the snacks!', 'One monies! Two monies! FIVE monies!', 'Me greedy! Hee hee! Me SO greedy!', 'Money bath! MONEY BATH!'],
    sarcastic: ['Me diversify. Half snacks, half naps.', 'Tax? Me is a BABY. Good luck.', 'You work. Me collect. Nice system.', 'Me savings. From YOUR meetings.'],
    dramatic: ['MONEY! Me only true LOVE!', 'It fly away! Like me YOUTH!', 'Take it all! NO! GIVE IT BACK!'],
  },
  planes: {
    brat: ['Paper plane! PEW PEW!', 'Me hit your meetin’! Hee hee!', 'Incoming! WHEEEE!'],
    sarcastic: ['Me sending you a memo. By air.', 'Your report flies better this way.', 'Business class.'],
    dramatic: ['Fly! Tell Mama me is TRAPPED!', 'To the skies, me brave paper son!', 'It carries me DREAMS!'],
  },
  bubbles: {
    brat: ['BUBBLES! Pop ’em! POP ’EM!', 'Me made a big one! LOOK!', 'Bubble bubble bubble!'],
    sarcastic: ['The market. Before it pops.', 'Your work-life balance. Watch.', 'Me startup. Worth nine billion.'],
    dramatic: ['So pretty! So DOOMED!', 'Don’t pop them! They have FAMILIES!', 'Each one… a tiny GOODBYE…'],
  },
  milk: {
    brat: ['Me thirsty! Milk time!', 'Baba! Me want BABA!', 'Me need milk for me muscles!'],
    sarcastic: ['Me lunch break. It’s the law.', 'Oat milk. Me have standards.', 'You have coffee. Me have this.'],
    dramatic: ['One last drink, before the deadline…', 'Milk! Me only friend!', 'Bartender! Make it a DOUBLE!'],
  },
  burp: {
    brat: ['BUUURP! Hee hee! ’Scuse me!', 'BUUURP! That one was for YOU!', 'BUUURP! New high score!'],
    sarcastic: ['BURP. Put that in the minutes.', 'BURP. Me feedback on your work.', 'BURP. Regards.'],
    dramatic: ['BUUURP! …me SOUL left me body!', 'BUUURP! Me is EMPTY again!', 'BUUURP! Tell no one!'],
  },
  phone: {
    brat: ['Hello, Mama? {me} is workin’ AGAIN.|No. No play. NO SNACKS.|Uh-huh. Uh-huh. Me tell ’em.|Mama says you’re GROUNDED!', 'Mama! {me} is lookin’ at me!|…Still lookin’!|Mama says STOP LOOKIN’!'],
    sarcastic: ['Yes, hello, the boss?|{me} has been typing. Allegedly.|Mm-hm. Mm-hm. Fired, you say?|Me kidding. It’s Mama. She says hi.', 'Hi, me calling about me salary.|It’s zero. Me would like more.|…They hung up.'],
    dramatic: ['MAMA! Come get me! It’s AWFUL!|There’s spreadsheets EVERYWHERE!|{me} hasn’t smiled in HOURS!|…Pizza? Okay. Me stay.', 'Hello, police? A crime!|{me} stole me CHILDHOOD!|…What you mean, “it’s Mama”?'],
  },
  paint: {
    brat: ['Don’t look! It’s a SURPRISE!', 'Me drawin’! Shhh!', 'Me need the RED crayon!'],
    sarcastic: ['Quiet. This is art.', 'A picture of your career. One sec.', 'Me doing the slides for you.'],
    dramatic: ['Me MASTERPIECE! Nobody BREATHE!', 'Me paint your PAIN!', 'Art is SUFFERING! Pass the blue!'],
  },
  painted: {
    brat: ['TA-DAAA! Put it on the fridge!', 'Me made it for you! You like it?!', 'Me used ALL the crayons!'],
    sarcastic: ['Museum called. Me hung up.', 'Me charge forty monies. Fifty framed.', 'You could never. It’s fine.'],
    dramatic: ['BEHOLD! ART! In CRAYON!', 'Me put me whole HEART in it!', 'If you no like it, me DIE!'],
  },
  dance: {
    brat: ['DANCE PARTY! Shake your diaper!', 'Look at me GO!', 'Boogie boogie BOOGIE!'],
    sarcastic: ['Me performance review.', 'Team building. Join in.', 'This is me exit interview.'],
    dramatic: ['Me dance to FORGET!', 'Me body is a POEM!', 'One last dance before Monday!'],
  },
  // You stroke him...
  pet: {
    brat: ['Hee hee! That tickles!', 'Mmm… more. MORE!', 'Okay… me like you a LITTLE.'],
    sarcastic: ['Don’t stop. That’s an order.', 'Finally. Employee benefits.', 'Me allow this. Tell no one.'],
    dramatic: ['LOVE! So THIS is love!', 'Never leave me, {me}!', 'Me heart! It’s so WARM!'],
  },
  // ...after you made him sad
  soothed: {
    brat: ['*sniff*… okay. Me forgive you.', '*sniff*… you say sorry with SNACKS?', '*sniff*… we friends again?'],
    sarcastic: ['*sniff*… me lawyer will stand down.', '*sniff*… fine. But me took notes.', '*sniff*… apology accepted. Barely.'],
    dramatic: ['*sniff*… me LIVE again!', '*sniff*… hold me, {me}…', '*sniff*… me never doubted you…'],
  },
  // You typed a lot of keys
  streak: {
    brat: ['{n} KEYS! Me did ALL of them!', '{n} keys! Where me MONEY?!', '{n}! That’s the biggest number!'],
    sarcastic: ['{n} keys. Me want a raise.', '{n} keys. Employee of the month: me.', '{n} keys. And what did we say? Nothing.'],
    dramatic: ['{n} KEYS! Me little hands! LOOK!', '{n} keys! They’ll write SONGS!', '{n}! Me gave you me BEST years!'],
  },
  // You clicked him: he tells on you...
  poke: {
    brat: ['Mooom! {me} is HITTING me!', 'MAMA! {me} poked me!', 'Ow! Me tellin’ Mama on {me}!', 'Mooom! {me} won’t stop TOUCHIN’ me!', 'HEY! No hitting! Mama SAID!'],
    sarcastic: ['Mama? {me} is hitting staff again.', 'Ow. Me writing that down, {me}.', 'Mooom. {me} needs a time-out.', 'Hitting a baby. Bold, {me}.', 'Me calling HR. HR is Mama.'],
    dramatic: ['MAMA! {me} has STRUCK me!', 'Mooom! {me} is a MONSTER!', 'BETRAYED! By {me}! Mama, LOOK!', 'Ow! Me face! Me beautiful FACE!'],
  },
  // ...you did it again, and now he's hurt...
  hurt: {
    brat: ['{me} did it AGAIN, Mama…', 'That one really hurt…', 'Me thought we was FRIENDS…', 'Why you so mean to me, {me}…'],
    sarcastic: ['Fine. Me not crying. You crying.', 'Me had one friend. ONE.', 'Me therapist will hear about {me}.', 'Wow. And me made you a drawing…'],
    dramatic: ['Me little heart… it go CRACK…', 'Et tu, {me}…?', 'Tell Mama… me was brave…', 'Me only ever LOVED you, {me}…'],
  },
  // ...and that was one too many
  cry: {
    brat: ['WAAAAH! MAMAAAA! {me} HIT ME!', 'WAAAH! Me want MAMAAA!', 'WAAAH! {me} is a MEANIE!'],
    sarcastic: ['WAAAH! This is UNPROFESSIONAL!', 'WAAAH! Me QUIT! …with benefits!', 'WAAAH! MAMA! Get the LAWYER!'],
    dramatic: ['WAAAAH! GOODBYE, CRUEL {me}!', 'WAAAH! Me never love AGAIN!', 'WAAAH! MAMAAA! Avenge meee!'],
  },
  no: {
    brat: ['Nope! You’re not the boss of me!', 'Don’t wanna. Doin’ THIS.', 'I had a better idea!'],
    sarcastic: ['I heard you. I’m choosing not to.', 'Cute request. Denied.', 'Counterpoint: no.'],
    dramatic: ['An artist takes no ORDERS!', 'My heart says… something else.', 'I must follow my MUSE!'],
  },
  // His annoying habits
  squirt: {
    brat: ['Squirty squirty! You’re all WET!', 'Stick ’em up! It’s apple juice!'],
    sarcastic: ['Relax. It’s only water. Probably.', 'You looked dry. Like your emails.'],
    dramatic: ['Say hello to my little SQUIRT!', 'Feel the TEARS of my people!'],
  },
  eyes: { brat: ['Are you done yet? Pleeease?', 'Play with meeee.'], sarcastic: ['This is my “give me a raise” face.', 'I practiced this in a mirror.'], dramatic: ['You never look at me anymore.', 'Do you even KNOW my name?'] },
  roll: { brat: ['WHEEEEE!', 'I’m a tumbleweed!'], sarcastic: ['This is me, rolling my eyes.', 'Cardio. You should try it.'], dramatic: ['The world is SPINNING!', 'I have fallen… and I like it.'] },
  knock: { brat: ['Helloooo? You in there?', 'Lemme out! Lemme out!'], sarcastic: ['Is this thing on? Are YOU?', 'Anybody home? Thought not.'], dramatic: ['Trapped! Behind GLASS!', 'Can you HEAR me out there?!'] },
  prod: { brat: ['Poke. Poke. Poke. Poke.', 'Is it dead? I’m gonna poke it.'], sarcastic: ['“{task}”. Still here, I see.', 'Checking for signs of progress.'], dramatic: ['WAKE UP, {task}! WAKE UP!', 'It’s so cold. So unfinished.'] },
  chase: { brat: ['Gimme that arrow! GIMME!', 'I’m gonna GET it!'], sarcastic: ['You weren’t using it anyway.', 'Hold still. This is embarrassing.'], dramatic: ['My white whale! At LAST!', 'Come back! We could be HAPPY!'] },
  caught: { brat: ['GOT IT! It’s MINE now!'], sarcastic: ['Try clicking now. I’ll wait.'], dramatic: ['I’ll never let go. NEVER.'] },
  sing: { brat: ['This song’s got ninety verses!', 'I only know one chord. Listen!'], sarcastic: ['You looked like you needed this.', 'Focus music. You’re welcome.'], dramatic: ['A ballad. About MY feelings.', 'She left me… for a SPREADSHEET…'] },
  nag: { brat: ['Are we done yet?|How ’bout now?|Now?|…NOW?'], sarcastic: ['Quick question.|Follow-up question.|One more thing.|Never mind.'], dramatic: ['How long must I wait?|HOW LONG?|I grow old…|TELL ME!'] },
  time: { brat: ['{n} minutes left! That’s FOREVER!'], sarcastic: ['{n} minutes left. Use one. Any one.'], dramatic: ['Only {n} minutes left… to LIVE!'] },
  fog: { brat: ['Haaaah… I’m drawin’ on it!', 'Look! It’s YOU!'], sarcastic: ['Your screen was too clean.', 'There. A performance review.'], dramatic: ['My breath… my canvas… my ART.', 'So you’ll remember my face.'] },
  tantrum: {
    brat: ['WAAAAAH! I want a SNACK!', 'NO NO NO! Don’t WANNA!'],
    sarcastic: ['This is my “constructive feedback”.', 'I learned this from your meetings.'],
    dramatic: ['WAAAAH! The INJUSTICE!', 'I shall cry until it’s FRIDAY!'],
  },
  nap: { brat: ['I’m not even slee… zzz'], sarcastic: ['Your work moved me. To sleep.'], dramatic: ['Goodnight… sweet… deadline…'] },
  woke: { brat: ['I wasn’t sleepin’! YOU were!'], sarcastic: ['Did you finish? No? Shocking.'], dramatic: ['I dreamt you were productive!'] },
  // Getting rid of events, and leaving
  kill: { brat: ['Can I break it? I’m gonna break it!', 'Ooh! Ooh! Lemme do it!'], sarcastic: ['“Rescheduling” it. Permanently.', 'I never liked that one either.'], dramatic: ['{task}! Your time has COME!', 'Say goodbye, {task}!'] },
  killed: { brat: ['It was like that when I got here!', 'Oops. Hee hee. Next?'], sarcastic: ['Cleared your schedule. Literally.', 'Problem solved. You still have to go.'], dramatic: ['It’s over. I am a MONSTER.', 'It died as it lived: overbooked.'] },
  nothing: { brat: ['There’s nothin’ left to break!'], sarcastic: ['You’re out of events. Congrats.'], dramatic: ['Nothing remains. Only silence.'] },
  back: { brat: ['Fine! Have your boring stuff back!'], sarcastic: ['Resurrected. They’re not thrilled.'], dramatic: ['RISE! Rise from the dead!'] },
  sneeze: {
    brat: ['Ah… aaah… me nose…', 'It tickles! IT TICKLES!'],
    sarcastic: ['Hold on to your meetings…', 'Me allergic to your calendar…'],
    dramatic: ['It comes… it COMES…', 'Save yourselves! Ah… AAH…'],
  },
  sneezed: {
    brat: ['Me did a BIG one! Look! LOOK!', 'Oops. Me got some on Friday.'],
    sarcastic: ['Bless me. Thanks. Don’t get up.', 'Your week needed a rinse.'],
    dramatic: ['Me saw the OTHER SIDE!', 'Did me brain come out?!'],
  },
  banana: {
    brat: ['Nana! NANA time!', 'Me eat it ALL. No sharin’!'],
    sarcastic: ['Potassium. For productivity.', 'Lunch and learn. Me does the lunch.'],
    dramatic: ['Me last banana! We had PLANS!', 'Sweet yellow friend… forgive me!'],
  },
  slipped: { brat: ['WAAAH! Who PUT that there?!'], sarcastic: ['Me saw that coming. Honestly.'], dramatic: ['BETRAYED! By LUNCH!'] },
  stampede: {
    brat: ['Me invited me COUSINS!', 'You hear that? Hee hee hee…'],
    sarcastic: ['Me called for backup. All of it.', 'Team building. Brace yourself.'],
    dramatic: ['The ground… it TREMBLES!', 'They is coming. ALL of them.'],
  },
  cousins: { brat: ['They come back tomorrow! Hee hee!'], sarcastic: ['They bill by the hour.'], dramatic: ['Goodbye, me people! GOODBYE!'] },
  ceiling: {
    brat: ['Watch THIS!', 'The floor is LAVA! Me go UP!'],
    sarcastic: ['Me working remotely. From up there.', 'Climbing the ladder. Skipping it.'],
    dramatic: ['Gravity! Me QUIT!', 'Me was born to FLY! Sort of!'],
  },
  gravity: { brat: ['Uh oh. Me looked down.'], sarcastic: ['Ah. Physics. Right.'], dramatic: ['Tell Mama… me was TALL…'] },
  giant: { brat: ['Me come closer. Hee hee.'], sarcastic: ['One moment. Me checking something.'], dramatic: ['Me must see your SOUL!'] },
  closeup: {
    brat: ['HELLOOO! Me see your NOSE!', 'You got crumbs! Me see CRUMBS!', 'BOO! …Was you scared?'],
    sarcastic: ['Eleven tabs. ELEVEN.', 'So this is what tired looks like.', 'You’re on mute.'],
    dramatic: ['Let me IN! It’s cold in the internet!', 'So close… and yet… GLASS!', 'Me see the sadness! And lunch!'],
  },
  messy: { brat: ['No cleanin’? BEST DAY EVER!'], sarcastic: ['Finally. A workplace with culture.'], dramatic: ['Me LEGACY shall remain!'] },
  tidied: { brat: ['Fine. Me clean. Boooring.'], sarcastic: ['Evidence? What evidence.'], dramatic: ['Me life’s work! SWEPT AWAY!'] },
  wild: { brat: ['I do what I WANT now!'], sarcastic: ['You took the brakes off. Bold.'], dramatic: ['Chaos! My oldest friend!'] },
  meek: { brat: ['I’ll be good. … Maybe.'], sarcastic: ['Quieter? I was barely trying.'], dramatic: ['You wish me… SILENT?'] },
  worse: { brat: ['Oh, you’re gonna REGRET that!'], sarcastic: ['You asked for more. In writing.'], dramatic: ['You’ve unleashed the STORM!'] },
  bye: {
    brat: ['Fine! I didn’t wanna play anyway!', 'I’m tellin’!'],
    sarcastic: ['Finally. Past my bedtime.', 'You’ll miss me by lunch.'],
    dramatic: ['Cast out! A CHILD! In this weather!', 'So this is how it ends.'],
  },
  over: { brat: ['TIME’S UP! We did it! Mostly me!'], sarcastic: ['Time’s up. You did… things.'], dramatic: ['It’s over! We SURVIVED!'] },
};

// He only says these right after you press a key, and while you type he makes no sound. So nobody recorded them.
const SILENT = new Set(['type', 'elsewhere', 'fast', 'typo', 'mash', 'stuck', 'enter', 'streak']);

const Banter = (() => {
  const used = new Map(), written = new Map(); // written: what he says, and the line it came from, before your name went in. Recordings are filed under that
  // A line for a moment. Nothing comes back until the others have had their turn.
  function line(key, humor = 'sarcastic', { task = 'this', n = '', me = '' } = {}) {
    task = String(task).replace(/\|/g, '/'); me = String(me).replace(/\|/g, '/'); // a | starts a new bubble
    const kinds = Object.keys(BANTER[key]), kind = kinds.includes(humor) ? humor : kinds[Math.floor(Math.random() * kinds.length)], pool = BANTER[key][kind], name = `${key} ${kind}`;
    let left = (used.get(name) ?? []).filter((l) => pool.includes(l)); if (!left.length) { left = [...pool]; const last = used.get(`${name} last`); if (left.length > 1) left = left.filter((l) => l !== last); }
    const said = left.splice(Math.floor(Math.random() * left.length), 1)[0]; used.set(name, left); used.set(`${name} last`, said);
    const fill = (text) => text.replace(/(\{n\} minutes)/, () => (n === 1 ? '1 minute' : `${n} minutes`)).replace('{n}', () => n).replaceAll('{me}', () => me || 'Mister Important').replace('{task}', () => task);
    if (written.size > 300) written.clear();
    return said.split('|').map((part) => { const full = fill(part); written.set(full, part); return full; }).join('|');
  }
  return { line, written: (said) => written.get(said) ?? said };
})();
if (typeof module !== 'undefined') module.exports = { HUMORS, BANTER, SILENT, Banter };
