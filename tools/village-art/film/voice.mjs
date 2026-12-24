/**
 * The storyteller's voice: records it with ElevenLabs, and puts it over the music of the opening film.
 *
 * Run: node tools/village-art/film/voice.mjs
 *   [--again=film-08,film-16]  records these again (--again=all for everything)
 *   [--folder=…] [--film=…]    other places for the recordings and the film
 *
 * It asks for your ElevenLabs key, or takes it from ELEVENLABS_API_KEY. The key is never shown or saved. Recordings
 * are kept in ./voice, so only new or changed lines are recorded and paid for. Needs ffmpeg.
 *
 * The voice sometimes says a word twice that is written once: “Welcome… welcome…”. Every run warns about that. Then
 * record the line again, or leave the second word out in ./voice/cuts.json, which costs nothing.
 */
import { Buffer } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { FILM, FILM_HITS, FILM_LENGTH, OPENING } from '../../../src/story/opening.ts';
import { loudness, PART, saidTwice } from './ear.mjs';
import { SAMPLES_PER_SECOND as RATE, score, writeWave } from './score.mjs';

const VOICE_ID = 'hpp4J3VqNfWAUOO0d1Us';
const MODEL = 'eleven_v4';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '../../..');
export const RECORDINGS = path.join(here, 'voice');

// ---------- what to say, and how ----------
/** [Directions] are for the voice only. The other words are exactly the words on the screen. */
const HOW = [
  '[epic movie storyteller, slow, full of wonder] Welcome… [pause] to the THINKLE… WORLD!',
  '[slow, amazed] Where every… bright idea… SHINES!',
  '[smiling, proud, slow] They played HARD. They dreamed… BIG.',
  '[proud, very sure, dramatic] NOTHING… could bring them DOWN!',
  '[suddenly dark, hushed, slow, dramatic] Until… [pause] the BRAIN FOG… came.',
  '[small, high voice, panicking, running, funny] Run! Run! RUN!',
  '[small, high voice, out of breath, very relieved, funny] Phew! It will NEVER find us here!',
  '[deep, gravelly, huge grumpy giant, very slow, loud] No… MORE… THINKING!',
  '[deep, gravelly, huge grumpy giant, slow, triumphant] Let it ALL… go… GRAY!',
  '[heartbroken, slow, almost a whisper] One… by one… they FORGOT… how to think.',
  '[dark, slow, dramatic] The castle’s light… [pause] GONE.',
  '[mysterious, slow, dramatic] The four keys… [pause] HIDDEN.',
  '[hushed, hopeful, slow] Only MO… was still… AWAKE.',
  '[small, bright, brave, high voice] Fly, little light! Find someone who LOVES to think!',
  '[epic, breathless, building up slowly] Through the FOG… past the MOON… past the STARS…',
  // Said in one breath, so that "you" sounds right, and then cut in two at the pause.
  '[a whisper full of wonder, very slow] And then… it found… [long pause] …YOU.',
  null,
  '[warm smile, inviting, slow, dramatic] Are you READY?',
];
/** The name of the game and its three words are on the screen here. */
const TITLE = { from: 78.5, until: 81.7, say: '[bright, happy, inviting] Play! Think! DISCOVER!' };

/** The same story as pages to tap through. */
const PAGES = [
  '[epic movie storyteller, slow, full of wonder] Welcome… to the THINKLE WORLD… where every bright idea… SHINES!',
  '[smiling, proud, slow] They played HARD. They dreamed… BIG. NOTHING… could bring them down!',
  '[suddenly dark, hushed, slow, dramatic] Until… [pause] the BRAIN FOG… came. One… by one… they FORGOT how to think.',
  '[deep, gravelly, huge grumpy giant, very slow] No… MORE… THINKING! Let it ALL… go GRAY!',
  '[mysterious, slow, dramatic] The Brain Fog STOLE the castle’s light. It HID four keys… and LOCKED itself away… in a castle of its own.',
  '[hushed, tender, slow] Only MO… one small pink brain… was still AWAKE. But not for long…',
  '[small, bright, brave, high voice] Fly, little light! Find someone who LOVES to think!',
  '[epic, building up slowly, then a whisper] Through the FOG… past the MOON… past the STARS… And then it found… [pause] YOU.',
];

