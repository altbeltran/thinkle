# Roadmap

_Updated 24 December 2026._

## Thinkle World

| Phase | What                                                                                                                | State                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **0** | Look at the app, choose the design                                                                                  | **Done:** [THINKLE_WORLD_ARCHITECTURE.md](THINKLE_WORLD_ARCHITECTURE.md)                                          |
| **1** | Village as the first screen, five tabs, four resources, rewards from every mode, castle levels, fog, saving, backup | **Built.** Tested on a computer only                                                                              |
| **2** | Mine, Workshop, Lab and Market with real jobs, Academy levels, 12 decorations, a park, quests                       | **Built.** Tested on a computer only                                                                              |
| **3** | Creature collection, friendship, growing, a companion, creatures in the village, all-new artwork                    | **Built.** Tested on a computer only ([MONSTER_SYSTEM.md](MONSTER_SYSTEM.md))                                     |
| **4** | Lasting profiles, friends, village visits, leaderboards, guilds                                                     | Next. Needs your approval: a hosted server and a database cost money every month, and the privacy promise changes |
| **5** | Seasons and events                                                                                                  | After Phase 4                                                                                                     |

**Before Phase 4, try the app on a real Android phone.** Phases 1 to 3 have only run on a computer. If the village is slow on a phone, that is cheaper to fix now ([PERFORMANCE_GUIDELINES.md](PERFORMANCE_GUIDELINES.md)).

## Online play and business

_23 December 2026. **Milestone 0 has started. Milestone 1 and the queue from milestone 2 are built but not public.** The rest is a proposal waiting for approval. Milestones 2 and 3 are the online half of World phases 4 and 5._

Each milestone must be fun and complete by itself, so stopping after any of them is fine. All thresholds are our recommendations.

### Order

| #     | Milestone                                                                                                                      | Size | Move on when                                            | Stop or rethink if                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------ | ---- | ------------------------------------------------------- | ----------------------------------------------------- |
| **0** | **Release what exists.** Real purchase test, store release                                                                     | S    | The app is public                                       |                                                       |
| **1** | **Friend Match.** Play a person by room code. _Built; needs two real phones and a server_                                      | L    | 30% of testers play a second friend match within a week | Under 10% after 100 testers                           |
| **2** | **Quick Match and ranks.** Queue, labelled bot offer, MMR and ranks: _built, not public._ Leaderboard and history: not started | M    | 1,000 daily players for a month                         | Most searches still end with a bot after Match Nights |
| **3** | **Seasons.** Profiles, trophies, friend codes, free-entry tournament                                                           | L    | 20% of online players come back for a second season     | A season does not lift return visits                  |
| **4** | **Gems and seasonal looks**                                                                                                    | M    | Income covers servers three months running              | Players save Gems and buy nothing                     |
| **5** | **On-chain trophies**, for adults, on a separate site                                                                          | L    | Gate in [BLOCKCHAIN.md](BLOCKCHAIN.md)                  | Any gate condition fails                              |
| **6** | **Marketplace**                                                                                                                | XL   | Licensed partner and legal approval                     | Default: do not build                                 |
| **7** | **Token**                                                                                                                      |      | Seven questions in the owner's token study              | Default: do not build                                 |

Compared with the brief, leaderboards wait until there are players to fill them, and public matchmaking moves behind friend matches.

## The highest-value milestone: Friend Match

**One person taps "Play a friend", shares a code, and both race on the same questions.**

Why this one:

- It works with two players, so it does not need an audience first.
- Each match can introduce someone new, which matters because paid installs cost far more than they return.
- It builds everything competitive play needs later: server scoring, clock, reconnecting and identity.
- It can be built and tested on your computer at no cost.

### What it includes

1. A shared match engine, taken out of the duel screen, with bot duels moved onto it.
2. Question versions that contain no answers.
3. A small Node.js and Socket.IO server that imports the same rules.
4. Guest identity with a generated name, created only when someone chooses to play online.
5. Create, share and join a room; ready check; live tug-of-war; result; rematch.
6. Reconnecting within 15 seconds.
7. Five games: Sum Sprint, Rainbow Math, Hue Hunt, Ink Trick, Pattern Path.
8. Limits, message checks, tests, and updated documents.

### What it leaves out

Public queue, leaderboards, friends list, chat, Gems, blockchain. Results are kept in memory, so **no database is needed yet.**

### Done means

| Goal                                                      | State on 23 December 2026                      |
| --------------------------------------------------------- | ---------------------------------------------- |
| Two browsers finish a match with matching results         | Done                                           |
| Two phones do the same                                    | **Not tried**                                  |
| An altered app cannot change its score                    | Done: it can only send which answer was tapped |
| Closing the app mid-match and returning works             | Done in the browser; **not tried on a phone**  |
| Games, Story, bot duels and Plus work with the server off | Done                                           |
| The 168 earlier tests pass, plus new ones                 | Done: 196 app tests and 20 server tests        |

## Priorities inside the code

1 to 5 are done. 6 is half done: the load test ran on a computer, not on a small server.

1. Match engine shared by bot duels and online play
2. Answer-free questions
3. Server rooms, clock and scoring
4. Reconnecting
5. App screens and identity
6. Load test and real-phone test

## Before milestone 1 reaches the public

- Privacy policy, in-app privacy page and store data forms updated, because "no server" stops being true.
- Legal check on children playing online ([SECURITY.md](SECURITY.md)). **Quick Match raises the stakes: it pairs children with strangers.** There is no chat and names are made up, but the Google Families and UK rules listed there need an answer first.
- A server account in your name, about $5 a month. Not needed for building.

## Decisions for you

| #   | Question                                                               | Recommended                                                                                       |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 1   | Build Friend Match next?                                               | **Decided: yes, built**                                                                           |
| 2   | Keep online play optional, with generated names and no chat?           | Yes                                                                                               |
| 3   | Leave NFTs, marketplace and token out until their gates are passed?    | Yes                                                                                               |
| 4   | Keep "no subscriptions" as a promise?                                  | Yes                                                                                               |
| 5   | Do you have a licence for the animal artwork?                          | **Settled:** replaced by our own artwork. The old pictures are still in the public GitHub history |
| 6   | Should the repository become private before the server code is pushed? | **Settled:** it stays public. The server needs a secret of its own, which is never in the code    |
