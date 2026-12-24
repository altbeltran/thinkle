/**
 * The music and the sounds of the opening film.
 * Run: node tools/village-art/film/score.mjs out.wav
 *
 * Every sound is calculated here: no samples and no recordings, so there are no licences to worry about. The tune is
 * Thinkle's own. Its first four notes return when the four keys fly away.
 */
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { BEAT, FIRST_HAND, FOOTSTEPS, SHOTS } from './shots.mjs';

const RATE = 44100;
const LENGTH = SHOTS.reduce((sum, s) => sum + s.length, 0);
const N = Math.ceil(LENGTH * RATE);
const TAU = Math.PI * 2;

/** When something in a shot happens, in seconds from the start of the film. */
const when = (shot, t = 0) => {
  const i = SHOTS.findIndex((s) => s.name === shot);
  if (i < 0) throw new Error(`There is no shot called ${shot}`);
  return SHOTS.slice(0, i).reduce((sum, s) => sum + s.length, 0) + t;
};

/** When somebody has words: [from, to]. Little creatures are quieter then, so that voices never run into each other. */
let words = [];
const hush = (start, dur) => (words.some(([from, to]) => start < to && start + dur > from) ? 0.3 : 1);

// ---------- the mixing desk ----------
const dry = [new Float32Array(N), new Float32Array(N)];
const wet = [new Float32Array(N), new Float32Array(N)];
/** Adds one moment of sound: `pan` from -1 (left) to 1 (right), `hall` = how much goes to the reverb. */
const put = (i, v, pan, hall) => {
  if (i < 0 || i >= N) return;
  const l = v * Math.cos(((pan + 1) * Math.PI) / 4);
  const r = v * Math.sin(((pan + 1) * Math.PI) / 4);
  dry[0][i] += l;
  dry[1][i] += r;
  wet[0][i] += l * hall;
  wet[1][i] += r * hall;
};

// The same noise on every run, so the same film comes out.
let seed = 20240607;
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => random() * 2 - 1;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));

const STEP = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
/** "F#4" → Hz */
const hz = (name) => {
  if (typeof name === 'number') return name;
  const [, note, sign, octave] = /^([A-G])(#|b)?(\d)$/.exec(name);
  return 440 * 2 ** ((STEP[note] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + (Number(octave) - 4) * 12) / 12);
};

/** A filter that can move while it runs: gives the low part and the middle part of a sound. */
const filter = (q = 0.7) => {
  let a = 0;
  let b = 0;
  let g = 0;
  let last = -1;
  const k = 1 / q;
  const out = { low: 0, band: 0 };
  return (x, cutoff) => {
    if (cutoff !== last) {
      g = Math.tan(Math.PI * Math.min(0.45, cutoff / RATE));
      last = cutoff;
    }
    const v1 = (a + g * (x - b)) / (1 + g * (g + k));
    const v2 = b + g * v1;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    out.low = v2;
    out.band = v1 * k;
    return out;
  };
};

/** One bright wave without the harsh edges computers give it. */
const saw = (phase = random()) => {
  let p = phase;
  return (f) => {
    const d = f / RATE;
    p += d;
    if (p >= 1) p -= 1;
    let v = 2 * p - 1;
    if (p < d) v -= -((p / d - 1) ** 2);
    else if (p > 1 - d) v -= ((p - 1) / d + 1) ** 2;
    return v;
  };
};

/** Swells in over `a` seconds, holds, and fades over `r` seconds after `dur`. */
const shape = (t, dur, a, r) => smooth(t / a) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / r) ** 2);
const each = (start, length, fn) => {
  const from = Math.round(start * RATE);
  const n = Math.round(length * RATE);
  for (let i = 0; i < n; i++) fn(from + i, i / RATE, i);
};

// ---------- instruments ----------
/** A group of violins, violas, cellos or basses. */
function strings(note, start, dur, vol, o = {}) {
  const { a = 0.14, r = 0.35, cut = 2600, tremolo = 0, pan = 0, hall = 0.55, grow = 0 } = o;
  const f = hz(note);
  const players = Array.from({ length: 6 }, (_, i) => ({
    wave: saw(),
    off: 2 ** ((((i - 2.5) / 2.5) * 9 + noise() * 3) / 1200),
    side: i % 2,
    speed: 5 + random() * 0.9,
    phase: random() * TAU,
  }));
  const filters = [filter(0.8), filter(0.8)];
  each(start, dur + r, (at, t) => {
    const env = shape(t, dur, a, r) * (1 + grow * clamp(t / dur));
    const shake = tremolo ? 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * tremolo * t)) : 1;
    const deep = 0.0035 * smooth((t - 0.2) / 0.5);
    const sum = [0, 0];
    for (const p of players) sum[p.side] += p.wave(f * p.off * (1 + deep * Math.sin(TAU * p.speed * t + p.phase)));
    const c = cut * (0.55 + 0.45 * env);
    put(at, filters[0](sum[0], c).low * env * shake * vol * 0.2, Math.max(-1, pan - 0.5), hall);
    put(at, filters[1](sum[1], c).low * env * shake * vol * 0.2, Math.min(1, pan + 0.5), hall);
  });
}

/** Horns and trombones: they get brighter as they get louder. */
function brass(note, start, dur, vol, o = {}) {
  const { a = 0.05, r = 0.2, cut = 1900, pan = 0.1, hall = 0.45, fall = 0 } = o;
  const f = hz(note);
  const waves = [saw(), saw(), saw()];
  const tone = filter(0.9);
  const body = filter(1.4);
  each(start, dur + r, (at, t) => {
    const env = shape(t, dur, a, r) * (1 + 0.25 * Math.exp(-((t / 0.09 - 1) ** 2)));
    const bend =
      1 -
      0.018 * Math.exp(-t / 0.03) -
      fall * smooth(t / (dur + r)) +
      0.003 * smooth((t - 0.3) / 0.4) * Math.sin(TAU * 5.2 * t);
    const x = waves[0](f * bend) + waves[1](f * bend * 1.0035) + waves[2](f * bend * 0.9968);
    const v = tone(x, 180 + cut * env ** 1.4).low;
    put(at, (v + 0.5 * body(v, 480).band) * env * vol * 0.26, pan, hall);
  });
}

/** A choir singing "ah", or "oo" when `dark` is 1. */
function choir(note, start, dur, vol, o = {}) {
  const { a = 0.35, r = 0.6, dark = 0, pan = 0, hall = 0.8 } = o;
  const f = hz(note);
  const people = Array.from({ length: 6 }, (_, i) => ({
    wave: saw(),
    off: 2 ** ((noise() * 11) / 1200),
    side: i % 2,
    speed: 4.6 + random() * 1.3,
    phase: random() * TAU,
  }));
  const mouth = [
    [700 - 340 * dark, 6, 1],
    [1150 - 350 * dark, 8, 0.6 - 0.3 * dark],
    [2700, 9, 0.22 - 0.16 * dark],
  ];
  const filters = [0, 1].map(() => mouth.map(([, q]) => filter(q)));
  each(start, dur + r, (at, t) => {
    const env = shape(t, dur, a, r);
    const sum = [0, 0];
    for (const p of people)
      sum[p.side] += p.wave(f * p.off * (1 + 0.006 * Math.sin(TAU * p.speed * t + p.phase))) + noise() * 0.05;
    for (const s of [0, 1]) {
      let v = 0;
      mouth.forEach(([c, , loud], k) => (v += filters[s][k](sum[s], c).band * loud));
      put(at, v * env * vol * 0.42, pan + (s ? 0.55 : -0.55), hall);
    }
  });
}

function flute(note, start, dur, vol, o = {}) {
  const { a = 0.05, r = 0.12, pan = -0.2, hall = 0.5, fall = 0 } = o;
  const f = hz(note);
  const air = filter(5);
  let p = 0;
  each(start, dur + r, (at, t) => {
    const env = shape(t, dur, a, r);
    p +=
      (TAU * f * (1 + 0.005 * smooth((t - 0.15) / 0.2) * Math.sin(TAU * 5.4 * t) - fall * smooth(t / (dur + r)))) /
      RATE;
    const v = Math.sin(p) + 0.28 * Math.sin(2 * p) + 0.1 * Math.sin(3 * p) + air(noise(), f * 2).band * 0.25;
    put(at, v * env * vol * 0.3, pan, hall);
  });
}

/** A plucked string: harp, or pizzicato when `short` is small. */
function pluck(note, start, vol, o = {}) {
  const { pan = 0, hall = 0.4, ring = 2.2, soft = 0.45 } = o;
  const f = hz(note);
  const size = RATE / f - 0.5;
  const line = new Float32Array(Math.floor(size) + 1);
  let low = 0;
  for (let i = 0; i < line.length; i++) line[i] = low += (noise() - low) * (1 - soft);
  const keep = 0.001 ** (1 / (f * ring));
  const part = size - Math.floor(size);
  let i = 0;
  let before = 0;
  each(start, Math.min(ring * 1.1, 3), (at) => {
    const now = line[i];
    const next = line[(i + 1) % line.length];
    const v = now * part + next * (1 - part);
    line[i] = (v * 0.5 + before * 0.5) * keep;
    before = v;
    i = (i + 1) % line.length;
    put(at, v * vol * 0.9, pan, hall);
  });
}

