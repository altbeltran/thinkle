# Thinkle

**Play. Think. Discover.** — a bright, friendly brain-games app by **Momentra Labs**.

Thinkle is a collection of short, playful brain games for phones. Players train colors, focus, math, memory,
and logic with Mo — a pink brain mascot — through quick timed rounds, a story adventure and friendly
duels against rival bots. It works fully offline: no accounts, no chat, no ads and no data leaves the device.

Built with **React Native + Expo + TypeScript** and **Expo Router**.

---

## Contents

- [Features](#features)
- [The games](#the-games)
- [Play modes](#play-modes)
- [Progression](#progression)
- [Safety, privacy and accessibility](#safety-privacy-and-accessibility)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Scripts and quality checks](#scripts-and-quality-checks)
- [Building an installable app (EAS)](#building-an-installable-app-eas)
- [Design system](#design-system)

---

## Features

- **7 brain games** across five skills: Colors, Focus, Math, Memory and Logic.
- **Rush:** every game is played against a survival clock that refills on right answers. Refills shrink as
  you go and difficulty sets how generous they are, so every round eventually ends.
- **Story mode — "Clear the Muddle":** 5 lands, 25 levels and 75 stars. Free grumpy monsters from a gray fog
  called the Muddle, with a boss at the end of every land.
- **Duels vs bots:** race a rival bot in the same game. You can watch the bot think and answer its own
  questions live, beside your own board.
- **Daily brain workout** (3 games a day) and a **daily challenge**, each with bonus XP.
- **XP, levels, streaks, 16 badges** and personal bests per game and mode.
- **Difficulty that grows as you play:** each game ramps up within a round (see below).
- **Playful, responsive UI:** squishy buttons, a bouncing tab bar, tappable Mo with jokes and fun facts,
  confetti, sounds and haptics — all calmer with reduce motion.
- **Fits small phones:** game screens are laid out to fit an iPhone SE–sized screen without scrolling.

## The games

| Game             | Skill  | How it plays                                                          | How it gets harder                                                                                                                                                                         |
| ---------------- | ------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Hue Hunt**     | Colors | Spot the right color.                                                 | More colors and faster rounds.                                                                                                                                                             |
| **Ink Trick**    | Focus  | A color word printed in a different ink — name the ink, not the word. | Six **ink levels**: Classic → Sneaky dots (answer dots lie) → Flip! (name the word) → Paint splash (name the paint) → Double trouble (top/bottom word) → Ink storm (all mixed, 5 answers). |
| **Sum Sprint**   | Math   | Quick sums against the clock.                                         | Bigger numbers and harder operations.                                                                                                                                                      |
| **Rainbow Math** | Math   | Solve the sum shown in the right color.                               | More colors and tougher sums.                                                                                                                                                              |
| **Digit Vault**  | Memory | Remember a number, then type it back.                                 | Longer numbers.                                                                                                                                                                            |
| **Pattern Path** | Logic  | Find the missing number in a pattern.                                 | Trickier sequences.                                                                                                                                                                        |
| **Star Snap**    | Memory | Stars light up, then hide — tap every tile where a star was.          | Seven **sky levels**: bigger skies (up to 5×5) and more stars, decoy clouds, stars you must tap back in order, drifting fog, and less time to look.                                        |

Mistakes are never shamed: wrong answers get a gentle wobble, the right answer is shown, and the game moves on.

## Play modes

- **Rush** — start with 15 seconds; every right answer adds time back, but each refill is a little smaller
  and the clock drains faster as you level up.
- **Story** — each level is a battle against a Muddled monster with its own goal and timer. A countdown warns
  of the next **fog attack**, which takes 3–5 seconds; every right answer hits the monster and wins time back.
- **Duel** — a 75-second race against a rival bot. Rivals: **Smudge** (Rookie), **Splish** (Speedy),
  **Echo** (Sharp) and **Count Jumble** (Champion), unlocked one after another.

### Story lands

1. **Rainbow Meadow**
2. **Number Falls**
3. **Echo Caves**
4. **Starlight Peaks**
5. **Muddle Castle**

Each land has 5 levels (the last is a boss), up to 3 stars per level, and its own cast of monsters —
Smudge, Grizzle the Gray, Splish, Tally, Count Jumble, Fogwing, Nod, Snorvel, Gloomlet and more.

## Progression

- **XP and levels** with friendly level titles.
- **Day streaks** (can be hidden in Settings — nothing is lost).
- **16 badges** — tap one on the Progress screen to see how to earn it.
- **Personal bests** per game in Rush.
- **Weekly XP chart** and recent game history.

## Safety, privacy and accessibility

Thinkle was designed to be safe for all ages:

- **No accounts, no registration, no backend, no database.** All progress is stored only on the device.
- **No public chat or messaging.** No personal information is collected.
- **No gambling mechanics, loot boxes or manipulative engagement patterns.**
- **Never shames** low scores or missed days.
- **Color is never the only cue:** optional color-helper symbols add a shape to every color, and all answers
  have text labels.
- **Reduce motion** is respected (device setting or in-app toggle); animations never get in the way of play.
- **Screen readers:** every control and game board has descriptive labels.
- Sounds respect the iOS silent switch; haptics can be turned off.

## Tech stack

| Area            | Choice                                                                                |
| --------------- | ------------------------------------------------------------------------------------- |
| Framework       | [Expo](https://expo.dev) SDK 58, React Native 0.88, React 19 (React Compiler enabled) |
| Language        | TypeScript                                                                            |
| Navigation      | [Expo Router](https://docs.expo.dev/router/introduction/) (file-based, typed routes)  |
| State           | [Zustand](https://github.com/pmndrs/zustand) with AsyncStorage persistence            |
| Animation       | React Native Reanimated 4                                                             |
| Graphics        | react-native-svg (mascot, monsters, game art), lucide-react-native icons              |
| Audio / haptics | expo-audio, expo-haptics                                                              |
| Fonts           | Nunito (via @expo-google-fonts)                                                       |
| Testing         | Jest (jest-expo)                                                                      |
| Builds          | EAS Build                                                                             |

## Project structure

```
src/
  app/                 Screens (Expo Router — every file is a route)
    (tabs)/            Home, Story, Games, Progress, Settings
    game/[id].tsx      A game round (any mode)
    battle/[level].tsx A story battle
    duel/[rival].tsx   A duel vs a rival bot
    rivals.tsx         Pick a rival
    results.tsx, victory.tsx, duel-result.tsx, onboarding.tsx
  components/
    game/              Game screen pieces (HUD, answer buttons, countdown, layout)
      bodies/          One component per game
    story/             Monsters and story scenes
    duel/              Rival lane and duel cards
    ui/                Design-system components (Button, Card, Screen, Bouncy, PopIn, …)
    Mascot.tsx         Mo the brain
  games/
    logic/             Pure game logic: round generators and difficulty ramps
    registry.ts        Game catalogue
    scoring.ts, rush.ts, timer.ts
  story/               Chapters, levels, monsters and rules
  duel/                Rivals, rules and bot questions
  progression/         XP, levels, daily workout/challenge, badges
  store/               Zustand stores (progress, settings, story, duel, session)
  hooks/               Shared hooks (reduced motion, compact layout, game clock)
  lib/                 Feedback (sounds, haptics) and navigation helpers
  theme/tokens.ts      Colors, spacing, type scale, radii, shadows
  __tests__/           Unit tests
assets/                App icon, splash, images and sounds
scripts/               Sound generation script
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

Run typecheck, lint and tests before shipping a change.

## Building an installable app (EAS)

Builds run in the cloud with [EAS](https://docs.expo.dev/eas/). Profiles live in `eas.json`:

- **preview** — internal distribution; Android produces an installable **APK**.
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
