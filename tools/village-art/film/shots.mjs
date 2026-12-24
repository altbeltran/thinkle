/** What happens in the opening film: where the camera is, who moves, and what the light and the weather do. */
export const FPS = 30;

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : a + (b - a) * t);
/** From 0 to 1 between two moments, gently. */
const ease = (t, a, b) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** A smooth path through [time, value] points. */
const path = (t, points) => {
  if (t <= points[0][0]) return points[0][1];
  if (t >= points.at(-1)[0]) return points.at(-1)[1];
  const i = points.findIndex(([at], k) => t >= at && t < points[k + 1][0]);
  const [t0, a] = points[i];
  const [t1, b] = points[i + 1];
  const slope = (k) => {
    const p = points[Math.max(0, k - 1)];
    const n = points[Math.min(points.length - 1, k + 1)];
    const end = k === 0 || k === points.length - 1 ? 0.35 : 1;
    return p[1].map((v, j) => (end * (n[1][j] - v)) / (n[0] - p[0]));
  };
  const h = t1 - t0;
  const x = (t - t0) / h;
  const ma = slope(i);
  const mb = slope(i + 1);
  return a.map(
    (v, j) =>
      (2 * x ** 3 - 3 * x ** 2 + 1) * v +
      (x ** 3 - 2 * x ** 2 + x) * h * ma[j] +
      (-2 * x ** 3 + 3 * x ** 2) * b[j] +
      (x ** 3 - x ** 2) * h * mb[j],
  );
};
const num = (t, points) =>
  path(
    t,
    points.map(([at, v]) => [at, [v]]),
  )[0];
const wobble = (t, s) => Math.sin(t * 31 + s * 7) * 0.6 + Math.sin(t * 47 + s * 13) * 0.4;
const shaken = (v, t, k) => v.map((x, i) => x + wobble(t, i + 1) * k);
const unit = (v) => v.map((x) => x / Math.hypot(...v));
const rand = (i, s = 1) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** How far a foot is from the middle, and in front of it. */
const MO = { hip: 0.21, toes: 0.07, grown: 1 };
const SPLASH = { hip: 0.24, toes: 0.26, grown: 0.9 };
const TALLY = { hip: 0.24, toes: 0.14, grown: 0.9 };
/**
 * One character: where, which way it faces, and how it is squashed or leaning. Someone who walks or runs also has
 * `feet` (how far each is ahead of the body and above its lowest point), `arms` (-1 = back, 1 = forward), a body that
 * turns a bit with every step (`twist`), and leans forward by `pitch`. `who` tells where the feet are.
 */
const act = (at, { yaw = 0, lean = 0, squash = 1, size = 1, look = 1, ...more } = {}) => {
  const { feet = [], arms = [0, 0], run = 0, pitch = 0, twist = 0, who = MO } = more;
  const wide = Math.sqrt(squash);
  const big = size * who.grown;
  const own = [0, 1].map((i) => {
    const { ahead = 0, up = 0, aside = 0, tilt = 0, loose = false } = feet[i] ?? {};
    const x0 = ((i ? 1 : -1) * who.hip * big) / wide;
    const z0 = (who.toes * (1 - run) * big) / wide;
    // A foot on the ground stays exactly there, also when the body above it turns and leans
    const [a, b] = loose || !feet.length ? [0, 0] : [twist, lean];
    const x1 = (x0 + aside) * Math.cos(a) - (z0 + ahead) * Math.sin(a);
    const z = (x0 + aside) * Math.sin(a) + (z0 + ahead) * Math.cos(a) - z0;
    const x = x1 * Math.cos(b) + up * Math.sin(b) - x0;
    const y = up * Math.cos(b) - x1 * Math.sin(b);
    return [(x / big) * wide, y / big / squash, (z / big) * wide, tilt];
  });
  return Object.assign(
    [
      [...at, yaw + twist],
      [lean, squash, size, look],
    ],
    { feet: own, pose: [...arms, run, pitch] },
  );
};

/**
 * Someone who really runs. `prints` are the footprints, for the left and the right foot in turn: [how far along the
 * way, x, height of the ground]. A foot stays on its print until the body has passed it by `reach`, and only then
 * swings to its next one, so no foot ever slides. Between two prints the body goes up a little, and over a gap a lot.
 * No foot hangs lower than `leg`: in a leap both come along.
 */
const runner = (
  prints,
  { reach = 0.2, lift = 0.17, bounce = 0.05, gap = 1.2, high = 0.6, tall = 0, leg = 0.17 } = {},
) => {
  const own = [0, 1].map((side) => prints.filter((_, i) => i % 2 === side));
  const smooth = (x) => x * x * (3 - 2 * x);
  const arc = (s) => {
    const i = clamp(
      prints.findLastIndex(([at]) => at <= s),
      0,
      prints.length - 2,
    );
    const [a, xa, ya] = prints[i];
    const [b, xb, yb] = prints[i + 1];
    const u = clamp((s - a) / (b - a));
    const k = smooth(u);
    return [mix(xa, xb, k), mix(ya, yb, k), (b - a > gap ? high : bounce) * 4 * u * (1 - u)];
  };
  /** Knees make every step soft: the way the body goes has no corners. */
  const soft = (s) => {
    const w = [1, 2, 3, 2, 1];
    return [0, 1, 2].map((n) => w.reduce((sum, v, i) => sum + v * arc(s + (i - 2) * 0.045)[n], 0) / 9);
  };
  /** Which print a foot is on, or how far it is on its way to the next one. */
  const step = (side, s) => {
    const i = Math.max(
      0,
      own[side].findLastIndex(([at]) => at - reach <= s),
    );
    const here = own[side][i];
    const next = own[side][i + 1] ?? here;
    const go = next === here ? 0 : clamp((s - here[0] - reach) / (next[0] - here[0] - 2 * reach));
    return { here, next, go, i };
  };
  /** A leg is only so long. It gets there softly. */
  const hang = (v) => {
    const h = Math.max(0.09 - Math.abs(v + leg), 0) / 0.09;
    return Math.max(v, -leg) + h * h * 0.0225;
  };
  const at = (s) => {
    const [x, ground, up] = soft(s);
    const push = (soft(s + 0.06)[2] - 2 * up + soft(s - 0.06)[2]) / 0.0036;
    const body = ground + up + tall - 0.0035 * Math.max(0, push);
    const feet = [0, 1].map((side) => {
      const { here, next, go } = step(side, s);
      const k = smooth(go);
      const air = ease(go, 0, 0.3) * (1 - ease(go, 0.72, 1));
      const raised = 16 * go ** 1.7 * (1 - go) ** 2 * 1.05;
      const u = (s - here[0]) / reach;
      // Heel first, then flat, then off from the toes
      const tilt =
        go > 0
          ? mix(0.75, -0.35, ease(go, 0.1, 0.95)) + 0.5 * raised
          : ease(u, 0.1, 1) * 0.75 - ease(-u, 0.35, 1) * 0.35;
      return {
        ahead: mix(here[0], next[0], k) - s,
        up: hang(mix(here[2], next[2], k) + lift * raised + up * air - body + 0.03 * Math.max(0, tilt)),
        tilt,
      };
    });
    const stride = Math.tanh((feet[0].ahead - feet[1].ahead) / (2.2 * reach));
    const over = clamp((feet[1].up - feet[0].up) / lift, -1, 1);
    return { x, y: body, feet, arms: [-stride, stride], stride, over, squash: 1 - 0.008 * push, up };
  };
  /** When a foot comes down, for the sound of it: [side, how far along]. */
  at.prints = own.flatMap((list, side) => list.map(([s]) => [side, s - reach]));
  return at;
};
/** Someone who puts one foot after the other at given moments: [lifts, lands, foot, x, z]. The body follows the feet. */
const walker = (start, steps, { wide = 0.13, lift = 0.12, yaw = () => 0, tall = 0 } = {}) => {
  const side = (x, z, foot, t) => {
    const d = (foot ? 1 : -1) * wide;
    return [x + d * Math.cos(yaw(t)), z - d * Math.sin(yaw(t))];
  };
  const foot = (which, t) => {
    let at = side(...start, which, 0);
    let up = 0;
    let tilt = 0;
    for (const [from, to, f, x, z] of steps) {
      if (f !== which || t <= from) continue;
      const k = clamp((t - from) / (to - from));
      at = mix(at, side(x, z, which, to), k * k * (3 - 2 * k));
      up = 16 * k * k * (1 - k) * (1 - k);
      tilt = k < 1 ? mix(0.5, -0.3, k) * Math.sin(k * Math.PI) : 0;
    }
    return { at, up, tilt };
  };
  const middle = (t) => mix(foot(0, t).at, foot(1, t).at, 0.5);
  const at = (t) => {
    const w = [1, 2, 3, 2, 1];
    const [x, z] = [0, 1].map((n) => w.reduce((sum, v, i) => sum + v * middle(t + (i - 2) * 0.05)[n], 0) / 9);
    const both = [foot(0, t), foot(1, t)];
    const y = tall + 0.35 * lift * Math.max(both[0].up, both[1].up);
    const feet = both.map((f, i) => {
      const [a, b] = side(x, z, i, t);
      const [dx, dz] = [f.at[0] - a, f.at[1] - b];
      const h = yaw(t);
      return {
        ahead: dx * Math.sin(h) + dz * Math.cos(h),
        aside: dx * Math.cos(h) - dz * Math.sin(h),
        up: lift * f.up - y,
        tilt: f.tilt,
      };
    });
    const stride = Math.tanh((feet[0].ahead - feet[1].ahead) * 5);
    return { at: [x, y, z], yaw: yaw(t), feet, arms: [-stride, stride], over: both[1].up - both[0].up };
  };
  return Object.assign(at, { steps });
};
/** Legs that run or kick with nothing under them. `k` is how much. */
const pedal = (t, size, k = 1, speed = 17) => ({
  feet: [0, Math.PI].map((side) => ({
    ahead: 0.24 * size * k * Math.cos(t * speed + side),
    up: size * k * (0.06 - 0.13 * Math.sin(t * speed + side)),
    tilt: 0.5 * k * Math.sin(t * speed + side + 0.8),
    loose: true,
  })),
  arms: [-Math.cos(t * speed), Math.cos(t * speed)].map((v) => v * k),
  run: k,
});
/** In a hop the feet leave the ground last. `high` is how high the body is. */
const spring = (high, size) => ({
  feet: [0, 1].map(() => ({ up: -Math.min(high, 0.13 * size), tilt: 1.6 * Math.min(high, 0.13 * size) })),
  run: 0.001,
});
/** A small jump: how high, from 0 to 1 and back. */
const up4 = (x) => (x > 0 && x < 1 ? 4 * x * (1 - x) : 0);
/** A happy hop: how high, and how squashed. */
const hop = (t, speed, high, phase = 0) => {
  const x = (((t * speed + phase) % 1) + 1) % 1;
  const up = 4 * x * (1 - x);
  return {
    up: up * high,
    squash: 1 + 0.16 * (up - 0.35) - 0.2 * Math.exp(-((x * 9) ** 2)) - 0.2 * Math.exp(-(((1 - x) * 9) ** 2)),
  };
};

