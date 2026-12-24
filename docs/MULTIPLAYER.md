# Multiplayer

_23 December 2026. **Friend Match and Quick Match are built and run on the owner's computer. No server is online yet. Builds without one don't show either; they only show the starting MMR and the ranks.** MMR and ranks were added on 24 December 2026. Everything else on this page is still a proposal._

## What exists: Friend Match and Quick Match

| Part                                                                | Where                                                               |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Match rules, questions without answers, room codes, names, messages | `src/match/`                                                        |
| MMR and rank rules                                                  | `src/match/mmr.ts`                                                  |
| Server: rooms, clock, scoring, limits, sealed MMR cards             | `server/`                                                           |
| Connection and online switch in the app                             | `src/online/`, `src/store/online.ts`                                |
| Screens                                                             | `src/app/friend.tsx`, `src/app/quick.tsx`, `src/components/friend/` |

**How it behaves**

- Online play is off until the player reads what is sent and turns it on. It connects only while the friend screen is open.
- A code is one of 55 words and three digits, such as MANGO-428. An unused room closes after 10 minutes. One internet address gets 30 wrong codes a minute.
- **Quick Match** pairs people at the same level who are close in MMR, and picks the game. The allowed gap starts at 100 and widens while they wait; after 8 seconds anyone will do, so a small crowd isn't split up. The match starts by itself 2.5 seconds after both see each other.
- If one of them goes before the start, the other is put back in the queue. After 15 seconds of waiting the app offers a duel with a bot, clearly called a bot, and keeps looking meanwhile.
- The phone sends only which answer was tapped. The server decides if it was right, what it is worth and who won.
- Matches use the same kinds of questions as solo rounds. For "pop them all" the phone only tells the server whether the player popped the right ones, because which bubbles have the color is visible anyway. That is no easier to cheat than any other question.
- App and server must speak the same version (now protocol 4). An older app is asked to update.
- An answer that arrives before anyone could have read the question is held back until that moment, so a robot gains nothing from tapping early. It can still be always right.
- There is no speed bonus online, and both players get the same questions in the same order.
- Each player sees the other's student: hat, glasses, clothes, skin and hair as picked in the app. The server passes on only looks it knows, and they never touch the score.
- There is no database. Rooms, names and passes live in the server's memory; a restart ends running matches. For MMR, see below.

### MMR and ranks

- Everyone starts at 1,000. An even win gives +15, more against someone stronger, never less than +5. Quick Match and Friend Match both count. **Bots never do.**
- Losses are gentle at the start (−5 for an even match in Bronze) and equal to a win from Crystal up. A loss never takes away a rank you have reached, and a draw never costs anything. Leaving a match is a loss.
- Ranks: Bronze Brain 1000, Silver 1100, Gold 1250, Crystal 1450, Cosmic 1700, Legend 2000.
- Only the first 5 matches a day between the same two people count, so friends can't climb by trading wins. The app says so.
- In a simulation of 3,000 players, most reached Silver after about 20 matches and Gold by 100, and 6% were Legend after 400. Stronger players ended higher, but patience also climbs, because ranks are never lost. **[A]**
- **Where it is kept:** on the player's phone, on a card sealed with the server's `MATCH_SECRET`. A changed or made-up card is ignored. The server remembers updated cards for one to two days, under a random number, so an old card doesn't undo a loss.
- **Limits of that:** a new phone or a reinstall starts again at 1,000, and someone who saves an old card and waits more than two days could undo losses. That is fine for matching and fun, but **not for a public leaderboard or prizes**, which would need accounts and a database.

**Run it on your computer**, in two terminals:

```bash
npm --prefix server install   # once
npm --prefix server run dev   # match server, port 8787
npx expo start                # the app finds the server on the same computer
```

On a phone, use Expo Go or a development build on the same Wi-Fi, and allow port 8787 if Windows asks.

**Put it online** (not done): `npm --prefix server run build`, then `npm --prefix server start` on a machine with Node 22 or newer. Put HTTPS in front, because released Android apps refuse plain connections, and set `TRUST_PROXY=1` behind it. Set `MATCH_SECRET` to at least 32 random characters: the server won't start without it. Keep it private and never change it, because a new one resets every player's MMR. Build the app with `EXPO_PUBLIC_MATCH_URL=https://…`. Read "Before milestone 1 reaches the public" in [ROADMAP.md](ROADMAP.md) first.

**Measured on this computer** with `npm --prefix server run load`: 200 matches at once, 400 players, 40-second matches.

|                                  |                                           |
| -------------------------------- | ----------------------------------------- |
| Both phones agreed on the result | 200 of 200                                |
| Answer to verdict                | 99% under 4 ms, with no internet distance |
| Server work                      | 8% of one processor core, 113 MB memory   |
| Left in memory afterwards        | only the 400 MMRs, for one to two days    |

