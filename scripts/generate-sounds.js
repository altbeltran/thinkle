/* eslint-env node */
/**
 * Generates Thinkle's UI sounds as 16-bit mono WAV files.
 * Run: node scripts/generate-sounds.js
 *
 * Everything is synthesised here (no samples, no licences to worry about):
 *  - "marimba" and "bell" voices built from a few tuned partials,
 *  - soft filtered noise for clicks and whooshes,
 *  - a small Schroeder reverb so sounds feel warm instead of beepy.
 * The output lives in assets/sounds and is committed, so this only needs
 * re-running when the sounds are redesigned.
 */
const fs = require('fs');
const path = require('path');

const RATE = 32000;
const OUT = path.join(__dirname, '..', 'assets', 'sounds');

// ---------- note helpers ----------
const NOTE = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
/** "C5", "F#4" → Hz */
function hz(name) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  const semis = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * Math.pow(2, semis / 12);
}

// Deterministic noise so the files are identical on every run.
let seed = 12345;
function noise() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 4294967296) * 2 - 1;
}

// ---------- voices ----------
function addPartials(buf, freq, start, dur, vol, partials, attackSec) {
  const s0 = Math.floor(start * RATE);
  const n = Math.floor(dur * RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / RATE;
    const attack = Math.min(1, t / attackSec);
    let v = 0;
    for (const [ratio, amp, decayMul] of partials) {
      const f = freq * ratio;
      if (f > RATE / 2.2) continue;
      v += Math.sin(2 * Math.PI * f * t) * amp * Math.exp((-t * 4.2 * decayMul) / dur);
    }
    buf[s0 + i] += v * attack * vol;
  }
}

/** Each voice adds into `buf` starting at `start` seconds. */
const VOICES = {
  // Warm wooden mallet: fundamental plus partials that die quickly.
  marimba(buf, freq, start, dur, vol) {
    addPartials(
      buf,
      freq,
      start,
      dur,
      vol,
      [
        [1, 1, 1],
        [3.93, 0.28, 3.2],
        [9.24, 0.08, 7],
      ],
      0.004,
    );
  },
  // Glassy bell: slightly inharmonic, shimmering tail.
  bell(buf, freq, start, dur, vol) {
    addPartials(
      buf,
      freq,
      start,
      dur,
      vol,
      [
        [1, 1, 1],
        [2.0, 0.45, 1.4],
        [3.01, 0.22, 2],
        [4.16, 0.12, 2.6],
        [5.43, 0.06, 3.4],
      ],
      0.003,
    );
  },
  // Soft round tone with a little vibrato, used for the gentle "not quite".
  soft(buf, freq, start, dur, vol, glideTo = freq) {
    const s0 = Math.floor(start * RATE);
    const n = Math.floor(dur * RATE);
    let phase = 0;
    for (let i = 0; i < n && s0 + i < buf.length; i++) {
      const t = i / RATE;
      const p = i / n;
      const f = freq + (glideTo - freq) * p + Math.sin(2 * Math.PI * 5.5 * t) * freq * 0.006;
      phase += (2 * Math.PI * f) / RATE;
      const env = Math.min(1, t / 0.02) * Math.pow(1 - p, 1.6);
      buf[s0 + i] += (Math.sin(phase) * 0.85 + Math.sin(phase * 2) * 0.12) * env * vol;
    }
  },
};

/** Band-limited noise burst (click / whoosh). `from`/`to` sweep the filter. */
function addNoise(buf, start, dur, vol, from = 3000, to = from) {
  const s0 = Math.floor(start * RATE);
  const n = Math.floor(dur * RATE);
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const p = i / n;
    const cutoff = from + (to - from) * p;
    const a = Math.min(1, (2 * Math.PI * cutoff) / RATE);
    lp += a * (noise() - lp);
    lp2 += a * (lp - lp2);
    const env = Math.sin(Math.PI * Math.min(1, p * 1.05)) ** 1.5;
    buf[s0 + i] += (lp - lp2 * 0.6) * env * vol;
  }
}

// ---------- reverb ----------
function reverb(dry, wet, room) {
  const scale = RATE / 44100;
  const combs = [1116, 1188, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.round(d * scale)), i: 0, store: 0 }));
  const allpasses = [556, 441].map((d) => ({ buf: new Float32Array(Math.round(d * scale)), i: 0 }));
  const out = new Float32Array(dry.length);
  const damp = 0.3;
  for (let n = 0; n < dry.length; n++) {
    const input = dry[n] * 0.25;
    let sum = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      c.store = y * (1 - damp) + c.store * damp;
      c.buf[c.i] = input + c.store * room;
      c.i = (c.i + 1) % c.buf.length;
      sum += y;
    }
    for (const a of allpasses) {
      const y = a.buf[a.i];
      a.buf[a.i] = sum + y * 0.5;
      a.i = (a.i + 1) % a.buf.length;
      sum = y - sum;
    }
    out[n] = dry[n] * (1 - wet) + sum * wet;
  }
  return out;
}

