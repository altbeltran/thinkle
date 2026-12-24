# Game design

_24 December 2026. Each part says whether it is **built**, **designed** (written down, no code) or **open** (needs a decision)._

## The game in one paragraph

A gray fog called the Brain Fog has covered a world of floating islands. Clear thinking pushes it back. You play short brain games, earn what the game teaches, and use it to grow a castle whose light uncovers the next island. You are a student, and you decide how you look. Mo, a small pink brain, floats beside you: explaining, cheering and giving you quests.

**Play. Think. Build. Collect. Compete.**

## Who you are

| Character       | Job                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **The student** | The main character, and always the player. Boy or girl, 5 skin colors, 6 hairstyles, 6 hair colors: free for everyone, any time       |
| **Mo**          | The helper. Speaks in the story, explains the rules, reacts to answers, gives quests. Never scolds. Also the app icon and castle dome |

The student has no name and no voice, so it can be anyone. Mo does the talking. In online matches the other player sees your student.

## How it all began

**Built.** New players see this before anything else, and players from before the film see it once: a film of 82 seconds (`assets/video/opening.mp4`), with the words in `src/story/opening.ts`.

| Shot                 | What you see                                                                                                          | What is said                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **1. The world**     | Echo pops out of a cloud, has a look at us, and flies ahead to the islands; the castle shines                         | "Welcome… to the Thinkle World! Where every bright idea… SHINES!"                   |
| **2. The tower**     | The friends stand on top of each other, higher and higher, until it falls over; Mo hangs in the air a moment too long | "They played hard. They dreamed BIG. NOTHING could bring them down!"                |
| **3. The fog**       | A gray wall comes closer; everybody jumps with fright and runs                                                        | "Until… the BRAIN FOG came."                                                        |
| **4. The chase**     | They run and leap from island to island, with two big hands of fog that keep missing                                  | "Run! Run! RUN!" (Mo)                                                               |
| **5. The Brain Fog** | The friends are safe at home, and don't see what rises behind them. It brings its fists down, and everybody flies up  | "Phew! It will NEVER find us here!" (Mo) "No… more… THINKING! Let it ALL… go GRAY!" |
| **6. Gray**          | They hang in the air, lose their color one after another, and plop down                                               | "One by one… they forgot how to think."                                             |
| **7. Four keys**     | The castle loses its towers; four keys fly away; the Brain Fog laughs until it bounces                                | "The castle's light… GONE. The four keys… HIDDEN."                                  |
| **8. Mo**            | Mo hides, tiptoes out, makes a small light, sends it off, and falls over asleep                                       | "Only Mo… was still AWAKE." "Fly, little light! Find someone who loves to think!"   |
| **9. The flight**    | The light dodges the hands of fog, then dances between the stars                                                      | "Through the fog… past the moon… past the stars…"                                   |
| **10. You**          | The light plays tag with a student on a small island, taps them on the nose, and they fly off together                | "And then… it found… you. Are you READY?"                                           |
| **11. The title**    | Thinkle, _Play. Think. Discover._ The friends pop up and dance below it                                               |                                                                                     |

Rules for the film: it can always be skipped, paused or muted; the words are always on the screen; only one voice speaks at a time, never rushed; feet don't slide over the ground; the fog is grumpy, never frightening, and nobody is hurt; no large part of the picture flashes more than three times in a second (measured: at most 19% of it, at the end of the chase; the limit for safe video is 25%). Players with Reduce motion on get the same story as eight still pages, one tap each. The first four notes of the music return when the four keys fly away.

This explains what the game already shows: why the castle starts small, why the islands are under fog, why the creatures are gray, and what the four keys are for.

## The first five minutes

**Built.** Every step can be skipped, and nothing is lost by skipping.

| Step                   | What happens                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **1. Opening story**   | As above                                                                                                                  |
| **2. Who are you?**    | Choose a student                                                                                                          |
| **3. Wake Mo**         | Three tiny puzzles lift the fog. No clock, no score; a wrong tile only steps aside                                        |
| **4. Mo is awake**     | What Thinkle promises: mistakes are fine, no ads, no sign-up                                                              |
| **5. The village**     | Mo shows the castle and the fog, then points at the first game                                                            |
| **6. The first round** | Sum Sprint, which earns the gold the castle needs. The clock waits for the first answer                                   |
| **7. The castle**      | Twelve right answers are enough to make it grow. With fewer, Mo says how much gold is missing                             |
| **8. The story**       | The fog lifts from the first islands, and Mo asks for help with the four keys. "Start the story" or "Later" are both fine |

After that, each other tab explains itself in one line on the first visit. The rules are in `src/guide/`. Players from before the guide are never sent through it. **Not tried with real new players yet:** whether children understand it without help is still open.

## Who it is for

Anyone from about 7 up, including parents playing beside their children. Sessions of 1 to 10 minutes, one hand, often offline.

## The loop

