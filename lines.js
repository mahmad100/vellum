// What the Foreman says. Every move has a few scripts, and one script is used from its first line to its last, so
// what people say answers what came before. BEATS lists the moments of each move, in the order of the script.
// {task} is the event's name, {n} a number. The suggestive moods never mention {task}: it can be somebody's name.
const BEATS = {
  whip: ['start', 'end'], ultra: ['start', 'end'], airstrike: ['start', 'end'], dynamite: ['start', 'end'], ride: ['start'],
  lasso: ['start', 'end'], poster: ['start', 'end'], brand: ['start', 'end'], camp: ['start', 'end'], crew: ['start', 'workers', 'end'],
  duel: ['rival', 'end'], shootout: ['start', 'back', 'end'], slap: ['start', 'event', 'end'], sword: ['start', 'end'],
  backstab: ['start', 'thanks', 'event', 'end'], done: ['start'], nap: ['start', 'end'], clean: ['end'],
  hostage: ['start', 'demand', 'doubt', 'oath', 'free', 'end'], javelin: ['start', 'end'],
  drive: ['start', 'first', 'second', 'third', 'event', 'bye', 'end'], battle: ['aboard', 'aim', 'nuke', 'win', 'miss'],
};
const VOICES = {
  classic: { name: 'Cowboy', scenes: {
    whip: [['Hyah! Get movin’, {task}!', 'Now it’s awake.'], ['This one’s draggin’ its feet.', 'There. Picked up the pace.'], ['Deadlines don’t wait!', 'And neither does my whip.']],
    ultra: [['Stand back. This is the big one.', '…that felt good.'], ['Been savin’ this one up…', 'Heard that in the next county.']],
    airstrike: [['Air support, on {task}. TAKE COVER!', '{task} secured.'], ['INCOMING!', 'They never miss. Mostly.']],
    dynamite: [['Fire in the hole!', 'That oughta get it off the ground.'], ['Short fuse. Like mine.', 'Moved it a little.']],
    ride: [['Outta the way! Comin’ through!'], ['Yee-haw! Mind the hooves!']],
    lasso: [['Come here, {task}.', '{task} ain’t goin’ nowhere.'], ['This one keeps slippin’ away.', 'Tied down. Try reschedulin’ now.']],
    poster: [['Wanted: {task}. Always late.', 'Now everybody knows its face.'], ['Seen this one? Dodges everybody.', 'Reward: one free evening.']],
    brand: [['Hold still. This’ll sting.', 'Branded. It’s yours for good.'], ['Iron’s hot. So’s the deadline.', 'Now it’s official.']],
    camp: [['Let’s sit with this one a while.', 'Fire stays. So do you.'], ['Long task. Needs a campfire.', 'That’s the only song I know.']],
    crew: [['Everybody on {task}!', 'Overtime? Again?!', 'They work till you say stop.'], ['Boys, this one needs muscle.', 'Is this one unpaid too?', 'Best crew money didn’t buy.']],
    duel: [['Just five more minutes…', 'Your five minutes are up.'], ['We could start tomorrow…', 'Tomorrow’s cancelled. Go on.'], ['One more video first…', 'Show’s over. Get to it.']],
    shootout: [['Cover me! I’m goin’ in!', 'It’s shootin’ BACK?!', '{task} won’t bother you again.'], ['Behind the tree! Quick!', 'Who gave it a GUN?!', 'Good tree. Great tree.']],
    slap: [['C’mere a second.', 'What was THAT for?!', 'That’s for the snooze button.'], ['Look at me when I’m talkin’.', 'My FACE!', 'Now you’re payin’ attention.']],
    hostage: [['He’s got my PS5! Say yes!', 'Do your task, or the PS5 gets it!', 'I don’t believe you.', 'PROMISE me.', 'Hm. Pleasure doin’ business.', 'You gave your word. Get to it.'], ['He works for the Deadline! Say yes!', 'Start workin’, or his stuff gets it!', 'That’s what you said yesterday.', 'Say it like you mean it.', 'Fine. I’ll be watchin’.', 'Well? A promise is a promise.']],
    javelin: [['Heads up! Comin’ in long!', 'Bullseye. Ish.'], ['Stand clear of the deadline!', 'That’s a new county record.']],
    sword: [['Too big to do in one go…', 'Now it’s two small tasks.'], ['One clean cut…', 'Half now. Half after a snack.']],
    backstab: [['Proud of you, {task}.', 'Aw, thanks!', 'Et tu, cowboy?!', 'Nothin’ personal. It’s a deadline.'], ['You and me, pals forever.', 'Really? Pals?', 'We were PALS!', 'I got a schedule to keep.']],
    done: [['{task}: DONE!'], ['That’s {task} off the list!']],
    nap: [['Wake me when you’re done.', 'I wasn’t sleepin’.'], ['Just restin’ my eyes.', 'What year is it?']],
    clean: [['Spotless!'], ['Like I was never here.']],
    drive: [
      ['You hear that engine…?', 'Welcome to the drive-thru.', 'One {task}. Extra crispy.', 'ORDER UP, BOYS!', 'I ordered NUGGETS!', 'Rate us five stars!', 'Did anybody get that plate?!'],
      ['Oh no. Not THEM.', 'Yo, is that {task}?', 'That’s the one. Owes us three deadlines.', 'TIME TO COLLECT!', 'I was gonna pay Friday!', 'Friday was LAST week!', 'Friends of yours?'],
      ['Who honks like that?', 'Sir, is this your parking spot?', 'It’s been in it for an hour.', 'WRITE IT A TICKET!', 'I had a PERMIT!', 'Tell it to the judge!', 'Tough parkin’ around here.'],
    ],
    battle: [['Permission to come aboard!', 'Click to fire. Start with {task}!', 'Uh… captain? That’s the big one.', '{n} hits. Productivity restored.', 'Didn’t hit a thing. Relatable.'], ['Man the cannons!', '{task}, dead ahead. Click to fire!', 'Everybody down!', '{n} hits! Drinks are on you.', 'The fish are terrified. Good job.']],
  }, lines: {
    refused: ['You monster. That was my PS5.', 'A small funeral. Then back to work.'],
    grab: ['Put me DOWN!', 'Whoa! Watch the hat!'], stop: ['Alright, alright!', 'Fine. I’ll stop.'], home: ['Fine. I live here now.'], drop: ['{task}? Say no more.'], now: ['{task}. NOW.', 'It’s time. {task}. Go.'], soon: ['{task} in {n} min. Boots on!'], range: ['Out of range, sailor.'], hello: ['Howdy, partner.'],
    quip: ['Quit starin’. Start doin’.', 'That tab ain’t gonna close itself.', 'I’ve seen glaciers work faster.', 'Coffee break’s over, partner.', 'You call that a schedule?', 'I’m watchin’ you.'],
  } },

  flirty: { name: 'Smooth Talker', faces: ['wink', 'love', 'joy'], rest: 'calm', tone: [0.9, 1.05], hearts: true, scenes: {
    whip: [['Watch my wrist, gorgeous.', 'All in the wrist. You noticed.'], ['This one’s botherin’ you, darlin’?', 'It won’t keep you from me now.']],
    ultra: [['This one’s just to impress you.', 'So… are you impressed?'], ['Hold my hat, sugar.', 'You can give me my hat back now.']],
    airstrike: [['I got you fireworks, darlin’!', 'Prettier than flowers, right?'], ['Get behind me, beautiful!', 'You okay? You look okay. Real okay.']],
    dynamite: [['Somethin’ to match your spark.', 'You still light up a room better.'], ['Stay close to me for this.', 'Was that the blast, or my heart?']],
    ride: [['Hop on, good lookin’!'], ['Watch me ride by, sugar!']],
    lasso: [['I’d rather be ropin’ you.', 'Caught it. You’re next, darlin’.'], ['Never let a good one get away.', 'See? I hold on tight.']],
    poster: [['Your picture would look better.', 'Wanted: your phone number.'], ['Only thing I want is you.', 'But this one’s wanted, too.']],
    brand: [['Careful, it’s hot. Like you.', 'Now it’s yours. So am I.'], ['Should I write our initials?', 'Next time, with a little heart.']],
    camp: [['You, me, one little campfire…', 'I wrote that song for you.'], ['Scoot closer, it’s cold.', 'Best date I ever had.']],
    crew: [['Boys, make it pretty for my darlin’.', 'He’s in love again.', 'Only the best for you.'], ['They’ll work. You sit with me.', 'We can hear you two.', 'Ignore them. Look at me.']],
    duel: [['Stay in bed with me…', 'Back off. They’re with me.'], ['Ditch work. Pick me…', 'I treat you better than that one.']],
    shootout: [['I’ll protect you, darlin’!', 'Jealous little thing, isn’t it?', 'Nobody shoots at my sweetheart.'], ['Blow me a kiss for luck!', 'It’s jealous of us!', 'That kiss worked.']],
    slap: [['Rude to keep you waitin’.', 'Who’s waiting?!', 'My favorite person, that’s who.'], ['Eyes off my darlin’.', 'I’m an EVENT!', 'And they’re out of your league.']],
    hostage: [['That’s our movie night, darlin’!', 'Do your task, or the PS5 gets it!', 'Cute. I don’t believe you.', 'Look me in the eyes. Promise.', 'Aw. You had me at “promise”.', 'My hero. Now go be busy.'], ['Not the gym! I flex for you!', 'Start workin’, or his stuff gets it!', 'You say that to everybody.', 'Promise me. Pinky out.', 'Okay, okay. I’m a softie.', 'Keepin’ promises looks good on you.']],
    javelin: [['Watch my form, darlin’.', 'Straight to the heart.'], ['This one’s for you, sugar.', 'Did you see that? Say yes.']],
    sword: [['Let me lighten your load.', 'Half for you, half for me.'], ['Sharp. Like your outfit.', 'More free time. For us.']],
    backstab: [['Well, don’t you look lovely.', 'Oh! Thank you!', 'You said I was LOVELY!', 'Only got eyes for one.'], ['We should talk, sweetie.', 'Is it good news?', 'It was NOT good news!', 'My heart was already taken.']],
    done: [['Smart AND gorgeous. DONE!'], ['Done! Now smile for me.']],
    nap: [['I’ll be dreamin’ about you.', 'You were in it. Lookin’ good.'], ['Tuck me in?', 'Mornin’, beautiful.']],
    clean: [['All clean. Just for you.'], ['Tidy place for a pretty face.']],
    drive: [['Fancy car. Not as fancy as you.', 'Hey, good lookin’. Waitin’ long?', 'We brought you a little surprise.', 'COVER YOUR EYES, BEAUTIFUL!', 'Flowers would’ve been FINE!', 'You got our number. Call us.', 'They’re not your type. I am.'], ['Were you expectin’ a date?', 'Is this one botherin’ you, cutie?', 'Nobody bothers our cutie.', 'THIS ONE’S FOR YOU!', 'I was just SITTING here!', 'See you Saturday, cutie!', 'Saturday? You’re busy. With me.']],
    battle: [['Welcome to our cruise, darlin’.', 'You pick the target, gorgeous.', 'Hold my hand for this one.', '{n} hits. Straight to my heart.', 'You missed. But I miss you more.']],
  }, lines: {
    grab: ['Ooh. Strong hands.', 'Swept me off my feet!'], stop: ['Anything you say, sugar.'], home: ['Closer to you? Gladly.'], drop: ['Good pick. Great taste.'], now: ['It’s time, darlin’. Dazzle me.'], soon: ['{n} min, darlin’. You’ll be great.'], range: ['Too far, sugar. Come closer.'], hello: ['Well, hello there.'],
    quip: ['You’ve got a cute focus face.', 'I’d cancel plans for you.', 'Just checkin’ in on my favorite.', 'Finish up. Then smile at me.'],
  } },

  assertive: { name: 'The Boss', tone: [0.95, 0.9], scenes: {
    whip: [['{task}. Move. I won’t repeat it.', 'Good. Keep that pace.'], ['Three reminders. That’s all you get.', 'That was three.']],
    ultra: [['One strike. Full force.', 'Said once. Done once.'], ['I’m making this very clear.', 'Any questions? Good.']],
    airstrike: [['Coordinates locked: {task}.', 'Target down. Next item.'], ['Clear the area. Now.', 'Area clear. Your turn.']],
    dynamite: [['Obstacles get removed.', 'Removed.'], ['Step back. I’m handling this.', 'Handled.']],
    ride: [['Straight through. No detours.'], ['I don’t go around problems.']],
    lasso: [['{task} stays where you put it.', 'Locked in. No rescheduling.'], ['No more slipping.', 'It’s not moving. Neither are you.']],
    poster: [['Everyone will know about {task}.', 'Now you’re accountable.'], ['Put it where you can see it.', 'No more “I forgot”.']],
    brand: [['Commit to it.', 'That’s permanent. So is your word.'], ['Your name goes on this.', 'You own it now. Act like it.']],
    camp: [['We stay until it’s finished.', 'I’m not leaving. Neither are you.'], ['Sit. Focus. One hour.', 'See? You can sit still.']],
    crew: [['You three. {task}. Now.', 'Yes, boss!', 'That’s how you delegate.'], ['I want this done right.', 'Right away!', 'They don’t make excuses.']],
    duel: [['Can we talk about this…', 'No.'], ['Maybe later…', 'I don’t do later.']],
    shootout: [['Hold position. On my mark.', 'It’s resisting. Hold the line.', '{task}. Resolved.'], ['We finish this today.', 'It wants to argue. Fine.', 'Argument over.']],
    slap: [['We need to talk.', 'About WHAT?!', 'Your attitude.'], ['You were warned.', 'I was NOT!', 'Consider this the warning.']],
    hostage: [['Stay calm. We negotiate.', 'Start the task, or the PS5 gets it.', 'Not convincing. Try again.', 'I need a commitment. Promise.', 'Terms accepted. Release them.', 'You committed. Begin now.'], ['Nobody moves. That is MY gym.', 'One task. Or his things go.', 'Your record says otherwise.', 'Give me your word.', 'Good. That’s an agreement.', 'Agreement made. Execute.']],
    javelin: [['Target acquired. Throwing.', 'On point.'], ['Distance: far. Excuses: none.', 'Personal best. Your turn.']],
    sword: [['Break it down.', 'Two parts. Start with the first.'], ['Too much scope. Cutting it.', 'Now it’s realistic.']],
    backstab: [['Good work so far, {task}.', 'Thank you, boss!', 'So far?!', 'You’re being replaced. By results.'], ['Let’s do your review.', 'I’ve been so good!', 'That’s my REVIEW?!', 'Needs improvement.']],
    done: [['{task}. Finished. As agreed.'], ['Done. I expected nothing less.']],
    nap: [['Ten minutes. Not eleven.', 'Rested. Back to it.'], ['Rest is part of the plan.', 'On schedule.']],
    clean: [['Clean. Keep it that way.'], ['Order restored.']],
    drive: [['Right on time. I like that.', 'Target confirmed: {task}.', 'Ten seconds. In and out.', 'EXECUTE!', 'Can we NEGOTIATE?!', 'No. Drive.', 'Professionals. Take notes.'], ['Nobody move.', 'Did it meet the deadline?', 'It did not.', 'THEN WE’RE DONE TALKING!', 'I needed an EXTENSION!', 'Extension denied!', 'Harsh. Fair, though.']],
    battle: [['I’m taking command.', 'Target: {task}. Fire when ready.', 'Approved. Brace.', '{n} hits. Acceptable.', 'Zero hits. We do drills tomorrow.']],
  }, lines: {
    grab: ['Put me down. Now.'], stop: ['Understood.'], home: ['This is my spot.'], drop: ['{task}. Consider it handled.'], now: ['{task} starts now. Be there.'], soon: ['{task} in {n} min. Be early.'], range: ['Out of range. Aim properly.'], hello: ['Let’s get to work.'],
    quip: ['Pick one thing. Finish it.', 'You’re better than this tab.', 'Decide. Then move.', 'I expect progress.'],
  } },

  thirsty: { name: 'Thirsty', faces: ['hot', 'love'], rest: 'calm', tone: [0.95, 1.1], hearts: true, discreet: true, partner: 'grump', scenes: {
    whip: [['Oh, we’re usin’ the WHIP tonight?', 'I need to sit down. Wow.'], ['Is it hot in here, or is it leather?', 'It’s the leather. Definitely.']],
    ultra: [['I’ve been buildin’ up to this ALL day.', '…I need a cold shower.'], ['I can’t hold it much longer!', 'Whew. Gonna need a minute.']],
    airstrike: [['Oh, they’re comin’ in hot!', 'Not as hot as you. Good lord.'], ['Get down! Lower! Oh my.', 'You can get up. Or don’t.']],
    dynamite: [['One spark and I’m gone.', 'That’s what you do to me.'], ['I’m about to blow!', 'My knees are weak, darlin’.']],
    ride: [['Save a horse… you know the rest!'], ['Look at me bounce, darlin’!']],
    lasso: [['Tie me up next. I’m serious.', 'I tie a real good knot. Just sayin’.'], ['Ropes. Why’d it have to be ropes.', 'I’m sweatin’. Are you sweatin’?']],
    poster: [['I want you. It says so right here.', 'Wanted. Badly. Any time.'], ['Up against the wall. The POSTER.', 'I need some air.']],
    brand: [['Hot. So hot. The iron, too.', 'That sizzle was me.'], ['Where do you want it?', 'Mark me next. Please.']],
    camp: [['One sleepin’ bag. Oh no.', 'We could still share it…'], ['Body heat’s important out here.', 'I’m still warm. Real warm.']],
    crew: [['Shirts off, boys. It’s hot out.', 'There’s a DRESS code, boss.', 'I said what I said.'], ['Look at those tool belts.', 'He’s staring again.', 'I’m supervisin’. Closely.']],
    duel: [['Come back to bed…', 'I was considerin’ it, too.'], ['Lie down with me…', 'Only one gets to lie down with me.']],
    shootout: [['Hold me! I mean, cover me!', 'It’s feisty. I like feisty.', 'Danger gets me goin’.'], ['Squeeze in behind this tree!', 'Closer! It’s dangerous out there!', 'We could stay back here…']],
    slap: [['C’mere. Bend a little.', 'EXCUSE me?!', '…do me next.'], ['My hand’s been itchin’.', 'OW! My side!', 'Look at that color. Mmm.']],
    hostage: [['Not my gym! Look at these arms…', 'Work, or the PS5 gets it!', 'Mmm… not convinced.', 'Beg. I mean, promise.', 'Whew. Is it hot in here?', 'I love a person of their word…'], ['I’m a sucker for a mask…', 'Start, or his stuff gets it!', 'Say it slower. I doubt it.', 'Promise me. Breathe it.', 'That… did somethin’ to me.', 'I need a cold drink. Go work.']],
    javelin: [['Look at the length of this thing.', 'All the way in. Nice.'], ['I’ve been stretchin’ for this…', 'Stuck the landin’. And I’m sweatin’.']],
    sword: [['Look how long it is. The SWORD.', 'Smooth all the way through.'], ['I polished it all mornin’.', 'Worth all that polishin’.']],
    backstab: [['Mmm. Look at you.', 'Um… thanks?', 'I felt that!', 'I was just gettin’ close.'], ['Come a little closer…', 'Like this?', 'Not THAT close!', 'I get carried away.']],
    done: [['Finished! I nearly did, too.'], ['Done! Competence is so hot.']],
    nap: [['Bed. Finally. You comin’?', 'You were in my dream. Don’t ask.'], ['There’s room for two…', 'Why’d you wake me? It was gettin’ good.']],
    clean: [['Shame. I like it dirty.'], ['On my knees, scrubbin’. For you.']],
    drive: [['Masks. Oh, I like masks.', 'It’s so hot under this thing.', 'Then take it off, big guy.', 'FOCUS! …okay, later!', 'Get a ROOM!', 'Back seat’s free, sweetheart!', 'I nearly got in that car.'], ['Big car. Big… wheels.', 'We’ve been drivin’ all night.', 'I could go all night.', 'SAVE IT FOR AFTER!', 'After WHAT?!', 'Wouldn’t you like to know!', 'I would like to know.']],
    battle: [['Ahoy. It’s hot below deck.', 'Point it anywhere you like.', 'That’s a big one. Oh my.', '{n} hits. I felt every one.', 'You missed. Try a firmer grip.']],
  }, lines: {
    grab: ['Don’t you dare let go.', 'Right there. Hold me right there.'], stop: ['But I was SO close!'], home: ['Right here. Right now. I mean, hi.'], drop: ['Ohh, that one. Good choice.'], range: ['Can’t reach that far. Yet.'], hello: ['Oh. Oh no. You’re gorgeous.'],
    noise: ['Ohhh yeah.', 'Mmm-mmm-MMM.'], sit: ['Ahhh. That’s the spot.'], caught: ['What? I’m hangin’ a sign.', 'Loose nail. Why, what’d you think?'],
  } },

  shameless: { name: 'No Shame', faces: ['smug', 'wink', 'hot'], rest: 'smug', tone: [0.82, 0.85], hearts: true, discreet: true, partner: 'diva', scenes: {
    whip: [['You’ve been bad. Real bad.', 'Say thank you.'], ['Safe word’s “deadline”.', 'You never said it. Noted.']],
    ultra: [['Deep breath. This one’s intense.', 'Was it good for you, too?'], ['I only do this on the third date.', 'So… breakfast?']],
    airstrike: [['I called some friends. Hope that’s okay.', 'They always finish so fast.'], ['On your back! Look at the sky!', 'You can stay down there, sugar.']],
    dynamite: [['Slow at first. Then all at once.', 'That’s how I do everything.'], ['Wanna feel the earth move?', 'You’re welcome.']],
    ride: [['I only ride bareback!'], ['Eight seconds? I last ALL night!']],
    lasso: [['Wrists or ankles?', 'Nice and tight. Just how you like it.'], ['I brought the good rope.', 'You’re not goin’ anywhere tonight.']],
    poster: [['Nail it. Hard.', 'I do my best work against a wall.'], ['Wanted in every bedroom in town.', 'Guilty on all counts.']],
    brand: [['This is gonna leave a mark.', 'You should see my other ones.'], ['Beg for it.', 'Now you’re mine.']],
    camp: [['Clothes are dryin’. All of them.', 'I know other ways to stay warm.'], ['Zip the bags together.', 'I play with my fingers. Slowly.']],
    crew: [['All three of you. Get on it.', 'We charge by the hour.', 'Worth every penny.'], ['Work it, boys. Harder.', 'He’s talking to US, right?', 'I’m talkin’ to everybody.']],
    duel: [['I can make you feel good…', 'Not as good as I can.'], ['Nobody has to know…', 'I’d know. I’d want to watch.']],
    shootout: [['My gun’s always loaded.', 'It gives as good as it gets!', 'Now I need a cigarette.'], ['Up against the tree. Now.', 'Rough! I like it!', 'I’ve still got bark on my back.']],
    slap: [['Turn around, sweetheart.', 'Do you know who I AM?!', 'Some folks pay extra for that.'], ['Somebody asked for a spankin’.', 'It was my evil TWIN!', 'My mistake. Who was it? You?']],
    hostage: [['Tied up? Without me?', 'Work, or the PS5 gets it!', 'You’re teasin’. I can tell.', 'On your knees and promise.', 'Good. I like ’em obedient.', 'Now go do as you’re told.'], ['He brought rope. I’m listenin’.', 'Start, or his stuff gets it!', 'Mm. Fake. I know fake.', 'Promise. And say please.', 'That’s what I like to hear.', 'A promise? I’m all worked up.']],
    javelin: [['It’s all in the hips.', 'Deep. Real deep.'], ['Long, hard, and airborne.', 'Right where I wanted it.']],
    sword: [['Wait till you see me unsheathe it.', 'I’m very good with my sword.'], ['One long, slow stroke…', 'Leaves ’em in pieces every time.']],
    backstab: [['I love watchin’ you from behind.', 'Who said that?', 'From BEHIND?!', 'I told you. My favorite angle.'], ['Relax. Let me rub your back.', 'Finally. Some SERVICE.', 'That’s NOT a massage!', 'Deep tissue costs extra.']],
    done: [['Now THAT is a happy ending.'], ['Finished. Together, like always.']],
    nap: [['I sleep naked. Just so you know.', 'Pass me my hat. And… my pants.'], ['Bed’s warm. Get in.', 'You stole the covers. Worth it.']],
    clean: [['Clean enough to get filthy again.'], ['I even changed the sheets.']],
    drive: [['Oh. I know these three. VERY well.', 'We heard you like it rough.', 'The masks stay ON.', 'EVERYBODY UNLOAD!', 'This gown is a RENTAL!', 'We always finish together!', 'They never stay for breakfast.'], ['The back seat has stories.', 'Room for one more in here.', 'It’s a tight squeeze.', 'HOLD ON TO SOMETHIN’!', 'Not the HAIR!', 'Same time tomorrow? Wear less!', 'I’ll wear nothin’.']],
    battle: [['Welcome to the love boat.', 'Tell me where you want it.', 'I’ve never had one this big.', '{n} times. Not even my record.', 'It happens to everybody, sugar.']],
  }, lines: {
    grab: ['Mmm. Harder.', 'Buy me dinner first. Or don’t.'], stop: ['Fine. I’ll finish on my own.'], home: ['I like this position.'], drop: ['On top of it already.'], range: ['Longer reach than that, sugar.'], hello: ['My place or your calendar?'],
    noise: ['Ohhh yeah.', 'Mmm-mmm-MMM.'], sit: ['Ahhh. That’s the spot.'], caught: ['What? I’m hangin’ a sign.', 'Loose nail. Why, what’d you think?'],
  } },

  angry: { name: 'Hothead', hot: true, tone: [1.2, 1.15], scenes: {
    whip: [['MOVE, {task}! MOVE!', 'AND STAY AWAKE!'], ['WHAT is this still doing here?!', 'I’ll do it AGAIN! Try me!']],
    ultra: [['THAT’S IT! I’VE HAD IT!', 'I feel NO better!'], ['You wanna see MAD?!', 'THAT was mad!']],
    airstrike: [['BURN IT ALL DOWN!', 'AND THE HORSE IT RODE IN ON!'], ['I CALLED THE AIR FORCE!', 'They hung up on me TWICE first!']],
    dynamite: [['I am THIS close to exploding!', 'SEE?! SEE WHAT HAPPENS?!'], ['FINE! We do it the LOUD way!', 'WHAT?! I CAN’T HEAR YOU!']],
    ride: [['GET OUT OF THE ROAD!'], ['I HAVE THE RIGHT OF WAY!']],
    lasso: [['GET BACK HERE, {task}!', 'RESCHEDULE THAT! I DARE YOU!'], ['You don’t walk away from ME!', 'SIT! STAY!']],
    poster: [['EVERYBODY LOOK AT THIS ONE!', 'SHAME! SHAME!'], ['{task}! Public enemy number one!', 'And I drew the mustache MYSELF!']],
    brand: [['HOLD STILL, I SAID!', 'NOW it’s in WRITING!'], ['Since nobody LISTENS…', 'CAN YOU READ IT NOW?!']],
    camp: [['I’m going to SIT here and CALM DOWN!', 'IT DIDN’T WORK!'], ['Doctor says music helps. FINE!', 'I HATE THIS SONG!']],
    crew: [['WHY IS NOBODY WORKING?!', 'He’s been like this all day.', 'I HEARD THAT!'], ['FASTER! It’s not a museum!', 'Yes sir. Sorry sir.', 'Do I have to do EVERYTHING?!']],
    duel: [['Calm down, five minutes…', 'DON’T TELL ME TO CALM DOWN!'], ['What’s the rush…', 'THE RUSH IS THE DEADLINE!']],
    shootout: [['COME OUT AND FIGHT!', 'OH, YOU WANT SOME TOO?!', 'AND STAY DOWN!'], ['You picked the WRONG cowboy!', 'NOT THE TREE! I LIKE THE TREE!', 'That was for the TREE!']],
    slap: [['COME HERE!', 'Why are you YELLING?!', 'I’M NOT YELLING!'], ['You said FIVE MINUTES!', 'I said FIFTEEN!', 'SAME THING!']],
    hostage: [['PUT! THE PS5! DOWN!', 'WORK! OR THE PS5 GETS IT!', 'LIAR! I DON’T BELIEVE YOU!', 'PROMISE! OUT LOUD!', 'FINE! TAKE ’EM!', 'YOU PROMISED! SO MOVE!'], ['WHO LET HIM IN HERE?!', 'START! OR I SHOOT HIS STUFF!', 'YOU SAID THAT LAST TIME!', 'SWEAR IT! NOW!', 'OKAY! I’M CALM! I’M CALM!', 'NO MORE EXCUSES! GO!']],
    javelin: [['CATCH THIS!', 'STAY! DOWN!'], ['I’M DONE WITH THIS TASK!', 'AND DON’T COME BACK!']],
    sword: [['TOO! MUCH! WORK!', 'THERE! Now there’s LESS!'], ['I’ll cut this one SHORT!', 'IS THAT SHORT ENOUGH?!']],
    backstab: [['Great. Job. {task}.', 'Are you okay?', 'You’re NOT okay!', 'I’M FINE!'], ['I’m not even mad.', 'Oh, good!', 'You LIED!', 'OF COURSE I’M MAD!']],
    done: [['FINALLY! {task}! DONE!'], ['DONE! Was that so HARD?!']],
    nap: [['Nobody. Wake. Me.', 'WHO WOKE ME?!'], ['I’m going to my QUIET PLACE!', 'It was LOUD in there!']],
    clean: [['I am NOT your maid!'], ['Next one who spills, MOPS!']],
    drive: [['Oh, NOW they show up?!', 'THERE IT IS!', 'WHO PARKED THIS HERE?!', 'NOBODY! BLOCKS! MY LANE!', 'I LIVE here!', 'AND USE YOUR BLINKER!', 'And they call ME angry!'], ['TURN THAT MUSIC DOWN!', 'We waited NINE minutes!', 'And they forgot the SAUCE!', 'WHERE’S MY SAUCE?!', 'I don’t WORK here!', 'ONE STAR! AND I’M BEIN’ GENEROUS!', 'Okay, the sauce thing is fair.']],
    battle: [['GET THIS BOAT MOVING!', 'SHOOT {task} ALREADY!', 'FINALLY! THE BIG ONE!', '{n} hits! SHOULD’VE BEEN MORE!', 'ZERO?! ARE YOU KIDDING ME?!']],
  }, lines: {
    grab: ['HANDS OFF!', 'THE HAT! MIND THE HAT!'], stop: ['I WASN’T FINISHED!'], home: ['FINE! HERE THEN!'], drop: ['{task}?! It’s MINE now!'], now: ['{task}! NOW! GO!'], soon: ['{task}! {n} MIN! MOVE!'], range: ['THAT’S NOT EVEN THE CALENDAR!'], hello: ['WHAT?!'],
    quip: ['WHY are you still here?!', 'Close. That. Tab.', 'I can SEE you scrolling!', 'Do I look like I’m joking?!'],
  } },
};
const MOODS = [...Object.entries(VOICES).map(([id, v]) => [id, v.name]), ['mix', 'Mood Swings']];