This is a development computer, not the $5 server, and not a 10-minute run. **Two real phones have not been tried.**

---

_The rest of this page is the plan the build came from, corrected where building it taught us something._

Labels: **[V]** page opened · **[S]** search results only · **[A]** our assumption · **[R]** recommendation. Simulated numbers come from our own simulation.

## Is the proposed stack suitable?

**Yes. React Native, Node.js, Socket.IO and PostgreSQL on one small Singapore server suit this game, including for players worldwide,** with one design condition: players must not wait for the network between questions.

Thinkle sends a few small messages a second. That is far lighter than an action game. The simulation puts 10,000 daily players at about **60 people in a match at the busiest moment** and 39 GB of traffic a month.

### Distance, and the fix

A 75-second match has about 40 questions **[A]**. Average ping from Singapore **[V]** [1]:

| Player in | Ping   | If every question waits for the server | If the next question is sent early |
| --------- | ------ | -------------------------------------- | ---------------------------------- |
| Manila    | 41 ms  | 1.6 s lost                             | none                               |
| Tokyo     | 78 ms  | 3.1 s lost                             | none                               |
| London    | 163 ms | 6.5 s lost                             | none                               |
| New York  | 220 ms | 8.8 s lost                             | none                               |
| São Paulo | 332 ms | **13.3 s lost**                        | about 3 s lost                     |

The app already pauses for 450 ms after a right answer. The server sends questions ahead, so that pause hides the trip. The app always shows the verdict for at least 200 ms, so the trip is free up to about 250 ms and costs the difference beyond that. These are server-to-server figures; phones on mobile data will be slower, so this must be measured on real phones. A second region is not needed at first.

## The real problem is empty queues, not technology

_Quick Match was built on 23 December 2026 at the owner's request, ahead of this advice. The numbers below still apply: with few players online, most searches will end with the bot offer._

Simulated Quick Match, three skill groups, 30% of players wanting a match **[A]**:

| Daily players | Matched with a person within 15 s, busiest hour | Quietest hours |
| ------------- | ----------------------------------------------- | -------------- |
| 200           | 10%                                             | 2%             |
| 1,000         | 38%                                             | 10%            |
| 3,000         | 71%                                             | 25%            |
| 10,000        | 96%                                             | 58%            |

Thinkle has no public players yet. **Quick Match would mostly find nobody.** So:

1. **Private matches with a room code come first.** They work with two people, and each invitation brings someone new.
2. Quick Match opens later, first in set hours ("Match Night"), when many people arrive together.
3. After 15 seconds, offer a **clearly labelled bot**. A bot is never presented as a person and never changes a rank. Using bots when pools are thin is accepted practice **[V]** [2].

## How a match works

```mermaid
sequenceDiagram
  participant A as Player A
  participant S as Server
  participant B as Player B
  A->>S: create room
  S-->>A: code, for example MANGO-428
  B->>S: join MANGO-428
  S-->>A: ready?
  S-->>B: ready?
  Note over S: picks the seed, starts its own clock
  S-->>A: question 1 and 2 (no answers inside)
  S-->>B: the same questions
  A->>S: question 1: option "49"
  Note over S: checks answer, time and order
  S-->>A: right, power +1, question 3
  S-->>B: rival's power +1
  Note over S: 75 s over, or a bar is empty
  S-->>A: result
  S-->>B: result
```

| Need                | Design                                                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Private match**   | Short code from a safe word list, expires after 10 minutes, limited guesses                                                                                                                 |
| **Quick match**     | One queue per level, matched by MMR in a range that widens while you wait; bot offer at 15 s                                                                                                |
| **Scoring**         | Server only, using the same rules as bot duels. The phone's own score is never read                                                                                                         |
| **Clock**           | Server time. The phone only displays it                                                                                                                                                     |
| **Live scoreboard** | Sent after each answer; the existing tug-of-war bar shows it                                                                                                                                |
| **Lost connection** | Match keeps running. Return within 15 s and the server sends the full state. After that the player who stayed wins, and nobody is scolded                                                   |
| **Rematch**         | Both tap yes; same room, new seed                                                                                                                                                           |
| **History**         | _Later._ Result and per-question answers. Answers deleted after 30 days, results kept                                                                                                       |
| **Ranking**         | Built with a simpler Elo rule, see above. _Later, with accounts:_ Glicko-2 **[R]**, because it copes with new players and long breaks. Ranked games only; no rank is shown until 10 matches |
| **Fairness**        | Both players get the same questions in the same order. Plus gives nothing here                                                                                                              |

Socket.IO can restore a dropped connection and missed messages, but its own guide says this may fail and the app must still resend state **[V]** [3]. Restoring works in memory or with Redis Streams, **not with the ordinary Redis adapter**, so that choice matters when a second server is added. Phones connect by WebSocket only, which avoids sticky sessions **[V]** [4].

