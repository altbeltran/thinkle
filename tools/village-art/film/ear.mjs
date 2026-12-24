/**
 * Listens to a recording: how loud it is, where its pauses are, and whether something is said twice.
 *
 * The voice sometimes says a word twice that is written once: “Welcome… welcome…”. Nobody sees that in a list of
 * recordings. So this compares all parts of a line between its pauses, and finds two that sound the same.
 */
import { SAMPLES_PER_SECOND as RATE } from './score.mjs';

/** A hundredth of a second. */
export const PART = Math.round(RATE / 100);

/** How loud each hundredth of a second is. */
export const loudness = (x) =>
  Array.from({ length: Math.ceil(x.length / PART) }, (_, i) => {
    let sum = 0;
    const part = x.subarray(i * PART, (i + 1) * PART);
    for (const v of part) sum += v * v;
    return Math.sqrt(sum / part.length);
  });

/** The parts of a line between its pauses: [from, to] in hundredths of a second. */
function partsOf(x) {
  const loud = loudness(x);
  const quiet = Math.max(...loud) * 0.045;
  const parts = [];
  loud.forEach((v, i) => {
    if (v <= quiet) return;
    const last = parts.at(-1);
    if (last && i - last[1] < 11) last[1] = i + 1;
    else parts.push([i, i + 1]);
  });
  return parts.filter(([from, to]) => to - from >= 12);
}

/** Bands from low to high, each measured at a few tones, in looks of 23 thousandths of a second. */
const BANDS = 24;
const EACH = 4;
const LOOK = 1024;
const TONES = Array.from({ length: BANDS * EACH }, (_, n) => {
  const hz = 110 * (7400 / 110) ** (n / (BANDS * EACH - 1));
  const table = (wave) =>
    Float64Array.from(
      { length: LOOK },
      (_, i) => (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / LOOK)) * wave((2 * Math.PI * hz * i) / RATE),
    );
  return [table(Math.cos), table(Math.sin)];
});
const average = (all) => all.reduce((sum, v) => sum + v, 0) / all.length;

/** Which bands are strong, a hundred times a second, as 13 numbers. How loud it is doesn't count. */
function shapesOf(x) {
  const looks = [];
  for (let from = 0; from + LOOK <= x.length; from += PART) {
    const power = TONES.map(([cos, sin]) => {
      let a = 0;
      let b = 0;
      for (let i = 0; i < LOOK; i++) {
        a += x[from + i] * cos[i];
        b += x[from + i] * sin[i];
      }
      return a * a + b * b;
    });
    const bands = Array.from({ length: BANDS }, (_, n) =>
      Math.log(average(power.slice(n * EACH, (n + 1) * EACH)) + 1e-5),
    );
    looks.push(
      Array.from({ length: 13 }, (_, k) =>
        bands.reduce((sum, v, n) => sum + v * Math.cos((Math.PI * (k + 1) * (n + 0.5)) / BANDS), 0),
      ),
    );
  }
  // What is always there, like the color of the voice, says nothing about the words
  const even = looks[0].map((_, k) => {
    const mean = average(looks.map((l) => l[k]));
    const spread = Math.sqrt(average(looks.map((l) => (l[k] - mean) ** 2))) + 1e-6;
    return (v) => (v - mean) / spread;
  });
  return looks.map((l) => l.map((v, k) => even[k](v)));
}

/** How different two sounds are, also when one is a bit slower than the other. 0 is the same. */
function difference(a, b) {
  let row = [0, ...b.map(() => Infinity)];
  for (const p of a) {
    const next = [Infinity];
    b.forEach((q, j) => {
      const far = Math.sqrt(average(p.map((v, k) => (v - q[k]) ** 2)));
      next.push(far + Math.min(row[j], row[j + 1], next[j]));
    });
    row = next;
  }
  return row.at(-1) / (a.length + b.length);
}

/** Below this, two parts are the same words. Measured: the same words 0.33 to 0.54, other words from 0.64. */
const SAME = 0.59;

/** When something is said twice: the two moments, in seconds. Otherwise null. */
export function saidTwice(x) {
  const parts = partsOf(x);
  if (parts.length < 2) return null;
  const shapes = shapesOf(x);
  let closest = SAME;
  let found = null;
  parts.forEach(([a, b], i) => {
    for (const [c, d] of parts.slice(i + 1)) {
      const longer = (b - a) / (d - c);
      if (longer < 0.45 || longer > 2.2) continue;
      const far = difference(shapes.slice(a, b), shapes.slice(c, d));
      if (far < closest) [closest, found] = [far, [a / 100, c / 100]];
    }
  });
  return found;
}
