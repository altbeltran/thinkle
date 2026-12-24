/**
 * Many matches at once: `npm run load`, or `npm run load -- 500` for 500 matches.
 * Players run in this process and the server in its own, so its numbers are only its own.
 * It uses this computer's own connection, so it measures the server's work and not the internet.
 */
import { fork } from 'node:child_process';
import { monitorEventLoopDelay } from 'node:perf_hooks';

import { answerPauseMs } from '@/games/pace';
import { MIN_THINK_MS } from '@/match/match';
import type { VerdictMsg } from '@/match/protocol';
import { FRIEND_GAMES } from '@/match/questions';

import { createMatchServer } from '../src/server';
import { Phone, pair, sleep, startMatch } from './helpers';

const MATCH_MS = 40_000;

if (process.send) await serve();
else await play(Number(process.argv[2] ?? 200));

async function serve() {
  const server = createMatchServer({ matchMs: MATCH_MS, maxPerAddress: 100_000 });
  const port = await server.listen(0, '127.0.0.1');
  const delay = monitorEventLoopDelay({ resolution: 10 });
  let cpu = process.cpuUsage();
  let since = 0;
  process.on('message', async (what) => {
    if (what === 'start') {
      delay.enable();
      cpu = process.cpuUsage();
      since = performance.now();
    } else if (what === 'report') {
      const used = process.cpuUsage(cpu);
      process.send!({
        cpuPercent: (used.user + used.system) / 10 / (performance.now() - since),
        memoryMb: process.memoryUsage().rss / 1e6,
        // The monitor's own 10 ms tick is part of what it reads.
        pauseMs: Math.max(0, delay.percentile(99) / 1e6 - 10),
      });
    } else if (what === 'left') process.send!(server.stats());
    else {
      await server.close();
      process.exit(0);
    }
  });
  process.send!(port);
}

async function play(matches: number) {
  const child = fork(import.meta.filename, { stdio: 'inherit' });
  const hear = <T>() => new Promise<T>((resolve) => child.once('message', (m) => resolve(m as T)));
  const ask = <T>(what: string) => {
    const answer = hear<T>();
    child.send(what);
    return answer;
  };
  const port = await hear<number>();
  const waits: number[] = [];

  /** Answers at a person's pace, sometimes wrong, until the match ends. */
  const person = async (phone: Phone) => {
    let index = 0;
    while (phone.room?.phase !== 'result') {
      await sleep(MIN_THINK_MS + 300 + Math.random() * 1800);
      const question = phone.questions.get(index);
      if (!question || phone.room?.phase !== 'playing') continue;
      const option = question.options[Math.floor(Math.random() * question.options.length)];
      const sent = performance.now();
      const verdict = new Promise<VerdictMsg | null>((resolve) => {
        phone.socket.once('verdict', resolve);
        setTimeout(() => resolve(null), 3000);
      });
      phone.socket.emit('answer', index, option.id);
      const said = await verdict;
      if (!said) continue;
      waits.push(performance.now() - sent);
      index++;
      await sleep(answerPauseMs(phone.room!.game, said.correct));
    }
  };

  const rooms: Awaited<ReturnType<typeof pair>>[] = [];
  while (rooms.length < matches) {
    const some = Math.min(25, matches - rooms.length);
    rooms.push(...(await Promise.all(Array.from({ length: some }, (_, i) => pair(port, FRIEND_GAMES[i % 5])))));
  }
  child.send('start');
  let agreed = 0;
  await Promise.all(
    rooms.map(async ({ a, b }, i) => {
      await sleep((i / matches) * 5000);
      await startMatch(a, b);
      await Promise.all([person(a), person(b)]);
      const [mine, theirs] = [a.room!.result!, b.room!.result!];
      const mirrored = { win: 'lose', lose: 'win', draw: 'draw' }[mine.result!];
      if (theirs.result === mirrored && mine.power + theirs.power === 24 && mine.you.score === theirs.friend.score)
        agreed++;
    }),
  );
  const report = await ask<{ cpuPercent: number; memoryMb: number; pauseMs: number }>('report');
  for (const { a, b } of rooms) [a, b].forEach((p) => p.close());
  await sleep(1500);
  const left = await ask<object>('left');
  child.send('stop');

  waits.sort((x, y) => x - y);
  const at = (part: number) => waits[Math.floor(part * (waits.length - 1))].toFixed(1);
  console.log(`${matches} matches at once, ${matches * 2} players, ${waits.length} answers`);
  console.log(`results that agree on both phones: ${agreed} of ${matches}`);
  console.log(`answer to verdict: half under ${at(0.5)} ms, 95% under ${at(0.95)} ms, 99% under ${at(0.99)} ms`);
  console.log(
    `server: ${report.cpuPercent.toFixed(1)}% of one processor core, ${report.memoryMb.toFixed(0)} MB memory`,
  );
  console.log(`server pauses: 99% under ${report.pauseMs.toFixed(1)} ms`);
  console.log('still in memory after everyone left:', JSON.stringify(left));
  if (agreed !== matches) process.exitCode = 1;
}
