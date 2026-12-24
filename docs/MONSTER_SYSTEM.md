# Monsters

_24 December 2026. **Built** in Phase 3, unless a line says otherwise. Checked in a browser at phone sizes, not on a real phone._

Creatures were foggy, not bad. You set one free by thinking clearly, it moves to your village, and it grows when you play the games it likes.

## The rules

| Part                       | Rule                                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Meeting one**            | Beat its story level, or play 10 rounds of its skill (five creatures, one for each skill). No eggs, no draws, no chance |
| **Earlier players**        | Everyone already set free in the story is there from the start                                                          |
| **Rarity**                 | How hard the task was. Common: a level. Rare: a mini-boss, or 10 rounds. Epic: the end of a land. Legendary: the finale |
| **Friendship**             | One heart for every round of its skill with 3 or more right answers. It never falls                                     |
| **Growing**                | Three looks. Look 2 needs 8 hearts, look 3 needs 24, plus the resource of its skill. Everything needed is shown         |
| **Looks**                  | A look you have can be put on or off at any time                                                                        |
| **Companion**              | One creature may walk with you. It earns a heart from every good round, whatever you play, and cheers on the results    |
| **Matches, story, scores** | Creatures give **no advantage** anywhere. They are friends, not power                                                   |
| **Money**                  | Creatures and hearts are never sold. 16 of the 28 live in story lands that are part of Thinkle Plus                     |

## What growing costs

One resource only, the one its skill earns.

| Rarity    | Look 2 | Look 3 |
| --------- | ------ | ------ |
| Common    | 40     | 120    |
| Rare      | 50     | 150    |
| Epic      | 70     | 200    |
| Legendary | 100    | 300    |

How this fits the rest of the village: [GAME_ECONOMY.md](GAME_ECONOMY.md).

## The 28 creatures

| Skill      | Free to meet                         | In Thinkle Plus lands                    |
| ---------- | ------------------------------------ | ---------------------------------------- |
| **Colors** | Smudge, Inkling, Grizzle, _Dabble_   | Bandi, Kislap                            |
| **Math**   | Splish, Tally, Count Jumble, _Pipsy_ | Beep, Tingi                              |
| **Memory** | _Keepsy_                             | Echo, Drip, Fogwing, Bakunawa            |
| **Logic**  | _Jig_                                | Flurry, Nod, Snorvel, Kapitan Gulo       |
| **Focus**  | Gloomlet, _Blink_                    | Bolt, Captain Swoop, Alon, The Brain Fog |

Names in _italics_ come by playing, not from the story. Each creature has a short description, three things to say and one of six voices (short made-up sounds, no words).

## Where you see them

- **Monsters tab:** the story button, then the collection. Someone you haven't met shows only a shape. Tap one to say hello, change its look, grow it, take it for a walk, or play a game it likes.
- **World:** the companion stands near your student, and up to six others stand on the open islands. They change every day. Tap one and it hops and says something. The Sanctuary opens the collection.
- **Results:** says when someone moved in or wants to grow.
- **Story and duels:** the same creatures, foggy until you win.

## Artwork

All original, drawn by our own code like the buildings (`tools/village-art/scenes/creatures/`). 107 pictures: three looks each, and a foggy one for everyone who appears in a battle. About 1 MB together.

```bash
node tools/village-art/render.mjs monsters   # all of them, over 5 minutes
node tools/village-art/render.mjs smudge-2   # one of them
```

These replace the 32 animal pictures whose licence was never confirmed. The app no longer contains those, **but they are still in the history of the public GitHub repository.**

## Code

| File                         | Job                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `src/monsters/catalog.ts`    | Who they are. The ids are saved on phones: never rename one                           |
| `src/monsters/collection.ts` | Who is free, rarity, what needs Plus. Worked out from the story and the rounds played |
| `src/monsters/friends.ts`    | Hearts, prices, growing, looks, the companion                                         |
| `src/monsters/village.ts`    | Who stands where in the village today                                                 |
| `src/store/world.ts`         | Saves it with the village, and in backup files                                        |
| `src/components/monsters/`   | Tiles, panel and companion                                                            |

Tests: `src/__tests__/monsters.test.ts`.

## Not built

- Separate accessories (hats and so on). The three looks take that place for now.
- Spoken voice lines. The words are shown as text, with a sound.
- Creatures walking around by themselves. They stand, breathe and hop.
