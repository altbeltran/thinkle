/** Points on the screen for one world unit. Every building and island uses it, so they share one scale. */
export const SCALE = 60;
/** Pixels per point for the pictures that only hold lit windows. */
export const NIGHT_DENSITY = 2;

/**
 * w, h: size in points. center: the spot in the scene (in units right and up) at the middle of the picture.
 * density: pixels per point. shadow: how far the shadow on the ground may reach. night: also draw lit windows.
 */
const building = { density: 3, night: true };
const land = { density: 2 };
/** The story's monsters, in the order you meet them, and then the friends you make by playing. */
const FRIENDS = ['dabble', 'blink', 'pipsy', 'keepsy', 'jig'];
const CREATURES = [
  ...['smudge', 'inkling', 'grizzle', 'splash', 'tally', 'jumble', 'echo', 'drip', 'fogwing', 'flurry', 'nod'],
  ...['snorvel', 'gloom', 'bolt', 'swoop', 'muddle', 'beep', 'bandi', 'tingi', 'gulo', 'kislap', 'alon', 'bakunawa'],
  ...FRIENDS,
];
const creature = (id, name, level) => ({
  name,
  scene: `creatures/${id}`,
  shared: 'creature',
  dir: 'monsters',
  level,
  w: 120,
  h: 120,
  center: [0, 0.9],
  density: 3,
  zoom: 0.9,
  elev: 0.2,
});

/** The student, in layers that the app puts together: one picture per part that can change color, then light and shade. */
export const MOODS = ['happy', 'excited', 'encouraging', 'curious'];
const HAIR = ['tuft', 'ponytail', 'curls', 'long', 'buns', 'swept'];
const HATS = ['party', 'beanie', 'cap', 'salakot', 'crown', 'headphones', 'chef', 'flowers', 'wizard', 'bow'];
const GLASSES = ['round', 'shades', 'stars', 'hearts', 'hero'];
const LAYERS = { skin: 1, uniform: 2, bag: 3, shoes: 4, light: 9 };
const student = (name, level, layer) => ({
  name,
  scene: 'student',
  // Body, hair, hats and glasses are prepared apart, so they can be drawn side by side.
  part: 1 + Math.floor(level / 100),
  shared: 'creature',
  person: true,
  dir: 'student',
  level,
  layer,
  w: 120,
  h: 120,
  center: [0, 1.02],
  density: 4,
  zoom: 0.8333,
  elev: 0.2,
});

export const PICTURES = [
  ...[1, 2, 3, 4, 5].map((level) => ({
    name: `castle-${level}`,
    scene: 'castle',
    level,
    w: 210,
    h: 250,
    center: [0, 1.18],
    shadow: 1.74,
    ...building,
  })),
  ...[1, 2, 3, 4].map((level) => ({
    name: `academy-${level}`,
    scene: 'academy',
    level,
    w: 150,
    h: 180,
    center: [0, 0.86],
    shadow: 1.24,
    ...building,
  })),
  { name: 'arena', scene: 'arena', w: 160, h: 160, center: [0, 0.55], shadow: 1.32, ...building },
  { name: 'sanctuary', scene: 'sanctuary', w: 150, h: 170, center: [0, 0.74], shadow: 1.24, ...building },
  { name: 'hall', scene: 'hall', w: 160, h: 180, center: [0, 0.86], shadow: 1.32, ...building },
  { name: 'garden', scene: 'garden', w: 150, h: 160, center: [0, 0.6], shadow: 1.24, ...building },
  { name: 'workshop', scene: 'workshop', w: 150, h: 170, center: [0, 0.74], shadow: 1.24, ...building },
  ...[1, 2, 3].map((level) => ({
    name: `mine-${level}`,
    scene: 'mine',
    level,
    w: 150,
    h: 170,
    center: [0, 0.74],
    shadow: 1.24,
    ...building,
  })),
  { name: 'market', scene: 'market', w: 150, h: 170, center: [0, 0.76], shadow: 1.24, ...building },
  { name: 'lab', scene: 'lab', w: 150, h: 180, center: [0, 0.86], shadow: 1.24, ...building },
  { name: 'island', scene: 'island', w: 476, h: 350, center: [0, -0.76], ...land },
  { name: 'park', scene: 'park', w: 476, h: 330, center: [0, -0.6], ...land },
  ...[1, 2, 3, 4, 5, 6, 7].map((level) => ({
    name: `islet-${level}`,
    scene: 'islet',
    level,
    w: 216,
    h: 200,
    center: [0, -0.36],
    ...land,
  })),
  { name: 'fog', scene: 'cloud', level: 3, w: 240, h: 206, center: [0, 0.4], ...land },
  ...[0, 1, 2].map((level) => ({
    name: `cloud-${level + 1}`,
    scene: 'cloud',
    level,
    w: 160,
    h: 90,
    center: [0, 0.2],
    ...land,
  })),
  { name: 'stones', scene: 'stones', w: 110, h: 80, center: [0, 0], ...land },
  // Decorations, in the same order as in src/world/workshop.ts. Some have lights.
  ...[
    'flowers',
    'bench',
    'lamp',
    'mushrooms',
    'picnic',
    'windmill',
    'telescope',
    'fountain',
    'balloon',
    'rocket',
    'rainbow',
    'statue',
  ].map((d, i) => ({
    name: `decor-${d}`,
    scene: 'decor',
    level: i + 1,
    w: 90,
    h: 110,
    center: [0, 0.6],
    shadow: 0.74,
    density: 3,
    night: ['lamp', 'mushrooms', 'windmill', 'balloon', 'rocket'].includes(d),
  })),
  ...['gold', 'wood', 'stone', 'crystal'].map((r, i) => ({
    name: `resource-${r}`,
    scene: 'resource',
    level: i + 1,
    w: 40,
    h: 40,
    center: [0, 0],
    density: 4,
    zoom: 0.31,
  })),
  ...MOODS.flatMap((mood, i) =>
    ['shorts', 'skirt'].flatMap((wears, j) =>
      Object.entries(LAYERS)
        // Legs never move, so one picture of the shoes does for all.
        .filter(([part]) => part !== 'shoes' || (i === 0 && j === 0))
        .map(([part, layer]) =>
          student(part === 'shoes' ? 'shoes' : `${wears}-${mood}-${part}`, i * 10 + j + 1, layer),
        ),
    ),
  ),
  ...HAIR.flatMap((h, i) => [student(`hair-${h}`, 101 + i, 5), student(`hair-${h}-light`, 101 + i, 9)]),
  ...HATS.map((h, i) => student(`hat-${h}`, 201 + i, 0)),
  ...GLASSES.map((g, i) => student(`glasses-${g}`, 301 + i, 0)),
  // Mo in every mood, and lost in the fog before the story begins.
  ...[...MOODS, 'lost'].map((mood, i) => ({
    ...student(`mo-${mood}`, i, 0),
    scene: 'mo',
    part: undefined,
    center: [0, 0.86],
    w: 96,
    h: 96,
    zoom: 0.75,
  })),
  // Creatures: three looks as they grow, and a gray one for the story's monsters while they are foggy.
  ...CREATURES.flatMap((id) => [
    ...[1, 2, 3].map((look) => creature(id, `${id}-${look}`, look)),
    ...(FRIENDS.includes(id) ? [] : [creature(id, `${id}-muddled`, 11)]),
  ]),
];