### Which games

| Group | Games                                                       | Ranked?                                                                                                                |
| ----- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| First | Sum Sprint, Rainbow Math, Hue Hunt, Ink Trick, Pattern Path | Yes                                                                                                                    |
| Later | Digit Vault, Star Snap                                      | **Friendly only.** The phone must be told the number or stars to show them, so a modified app could remember perfectly |

## Cheating

A maths bot will always be possible: the question is on the screen. The aim is to make cheating dull and to keep it out of the top places.

1. Server questions, server answers, server clock (stops edited scores completely).
2. Answers faster than a person can read are held back (built). Flagging answers that are too regular comes with ranks.
3. Ranked play needs a genuine app: Play Integrity (10,000 checks a day by default **[V]** [5]) and Apple's App Attest.
4. Leaderboard places are reviewed by looking at stored answers before any trophy is given.
5. Two accounts that only play each other earn no rank.
6. **No cash prizes.** This is the strongest control, because it removes the reason.

App checks cannot stop someone using a second phone.

## Data

`players` (random id, generated name, look, created), `matches`, `match_answers` (30 days), `ratings`, `seasons`. No email, real name, contacts, location or chat.

Names are **generated from safe word lists** ("Clever Mango"). That removes name moderation and most child-safety risk.

## Monthly cost

Prices from provider pages on 23 December 2026. $1 = ₱64.27.

| Stage                                | What                                                                              | Per month                           |
| ------------------------------------ | --------------------------------------------------------------------------------- | ----------------------------------- |
| Building                             | Runs on your computer                                                             | **₱0**                              |
| Closed test                          | 1 GB server $5 **[V]** [6], Supabase Free **[V]** [7], domain about $1 **[A]**    | **about $6 (₱390)**                 |
| Launch, to about 3,000 daily players | 2 GB server $10, Supabase Pro $25, domain                                         | **about $36 (₱2,310)**              |
| 10,000 daily players                 | Two 4 GB servers $40, Supabase Pro $25, Redis about $15 **[A]**, Expo $19, domain | **about $100 (₱6,430)**             |
| 100,000 daily players                | More servers and a larger database                                                | **$250 to $500, a rough guess [A]** |

Server sizes are assumptions until load-tested; we found no trustworthy figure for connections per small server. Supabase Free pauses after a week without use **[V]** [7], which is why launch moves to Pro.

| Singapore, 2 GB | Vultr   | Linode | DigitalOcean | AWS Lightsail | Hetzner           |
| --------------- | ------- | ------ | ------------ | ------------- | ----------------- |
| Per month       | **$10** | $12    | $12          | $12           | €15.99 before tax |

Sources **[V]** [6]. Hetzner, often the cheapest in Europe, is not in Singapore.

**Stay on the $5 stage until real players justify more.**

## Tests before anyone else plays

- Rules: same seed gives the same match on phone and server; no question sent out contains its answer.
- Server: wrong order, late, repeated and impossible answers are refused.
- Connection: drop at the countdown, mid-question and at the final second.
- Load: 200 pretend matches at once on the $5 server for 10 minutes.
- Phones: two real phones on mobile data in different cities.

## Not verified

Connections per small server; Socket.IO on real phones with Expo SDK 58 (it works in the browser and the Android bundle builds); whether Play Integrity or App Attest has any price; the minimum number of players a 1-v-1 queue needs (our table is a model).

## Sources

1. [WonderNetwork, pings from Singapore](https://wondernetwork.com/pings/Singapore)
2. [Naavik, guide to matchmaking](https://naavik.co/digest/guide-to-matchmaking/)
3. [Socket.IO, connection state recovery](https://socket.io/docs/v4/connection-state-recovery)
4. [Socket.IO, using multiple nodes](https://socket.io/docs/v4/using-multiple-nodes/); [React Native guide](https://socket.io/how-to/use-with-react-native)
5. [Play Integrity setup](https://developer.android.com/google/play/integrity/setup); [App Attest](https://developer.apple.com/documentation/devicecheck/preparing-to-use-the-app-attest-service)
6. Server prices: [Vultr](https://api.vultr.com/v2/plans?type=vc2&per_page=500), [Linode](https://api.linode.com/v4/linode/types), [DigitalOcean](https://www.digitalocean.com/pricing/droplets), [Lightsail](https://aws.amazon.com/lightsail/pricing/), [Hetzner](https://www.hetzner.com/cloud/regular-performance)
7. [Supabase pricing](https://supabase.com/pricing); [Realtime message counting](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages); [anonymous sign-in limits](https://supabase.com/docs/guides/auth/auth-anonymous)
8. Alternatives: [Colyseus](https://colyseus.io/pricing/), [Nakama](https://github.com/heroiclabs/nakama), [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)