/** Things you strike: [how high above the note, how loud, how long it rings]. */
const STRUCK = {
  celesta: {
    parts: [
      [1, 1, 1],
      [3, 0.18, 0.5],
      [4.02, 0.32, 0.35],
      [8.1, 0.06, 0.15],
    ],
    ring: 1.3,
  },
  glock: {
    parts: [
      [1, 1, 1],
      [2.76, 0.4, 0.5],
      [5.4, 0.2, 0.3],
      [8.93, 0.08, 0.2],
    ],
    ring: 1.6,
  },
  marimba: {
    parts: [
      [1, 1, 1],
      [3.93, 0.3, 0.28],
      [9.6, 0.08, 0.12],
    ],
    ring: 0.42,
  },
  chime: {
    parts: [
      [0.5, 0.35, 1.2],
      [1, 1, 1],
      [1.19, 0.5, 0.8],
      [1.56, 0.4, 0.7],
      [2, 0.5, 0.6],
      [2.66, 0.3, 0.4],
      [4.1, 0.14, 0.25],
    ],
    ring: 3.2,
  },
};
function strike(kind, note, start, vol, o = {}) {
  const { pan = 0, hall = 0.45 } = o;
  const f = hz(note);
  const { parts, ring } = STRUCK[kind];
  each(start, ring * 1.6, (at, t) => {
    let v = 0;
    for (const [up, loud, long] of parts)
      if (f * up < 17000) v += Math.sin(TAU * f * up * t) * loud * Math.exp((-4.6 * t) / (ring * long));
    put(at, v * Math.min(1, t / 0.002) * vol * 0.32, pan, hall);
  });
}

// ---------- drums ----------
/** A big skin drum. */
function drum(start, vol, o = {}) {
  const { f = 62, ring = 0.6, pan = 0, hall = 0.35, click = 0.5 } = o;
  const tap = filter(0.8);
  let p = 0;
  each(start, ring * 2, (at, t) => {
    p += (TAU * f * (1 + 1.3 * Math.exp(-t / 0.028))) / RATE;
    const v =
      Math.sin(p) * Math.exp((-4.6 * t) / ring) + 0.35 * Math.sin(p * 1.59) * Math.exp((-4.6 * t) / (ring * 0.45));
    put(
      at,
      (v + tap(noise(), 1400).low * click * Math.exp(-t / 0.02)) * Math.min(1, t / 0.001) * vol * 0.85,
      pan,
      hall,
    );
  });
}
/** A drum roll that gets louder. */
function roll(start, end, vol, f = 73) {
  for (let t = start, i = 0; t < end; t += 0.062, i++) {
    const k = (t - start) / (end - start);
    drum(t, vol * (0.12 + 0.88 * k ** 1.8), { f, ring: 0.45, pan: i % 2 ? 0.18 : -0.18, click: 0.25 });
  }
}
function shaker(start, vol, pan = 0.3) {
  const f = filter(1.2);
  each(start, 0.07, (at, t) => put(at, f(noise(), 7600).band * Math.exp(-t / 0.018) * vol * 0.4, pan, 0.15));
}
function cymbal(start, vol, ring = 2.4) {
  const f = [filter(0.7), filter(0.7)];
  const metal = Array.from({ length: 14 }, () => [2300 + random() * 9000, random() * TAU]);
  each(start, ring * 1.3, (at, t) => {
    const env = Math.min(1, t / 0.002) * (0.6 * Math.exp(-t / 0.09) + 0.4 * Math.exp((-4.6 * t) / ring));
    let m = 0;
    for (const [h, p] of metal) m += Math.sin(TAU * h * t + p);
    for (const s of [0, 1]) {
      const x = noise();
      put(at, (x - f[s](x, 3600).low + m * 0.05) * env * vol * 0.4, s ? 0.7 : -0.7, 0.3);
    }
  });
}

// ---------- weather, magic and creatures ----------
/** Air rushing past, from one side to the other. */
function whoosh(start, dur, vol, o = {}) {
  const { from = 400, to = 1800, left = -0.7, right = 0.7, peak = 0.55, q = 1.6, hall = 0.3 } = o;
  const f = filter(q);
  each(start, dur, (at, t) => {
    const x = t / dur;
    const env = x < peak ? smooth(x / peak) ** 1.5 : smooth((1 - x) / (1 - peak));
    put(at, f(noise(), from * (to / from) ** x).band * env * vol, left + (right - left) * x, hall);
  });
}
/** A sound that grows and stops right on `end`. */
function riser(start, end, vol, o = {}) {
  const { from = 300, to = 5200 } = o;
  const f = [filter(1.1), filter(1.1)];
  each(start, end - start, (at, t) => {
    const x = t / (end - start);
    for (const s of [0, 1])
      put(at, f[s](noise(), from * (to / from) ** x).band * x ** 2.6 * vol * 0.7, s ? 0.6 : -0.6, 0.35);
  });
}
/** Wind or deep fog, for as long as needed. `loud` tells how strong it is at each moment (0 to 1). */
function wind(start, end, vol, cutoff, loud, q = 1.3) {
  const f = [filter(q), filter(q)];
  each(start, end - start, (at, t) => {
    const x = t / (end - start);
    const edge = Math.min(1, t / 0.3, (end - start - t) / 0.3);
    for (const s of [0, 1]) {
      const c = cutoff * (1 + 0.35 * Math.sin(t * 0.9 + s * 1.7) + 0.2 * Math.sin(t * 2.3 + s));
      put(at, f[s](noise(), c).band * edge * loud(x) * vol, s ? 0.75 : -0.75, 0.25);
    }
  });
}
function thunder(start, vol, dur = 2.6) {
  const f = [filter(0.7), filter(0.7)];
  const crack = filter(0.8);
  let lump = 1;
  let goal = 1;
  each(start, dur, (at, t, i) => {
    if (i % 2600 === 0) goal = 0.35 + random() * 0.9;
    lump += (goal - lump) * 0.0006;
    const env = Math.min(1, t / 0.012) * Math.exp((-3.6 * t) / dur) * lump;
    const snap = t < 0.4 ? crack(noise(), 2600).band * Math.exp(-t / 0.05) * (random() < 0.5 ? 1 : 0.3) : 0;
    for (const s of [0, 1])
      put(at, (f[s](noise(), 95 + 420 * Math.exp(-t / 0.25)).low * 3.4 * env + snap * 0.5) * vol, s ? 0.5 : -0.5, 0.4);
  });
}
/** Something huge lands. */
function boom(start, vol) {
  let p = 0;
  each(start, 2.6, (at, t) => {
    p += (TAU * (32 + 70 * Math.exp(-t / 0.07))) / RATE;
    put(at, Math.tanh(1.8 * Math.sin(p)) * Math.exp(-t / 0.62) * Math.min(1, t / 0.002) * vol, 0, 0.12);
  });
  thunder(start, vol * 0.75, 2.2);
  drum(start, vol * 0.9, { f: 48, ring: 1.1, click: 1 });
}
/** Stones and sparkles: many tiny sounds after each other. */
function sprinkle(start, dur, count, vol, notes, kind = 'glock') {
  for (let i = 0; i < count; i++) {
    const at = start + dur * (i / count) + random() * 0.03;
    strike(
      kind,
      notes[Math.floor(random() * notes.length)],
      at,
      vol * (0.4 + 0.6 * random()) * (1 - (0.6 * i) / count),
      { pan: noise() * 0.8, hall: 0.6 },
    );
  }
}
/** A little creature's voice: no words, only a sound that goes up or down. */
function voice(start, from, to, dur, vol, o = {}) {
  const { pan = 0, open = 900, bump = 0 } = o;
  const wave = saw(0);
  const m = [filter(4), filter(6)];
  const loud = vol * hush(start, dur);
  each(start, dur, (at, t) => {
    const x = t / dur;
    const f = from * (to / from) ** smooth(x) * (1 + bump * Math.sin(Math.PI * x) + 0.012 * Math.sin(TAU * 9 * t));
    const s = wave(f);
    const env = Math.min(1, t / 0.015, (dur - t) / 0.04);
    put(
      at,
      (m[0](s, open * (0.7 + 0.5 * Math.sin(Math.PI * x))).band + 0.4 * m[1](s, 2500).band) * env * loud * 0.55,
      pan,
      0.25,
    );
  });
}
/** A whistle that slides from one note to another: up when someone flies off, down when someone drops. */
function slide(start, from, to, dur, vol, o = {}) {
  const { pan = 0, shake = 0 } = o;
  const [f0, f1] = [hz(from), hz(to)];
  let p = 0;
  each(start, dur, (at, t) => {
    const x = t / dur;
    p += (TAU * f0 * (f1 / f0) ** x * (1 + shake * Math.sin(TAU * 11 * t))) / RATE;
    const env = Math.min(1, t / 0.02, (dur - t) / 0.03);
    put(at, (Math.sin(p) + 0.18 * Math.sin(2 * p) + noise() * 0.02) * env * vol, pan, 0.3);
  });
}
/** Something soft and springy lands. */
function boing(start, vol, o = {}) {
  const { f = 150, pan = 0, dur = 0.42 } = o;
  let p = 0;
  each(start, dur, (at, t) => {
    const bend = 1 + 0.55 * Math.exp(-t / 0.05) + 0.16 * Math.sin(TAU * 13 * t) * Math.exp(-t / 0.2);
    p += (TAU * f * bend) / RATE;
    const v = Math.sin(p + 1.6 * Math.exp(-t / 0.12) * Math.sin(2 * p));
    put(at, v * Math.min(1, t / 0.004, (dur - t) / 0.03) * Math.exp(-t / 0.13) * vol, pan, 0.2);
  });
  drum(start, vol * 0.5, { f: f * 0.6, ring: 0.14, click: 0.3, pan });
}
/** A soft shoe on grass: a small, low thud and a brush of the grass. `f` is how big the foot is. */
function footstep(start, vol, o = {}) {
  const { f = 100, pan = 0, grass = 1 } = o;
  const blades = filter(0.8);
  let p = 0;
  each(start - 0.004, 0.2, (at, t) => {
    p += (TAU * f * (1 + 0.7 * Math.exp(-t / 0.014))) / RATE;
    const thud = Math.sin(p) * smooth(t / 0.005) * Math.exp(-t / 0.034);
    // The heel, and then the rest of the foot
    const brush =
      smooth(t / 0.008) * Math.exp(-t / 0.022) + 0.5 * smooth((t - 0.03) / 0.02) * Math.exp(-(t - 0.03) / 0.03);
    put(at, (thud + blades(noise(), 2100 - 5000 * t).band * brush * 0.5 * grass) * vol, pan, 0.1);
  });
}
/** Everybody's own feet: Mo has shoes, Splash is wet and light, and Tally is made of wood. */
const FEET = {
  mo: { f: 92, vol: 1, grass: 1, pan: 0 },
  splash: { f: 175, vol: 0.5, grass: 1.5, pan: 0.35 },
  tally: { f: 235, vol: 0.5, grass: 0.5, pan: 0.2 },
};
/** The steps of a shot, exactly when the feet come down in the picture. No two sound quite the same. */
function footsteps(shot, vol) {
  for (const [t, who, side] of FOOTSTEPS[shot]) {
    const { f, grass, pan, vol: own } = FEET[who];
    footstep(when(shot, t), vol * own * (0.85 + 0.3 * random()), {
      f: f * (side ? 1.07 : 0.96) * (0.97 + 0.06 * random()),
      grass: grass * (0.8 + 0.4 * random()),
      pan: pan + (side ? 0.1 : -0.1),
    });
  }
}
/** The Brain Fog: a voice as deep as thunder. */
function growl(start, dur, vol, o = {}) {
  const { from = 58, to = 44, mouth = [260, 620, 300] } = o;
  const waves = [saw(), saw(), saw()];
  const m = [filter(3), filter(4), filter(0.8)];
  const loud = vol * hush(start, dur);
  let rough = 0;
  each(start, dur, (at, t) => {
    const x = t / dur;
    rough += (noise() - rough) * 0.012;
    const f = from * (to / from) ** x * (1 + rough * 0.9);
    const s = waves[0](f) + waves[1](f * 1.5) * 0.6 + waves[2](f * 2.02) * 0.6 + noise() * 0.35;
    const open =
      x < 0.4
        ? mouth[0] + (mouth[1] - mouth[0]) * smooth(x / 0.4)
        : mouth[1] + (mouth[2] - mouth[1]) * smooth((x - 0.4) / 0.6);
    const env = Math.min(1, t / 0.08) * smooth((1 - x) / 0.35) * (0.75 + 0.25 * Math.sin(TAU * 23 * t));
    const v = m[0](s, open).band + 0.7 * m[1](s, open * 2.3).band + 0.5 * m[2](s, 130).low;
    put(at, Math.tanh(v * 1.5) * env * loud * 0.75, 0, 0.35);
  });
}

