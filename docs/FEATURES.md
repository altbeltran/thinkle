# Every feature and mechanic

_State on 25 December 2026, read from the code itself._

Everything on this page is built. It works offline and for free, unless it has one of these marks:

- **[Plus]** comes with the one-time purchase, Thinkle Plus.
- **[Server]** needs the match server, which isn't online yet. Until then the app hides it, and only shows the ranks and your starting MMR.

What isn't built, or not tried yet, is [at the end](#not-live-or-not-built-yet).

## At a glance

| What               | How much                                                                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Brain games**    | 7, for five skills, each on Easy, Medium and Hard                                                                                         |
| **Ways to play**   | Rush, daily workout, daily challenge, story, duels with bots, My workout **[Plus]**, Quick match **[Server]**, Play a friend **[Server]** |
| **Story**          | 7 lands, 60 levels, 180 stars, 4 castle keys and one final boss                                                                           |
| **Village**        | 10 buildings, 4 resources, 12 decorations, 13 kinds of quests                                                                             |
| **Creatures**      | 28 to set free, each with 3 looks                                                                                                         |
| **Progress**       | Player levels, 6 abilities, 16 badges, day streaks, personal bests, MMR and 6 ranks                                                       |
| **Your character** | A boy or a girl with any mix of 5 skin colors, 6 hairstyles and 6 hair colors, 28 things to wear, and Mo the brain                        |
| **New players**    | An 82-second film, three puzzles to wake Mo, and a guide through the first minutes                                                        |

## A round of Rush

Rush is how every game is played on its own: a clock that runs out, and right answers that fill it up again. Rules: `src/games/rush.ts` and `scoring.ts`.