| Step        | What happens                                                                                  | State                                                        |
| ----------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| **Play**    | A round of 30 to 90 seconds in one of 7 games                                                 | Built                                                        |
| **Earn**    | The game's skill decides the resource; right answers decide how much                          | Built                                                        |
| **Build**   | Raise the castle, Academy and Mine; make decorations; research abilities. Instant, no waiting | Built                                                        |
| **Expand**  | The fog lifts from the next islands and their buildings open                                  | Built, 7 islands and a park                                  |
| **Collect** | Freed creatures live in the village, become better friends and grow                           | Built, 28 creatures ([MONSTER_SYSTEM.md](MONSTER_SYSTEM.md)) |
| **Compete** | Bot duels; matches with people, with MMR and ranks                                            | Built; the match server is not online                        |

**Why a player picks one game over another:** the castle needs wood, and wood comes from memory games. That gently leads people to train all five skills instead of repeating their favorite. Quests do the same: the three on the board always earn different things.

## The seven games

All built. Every game is one thing you do with your hands, in one place:

| Game             | You…                               | Scene         | Twists that join in                                       |
| ---------------- | ---------------------------------- | ------------- | --------------------------------------------------------- |
| **Hue Hunt**     | pop bubbles                        | A pond        | Pop them all, avoid colors, mix two paints                |
| **Ink Trick**    | drag a word into a paint pot       | An art studio | Lying paint, flipped rule, paint splash, two words        |
| **Sum Sprint**   | put a number tile in the gap       | A stadium     | Missing number, missing sign, two tiles that make a total |
| **Rainbow Math** | solve, decode and pour paint       | A color lab   | Color code, fill the jar                                  |
| **Digit Vault**  | open locks one by one              | A vault       | One digit at a time, backwards                            |
| **Pattern Path** | place the stone, then Mo hops over | A river       | Shapes, find the wrong stone                              |
| **Star Snap**    | draw a constellation               | A night sky   | Clouds, order, a sky that turns, fog                      |

Rules for every game:

1. **Touch the thing itself.** The bubble, tile or stone is the answer. Dragging is always optional: a tap does the same.
2. **A new twist every few right answers,** so a round of a minute changes several times. Easy meets them later.
3. **Animations never cost time.** A question can be answered while it is still arriving, and the clock gives back time for answers that take several taps.
4. **Nothing hangs on color alone.** Paint codes, jars and shape patterns always show a shape; Color helper adds shapes to the rest.
5. **Golden questions come every seventh time.** They count double. It is a rhythm you can learn, never luck.
6. **The run to the flag only shows progress.** Nobody chases you, and a low score is not mentioned.
7. **It fits.** Every kind of question fits a 320 × 568 phone without scrolling, in battles and duels too.

The rules are in `src/games/logic/`, the screens in `src/components/game/bodies/`.

## What each session feels like

1. Open the app and land in the village, lit for the time of day.
2. The big yellow button has the next useful thing: today's workout, then a game that earns what the castle needs most.
3. Play. The results screen shows what the round gave the village, and who moved in or wants to grow.
4. Build if you can. The castle pops up, the camera moves, the fog lifts.
5. From castle level 2, collect a finished quest and choose where a new decoration stands.

## Promises the design must keep

| Promise                                   | What it means here                                                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nothing is lost by staying away           | No decay, no raids, no timers, no "come back or lose it". Quests wait too                                                                        |
| No waiting, so nothing to skip for money  | Building is instant once you can afford it                                                                                                       |
| No gambling                               | No random rewards. Every price and reward is shown before you choose                                                                             |
| Fair matches                              | The village, creatures and purchases never change a match. Research only works in Rush, which is played alone                                    |
| Features are not locked behind the castle | Story, badges and the wardrobe are always reachable from the tabs too. Only new village things (Workshop, Mine, Market, Lab) wait for the castle |
| Mistakes are safe                         | A low score still earns something, and the text never scolds                                                                                     |
| Honest words                              | "Practice memory, math and focus". Never "raises your intelligence"                                                                              |

## Screens

| Tab          | Job                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------- |
| **World**    | The village, level, MMR, streak, resources, quests, next game, Play a friend              |
| **Play**     | Today's workout, daily challenge, all games                                               |
| **Monsters** | The way into the story, and the creatures you know: looks, friendship, growing, companion |
| **Battle**   | MMR and ranks, Quick match, Play a friend, bot duels                                      |
| **Profile**  | Stats, bests, badges, history, wardrobe, settings                                         |

## Look

- **World, students and creatures:** soft 3D toys at one fixed angle, rounded shapes, warm light. All of it is made by our own code in `tools/village-art/`.
- **Panels and buttons:** chunky, one main action, few words.
- **Motion:** islands bob, clouds drift, the student and Mo react. All of it stops with Reduce motion on.
- Color never carries meaning alone: resources have different shapes and names, locked islands have a lock and words.

## Open questions

| Question                                          | Needed before |
| ------------------------------------------------- | ------------- |
| Hosting, a database and a lasting player identity | Phase 4       |
| Whether a seasonal pass fits "no subscriptions"   | Phase 5       |
