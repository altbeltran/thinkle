# Thinkle

**Play. Think. Discover.** — a bright, friendly brain-games app by **Momentra Labs**.

Thinkle is a small game world built on short brain games. Every round of color, focus, math, memory or logic
earns something for a floating village. You are a student, a boy or a girl you put together yourself, and Mo, a small
pink brain, floats along to help. There is also a story adventure and friendly duels against rival bots. It works fully offline: no accounts, no chat, no ads and no tracking.
Every game is free; one optional purchase, **Thinkle Plus**, adds more story, rivals and extras.

Built with **React Native + Expo + TypeScript** and **Expo Router**.

**Online matches** (Quick match with anyone, or a friend by room code) are built but not online yet: they need the
match server in `server/`, and builds without one don't show them. See [docs/MULTIPLAYER.md](docs/MULTIPLAYER.md). The village's design,
and what comes next, is in [docs/](docs/README.md).

---

## Contents

- [Features](#features), and [the complete list with every number](docs/FEATURES.md)
- [The village](#the-village)
- [The games](#the-games)
- [Play modes](#play-modes)
- [Progression](#progression)
- [Thinkle Plus](#thinkle-plus)
- [Safety, privacy and accessibility](#safety-privacy-and-accessibility)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Scripts and quality checks](#scripts-and-quality-checks)
- [Building an installable app (EAS)](#building-an-installable-app-eas)
- [Design system](#design-system)

---

## Features

The most important ones. **Every feature and mechanic, with its numbers, is in [docs/FEATURES.md](docs/FEATURES.md).**

- **Thinkle Village:** the first screen is a floating world you can drag. Play to earn gold, wood, stone and
  crystals, raise your castle, and watch the fog lift from new islands. Make decorations for your park, research
  stronger abilities and finish Mo's quests.
- **7 brain games** across five skills: Colors, Focus, Math, Memory and Logic.
- **Rush:** every game is played against a survival clock that refills on right answers. Refills shrink as
  you go and difficulty sets how generous they are, so every round eventually ends.
- **Story mode — "Clear the Brain Fog":** 5 lands and 2 bonus lands, 60 levels and 180 stars. Win four castle keys
  from the mini-bosses, open Brain Fog Castle and clear the Brain Fog, the one final boss.
- **Duels vs bots:** race a rival bot in the same game. You can watch the bot think and answer its own
  questions live, beside your own board.
- **MMR and ranks** against real people: every win moves you up, from Bronze Brain to Legend Brain.
- **Daily brain workout** (3 games a day) and a **daily challenge**, each with bonus XP.
- **XP, levels, streaks, 16 badges** and personal bests per game and mode.
- **Difficulty that grows as you play:** each game ramps up within a round (see below).
- **An opening film and a guide for new players:** 82 seconds of 3D animation, with a storyteller, its own music and
  subtitles, about how the fog came to Thinkle. Then three tiny puzzles to wake Mo, and Mo pointing the way to the first
  game, the first castle upgrade and the story. All of it can be skipped, and the film can be watched again. With reduce
  motion on, it is a set of still pages instead.
- **Playful, responsive UI:** squishy buttons, a bouncing tab bar, a tappable student with jokes and fun facts,
  confetti, sounds and haptics — all calmer with reduce motion.
- **Your student:** pick boy or girl, skin, hair and hair color when you start, and change them any time. Always free.
- **Wardrobe:** hats, glasses, school colors and shoes, all visible, never random.
- **Backup file:** save progress to a file and load it on another phone. No account needed.
- **Fits small phones:** game screens are laid out to fit an iPhone SE–sized screen without scrolling.

## The village

**Play → Earn → Build → Expand → Collect.** Each skill earns one resource: math gives gold, memory gives wood, logic and focus
give stone, colors give crystals. Raising the castle clears the fog from the next islands.

- Building is instant. There are no timers, nothing is lost while you are away, and nothing here costs real money.
- Some buildings are doors into the app (Academy, Arena, Sanctuary, Hall, Garden). Everything behind them is also on the
  tabs, so the castle never locks it. The Academy also makes every round earn more as it grows.
- Four more do something new: the **Crystal Mine** adds crystals to every round, the **Workshop** makes decorations, the
  **Market** swaps resources at a fixed rate, and the **Research Lab** makes your abilities last longer in solo play.
- **Quests** are three small goals. They never run out of time.
- **Creatures** you know stand on the islands, and one can walk with you.
- The sky follows the time of day.
- The village never affects a match or a duel.

The rules are in `src/world/`, with one small file for each topic. The artwork is original and made by code:

```bash
node tools/village-art/render.mjs            # every picture, over 6 minutes
node tools/village-art/render.mjs monsters   # all creatures
node tools/village-art/render.mjs castle     # one of them
```

It needs Google Chrome; set `CHROME` to its path if it isn't in the usual Windows folder. See [docs/VILLAGE_BUILDING_SYSTEM.md](docs/VILLAGE_BUILDING_SYSTEM.md).

The opening film uses the same models, with a moving camera. Its shots are in `film/shots.mjs` and its music in
`film/score.mjs`. Making it also needs [ffmpeg](https://ffmpeg.org) and a graphics card:

```bash
node tools/village-art/film/film.mjs --workers=2   # every frame, into .film (about half an hour; it continues where it stopped)
node tools/village-art/film/film.mjs 5-muddle --stills=5 --size=270x480 --again   # a quick look at one shot
node tools/village-art/film/cut.mjs                # frames and music into assets/video/opening.mp4
node --no-warnings tools/village-art/film/voice.mjs   # records the storyteller, and puts the voice into the film
```

The storyteller is made with [ElevenLabs](https://elevenlabs.io), so that last step needs your own key. It asks for the
key in the terminal, hides it, and never saves it. Recordings are kept in `film/voice`, so only changed lines are
recorded again. The voice sometimes says a word twice; the tool warns about that, and `film/voice/cuts.json` says what
the film leaves out of a recording. The words come from `src/story/opening.ts`. ElevenLabs' free plan does not allow commercial use; its
paid plans do.

## The creatures

28 creatures were lost in the gray fog. Set them free in the story, or play 10 rounds of a skill to meet five more.

- Playing the games a creature likes makes you better friends. Friendship never falls.
- With enough friendship and a few resources it grows. Each has three looks, and you choose which one it wears.
- What a creature needs is always shown. There is no luck, nothing to buy, and creatures never help in a match or a battle.

The rules are in `src/monsters/`. See [docs/MONSTER_SYSTEM.md](docs/MONSTER_SYSTEM.md).

## The games

| Game             | Skill  | What you do                                                                       | What joins in as you get better                                                                                                                                                                       |
| ---------------- | ------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hue Hunt**     | Colors | Pop the bubble Mo asks for in the pond.                                           | More bubbles, pop them all, avoid colors, and mix two paints.                                                                                                                                         |
| **Ink Trick**    | Focus  | Drag a color word into the pot named after its ink, or tap the pot.               | Six **ink levels**: Classic → Sneaky dots (the paint in the pots lies) → Flip! (name the word) → Paint splash (name the paint) → Double trouble (top or bottom word) → Ink storm (all mixed, 5 pots). |
| **Sum Sprint**   | Math   | Fill the gap on the stadium board.                                                | Longer sums, a missing number, a missing sign, and two tiles that make a total.                                                                                                                       |
| **Rainbow Math** | Math   | Solve the sum on the card in the right color.                                     | Color codes, where every paint is worth a number, and a jar to fill drop by drop.                                                                                                                     |
| **Digit Vault**  | Memory | Remember a code, then open the vault lock by lock. A spare key forgives one slip. | Longer codes, digits shown one at a time, and codes typed backwards.                                                                                                                                  |
| **Pattern Path** | Logic  | Put in the missing stepping stone so Mo can hop across.                           | Shape patterns, and finding the one stone that is wrong.                                                                                                                                              |
| **Star Snap**    | Memory | Tap where the stars were and draw your constellation.                             | Eight **sky levels**: bigger skies, clouds, stars in order, a sky that turns, and fog.                                                                                                                |

Mistakes are never shamed: wrong answers get a gentle wobble, the right answer is shown, and the game moves on.

## Play modes

- **Rush** — start with 15 seconds; every right answer adds time back, but each refill is a little smaller
  and the clock drains faster as you level up. Your student runs to a flag at your best score, and every
  seventh question is **golden**: it counts double. That is a fixed rhythm, never luck.
- **Story** — each level is a battle against a foggy monster with its own goal and timer. A countdown warns
  of the next **fog attack**, which takes 3–5 seconds; every right answer hits the monster and wins time back.
- **Duel** — a 75-second race against a rival bot. Rivals: **Smudge** (Rookie), **Splish** (Speedy),
  **Echo** (Sharp) and **Count Jumble** (Champion), unlocked one after another.

### Story lands

1. **Rainbow Meadow**
2. **Number Falls**
3. **Echo Caves**
4. **Starlight Peaks**
5. **Brain Fog Castle**

Bonus lands, with a Filipino theme and peso puzzles (jeepney fares, sari-sari store totals and change):

6. **Fiesta Land**
7. **Lantern Bay**

**The goal:** each of lands 1 to 4 hides a castle key (Color, Number, Memory, Star). All four open Brain Fog Castle.

- Story lands have 10 levels. Level 5 is a mini-boss on the way: Bolt or Captain Swoop, the
  Brain Fog's two helpers. Level 10 is the mini-boss with the key. In the castle, level 10 is the final boss.
- Bonus lands have 5 levels and end in a mini-boss.
- The levels are in `src/story/storyLands.ts` and `bonusLands.ts`; the goal and keys are in `src/story/goal.ts`.
  Level ids are saved on phones, so never rename one.

Every level gives up to 3 stars, and each land has its own cast of monsters —
Smudge, Grizzle the Gray, Splish, Tally, Count Jumble, Fogwing, Nod, Snorvel, Gloomlet and more.

## Progression

- **XP and levels** with friendly level titles.
- **Day streaks** (can be hidden in Settings — nothing is lost).
- **16 badges** — tap one on the Profile screen to see how to earn it.
- **Personal bests** per game in Rush.
- **Weekly XP chart** and recent game history.

## Thinkle Plus

One payment, kept for good on the buyer's store account. No subscription, no ads.

| Always free                                                                                   | With Plus                                             |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| All 7 games at every difficulty, unlimited rounds                                             | Story lands 3–5 and both bonus lands (40 more levels) |
| Story lands 1 and 2; rivals Smudge and Splish                                                 | Rivals Echo and Count Jumble                          |
| Daily workout and challenge, abilities, badges, personal bests                                | My workout: build and play your own workouts          |
| Every skin and hair choice, a few hats and glasses, recent rounds, backup file, score sharing | 24 more looks, full history with weekly trends        |

- Anyone who opened a land or rival before Plus existed keeps it.
- Plus is mentioned where something is part of it, and once after saving the last free land. Never during a round,
  after a loss, or as a pop-up.
- The store decides who owns Plus (`src/lib/purchases.ts`, `src/plus/`). It works offline afterwards, and progress
  resets and backup files never touch it.
- Purchases need a development or store build; they can't run in Expo Go. In development, the Plus screen has a
  preview switch. The **preview** build profile opens Plus for everyone, so test APKs aren't locked.

## Safety, privacy and accessibility

Thinkle was designed to be safe for all ages:

- **No accounts, no registration, no database.** All progress is stored only on the device.
- **Online play is optional and off by default.** It uses made-up names from word lists, has no chat, and the match server
  has no database. MMR is saved on the phone, sealed by the server.
- **No public chat or messaging.** No personal information is collected.
- **No gambling mechanics, loot boxes or manipulative engagement patterns.**
- **Never shames** low scores or missed days.
- **Color is never the only cue:** optional color-helper symbols add a shape to every color, and all answers
  have text labels.
- **Reduce motion** is respected (device setting or in-app toggle); animations never get in the way of play.
- **Screen readers:** every control and game board has descriptive labels.
- Sounds respect the iOS silent switch; haptics can be turned off.

## Tech stack

| Area            | Choice                                                                                 |
| --------------- | -------------------------------------------------------------------------------------- |
| Framework       | [Expo](https://expo.dev) SDK 58, React Native 0.88, React 19 (React Compiler enabled)  |
| Language        | TypeScript                                                                             |
| Navigation      | [Expo Router](https://docs.expo.dev/router/introduction/) (file-based, typed routes)   |
| State           | [Zustand](https://github.com/pmndrs/zustand) with AsyncStorage persistence             |
| Animation       | React Native Reanimated 4                                                              |
| Graphics        | Pictures made by our own code, react-native-svg, expo-image, lucide-react-native icons |
| Audio / haptics | expo-audio, expo-haptics                                                               |
| Video           | expo-video (the opening film)                                                          |
| Purchases       | expo-iap (Google Play and App Store)                                                   |
| Fonts           | Nunito (via @expo-google-fonts)                                                        |
| Match server    | Node.js, Socket.IO (`server/`, optional)                                               |
| Testing         | Jest (jest-expo); Node's test runner for the server                                    |
| Builds          | EAS Build                                                                              |

## Project structure

```
src/
  app/                 Screens (Expo Router — every file is a route)
    (tabs)/            World (home), Play (games), Monsters, Battle (arena), Profile (progress)
    story.tsx          The story map
    settings.tsx       Settings
    game/[id].tsx      A game round (any mode)
    battle/[level].tsx A story battle
    duel/[rival].tsx   A duel vs a rival bot
    rivals.tsx         Pick a rival, a game, and start a duel
    friend.tsx         Play a friend online
    quick.tsx          Play anyone online
    plus.tsx, wardrobe.tsx, my-workout.tsx, history.tsx, privacy.tsx
    opening.tsx        How it all began (new players, and again from Story)
    onboarding.tsx     The welcome: choose a student, wake Mo
    results.tsx, victory.tsx, duel-result.tsx, student.tsx
  components/
    game/              Game screen pieces (HUD, answer buttons, countdown, layout)
      bodies/          One component per game
    story/             Story scenes, land maps and the creature pictures
    monsters/          The collection: tiles, panel, companion
    duel/              Rival lane and duel cards
    friend/            Friend match screens
    world/             The village: map, camera, signs, top bar, panels
    ui/                Design-system components (Button, Card, Screen, Bouncy, PopIn, …)
    student/           Choosing a student, and the map of its picture parts
    opening/           The opening film, its still pages, and waking Mo
    guide/             Mo's hints for new players, and the pointing hand
    Student.tsx        The player's student, with Mo floating along
    Mo.tsx             Mo the brain
  games/
    logic/             Pure game logic: round generators and difficulty ramps
    registry.ts        Game catalogue
    scoring.ts, rush.ts, timer.ts
  world/               Village rules: resources, rewards, buildings, workshop, lab, market, quests, map
  monsters/            Creatures: who they are, who is free, friendship, growing
  story/               Chapters, levels and rules, and the words of the opening story
  guide/               What a new player is shown next, and the three puzzles that wake Mo
  duel/                Rivals, rules and bot questions
  match/               Match rules shared with the server: questions, scoring, codes, names
  online/              Connection to the match server
  progression/         XP, levels, daily workout/challenge, badges, own workouts, long history
  plus/                What is part of Plus, and who owns it
  student/             How a student can look, and which looks are free
  backup/              Reading and writing backup files
  store/               Zustand stores (progress, village, settings, story, duel, session)
  hooks/               Shared hooks (reduced motion, compact layout, game clock)
  lib/                 Feedback (sounds, haptics) and navigation helpers
  theme/tokens.ts      Colors, spacing, type scale, radii, shadows
  __tests__/           Unit tests
assets/                App icon, splash, images, sounds and the opening film
scripts/               Sound generation script
tools/village-art/     Makes the village, creature and student pictures and the opening film (never part of the app)
server/                Match server for online play (own package.json)
```

Game logic in `src/games/logic` is pure and seeded (`rng`), so it is fully unit-tested apart from the UI.

## Getting started

Requirements: Node.js (LTS) and npm.

```bash
npm install
npx expo start
```

Then press **w** for the web preview, scan the QR code with **Expo Go**, or press **a** / **i** for an
Android emulator / iOS simulator.

> Always add packages with `npx expo install <package>` so versions stay compatible with the Expo SDK.

## Scripts and quality checks

| Command                           | What it does                      |
| --------------------------------- | --------------------------------- |
| `npm start`                       | Start the Expo dev server         |
| `npm run web` / `android` / `ios` | Start on a specific platform      |
| `npm test`                        | Run the Jest test suite           |
| `npm run typecheck`               | TypeScript check (`tsc --noEmit`) |
| `npm run lint`                    | ESLint via `expo lint`            |
| `npm --prefix server run dev`     | Start the match server            |
| `npm --prefix server test`        | Run the server tests              |
| `npm --prefix server run load`    | 200 pretend matches at once       |

Run typecheck, lint and tests before shipping a change.

## Building an installable app (EAS)

Builds run in the cloud with [EAS](https://docs.expo.dev/eas/). Profiles live in `eas.json`:

- **preview** — internal distribution; Android produces an installable **APK** with Plus open for everyone.
- **production** — store builds, with automatic version increments.

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

When the build finishes, EAS gives a download link and QR code for the APK.
iOS builds need a paid Apple Developer account (TestFlight or ad-hoc distribution).

App identifiers: `com.momentralabs.thinkle` (Android package and iOS bundle ID).

## Design system

| Token      | Color     |
| ---------- | --------- |
| Lavender   | `#A78BFA` |
| Sky        | `#60A5FA` |
| Mint       | `#6EE7B7` |
| Sunshine   | `#FCD34D` |
| Coral      | `#FB7185` |
| Background | `#FFFDF8` |
| Text       | `#303047` |

Rounded, chunky shapes, soft tinted cards and a light, cheerful tone throughout. All tokens live in
`src/theme/tokens.ts`.

---

Made with care by **Momentra Labs**.