// ---------- output ----------
function normalise(buf, peak) {
  let max = 0;
  for (const v of buf) max = Math.max(max, Math.abs(v));
  const gain = max > 0 ? peak / max : 1;
  const fade = Math.floor(0.03 * RATE);
  for (let i = 0; i < buf.length; i++) {
    const tail = buf.length - i;
    buf[i] *= gain * (tail < fade ? tail / fade : 1);
  }
  return buf;
}

function writeWav(name, samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(OUT, `${name}.wav`), Buffer.concat([header, data]));
}

/** Builds a sound: `parts` is a list of [voice, note, start, dur, vol, glideTo?]. */
function sound(name, totalSec, parts, { wet = 0.18, room = 0.78, peak = 0.8, extra } = {}) {
  const buf = new Float32Array(Math.ceil(totalSec * RATE));
  for (const [voice, note, start, dur, vol, glideTo] of parts) {
    VOICES[voice](buf, hz(note), start, dur, vol, glideTo && hz(glideTo));
  }
  if (extra) extra(buf);
  writeWav(name, normalise(reverb(buf, wet, room), peak));
}

fs.mkdirSync(OUT, { recursive: true });

// Correct answers climb a pentatonic ladder as the streak grows (1 → 5).
const LADDER = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'];
for (let step = 0; step < 5; step++) {
  sound(`correct${step + 1}`, 0.5, [
    ['marimba', LADDER[step], 0, 0.22, 0.55],
    ['marimba', LADDER[step + 1], 0.07, 0.34, 0.6],
    ['bell', LADDER[step + 1], 0.07, 0.4, 0.12],
  ]);
}

// "Not quite": a soft, low two-note sigh. Deliberately not a buzzer.
sound(
  'gentle',
  0.55,
  [
    ['soft', 'A4', 0, 0.2, 0.32],
    ['soft', 'F4', 0.13, 0.36, 0.3, 'E4'],
  ],
  { wet: 0.14, peak: 0.55 },
);

// Clock ticks for the last seconds: a woodblock "tok".
sound('tick', 0.16, [['marimba', 'G5', 0, 0.1, 0.5]], {
  wet: 0.08,
  peak: 0.6,
  extra: (b) => addNoise(b, 0, 0.012, 0.25, 5000),
});
sound('tickLast', 0.2, [['marimba', 'D6', 0, 0.14, 0.5]], {
  wet: 0.08,
  peak: 0.65,
  extra: (b) => addNoise(b, 0, 0.012, 0.25, 6000),
});

// Countdown "Go!": a bright rising arpeggio.
sound('go', 0.8, [
  ['marimba', 'C5', 0, 0.16, 0.45],
  ['marimba', 'E5', 0.06, 0.16, 0.45],
  ['marimba', 'G5', 0.12, 0.16, 0.45],
  ['bell', 'C6', 0.18, 0.55, 0.5],
]);

// Button tap: a tiny soft click.
sound('tap', 0.08, [['marimba', 'E6', 0, 0.05, 0.25]], {
  wet: 0.04,
  peak: 0.35,
  extra: (b) => addNoise(b, 0, 0.01, 0.4, 7000),
});

// Combo reached (×2, ×3, ×4): a sparkly run up.
sound(
  'combo',
  1.0,
  ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].map((n, i) => ['bell', n, i * 0.05, 0.5, 0.32 + i * 0.03]),
  { wet: 0.26, extra: (b) => addNoise(b, 0, 0.35, 0.05, 2000, 9000) },
);

// In-round level up: a whoosh up into a bright chord.
sound(
  'levelUp',
  1.1,
  [
    ['bell', 'G5', 0.22, 0.7, 0.35],
    ['bell', 'B5', 0.22, 0.7, 0.3],
    ['bell', 'D6', 0.22, 0.75, 0.32],
    ['marimba', 'G4', 0.22, 0.4, 0.35],
  ],
  { wet: 0.24, extra: (b) => addNoise(b, 0, 0.26, 0.35, 600, 6000) },
);

// Bonus time: a quick "bling-bling".
sound('timeBonus', 0.55, [
  ['bell', 'E6', 0, 0.3, 0.4],
  ['bell', 'A6', 0.08, 0.4, 0.4],
]);

// Round finished.
sound(
  'complete',
  1.5,
  [
    ['marimba', 'C5', 0, 0.2, 0.45],
    ['marimba', 'E5', 0.1, 0.2, 0.45],
    ['marimba', 'G5', 0.2, 0.2, 0.45],
    ['bell', 'C6', 0.3, 1.0, 0.4],
    ['bell', 'E5', 0.3, 1.0, 0.18],
    ['bell', 'G5', 0.3, 1.0, 0.18],
  ],
  { wet: 0.25 },
);

// New personal best / level up on the results screen: a little fanfare.
sound(
  'fanfare',
  2.0,
  [
    ['marimba', 'G5', 0, 0.12, 0.4],
    ['marimba', 'G5', 0.12, 0.12, 0.4],
    ['marimba', 'G5', 0.24, 0.12, 0.4],
    ['bell', 'C6', 0.38, 1.3, 0.5],
    ['bell', 'E6', 0.38, 1.3, 0.25],
    ['bell', 'G6', 0.38, 1.3, 0.2],
    ['marimba', 'C4', 0.38, 0.6, 0.4],
  ],
  { wet: 0.28, extra: (b) => addNoise(b, 0.38, 0.6, 0.04, 4000, 9000) },
);

