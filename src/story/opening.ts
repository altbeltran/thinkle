/**
 * How it all began: the short story a new player sees before anything else, and can watch again from Story.
 * It is a film (FILM), or pages to tap through (OPENING) for players who want less movement.
 * Everything in it is still true when the game starts: the castle is small, the islands are under the fog,
 * and four keys open Brain Fog Castle.
 */
export type OpeningScene = 'bright' | 'friends' | 'fog' | 'muddle' | 'keys' | 'call' | 'light' | 'you';

export interface OpeningPage {
  /** What the picture shows. */
  scene: OpeningScene;
  /** Who says it. Without one, it is the storyteller. */
  who?: 'muddle' | 'mo';
  text: string;
}

export const OPENING: readonly OpeningPage[] = [
  { scene: 'bright', text: 'Welcome to the Thinkle World, where every bright idea SHINES!' },
  { scene: 'friends', text: 'They played hard. They dreamed BIG. NOTHING could bring them down!' },
  { scene: 'fog', text: 'Until… the BRAIN FOG came. One by one, they forgot how to think.' },
  { scene: 'muddle', who: 'muddle', text: 'No… more… THINKING! Let it ALL go GRAY!' },
  {
    scene: 'keys',
    text: 'The Brain Fog stole the castle’s light. It hid four keys, and locked itself away in a castle of its own.',
  },
  { scene: 'call', text: 'Only Mo, one small pink brain, was still awake. But not for long…' },
  { scene: 'light', who: 'mo', text: 'Fly, little light! Find someone who loves to think!' },
  { scene: 'you', text: 'Through the fog… past the moon… past the stars… And then it found… you.' },
];

export interface FilmLine {
  /** When the words are on the screen, in seconds. */
  from: number;
  to: number;
  who?: OpeningPage['who'];
  text: string;
}

/** The film's length in seconds. tools/village-art/film makes it, and checks this number. */
export const FILM_LENGTH = 82.2;

/** From here the name of the game is on the screen, and the button to go on. */
export const FILM_TITLE_DONE = 79.7;

/** When something huge lands: the phone shakes with it. */
export const FILM_HITS: readonly number[] = [38.75, 50.61, 76.7];

/**
 * The words under the film. The storyteller says exactly these: see tools/village-art/film/voice.mjs.
 * CAPITALS are the words to stress. Every line has the time that its recording takes, and a breath after it, so
 * that the voices never run into each other. The pictures wait for the words: see tools/village-art/film/shots.mjs.
 */
export const FILM: readonly FilmLine[] = [
  // Echo has a look at us first. With “to the Thinkle World”, the island comes into view.
  { from: 1.5, to: 6.1, text: 'Welcome… to the Thinkle World!' },
  { from: 6.2, to: 10.9, text: 'Where every bright idea… SHINES!' },
  { from: 11, to: 15.4, text: 'They played hard. They dreamed BIG.' },
  // And right after this, down they come.
  { from: 15.55, to: 18.6, text: 'NOTHING could bring them down!' },
  { from: 20.2, to: 24.2, text: 'Until… the BRAIN FOG came.' },
  { from: 24.55, to: 27.3, who: 'mo', text: 'Run! Run! RUN!' },
  // It is already coming up behind them.
  { from: 30.6, to: 34, who: 'mo', text: 'Phew! It will NEVER find us here!' },
  // Between these two, its fists come down. And with the last word, the color goes.
  { from: 35.25, to: 38.9, who: 'muddle', text: 'No… more… THINKING!' },
  { from: 39.2, to: 42.8, who: 'muddle', text: 'Let it ALL… go GRAY!' },
  { from: 42.9, to: 47.75, text: 'One by one… they forgot how to think.' },
  { from: 47.9, to: 51.1, text: 'The castle’s light… GONE.' },
  { from: 51.5, to: 54.75, text: 'The four keys… HIDDEN.' },
  { from: 54.85, to: 58.8, text: 'Only Mo… was still AWAKE.' },
  { from: 58.9, to: 62.95, who: 'mo', text: 'Fly, little light! Find someone who loves to think!' },
  { from: 63.65, to: 68.6, text: 'Through the fog… past the moon… past the stars…' },
  { from: 69.95, to: 72.7, text: 'And then… it found…' },
  // The light has just touched the student's nose.
  { from: 72.85, to: 74.05, text: '…you.' },
  // “Play! Think! DISCOVER!” follows with the title.
  { from: 74.8, to: 76.65, text: 'Are you READY?' },
];

/** Which words belong to this moment of the film, or -1 when nobody speaks. */
export const lineAt = (time: number): number => FILM.findIndex((l) => time >= l.from && time < l.to);