// ---------- light ----------
const DAY = {
  uSun: unit([-0.58, 0.62, 0.6]),
  uSunC: [2.05, 1.6, 1.08],
  uDisc: unit([0.16, 0.13, -1]),
  uDiscC: [1.7, 1.05, 0.5],
  uZen: [0.09, 0.3, 0.8],
  uHor: [0.98, 0.66, 0.42],
  uSkyC: [0.44, 0.52, 0.8],
  uGndC: [0.42, 0.32, 0.3],
  uRim: [0.5, 0.36, 0.24],
  uHaze: [0.92, 0.72, 0.58, 0.011],
  uStars: 0,
  uFlash: 0,
  uGlow: 1,
};
const STORM = {
  uSun: unit([-0.5, 0.6, -0.55]),
  uSunC: [0.42, 0.4, 0.75],
  uDisc: unit([0.1, -0.6, -1]),
  uDiscC: [0.25, 0.12, 0.3],
  uZen: [0.022, 0.02, 0.075],
  uHor: [0.17, 0.11, 0.3],
  uSkyC: [0.17, 0.17, 0.4],
  uGndC: [0.12, 0.08, 0.2],
  uRim: [0.3, 0.26, 0.62],
  uHaze: [0.13, 0.095, 0.25, 0.022],
  uStars: 0,
  uFlash: 0,
  uGlow: 1,
};
const between = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], b[n], k)]));

const FAR = [
  { at: [-5.6, 1.5, -9.5], level: 1, on: 'garden' },
  { at: [5.4, 2.4, -8.5], level: 2, on: 'hall' },
  { at: [-7.4, -1.2, 2.5], level: 3 },
  { at: [7.2, -1.8, 3.5], level: 7 },
];

/** The four friends who stand for everyone, and where they play. */
const FRIENDS = ['smudge', 'splash', 'echo', 'tally'];
const HOME = ['castle', 'academy', 'arena', 'island'];
const spark = (at, size, color, strength = 1) => [
  [...at, size],
  [...color, strength],
];
/** The tail of a light: every point is linked to the next, and it ends in nothing. */
const tailOf = (list) =>
  list.map(([a, [r, g, b, k]], i) => [a, [r, g, b, i === list.length - 1 ? 0 : -Math.max(k, 0.001)]]);
const sparks = (list) => ({ uSparks: list.length, uSpark: list.map((x) => x[0]), uSparkC: list.map((x) => x[1]) });
const WARM = [1.7, 1.05, 0.34];
/** A jump from one place to another: where it is, and how squashed before, during and after. */
const leap = (t, a, b, from, to, high) => {
  const k = clamp((t - from) / (to - from));
  const ready = 0.3 * Math.exp(-(((t - from + 0.05) / 0.07) ** 2));
  const land = t > to ? 0.44 * Math.exp(-(t - to) * 7) * Math.sin((t - to) * 24) : 0;
  const up = k > 0 && k < 1 ? 0.18 * Math.sin(k * Math.PI) : 0;
  return { at: mix(a, b, k).map((v, i) => (i === 1 ? v + high * 4 * k * (1 - k) : v)), squash: 1 - ready - land + up };
};
/** Goes through poses at given moments, quickly, like someone who turns to look. */
const turns = (t, points, quick = 0.16) =>
  points.reduce((v, [at, to], i) => (i ? mix(v, to, ease(t, at, at + quick)) : to), 0);
/** Added to a look: wide eyes and an open mouth. */
const SCARED = 100;
const KEYS = [
  [1.6, 0.35, 0.4],
  [0.4, 0.9, 1.8],
  [0.3, 1.5, 0.9],
  [1.7, 0.85, 0.25],
];

/** Footprints on flat ground: the first steps are short, and then they get longer. */
function strides(first, from, to, count = 14) {
  let at = -first;
  return Array.from({ length: count }, (_, i) => {
    const print = [at, 0, 0];
    at += i < 2 ? first : mix(from, to, clamp((i - 2) / 4));
    return print;
  });
}

/** The islands of the chase. */
const STEPS = [
  [-0.3, 0, -4.6],
  [0.35, 0.2, 0],
  [-0.4, -0.1, 4.6],
  [0.4, 0.25, 9.2],
  [-0.3, 0, 13.8],
  [0.3, 0.25, 18.4],
  [0, 0.1, 23],
];
/**
 * Where their feet come down. From one island to the next is six steps: four on the ground, and a leap that is two steps
 * long. One step is one beat of the music.
 */
const STEP = 4.6 / 6;
const footprints = (aside) => STEPS.flatMap(([x, y, z]) => [-2, -1, 0, 1, 2].map((i) => [z + i * STEP, x + aside, y]));
const small = { reach: 0.18, lift: 0.14, bounce: 0.06, tall: 0.09, high: 0.5, leg: 0.16 };
const SPEED = 3.5;
/** How far the runners are at a moment. */
const lead = (t) => -1.2 + SPEED * t;
/** At the end Mo runs right at us. */
const sprint = (t) => ease(t, 4.6, 5.8);
const CHASE = {
  // They are a bit apart, so that their feet don't come down together
  mo: {
    far: (t) => lead(t) + 0.35 + 1.2 * sprint(t),
    run: runner(footprints(0), { reach: 0.22, lift: 0.2, tall: 0.05 }),
  },
  splash: { far: (t) => lead(t) + 0.35 - 0.75 * STEP, run: runner(footprints(0.78), small) },
  tally: { far: (t) => lead(t) + 0.35 - 2.25 * STEP, run: runner(footprints(0.28), small) },
};
/** When the feet of a runner come down: [when, which foot]. */
const falls = ({ far, run }, length) => {
  const marks = [...run.prints].sort((a, b) => a[1] - b[1]);
  const list = [];
  for (let t = 0; t < length; t += 1 / 240)
    while (marks.length && marks[0][1] <= far(t)) {
      const [side, at] = marks.shift();
      if (t > 0 && at > far(0)) list.push([t, side]);
    }
  return list;
};
/** How long a step takes, and when the first fog hand comes down: together with a foot of Mo. */
export const BEAT = STEP / SPEED;
export const FIRST_HAND = falls(CHASE.mo, 3).find(([t]) => t > 0.75)[0];

/** The moment everybody jumps when the Brain Fog comes, where they stand, and how they run off. */
const FRIGHT = {
  jumped: 3.6,
  places: [
    [0.36, 0, 2.55],
    [-0.86, 0, 2.55],
    [0.92, 0, 2.6],
    [-0.02, 0.62, 2.2],
    [-0.4, 0, 2.55],
  ],
  /** Faster and faster. */
  away(i, t) {
    const u = Math.max(0, t - this.jumped - [0.1, 0, 0.05, 0.14, 0.2][i] - 0.46);
    return 1.5 * u + 1.7 * u * u;
  },
  runs: [
    runner(strides(0.42, 0.55, 0.7), { reach: 0.19, lift: 0.16, tall: 0.03 }),
    null,
    runner(strides(0.36, 0.45, 0.6), { reach: 0.16, lift: 0.12, tall: 0.07, leg: 0.15 }),
    null,
    runner(strides(0.36, 0.45, 0.6), { reach: 0.16, lift: 0.12, tall: 0.07, leg: 0.15 }),
  ],
};

/** Home again: where they stop, and the steps that takes. Then where the Brain Fog leaves them hanging. */
const SAFE = {
  spots: [
    [0.42, 0, 2.55],
    [-0.44, 0, 2.6],
    [0.98, 0, 2.62],
    [-0.02, 0.66, 2.2],
    [-1.0, 0, 2.66],
  ],
  sizes: [0.5, 0.46, 0.46, 0.42, 0.44],
  lands: [0.1, 0.24, 0.17, 0.05, 0.32],
};
SAFE.walks = SAFE.spots.map(([x, , z], i) => {
  const at = SAFE.lands[i];
  const steps = [
    [at + 0.02, at + 0.14, 1, x - 0.2, z + 0.03],
    [at + 0.13, at + 0.26, 0, x - 0.03, z],
    [at + 0.25, at + 0.37, 1, x, z],
    [at + 0.4, at + 0.52, 0, x, z],
  ];
  if (i === 1 || i === 3) return null;
  return walker([x - 0.45, z + 0.08], steps, {
    wide: i ? 0.1 : 0.105,
    lift: 0.09,
    yaw: (t) => 1.25 * (1 - ease(t, at + 0.02, at + 0.45)),
  });
});
const HANGING = [
  { at: [0.36, 1.5, 2.6], side: 1 },
  { at: [-0.95, 1.35, 1.75], side: -1 },
  { at: [1.02, 1.2, 1.95], side: 1 },
  { at: [-0.5, 2.25, 0.95], side: 1 },
  { at: [0.62, 2.2, 1.15], side: -1 },
].map((h) => ({ ...h, lean: (t) => h.side * (0.35 + 0.22 * Math.max(t, -1.5)) }));

/** Seven careful steps, from behind Smudge to the middle: when each foot goes up, comes down, and where. */
const TIPS = [
  [1.42, 1.66, 1, -0.98, -0.14],
  [1.64, 1.88, 0, -0.72, 0.04],
  [1.86, 2.1, 1, -0.5, 0.32],
  [2.08, 2.32, 0, -0.32, 0.62],
  [2.3, 2.54, 1, -0.16, 0.92],
  [2.52, 2.76, 0, -0.04, 1.18],
  [2.74, 2.96, 1, 0, 1.3],
  [2.9, 3.08, 0, 0, 1.3],
];
const tiptoes = walker([-1.2, -0.18], TIPS, {
  lift: 0.13,
  tall: 0.02,
  yaw: (t) =>
    num(t, [
      [1.4, 0.3],
      [1.7, 0.95],
      [2.2, 0.6],
      [2.95, 0],
    ]),
});
const TIPTOE = (t) => ({ ...tiptoes(t), walks: ease(t, 1.35, 1.6) * (1 - ease(t, 2.9, 3.1)) });

