import { start } from './start';

// Without its own secret, anyone who has read this code could give themselves any MMR.
const secret = process.env.MATCH_SECRET ?? '';
if (secret.length < 32) {
  console.error('Set MATCH_SECRET to 32 or more random characters, and never change it: a new one resets every MMR.');
  process.exit(1);
}
await start(secret);
