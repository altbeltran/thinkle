import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { DUEL_MAX_POWER, DUEL_START_POWER } from '@/duel/rules';
import { START_MMR, winGain } from '@/match/mmr';
import { FRIEND_GAMES } from '@/match/questions';
import { Ratings } from '../src/ratings';
import { createMatchServer } from '../src/server';
import { Phone, pair, sleep, solveSum, startMatch, until, wrongOption } from './helpers';

const FAST = { countdownMs: 200, questionsLeadMs: 100, graceMs: 500, matchMs: 2500, meetMs: 150 };

async function withServer(overrides: Parameters<typeof createMatchServer>[0], run: (port: number) => Promise<void>) {
  const server = createMatchServer({ ...FAST, ...overrides });
  const port = await server.listen(0, '127.0.0.1');
  try {
    await run(port);
  } finally {
    await server.close();
  }
}

describe('match server', { concurrency: true }, () => {
  let server: ReturnType<typeof createMatchServer>;
  let port = 0;
  before(async () => {
    server = createMatchServer(FAST);
    port = await server.listen(0, '127.0.0.1');
  });
  after(() => server.close());

  it('gives both players the same questions and matching results', async () => {
    const { a, b } = await pair(port);
    await startMatch(a, b);
    assert.deepEqual(a.match!.questions, b.match!.questions);

    a.socket.emit('answer', 0, solveSum(a.questions.get(0)!));
    const q = b.questions.get(0)!;
    b.socket.emit('answer', 0, wrongOption(q, solveSum(q)));
    await until(() => a.verdicts[0] && b.verdicts[0], 'both verdicts');
    assert.equal(a.verdicts[0].correct, true);
    assert.equal(b.verdicts[0].correct, false);
    assert.equal(b.verdicts[0].reveal.correctId, solveSum(q));
    assert.deepEqual(a.questions.get(2), b.questions.get(2));

    const [ra, rb] = await until(() => a.room?.result && b.room?.result && [a.room.result, b.room.result], 'results');
    assert.equal(ra.reason, 'time');
    assert.equal(ra.result, 'win');
    assert.equal(rb.result, 'lose');
    assert.equal(ra.power, DUEL_START_POWER + 1);
    assert.equal(ra.power + rb.power, DUEL_MAX_POWER);
    assert.deepEqual(ra.you, rb.friend);
    assert.deepEqual(ra.friend, rb.you);
  });

  it('never sends an answer before the question is answered', async () => {
    await Promise.all(
      FRIEND_GAMES.map(async (game) => {
        const { a, b } = await pair(port, game);
        await startMatch(a, b);
        const sent = JSON.stringify(a.received);
        for (const secret of ['correctId', 'answer', 'rule', 'seed']) {
          assert.ok(!sent.includes(`"${secret}`), `${game} sent "${secret}"`);
        }
        a.close();
        b.close();
      }),
    );
  });

  it('ignores answers that are out of order, repeated, unknown or malformed', async () => {
    const { a, b } = await pair(port);
    await startMatch(a, b);
    const raw = a.socket as unknown as { emit: (event: string, ...args: unknown[]) => void };
    raw.emit('answer', 1, solveSum(a.questions.get(1)!));
    raw.emit('answer', 0, '999999');
    raw.emit('answer', -1, '1');
    raw.emit('answer', '0', solveSum(a.questions.get(0)!));
    raw.emit('answer', { $gt: 0 }, null);
    raw.emit('answer');
    raw.emit('score', 99999);
    raw.emit('create', null);
    await sleep(300);
    assert.equal(a.verdicts.length, 0);
    // Said twice, counted once.
    const right = solveSum(a.questions.get(0)!);
    a.socket.emit('answer', 0, right);
    a.socket.emit('answer', 0, right);
    await sleep(300);
    assert.equal(a.verdicts.length, 1);
    assert.equal(a.verdicts[0].you.correct, 1);
  });

  it('holds back a robot that answers instantly', async () => {
    const { a, b } = await pair(port);
    await startMatch(a, b);
    a.socket.on('verdict', (v) => a.socket.emit('answer', v.index + 1, solveSum(a.questions.get(v.index + 1)!)));
    a.socket.emit('answer', 0, solveSum(a.questions.get(0)!));
    await until(() => a.room?.result, 'the result');
    // 2.5 s at no more than one answer every 650 ms, though it tried after 1 ms.
    assert.ok(a.verdicts.length >= 3 && a.verdicts.length <= 5, `${a.verdicts.length} answers`);
  });

  it('lets a player drop out and come back to the same match', async () => {
    const { a, b } = await pair(port);
    await startMatch(a, b);
    a.socket.emit('answer', 0, solveSum(a.questions.get(0)!));
    await until(() => a.verdicts[0], 'a verdict');
    const lost = a.drop(150);
    const away = await until(() => b.room?.friend?.awayMs, 'the friend to see them away');
    assert.ok(away > 0 && away <= FAST.graceMs);
    await lost;
    const back = await until(() => a.match, 'the match again');
    assert.equal(back.next, 1);
    assert.equal(back.power, DUEL_START_POWER + 1);
    assert.equal(back.you.correct, 1);
    assert.deepEqual(back.questions[0], b.questions.get(1));
    await until(() => b.room?.friend?.awayMs === null, 'the friend to see them back');
    a.socket.emit('answer', 1, solveSum(back.questions[0]));
    await until(() => a.verdicts[1]?.correct, 'the next verdict');
    assert.equal((await until(() => b.room?.result, 'the result')).reason, 'time');
  });

  it('gives the match to the player who stayed', async () => {
    const { a, b } = await pair(port);
    await startMatch(a, b);
    a.lose();
    const byDrop = await until(() => b.room?.result, 'the result', 1500);
    assert.equal(byDrop.reason, 'left');
    assert.equal(byDrop.result, 'win');

    const two = await pair(port);
    await startMatch(two.a, two.b);
    two.a.socket.emit('leave');
    const byLeaving = await until(() => two.b.room?.result, 'the result', 400);
    assert.equal(byLeaving.reason, 'left');
    assert.equal(two.b.room!.friend, null);
    await sleep(50);
    assert.equal(two.a.room, null);
    // The leaver never hears about a result.
    assert.ok(!JSON.stringify(two.a.received).includes('"reason"'));
  });

  it('starts a rematch only when both say yes, with new questions', async () => {
    const { a, b } = await pair(port);
    await startMatch(a, b);
    const first = JSON.stringify(a.match!.questions);
    await until(() => a.room?.result && b.room?.result, 'results');
    a.match = b.match = null;
    a.socket.emit('ready', true);
    await until(() => b.room?.friend?.ready, 'the rematch wish');
    assert.equal(b.room!.phase, 'result');
    b.socket.emit('ready', true);
    await until(() => a.match && b.match, 'the rematch');
    assert.notEqual(JSON.stringify(a.match!.questions), first);
    assert.deepEqual(a.match!.questions, b.match!.questions);
  });

  it('cancels the countdown when someone leaves, and keeps the code working', async () => {
    const { a, b, code } = await pair(port);
    a.socket.emit('ready', true);
    b.socket.emit('ready', true);
    await until(() => a.room?.phase === 'countdown', 'the countdown');
    b.socket.emit('leave');
    await until(() => a.room?.phase === 'lobby' && !a.room.friend, 'the lobby');
    await sleep(300);
    assert.equal(a.match, null);
    const c = new Phone(port);
    await c.connected();
    assert.deepEqual(await c.join(code.toLowerCase().replace('-', ' ')), { ok: true });
  });

  it('keeps a host’s room open while they are in another app sending the code', async () => {
    const a = new Phone(port);
    await a.connected();
    await a.create();
    const code = await until(() => a.room?.code, 'the room');
    a.room = null;
    await a.drop(700); // longer than the time allowed during a match
    assert.equal((await until(() => a.room, 'the same room')).code, code);
  });

  it('turns away a third player, wrong codes and unknown games', async () => {
    const { code } = await pair(port);
    const c = new Phone(port);
    await c.connected();
    assert.deepEqual(await c.join(code), { ok: false, error: 'full' });
    assert.deepEqual(await c.join('ZZZZZ-000'), { ok: false, error: 'missing' });
    assert.deepEqual(await c.create('number-memory' as never), { ok: false, error: 'bad' });
  });

  it('ends early on a knockout', () =>
    withServer({ matchMs: 20_000 }, async (port) => {
      const { a, b } = await pair(port);
      await startMatch(a, b);
      a.socket.on('verdict', (v) => a.socket.emit('answer', v.index + 1, solveSum(a.questions.get(v.index + 1)!)));
      a.socket.emit('answer', 0, solveSum(a.questions.get(0)!));
      const result = await until(() => b.room?.result, 'the knockout', 9000);
      assert.equal(result.reason, 'knockout');
      assert.equal(result.result, 'lose');
      assert.equal(result.power, 0);
    }));

  it('refuses old apps, bad names and too many connections or guesses', () =>
    withServer({ maxPerAddress: 2, maxBadCodes: 3 }, async (port) => {
      const refused = async (auth: Record<string, unknown>) => {
        const phone = new Phone(port, auth);
        return new Promise<string>((resolve) => phone.socket.once('connect_error', (e) => resolve(e.message)));
      };
      assert.equal(await refused({ v: 0 }), 'update');
      assert.equal(await refused({ name: 'Real Name' }), 'bad');
      assert.equal(await refused({ name: [0, 9999] }), 'bad');
      const a = new Phone(port);
      const b = new Phone(port);
      await Promise.all([a.connected(), b.connected()]);
      assert.equal(await refused({}), 'busy');
      for (let i = 0; i < 3; i++) await a.join('MANGO-100');
      assert.deepEqual(await b.join('MANGO-100'), { ok: false, error: 'slow' });
    }));

  it('tells the friend at once when a player goes out of the friend screen', async () => {
    const { a, b } = await pair(port);
    await startMatch(a, b);
    a.close();
    const left = Date.now();
    await until(() => b.room?.result, 'the result');
    assert.ok(Date.now() - left < FAST.graceMs / 2);
    assert.equal(b.room!.result!.reason, 'left');
    assert.equal(b.room!.result!.result, 'win');
    b.close();
  });

  it('matches two people at the same level, starts by itself, and offers a rematch', async () => {
    await withServer({}, async (port) => {
      const [a, b, c] = [new Phone(port), new Phone(port, { name: [1, 1] }), new Phone(port)];
      await Promise.all([a, b, c].map((p) => p.connected()));
      assert.deepEqual(await c.find('hard'), { ok: true });
      assert.deepEqual(await a.find(), { ok: true });
      assert.deepEqual(await a.find(), { ok: true }); // asking twice must not match someone with themselves
      await sleep(50);
      assert.equal(a.room, null);
      await b.find();
      const met = await until(() => a.room?.friend && a.room, 'someone to play');
      assert.equal(met.code, null);
      assert.deepEqual(met.friend!.name, [1, 1]);
      assert.equal(met.phase, 'lobby');
      await until(() => a.match && b.match, 'the match to start by itself');
      assert.equal(a.room!.game, b.room!.game);
      assert.deepEqual(a.match!.questions, b.match!.questions);
      assert.equal(c.room, null);
      const first = await until(() => a.room?.result && b.room?.result, 'the result');
      a.match = null;
      a.socket.emit('ready', true);
      b.socket.emit('ready', true);
      await until(() => a.match && a.match.id !== first.id, 'the rematch');
      [a, b, c].forEach((p) => p.close());
    });
  });

  it('frees the other player when someone goes before a quick match begins', async () => {
    await withServer({}, async (port) => {
      for (const goes of ['leaves', 'vanishes'] as const) {
        const [a, b] = [new Phone(port), new Phone(port)];
        await Promise.all([a.connected(), b.connected()]);
        await a.find();
        await b.find();
        await until(() => b.room, 'someone to play');
        if (goes === 'leaves') a.socket.emit('leave');
        else a.lose();
        await until(() => b.room === null, 'the room to close');
        assert.equal(b.match, null);
        await b.find();
        const c = new Phone(port);
        await c.connected();
        await c.find();
        await until(() => b.room && c.room, 'another match');
        [a, b, c].forEach((p) => p.close());
      }
    });
  });

  it('forgets people who stop looking or lose the connection', async () => {
    const server = createMatchServer(FAST);
    const port = await server.listen(0, '127.0.0.1');
    const [a, b, c] = [new Phone(port), new Phone(port), new Phone(port)];
    await Promise.all([a, b, c].map((p) => p.connected()));
    await a.find();
    const told = a.received.filter((m) => m.event === 'closed').length;
    a.socket.emit('leave');
    await until(() => a.received.filter((m) => m.event === 'closed').length > told, 'the server to confirm');
    await b.find();
    assert.equal(server.stats().waiting, 1);
    b.lose();
    await until(() => server.stats().waiting === 0, 'an empty queue');
    await c.find();
    await sleep(50);
    assert.equal(c.room, null);
    // Making a room ends the search too.
    await c.create();
    assert.equal(server.stats().waiting, 0);
    assert.deepEqual(await a.find('expert' as never), { ok: false, error: 'bad' });
    [a, c].forEach((p) => p.close());
    await server.close();
  });

  it('pairs up a crowd, leaving at most one person waiting', async () => {
    const server = createMatchServer({ ...FAST, meetMs: 5000 });
    const port = await server.listen(0, '127.0.0.1');
    const crowd = Array.from({ length: 41 }, () => new Phone(port));
    await Promise.all(crowd.map((p) => p.connected()));
    await Promise.all(crowd.map((p) => p.find()));
    await until(() => crowd.filter((p) => p.room).length === 40, 'everyone but one');
    assert.deepEqual([server.stats().rooms, server.stats().waiting], [20, 1]);
    crowd.forEach((p) => p.close());
    await until(() => server.stats().rooms + server.stats().sessions + server.stats().waiting === 0, 'nothing left');
    await server.close();
  });

  it('disconnects a phone that floods it', async () => {
    const a = new Phone(port);
    await a.connected();
    for (let i = 0; i < 150; i++) a.socket.emit('ready', true);
    await until(() => !a.socket.connected, 'the disconnect');
  });

  it('forgets everything when rooms close', () =>
    withServer({ roomIdleMs: 300 }, async (port) => {
      const { a, b } = await pair(port);
      await until(() => a.room === null && b.room === null, 'the room to expire', 1500);
      a.close();
      b.close();
    }));
});