// ---------- the tune ----------
/** Thinkle's tune: [note, beats]. */
const TUNE = [
  [
    ['D5', 1.5],
    ['A4', 0.5],
    ['E5', 1],
    ['F#5', 1],
  ],
  [
    ['G5', 1.5],
    ['F#5', 0.5],
    ['E5', 1],
    ['B4', 1],
  ],
  [
    ['D5', 1.5],
    ['E5', 0.5],
    ['F#5', 1],
    ['A5', 1],
  ],
  [['E5', 4]],
];
/** Plays bars of the tune with any instrument; gives back when it ends. */
const tune = (bars, start, beat, play, octave = 0) => {
  let t = start;
  for (const [note, beats] of bars.flatMap((b) => TUNE[b])) {
    play(hz(note) * 2 ** octave, t, beats * beat);
    t += beats * beat;
  }
  return t;
};
const chord = (notes, play) => notes.forEach(play);

/** Puts every note and every sound in its place. */
function compose() {
  // Then the storyteller and the characters say their lines themselves
  const talking = words.length > 0;

  // ---------- 1. High above the clouds ----------
  const s1 = when('1-world');
  /** The tune starts when Echo flies off, and comes home when the storyteller says "SHINES". */
  const t1 = s1 + 2.5;
  const shine = s1 + 9.65;
  const beat1 = (shine - t1) / 16;
  wind(s1, s1 + 11.3, 0.2, 520, (x) => 0.3 + 0.7 * Math.exp(-(((x - 0.28) / 0.13) ** 2)));
  // Pop! Echo is there, and looks at us from both sides…
  whoosh(s1 + 0.08, 0.32, 0.26, { from: 500, to: 2600, left: 0, right: 0, peak: 0.8 });
  boing(s1 + 0.36, 0.34, { f: 230 });
  strike('glock', 'D6', s1 + 0.38, 0.14, { hall: 0.6 });
  voice(s1 + 0.4, 820, 1240, 0.12, 0.16, { open: 1300 });
  [0.8, 1.45].forEach((t, i) => slide(s1 + t, i ? 'E6' : 'A5', i ? 'A5' : 'E6', 0.26, 0.04, { pan: i ? -0.3 : 0.3 }));
  for (let i = 19; i > 0; i--) shaker(t1 - (i * beat1) / 4, i % 2 ? 0.05 : 0.08);
  ['D4', 'E4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'D6'].forEach((n, i) =>
    pluck(n, t1 - 0.5 + i * 0.062, 0.16, { pan: -0.6 + i * 0.16 }),
  );
  ['D3', 'A3', 'E4'].forEach((n) => strings(n, s1 + 0.1, 2.4, 0.13, { a: 1.4, r: 0.3, cut: 1700, grow: 0.8 }));
  riser(t1 - 0.9, t1, 0.1);
  // …turns round once, and off it goes
  slide(s1 + 2.26, 'D5', 'D6', 0.26, 0.05);
  whoosh(t1 - 0.1, 0.9, 0.34, { from: 700, to: 3200, left: 0.4, right: -0.6, peak: 0.25 });
  // The tune, wide and warm, in the horns
  cymbal(t1, 0.24, 2.6);
  tune([0, 1, 2, 3], t1, beat1, (f, t, d) => brass(f, t, d * 0.97, 0.24, { a: 0.05, cut: 1500, pan: 0.15 }), -1);
  tune([0, 1, 2, 3], t1, beat1, (f, t, d) => strings(f, t, d, 0.2, { a: 0.06, r: 0.2, cut: 3600 }));
  [
    [
      ['D2', 'D3', 'A3', 'F#4'],
      ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'],
    ],
    [
      ['G2', 'D3', 'B3', 'E4'],
      ['G3', 'B3', 'D4', 'E4', 'G4', 'B4', 'D5', 'E5'],
    ],
    [
      ['B2', 'F#3', 'B3', 'D4'],
      ['B3', 'D4', 'F#4', 'A4', 'B4', 'D5', 'F#5', 'A5'],
    ],
    [
      ['A2', 'E3', 'A3', 'C#4'],
      ['A3', 'C#4', 'E4', 'A4', 'C#5', 'E5', 'A5', 'C#6'],
    ],
  ].forEach(([low, up], bar) => {
    const at = t1 + bar * 4 * beat1;
    chord(low, (n) => strings(n, at, 3.95 * beat1, 0.17, { a: 0.1, cut: 1900 }));
    up.forEach((n, k) => pluck(n, at + (k * beat1) / 2, 0.13, { pan: -0.5 + k * 0.14 }));
    drum(at, bar ? 0.34 : 0.45, { f: bar ? 98 : 73, ring: 0.8, click: 0.1 });
  });
  // Echo flies past us, and round the castle
  whoosh(s1 + 4.0, 1.2, 0.12, { from: 900, to: 2600, left: -0.7, right: 0.4, q: 2.4 });
  whoosh(s1 + 6.6, 1.3, 0.12, { from: 900, to: 2800, left: 0.6, right: -0.6, q: 2.4 });
  // The castle shines
  ['A3', 'E4', 'A4', 'C#5'].forEach((n) => choir(n, shine - 1.5, 1.45, 0.08, { a: 1.3, r: 0.12 }));
  cymbal(shine, 0.2, 2);
  strike('chime', 'D6', shine, 0.2, { hall: 0.8 });
  ['D2', 'D3', 'A3', 'D4', 'F#4', 'A4', 'D5'].forEach((n) =>
    strings(n, shine, 1.15, 0.15, { a: 0.04, r: 0.25, cut: 3000 }),
  );
  ['D3', 'A3', 'D4', 'F#4'].forEach((n) => brass(n, shine, 1.1, 0.15, { cut: 1900, r: 0.25 }));
  ['F#4', 'A4', 'D5'].forEach((n) => choir(n, shine, 1.1, 0.1, { a: 0.08, r: 0.3 }));
  sprinkle(shine, 1.2, 20, 0.14, ['D6', 'F#6', 'A6', 'E6', 'B6']);

  // ---------- 2. A tower of friends ----------
  const s2 = when('2-tower');
  // Three bars, and with the next beat Mo is on top
  const beat = 3.68 / 12;
  cymbal(s2, 0.12, 1.2);
  tune([0, 1, 2], s2, beat, (f, t, d) => flute(f, t, d * 0.8, 0.2, { a: 0.02 }), 1);
  tune([0, 1, 2], s2, beat, (f, t) => strike('marimba', f, t, 0.3, { pan: 0.25 }));
  tune([0, 1, 2], s2, beat, (f, t) => strike('glock', f, t, 0.07, { pan: 0.4 }), 1);
  const steps = [
    ['D3', 'A3', 'F#4'],
    ['G2', 'B3', 'E4'],
    ['B2', 'D4', 'F#4'],
  ];
  steps.forEach((c, bar) => {
    for (let b = 0; b < 4; b++) {
      const t = s2 + (bar * 4 + b) * beat;
      if (b % 2 === 0) pluck(b ? hz(c[0]) * 1.5 : c[0], t, 0.42, { ring: 0.5, hall: 0.3, soft: 0.6, pan: -0.25 });
      else c.slice(1).forEach((n) => pluck(n, t, 0.24, { ring: 0.35, hall: 0.3, pan: 0.2 }));
      shaker(t, b % 2 ? 0.22 : 0.1);
      shaker(t + beat / 2, 0.08);
    }
    drum(s2 + bar * 4 * beat, 0.26, { f: 82, ring: 0.3, click: 0.2 });
    c.forEach((n) => strings(n, s2 + bar * 4 * beat, 4 * beat, 0.075, { a: 0.08, r: 0.15, cut: 2200 }));
  });
  // One on top of another: every landing is a little higher
  [
    [0.7, 1.25, 'D4', 'A4', 130, -0.4],
    [1.85, 2.4, 'F4', 'C5', 165, 0.4],
    [2.88, 3.68, 'A4', 'F#5', 210, 0],
  ].forEach(([from, to, low, high, f, pan]) => {
    slide(s2 + from, low, high, to - from - 0.05, 0.06, { pan });
    boing(s2 + to, 0.36, { f, pan });
  });
  voice(s2 + 2.95, 430, 860, 0.42, 0.16, { open: 1000, bump: 0.15 });
  // Up there it is a long way down
  strings('A2', s2 + 3.72, 3.34, 0.14, { a: 0.5, r: 0.03, cut: 1200, grow: 1.2 });
  strike('glock', 'A6', s2 + 3.7, 0.08, { hall: 0.6 });
  // It sways from side to side, and a bit further every time
  [4.02, 4.69, 5.36, 6.03].forEach((t, i) =>
    slide(s2 + t, i % 2 ? 'E4' : 'G4', i % 2 ? 'A4' : 'D4', 0.64, 0.045 + i * 0.012, {
      shake: 0.025,
      pan: i % 2 ? 0.4 : -0.4,
    }),
  );
  // Tick, tock… and quicker and quicker
  let tick = 4.35;
  for (let i = 0; tick < 7; i++) {
    pluck(i % 2 ? 'A3' : 'D4', s2 + tick, 0.2 + i * 0.012, { ring: 0.2, hall: 0.25, pan: i % 2 ? 0.3 : -0.3 });
    strike('marimba', i % 2 ? 'A4' : 'D5', s2 + tick, 0.12 + i * 0.012, { pan: i % 2 ? 0.3 : -0.3 });
    tick += Math.max(0.1, 0.4 - i * 0.03);
  }
  strings('A4', s2 + 4.9, 2.18, 0.12, { a: 0.3, r: 0.03, cut: 3000, tremolo: 14, grow: 1.6 });
  strings('G#4', s2 + 5.6, 1.48, 0.1, { a: 0.3, r: 0.03, cut: 3000, tremolo: 15, grow: 1.6 });
  roll(s2 + 5.85, s2 + 7.09, 0.2, 90);
  // And down they come. Only Mo still runs in the air, and looks at us
  const fall = s2 + 7.1;
  ['A5', 'F#5', 'E5', 'D5', 'B4', 'A4', 'F#4', 'E4', 'D4', 'B3'].forEach((n, i) =>
    strike('marimba', n, fall + i * 0.048, 0.3, { pan: -0.3 + i * 0.09 }),
  );
  boing(fall + 0.45, 0.42, { f: 105, pan: 0.2 });
  boing(fall + 0.62, 0.42, { f: 125, pan: 0.5 });
  [0.12, 0.24, 0.36, 0.48].forEach((t) => strike('glock', 'B5', fall + t, 0.06, { hall: 0.2 }));
  slide(fall + 0.5, 'D6', 'D4', 0.48, 0.12, { shake: 0.01 });
  voice(fall + 0.55, 900, 420, 0.4, 0.14, { open: 1000 });
  boing(fall + 1, 0.55, { f: 88 });
  cymbal(fall + 1, 0.16, 0.9);
  // Echo sits down on top of it all, and everybody laughs
  boing(fall + 1.25, 0.2, { f: 250, pan: -0.1, dur: 0.3 });
  ['D3', 'A3', 'D4', 'F#4'].forEach((n) => pluck(n, fall + 1.0, 0.34, { ring: 0.5, hall: 0.3 }));
  ['G4', 'A4', 'B4', 'C#5', 'D5'].forEach((n, i) => strike('marimba', n, fall + 1.25 + i * 0.13, 0.3, { pan: 0.2 }));
  ['D3', 'F#4', 'A4', 'D5'].forEach((n) => pluck(n, fall + 1.77, 0.34, { ring: 0.4, hall: 0.4 }));
  strike('glock', 'D6', fall + 1.77, 0.14);
  [
    [1.22, 900, 0.5],
    [1.32, 820, 0.5],
    [1.42, 900, 0.5],
    [1.36, 640, -0.5],
    [1.48, 580, -0.5],
    [1.6, 640, -0.5],
    [1.55, 1100, 0.1],
    [1.66, 1000, 0.1],
  ].forEach(([t, f, pan]) => voice(fall + t, f, f * 0.86, 0.085, 0.085, { pan, open: 1100 }));

  // ---------- 3. The fog ----------
  const s3 = when('3-fog');
  const fright = s3 + 3.6;
  drum(s3 + 0.04, 0.5, { f: 44, ring: 1.3, click: 0, hall: 0.6 });
  wind(s3 - 0.4, s3 + 4.6, 0.32, 210, (x) => 0.25 + 0.75 * x, 0.9);
  wind(s3 + 0.3, s3 + 4.5, 0.16, 640, (x) => x ** 1.5, 3);
  strings('D2', s3 + 0.05, 3.5, 0.36, { a: 0.9, cut: 900, tremolo: 11, grow: 0.9, r: 0.05 });
  strings('A2', s3 + 0.6, 2.95, 0.22, { a: 0.9, cut: 1100, tremolo: 12, grow: 0.9, r: 0.05 });
  strings('Eb3', s3 + 1.6, 1.95, 0.22, { a: 0.8, cut: 1300, tremolo: 12.5, grow: 1.2, r: 0.05 });
  strings('Eb5', s3 + 2.3, 1.25, 0.08, { a: 0.7, cut: 3000, tremolo: 13.6, grow: 1.4, r: 0.05 });
  if (!talking) voice(s3 + 1.75, 520, 390, 0.32, 0.13, { open: 800 }); // "Hm?"
  // The tune forgets how to be happy
  [
    ['D4', 0.5],
    ['A3', 1.15],
    ['Eb4', 1.75],
    ['F4', 2.5],
  ].forEach(([n, t]) => brass(n, s3 + t, 0.45, 0.12, { cut: 900, pan: -0.3 }));
  thunder(s3 + 1.62, 0.22, 1.8);
  [1.7, 2.2, 2.7, 3.2].forEach((t, i) => drum(s3 + t, 0.28 + i * 0.06, { f: 52, ring: 0.3, click: 0.1 }));
  thunder(fright - 0.03, 0.55, 2.2);
  // Everybody jumps…
  ['D4', 'F4', 'G#4', 'B4', 'D5'].forEach((n) => strings(n, fright, 0.16, 0.24, { a: 0.008, r: 0.12, cut: 4200 }));
  drum(fright, 0.7, { f: 60, ring: 0.4, click: 0.8 });
  [
    [0.03, 900, 1500, -0.5],
    [0.08, 760, 1250, 0.5],
    [0.13, 640, 1050, 0],
    [0.2, 1100, 1700, -0.2],
  ].forEach(([t, a, b, pan]) => voice(fright + t, a, b, 0.2, 0.1, { pan, open: 1300 }));
  // …and runs, faster and faster, into the first beat of the chase
  footsteps('3-fog', 0.4);
  for (let i = 0; i < 9; i++)
    strike(
      'marimba',
      ['D5', 'C#5', 'D5', 'Eb5'][i % 4],
      when('4-chase', FIRST_HAND - 4 * BEAT) - ((9 - i) * BEAT) / 3,
      0.2 + i * 0.012,
      { pan: i % 2 ? 0.4 : -0.4 },
    );
  whoosh(s3 + 3.95, 0.7, 0.3, { from: 300, to: 1700, left: 0, right: 0, peak: 0.85 });

  // ---------- 4. Run! ----------
  const s4 = when('4-chase');
  // Every step of Mo is a beat, and on every fourth beat a hand of the fog comes down. The drums leave room for the feet
  const chase = [
    ['D5', 'C#5', 'D5', 'F5'],
    ['E5', 'Eb5', 'E5', 'G5'],
    ['F5', 'E5', 'F5', 'A5'],
    ['G#5', 'A5', 'Bb5', 'A5'],
    ['Bb5', 'A5', 'Bb5', 'D6'],
    ['C#6', 'A5', 'C#6', 'E6'],
  ];
  const under = ['D2', 'C2', 'Bb1', 'A1', 'G1', 'A1'];
  chase.forEach((notes, i) => {
    const at = s4 + FIRST_HAND + (i - 1) * 4 * BEAT;
    notes.forEach((n, k) => {
      const t = at + k * BEAT;
      strike('marimba', n, t, 0.34, { pan: 0.2 });
      strike('marimba', hz(n) / 2, t + BEAT / 2, 0.2, { pan: -0.2 });
      strings(n, t, BEAT * 0.55, 0.17, { a: 0.01, r: 0.05, cut: 3600, hall: 0.3 });
      flute(n, t, BEAT * 0.6, 0.1, { a: 0.012 });
      shaker(t, 0.14);
      shaker(t + BEAT / 2, 0.1);
      strings(k % 2 ? hz(under[i]) * 2 : under[i], t, BEAT * 0.6, 0.34, { a: 0.012, r: 0.06, cut: 1500, hall: 0.25 });
      if (k % 2 === 0) drum(t, 0.34, { f: 58, ring: 0.22, pan: -0.2, click: 0.15 });
    });
    [1, 1.5].forEach((k) =>
      brass(hz(under[i]) * 2 * k, at + BEAT * 2, BEAT * 0.9, 0.2, { a: 0.012, r: 0.05, cut: 1700, pan: -0.2 }),
    );
  });
  footsteps('4-chase', 0.5);
  wind(s4, s4 + 5.9, 0.24, 300, (x) => 0.7 + 0.3 * Math.sin(x * 14), 1);
  // Swoosh… bump! Missed again
  for (let i = 0; i < 6; i++) {
    const t = s4 + FIRST_HAND + i * 4 * BEAT;
    const side = i % 2 ? 0.7 : -0.7;
    whoosh(t - 0.4, 0.44, 0.42, { from: 1500, to: 300, left: side, right: 0, peak: 0.85, q: 1 });
    drum(t, 0.9, { f: 44, ring: 0.7, click: 0.6 });
    boing(t + 0.03, 0.28, { f: 80, dur: 0.3 });
    voice(t + 0.06, 900 + i * 70, 1350 + i * 70, 0.12, 0.09, { pan: -0.7 * side, open: 1300 });
  }
  thunder(s4 + 0.35, 0.35, 1.6);
  thunder(s4 + 3.1, 0.4, 1.6);
  // Mo runs right at us, and jumps
  slide(s4 + 5.22, 'D5', 'D6', 0.52, 0.09);
  voice(s4 + 5.24, 700, 1300, 0.5, 0.17, { open: 1200 });
  riser(s4 + 4.85, s4 + 5.82, 0.2, { to: 4200 });

  // ---------- 5. The Brain Fog ----------
  const s5 = when('5-muddle');
  const eyes = s5 + 4.9;
  const hit = s5 + 8.45;
  // Home! One after the other they land, stumble, and stand still
  drum(s5 + 0.1, 0.3, { f: 90, ring: 0.3 });
  [
    [0.05, 206, -0.1],
    [0.1, 140, 0.2],
    [0.17, 184, 0.5],
    [0.24, 128, -0.2],
    [0.32, 162, -0.5],
  ].forEach(([t, f, pan]) => boing(s5 + t, 0.2, { f, dur: 0.24, pan }));
  footsteps('5-muddle', 0.32);
  // Everybody is out of breath
  if (!talking)
    for (let i = 0; i < 9; i++)
      voice(s5 + 0.75 + i * 0.24, i % 2 ? 420 : 520, i % 2 ? 380 : 470, 0.09, 0.055, { pan: i % 2 ? 0.4 : -0.4 });
  tune([0, 1], s5 + 0.75, 0.44, (f, t, d) => flute(f, t, d * 0.8, 0.24, { a: 0.03 }));
  ['D3', 'A3', 'F#4'].forEach((n) => strings(n, s5 + 0.4, 2.05, 0.15, { a: 0.3, r: 0.3, cut: 1800 }));
  ['G2', 'D3', 'B3', 'E4'].forEach((n) => strings(n, s5 + 2.5, 1.7, 0.13, { a: 0.2, r: 0.4, cut: 1700 }));
  [2.89, 3.29].forEach((t, i) => boing(s5 + t, 0.15, { f: 170 + i * 20, dur: 0.24 }));
  // …but something behind them gets bigger and bigger
  wind(s5 + 0.9, s5 + 11.3, 0.3, 160, (x) => 0.35 + 0.65 * Math.min(1, x * 2.4), 0.9);
  strings('D1', s5 + 1.4, 3.47, 0.42, { a: 1.8, r: 0.03, cut: 700, grow: 1.5 });
  strings('Eb2', s5 + 2.7, 2.17, 0.26, { a: 1.3, r: 0.03, cut: 900, tremolo: 11, grow: 1.5 });
  thunder(s5 + 2.12, 0.4, 1.6);
  [2.9, 3.4, 3.85, 4.2, 4.5, 4.72].forEach((t, i) => drum(s5 + t, 0.24 + i * 0.08, { f: 46, ring: 0.4, click: 0 }));
  // Its eyes open
  thunder(eyes, 0.5, 2.4);
  cymbal(eyes, 0.34, 2);
  drum(eyes, 1, { f: 44, ring: 1.1, click: 1 });
  ['D2', 'A2', 'D3', 'F3', 'Ab3', 'D4'].forEach((n) => brass(n, eyes, 0.42, 0.22, { cut: 2600, a: 0.02, r: 0.4 }));
  ['D4', 'F4', 'Ab4', 'D5'].forEach((n) => choir(n, eyes + 0.02, 0.5, 0.13, { a: 0.06, r: 0.5 }));
  // It blinks. One after another they turn round, and jump
  strike('glock', 'D7', s5 + 5.32, 0.12);
  [
    [0, -0.6],
    [0.16, 0.6],
    [0.3, -0.1],
    [0.42, 0.2],
    [0.55, -0.4],
  ].forEach(([late, pan], i) => {
    pluck(['D4', 'Eb4', 'F4', 'F#4', 'G#4'][i], eyes + 0.25 + late, 0.34, { ring: 0.25, hall: 0.2, pan });
    voice(eyes + 0.52 + late, 820 + i * 110, 1250 + i * 110, 0.12, 0.075, { pan, open: 1300 });
  });
  // "No." "More." "Thinking!" The whole orchestra is afraid of its words
  [
    [5.35, 0.5, ['D2', 'A2']],
    [6.6, 0.6, ['Eb2', 'Bb2']],
    [7.85, 0.75, ['E2', 'B2', 'E3']],
  ].forEach(([t, vol, notes]) => {
    drum(s5 + t, vol, { f: 46, ring: 0.8, click: 0.2 });
    notes.forEach((n) => brass(n, s5 + t, 0.4, vol * 0.4, { a: 0.03, r: 0.35, cut: 1300 }));
    if (!talking) growl(s5 + t - 0.08, 0.9, 0.85);
  });
  strings('D1', s5 + 5.35, 3.05, 0.34, { a: 0.6, r: 0.05, cut: 620, tremolo: 9, grow: 1.4 });
  // Its fists go up… and come down
  roll(s5 + 6.65, s5 + 8.12, 0.45);
  ['D3', 'Eb3', 'E3', 'F3', 'F#3', 'G3', 'G#3', 'A3', 'Bb3'].forEach((n, i) =>
    [1, 2].forEach((k) =>
      strings(hz(n) * k, s5 + 6.65 + i * 0.16, 0.16, 0.16 + i * 0.02, { a: 0.01, r: 0.05, cut: 2600 }),
    ),
  );
  whoosh(hit - 0.36, 0.4, 0.55, { from: 1500, to: 220, left: 0, right: 0, peak: 0.85, q: 0.9 });
  boom(hit, 0.95);
  cymbal(hit, 0.5, 3);
  ['D1', 'D2', 'A2', 'D3'].forEach((n) => brass(n, hit, 0.35, 0.36, { a: 0.01, r: 0.7, cut: 2400 }));
  sprinkle(hit + 0.12, 0.9, 16, 0.1, [180, 240, 310, 420, 530], 'marimba');
  // …and everybody goes up like from a trampoline, and stays there
  boing(hit + 0.06, 0.5, { f: 120, dur: 0.6 });
  ['D4', 'F4', 'G4', 'A4', 'C5'].forEach((n, i) =>
    slide(hit + 0.1 + i * 0.05, n, hz(n) * 2.6, 0.75, 0.045, { pan: (i - 2) * 0.35 }),
  );
  ['D4', 'Ab4'].forEach((n, i) =>
    strings(n, hit + 0.6, 2.2, 0.07, { a: 0.8, r: 0.1, cut: 2400, tremolo: 12 + i * 1.3, grow: 1.2 }),
  );
  ['D3', 'F3', 'Ab3'].forEach((n) => choir(n, hit + 0.8, 2.0, 0.09, { dark: 1, a: 1, r: 0.15 }));
  // "ALL!" And the gray comes closer
  drum(s5 + 9.75, 0.6, { f: 46, ring: 0.9, click: 0.2 });
  ['D2', 'Ab2'].forEach((n) => brass(n, s5 + 9.75, 0.6, 0.22, { a: 0.03, r: 0.4, cut: 1200 }));
  strings('D1', s5 + 9.6, 1.7, 0.4, { a: 1, r: 0.05, cut: 700, grow: 1.2 });
  riser(s5 + 9.9, s5 + 11.32, 0.14, { from: 160, to: 2200 });

  // ---------- 6. The color goes out of everyone ----------
  const s6 = when('6-gray');
  wind(s6, s6 + 6.7, 0.24, 300, (x) => 0.5 + 0.5 * Math.sin(x * Math.PI), 1);
  drum(s6, 0.5, { f: 44, ring: 1, click: 0 });
  // For a moment nothing weighs anything
  ['D3', 'A3', 'D4', 'F4'].forEach((n) => strings(n, s6 + 0.05, 2.35, 0.15, { a: 0.3, r: 0.4, cut: 1700 }));
  ['Bb2', 'F3', 'D4', 'F4'].forEach((n) => strings(n, s6 + 2.4, 2.45, 0.15, { a: 0.2, r: 0.1, cut: 1500 }));
  ['F4', 'A4'].forEach((n) => choir(n, s6 + 0.05, 4.75, 0.09, { dark: 1, a: 0.4 }));
  // "One… by one… they FORGOT": one after another stops thinking
  [
    [1.5, 740, -0.3, 'D5'],
    [2.45, 640, 0.4, 'C5'],
    [3.77, 520, -0.6, 'A4'],
    [4.2, 470, 0.6, 'F4'],
  ].forEach(([t, f, pan, n]) => {
    voice(s6 + t, f, f * 0.42, 0.55, 0.13, { pan, open: 700 });
    slide(s6 + t, n, hz(n) * 0.5, 0.55, 0.05, { pan });
  });
  // Plop. Plop, plop. Plop. Plop.
  slide(s6 + 4.93, 'A5', 'A3', 0.44, 0.07);
  [
    [5.37, 88, -0.5, 'C3'],
    [5.42, 118, 0.4, 'A2'],
    [5.47, 104, 0.5, 'F3'],
    [5.57, 96, 0.1, 'D3'],
    [5.61, 132, -0.3, 'E3'],
  ].forEach(([t, f, pan, n], i) => {
    boing(s6 + t, i === 3 ? 0.4 : 0.32, { f, pan, dur: 0.35 });
    strike('marimba', n, s6 + t, 0.3);
    boing(s6 + t + 0.28, 0.1, { f: f * 1.2, pan, dur: 0.2 });
  });
  [
    [5.3, 0.75, ['A2', 'E3', 'C#4', 'E4']],
    [6.05, 0.6, ['D2', 'A2', 'D3', 'F4']],
  ].forEach(([t, d, c]) => c.forEach((n) => strings(n, s6 + t, d, 0.12, { a: 0.2, r: 0.35, cut: 1500 })));
  // "Hello?" says Mo, to one side. "Hello?"
  voice(s6 + 6.0, 480, 640, 0.22, 0.13, { open: 900, pan: -0.3 });
  voice(s6 + 6.34, 460, 600, 0.24, 0.13, { open: 900, pan: 0.3 });

  // ---------- 7. The castle breaks; four keys ----------
  const s7 = when('7-keys');
  // "GONE"
  const crash = s7 + 2.41;
  roll(s7 + 0.5, crash - 0.02, 0.5, 65);
  whoosh(s7 + 1.05, 1.36, 0.45, { from: 180, to: 1500, peak: 0.94, left: -0.8, right: 0.8 });
  ['D3', 'Ab3', 'D4', 'Ab4'].forEach((n) =>
    strings(n, s7, 2.39, 0.18, { a: 1.3, r: 0.04, cut: 2600, tremolo: 13, grow: 1.1 }),
  );
  // Its light goes down, and down
  ['A5', 'F5', 'D5', 'Ab4', 'F4'].forEach((n, i) => strike('celesta', n, s7 + 0.35 + i * 0.4, 0.12, { hall: 0.7 }));
  boom(crash, 0.95);
  cymbal(crash, 0.45, 2.4);
  ['D2', 'A2', 'D3', 'F3', 'A3'].forEach((n) => brass(n, crash, 0.7, 0.27, { a: 0.012, r: 0.6, cut: 2500 }));
  sprinkle(crash + 0.1, 1.2, 22, 0.13, [160, 210, 290, 370, 460, 610], 'marimba');
  // The keys rise, turning round and round
  ['Bb2', 'F3', 'D4'].forEach((n) => strings(n, crash + 0.5, 2.35, 0.17, { a: 0.5, cut: 1700 }));
  ['F4', 'Bb4', 'D5'].forEach((n) => choir(n, crash + 0.4, 2.35, 0.09, { a: 0.5 }));
  ['Bb4', 'D5', 'F5', 'A5', 'Bb5', 'D6', 'F6', 'A6'].forEach((n, i) =>
    strike('celesta', n, crash + 0.35 + i * 0.13, 0.11, { pan: Math.sin(i * 1.4) * 0.7, hall: 0.7 }),
  );
  for (let i = 0; i < 7; i++)
    strike('celesta', ['F6', 'D6', 'A6', 'Bb5'][i % 4], crash + 1.48 + i * 0.2, 0.07, {
      pan: Math.sin(i * 1.6) * 0.8,
      hall: 0.8,
    });
  // …and fly away: the first four notes of the tune, one for each key
  [
    ['D5', -0.9],
    ['A4', 0.9],
    ['E5', -0.5],
    ['F#5', 0],
  ].forEach(([n, pan], i) => {
    const t = s7 + 5.42 + i * 0.17;
    strike('chime', n, t, 0.3, { pan: pan * 0.5, hall: 0.8 });
    strike('glock', hz(n) * 2, t, 0.1, { pan: pan * 0.5, hall: 0.7 });
    whoosh(t, 0.75, 0.2, { from: 700, to: 3600, left: 0, right: pan, peak: 0.45, q: 2.2 });
  });
  ['A2', 'E3', 'C#4'].forEach((n) => strings(n, s7 + 5.3, 1.2, 0.15, { a: 0.2, r: 0.4, cut: 1500 }));
  // The Brain Fog laughs until it bounces
  [5.8, 6.04, 6.28, 6.53, 6.77].forEach((t, i) => {
    growl(s7 + t, 0.22, 0.6 - i * 0.08, { from: 76 - i * 4, to: 54 - i * 3, mouth: [320, 560, 300] });
    drum(s7 + t, 0.32 - i * 0.03, { f: 50, ring: 0.25, click: 0 });
  });

  // ---------- 8. Only Mo is awake ----------
  const s8 = when('8-mo');
  wind(s8 - 0.1, s8 + 8.9, 0.13, 260, (x) => 0.8 - 0.4 * x, 1.2);
  strings('D3', s8, 2.95, 0.12, { a: 0.8, cut: 900 });
  strings('A4', s8 + 0.2, 2.8, 0.06, { a: 1, cut: 2200 });
  // Up from behind Smudge. A look left, a look right… and on tiptoe
  slide(s8 + 0.28, 'D4', 'D5', 0.2, 0.09);
  boing(s8 + 0.46, 0.16, { f: 240, dur: 0.25 });
  strike('marimba', 'F4', s8 + 0.68, 0.26, { pan: -0.5 });
  strike('marimba', 'G#4', s8 + 1.06, 0.26, { pan: 0.5 });
  FOOTSTEPS['8-mo'].forEach(([t], i) => {
    const n = ['D3', 'F3', 'G#3', 'B3', 'D4', 'F4', 'G#4', 'B4'][i];
    pluck(n, s8 + t, 0.56, { ring: 0.2, hall: 0.25, pan: -0.4 + i * 0.05 });
    pluck(hz(n) * 2, s8 + t, 0.28, { ring: 0.15, hall: 0.25, pan: -0.4 + i * 0.05 });
  });
  footsteps('8-mo', 0.26);
  // An idea
  const t8 = s8 + 3.1;
  strike('chime', 'D6', t8, 0.2, { hall: 0.8 });
  sprinkle(t8 + 0.05, 1, 9, 0.08, ['A6', 'D7', 'E7', 'F#7']);
  tune([0], t8, 0.61, (f, t) => strike('celesta', f, t, 0.36, { hall: 0.7 }));
  tune([0], t8, 0.61, (f, t, d) => strings(f, t, d, 0.07, { cut: 2400 }), -1);
  ['D3', 'A3', 'F#4'].forEach((n) => strings(n, t8, 2.42, 0.13, { a: 0.8, cut: 1600, grow: 0.4 }));
  // "Fly, little light!"
  const fly = s8 + 5.55;
  slide(fly - 0.6, 'D5', 'G4', 0.48, 0.05);
  boing(fly + 0.02, 0.3, { f: 170 });
  if (!talking) {
    voice(fly - 0.05, 520, 780, 0.2, 0.15, { open: 1000 });
    voice(fly + 0.2, 780, 1040, 0.34, 0.16, { open: 1050, bump: 0.08 });
  }
  whoosh(fly + 0.1, 1.2, 0.3, { from: 420, to: 4200, left: 0, right: 0.3, peak: 0.6 });
  ['G4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6'].forEach((n, i) =>
    pluck(n, fly + 0.08 + i * 0.07, 0.15, { pan: -0.4 + i * 0.07, hall: 0.6 }),
  );
  ['G2', 'D3', 'B3', 'E4'].forEach((n) => strings(n, fly, 1.5, 0.14, { a: 0.15, r: 0.7, cut: 2000 }));
  sprinkle(fly + 0.8, 0.7, 8, 0.07, ['G6', 'B6', 'D7', 'E7']);
  // Mo hops for joy, gets sleepy, and falls over
  [6.37, 6.78, 7.2].forEach((t, i) => boing(s8 + t, 0.18, { f: 200 + i * 25, dur: 0.25 }));
  if (!talking) voice(s8 + 7.35, 520, 300, 0.42, 0.13, { open: 620 });
  slide(s8 + 7.74, 'A4', 'D3', 0.34, 0.09, { shake: 0.02 });
  boing(s8 + 8.07, 0.4, { f: 92 });
  strike('marimba', 'D3', s8 + 8.08, 0.36);
  growl(s8 + 8.3, 0.36, 0.16, { from: 92, to: 118, mouth: [260, 420, 300] });
  ['D3', 'F3', 'A3'].forEach((n) => strings(n, s8 + 7.7, 0.85, 0.12, { a: 0.25, r: 0.5, cut: 1100 }));

  // ---------- 9. The flight ----------
  const s9 = when('9-flight');
  const ride = [
    ['B1', 'B3', 'D4', 'F#4', 'B4'],
    ['G1', 'B3', 'D4', 'G4', 'B4'],
    ['D2', 'A3', 'D4', 'F#4', 'A4'],
    ['A1', 'A3', 'C#4', 'E4', 'A4'],
  ];
  cymbal(s9, 0.2, 1.4);
  ride.forEach((c, bar) => {
    const long = bar < 2 ? 1.25 : 1.4;
    const eighth = long / 6;
    const at = s9 + (bar < 2 ? bar * 1.25 : 2.5 + (bar - 2) * 1.4);
    const strong = 0.75 + bar * 0.1;
    [1, 3, 4, 2, 3, 4].forEach((n, i) => {
      strings(c[n], at + i * eighth, eighth * 0.62, 0.28 * strong, {
        a: 0.012,
        r: 0.07,
        cut: 3000,
        hall: 0.35,
        pan: -0.2,
      });
      strings(hz(c[n]) / 2, at + i * eighth, eighth * 0.62, 0.2 * strong, {
        a: 0.012,
        r: 0.07,
        cut: 1800,
        hall: 0.3,
        pan: 0.3,
      });
      shaker(at + i * eighth, i % 3 ? 0.12 : 0.24);
    });
    [0, 3, 4, 5].forEach((i) =>
      drum(at + i * eighth, (i ? 0.34 : 0.62) * strong, { f: i ? 78 : 55, ring: 0.4, pan: i % 2 ? 0.3 : -0.2 }),
    );
    strings(c[0], at, long, 0.36, { a: 0.03, r: 0.1, cut: 1100 });
    strings(hz(c[0]) * 2, at, long, 0.24, { a: 0.03, r: 0.1, cut: 1400 });
  });
  [
    ['B3', 0, 0.8],
    ['D4', 0.83, 0.4],
    ['G4', 1.25, 1.2],
  ].forEach(([n, t, d]) => brass(n, s9 + t, d, 0.24, { cut: 1900 }));
  thunder(s9 + 0.72, 0.32, 1.7);
  thunder(s9 + 1.82, 0.32, 1.7);
  // The hands of the fog: whoosh, whoosh… clap! And the light giggles
  whoosh(s9 + 0.45, 0.6, 0.5, { from: 350, to: 1300, left: 0.9, right: -0.9, q: 1.1 });
  whoosh(s9 + 1.1, 0.6, 0.5, { from: 350, to: 1500, left: -0.9, right: 0.9, q: 1.1 });
  whoosh(s9 + 1.82, 0.46, 0.45, { from: 400, to: 1800, left: 0, right: 0, peak: 0.88, q: 1.1 });
  drum(s9 + 2.26, 0.95, { f: 58, ring: 0.5, click: 1 });
  cymbal(s9 + 2.26, 0.16, 0.5);
  boing(s9 + 2.3, 0.34, { f: 100 });
  [0.86, 1.52, 2.42].forEach((t, i) =>
    ['A5', 'D6', 'F#6'].forEach((n, k) => strike('glock', n, s9 + t + k * 0.06, 0.13 + i * 0.02, { hall: 0.5 })),
  );
  wind(s9, s9 + 6.2, 0.16, 800, (x) => 1 - 0.7 * x);
  // Out of the fog and up to the stars
  const t9 = s9 + 2.5;
  cymbal(t9, 0.34, 2.4);
  tune([0, 1], t9, 0.35, (f, t, d) => brass(f, t, d * 0.95, 0.27, { cut: 2300, a: 0.03 }), -1);
  tune([0, 1], t9, 0.35, (f, t, d) => strings(f, t, d, 0.25, { a: 0.03, r: 0.12, cut: 4200 }));
  ['F#4', 'A4', 'D5'].forEach((n) => choir(n, t9, 1.35, 0.09, { a: 0.1 }));
  ['E4', 'A4', 'C#5'].forEach((n) => choir(n, t9 + 1.4, 1.9, 0.09, { a: 0.1, r: 1 }));
  ['A2', 'E3', 'A3', 'C#4', 'E5'].forEach((n) => strings(n, t9 + 2.75, 0.75, 0.16, { a: 0.1, r: 0.5, cut: 2600 }));
  // Round and round between the stars
  ['D5', 'F#5', 'A5', 'D6', 'E6', 'F#6', 'A6', 'F#6', 'E6', 'D6', 'E6', 'A6'].forEach((n, i) =>
    strike('celesta', n, t9 + 0.8 + i * 0.2, 0.13, { pan: Math.sin(i * 1.05) * 0.8, hall: 0.7 }),
  );

  // ---------- 10. And then it found you ----------
  const s10 = when('10-you');
  const boop = s10 + 3.05;
  const wide = [
    [0, 1.5, ['G2', 'D3', 'B3', 'D4']],
    [1.5, 1.5, ['E2', 'B2', 'G3', 'D4']],
    [3.15, 1.2, ['F#2', 'D3', 'A3', 'F#4']],
    [4.35, 1.3, ['G2', 'D3', 'B3', 'E4']],
    [5.65, 1.33, ['A2', 'E3', 'A3', 'C#4']],
  ];
  wide.forEach(([t, d, c], i) =>
    c.forEach((n) =>
      strings(n, s10 + t, d, 0.11 + i * 0.03, { a: 0.22, r: 0.3, cut: 1500 + i * 450, grow: i === 4 ? 1 : 0.1 }),
    ),
  );
  whoosh(s10 + 0.2, 1.2, 0.13, { from: 2400, to: 900, left: 0.9, right: 0.1, peak: 0.6, q: 2.4 });
  tune([0, 1], s10, 0.375, (f, t) => strike('celesta', f, t, 0.28, { hall: 0.75 }));
  tune([0, 1], s10, 0.375, (f, t, d) => flute(f, t, d * 0.95, 0.1, { hall: 0.7 }));
  // Catch me!
  [1.12, 1.62, 2.12].forEach((t, i) => {
    slide(s10 + t, 'D6', 'A6', 0.14, 0.035, { pan: [-0.7, 0, 0.7][i] });
    strike('glock', ['D6', 'E6', 'F#6'][i], s10 + t + 0.14, 0.08, { pan: [-0.7, 0, 0.7][i] });
  });
  // Boop
  strike('chime', 'A5', boop, 0.26, { hall: 0.8 });
  strike('glock', 'A6', boop, 0.16, { hall: 0.6 });
  boing(boop, 0.24, { f: 260, dur: 0.3 });
  if (!talking) voice(boop + 0.14, 480, 900, 0.36, 0.14, { open: 950, bump: 0.1 }); // "Wow!"
  sprinkle(boop, 1.2, 14, 0.07, ['D6', 'F#6', 'A6', 'E6', 'D7']);
  tune([2], s10 + 3.15, 0.3, (f, t, d) => strings(f, t, d, 0.2, { a: 0.06, r: 0.2, cut: 3400 }));
  tune([2], s10 + 3.15, 0.3, (f, t, d) => brass(f, t, d * 0.95, 0.16, { cut: 1500 }), -1);
  [3.6, 4.18].forEach((t) => drum(s10 + t, 0.3, { f: 95, ring: 0.2, click: 0.4 }));
  // Up they go, round and round…
  ['G4', 'B4', 'D5', 'E5', 'G5', 'B5', 'D6', 'E6', 'G6', 'B6'].forEach((n, i) =>
    pluck(n, s10 + 4.35 + i * 0.1, 0.17, { pan: Math.sin(i * 1.2) * 0.6, hall: 0.6 }),
  );
  slide(s10 + 4.3, 'D4', 'D5', 0.4, 0.05);
  [
    ['B4', 4.35, 0.63],
    ['D5', 5, 0.63],
    ['E5', 5.65, 1.32],
  ].forEach(([n, t, d]) => {
    strings(n, s10 + t, d, 0.21, { a: 0.08, r: 0.05, cut: 4000, grow: d > 1 ? 0.9 : 0.2 });
    brass(hz(n) / 2, s10 + t, d, 0.17, { a: 0.08, r: 0.05, cut: 2200 });
  });
  // …and away
  whoosh(s10 + 5.3, 1.5, 0.4, { from: 400, to: 3400, left: 0.1, right: -0.1, peak: 0.4 });
  ['A4', 'C#5', 'E5'].forEach((n) => choir(n, s10 + 5.3, 1.65, 0.13, { a: 0.9, r: 0.1 }));
  roll(s10 + 5.5, s10 + 6.97, 0.42, 55);
  riser(s10 + 5.2, s10 + 7, 0.24);

  // ---------- 11. Thinkle ----------
  const s11 = when('11-title');
  boom(s11, 0.5);
  cymbal(s11, 0.42, 3.4);
  ['D2', 'D3', 'A3', 'D4', 'F#4', 'A4'].forEach((n) => brass(n, s11, 1.7, 0.2, { cut: 2300, a: 0.02, r: 0.25 }));
  ['D2', 'A2', 'D3', 'F#4', 'A4', 'D5', 'F#5'].forEach((n) =>
    strings(n, s11, 1.8, 0.2, { a: 0.03, r: 0.2, cut: 3600 }),
  );
  ['F#4', 'A4', 'D5'].forEach((n) => choir(n, s11, 1.7, 0.14, { a: 0.06 }));
  // The letters land one by one, then the star
  ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5'].forEach((n, i) => {
    const t = s11 + 0.67 + i * 0.11;
    strike('marimba', n, t, 0.4, { pan: -0.6 + i * 0.2 });
    drum(t, 0.34, { f: 90 + i * 6, ring: 0.16, pan: -0.6 + i * 0.2, click: 0.8 });
  });
  whoosh(s11 + 0.9, 0.66, 0.16, { from: 1400, to: 4200, left: 0.9, right: -0.1, peak: 0.8, q: 2.4 });
  strike('chime', 'F#6', s11 + 1.56, 0.3, { hall: 0.8 });
  strike('glock', 'D7', s11 + 1.56, 0.16, { hall: 0.8 });
  // Play. Think. Discover.
  [
    [1.92, 0.24, ['G2', 'D3', 'G3', 'B3', 'D4'], 'G5'],
    [2.2, 0.24, ['A2', 'E3', 'A3', 'C#4', 'E4'], 'A5'],
    [2.48, 2.1, ['D2', 'A2', 'D3', 'A3', 'D4', 'F#4'], 'D6'],
  ].forEach(([t, d, c, top], i) => {
    const last = i === 2;
    c.forEach((n) => {
      brass(n, s11 + t, last ? 1.5 : d, 0.21, { cut: 2300, a: 0.02, r: last ? 1.3 : 0.1 });
      strings(n, s11 + t, d, 0.19, { a: 0.03, r: last ? 0.9 : 0.12, cut: 3000 });
      strings(hz(n) * 2, s11 + t, d, 0.1, { a: 0.03, r: last ? 0.9 : 0.12, cut: 3800 });
    });
    strings(top, s11 + t, d, 0.17, { a: 0.03, r: last ? 0.9 : 0.12, cut: 4600 });
    strike('glock', top, s11 + t, 0.16, { hall: 0.6 });
    drum(s11 + t, last ? 0.85 : 0.5, { f: last ? 55 : 73, ring: last ? 1.1 : 0.4 });
  });
  cymbal(s11 + 2.48, 0.38, 3);
  ['A4', 'D5', 'F#5'].forEach((n) => choir(n, s11 + 2.48, 1.6, 0.13, { a: 0.05, r: 1.2 }));
  ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D7'].forEach((n, i) =>
    pluck(n, s11 + 2.6 + i * 0.075, 0.17, { pan: -0.6 + i * 0.13, hall: 0.6 }),
  );
  sprinkle(s11 + 3.2, 1.6, 12, 0.06, ['D6', 'F#6', 'A6', 'D7', 'E7']);
  // The friends pop up, one for every word, and can't sit still
  [
    [1.92, 200, 0, 520],
    [2.2, 165, -0.6, 700],
    [2.2, 185, 0.6, 820],
    [2.48, 230, -0.35, 1100],
    [2.48, 150, 0.35, 620],
  ].forEach(([t, f, pan, high]) => {
    whoosh(s11 + t, 0.4, 0.12, { from: 500, to: 2000, left: pan, right: pan, peak: 0.4 });
    boing(s11 + t + 0.58, 0.26, { f, pan });
    voice(s11 + t + 0.62, high, high * 1.45, 0.16, 0.09, { pan, open: 1200 });
  });
}