const two = (n) => String(n + 1).padStart(2, '0');
const CLIPS = [
  ...HOW.flatMap((say, i) => (say ? [{ name: `film-${two(i)}`, say, who: FILM[i].who }] : [])),
  { name: 'film-title', say: TITLE.say },
  ...PAGES.map((say, i) => ({ name: `page-${two(i)}`, say, who: OPENING[i].who })),
];

const letters = (text) =>
  text
    .replace(/\[[^\]]*\]/g, ' ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
/** What is said must be what is written, also after someone changes the story. */
function checkWords() {
  const wrong = [];
  const same = (name, say, text) => letters(say) === letters(text) || wrong.push(`${name}: "${text}"`);
  HOW.forEach((say, i) => {
    if (say) same(`film-${two(i)}`, say, HOW[i + 1] === null ? `${FILM[i].text} ${FILM[i + 1].text}` : FILM[i].text);
  });
  PAGES.forEach((say, i) => same(`page-${two(i)}`, say, OPENING[i].text));
  if (HOW.length !== FILM.length || PAGES.length !== OPENING.length) wrong.push('the number of lines');
  if (wrong.length) throw new Error(`voice.mjs and src/story/opening.ts say different words:\n${wrong.join('\n')}`);
}

// ---------- recording ----------
/** Reads a secret from the terminal without showing it. */
function askSecret(question) {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Error('Run this in a terminal, so that it can ask for your key.');
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding('utf8');
  stdin.resume();
  return new Promise((resolve, reject) => {
    let secret = '';
    const stop = (then) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off('data', read);
      stdout.write('\n');
      then();
    };
    const read = (data) => {
      // Some terminals put marks around pasted text
      for (const c of data.replace(/\x1b\[20[01]~/g, '')) {
        if (c === '\r' || c === '\n') return void (secret && stop(() => resolve(secret.trim())));
        if (c === '\x03') return stop(() => reject(new Error('Stopped. Nothing was recorded.')));
        if (c === '\x7f' || c === '\b') secret = secret.slice(0, -1);
        else if (c >= ' ') secret += c;
      }
      stdout.write(`\r${question}${secret ? `${secret.length} characters. Now press Enter.` : ''}\x1b[K`);
    };
    stdin.on('data', read);
  });
}

