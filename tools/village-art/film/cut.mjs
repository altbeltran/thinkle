/**
 * Joins the pictures and the sound of the opening film into one video for the app.
 * Run: node tools/village-art/film/cut.mjs [--in=folder with the frames] [--out=file.mp4] [--quality=32]
 *
 * Needs ffmpeg. The frames come from film.mjs, and the storyteller from voice.mjs.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { FILM_LENGTH } from '../../../src/story/opening.ts';
import { writeWave } from './score.mjs';
import { FPS, SHOTS } from './shots.mjs';
import { PACKED, soundtrack } from './voice.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const from = path.resolve(option('in', path.join(root, '.film')));
const out = path.resolve(option('out', path.join(root, 'assets/video/opening.mp4')));

const frames = SHOTS.flatMap((shot) =>
  Array.from({ length: Math.round(shot.length * FPS) }, (_, i) =>
    path.join(from, shot.name, `${String(i).padStart(4, '0')}.jpg`),
  ),
);
const missing = frames.filter((f) => !existsSync(f));
if (Math.abs(frames.length / FPS - FILM_LENGTH) > 0.05)
  throw new Error(`FILM_LENGTH in src/story/opening.ts should be ${frames.length / FPS}`);
if (missing.length) throw new Error(`${missing.length} frames are missing, the first is ${missing[0]}`);

const work = await mkdtemp(path.join(tmpdir(), 'opening-film-'));
try {
  const sound = path.join(work, 'score.wav');
  const { sound: channels, report } = soundtrack();
  writeWave(sound, channels);
  console.log(report.join('\n'));
  await mkdir(path.dirname(out), { recursive: true });
  const ffmpeg = spawn(
    'ffmpeg',
    [
      ...['-hide_banner', '-loglevel', 'error', '-y'],
      ...['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-i', sound],
      ...['-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p'],
      ...['-c:v', 'libx264', '-preset', 'slow', '-crf', option('quality', '32'), '-profile:v', 'high', '-level', '4.0'],
      // More care for dark, smooth fog, where stripes show first
      ...['-tune', 'animation', '-x264-params', 'aq-mode=3:aq-strength=0.9'],
      // A phone can start in any place, and never needs more than it can load in time
      ...['-g', String(FPS * 2), '-maxrate', '2600k', '-bufsize', '5200k', '-pix_fmt', 'yuv420p'],
      ...['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'],
      ...PACKED,
      ...['-shortest', '-movflags', '+faststart', '-map_metadata', '-1', out],
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  const done = once(ffmpeg, 'exit');
  for (const f of frames) if (!ffmpeg.stdin.write(await readFile(f))) await once(ffmpeg.stdin, 'drain');
  ffmpeg.stdin.end();
  const [code] = await done;
  if (code) throw new Error(`ffmpeg stopped with code ${code}`);
  console.log(`${out}: ${(frames.length / FPS).toFixed(1)} seconds, ${(statSync(out).size / 1e6).toFixed(1)} MB`);
} finally {
  await rm(work, { recursive: true, force: true });
}