const ACTED = [
  // ---------- High above the clouds there is a world called Thinkle ----------
  // Echo pops out of a cloud, has a look at us, and shows the way.
  {
    name: '1-world',
    length: 10.9,
    set: HOME,
    far: FAR,
    acts: ['echo'],
    at(t) {
      const way = (u) =>
        path(u, [
          [0.12, [2.15, -6.3, 22.6]],
          [0.42, [2.15, -3.1, 22.6]],
          [0.62, [2.15, -3.42, 22.6]],
          [2.25, [2.1, -3.34, 22.6]],
          [2.5, [2.3, -3.5, 22.9]],
          [3.3, [0.2, -0.6, 13]],
          [4.2, [-3.0, 2.3, 4.6]],
          [5.0, [-2.3, 3.8, -2.6]],
          [5.8, [1.7, 3.5, -2.0]],
          [6.5, [1.5, 2.3, 2.4]],
          [7.3, [-0.4, 1.6, 3.8]],
          [8.0, [-2.3, 2.3, 2.0]],
          [8.7, [-1.4, 3.3, 0.5]],
          [9.4, [0.2, 3.45, 0.35]],
          [10.9, [-0.45, 3.8, 0.5]],
        ]);
      const at = way(t);
      const next = way(t + 0.08);
      const off = t > 2.45;
      const fast = off ? ease(t, 2.45, 2.8) * (1 - ease(t, 8.9, 9.4)) : 0;
      const go = Math.atan2(next[0] - at[0], next[2] - at[2]);
      const yaw = t < 2.28 ? 0.25 * Math.sin(t * 4) : mix(Math.PI * 2 * ease(t, 2.28, 2.52), go, fast);
      // The castle lights up when the storyteller says "SHINES"
      const shine = t < 9.65 ? Math.exp(-(((t - 9.65) / 0.22) ** 2)) : Math.exp(-(t - 9.65) * 1.3);
      const chase = ease(t, 2.45, 3.3);
      const ro = path(t, [
        [0, [2.5, -2.85, 26.2]],
        [2.4, [2.45, -2.95, 25.9]],
        [3.6, [1.1, -1.4, 17.5]],
        [5.2, [-2.6, 1.0, 13.4]],
        [8.0, [-3.4, 2.3, 10.8]],
        [10.9, [-1.9, 3.1, 9.4]],
      ]);
      const ta = path(t, [
        [0, [1.75, -3.05, 20]],
        [2.4, [1.7, -2.9, 20]],
        [3.6, [0.2, 0.2, 2]],
        [5.0, [0, 1.6, 0]],
        [10.9, [0, 1.85, -0.4]],
      ]);
      const drops = Array.from({ length: 12 }, (_, i) => {
        const u = t - 0.3;
        const a = rand(i) * Math.PI * 2;
        const r = 0.35 + 2.1 * u * (0.5 + rand(i, 2));
        return spark(
          [2.15 + Math.cos(a) * r, -4.3 + u * (2.4 + 2.4 * rand(i, 3)) - 3.4 * u * u, 22.6 + Math.sin(a) * r * 0.6],
          0.05 + 0.05 * rand(i, 4),
          [1.2, 1.15, 1.1],
          u > 0 ? 0.9 * Math.exp(-u * 2.4) : 0,
        );
      });
      const tail = off
        ? tailOf(
            Array.from({ length: 20 }, (_, i) =>
              spark(
                way(Math.max(2.4, t - 0.022 * i)).map((v, j) => v + (j === 1 ? 0.3 : 0)),
                0.11 - i * 0.004,
                [0.5, 1.5, 1.0],
                0.75 * fast * (1 - i / 19),
              ),
            ),
          )
        : [];
      return {
        ...DAY,
        uRo: ro,
        uTa: ta,
        uFl: num(t, [
          [0, 1.05],
          [2.45, 1.05],
          [2.8, 0.85],
          [4.8, 1],
          [10.9, 1.1],
        ]),
        uRoll: num(t, [
          [0, 0.05],
          [2.4, 0.02],
          [3.3, -0.22],
          [4.6, 0.13],
          [6.4, -0.05],
          [8.4, 0.04],
          [10.9, 0],
        ]),
        uSea: [-5.6, 3.1, t * 0.6, 0],
        uCastle: 5,
        uGlow: 1 + shine * 2.6,
        uAct: [
          act(at, {
            yaw,
            size: mix(0.95, 0.62, chase),
            // First it wonders who we are, and then it greets us
            lean:
              t < 2.25
                ? 0.3 * Math.sin(ease(t, 0.75, 1.2) * Math.PI) - 0.3 * Math.sin(ease(t, 1.4, 1.9) * Math.PI)
                : fast * 0.5 * Math.sin(t * 2.6),
            squash: 1 + 0.32 * Math.exp(-(((t - 0.36) / 0.1) ** 2)) - 0.28 * Math.exp(-(((t - 2.42) / 0.07) ** 2)),
          }),
        ],
        ...sparks([...drops, ...tail, spark([0, 3.05, -1.1], 0.14 + shine * 0.55, WARM, 0.25 + shine * 1.2)]),
        look: { uRays: [0.62, 0.62, 0.08], uFade: ease(t, 0, 0.25) },
      };
    },
  },
  // ---------- Creatures of every kind played together ----------
  // They build a tower of friends. It goes well, until Mo wants to be on top.
  {
    name: '2-tower',
    length: 9.2,
    set: HOME,
    acts: ['mo', 'tally', 'smudge', 'splash', 'echo'],
    at(t) {
      const S = 0.5;
      const fall = 7.1;
      /** Everything below gives way a little when somebody lands. */
      const press = [1.25, 2.4, 3.68].reduce(
        (v, at) => v + (t > at ? 0.26 * Math.exp(-(t - at) * 6) * Math.sin((t - at) * 21) : 0),
        0,
      );
      const flat = (1 - press) * (1 + 0.03 * Math.sin(t * 7));
      const high = [0, 0.55, 1.07, 1.72].map((v) => v * flat);
      const sway =
        ease(t, 3.68, 6.9) * 0.5 * Math.sin((t - 3.68) * 4.68) +
        0.9 * ease(t, fall - 0.2, fall + 0.1) ** 2 +
        0.05 * Math.sin(t * 5);
      const base = [-0.1, 0, 1.25];
      const on = (i) => {
        const h = high[i] / 1.72;
        return {
          at: [base[0] + sway * h * h * 0.95, high[i] - Math.abs(sway) * h * h * 0.18, base[2]],
          lean: sway * h * 1.0,
        };
      };
      const start = [null, [-2.3, 0, 1.8], [2.4, 0, 1.7], [-2.1, 0, 2.3]];
      const jumpAt = [0, 0.7, 1.85, 2.88];
      const landAt = [0, 1.25, 2.4, 3.68];
      const down = [null, [0.66, 0, 1.45], [1.24, 0, 1.3], [-0.12, 0.62, 1.3]];
      const downAt = [0, fall + 0.45, fall + 0.62, fall + 1.0];
      const rolls = [0, -Math.PI * 2, -Math.PI * 2, 0];
      const one = (i) => {
        if (t < landAt[i]) {
          const j = leap(t, start[i], on(i).at, jumpAt[i], landAt[i], [0, 0.75, 0.9, 0.45][i]);
          return {
            at: j.at,
            squash: j.squash,
            lean: i === 3 ? 0 : 0.35 * (i === 2 ? 1 : -1) * (1 - ease(t, jumpAt[i], landAt[i])),
            // Knees up in the air
            legs: pedal(0.3, S, Math.sin(clamp((t - jumpAt[i]) / (landAt[i] - jumpAt[i])) * Math.PI), 9),
          };
        }
        if (t < fall) return { at: on(i).at, squash: flat, lean: on(i).lean };
        const from = on(i);
        // Mo needs a moment to notice that there is nothing under its feet any more
        if (i === 3 && t < fall + 0.5) {
          const calm = ease(t, fall, fall + 0.15);
          return {
            at: from.at.map((v, j) => mix(v, [0.2, 1.8, 1.25][j], calm) + (j === 1 ? 0.03 * Math.sin(t * 30) : 0)),
            squash: 1 + 0.1 * ease(t, fall + 0.3, fall + 0.5),
            lean: from.lean * (1 - calm),
            legs: pedal(t, S, calm, 26),
          };
        }
        const k = clamp((t - fall) / (downAt[i] - fall));
        const j =
          i === 3
            ? leap(t, [0.2, 1.8, 1.25], down[3], fall + 0.5, downAt[3], 0.05)
            : leap(t, from.at, down[i], fall, downAt[i], [0, 0.35, 0.5][i]);
        const laugh = ease(t, downAt[i] + 0.2, downAt[i] + 0.45);
        const hops = hop(t - downAt[i] - 0.2, 2.2, 0.14);
        const giggle = { up: hops.up * laugh, squash: mix(1, hops.squash, laugh) };
        return {
          at: [j.at[0], j.at[1] + giggle.up, j.at[2]],
          squash: j.squash * giggle.squash,
          lean: i === 3 ? 0 : mix(from.lean, rolls[i], k * k * (3 - 2 * k)),
          legs: i === 3 && k < 1 ? pedal(t, S, 1 - ease(k, 0.6, 1), 26) : spring(giggle.up, S),
        };
      };
      const mo = one(3);
      const flip = ease(t, 2.95, 3.62) * Math.PI * 2;
      // Echo helps by holding Mo's head, and lands on top of everyone in the end
      const near = [mo.at[0] + 0.62, mo.at[1] + 0.95, mo.at[2] - 0.35];
      const echo =
        t < fall + 0.75
          ? mix([1.9, 2.6, 0.4], near, ease(t, 3.2, 4.2)).map((v, i) => v + (i === 1 ? 0.1 * Math.sin(t * 6) : 0))
          : leap(t, near, [mo.at[0], mo.at[1] + 0.86, mo.at[2]], fall + 0.8, fall + 1.25, 0.3).at;
      const tally = hop(Math.max(0, t - fall - 0.7), 2.2, 0.1);
      return {
        ...DAY,
        uHaze: [0.92, 0.72, 0.58, 0.006],
        uRo: shaken(
          path(t, [
            [0, [-1.1, 0.5, 5.0]],
            [2.2, [-0.65, 0.75, 5.5]],
            [3.9, [0.1, 1.0, 5.95]],
            [7.0, [0.75, 1.15, 6.1]],
            [7.65, [0.8, 1.05, 5.9]],
            [8.25, [0.7, 0.75, 5.2]],
            [9.2, [0.55, 0.7, 5.0]],
          ]),
          t,
          t > fall + 0.45 ? 0.05 * Math.exp(-(t - fall - 0.45) * 5) : 0,
        ),
        uTa: path(t, [
          [0, [-0.1, 0.65, 1.2]],
          [2.2, [-0.05, 0.95, 1.2]],
          [3.9, [0, 1.35, 1.2]],
          [7.0, [0.15, 1.3, 1.2]],
          [7.65, [0.3, 1.3, 1.3]],
          [8.25, [0.44, 0.8, 1.4]],
          [9.2, [0.42, 0.8, 1.4]],
        ]),
        uFl: 1.12,
        uRoll: num(t, [
          [0, -0.05],
          [3.9, 0],
          [7.0, 0.1],
          [7.75, -0.03],
        ]),
        uSea: [-5.6, 3.1, t * 0.5, 0],
        uCastle: 5,
        uAct: [
          act(mo.at, {
            yaw: flip * (t < 3.68 ? 1 : 0) + (t > 3.9 && t < fall ? 0.35 * ease(t, 3.9, 4.4) * Math.sin(t * 8) : 0),
            size: S * 1.05,
            lean: mo.lean,
            squash: mo.squash,
            look: t < 4.4 ? 1 : t < 5.7 ? 0 : t < fall + 1 ? SCARED + 3 : 1,
            ...mo.legs,
          }),
          act([base[0], t > fall + 0.7 ? tally.up * 0.4 : 0, base[2]], {
            size: S,
            squash:
              t < fall ? flat : (1 + 0.06 * Math.sin(t * 13)) * (1 - 0.25 * Math.exp(-Math.abs(t - fall - 1.02) * 8)),
            yaw: 0.12 * Math.sin(t * 3),
            who: TALLY,
            ...spring(t > fall + 0.7 ? tally.up * 0.4 : 0, S),
          }),
          ...[1, 2].map((i) => {
            const o = one(i);
            return act(o.at, {
              yaw: i === 1 ? 0.15 : -0.2,
              size: S,
              lean: o.lean,
              squash: o.squash,
              look: t > 5.9 && t < downAt[i] + 0.1 ? SCARED + 1 : 1,
              who: SPLASH,
              ...o.legs,
            });
          }),
          act(echo, {
            yaw: mix(-0.6, 0.1, ease(t, fall + 0.7, fall + 1.05)),
            size: 0.42,
            lean: 0.15 * Math.sin(t * 6),
            look: t > 5.9 && t < fall + 0.75 ? SCARED + 1 : 1,
          }),
        ],
        ...sparks(
          Array.from({ length: 24 }, (_, i) => {
            // Little stars where everybody lands
            const u = t - fall - 0.55 - rand(i, 6) * 0.4;
            const a = rand(i) * Math.PI * 2;
            const r = 0.3 + 1.5 * u * (0.5 + rand(i, 2));
            return spark(
              [0.5 + Math.cos(a) * r, 0.3 + u * 2.4 - 2.6 * u * u, 1.6 + Math.sin(a) * r * 0.6],
              0.025 + 0.02 * rand(i, 3),
              WARM,
              u > 0 ? 0.9 * Math.exp(-u * 2) : 0,
            );
          }),
        ),
        look: { uRays: [0.7, 0.75, 0.05] },
      };
    },
  },
  // ---------- Then a gray fog rolled in ----------
  {
    name: '3-fog',
    length: 4.4,
    set: HOME,
    acts: ['mo', 'smudge', 'splash', 'echo', 'tally'],
    at(t) {
      const k = ease(t, 0.1, 3.4);
      const l = between(DAY, STORM, k);
      const { jumped, places, runs } = FRIGHT;
      const flash =
        0.7 * Math.exp(-(((t - 1.6) / 0.07) ** 2)) +
        Math.exp(-(((t - jumped) / 0.07) ** 2)) +
        0.7 * Math.exp(-(((t - jumped - 0.22) / 0.09) ** 2));
      // From behind the friends, over the garden, to the edge of the world
      const ro = shaken(
        path(t, [
          [0, [0.5, 2.45, -0.5]],
          [2.4, [0.25, 2.05, -0.3]],
          [3.6, [0.12, 1.5, -0.35]],
          [4.4, [0.12, 0.95, -0.4]],
        ]),
        t,
        0.03 * Math.exp(-Math.abs(t - jumped - 0.1) * 5),
      );
      const ta = path(t, [
        [0, [-0.15, 1.1, 5]],
        [2.4, [0, 1.7, 6]],
        [3.6, [0.05, 1.3, 6]],
        [4.4, [0.1, 1.0, 6]],
      ]);
      /** They look, jump with fright, turn round, and start to run. */
      const friend = (i, size) => {
        const late = [0.1, 0, 0.05, 0.14, 0.2][i];
        const j = clamp((t - jumped - late) / 0.36);
        const far = FRIGHT.away(i, t);
        const go = runs[i];
        const moving = ease(far, 0, 0.35);
        const r = go ? go(far) : null;
        const slime = hop(far, 1.5, 0.2);
        const [x, y, z] = places[i];
        const lookUp = -0.16 * ease(t, 1.2, 2.4) * (1 - ease(t, jumped - 0.05, jumped + 0.05));
        const side = [-0.42, -0.5, 0.42, -0.24, 0.55][i];
        const turn = (i % 2 ? 1 : -1) * (Math.PI - 0.2 * Math.sign(side) * (i % 2 ? 1 : -1));
        return act(
          [
            x + side * far,
            (r ? mix(y, r.y, moving) : y + (i === 1 ? slime.up * moving : 0.25 * ease(far, 0, 2))) +
              0.45 * 4 * j * (1 - j) +
              (i === 3 ? 0.08 * Math.sin(t * 6) : 0),
            z - far,
          ],
          {
            yaw: turn * ease(t, jumped + late + 0.1, jumped + late + 0.42) + (t < 1 ? 0.25 * Math.sin(t * 4 + i) : 0),
            twist: r ? 0.12 * r.stride * moving : 0,
            size,
            who: [MO, SPLASH, SPLASH, TALLY, TALLY][i],
            squash:
              (r ? mix(1, r.squash, moving) : i === 1 ? mix(1, slime.squash, moving) : 1) *
              (1 + lookUp + 0.2 * Math.sin(j * Math.PI)),
            lean: r ? 0.08 * r.over * moving : 0,
            pitch: (r ? 0.2 : i === 3 ? 0.3 : 0.1) * moving,
            feet: r ? r.feet.map((f) => ({ ahead: f.ahead * moving, up: f.up * moving, tilt: f.tilt * moving })) : [],
            arms: r ? r.arms : [0, 0],
            run: r ? moving : 0,
            look: t > jumped - 0.1 ? SCARED + (i ? 1 : 3) : i ? 1 : 0,
          },
        );
      };
      return {
        ...l,
        uSun: unit([-0.5, 0.55, mix(0.35, -0.2, k)]),
        uSunC: mix(DAY.uSunC, [0.75, 0.68, 1.05], k),
        uDisc: unit([-0.1, 0.17, 1]),
        uDiscC: mix([1.7, 1.05, 0.5], [0.3, 0.1, 0.35], k),
        uHaze: [...mix([0.92, 0.72, 0.58], [0.14, 0.1, 0.27], k), mix(0.007, 0.016, k)],
        uRo: ro,
        uTa: ta,
        uFl: 0.8,
        uRoll: num(t, [
          [0, 0.02],
          [4.4, -0.06],
        ]),
        uSea: [-5.6, 3.1, t * 1.8, k * 0.9],
        uWall: [0, 1, mix(40, 6.4, ease(t, 0, 5.8)), 15],
        uWallW: -9,
        uCastle: 5,
        uFlash: flash,
        uBolt: [t < 2.5 ? Math.PI + 0.2 : Math.PI - 0.12, 3, 0.38],
        // So that their faces don't get lost when they come towards us
        uLamp: [0, 1.7, -0.4, 2.6 * ease(t, jumped, jumped + 0.4)],
        uLampC: [0.75, 0.6, 0.85],
        uAct: [friend(0, 0.44), friend(1, 0.44), friend(2, 0.44), friend(3, 0.4), friend(4, 0.4)],
        ...sparks([]),
        look: { uSat: mix(1.12, 1, k) },
      };
    },
  },
  // ---------- Run! ----------
  // From island to island, with the fog right behind them, and two big fog hands that keep missing.
  {
    name: '4-chase',
    length: 5.8,
    set: [],
    things: STEPS.map((at, i) => ({
      name: 'islet',
      at,
      mid: [0, -0.35, 0],
      half: [2, 1.6, 1.7],
      size: 1.25,
      // Without trees and bushes: nothing stands between the camera and their feet
      level: i > 3 ? '10' : '9',
    })),
    acts: ['mo', 'smudge', 'splash', 'echo', 'tally', 'fist', 'fist'],
    at(t) {
      const running = ({ far, run }) => ({ ...run(far(t)), z: far(t) });
      const front = lead(t);
      const last = sprint(t);
      const mo = running(CHASE.mo);
      const b = running(CHASE.splash);
      const c = running(CHASE.tally);
      const flap = Math.sin(t * 8);
      const wings = [
        num(
          front - 0.6,
          STEPS.map(([x, , z]) => [z, x]),
        ) - 0.78,
        0.62 + 0.09 * flap,
        front - 0.6,
      ];
      const hands = [0, 1, 2, 3, 4, 5].map((i) => FIRST_HAND + 4 * i * BEAT);
      const hand = (side) => {
        const mine = hands.filter((_, i) => i % 2 === side);
        const at = mine.find((h) => t < h + 0.55) ?? 99;
        // It comes down right behind them, a little too late, and gets dragged along
        const z = Math.max(lead(at), front - 0.7) - 2.1;
        const k = ease(t, at - 0.42, at) ** 2;
        const away = ease(t, at + 0.22, at + 0.5);
        return act([(side ? 1 : -1) * mix(1.7, 0.55, k), mix(5, 0.55, k) + away * 3.2, z - 0.6 * (1 - k) - away], {
          yaw: side ? 0.2 : -0.2,
          look: 1,
          size: t > at - 0.42 && at < 90 ? 0.95 : 0,
          squash: 1 - 0.25 * Math.exp(-(((t - at - 0.03) / 0.06) ** 2)),
        });
      };
      const thump = hands.reduce((v, h) => v + (t > h ? Math.exp(-(t - h) * 6) : 0), 0);
      const flash = 0.8 * Math.exp(-(((t - 0.35) / 0.08) ** 2)) + 0.8 * Math.exp(-(((t - 3.1) / 0.08) ** 2));
      const wall = front - 5 + 0.5 * Math.sin(t * 2);
      const look = 1 + SCARED;
      const middle = CHASE.mo.run(front).x * (1 - last);
      // So close to us, the camera goes up and down with Mo: only the world behind it moves, and nothing flickers
      const high = mo.y + 0.3 * ease(t, 5.4, 5.8);
      const along = 0.9 * last * high;
      const calm = 1 - 0.75 * last;
      const [cx, cy, cz] = path(t, [
        [0, [2.5, 0.9, 3.6]],
        [1.6, [3.0, 0.8, 2.9]],
        [3.1, [0.8, 0.9, 4.2]],
        [4.4, [-1.2, 0.95, 4.0]],
        [5.8, [0.05, 0.85, 3.4]],
      ]);
      return {
        ...STORM,
        uSun: unit([0.4, 0.7, 0.65]),
        uSunC: [1.0, 0.86, 1.15],
        uSkyC: [0.24, 0.24, 0.5],
        uDisc: unit([0.2, 0.2, -1]),
        uRo: shaken([cx + 0.6 * middle, cy + along, front + cz], t, 0.05 * thump * (1 - 0.8 * last)),
        uTa: [0.05 * (1 - last) + 0.85 * middle, mix(0.72, 0.56, last) + along, mix(front - 0.3, mo.z, last)],
        uFl: 0.92,
        uRoll: num(t, [
          [0, 0.06],
          [1.8, -0.07],
          [3.8, 0.07],
          [5.8, 0],
        ]),
        uSea: [-6.2, 3.1, t * 2, 1],
        uWall: [0, 1, wall, 11.5],
        uWallW: 5,
        uWave: [0, 1, wall + 1.6, 2],
        uLamp: [0, 2.6, front - 2.4, 3.2],
        uLampC: [1.5, 0.75, 0.25],
        uFlash: flash,
        uBolt: [t < 2 ? 0.2 : -0.25, t < 2 ? 5 : 9, 0.45],
        uAct: [
          act([mo.x * (1 - last), high, mo.z], {
            size: 0.56,
            squash: mix(1, mo.squash, calm),
            lean: 0.07 * mo.over * calm,
            twist: 0.12 * mo.stride * calm,
            pitch: 0.2 * (1 - last),
            feet: mo.feet,
            arms: mo.arms,
            run: 1,
            look: t > 5.2 ? SCARED + 1 : SCARED + 3,
          }),
          // Smudge has it easy: Echo carries it
          act([wings[0], wings[1], wings[2]], {
            size: 0.46,
            squash: 1.12 + 0.05 * flap,
            lean: 0.12 * Math.sin(t * 4),
            look,
          }),
          act([b.x, b.y, b.z], {
            size: 0.48,
            who: SPLASH,
            squash: b.squash,
            lean: 0.1 * b.over,
            twist: 0.14 * b.stride,
            pitch: 0.16,
            feet: b.feet,
            arms: b.arms,
            run: 1,
            look,
          }),
          act([wings[0], wings[1] + 0.65, wings[2] - 0.05], { size: 0.5, squash: 1 - 0.05 * flap, pitch: 0.2, look }),
          act([c.x, c.y, c.z], {
            size: 0.5,
            who: TALLY,
            squash: c.squash,
            lean: 0.12 * c.over,
            twist: 0.12 * c.stride,
            pitch: 0.12,
            feet: c.feet,
            arms: c.arms,
            run: 1,
            look,
          }),
          hand(0),
          hand(1),
        ],
        ...sparks(
          // Three eyes in the fog
          [
            [-1.5, 5.2, 0.5],
            [1.5, 5.2, 0.5],
            [0, 6.6, 0.34],
          ].map(([x, y, size]) =>
            spark([x, y + 0.2 * Math.sin(t * 3), wall - 1.5], size, [1.8, 0.95, 0.2], 0.95 * ease(t, 0.5, 1.2)),
          ),
        ),
        // Straight from the last leap into the landing at home: a dip to dark in between would flicker
        look: { uExpo: 1, uSat: 1.12, uFade: 1 },
      };
    },
  },
  // ---------- The Brain Fog ----------
  // Home! They made it. …There is something behind them.
  {
    name: '5-muddle',
    length: 11.3,
    set: HOME,
    acts: ['muddle', 'fist', 'fist', 'mo', 'smudge', 'splash', 'echo', 'tally'],
    at(t) {
      const { spots, sizes, lands, walks } = SAFE;
      const eyes = 4.9;
      const hit = 8.45;
      const rise = ease(t, 0.9, 4.6);
      const awake = ease(t, eyes - 0.05, eyes + 0.2);
      const lift = ease(t, 6.6, 7.9);
      const slam = ease(t, hit - 0.27, hit - 0.02) ** 2;
      const bang = t > hit ? Math.exp(-(t - hit) * 3) : 0;
      // It grows a bit with every word it says
      const word = (at, long) => Math.exp(-(((t - at) / long) ** 2));
      const roar = 0.6 * word(5.35, 0.3) + 0.6 * word(6.6, 0.3) + word(7.85, 0.45) + 0.7 * word(9.75, 0.4);
      const near = ease(t, hit + 0.3, 11.3);
      const flash =
        0.9 * Math.exp(-(((t - 2.1) / 0.07) ** 2)) +
        1.5 * Math.exp(-(((t - eyes) / 0.12) ** 2)) +
        1.0 * Math.exp(-(((t - 7.3) / 0.08) ** 2));
      const ro = shaken(
        path(t, [
          [0, [0.32, 0.75, 6.2]],
          [2.6, [0.3, 0.68, 6.4]],
          [4.5, [0.35, 0.5, 7.6]],
          [6.4, [0.3, 0.45, 8.4]],
          [hit, [-0.2, 0.5, 8.9]],
          [9.6, [-0.1, 0.95, 8.4]],
          [11.3, [0.02, 1.25, 7.1]],
        ]),
        t,
        0.025 * roar + 0.16 * bang,
      );
      const ta = path(t, [
        [0, [0, 0.62, 2.4]],
        [2.6, [0, 0.8, 1.6]],
        [4.8, [0, 3.6, -4]],
        [hit, [0, 4.0, -4]],
        [9.6, [0, 3.5, -4]],
        [11.3, [0, 3.45, -4]],
      ]);
      const fist = (side) =>
        act(
          [
            side * mix(2.95, 2.3, slam),
            mix(mix(-4.5, 6.0, lift), 0.75, slam) + 0.5 * near + 0.05 * Math.sin(t * 2 + side),
            mix(-3.4, 2.0, slam) - 1.2 * near,
          ],
          { yaw: side * -0.25, lean: side * 0.25 * lift * (1 - slam), size: mix(1.25, 1.1, slam) },
        );
      /** They land, stumble to a stop, and catch their breath. Then, one after another, they turn round. */
      const friend = (i) => {
        const [x, y, z] = spots[i];
        const size = sizes[i];
        const land = lands[i];
        const legs = i !== 1 && i !== 3;
        const late = [0.42, 0, 0.16, 0.3, 0.55][i];
        const side = i % 2 ? 1 : -1;
        const stop = walks[i];
        // From the last island, with a big jump
        const from = [x - 2.5, y + 1.0, z + 0.5];
        const first = [x - 0.45, y, z + 0.08];
        const j = leap(t, from, first, land - 0.55, land, 0.35);
        const w = stop?.(t);
        const calm = t > land ? 1 - Math.exp(-(t - land) * 9) : 0;
        const glide = i === 3 ? ease(t, land - 0.1, land + 0.7) : 1 - Math.exp(-Math.max(0, t - land) * 8);
        const at = w && t > land ? w.at : t > land || i === 3 ? mix(j.at, [x, y, z], glide) : j.at;
        const hopping = i === 0 ? [2.55, 2.95].reduce((v, h) => v + up4((t - h) / 0.34), 0) * 0.16 : 0;
        const eek = clamp((t - eyes - 0.52 - late) / 0.3);
        const jump = hopping + 0.32 * 4 * eek * (1 - eek);
        const pant =
          ease(t, land + 0.3, land + 0.6) * (1 - ease(t, eyes - 0.1, eyes)) * 0.055 * Math.sin(t * 11 + i * 1.7);
        const phew = i === 0 ? -0.16 * Math.exp(-(((t - 0.8) / 0.16) ** 2)) : 0;
        const round = Math.PI * ease(t, eyes + 0.25 + late, eyes + 0.5 + late);
        const cower = 0.14 * ease(t, eyes + 0.85 + late, eyes + 1.05 + late);
        // Up they go, and there they hang
        const up = ease(t, hit, hit + 0.75) ** 0.6;
        const hang = HANGING[i];
        const thrown = t > hit;
        const still = [at[0], at[1] + jump, at[2]];
        const float = [hang.at[0], hang.at[1] + 0.05 * Math.sin(t * 2.2 + i), hang.at[2]];
        const kicks = 0.75 * ease(t, hit, hit + 0.25) * Math.exp(-Math.max(0, t - hit) * 0.5);
        return act(
          thrown ? mix(still, float, up).map((v, n) => v + (n === 1 ? 0.5 * Math.sin(up * Math.PI) : 0)) : still,
          {
            yaw: thrown
              ? mix(side * Math.PI, hang.side * (0.5 + Math.PI * 2), ease(t, hit, hit + 1.4))
              : side * round + 1.25 * (1 - ease(t, land + 0.02, land + 0.45)),
            lean: thrown ? hang.lean(t - 11.3) * ease(t, hit, hit + 1.0) : 0,
            pitch: thrown ? 0 : 0.28 * (1 - calm) - 0.3 * calm * Math.exp(-Math.max(0, t - land - 0.12) * 6),
            size,
            who: [MO, SPLASH, SPLASH, TALLY, TALLY][i],
            squash:
              (t > land && i !== 3 ? 1 - 0.4 * Math.exp(-(t - land) * 9) * Math.sin((t - land) * 22) : j.squash) *
              (1 +
                pant +
                phew -
                (thrown ? 0 : cower) +
                (thrown ? 0 : 0.012 * Math.sin(t * 46 + i) * ease(t, eyes + 1, eyes + 1.3))),
            // Mo is very sure that it will never find them here
            look: i ? (t > eyes ? SCARED + 1 : 1) : t > eyes ? SCARED + 3 : t > 1.35 && t < 3.6 ? 2 : 0,
            ...(!legs
              ? {}
              : thrown
                ? pedal(t + i, size, kicks, 7)
                : t < land
                  ? { ...pedal(t + i, size, 1 - ease(t, land - 0.12, land), 19), run: 1 }
                  : jump > 0
                    ? spring(jump, size)
                    : { feet: w.feet, arms: w.arms, run: t < land + 0.7 ? 1 - ease(t, land + 0.35, land + 0.7) : 0 }),
          },
        );
      };
      return {
        ...STORM,
        // The last bit of evening light on their faces, until the eyes open
        uSun: unit([-0.45, 0.6, mix(0.62, -0.55, ease(t, 1.4, 4.2))]),
        uSunC: mix([0.95, 0.75, 0.85], STORM.uSunC, ease(t, 1.4, 4.2)),
        uRo: ro,
        uTa: ta,
        uFl: num(t, [
          [0, 1.15],
          [4.8, 0.82],
          [5.3, 0.96],
          [hit, 0.86],
          [11.3, 1.0],
        ]),
        uRoll: num(t, [
          [0, 0.03],
          [4.8, -0.02],
          [hit, 0.06],
          [11.3, -0.05],
        ]),
        uSea: [-4.8, 3.1, t * 1.6, 1],
        uWall: [0, -1, 17 - 6 * rise, 5.5],
        uWallW: -8,
        // The color starts to go
        uWave: [0, 1, mix(-16, -1.8, ease(t, 9.9, 11.3)), 1],
        uCastle: 5,
        uGlow: 1,
        uEye: awake * (1 + 0.5 * roar) * (1 - 0.95 * Math.exp(-(((t - eyes - 0.42) / 0.07) ** 2))),
        uLamp: [0, 6, -4.2, 5 * awake],
        uLampC: [0.9 * awake, 0.5 * awake, 0.1 * awake],
        uFlash: flash,
        uBolt: [t < 3 ? 0.28 : t < 6 ? -0.3 : 0.2, t < 3 ? 2 : t < 6 ? 6 : 12, t < 3 ? 0.55 : 0.62],
        uAct: [
          act([0, mix(-8.5, 0.6, rise) + Math.sin(t * 1.4) * 0.15 - 0.3 * near, -7.4 + 1.7 * near], {
            size: 6.4,
            look: 11,
            squash: 1 + 0.05 * Math.sin(t * 2.1) + 0.06 * roar,
          }),
          fist(-1),
          fist(1),
          ...[0, 1, 2, 3, 4].map(friend),
        ],
        uHaze: [0.13, 0.095, 0.25, 0.014],
        ...sparks([]),
        look: {
          uWhite: 0.7 * ease(t, hit - 0.01, hit + 0.05) * Math.exp(-Math.max(0, t - hit - 0.05) * 7),
          uExpo: 0.95,
        },
      };
    },
  },
  // ---------- Everyone it touched forgot how to think ----------
  // For a moment they hang in the air, and the color leaves them one by one. Then: plop.
  {
    name: '6-gray',
    length: 6.6,
    set: HOME,
    acts: ['mo', ...FRIENDS],
    at(t) {
      const drop = 4.95;
      // "One…" "…by one…" "…they FORGOT": every time, somebody loses all color
      const front = num(t, [
        [0, -1.6],
        [0.9, 0.55],
        [1.35, 0.9],
        [1.6, 1.08],
        [2.35, 1.14],
        [2.65, 1.3],
        [3.5, 1.62],
        [3.8, 1.82],
        [4.3, 2.05],
        [6.6, 2.12],
      ]);
      const gone = (i) => i > 0 && front > HANGING[i].at[2] + 0.05;
      const pop = (i) => (i ? Math.exp(-(((front - HANGING[i].at[2] - 0.1) / 0.1) ** 2)) : 0);
      const fly = (i, size) => {
        const { at: here, side, lean } = HANGING[i];
        const late = [0.2, 0, 0.1, 0.24, 0.05][i];
        const from = [here[0], here[1] + 0.05 * Math.sin((t + 11.3) * 2.2 + i), here[2]];
        const j = leap(t, from, [here[0], 0, here[2]], drop + late, drop + late + 0.42, from[1] / 4);
        const k = ease(t, drop + late, drop + late + 0.4);
        const b = clamp((t - drop - late - 0.42) / 0.28);
        const bump = 0.2 * 4 * b * (1 - b);
        const legs = i !== 1 && i !== 3;
        // Whoever forgot how to think doesn't kick any more
        const kicks = 0.45 * (1 - k) * (i ? 1 - ease(front, here[2] - 0.05, here[2] + 0.06) : 1);
        return act([j.at[0], j.at[1] + bump, j.at[2]], {
          lean: lean(Math.min(t, drop + late)) * (1 - k) + (i && t > drop + 0.75 ? side * 0.12 : 0),
          yaw:
            side * 0.5 * (1 - k) +
            (i
              ? 0
              : 0.7 *
                turns(t, [
                  [0, 0],
                  [5.85, -1],
                  [6.2, 1],
                ])),
          size,
          who: [MO, SPLASH, SPLASH, TALLY, TALLY][i],
          squash: j.squash * (1 - 0.2 * pop(i)) * (gone(i) && t > drop + 0.9 ? 0.95 + 0.02 * Math.sin(t * 2.4 + i) : 1),
          look: i ? (gone(i) ? 11 : SCARED + 1) : t < 5.75 ? SCARED + 3 : 3,
          ...(legs ? (bump > 0 ? spring(bump, size) : pedal(t + 11.3 + i, size, kicks, 7)) : {}),
        });
      };
      const ro = shaken(
        path(t, [
          [0, [-0.75, 0.55, 6.5]],
          [2.5, [-0.35, 0.65, 6.1]],
          [4.8, [0.2, 0.7, 6.0]],
          [5.5, [0.25, 0.85, 7.0]],
          [6.6, [0.36, 0.8, 6.3]],
        ]),
        t,
        0.03 * Math.exp(-t * 3) + (t > drop + 0.4 ? 0.05 * Math.exp(-(t - drop - 0.4) * 5) : 0),
      );
      return {
        ...STORM,
        uSun: unit([-0.5, 0.7, 0.5]),
        uSunC: [0.8, 0.7, 1.05],
        uRo: ro,
        uTa: path(t, [
          [0, [0, 1.75, 1.2]],
          [4.8, [0.05, 1.7, 1.4]],
          [5.5, [0.08, 0.66, 1.6]],
          [6.6, [0.14, 0.58, 1.8]],
        ]),
        uFl: 1.08,
        uRoll: num(t, [
          [0, 0.1],
          [2.6, 0.03],
          [4.8, -0.06],
          [5.5, 0],
        ]),
        uSea: [-5.6, 3.1, t * 1.2, 1],
        uWall: [0, 1, front - 1.9, 9.2],
        uWallW: 5,
        uWave: [0, 1, front, 1],
        uCastle: 5,
        uAct: [...SAFE.sizes.map((size, i) => fly(i, size))],
        ...sparks([]),
        look: { uWhite: 0.2 * Math.exp(-t * 7), uSat: 1.05, uExpo: 0.98 },
      };
    },
  },
  // ---------- It hid four keys ----------
  {
    name: '7-keys',
    length: 6.6,
    set: HOME,
    acts: ['key', 'key', 'key', 'key', 'muddle'],
    ring: true,
    bits: 16,
    at(t) {
      const boom = 2.41;
      const leave = 5.35;
      const broken = t > boom + 0.18;
      const after = Math.max(0, t - boom);
      const burst = t < boom ? 0 : Math.exp(-after * 3.2);
      const cover = ease(t, 0.7, boom + 0.05) * (1 - ease(t, boom + 0.3, boom + 1.15));
      const flash = 1.4 * burst;
      const out = [
        [-1, 0.5, 0.25],
        [1, 0.7, 0.1],
        [-0.7, 1.2, -0.3],
        [0.16, 0.02, 0.95],
      ];
      const key = (i, u = t) => {
        const go = ease(u, leave + i * 0.16, leave + 1.55 + i * 0.1) ** 1.6;
        const spin = u * 1.6 + (i * Math.PI) / 2;
        const up = ease(u, boom + 0.1, boom + 1.2);
        const r = 0.35 + 1.15 * up;
        const c = [Math.sin(spin) * r, mix(0.9, 3.0, up) + 0.12 * Math.sin(u * 3 + i), -0.99 + Math.cos(spin) * r];
        return {
          at: c.map((v, j) => v + out[i][j] * 16 * go * (j === 2 ? 0.8 : 1)),
          shown: ease(t, boom, boom + 0.25),
          go,
        };
      };
      const keys = [0, 1, 2, 3].map((i) => key(i));
      const trail = keys.flatMap((k, i) => [
        spark(k.at, 0.17, KEYS[i], k.shown * (t > leave ? 1.2 : 0.7)),
        ...tailOf(
          [0, 1, 2, 3, 4, 5].map((n) =>
            spark(key(i, t - n * 0.045 * (0.5 + k.go)).at, 0.12 - n * 0.014, KEYS[i], k.shown * 0.7 * (1 - n / 5)),
          ),
        ),
      ]);
      const bits = Array.from({ length: 16 }, (_, i) => {
        const a = rand(i) * Math.PI * 2;
        const v = 2.2 + 2.6 * rand(i, 2);
        const y = 1.5 + rand(i, 3) * 1.2 + (3.5 + 3 * rand(i, 4)) * after - 4.6 * after * after;
        return after > 0 && y > -8
          ? [
              Math.cos(a) * (0.5 + v * after),
              y,
              -0.99 + Math.sin(a) * (0.5 + v * after) + 1.2 * after,
              after * (5 + 5 * rand(i, 5)) + i,
            ]
          : [0, -60, 0, 0];
      });
      const ro = shaken(
        path(t, [
          [0, [1.6, 0.9, 7.6]],
          [boom, [1.3, 0.8, 7.1]],
          [leave - 0.2, [0.3, 0.9, 7.3]],
          [7.2, [-0.7, 0.7, 8.6]],
        ]),
        t,
        0.02 * ease(t, 0.9, boom) * (t < boom ? 1 : Math.exp(-after * 3)) + 0.2 * burst,
      );
      return {
        ...STORM,
        uSunC: [0.55, 0.5, 0.85],
        uRo: ro,
        uTa: path(t, [
          [0, [0, 2.0, -0.9]],
          [leave - 0.2, [0, 2.6, -0.9]],
          [7.2, [0, 3.3, -0.9]],
        ]),
        uFl: 1.0,
        uRoll: num(t, [
          [0, 0.05],
          [6.6, -0.05],
        ]),
        uSea: [-5.6, 3.1, t * 1.2, 1],
        uWave: [0, 1, 50, 2],
        uEye: 1,
        uCastle: broken ? 1 : 5,
        uGlow: broken ? 0 : 1 - 0.75 * ease(t, 0.5, boom) * (0.6 + 0.25 * Math.sin(t * 17) + 0.15 * Math.sin(t * 29)),
        uRing: [0, 0.3, -0.99, mix(3.2, 0.62, ease(t, 0.5, boom)) + ease(t, boom + 0.2, boom + 1.2) * 2.2],
        uRing2: [0.62 * cover, 1.6, 0.5 + t * 1.2, 1],
        uFlash: flash * 0.6,
        uBolt: [0.05, 4, 0.6],
        uLamp: [0, 3.2, -0.9, 3.2 * ease(t, boom, boom + 0.5) * (1 - ease(t, leave + 0.3, 6.6))],
        uLampC: [1.5, 1.1, 0.6],
        uBit: bits,
        uAct: keys
          .map((k, i) =>
            act(k.at, {
              yaw: t * 4 + i,
              lean: 0.25 * Math.sin(t * 3 + i) + k.go * out[i][0] * -1.1,
              size: k.shown * 0.85,
            }),
          )
          .concat([
            // It laughs so hard that it bounces
            act(
              [
                0,
                0.6 + Math.sin(t * 1.4) * 0.15 + 0.5 * Math.abs(Math.sin(t * 13)) * ease(t, leave + 0.35, leave + 0.65),
                -7.4,
              ],
              {
                size: 6.4,
                look: 11,
                squash: 1 + 0.09 * Math.sin(t * 26 + 1) * ease(t, leave + 0.35, leave + 0.65),
              },
            ),
          ]),
        ...sparks(trail),
        look: { uWhite: 0.6 * (t > boom ? Math.exp(-after * 9) : 0), uSat: 1.1, uExpo: 0.95 },
      };
    },
  },
  // ---------- Only Mo was still awake ----------
  // It hides behind Smudge, tiptoes out, and has an idea.
  {
    name: '8-mo',
    length: 8.9,
    set: ['castle', 'island'],
    acts: ['mo', 'smudge', 'splash'],
    ring: true,
    at(t) {
      const idea = 3.1;
      const lit = ease(t, idea, idea + 0.9);
      const off = 5.55;
      const nod = 7.35;
      const asleep = ease(t, nod, nod + 0.1);
      const over = Math.max(0, t - nod - 0.72);
      const tip = ease(t, nod + 0.4, nod + 0.72);
      const gone = ease(t, nod, nod + 1);
      const ro = path(t, [
        [0, [-1.5, 0.78, 4.0]],
        [1.5, [-1.2, 0.7, 3.85]],
        [3.0, [-0.3, 0.68, 4.0]],
        [5.3, [0.16, 0.7, 3.8]],
        [8.9, [0.1, 0.85, 4.5]],
      ]);
      const ta = path(t, [
        [0, [-0.95, 0.55, 0.3]],
        [1.5, [-0.8, 0.55, 0.3]],
        [3.0, [0, 0.58, 1.3]],
        [5.3, [0.13, 0.68, 1.3]],
        [6.5, [0.06, 1.15, 1.3]],
        [8.4, [0.05, 0.45, 1.3]],
      ]);
      const size = 0.62;
      // It floats just above Mo's hand
      const hold = [0.45, 0.88 + 0.03 * Math.sin(t * 4), 1.66];
      const way = (u) => {
        const f = ease(u, off, off + 1.05);
        return [hold[0] + 0.5 * Math.sin(f * 6) * f, hold[1] + 9 * f ** 2.2, hold[2] - 1.6 * f];
      };
      const fly = ease(t, off, off + 1.05);
      const at = way(t);
      const look = t < idea ? 3 : t < off - 0.3 ? 2 : 1;
      // Up from behind Smudge, a look left, a look right, and then past its friends without a sound
      const mo = (() => {
        const step = TIPTOE(t);
        const peek = t < 0.5 ? 1 - ease(t, 0.3, 0.46) : 0;
        const wow = up4((t - idea) / 0.34) * 0.26;
        const ready = ease(t, off - 0.55, off - 0.15) * (1 - ease(t, off - 0.07, off + 0.02));
        const throwUp = Math.exp(-(((t - off - 0.1) / 0.13) ** 2));
        const glad = ease(t, off + 0.38, off + 0.55) * (1 - ease(t, off + 1.45, off + 1.65));
        const hops = hop(t - off - 0.4, 2.4, 0.2);
        const cheer = { up: hops.up * glad, squash: mix(1, hops.squash, glad) };
        const high = wow + 0.16 * throwUp + cheer.up + 0.05 * up4((t - 0.36) / 0.3);
        return {
          at: [step.at[0] + 0.52 * tip, step.at[1] + high + 0.2 * tip, step.at[2]],
          yaw:
            step.yaw +
            turns(t, [
              [0, 0],
              [0.62, -0.75],
              [1.0, 0.75],
              [1.4, 0],
            ]),
          squash:
            (1 - 0.42 * peek) *
            (1 + 0.14 * Math.exp(-(((t - 0.44) / 0.09) ** 2))) *
            (1 - 0.3 * ready) *
            (1 + 0.2 * throwUp) *
            cheer.squash,
          legs: high > 0.002 ? spring(high, size) : { feet: step.feet, arms: step.arms, run: 0.45 * step.walks },
          over: step.over,
        };
      })();
      const tail =
        fly > 0 && fly < 1
          ? tailOf(
              Array.from({ length: 20 }, (_, i) =>
                spark(way(t - 0.013 * i), 0.075 - i * 0.003, WARM, 0.9 * (1 - i / 19)),
              ),
            )
          : [];
      return {
        ...STORM,
        uSun: unit([-0.6, 0.7, 0.35]),
        uSunC: mix([0.42, 0.4, 0.72], [0.24, 0.24, 0.5], gone),
        uSkyC: [0.13, 0.13, 0.32],
        uRo: ro,
        uTa: ta,
        uFl: 1.25,
        uRoll: num(t, [
          [0, 0.05],
          [5.3, 0],
          [8.9, -0.02],
        ]),
        uSea: [-5.6, 3.1, t, 1],
        uWave: [0, 1, 50, 2],
        uCastle: 1,
        uGlow: 0,
        uRing: [0, 0.0, 1.2, mix(3.3, 1.5, ease(t, 0, 8))],
        uRing2: [0.55, 1.2, t * 0.16, 1],
        uRingOpen: 1,
        uLamp: [...at, 2.2 * lit * (1 - 0.85 * fly)],
        uLampC: [1.9, 1.25, 0.5],
        uAct: [
          act(mo.at, {
            yaw: mo.yaw,
            lean:
              0.1 * mo.over * (t < idea ? 1 : 0) +
              asleep *
                mix(0.16 * Math.sin((t - nod) * 9), 1.32 - 0.16 * Math.exp(-over * 5) * Math.cos(over * 22), tip),
            size,
            squash: mo.squash,
            look: t > nod + 0.45 ? 4 : look,
            ...mo.legs,
          }),
          act([-1.25, 0, 0.45], { yaw: 0.5, size: 0.55, look: 11, squash: 0.96 + 0.02 * Math.sin(t * 2) }),
          act([1.25, 0, 0.35], { yaw: -0.5, size: 0.55, look: 11, squash: 0.96 + 0.02 * Math.sin(t * 2 + 1) }),
        ],
        ...sparks([
          ...(lit > 0 ? [spark(at, 0.05 + 0.03 * lit + 0.006 * Math.sin(t * 17), WARM, 1.2 * lit)] : []),
          ...tail,
        ]),
        look: { uExpo: 1.0, uSat: 1.08, uFade: 1 - ease(t, 8.55, 8.9) },
      };
    },
  },
  // ---------- The light flew a long, long way ----------
  // The fog tries to swat it like a fly.
  {
    name: '9-flight',
    length: 6,
    set: [],
    acts: ['fist', 'fist'],
    far: [
      { at: [-5.5, 3.5, -34], level: 5 },
      { at: [6, 1.5, -52], level: 2 },
      { at: [-4.5, 7, -78], level: 7 },
    ],
    at(t) {
      const z = -26 * t - 1.2 * t * t;
      const way = (u) => {
        const q = -26 * u - 1.2 * u * u;
        // Quick turns away from the hands, and a dance between the stars
        const dodge = [0.8, 1.5, 2.2].reduce(
          (v, h, i) => v + (i % 2 ? -1 : 1) * 1.5 * Math.exp(-(((u - h) / 0.2) ** 2)),
          0,
        );
        const dance = 1.05 * ease(u, 3.3, 3.8) * (1 - ease(u, 5.3, 6));
        return [
          2.2 * Math.sin(q * 0.07) + 0.4 * Math.sin(u * 5) + dodge + dance * Math.sin((u - 3.3) * 7),
          num(u, [
            [-0.3, 2.2],
            [0, 2.0],
            [1.4, 1.7],
            [2.3, 2.2],
            [3.0, 5.4],
            [4.0, 10.5],
            [6, 21],
          ]) +
            0.3 * Math.sin(u * 6.3) +
            dance * (Math.cos((u - 3.3) * 7) - ease(u, 3.3, 3.8)),
          q,
        ];
      };
      const p = way(t);
      const calm = num(t - 0.16, [
        [-0.3, 2.2],
        [1.4, 1.7],
        [2.3, 2.2],
        [3.0, 5.4],
        [4.0, 10.5],
        [6, 21],
      ]);
      const up = ease(t, 2.6, 3.8);
      const ro = shaken([2.2 * Math.sin((z + 5.4) * 0.07), calm + 0.95 - up * 1.6, z + 5.4], t, 0.02);
      const q2 = -26 * (t + 0.35) - 1.2 * (t + 0.35) ** 2;
      const ahead = [
        2.2 * Math.sin(q2 * 0.07) + 0.35 * (way(t + 0.1)[0] - 2.2 * Math.sin(q2 * 0.07)),
        calm + 1.2 + 1.6 * up,
        q2,
      ];
      const tail = tailOf(
        Array.from({ length: 36 }, (_, i) =>
          spark(way(t - 0.014 * i), 0.15 - i * 0.0036, WARM, 0.9 * (1 - i / 35) ** 1.4),
        ),
      );
      const flash = 0.8 * Math.exp(-(((t - 0.7) / 0.08) ** 2)) + 0.9 * Math.exp(-(((t - 1.8) / 0.09) ** 2));
      const l = STORM;
      /** A hand of fog races along, swings at the light, and misses. */
      const hand = (h, side) => {
        const k = clamp((t - h + 0.4) / 0.7);
        return act(
          [
            2.2 * Math.sin(p[2] * 0.07) + side * mix(3.4, -3.6, k * k * (3 - 2 * k)),
            calm - 0.75 + 0.9 * Math.sin(k * Math.PI),
            p[2] - 1.5,
          ],
          { lean: side * mix(-0.9, 0.7, k), look: 1, size: k > 0 && k < 1 ? 0.95 : 0 },
        );
      };
      /** The last time with both hands: clap! The light hops over it. */
      const clap = (side) => {
        const k = ease(t, 1.8, 2.24) ** 2;
        const back = ease(t, 2.42, 2.85);
        const bump = 0.18 * Math.exp(-(((t - 2.3) / 0.05) ** 2));
        return act(
          [2.2 * Math.sin(p[2] * 0.07) + side * (mix(3.4, 0.72, k) + bump + back), calm - 0.9 - back * 3, p[2] - 1.2],
          {
            lean: side * mix(-0.7, 0.1, k),
            look: 1,
            size: t > 1.78 && t < 2.9 ? 0.95 : 0,
          },
        );
      };
      return {
        ...l,
        uSun: unit([0.4, 0.55, -0.6]),
        uSunC: mix([0.45, 0.42, 0.85], [0.55, 0.62, 1.15], up),
        uDisc: unit([0.2, 0.42, -1]),
        uDiscC: mix([0, 0, 0], [0.6, 0.72, 1.2], up),
        uZen: mix([0.025, 0.02, 0.08], [0.008, 0.014, 0.075], up),
        uHor: mix([0.17, 0.11, 0.3], [0.1, 0.11, 0.34], up),
        uHaze: [...mix([0.13, 0.095, 0.25], [0.08, 0.09, 0.28], up), mix(0.024, 0.009, up)],
        uStars: up * 1.6,
        uRo: ro,
        // Up among the stars the camera follows the light
        uTa: mix(ahead, mix(ro, p, 2), 0.6 * up),
        uFl: num(t, [
          [0, 0.9],
          [2.5, 0.78],
          [6, 0.95],
        ]),
        uRoll: -0.22 * Math.cos(t * 1.7) * (1 - 0.6 * up),
        // A canyon of fog: two walls with a way through
        uSea: [
          num(t, [
            [0, -2.4],
            [2.6, -2.2],
            [6, -2.2],
          ]),
          4.6,
          t * 0.5,
          mix(1, 0.35, up),
        ],
        uCanyon: [3.6, 7 * (1 - up * 0.6)],
        uFlash: flash,
        uBolt: [t < 1.3 ? -0.18 : 0.2, t < 1.3 ? 5 : 9, 0.3],
        uLamp: [...p, 3.4],
        uLampC: [2.6, 1.7, 0.7],
        uAct: t < 1.79 ? [t < 1.1 ? hand(0.8, 1) : hand(1.45, -1), act([0, -90, 0], { size: 0 })] : [clap(-1), clap(1)],
        ...sparks([spark(p, 0.2, WARM, 1.3), ...tail]),
        look: { uExpo: 1.0, uFade: ease(t, 0, 0.25), uSat: 1.12 },
      };
    },
  },
  // ---------- And then it found you ----------
  // A game of tag, a tap on the nose, and off they go together.
  {
    name: '10-you',
    length: 7,
    set: [],
    things: [
      { name: 'islet', at: [0, 0, 0], mid: [0, -0.35, 0], half: [2, 1.9, 1.7], level: '3' },
      { name: 'decor', at: [-0.78, 0, 0.35], mid: [0, 0.6, 0], half: [0.7, 0.8, 0.7], level: '7' },
    ],
    acts: ['student'],
    at(t) {
      const boop = 3.05;
      const wow = t > boop;
      const jump = t > boop && t < 4.2 ? hop(t - boop, 1.75, 0.2) : { up: 0, squash: 1 };
      const lift = ease(t, 4.35, 5.5);
      const away = Math.max(0, t - 5.35);
      const far = away * away;
      const you = [0 - 0.5 * far, jump.up + 0.75 * lift + 0.05 * Math.sin(t * 5) * lift + 3.1 * far, 0.25 - 9.5 * far];
      const light = (u) => {
        const c = ease(u, 0.1, 1.25);
        const round = ease(u, 1.05, 2.5) * Math.PI * 2;
        const wide = 1.02 * (1 - 0.5 * ease(u, 2.45, boop - 0.05));
        const play = ease(u, boop, boop + 0.3) * (1 - ease(u, 4.2, 4.4));
        // In from the stars, once around the student, and then on the nose
        const a = Math.PI + 0.25 + round;
        const near = [
          0.1 + Math.sin(a) * wide + 0.55 * play * Math.sin((u - boop) * 6),
          1.35 + 0.42 * Math.sin(u * 5) * (1 - ease(u, 2.4, 2.9)) + 0.25 * play * (1 + Math.sin((u - boop) * 9)),
          0.15 + Math.cos(a) * wide,
        ];
        const flying = [4.6, 8.5, -9];
        const p = mix(flying, near, c);
        // Up in a spiral, with the student in the middle
        const s = ease(u, 4.3, 4.6);
        const w = (u - 4.3) * 7.5;
        const f = Math.max(0, u - 5.35) ** 2;
        const spiral = [
          0.05 + 0.85 * Math.sin(w + 2.8) - 0.5 * f,
          0.35 + 1.55 * clamp((u - 4.3) / 1.3) + 3.1 * f,
          0.2 + 0.85 * Math.cos(w + 2.8) - 9.5 * f - 1.2 * f,
        ];
        return mix(p, spiral, s);
      };
      const at = light(t);
      const flare = ease(t, 6.2, 6.9);
      const tail = tailOf(
        Array.from({ length: 36 }, (_, i) =>
          spark(light(t - 0.02 * i), 0.072 - i * 0.0014, WARM, 0.9 * (1 - i / 35) ** 1.3),
        ),
      );
      const ro = path(t, [
        [0, [1.7, 0.75, 6.3]],
        [2.9, [1.1, 0.95, 4.7]],
        [4.3, [0.75, 1.0, 4.3]],
        [5.4, [0.5, 1.15, 4.6]],
        [7, [0.1, 2.6, 2.6]],
      ]);
      return {
        ...STORM,
        uSun: unit([0.45, 0.6, -0.55]),
        uSunC: [0.42, 0.5, 1.0],
        uDisc: unit([-0.32, 0.5, -1]),
        uDiscC: [0.36, 0.44, 0.78],
        uZen: [0.008, 0.014, 0.075],
        uHor: [0.13, 0.12, 0.38],
        uSkyC: [0.15, 0.17, 0.42],
        uGndC: [0.1, 0.08, 0.19],
        uRim: [0.45, 0.5, 1.05],
        uHaze: [0.09, 0.09, 0.28, 0.01],
        uStars: 1.7,
        uRo: ro,
        uTa: path(t, [
          [0, [0, 1.55, 0]],
          [2.9, [0.05, 1.3, 0]],
          [4.3, [0.1, 1.4, 0]],
          [5.4, [0, 2.0, -0.5]],
          [7, [-0.6, 6.2, -12]],
        ]),
        uFl: num(t, [
          [0, 1.2],
          [5.2, 1.15],
          [6.2, 0.85],
        ]),
        uRoll: num(t, [
          [0, 0.04],
          [4.3, 0],
          [5.6, -0.08],
          [7, 0.1],
        ]),
        uSea: [-3.6, 2.6, t * 0.4, 0.25],
        uLamp: [...at, 1.9 + flare * 5],
        uLampC: mix([2.4, 1.6, 0.65], [5, 3.6, 1.7], flare),
        uAct: [
          act(you, {
            // The head goes where the light goes
            yaw:
              Math.PI -
              0.12 +
              turns(
                t,
                [
                  [0, 0],
                  [1.15, -0.55],
                  [1.6, -1.0],
                  [2.15, 1.05],
                  [2.5, 0.4],
                  [2.75, 0],
                ],
                0.32,
              ) *
                (t < boop ? 1 : 0),
            size: 0.86,
            look: wow ? 11 : 1,
            squash:
              (1 + (jump.squash - 1) * 0.45) *
              (1 - 0.14 * Math.exp(-(((t - 4.3) / 0.12) ** 2)) + 0.12 * Math.exp(-(((t - 5.45) / 0.18) ** 2))),
            lean: wow ? 0.06 * Math.sin(t * 7) * (1 - ease(t, 4.2, 4.4)) + 0.1 * Math.sin(t * 3) * lift : 0,
          }),
        ],
        ...sparks([
          spark(
            at,
            0.1 + 0.03 * Math.sin(t * 9) + 0.12 * Math.exp(-(((t - boop) / 0.08) ** 2)) + flare * 0.9,
            WARM,
            1.3,
          ),
          ...tail,
        ]),
        look: { uExpo: 1.05, uWhite: ease(t, 6.45, 7), uFade: ease(t, 0, 0.3), uSat: 1.12 },
      };
    },
  },
  // ---------- The title ----------
  {
    name: '11-title',
    length: 5.5,
    set: HOME,
    far: FAR,
    acts: ['mo', 'smudge', 'splash', 'echo', 'tally'],
    title: true,
    at(t) {
      const k = ease(t, 0, 3.5);
      return {
        ...DAY,
        uSunC: [1.9, 1.35, 0.95],
        uDisc: unit([0, 0.02 + 0.05 * k, -1]),
        uDiscC: [2.0, 1.1, 0.5],
        uZen: [0.05, 0.13, 0.5],
        uHor: [0.95, 0.5, 0.36],
        uHaze: [0.8, 0.5, 0.48, 0.013],
        uStars: 0.6 * (1 - k),
        uRo: [mix(1.6, 0, k), mix(-0.4, 0.3, k), mix(18.5, 17, k)],
        uTa: [0, 4.2, -1],
        uFl: 1.0,
        uRoll: 0,
        uSea: [-4.6, 3.1, t * 0.5, 0.12],
        uCastle: 1,
        // The friends can't sit still for the name of the game
        uAct: [
          [0, 1.92, 0.62, 0],
          [-1.25, 2.2, 0.56, 0.35],
          [1.22, 2.2, 0.56, -0.35],
          [-0.66, 2.48, 0.5, 0.15],
          [0.68, 2.48, 0.54, -0.15],
        ].map(([x, first, size, yaw], i) => {
          const u = t - first;
          const bounce = hop(Math.max(0, u - 0.62) + i * 0.17, 1.15, 0.26);
          const rise = u < 0 ? 0 : u < 0.62 ? Math.sin(clamp(u / 0.62) * Math.PI * 0.72) / Math.sin(Math.PI * 0.72) : 1;
          return act([x, -4.6 + 3.22 * rise + (u > 0.62 ? bounce.up : 0), i > 2 ? 9.6 : 10.3], {
            yaw: yaw + (u < 0.62 ? Math.PI * 2 * ease(u, 0, 0.6) : 0.12 * Math.sin(t * 4 + i)),
            size,
            squash: u > 0.62 ? bounce.squash : 1.12,
            who: [MO, SPLASH, SPLASH, TALLY, TALLY][i],
            ...(u > 0.62 ? spring(bounce.up, size) : {}),
          });
        }),
        ...sparks([]),
        text: { t },
        look: { uWhite: 1 - ease(t, 0, 0.7), uRays: [0.5, 0.42, 0.09], uExpo: 0.8 },
      };
    },
  },
];

