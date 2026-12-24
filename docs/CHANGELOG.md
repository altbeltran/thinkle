# Changelog

What was actually built. Plans are in [ROADMAP.md](ROADMAP.md) and do not belong here.

## Unreleased

_On GitHub since 25 December 2026. No installable app contains it yet._

**Added**

- **An opening film for new players: how it all began.** 82 seconds of 3D animation with its own music and subtitles: Echo shows us the bright world, the friends build a tower, the fog chases them from island to island, the Brain Fog, the four keys, Mo's last light and the flight to you, then the title. It has jokes and action, and the creatures can look scared and flap their wings. They run on real legs: a foot stays where it lands until the next step, and every step makes a soft sound. Players from before the film see it once too, the next time they open Thinkle. It can be skipped or paused at any moment, waits when you leave the app, and can be watched again from Story (the book at the top) or Settings ("See intro"). Everything in it is Thinkle's own and made by code (`tools/village-art/film/`): no stock pictures, samples or recordings. **Checked in a browser at phone and tablet sizes, not on a real phone.**
- With Reduce motion on, or if the film can't play, the same story comes as eight still pages you tap through.
- **A storyteller for the film.** `tools/village-art/film/voice.mjs` records every line with an ElevenLabs voice, lowers the music under it and puts the sound into the film. All lines are recorded and in the film. Only one voice speaks at a time, at the speed it was recorded: the tool never lets two lines overlap, and warns when a line needs more time. The voice sometimes adds a word by itself ("Welcome… welcome…"): four of those are cut out, and the tool now warns when a recording says something twice.
- `expo-video`, Expo's own video player, is a new part of the app. An installed test app needs a new build before the film works; Expo Go already has it.
- **A new welcome.** After choosing a student, three tiny puzzles wake Mo from the fog. They have no clock and no score, and show how every game works: look, think, tap.
- **A guide in the village.** Mo shows a new player the castle and the fog, points at the first game, then at the castle once it can grow, and ends at the story. It can be closed at any point. Each other tab explains itself in one line on the first visit. Players from before the guide never see it.
- In a new player's very first round, the clock waits for the first answer.
- Three new sounds for the opening story.
- **All seven games are now hands-on.** Pop bubbles, drag words into paint pots, fill the gap on a board, pour a paint jar, crack a vault lock by lock, hop across a river, draw a constellation. Each has its own scene, and it still fits a 320 × 568 phone without scrolling. **Played from start to finish by a script in a browser, at phone and tablet sizes; not on a real phone.**
- 13 new kinds of questions that join in as you get better, such as missing signs, codes typed backwards and a night sky that turns. They also appear in story battles, bot duels and online matches.
- In solo rounds your student runs to a flag at your best score, and every seventh question is golden and counts double. The rhythm is fixed: there is no luck.
- Ten new sounds, such as pops, splashes and notes that climb with each step.
- **You are now the main character: a student, with Mo as a small helper beside you.** New players pick a boy or a girl, a skin color, one of six hairstyles and a hair color in the welcome. Earlier players are asked once, on World. It can be changed any time in Profile, and all of it is free. **Checked in a browser at phone and tablet sizes, not on a real phone.**
- The student has four poses (happy, cheering, winking, thinking) and appears in the village, Battle, story, duels, online matches, results and Profile. All artwork is original and made by `tools/village-art/`.
- **Creatures to know and grow (World, Phase 3).** A Monsters tab with 28 creatures. Those freed in the story are there from the start; five more come after 10 rounds of a skill. Playing makes them better friends, and each has three looks. **Checked in a browser at phone sizes, not on a real phone.**
- One creature can walk with you in the village and on the results screen. Up to six others stand on the islands, different ones each day. Tap them and they say something.
- Six creature voices (short sounds).
- **More to build (World, Phase 2).** Four new buildings with their own job: the Workshop, the Crystal Mine, the Market and the Research Lab. The Academy has four levels and the Mine three; both make every round earn more. **Checked in a browser at phone sizes, not on a real phone.**
- A park with nine places, and one more on the castle island. Make 12 decorations in the Workshop, from a flower box to a golden Mo, and choose where each stands.
- Quests: three small goals from castle level 2. They never run out of time, and one you don't like can be swapped.
- Research that makes Time Boost, Freeze and Calm Clock last longer in Rush. It never works in duels or matches.
- **Thinkle Village, the new first screen (World, Phase 1).** Floating islands you can drag, with a castle, an academy and an arena, and more islands under the fog. The sky follows the time of day, and windows light up at night. All artwork is original and made by `tools/village-art/`. **Checked in a browser at phone sizes, not on a real phone.**
- Four resources: gold, wood, stone and crystals. Every round in every mode earns the one its skill gives, shown on the results screens. Earlier games count once when the village starts.
- Five castle levels. Building is instant. Levels 2 to 5 clear the fog from seven islands.
- A Battle tab with MMR, Quick match, Play a friend and bot duels.
- The village is saved, included in backup files and cleared by Reset. Backups made before it still load.
- MMR for matches against real people. Every win raises it, and it opens six ranks, from Bronze Brain to Legend Brain. Quick Match now looks for someone close to your MMR. Your rank badge and MMR sit at the top of World from the first day; tap them to see every rank. MMR also shows before and after a match, and on Battle. Bots never change it. **Same limits as Friend Match: no server is online, and it has not been tried on real phones.**
- A longer story with a goal: 25 new levels (50 in the main story, was 25). Win four castle keys, open Brain Fog Castle, then face the Brain Fog. The keys show on Story and after a win.
- Two new enemies, Bolt and Captain Swoop. They are mini-bosses halfway through the lands, and join your side in the castle.
- Friend Match: play a person by room code, in five games, with rematch and 15 seconds to reconnect. Off until the player turns it on, and hidden in builds without a server address. **No server is online, and it has not been tried on real phones.**
- Quick Match: play a real person at your level, with a bot offered after 15 seconds. Same limits as Friend Match, and also **not online**.
- Play a friend on World; Quick match and Play a friend on Battle.
- `server/`: the match server, its tests and a load test.
- Thinkle Plus: one optional payment, with restore. **Not yet tested with a real store purchase.**
- Fiesta Land and Lantern Bay: 10 story levels with peso puzzles.
- A wardrobe, My workout, full history with weekly charts.
- Backup file: save progress and load it on another phone.
- Share my score, and a privacy page.