// ---------- the hall ----------
/** A fast Fourier transform, in place. */
function fft(re, im, back = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = ((back ? 1 : -1) * TAU) / size;
    const cos = new Float64Array(half);
    const sin = new Float64Array(half);
    for (let k = 0; k < half; k++) {
      cos[k] = Math.cos(step * k);
      sin[k] = Math.sin(step * k);
    }
    for (let i = 0; i < n; i += size) {
      for (let k = 0; k < half; k++) {
        const a = i + k;
        const b = a + half;
        const x = re[b] * cos[k] - im[b] * sin[k];
        const y = re[b] * sin[k] + im[b] * cos[k];
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
}

/** Puts the sound in a large hall: high notes fade sooner than low ones. */
function inHall(sound) {
  const long = Math.round(3 * RATE);
  const size = 2 ** Math.ceil(Math.log2(N + long));
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  re.set(sound);
  const hr = new Float64Array(size);
  const hi = new Float64Array(size);
  const low = filter(0.7);
  const mid = filter(0.7);
  let power = 0;
  for (let i = 0; i < long; i++) {
    const t = i / RATE;
    const x = noise();
    const a = low(x, 500).low;
    const b = mid(x, 3200).low;
    const v =
      (a * Math.exp(-t / 0.42) + (b - a) * Math.exp(-t / 0.34) + (x - b) * 0.5 * Math.exp(-t / 0.13)) *
      smooth(t / 0.02);
    hr[i + Math.round(0.018 * RATE)] = v;
    power += v * v;
  }
  fft(re, im);
  fft(hr, hi);
  const scale = 1 / (size * Math.sqrt(power));
  for (let i = 0; i < size; i++) {
    const x = re[i] * hr[i] - im[i] * hi[i];
    im[i] = (re[i] * hi[i] + im[i] * hr[i]) * scale;
    re[i] = x * scale;
  }
  fft(re, im, true);
  return re;
}

/** How loud the film is as a whole: soft when it is calm, so that the big moments are really big. */
const VOLUME = [
  [when('1-world'), 0.85],
  [when('1-world', 2.35), 0.75],
  [when('1-world', 2.55), 0.8],
  [when('1-world', 9.5), 0.8],
  [when('1-world', 9.75), 0.95],
  [when('2-tower'), 1.25],
  [when('2-tower', 8.8), 1.35],
  [when('3-fog'), 0.65],
  [when('3-fog', 3.55), 0.95],
  [when('4-chase'), 1.0],
  [when('4-chase', 5.6), 1.1],
  [when('5-muddle', 0.05), 0.8],
  [when('5-muddle', 4.85), 0.8],
  [when('5-muddle', 4.91), 1.2],
  [when('5-muddle', 8.37), 0.9],
  [when('5-muddle', 8.44), 1.5],
  [when('5-muddle', 9.4), 1],
  [when('6-gray', 0.2), 0.72],
  [when('6-gray', 5.3), 0.9],
  [when('6-gray', 6.1), 0.75],
  [when('7-keys', 2.38), 0.95],
  [when('7-keys', 2.4), 1.5],
  [when('7-keys', 3.6), 0.9],
  [when('7-keys', 6.5), 0.95],
  [when('8-mo'), 0.95],
  [when('8-mo', 3), 0.8],
  [when('8-mo', 5.55), 0.85],
  [when('9-flight'), 0.95],
  [when('9-flight', 2.5), 1.2],
  [when('9-flight', 5.8), 1],
  [when('10-you', 0.2), 0.65],
  [when('10-you', 3), 0.8],
  [when('10-you', 6.9), 1.1],
  [when('11-title'), 1.35],
  [when('11-title', 2.4), 1.05],
  [when('11-title', 2.5), 1.35],
];
const volumeAt = (t) => {
  const i = VOLUME.findIndex(([at]) => at > t);
  if (i < 1) return VOLUME[i === 0 ? 0 : VOLUME.length - 1][1];
  const [t0, a] = VOLUME[i - 1];
  const [t1, b] = VOLUME[i];
  return a + (b - a) * smooth((t - t0) / (t1 - t0));
};

/** Puts everything together, holds back the loudest moments a little, and lets nothing crackle. */
function master() {
  const halls = [inHall(wet[0]), inHall(wet[1])];
  const out = [new Float32Array(N), new Float32Array(N)];
  let level = 0;
  let volume = 1;
  const edge = [
    [0, 0],
    [0, 0],
  ];
  for (let i = 0; i < N; i++) {
    if (i % 64 === 0) volume = volumeAt(i / RATE);
    const x = [0, 1].map((c) => {
      const v = (dry[c][i] + halls[c][i] * 0.9) * volume;
      // Leaves out what is too deep to hear
      const y = v - edge[c][0] + 0.9965 * edge[c][1];
      edge[c] = [v, y];
      return y;
    });
    const now = Math.max(Math.abs(x[0]), Math.abs(x[1]));
    level += (now - level) * (now > level ? 0.004 : 0.00006);
    const gain = level > 0.4 ? (0.4 / level) ** 0.45 : 1;
    const t = i / RATE;
    const fade = Math.min(1, t / 0.05) * smooth((LENGTH - t) / 1.4);
    for (const c of [0, 1]) out[c][i] = Math.tanh(x[c] * gain) * 0.9 * fade;
  }
  return out;
}

/**
 * The music and the sounds of the whole film, as [left, right]. Works once in each run. `talking`: when somebody speaks
 * over it, as [from, to] in seconds.
 */
export function score({ talking = [] } = {}) {
  words = talking;
  compose();
  return master();
}

export const SAMPLES_PER_SECOND = RATE;

/** Writes [left, right] to a wave file. */
export function writeWave(file, [l, r]) {
  const data = Buffer.alloc(44 + N * 4);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + N * 4, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    data.writeInt16LE(Math.round(l[i] * 32767), 44 + i * 4);
    data.writeInt16LE(Math.round(r[i] * 32767), 46 + i * 4);
  }
  writeFileSync(file, data);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const file = process.argv[2] ?? 'opening.wav';
  writeWave(file, score());
  console.log(`${file}: ${LENGTH.toFixed(1)} seconds`);
}