// What creatures say when you tap them: six little voices.
const VOICE = { wet: 0.16, peak: 0.55 };
sound(
  'squeak',
  0.42,
  [
    ['soft', 'A5', 0, 0.12, 0.5, 'E6'],
    ['soft', 'C6', 0.13, 0.18, 0.5, 'G6'],
  ],
  VOICE,
);
sound(
  'bubble',
  0.45,
  [
    ['soft', 'D4', 0, 0.11, 0.5, 'A4'],
    ['soft', 'F4', 0.1, 0.11, 0.5, 'C5'],
    ['soft', 'A4', 0.2, 0.14, 0.5, 'F5'],
  ],
  VOICE,
);
sound(
  'chime',
  0.7,
  [
    ['bell', 'E6', 0, 0.4, 0.35],
    ['bell', 'B6', 0.1, 0.45, 0.3],
  ],
  VOICE,
);
sound(
  'rumble',
  0.7,
  [
    ['soft', 'F3', 0, 0.26, 0.6, 'A3'],
    ['soft', 'A3', 0.22, 0.34, 0.6, 'D3'],
    ['marimba', 'F3', 0, 0.2, 0.25],
  ],
  VOICE,
);
sound(
  'hum',
  0.6,
  [
    ['soft', 'G4', 0, 0.22, 0.5, 'A4'],
    ['soft', 'A4', 0.2, 0.3, 0.5, 'E4'],
  ],
  VOICE,
);
sound(
  'beep',
  0.5,
  [
    ['marimba', 'G5', 0, 0.1, 0.5],
    ['marimba', 'G5', 0.12, 0.1, 0.5],
    ['bell', 'D6', 0.24, 0.22, 0.3],
  ],
  VOICE,
);

// Inside the games. New sounds go at the end, so the noise in the ones above never changes.
// Steps climb with every star found, lock opened and drop poured.
['E5', 'G5', 'A5', 'B5', 'D6', 'E6'].forEach((note, i) =>
  sound(`step${i + 1}`, 0.24, [['marimba', note, 0, 0.18, 0.5]], { wet: 0.1, peak: 0.55 }),
);
// A bubble pops: a quick rise that ends in a tiny snap.
sound('pop', 0.16, [['soft', 'A4', 0, 0.07, 0.6, 'A5']], {
  wet: 0.05,
  peak: 0.6,
  extra: (b) => addNoise(b, 0.045, 0.02, 0.5, 6000),
});
// Something lands in water or paint.
sound('splash', 0.42, [['soft', 'D5', 0, 0.12, 0.45, 'A4']], {
  wet: 0.18,
  peak: 0.5,
  extra: (b) => addNoise(b, 0.02, 0.24, 0.5, 2600, 700),
});
// The sky turns, or a vault door swings open.
sound('whoosh', 0.5, [], { wet: 0.16, peak: 0.45, extra: (b) => addNoise(b, 0, 0.42, 0.6, 500, 4200) });
// A golden question arrives.
sound(
  'golden',
  0.9,
  [
    ['bell', 'G5', 0, 0.5, 0.3],
    ['bell', 'D6', 0.09, 0.5, 0.3],
    ['bell', 'G6', 0.18, 0.6, 0.28],
  ],
  { wet: 0.26, peak: 0.6 },
);

// The opening story. A music box phrase for the bright world…
sound(
  'storyBright',
  3.4,
  [
    ...['G5', 'C6', 'E6', 'D6', 'G6'].map((n, i) => ['bell', n, [0, 0.32, 0.64, 1.12, 1.6][i], 1.3, 0.3]),
    ...['C4', 'G4', 'F4', 'C5'].map((n, i) => ['marimba', n, [0, 0.64, 1.12, 1.6][i], 0.9, 0.26]),
  ],
  { wet: 0.34, room: 0.84, peak: 0.6 },
);
// …a low swell as the fog rolls in…
sound(
  'storyFog',
  2.6,
  [
    ['soft', 'D3', 0, 2.1, 0.6, 'C3'],
    ['soft', 'F3', 0.3, 1.9, 0.42, 'D#3'],
    ['soft', 'G#3', 0.7, 1.5, 0.28, 'G3'],
  ],
  { wet: 0.32, room: 0.84, peak: 0.6, extra: (b) => addNoise(b, 0, 2.1, 0.5, 260, 900) },
);
// …and a light that climbs into the sky.
sound(
  'storyLight',
  2.2,
  ['C5', 'E5', 'G5', 'B5', 'D6', 'G6', 'B6'].map((n, i) => ['bell', n, i * 0.11, 0.9, 0.24 + i * 0.02]),
  { wet: 0.36, room: 0.84, peak: 0.6, extra: (b) => addNoise(b, 0, 1.1, 0.06, 1500, 8000) },
);

// Remove files from the old sound set.
for (const old of ['correct.wav']) {
  const p = path.join(OUT, old);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

console.log('Sounds written to', OUT);
