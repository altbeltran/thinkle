/**
 * The guide for new players. It never stops anyone: it only points at the next useful thing, and it moves on
 * by itself when that thing is done. People who already know the village never see it.
 */

/** What is saved. `done` is also where everyone starts who played before the guide existed. */
export type GuideStep = 'meet' | 'play' | 'friends' | 'done';
/** What the village shows. `build` is not saved: it follows from what the player has. */
export type GuideNow = GuideStep | 'build';

export function guideNow(saved: GuideStep, village: { castle: number; canRaise: boolean }): GuideNow {
  const grown = village.castle > 1;
  // A backup with a bigger castle was loaded before the guide began: nothing to explain.
  if (saved === 'meet') return grown ? 'done' : 'meet';
  if (saved === 'play') return grown ? 'friends' : village.canRaise ? 'build' : 'play';
  return saved;
}

/** Where the welcome leads: into the guide, unless the castle has already grown. */
export const firstStep = (castle: number): GuideStep => (castle > 1 ? 'done' : 'meet');

/** What Mo says on arriving in the village, and what the map shows meanwhile. */
export const MEET: readonly { look: 'castle' | 'fog' | 'home'; text: string }[] = [
  {
    look: 'castle',
    text: 'Here we are! This is our castle. Its light keeps the fog away, but it’s very small now.',
  },
  { look: 'fog', text: 'See the fog on those islands? A bigger castle shines further, and clears them.' },
  { look: 'home', text: 'So let’s make it grow! Every right answer in a game earns something to build with.' },
];

/** After the castle has grown for the first time. */
export const FRIENDS_TEXT =
  'You did it! But our friends are still lost out there. Win the four keys, and we can set everyone free!';

/** What Mo says above the Play button. `need` is how much gold or wood is missing, `played` if a round is over. */
export function playText(played: boolean, need: { amount: number; name: string } | null): string {
  if (!played || !need) return 'Tap here to play your first game!';
  return `Well played! ${need.amount} more ${need.name.toLowerCase()} and the castle can grow.`;
}

/** One line about each tab, the first time a new player opens it. */
export const TIPS = {
  games: 'All seven games live here. Each one earns something for the village.',
  monsters: 'The story starts here. Everyone you set free moves in, and grows as you play.',
  arena: 'Ready for a duel? Race a rival here, whenever you like.',
  progress: 'This is you: your look, your level, your badges and your best scores.',
} as const;
export type TipId = keyof typeof TIPS;
export const isTip = (id: string): id is TipId => id in TIPS;