| Mechanic                  | How it works                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Start**                 | 3, 2, 1, Go! Then there are 15 seconds on the clock                                                                                           |
| **Right answers**         | Add time: 1.8 seconds in Hue Hunt, up to 4.2 in Pattern Path. Longer codes, bigger star patterns and answers that take several taps give more |
| **Shrinking refills**     | Every 5 right answers, refills get 10% smaller, down to 30% of the first ones                                                                 |
| **Faster clock**          | Every 6 right answers, the clock runs 12% faster, up to twice as fast                                                                         |
| **Wrong answers**         | Cost no points and no time. The right answer is shown, and only the streak starts again                                                       |
| **Difficulty**            | Easy refills 15% more, and the clock holds up to 20 seconds. Medium holds 18. Hard refills 15% less and holds 15                              |
| **Points**                | 10, 15 or 20 for a right answer on Easy, Medium or Hard, and more for trickier questions                                                      |
| **Quick answers**         | 5 more points under 1.2 seconds, 2 more under 2 seconds                                                                                       |
| **Combos**                | Points ×2 after 5 right answers in a row, ×3 after 10, ×4 after 20                                                                            |
| **Golden questions**      | Every 7th question counts double. It is a fixed rhythm, never luck                                                                            |
| **Levels inside a round** | 1 to 5, one more after every 6 right answers. New kinds of questions join in                                                                  |
| **The run**               | Your student runs toward a flag that stands at your best score                                                                                |
| **Abilities**             | Up to six, earned by [leveling up](#levels-abilities-and-badges)                                                                              |
| **Pause**                 | Stops the clock. Leaving asks first                                                                                                           |
| **Results**               | Score, accuracy, best streak, XP, what the village earned, new badges and new friends. Play again, change the difficulty, or share your score |

## The seven games

Rules: `src/games/logic/`. The same games are used in every mode.

### Hue Hunt (Colors): pop bubbles in a pond

- **Five kinds of questions:** pop the color Mo calls, name the color that swims by, pop every bubble of one color, avoid up to three colors, and mix two paints (red and yellow make orange, blue and yellow make green, red and blue make purple).
- 4 colors on Easy, 5 on Medium, 7 on Hard. More bubbles and colors join in during a round.

### Ink Trick (Focus): a color word in the wrong ink

- Drag the word into the paint pot named after its ink, or tap the pot.
- **Six ink levels:**
  1. Classic: name the ink.
  2. Sneaky dots: the paint inside the pots lies.
  3. Flip!: some questions ask for the word instead.
  4. Paint splash: some ask for the paint behind the word.
  5. Double trouble: two words, and the question is about the top or the bottom one.
  6. Ink storm: everything mixed, with one more pot.

### Sum Sprint (Math): fill the gap on the board

- **Four kinds of questions:** solve the sum, find a missing number, find a missing sign, and pick two tiles that make a total.
- It grows from sums up to 10 to numbers up to 500, with times tables up to 15 and division.
- Sums also get longer: up to 4 numbers on Easy, and 5 on Medium and Hard.

### Rainbow Math (Math): sums with paint

- **Cards:** two or three sums on colored cards. Solve only the one Mo asks for; the other answers are there as traps.
- **Color code:** every paint is worth a number. Add up a row of paints.
- **Jar:** pour drops until the jar holds exactly the goal. Only one mix fits.
- Sums and paint rows grow to 3 numbers, or 4 on Hard.

### Digit Vault (Memory): crack the vault

- Remember a code and type it in. Every right digit opens a lock.
- **Three kinds of codes:** all digits at once, one digit at a time, and typed backwards.
- Codes start with 3, 4 or 5 digits. They grow by one after a right answer, up to 12, and shrink by one after a miss.
- A spare key forgives one wrong digit. Long codes are shown in small groups, like a phone number.

### Pattern Path (Logic): help Mo cross the river

- **Three kinds of paths:** a missing number, a missing shape, and one stone that is wrong.
- **Seven number rules:** add, take away, multiply, up and down, jumps that grow, square numbers, and adding the last two.
- After every answer the rule is shown in plain words.

### Star Snap (Memory): draw a constellation

- Stars light up in the sky and hide. Tap where they were.
- **Eight sky levels:**
  1. Three stars in a small sky.
  2. Four stars.
  3. A bigger sky with five stars.
  4. Clouds that try to fool you.
  5. Stars to tap in the right order.
  6. The whole sky turns before you answer.
  7. A 5 × 5 galaxy with seven stars, clouds and fog.
  8. Star storm: six stars in order, in thick fog.
- Easy has one star fewer from level 3 on, and less to look out for.

## Something new every day

| Feature               | How it works                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| **Daily workout**     | Three games, the same for everyone that day. All three give 50 XP and 15 of every resource          |
| **Daily challenge**   | One goal, such as "Get 15 right in one Sum Sprint Rush". Gives 30 XP and 20 crystals                |
| **My workout [Plus]** | Build up to 6 workouts of 2 to 7 games, with a difficulty for each game, and play them back to back |
| **Surprise me**       | Opens a random game. The game list can also show one skill at a time                                |
| **Day streak**        | Grows with every day you play. One rest day in between is fine. It can be hidden in Settings        |

## The story: Clear the Brain Fog

**The goal:** win the four castle keys, open Brain Fog Castle, and clear the Brain Fog. Lands: `src/story/`.

| Land                    | What you do there     | Bosses                             | Part of  |
| ----------------------- | --------------------- | ---------------------------------- | -------- |
| 1. **Rainbow Meadow**   | Win the Color Key     | Bolt, Grizzle the Gray             | Free     |
| 2. **Number Falls**     | Win the Number Key    | Captain Swoop, Count Jumble        | Free     |
| 3. **Echo Caves**       | Win the Memory Key    | Bolt, Fogwing                      | **Plus** |
| 4. **Starlight Peaks**  | Win the Star Key      | Captain Swoop, Snorvel             | **Plus** |
| 5. **Brain Fog Castle** | Clear the Brain Fog   | Bolt, Captain Swoop, the Brain Fog | **Plus** |
| 6. **Fiesta Land**      | Bring back the fiesta | Kapitan Gulo                       | **Plus** |
| 7. **Lantern Bay**      | Bring back the moon   | Bakunawa                           | **Plus** |

Lands 1 to 5 have ten levels each. Lands 6 and 7 are bonus lands from the Philippines with five levels each. With Plus, Fiesta Land is open right away, and Lantern Bay opens after it.

| Mechanic              | How it works                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Battles**           | Every right answer hits the creature. After 5 in a row a hit counts double, after 10 triple                                           |
| **Fog attacks**       | Every 8 to 16 seconds, depending on the game, the creature takes 3 seconds, or 4 on Hard. Bosses take one more. A countdown warns you |
| **Fair play**         | An attack never leaves you less than 3 seconds, so it can't end a battle by itself                                                    |
| **Winning time back** | Every right answer adds time, up to what the level started with                                                                       |
| **Levels**            | Each has its own games, difficulty, health and time, from 40 seconds to 140                                                           |
| **Bosses**            | Change the game as their health falls. Mini-bosses use two or three games, the Brain Fog four                                         |
| **Stars**             | 1 for winning, 2 with a quarter of the time left, 3 with half of it left. Every level can be played again                             |
| **Next level**        | Opens when you win. Losing costs nothing, and you can try again right away                                                            |
| **Freeing friends**   | Nobody gets hurt: a beaten creature shakes off the fog and moves to your village. Bolt and Captain Swoop run away until the castle    |
| **Peso puzzles**      | Jeepney fares, shopping in a sari-sari store, and change, in the bonus lands                                                          |
| **Talks**             | Creatures, Mo and the voice of the Brain Fog talk before a level. They can be skipped                                                 |
| **Map**               | One land at a time, with a path of levels. Swipe, use the arrows, or tap a key to travel                                              |

## Duels with rival bots

Both of you answer at the same time and pull on the same rope. Rules: `src/duel/rules.ts`.

- A duel takes 75 seconds. Both sides start with 12 power.
- Every right answer pulls 1 power to your side. In a streak it is 2, and then 3. Bots never pull more than 2.
- **Knockout:** empty the other bar and you win at once. Otherwise the side with more power wins when time is up. Even power is a draw.
- **You can watch the bot think** and answer its own questions, beside your own board.
- Play any of the seven games, or a random one. The rival decides the difficulty.
- Beating a rival opens the next one. Rematch as often as you like.

| Rival            | Title    | Level  | Time for an answer   | Right answers | Part of  |
| ---------------- | -------- | ------ | -------------------- | ------------- | -------- |
| **Smudge**       | Rookie   | Easy   | 2.6 to 3.8 seconds   | 65%           | Free     |
| **Splish**       | Speedy   | Medium | 2 to 3 seconds       | 75%           | Free     |
| **Echo**         | Sharp    | Hard   | 1.6 to 2.4 seconds   | 82%           | **Plus** |
| **Count Jumble** | Champion | Hard   | 1.25 to 1.95 seconds | 90%           | **Plus** |

These times are for Sum Sprint. Games with slower answers give the bots more time too.

## Matches with real people [Server]

The match rules are the same as in a duel, but with a person on the other side. More in [MULTIPLAYER.md](MULTIPLAYER.md).

| Mechanic             | How it works                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Quick match**      | Pick a level. The server finds someone close to your MMR and picks the game. After 15 seconds without anyone, you are offered a duel with a bot while the search goes on |
| **Play a friend**    | Make a room and send the code, such as MANGO-428. Choose the game and level, get ready, play, and ask for a rematch                                                      |
| **Games**            | Hue Hunt, Ink Trick, Sum Sprint, Rainbow Math and Pattern Path                                                                                                           |
| **Same chances**     | Both get the same questions in the same order. Being quick gives no extra points, and nothing from the village or Plus helps                                             |
| **No edited scores** | The phone only sends which answer was tapped. The server decides what is right and who won                                                                               |
| **Lost connection**  | 15 seconds to come back. After that, the player who stayed wins                                                                                                          |
| **Safe**             | Off until you turn it on. Made-up names such as "Clever Mango", and no chat                                                                                              |

**MMR and ranks**

- Everyone starts at 1,000 MMR. A win adds 5 to 30, and 15 against someone equal. Beating a stronger player is worth more.
- A loss takes little at first and more in higher ranks, but never takes away a rank. A draw never costs anything, and bots don't count.
- Only five matches a day with the same person change MMR.

| Bronze Brain | Silver Brain | Gold Brain | Crystal Brain | Cosmic Brain | Legend Brain |
| ------------ | ------------ | ---------- | ------------- | ------------ | ------------ |
| 1,000        | 1,100        | 1,250      | 1,450         | 1,700        | 2,000        |

## Thinkle Village

The first screen is a floating world you can drag around. **Play → Earn → Build → Expand → Collect.** Rules: `src/world/`. All prices are in [VILLAGE_BUILDING_SYSTEM.md](VILLAGE_BUILDING_SYSTEM.md).

**What games earn**

| Resource     | Earned in                |
| ------------ | ------------------------ |
| **Gold**     | Sum Sprint, Rainbow Math |
| **Wood**     | Digit Vault, Star Snap   |
| **Stone**    | Pattern Path, Ink Trick  |
| **Crystals** | Hue Hunt                 |

- Every mode pays, even when you lose. Medium pays 1½ times as much as Easy, and Hard twice as much. One round earns 60 at most, before what the village adds.
- Three wrong answers cancel one right answer, so tapping without looking earns nothing.

**The castle** lifts the fog from the next islands:

| Castle level | Price                                       | What opens                          |
| ------------ | ------------------------------------------- | ----------------------------------- |
| 1            | You start with it                           | Brain Academy, Battle Arena         |
| 2            | 40 gold, 30 wood                            | Monster Sanctuary, Workshop, quests |
| 3            | 120 gold, 90 wood, 60 stone                 | Hall of Legends, Crystal Mine       |
| 4            | 260 gold, 220 wood, 180 stone, 60 crystals  | Mo's Garden, Market                 |
| 5            | 500 gold, 420 wood, 380 stone, 150 crystals | Research Lab                        |

**The buildings**

| Building              | What it does                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Brain Academy**     | 4 levels. Every round earns 20%, 40% and then 60% more                                                                                       |
| **Crystal Mine**      | 3 levels. Every round brings 2, 4 and then 6 crystals more                                                                                   |
| **Workshop**          | Makes 12 decorations for 10 places, from a Flower Box to a Golden Mo. You always get what you see                                            |
| **Market**            | Swaps two of anything for one of anything else. The rate never changes                                                                       |
| **Research Lab**      | Makes abilities last longer in three steps: Time Boost and Freeze by 1 second each, Calm Clock by 3 seconds. Only for Rush, never in a match |
| **Battle Arena**      | The way to duels and matches                                                                                                                 |
| **Monster Sanctuary** | The way to your creatures                                                                                                                    |
| **Hall of Legends**   | The way to your badges                                                                                                                       |
| **Mo's Garden**       | The way to your wardrobe                                                                                                                     |

**Quests** are three small goals at a time, out of 13 kinds: play, explore, solve, duel or battle. Each gives 30 to 40 resources. They never run out of time, one you don't like can be swapped, and a new one comes the day after you collect one.

**A living place**

- The sky follows the clock on your phone. In the evening the lamps go on, and at night there are stars.
- Different creatures stand on the islands every day. Tap them, your student or Mo, and they say something.
- A building's sign turns yellow when it can grow, and the big button always offers the next useful game.

**What the village never does:** no waiting, no timers, no attacks, nothing lost while you are away, and nothing to buy.

## Creatures

28 creatures were lost in the fog. 23 are freed in the story, and five more come after 10 rounds of a skill. Everyone is listed in [MONSTER_SYSTEM.md](MONSTER_SYSTEM.md).

| Kind          | How many | How you meet them                                          |
| ------------- | -------- | ---------------------------------------------------------- |
| **Common**    | 14       | Ordinary story levels                                      |
| **Rare**      | 7        | Bolt and Captain Swoop, and the five who come from playing |
| **Epic**      | 6        | The last boss of a land                                    |
| **Legendary** | 1        | The Brain Fog                                              |

- **Friendship:** a round with 3 right answers makes every creature of that skill a better friend. It never goes down.
- **Growing:** the second look needs 8 hearts and the third 24, and a few resources of its skill. You choose which look it wears.
- **Companion:** one creature walks with you in the village and cheers on the results screen. It gets one more heart from every round, whatever you play.
- **Not met yet:** you see its shape, and what to do to meet it.
- There is no luck and nothing to buy, and creatures never help in a game or a match.

## Levels, abilities and badges

**XP:** 10 for a round, 2 for every right answer, and 10 more with 80% right, up to 120. Level 2 needs 100 XP, level 3 needs 300, level 5 needs 1,000 and level 10 needs 4,500. There are 11 titles, from Curious Spark to Genius Galaxy.

| Level | You get            | What it does in Rush                                       |
| ----- | ------------------ | ---------------------------------------------------------- |
| 2     | **Time Boost**     | Tap for 5 more seconds, once in a round                    |
| 3     | **Streak Shield**  | Your first miss keeps your streak and combo                |
| 4     | **Freeze**         | Tap to stop the clock for 5 seconds                        |
| 5     | **Calm Clock**     | Tap to bring the clock back to normal speed for 10 seconds |
| 6     | **Double Boost**   | Time Boost works twice in a round                          |
| 7     | **Super Shield**   | Two misses are forgiven                                    |
| 8     | **Deep Freeze**    | Freeze lasts 8 seconds                                     |
| 9     | **Golden Refills** | Refills never get smaller than half                        |
| 10    | **Head Start**     | Every round starts with 5 more seconds                     |

Each works once in a round, unless the table says more. They all come back in the next round, so there is nothing to save up.

**The 16 badges**

| Badge               | For                                 | Badge               | For                           |
| ------------------- | ----------------------------------- | ------------------- | ----------------------------- |
| **First Steps**     | Your first game                     | **Elephant Memory** | Remembering an 8-digit number |
| **Warming Up**      | 10 games                            | **Star Gazer**      | Remembering a 6-star pattern  |
| **Brain Athlete**   | 50 games                            | **Brave Brain**     | A Rush on Hard                |
| **Explorer**        | Trying all 7 games                  | **Daily Workout**   | A daily workout               |
| **Bullseye**        | 100% right, with 10 or more answers | **Challenge Champ** | A daily challenge             |
| **On a Roll**       | 10 right in a row                   | **Happy Habit**     | Playing 3 days in a row       |
| **Unstoppable**     | 25 right in a row                   | **Level 5**         | Reaching level 5              |
| **Number Cruncher** | 30 right in one Sum Sprint round    | **Mind Wizard**     | Reaching level 10             |

**Profile** also shows your best score in every game, this week's XP as a chart, and your last 10 rounds. **Full history [Plus]** shows up to 2,000 rounds, by game, and how each week went.

## Your student and Mo

- **You are the main character:** a student. Mo, a small pink brain, floats along, explains and cheers.
- Start from a boy or a girl, then mix 5 skin colors, 6 hairstyles, 6 hair colors, and shorts or a skirt. Always free, and you can change it any time.
- **Wardrobe:** 10 hats, 5 glasses, 7 school colors and 6 pairs of shoes. Four are free and 24 come with **Plus**. Everything can be tried on first, and nothing is random.

## The first minutes

1. **The film "How it all began":** 82 seconds of 3D animation with a storyteller, music and subtitles. It can be paused, skipped and watched again. With Reduce motion on, it is eight still pages.
2. **Who are you?** Choose your student.
3. **Wake Mo:** three tiny puzzles without a clock lift the fog.
4. **The guide:** Mo points at the first game, then at the castle once it can grow, and then at the story. In the very first round the clock waits for the first answer.
5. **One tip for each tab,** the first time you open it.

## How it looks, sounds and feels

- Five tabs: World, Play, Monsters, Battle and Profile.
- Original 3D-style pictures of the village, the creatures and the student, all made by code in this project.
- 34 sounds. Right answers climb a little ladder of notes, and every creature has a voice.
- Gentle vibration, squishy buttons, confetti, and numbers that count up.
- Every game fits a small phone (320 × 568) without scrolling.

## For everyone

- **Color helper** adds a shape to every color, for anyone who can't tell some colors apart.
- **Reduce motion** follows your phone, or a switch in Settings.
- Every control and game board has a label for screen readers.
- Sound, vibration and the streak can each be switched off. Sounds follow the silent switch on iPhones.
- Low scores and missed days are never criticized.

## Safety, privacy and saving

- **No accounts, ads, tracking or chat, no loot boxes and no gambling.** Nothing is sent to us, unless you turn on online play.
- Progress is saved on the phone, and everything except online matches and buying Plus works without internet.
- **Backup file:** save your progress to a file and load it on another phone.
- **Reset** asks first, and keeps your settings, your workouts, your student and Plus.

## Thinkle Plus

One payment, kept for good, for more to play and wear. No subscription, and no advantage in matches.

| Always free                                                   | With Plus                                     |
| ------------------------------------------------------------- | --------------------------------------------- |
| All 7 games on every difficulty, as often as you like         | Five more lands with 40 levels                |
| Two lands with 20 levels, and two rivals                      | Two tougher rivals                            |
| The whole village, quests, 12 creatures, abilities and badges | 16 more creatures, who live in the Plus lands |
| Daily workout and challenge                                   | My workout                                    |
| Every student, and four things to wear                        | 24 more things to wear                        |
| Last 10 rounds, backup file, sharing a score                  | Full history                                  |

The app store remembers who bought it, so it can be restored on a new phone and works offline afterwards.

## Not live, or not built yet

| What                                                            | What is missing                                                                                                                  |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Quick match, Play a friend, MMR changes**                     | Built, and tested with two players on one computer. The match server must be put online first, and two real phones must be tried |
| **Buying Plus**                                                 | Built. The product must be set up in the app stores, and a real purchase must be tested                                          |
| **An app with all of this**                                     | The last installable test app is older than most of this page. A new build is needed                                             |
| **Real phones**                                                 | Tested mostly on a computer, at phone sizes. Speed on an Android phone has not been measured                                     |
| **Leaderboards, friends list, village visits, guilds, seasons** | Not built. See [ROADMAP.md](ROADMAP.md)                                                                                          |
| **Gems, tokens, NFTs, marketplace**                             | Not built. The roadmap keeps gems for later and advises against the rest                                                         |
