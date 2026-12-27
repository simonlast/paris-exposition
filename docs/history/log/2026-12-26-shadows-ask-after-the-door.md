# Before the door the sun asks only for the shadows in the picture

26 December 2026 · Open the scene faster as detail grows

- **Read** from the Mac mini's lists of a new visitor at 100 Mbit/s. With the sun counting a 64th (the-eye-opens-the-door) the
  eye had its picture after 16.5 s, 5.5 s sooner than without. Yet the door opened after 21.2 s: it also waits until
  what stands around the eye is there in a coarse shape, and those steps stood in line with 150 MB for the sun's map.
- **First try** (528369302): neither the sun nor the mirrors ask before the door. The mini opened after 16.8 and 17.3 s in place of 22.3,
  with 190 MB in place of 257. But for 1.6 s the trees at the left threw the shadows of blocks across the road, and then these
  got finer in steps one could see. Not live.
- **Now** the map of the sun holds, until the door opens, only what throws a shadow into the picture (`src/marquetry/shadeSides.ts`).
  Two sides that follow the light into the view take the place of the near and far side of the sun's camera. At the entrance
  they leave 18 % of the map's ground, the part at the left with the trees. All that is in it is asked for as finely as ever, and the
  door waits for it, 2.5 s at most (`shadeLacks`). Mirrors ask for nothing yet (`deaf` in `store.ts`).
- When the door opens, the map is drawn again with all that belongs in it, and the mirrors too, and both ask for the rest. Until it comes,
  whoever turns round at once may see coarse shadows there.
- Tests: whatever is seen, and all between it and the sun, lies inside the sides, for three suns and all directions. The 18 % were worked out
  for the entrance and today's sun. How many bytes that is, and how it looks, only a real card can tell.

## What the mini found, and what changed

Two visits with 6171cdbaa: the shadows are right from the first moment, but the door opens after 22.6 s, 1.3 s later than live. And
whoever turns to the right at once sees the bed of roses before the Grand Palais in large shards for a second.

- **The wait for the shadows always took its full 2.5 s,** as the map went on lacking steps that nobody was fetching. Now it ends once nothing is on its
  way for the sun (`brings` in `store.ts`). On a slow line it may take 6 s.
- **The sun took the first 28 MB again,** since its share of the map counted as much as the eye. It counts a 64th again.
- **The roses:** what stands around the eye may be 32 dots off before the door, and had only been finer because the sun's whole map asked for it. Now all within 30 m is asked for as
  if it were in view, but two times coarser, and the door waits for it (`lookAround` in `joined.ts`).
- **The file of the first view** was 48 MB in that build and 39 in the live one, and the eye still lacked 2,007 pieces beside it, 666 live. The list for it
  was written after the door, when the sun had begun to ask for all again. Now it is written just before (`door` in `tools/firstPage.js`), after 90
  more pictures, so it also holds what stands close around. That the time of writing explains all of the difference is a guess.
- Not seen with real shapes yet: a container has none that fit.

## A list from many pictures

The second try (f043c98d6) opened after 20.2 and 20.4 s on the mini, 21.2 and 21.3 live, with the road, the roses and the shadows right in the
films. Two things were left:

- **Tall grass at the foot of the Petit Palais,** a little more than 30 m from the eye, came in shards for half a second after a turn to the left. `close` is 45 m now.
- **After its first file the eye still lacked 1,657 pieces,** 94 MB unpacked, and asked for them one round after the other from 14.4 to 18.6 s. It isn't the
  height of the window, as detail is chosen for 1,300 dots in any window. In the live page, opened in a container, about as many steps lay on the card
  after the file as its list names, so little of it gets lost. What is left is what hides what: the gaps between leaves show other pieces in each window and each picture,
  and the list came from a single one. That is a guess. So the list now takes all that was needed in 90 pictures of each of three windows
  (`gather` in `tools/firstPage.js`), and the build prints how many steps each of them added, which tells whether the guess holds.