it('leaves nothing in memory after everyone has gone', async () => {
  const server = createMatchServer(FAST);
  const port = await server.listen(0, '127.0.0.1');
  const { a, b } = await pair(port);
  await startMatch(a, b);
  a.close();
  b.close();
  await until(() => server.stats().rooms === 0, 'the room to close');
  // Only the two new MMRs stay, for up to two days, under random numbers.
  assert.deepEqual(server.stats(), { rooms: 0, waiting: 0, sessions: 0, addresses: 0, ratings: 2 });
  await server.close();
});

describe('MMR', { concurrency: true }, () => {
  const SECRET = 'a-secret-for-these-tests-only-000000';
  const mint = (mmr: number, id = `p${mmr}`, played = 10) => new Ratings(SECRET, 5).seal({ id, mmr, played, wins: 5 });
  const SETUP = { ratingSecret: SECRET };
  /** Player a answers one question right and b none, so a wins on time. */
  const aWins = async (a: Phone, b: Phone) => {
    a.match = b.match = null;
    const last = a.room?.result?.id;
    await startMatch(a, b);
    a.socket.emit('answer', 0, solveSum(a.questions.get(0)!));
    return until(() => a.room?.result && a.room.result.id !== last && b.room?.result && [a.room.result, b.room.result], 'results'); // prettier-ignore
  };

  it('goes up for the winner, and never below the start for a beginner', () =>
    withServer(SETUP, async (port) => {
      const { a, b } = await pair(port);
      assert.equal(a.rating!.mmr, START_MMR);
      assert.equal(a.room!.winWorth, 15);
      const [ra, rb] = await aWins(a, b);
      assert.deepEqual(ra.mmr, { from: 1000, to: 1015, counted: true });
      assert.deepEqual(rb.mmr, { from: 1000, to: 1000, counted: true });
      assert.deepEqual([a.rating!.mmr, a.rating!.played, a.rating!.wins], [1015, 1, 1]);
      assert.deepEqual([b.rating!.mmr, b.rating!.played, b.rating!.wins], [1000, 1, 0]);
      assert.equal(b.room!.friend!.mmr, 1015);
    }));

  it('is worth more against someone stronger, and costs them more', () =>
    withServer(SETUP, async (port) => {
      const { a, b } = await pair(port, 'math-rush', [mint(1150), mint(1350)]);
      assert.equal(a.room!.winWorth, winGain(1150, 1350));
      assert.ok(a.room!.winWorth! > b.room!.winWorth!);
      const [ra, rb] = await aWins(a, b);
      assert.ok(ra.mmr.to - ra.mmr.from > 15);
      assert.ok(rb.mmr.to < 1350 && rb.mmr.to > 1250);
    }));

  it('counts as a loss for whoever leaves, even if they missed the news', () =>
    withServer(SETUP, async (port) => {
      const old = mint(1200, 'leaver');
      const { a, b } = await pair(port, 'math-rush', [old, mint(1200, 'stayer')]);
      await startMatch(a, b);
      a.close();
      const won = await until(() => b.room?.result, 'the result');
      assert.ok(won.mmr.to > 1200);
      // Handing in the card from before the match doesn't undo it.
      const again = new Phone(port, { card: old });
      await again.connected();
      assert.ok(again.rating!.mmr < 1200);
      assert.equal(again.rating!.played, 11);
    }));

  it('ignores cards that are made up, changed or sealed by someone else', () =>
    withServer(SETUP, async (port) => {
      const real = mint(1500);
      const [body, seal] = real.split('.');
      const richer = Buffer.from(JSON.stringify(['p1500', 9999, 10, 5])).toString('base64url');
      const fakes = [
        `${richer}.${seal}`,
        `${body}.${seal.slice(0, -2)}`,
        body,
        '.',
        '',
        'x.y.z',
        { mmr: 9999 },
        new Ratings('another-secret', 5).seal({ id: 'p', mmr: 9999, played: 1, wins: 1 }),
      ];
      for (const card of fakes) {
        const phone = new Phone(port, { card });
        await phone.connected();
        assert.equal(phone.rating!.mmr, START_MMR, String(card));
        phone.close();
      }
      const honest = new Phone(port, { card: real });
      await honest.connected();
      assert.equal(honest.rating!.mmr, 1500);
    }));

  it('stops counting when the same two play each other too often in a day', () =>
    withServer({ ...SETUP, maxSamePair: 2, matchMs: 700 }, async (port) => {
      const { a, b } = await pair(port);
      await aWins(a, b);
      await aWins(a, b);
      const after = a.rating!.mmr;
      assert.equal(a.room!.winWorth, null);
      const [ra] = await aWins(a, b);
      assert.equal(ra.result, 'win');
      assert.deepEqual(ra.mmr, { from: after, to: after, counted: false });
      assert.equal(a.rating!.played, 2);
    }));

  it('never counts one player against themselves', () =>
    withServer(SETUP, async (port) => {
      const card = mint(1200);
      const { a } = await pair(port, 'math-rush', [card, card]);
      assert.equal(a.room!.winWorth, null);
    }));

  it('matches people close in MMR first, and anyone after a while', () =>
    withServer({ ...SETUP, meetMs: 5000, anyoneAfterMs: 900 }, async (port) => {
      const [low, high, near] = [mint(1000), mint(1900), mint(1040)].map((card) => new Phone(port, { card }));
      await Promise.all([low, high, near].map((p) => p.connected()));
      await low.find();
      await high.find();
      await sleep(100);
      assert.equal(low.room, null);
      await near.find();
      await until(() => low.room && near.room, 'the close pair');
      assert.equal(low.room!.friend!.mmr, 1040);
      assert.equal(high.room, null);
      const far = new Phone(port, { card: mint(1010) });
      await far.connected();
      await far.find();
      await until(() => high.room && far.room, 'anyone at all', 3000);
      assert.equal(high.room!.friend!.mmr, 1010);
    }));
});