// What an event yells before it finds the words. Only in the decent moods: there it's an anime heroine; the suggestive ones have a `partner`: a stuffy accountant or a soap-opera diva.
const YELLS = { slap: 'KYAAA!', gasp: '*GASP!*', baka: 'BAKA!' };
// What the event itself says in the moves where nobody else answers him: the anime heroine, the accountant (grump, in Thirsty) or the soap-opera diva (No Shame).
const CRIES = {
  whip: { event: ['Ow ow OW! I’m UP!', 'I was only RESTING!'], grump: ['I have a BAD back!', 'This is a NEW suit!'], diva: ['Not in the FACE! It’s insured!', 'I’ve been whipped by BETTER men!'] },
  ultra: { event: ['I saw my ANCESTORS!', 'Was that NECESSARY?!'], grump: ['I’ll be speaking to a MANAGER!', 'My GLASSES!'], diva: ['I felt that in all my DIVORCES!', 'Somebody catch me. I’m FAINTING.'] },
  airstrike: { event: ['You brought PLANES?!', 'I just CLEANED in here!'], grump: ['Is this in the BUDGET?!', 'My insurance won’t cover THIS!'], diva: ['PLANES? My ex sent you!', 'I’ve survived WORSE marriages!'] },
  dynamite: { event: ['My EYEBROWS!', 'I can’t hear ANYTHING!'], grump: ['My SPREADSHEETS!', 'That wall was LOAD-BEARING!'], diva: ['My HAIR! It took four HOURS!', 'That was my third husband’s VASE!'] },
  ride: { event: ['That horse has no LICENSE!', 'There’s a HOOF on my face!'], grump: ['There’s a HORSE in the office!', 'I got his license PLATE!'], diva: ['Trampled! In THESE heels?!', 'Even the HORSE is leaving me!'] },
  lasso: { event: ['Hey! Let me GO!', 'I’m not a COW!'], grump: ['I’m calling HR!', 'Unhand me! I have a TWO o’clock!'], diva: ['Unhand me! I have a MATINEE!', 'I was tied down ONCE. Never again.'] },
  poster: { event: ['That’s my BAD side!', 'I don’t have a MUSTACHE!'], grump: ['Do you have a PERMIT for that?', 'That is NOT my good side.'], diva: ['They used my OLD headshot!', 'Wanted? Darling, I’m ADORED.'] },
  brand: { event: ['Is that PERMANENT?!', 'I wanted a BUTTERFLY!'], grump: ['That’s coming out of your PAY!', 'This was DRY CLEAN ONLY!'], diva: ['This is VINTAGE, you animal!', 'You’ll hear from my LAWYER. Again.'] },
  camp: { event: ['Is something BURNING?!', 'Where are the MARSHMALLOWS?!'], grump: ['Is this up to fire CODE?', 'Smoke alarm. Anyone? No?'], diva: ['I don’t camp, darling. I SUFFER.', 'Where is my champagne?'] },
  shootout: { event: ['Okay! I SURRENDER!', 'You shot my SNACKS!'], grump: ['I SURRENDER! Take the stapler!', 'Not my good STAPLER!'], diva: ['Shot! In my FINAL season!', 'Tell Ricardo… I never loved him!'] },
  javelin: { event: ['I’m a SHISH KEBAB!', 'This isn’t the OLYMPICS!'], grump: ['That’s going in my REPORT!', 'There’s a POLE in my paperwork!'], diva: ['Impaled! And before my CLOSE-UP!', 'Is there a doctor? A RICH one?'] },
  sword: { grump: ['I’m in TWO meetings now!', 'Half a day? I’ll TAKE it.'], diva: ['Now I can play my own TWIN!', 'Half of me wants a DIVORCE!'] },
  hostage: { event: ['I only take a MINUTE!', 'Just say YES already!'], grump: ['I’m a very SHORT task!', 'Just say YES. I have a three o’clock.'], diva: ['Say yes! I’m not getting any YOUNGER!', 'I’ve been left waiting by BETTER men.'] },
  sworn: { event: ['Yay! It’s finally MY turn!', 'You promised! I HEARD it!'], grump: ['At last. Somebody read my MEMO.', 'I’ll want that in WRITING.'], diva: ['At last! A man who COMMITS!', 'I’ll believe it at the ALTAR.'] },
  refused: { event: ['Nobody EVER picks me!', 'Fine. I’ll just… wait here.'], grump: ['I’ll be in the BREAK room.', 'Noted. This goes in the MINUTES.'], diva: ['Left again. Fetch my wine.', 'You’ll regret this in SEASON TWO.'] },
  done: { event: ['I did it! I’m DONE!', 'Confetti! For ME?!'], grump: ['At last. I can RETIRE.', 'Put that in my FILE!'], diva: ['Thank you! I’d like to thank ME.', 'And… SCENE. Flowers, please.'] },
};
// What an event says when it gets hurt, if its name tells what it is.
const HURT = [
  [/\b(gym|workout|lift|run|yoga|training|spin)\b/i, ['I was mid-SQUAT!', 'Not on LEG DAY!']],
  [/\b(class|classroom|lecture|study|homework|exam|quiz|seminar|cfa)\b/i, ['I’m telling the TEACHER!', 'This WON’T be on the test!']],
  [/\b(lunch|dinner|breakfast|brunch|cook|cooking|coffee|meal)\b/i, ['You spilled my SOUP!', 'I was still COOKING!']],
  [/\b(meeting|call|sync|standup|interview|1:1|zoom)\b/i, ['You’re on MUTE! I’M not!', 'This could’ve been an EMAIL!']],
  [/\b(flight|travel|trip|train|airport)\b/i, ['I had a WINDOW seat!']],
  [/\b(dentist|doctor|appointment|therapy)\b/i, ['Now I need a DOCTOR!']],
];

