# Performance

_24 December 2026. **Measured on a Windows PC in a browser only. No Android phone has been tested yet**, so nothing here proves speed on a mid-range phone._

## Measured

Production web build after Phase 3, 390 × 844, at night, with everything out: castle 5, all ten buildings, ten decorations, a companion and six creatures, 76 pictures on the page.

| Screen or action        | Work per frame (typical / worst 5%) | Gap between frames | Stutters over 50 ms |
| ----------------------- | ----------------------------------- | ------------------ | ------------------- |
| Village, standing still | 2.0 / 2.3 ms                        | 6.9 ms             | 0 in 4 seconds      |
| Village, being dragged  | 2.2 / 2.8 ms                        | 6.9 ms             | 0 in 4 seconds      |

After Phase 2 the work per frame was 1.2 / 1.7 ms standing still and 1.8 / 2.7 ms dragging, so the creatures add a little.

With the student as main character, still standing at night in a separate Chrome window: 1.8 ms per frame, about the same as with the student hidden, and 0 stutters in 4 seconds.

A Hue Hunt round with six drifting bubbles, 390 × 844, in a separate Chrome window: 6.9 ms between frames and 0 stutters in 4 seconds.

The PC's screen shows 144 frames a second, so 6.9 ms means no frame was missed. A phone is slower, and draws in a different way, so this must be repeated on one.

| Size                                                                          | Amount                                                      |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Village pictures in the app                                                   | 73 files, about 1.1 MB                                      |
| Creature pictures in the app                                                  | 107 files, about 1 MB                                       |
| Student and Mo pictures in the app                                            | 64 files, about 0.5 MB                                      |
| The opening film                                                              | 1 file, 8.5 MB (720 × 1280, 30 frames a second)             |
| Memory if every village picture is loaded at once (worked out from the sizes) | about 25 MB by day, 31 MB at night                          |
| Memory for creatures (worked out)                                             | about 4 MB on the map, 15 MB with the whole collection open |
| Memory for one student (worked out)                                           | about 3 MB on the map: 7 to 9 stacked parts                 |

## Rules

1. **One thing moves the map.** Dragging changes one position on the UI thread. React does no work while a finger is down.
2. **Bake it.** Trees, paths and shadows belong in the island picture, not in separate views.
3. **Buildings are saved at three times their size on the map; ground, clouds and night lights at two.** Bigger only costs memory.
4. **Nothing moves off screen.** Animations stop when another tab is open, and with Reduce motion on.
5. **Read little from the store.** A screen subscribes to the values it shows, never to a whole store.
6. **Rules never run while drawing.** Prices and rewards are worked out on a tap or at the end of a round.
7. **Night pictures load only at night.**
8. **Creatures in the collection stand still.** Only the one in the open panel, the ones on the map and those in battle move. At most seven are on the map.
9. **A student is 7 to 9 pictures.** Never show many moving ones. The wardrobe tiles stand still, and a student only appears once all its parts are loaded.

10. **The film is only loaded on the opening screen,** and the phone's own video chip plays it. Keep it under 9 MB.
11. **In a game, one clock moves everything that drifts.** Bubbles read the same value, each a little out of step, instead of having an animation each.

## Budgets for a mid-range Android phone

These are goals, not results.

| Measure                                           | Goal           | If it fails                                    |
| ------------------------------------------------- | -------------- | ---------------------------------------------- |
| Frames per second while dragging                  | 55 or more     | Remove bobbing and clouds on slow phones first |
| Village visible after the splash                  | under 1 second | Load the outer islands later                   |
| Memory used by the village                        | under 40 MB    | Lower the size of the island picture           |
| All village and creature pictures in the download | under 3 MB     | Lower WebP quality                             |

Consider React Native Skia only if dragging stays under 50 frames a second after those steps, or when there are more than about 150 moving things.

## How to measure on a phone

1. Install a preview build, not Expo Go: development mode is several times slower.
2. Android: Developer options, then **Profile HWUI rendering**, "On screen as bars". Drag the village for 10 seconds. Bars should stay under the green line.
3. Repeat at night (more pictures) and after 10 minutes of play.
4. Write the phone, the date and the result in the table above.