**Changed**

- **The enemy is now called the Brain Fog** (it was the Great Muddle), everywhere: in the film, the story, the village and the Monsters tab. Its castle is Brain Fog Castle. Only the name changed: progress, keys and stars stay.
- The opening film has shorter, catchier lines with the words to stress in capitals. It is 82 seconds long instead of 70: the first eight scenes were acted again so that every line has its own time, with a pause after it. Before, some lines had to be sped up and ran into each other.
- **In solo rounds the student runs in small steps**, with a foot on the ground between two of them. Before, the picture slid to its next place. The words after an answer ("Great job!") now stand in a bubble beside the student; before, they covered the student and the flag. **Checked on five screen sizes in a browser, not on a real phone.**
- In duels and online matches, the words after an answer no longer cover the names and the bars on small phones: they take the place of "You" for a moment. What a hit was worth ("+1") stands beside the number it changes, not over other words.
- Names and numbers that were cut off on narrow phones now fit: the rival's question and answer in a duel, "Rainbow Math", the level name, "147/150" and the rivals' titles.
- The clock's speed in Rush moved from the clock to the end of the time bar. The clock no longer changes its size, and a long score fits on narrow phones.
- Names that were cut off on phones now fit, such as Rainbow Math, the name of your level in Profile, and the big color words in Ink Trick.
- A new village starts with 28 gold and 30 wood (was 25 and 20), so one good first round of Sum Sprint makes the castle grow. Villages that already exist are not changed.
- The three welcome slides are gone. Their promises are on the page where Mo wakes up.
- Digit Vault checks every digit as you type it, and a spare key forgives one slip. There is no delete or check button any more.
- Star Snap gives a little more time back, because watching the stars takes a few seconds however quick you are. Before, even a perfect player ran out of time before the last skies.
- Answers that take several taps win back more time in Rush.
- Online questions have a new shape (match protocol 4), so the app and the match server must be updated together.
- Hats, glasses, colors and shoes are redrawn for the student. Saved outfits are kept. Colors now change the shorts or skirt and the bag, and the free shoes are coral instead of lavender.
- The app icon and the castle still show Mo.
- **All creatures have new, original artwork**, made by `tools/village-art/` like the buildings. The animal pictures without a confirmed licence are gone from the app. They are still in the public repository's history.
- The top of World is tidier: level, MMR and the four resources share one style, the level bar uses the free space, and new amounts count up. MMR now shows in every build. Where no match server is set up, tapping it opens Battle, which says that online matches aren't open yet.
- The Story tab is now Monsters. The story map is one tap away from it, on its own page. The Sanctuary opens Monsters.
- Tabs are now World, Play, Monsters, Battle and Profile. Games became Play, Progress became Profile, and Settings moved behind the gear on World and Profile. Nothing was removed.
- Today's workout and the daily challenge are on Play. The big button on World starts the next workout game, then suggests a game that earns what the castle needs most.
- The Brain Fog is the only final boss, at the very last level. The bosses at the end of the other lands are now mini-bosses. Stars, opened lands and levels already beaten are kept. **Difficulty was tuned with a simulated player, not with children.**
- New look on Story, Play, the rival screen, and the start and results screens. Story shows one land at a time as a map, and duels start from a rival picker. **Checked in a browser at phone sizes, not on a real phone.**
- In a round: stars burst from right answers, the screen edge glows during a combo, and Mo reacts next to the question. All of it stays still when Reduce motion is on.
- Bot duels run on the same match rules as Friend Match (`src/match/`). They play as before.
- Story lands 3 to 5 and two rivals are part of Plus. Players who had already opened them keep them.
- The app no longer asks for the microphone.

**Fixed**

- The Plus page said that both bonus lands open right away. Lantern Bay opens after Fiesta Land, and now the page says so.
- **Buildings were invisible on phones.** On the World screen only their name signs showed. The size of each building was multiplied by an animation instead of by a number. A browser ignores that; an iPhone draws nothing. The same mistake kept buildings from squashing a little when pressed, in browsers too, and now they do. Found on a real iPhone. **The fix is checked in a browser and in the iPhone build, not yet seen on the phone.**
- A lint rule now refuses sums with an animation, so this can't come back unnoticed.

**Documents only, no app code**

- Research and proposal for online play, economy, security and digital collectibles, with a repeatable simulation.

## 1.0.0

Seven games, Rush, Story, bot duels, daily workout and challenge, XP, streaks and badges. Shared as test builds, not released in a store.