const Lines = (() => {
  const turn = new Map(); let previous = '';
  // Recordings are filed under the line as written, before the names and numbers go in.
  const written = new Map();
  const fill = (text, about) => { const said = put(text, about); if (written.size > 300) written.clear(); written.set(said, text); return said; };
  const put = (text, { task = 'this', n = '' }) => text.replace('{n} hits', () => (n === 1 ? '1 hit' : `${n} hits`)).replace('{task}', () => task).replace('{n}', () => n).replace(/^[a-z]/, (c) => c.toUpperCase());
  // One performance: one voice and, for each move in it, one script. `alone` means he speaks without being asked,
  // maybe while you are sharing your screen, so moods marked discreet use the cowboy then.
  function open(mood, alone = false) {
    const ids = Object.keys(VOICES); let id = mood === 'mix' ? ids[Math.floor(Math.random() * ids.length)] : mood;
    if (!VOICES[id] || (alone && VOICES[id].discreet)) id = 'classic';
    const voice = VOICES[id], scripts = {};
    return { voice, line(key, about = {}) {
      const [move, beat] = key.split('.');
      if (beat) {
        if (!scripts[move]) { const all = voice.scenes[move], name = `${id} ${move}`, i = turn.has(name) ? turn.get(name) + 1 : Math.floor(Math.random() * all.length); turn.set(name, i); scripts[move] = all[i % all.length]; } // the next script each time
        return fill(scripts[move][BEATS[move].indexOf(beat)], about);
      }
      const pool = voice.lines[key] ?? VOICES.classic.lines[key], fresh = pool.filter((l) => l !== previous), from = fresh.length ? fresh : pool;
      previous = from[Math.floor(Math.random() * from.length)]; return fill(previous, about);
    } };
  }
  const hurt = (title) => { const own = HURT.find(([kind]) => kind.test(title))?.[1]; return own ? own[Math.floor(Math.random() * own.length)] : null; };
  // Its own complaint if its name gives one, or one that fits the move; not the same one twice in a row.
  function cry(move, who, title = '') {
    const pool = CRIES[move]?.[who]; if (!pool) return null;
    const own = ['done', 'camp', 'hostage', 'sworn', 'refused'].includes(move) || who === 'diva' ? null : hurt(title); if (own && Math.random() < 0.2) return own;
    const name = `${who} ${move}`, i = (turn.get(name) ?? Math.floor(Math.random() * pool.length)) + 1; turn.set(name, i); return pool[i % pool.length];
  }
  return { open, hurt, cry, written: (said) => written.get(said) ?? said };
})();
if (typeof module !== 'undefined') module.exports = { BEATS, VOICES, MOODS, YELLS, CRIES, HURT, Lines };
