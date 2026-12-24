# Village and buildings

_24 December 2026. **Everything on this page is built**, unless a line says otherwise. Checked in a browser at phone sizes, not on a real phone._

## Buildings

| Building              | Opens at castle | What it does                                          | Levels |
| --------------------- | --------------- | ----------------------------------------------------- | ------ |
| **Thinkle Castle**    | 1               | Leads the village and lifts the fog                   | 5      |
| **Brain Academy**     | 1               | Opens the games. From level 2, every round earns more | 4      |
| **Battle Arena**      | 1               | Opens duels and matches                               |        |
| **Monster Sanctuary** | 2               | Opens your creatures; shows how many friends you have |        |
| **Workshop**          | 2               | Turns resources into decorations for your park        |        |
| **Hall of Legends**   | 3               | Opens your badges                                     |        |
| **Crystal Mine**      | 3               | Adds crystals to every round you play                 | 3      |
| **Mo's Garden**       | 4               | Opens the wardrobe, to change your student            |        |
| **Market**            | 4               | Swaps a resource you have too much of                 |        |
| **Research Lab**      | 5               | Makes your abilities last longer in solo play         |        |

A building only has levels when a level does something. The Academy, Arena, Sanctuary, Hall and Garden lead to things that are also on the tabs, so the castle never locks them away. The Workshop, Mine, Market and Lab are new things that only the village has.

Under the fog, an island shows a lock and the castle level that clears it. When one castle level opens two islands, the camera visits both.

## Castle

| Level | Gold | Wood | Stone | Crystal | Opens                       |
| ----- | ---- | ---- | ----- | ------- | --------------------------- |
| 1     |      |      |       |         | Start                       |
| 2     | 40   | 30   |       |         | Sanctuary, Workshop, quests |
| 3     | 120  | 90   | 60    |         | Hall, Mine                  |
| 4     | 260  | 220  | 180   | 60      | Garden, Market              |
| 5     | 500  | 420  | 380   | 150     | Lab                         |

## Academy and Mine

| Building | Level | Needs castle | Gold | Wood | Stone | Crystal | What it gives            |
| -------- | ----- | ------------ | ---- | ---- | ----- | ------- | ------------------------ |
| Academy  | 2     | 2            | 60   | 60   |       |         | 20% more from each round |
| Academy  | 3     | 3            | 150  | 120  | 100   |         | 40% more                 |
| Academy  | 4     | 4            | 300  | 260  | 240   | 100     | 60% more                 |
| Mine     | 1     | 3            |      |      |       |         | 2 crystals each round    |
| Mine     | 2     | 4            |      | 160  | 200   |         | 4 crystals               |
| Mine     | 3     | 5            | 260  | 240  | 320   |         | 6 crystals               |

The Mine fills by playing, never by waiting, so there is nothing to come back and check. It never adds more crystals than the round itself was worth.

## Workshop and decorations

| Decoration     | Price                | Decoration | Price                  |
| -------------- | -------------------- | ---------- | ---------------------- |
| Flower Box     | 25 wood, 15 crystals | Telescope  | 100 gold, 80 crystals  |
| Cozy Bench     | 50 wood              | Fountain   | 180 stone, 60 crystals |
| Star Lamp      | 40 gold, 30 stone    | Balloon    | 140 gold, 140 wood     |
| Glow Mushrooms | 50 wood, 40 crystals | Toy Rocket | 180 gold, 160 stone    |
| Picnic         | 60 gold, 50 wood     | Rainbow    | 150 gold, 250 crystals |
| Windmill       | 90 wood, 60 stone    | Golden Mo  | 400 gold, 200 stone    |

- You always get exactly the item shown. No chance, no limited time.
- Each one can be made once, and all can be made before you decide where they go.
- There are ten places: nine in the park and one on the castle island. Two decorations can change places. Taking one away keeps it in the Workshop.
- Decorations only look nice. They give no bonus.

## Research Lab

| Project        | Opens at player level | Each of 3 steps adds |
| -------------- | --------------------- | -------------------- |
| **Time Boost** | 2                     | 1 second             |
| **Freeze**     | 4                     | 1 second             |
| **Calm Clock** | 5                     | 3 seconds            |

The steps cost the same for every project: 80 stone and 80 crystals; 140 and 160; then 120 gold, 220 stone and 260 crystals.

Abilities only exist in Rush, which is played alone. **Research never works in a duel or a match.** It does make higher solo records easier to reach.

## Market

Two of one resource for one of another, always. You can ask for 10, 25 or 50 at a time. The rate never changes and no real money is involved.

## Quests

From castle level 2, Mo has three small goals, such as "Get 25 sums right".

- **They don't run out.** A quest waits as long as you like, and a finished one waits to be collected.
- After you collect one, its place gets a new quest the next day.
- One you don't like can be swapped for another, free.
- The three always earn different things, so there is never only math on the board.
- There are 13 quests. Rewards are 30 to 40 resources and are shown before you start.

## Rules in the code

- You pay in full or not at all. Nothing is taken if something is missing.
- Building is instant.
- Levels only go up. Everything is checked when loaded, so a damaged save can't break the village.
- No screen holds a price or a reward.

| Topic                 | File in `src/world/` |
| --------------------- | -------------------- |
| Which buildings, when | `buildings.ts`       |
| Castle prices         | `castle.ts`          |
| Academy and Mine      | `upgrades.ts`        |
| Decorations           | `workshop.ts`        |
| Research              | `lab.ts`             |
| Market                | `market.ts`          |
| Quests                | `quests.ts`          |
| What a round pays     | `rewards.ts`         |
| What to save up for   | `goal.ts`            |
| Where things stand    | `map.ts`             |

## Adding something

**A building:** one line in `buildings.ts`, its place in `map.ts`, a scene in `tools/village-art/scenes/` and one line in `pictures.mjs`, then `node tools/village-art/render.mjs <name>`, one line in `src/components/world/art.ts`, and what a tap does in `src/app/(tabs)/home.tsx`.

**A decoration:** one line in `workshop.ts`, a level in `scenes/decor.glsl`, its name in `pictures.mjs`, and one line in `art.ts`.

**A quest:** one entry in `quests.ts`.

Then run `npx jest world village`. The tests check prices, damaged saves and how many days everything takes.