/** Every footstep you can hear: [when, who, which foot]. */
export const FOOTSTEPS = {
  '3-fog': ['mo', '', 'splash', '', 'tally'].flatMap((who, i) =>
    who ? falls({ far: (t) => FRIGHT.away(i, t), run: FRIGHT.runs[i] }, 4.4).map(([t, side]) => [t, who, side]) : [],
  ),
  '4-chase': Object.entries(CHASE).flatMap(([who, one]) => falls(one, 5.5).map(([t, side]) => [t, who, side])),
  '5-muddle': SAFE.walks.flatMap((w, i) =>
    w ? w.steps.map(([, t, side]) => [t, ['mo', '', 'splash', '', 'tally'][i], side]) : [],
  ),
  '8-mo': TIPS.map(([, t, side]) => [t, 'mo', side]),
};

/** Slow motion: `slow` says which moment of the acting is shown when, so that the storyteller has time to talk. */
export const SHOTS = ACTED.map((shot) => {
  if (!shot.slow) return shot;
  const time = (t) => {
    const i = Math.max(
      1,
      shot.slow.findIndex(([at]) => at > t),
    );
    const [[a, x], [b, y]] = t >= shot.length ? shot.slow.slice(-2) : [shot.slow[i - 1], shot.slow[i]];
    return x + ((t - a) / (b - a)) * (y - x);
  };
  return { ...shot, time, at: (t) => shot.at(time(t)) };
});