async function speak(clip, key) {
  for (let turn = 1; ; turn++) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({
        text: clip.say,
        model_id: MODEL,
        // Lower is more acted, higher is steadier. The storyteller should sound like one person all the way.
        voice_settings: { stability: clip.who ? 0.3 : 0.5, similarity_boost: 0.8 },
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (res.ok) {
      const sound = Buffer.from(await res.arrayBuffer());
      if (sound.length < 2000) throw new Error(`${clip.name}: ElevenLabs sent back an empty recording.`);
      return sound;
    }
    if ((res.status === 429 || res.status >= 500) && turn < 4) {
      await new Promise((r) => setTimeout(r, turn * 3000));
      continue;
    }
    const body = await res.text();
    let why = body;
    try {
      const { detail } = JSON.parse(body);
      why = detail?.message ?? JSON.stringify(detail);
    } catch {
      // Not JSON: show it as it is
    }
    const about = res.status === 401 ? 'ElevenLabs did not accept this key. ' : '';
    throw new Error(`${clip.name}: ${about}${res.status} ${String(why).replaceAll(key, '(key)').slice(0, 300)}`);
  }
}

const mark = (clip) => `${VOICE_ID} ${MODEL} ${clip.say}`;
/** What each recording says, to find the lines that changed. */
const LINES = 'lines.json';
/** What the film leaves out of a recording, in seconds. The recording itself stays whole. */
const CUTS = 'cuts.json';
const read = (folder, name) => {
  const file = path.join(folder, name);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
};
const write = (folder, name, all) => writeFileSync(path.join(folder, name), `${JSON.stringify(all, null, 2)}\n`);

async function record(folder, again) {
  await mkdir(folder, { recursive: true });
  const said = read(folder, LINES);
  const cuts = read(folder, CUTS);
  const todo = CLIPS.filter(
    (c) =>
      again.includes('all') ||
      again.includes(c.name) ||
      said[c.name] !== mark(c) ||
      !existsSync(path.join(folder, `${c.name}.mp3`)),
  );
  if (!todo.length) return console.log('Every line is already recorded.');
  const size = todo.reduce((n, c) => n + c.say.length, 0);
  console.log(`${todo.length} lines to record, about ${size} characters of your ElevenLabs credits.\n`);
  const key =
    process.env.ELEVENLABS_API_KEY?.trim() || (await askSecret('Paste your ElevenLabs key (it stays hidden): '));
  const queue = [...todo];
  const work = async () => {
    for (let clip = queue.shift(); clip; clip = queue.shift()) {
      writeFileSync(path.join(folder, `${clip.name}.mp3`), await speak(clip, key));
      said[clip.name] = mark(clip);
      write(folder, LINES, said);
      // The cuts belonged to the old recording
      if (delete cuts[clip.name]) write(folder, CUTS, cuts);
      console.log(`  recorded ${clip.name}`);
    }
  };
  // Every plan allows two at the same time
  const ends = await Promise.allSettled([work(), work()]);
  const failed = ends.find((e) => e.status === 'rejected');
  if (failed) throw failed.reason;
}

// ---------- the sound of the voices ----------
const NARRATOR = 'highpass=f=75,acompressor=threshold=-22dB:ratio=2.4:attack=6:release=140,treble=g=1.5:f=6500';
const CHARACTER = {
  // The same voice, but as big as a castle: lower, with an even lower one under it, and an echo from the hills.
  muddle:
    'highpass=f=45,asplit[a][b];[a]rubberband=pitch=0.7:formant=shifted[c];' +
    '[b]rubberband=pitch=0.5:formant=shifted,volume=0.55[d];' +
    '[c][d]amix=inputs=2:normalize=0,bass=g=4:f=130,aecho=0.9:0.7:90|210:0.26|0.14',
  mo: 'highpass=f=140,rubberband=pitch=1.2:formant=shifted,treble=g=1.5:f=6000',
};

function ffmpeg(args, input) {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { input, maxBuffer: 2 ** 28 });
  if (run.error) throw new Error(`ffmpeg does not start: ${run.error.message}`);
  if (run.status) throw new Error(`ffmpeg: ${run.stderr.toString().trim()}`);
  return run.stdout;
}
const RAW = ['-f', 'f32le', '-ac', '1', '-ar', String(RATE)];
const samples = (buffer) =>
  new Float32Array(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + (buffer.length & ~3)));
/** A recording without its cuts. The cuts are in the quiet between two words. */
const decode = (file, cuts = [], filters = 'anull') => {
  const out = cuts.map(({ from, to }) => `between(t,${from},${to})`).join('+');
  const chain = out ? `aselect='not(${out})',asetpts=N/SR/TB,${filters}` : filters;
  return samples(ffmpeg(['-i', file, '-filter_complex', chain, ...RAW, '-']));
};
const faster = (x, speed) =>
  samples(ffmpeg([...RAW, '-i', '-', '-af', `atempo=${speed.toFixed(4)}`, ...RAW, '-'], Buffer.from(x.buffer)));

/** Cuts the quiet off both ends, and makes every line equally loud. */
function tidy(x, target) {
  const parts = loudness(x);
  const top = Math.max(...parts);
  const loud = parts.filter((v) => v > top * 0.12);
  const usual = Math.sqrt(loud.reduce((n, v) => n + v * v, 0) / loud.length);
  const first = parts.findIndex((v) => v > top * 0.03);
  const last = parts.findLastIndex((v) => v > top * 0.02);
  const y = x.slice(Math.max(0, first - 3) * PART, Math.min(x.length, (last + 10) * PART));
  const edge = RATE * 0.012;
  return y.map((v, i) => v * (target / usual) * Math.min(1, i / edge, (y.length - 1 - i) / (edge * 4)));
}

/** Cuts a line in two in the middle of its longest pause. */
function halves(x) {
  const parts = loudness(x);
  const quiet = Math.max(...parts) * 0.05;
  let best = [0, 0];
  let from = 0;
  parts.forEach((v, i) => {
    if (v > quiet) from = i + 1;
    else if (i + 1 - from > best[1] - best[0]) best = [from, i + 1];
  });
  if (best[1] - best[0] < 12) throw new Error('There is no pause before "you". Record it again: --again=film-16');
  const cut = Math.round((best[0] + best[1]) / 2) * PART;
  return [x.slice(0, cut), x.slice(cut)];
}

