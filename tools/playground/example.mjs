// Starts Cowork, types, plays one habit and leaves again.
export default async ({ cowork, press, cap, wait, shot, ev }) => {
  await cowork(); for (const key of 'hello') await press(key); await wait(300); await shot('typing');
  await cap('Annoy me'); await cap('Bubbles'); await cap('Annoy me'); await wait(3000); await shot('bubbles');
  await cap('Keyboard'); await wait(1200); await shot('keyboard-away'); await cap('Go away'); await wait(7000);
  console.log('Cowork is over:', await ev('!Cowork.open'));
};
