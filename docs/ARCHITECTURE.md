# Architecture

_23 December 2026. Part 1 describes what exists. It now includes Friend Match and Quick Match, which run on the owner's computer only. **Parts 2 to 4 are the proposal; [CHANGELOG.md](CHANGELOG.md) says what was built from it.**_

## 1. What exists today

| Area                             | State                                                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| App                              | React Native 0.88, Expo SDK 58, TypeScript, Expo Router; about 32,600 lines in `src/`, and 4,100 more of tests    |
| Village                          | The first screen since 24 December. See [THINKLE_WORLD_ARCHITECTURE.md](THINKLE_WORLD_ARCHITECTURE.md)            |
| Games                            | 7, all offline; 5 can also be played against a friend                                                             |
| Modes                            | Rush, Story, duels against bots, daily workout and challenge, own workouts                                        |
| Progress                         | XP, levels, streaks, 16 badges, up to 2,000 rounds of history, backup file                                        |
| Money                            | Thinkle Plus, one payment through the app store. **Not yet tested with a real purchase**                          |
| Storage                          | On the device only (AsyncStorage)                                                                                 |
| Match engine                     | `src/match/`: plain TypeScript used by bot duels, the app and the server                                          |
| Server                           | `server/`: Node.js and Socket.IO, for Friend Match and Quick Match. Everything in memory. **Not online anywhere** |
| MMR and ranks                    | On the phone, on a card sealed by the match server                                                                |
| Accounts, database, leaderboards | **None**                                                                                                          |
| Tests                            | 307 in Jest and 27 for the server; none drive the screens                                                         |

### What helps

- **The rules are separate from the screens.** Puzzle making, scoring, duel rules and progression are plain TypeScript. We ran five of the puzzle makers and the duel rules in ordinary Node.js without changing them.
- **Puzzles can be repeated exactly.** The same seed gave the same 40 questions twice in all five games. Two players can get an identical match.
- **Puzzle making is cheap.** One laptop core made at least 220,000 puzzles a second.
- **A duel already exists.** The tug-of-war, combo hits, 75-second clock and result screen can be reused with a person in place of the bot.

### What got in the way

| Finding                                                                                                                           | Why it matters                                                        | Fix                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Questions contain their answers. Sum Sprint's includes `answer`; every round includes `correctId`; Pattern Path includes the rule | Sending one to a phone would hand it the solution                     | **Done.** The server sends a version with only named safe fields (`src/match/questions.ts`)               |
| The duel screen runs the match itself (651 lines in `src/app/duel/[rival].tsx`)                                                   | A server needs the same logic                                         | **Done** for the rules (`src/match/tug.ts`, `match.ts`). The bot's timing stays in the screen             |
| Progress lives on the phone and backups can be edited                                                                             | It can never decide a public rank                                     | Online rank, trophies and items live only on the server                                                   |
| `src/games/registry.ts` refers to a colour type from the theme                                                                    | Harmless today (a type only), but it is a link from rules to app code | Left as it is: it disappears when the server is built                                                     |
| There are no screen-level tests                                                                                                   | Online play adds many failure states                                  | **Partly done.** Tests cover the connection code and server; screens were checked by hand in two browsers |

## 2. Where the brief conflicts with promises already made

These need a decision, because the app says them to players today.

| Promise in the app now                         | What the brief adds                   | Proposed answer                                                                                                                                  |
| ---------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| "Nothing is collected. No accounts, no server" | Accounts, match history, leaderboards | Online play is **off until the player chooses it**. Offline play stays exactly as it is. The privacy policy and store forms change before launch |
| "No subscriptions, just one optional purchase" | Premium subscription                  | Do not add one now. If ever, Plus owners keep everything they bought                                                                             |
| Plus includes 24 looks, "nothing random"       | Cosmetics sold for Gems               | New seasonal items only. Nothing in Plus is resold                                                                                               |
| "No ads"                                       | Sponsors and brands                   | A named tournament sponsor, never ads during play                                                                                                |
| No public chat; safe for all ages              | Friends, communities, wallets         | Friend codes and preset messages only. Wallets on a separate adults-only website                                                                 |

## 3. Proposed ecosystem

```mermaid
flowchart TB
  subgraph Phone["Thinkle app"]
    UI["Screens"] --> Rules["Shared rules<br/>puzzles, scoring, match engine"]
    UI --> Local[("Offline progress")]
    UI --> Net["Online module<br/>(only if switched on)"]
  end
  subgraph Server["One small server, Singapore"]
    API["Web API<br/>identity, profiles, history"]
    Match["Match service<br/>Socket.IO, server clock and scoring"]
    Rules2["The same shared rules"]
    Match --> Rules2
  end
  DB[("PostgreSQL")]
  Net <--> Match
  Net --> API
  API --> DB
  Match --> DB
  DB -. "later, only past a gate" .-> Coll["Collectibles service<br/>(separate)"]
```

**Rules that keep it healthy**

1. The phone sends _what was tapped_. The server decides if it was right, what it is worth and who won.
2. Offline play never needs the server. If the server is down, only online matches stop.
3. Shared rules never import React Native, networking, payments or blockchain code.
4. Match service never knows about Plus, items or wallets, so money cannot affect a match.
5. One program at first. Split it only when load tests say so.

### Folders

```
src/games, src/duel      rules, used by the app and the server (as today)
src/match/               match engine: plain TypeScript, no React
src/online/              connection to the match server
src/world/               village rules: resources, rewards, buildings, workshop, lab, market, quests
src/monsters/            creature rules: who is free, friendship, growing, who is out today
src/components/friend/   friend match screens
server/                  its own package.json; imports src/games, src/duel and src/match
```

No separate repository and no monorepo tool are needed for one app and one server.

## 4. Decisions

| #   | Decision                                                                                                                                                             | Why                                                                                                                                     | Alternative not chosen                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Friend matches by room code before public matchmaking                                                                                                                | Useful with two players; Quick Match is not (see [MULTIPLAYER.md](MULTIPLAYER.md))                                                      | Quick Match first                                                                                                                   |
| 2   | Node.js + Socket.IO on one small server                                                                                                                              | Matches your direction, light traffic, official React Native guide                                                                      | Colyseus (good, adds a framework), Nakama (more to run), Cloudflare Durable Objects (best fallback if running a server is a burden) |
| 3   | PostgreSQL; Supabase as the host                                                                                                                                     | Standard database, so leaving is possible                                                                                               | Supabase Realtime for matches: about $204 a month in messages at 10,000 daily players, and it cannot check answers by itself        |
| 4   | Our own guest identity first: a random pass, no email. Friend Match's pass comes from the server and is forgotten with the room, so there is no lasting identity yet | Nothing personal to collect; avoids Supabase's sign-in limit of 30 an hour per internet address, which shared mobile networks could hit | Supabase anonymous sign-in                                                                                                          |
| 5   | Server owns ranks, trophies and items; phone owns offline progress                                                                                                   | Neither can corrupt the other                                                                                                           | Syncing everything                                                                                                                  |
| 6   | No blockchain library in the app or the match server                                                                                                                 | See [BLOCKCHAIN.md](BLOCKCHAIN.md)                                                                                                      | Wallet SDK in the app                                                                                                               |

Prices and limits behind these decisions are sourced in MULTIPLAYER.md.