const VOICE_LEVEL = 0.15;
/** Music at most this loud under a voice, and softer where it is big, so that every word is clear. */
const UNDER = 0.5;
const SOFTEST = 0.3;
const CLEARER = 2.3;
/** How fast it steps aside and comes back, in seconds. */
const ASIDE = 0.25;
const BACK = 0.7;
/** The voice starts a moment after the words appear. */
const LEAD = 0.1;
/** Everybody speaks as fast as they were recorded. Only a tight line may be a bit faster, and nobody hears that. */
const FASTEST = 1.06;
/** The shortest silence between two lines. */
const BREATH = 0.12;

/** Where each line starts, and when it has to be over. */
function times(i) {
  const { from } = FILM[i];
  return [from + LEAD, (FILM[i + 1]?.from ?? FILM[i].to + 0.7) - 0.06];
}

/** Every recorded line, cleaned up, and where it sounds in the film. Nothing when lines are missing. */
export function spoken(folder = RECORDINGS) {
  const film = CLIPS.filter((c) => c.name.startsWith('film-'));
  const file = (c) => path.join(folder, `${c.name}.mp3`);
  const said = read(folder, LINES);
  const cuts = read(folder, CUTS);
  // Old words over a new film would be worse than no words
  const old = film.filter((c) => !existsSync(file(c)) || said[c.name] !== mark(c));
  if (old.length) return { lines: [], old: old.length };

  checkWords();
  const lines = [];
  /** Two lines never sound at the same time: when one is too long, the next one waits. */
  const add = (name, x, [planned, until], who) => {
    const last = lines.at(-1);
    const from = Math.max(planned, last ? last.to + BREATH : 0);
    const speed = Math.min(FASTEST, Math.max(1, x.length / RATE / (until - planned)));
    const y = speed > 1.005 ? faster(x, speed) : x;
    const to = from + y.length / RATE;
    lines.push({ name, from, to, who, x: y, speed, late: from - planned, over: to - until });
  };
  for (const clip of film) {
    const x = tidy(
      decode(file(clip), cuts[clip.name], CHARACTER[clip.who] ?? NARRATOR),
      VOICE_LEVEL * (clip.who === 'muddle' ? 1.15 : 1),
    );
    const i = Number(clip.name.slice(5)) - 1;
    if (clip.name === 'film-title') add(clip.name, x, [TITLE.from, TITLE.until]);
    else if (HOW[i + 1] === null) {
      const [a, b] = halves(x).map((h) => tidy(h, VOICE_LEVEL));
      add(clip.name, a, times(i));
      add(`film-${two(i + 1)}`, b, times(i + 1));
    } else add(clip.name, x, times(i), clip.who);
  }
  return { lines, old: 0 };
}

/** Warns about every recording in which something is said twice that is written once. */
function listen(folder) {
  const cuts = read(folder, CUTS);
  for (const { name, say } of CLIPS) {
    // “Run! Run! RUN!” is meant that way
    if (/(?<!\p{L})(\p{L}+) \1(?!\p{L})/u.test(letters(say))) continue;
    const found = saidTwice(decode(path.join(folder, `${name}.mp3`), cuts[name]));
    if (!found) continue;
    const [first, second] = found.map((s) => s.toFixed(1));
    console.log(
      `  ${name} says something TWICE, at ${first} s and at ${second} s. Record it again with --again=${name},`,
    );
    console.log(`  or leave one of the two out: see ${CUTS} beside the recordings.`);
  }
}

/** One row for each line, with a warning when it does not fit. */
export const reportOf = (lines) =>
  lines.map(({ name, from, to, speed, late, over }) => {
    const more = [
      speed > 1.005 && `${Math.round((speed - 1) * 100)}% faster`,
      late > 0.02 && `${late.toFixed(2)} s LATE`,
      over > 0.02 && `NEEDS ${over.toFixed(2)} s MORE in src/story/opening.ts`,
    ].filter(Boolean);
    return [`  ${name.padEnd(11)} ${from.toFixed(2).padStart(6)} to ${to.toFixed(2).padStart(5)} s`, ...more].join(
      ', ',
    );
  });

