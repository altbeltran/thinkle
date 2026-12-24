import { createMatchServer } from './server';

/** Runs the server until it is told to stop. `ratingSecret` seals every player's MMR. */
export async function start(ratingSecret: string) {
  const port = Number(process.env.PORT ?? 8787);
  const server = createMatchServer({ trustProxy: process.env.TRUST_PROXY === '1', ratingSecret });

  await server.listen(port, process.env.HOST);
  console.log(`Thinkle match server on port ${port}`);

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      server.close().finally(() => process.exit(0));
    });
  }
}