/** The whole soundtrack: with the storyteller when every line is recorded, and only music otherwise. */
export function soundtrack(folder = RECORDINGS) {
  const { lines, old } = spoken(folder);
  if (old)
    return { sound: score(), report: [`Without a storyteller: ${old} lines are not recorded yet. Run voice.mjs.`] };

  const [left, right] = score({ talking: lines.map(({ from, to }) => [from, to]) });
  const music = new Float32Array(left.length).fill(1);
  const smooth = (x) => x * x * (3 - 2 * x);
  const power = (length, at) =>
    Math.sqrt(Array.from({ length }, (_, i) => at(i) ** 2).reduce((a, b) => a + b) / length);
  for (const { from, x } of lines) {
    const a = Math.round(from * RATE);
    const b = a + x.length;
    // When something huge lands, the music is back at once
    const hit = Math.round((FILM_HITS.find((h) => h * RATE > a && h * RATE < b + BACK * RATE) ?? Infinity) * RATE);
    const part = Math.min(b, hit) - a;
    const loud = power(part, (i) => ((left[a + i] ?? 0) + (right[a + i] ?? 0)) / 2);
    const under = Math.max(SOFTEST, Math.min(UNDER, power(part, (i) => x[i]) / loud / CLEARER));
    for (let i = Math.max(0, Math.floor(a - ASIDE * RATE)); i < Math.min(music.length, b + BACK * RATE); i++) {
      const away = i < a ? (a - i) / (ASIDE * RATE) : i > b ? (i - b) / (BACK * RATE) : 0;
      const back = Math.max(0, Math.min(1, (i - hit) / (0.03 * RATE) + 1));
      music[i] = Math.min(music[i], under + (1 - under) * smooth(Math.max(away, back)));
    }
  }
  const talk = new Float32Array(left.length);
  for (const { from, x } of lines) {
    const at = Math.round(from * RATE);
    for (let i = 0; i < x.length && at + i < talk.length; i++) talk[at + i] += x[i];
  }
  /** Rounds off only what would be too loud, and leaves a little room for what a video file adds to the peaks. */
  const safe = (v) =>
    0.89 * (Math.abs(v) < 0.7 ? v : Math.sign(v) * (0.7 + 0.22 * Math.tanh((Math.abs(v) - 0.7) / 0.22)));
  const sound = [left, right].map((c) => c.map((v, i) => safe(v * music[i] + talk[i])));
  return { sound, report: reportOf(lines) };
}

/** How the sound is packed. Without the packer's shortcuts: its noise shortcut put a loud click into a voice. */
export const PACKED = ['-c:a', 'aac', '-b:a', '128k', '-aac_pns', '0', '-aac_tns', '0', '-aac_is', '0'];

/** How many seconds a film takes. */
function lengthOf(film) {
  const run = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', film]);
  return Number(run.stdout);
}

/** Puts the soundtrack into a finished film. The pictures stay as they are. */
function dub(film, folder) {
  const { sound, report } = soundtrack(folder);
  const wave = `${film}.wav`;
  const next = `${film}.new.mp4`;
  try {
    writeWave(wave, sound);
    ffmpeg([
      ...['-y', '-i', film, '-i', wave, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...PACKED],
      ...['-shortest', '-movflags', '+faststart', '-map_metadata', '-1', next],
    ]);
    try {
      renameSync(next, film);
    } catch {
      // Windows won't replace a file that is being played. Writing into it works.
      copyFileSync(next, film);
    }
  } finally {
    rmSync(wave, { force: true });
    rmSync(next, { force: true });
  }
  console.log(report.join('\n'));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
  const folder = path.resolve(option('folder', RECORDINGS));
  const film = path.resolve(option('film', path.join(root, 'assets/video/opening.mp4')));
  try {
    checkWords();
    await record(folder, option('again', '').split(',').filter(Boolean));
    listen(folder);
    if (Math.abs(lengthOf(film) - FILM_LENGTH) > 0.1) {
      console.log('\nDone recording. The new film is still being made: cut.mjs puts the voice in when it is ready.');
    } else {
      console.log('\nPutting the voice into the film. This takes about half a minute…');
      dub(film, folder);
      console.log(`\nDone. The film now has its storyteller: ${path.relative(process.cwd(), film)}`);
    }
  } catch (e) {
    console.error(
      `\n${e.message}\nThe film is unchanged. Lines that were recorded are kept, so a next run goes on from here.`,
    );
    process.exitCode = 1;
  }
}
