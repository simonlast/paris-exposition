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
- **Next:** the 1,200 to 1,500 pieces that the first view still lacks once its file is there. The list for it is made in a window of 1440 x 900, the mini's
  visitor has 1512 x 982, so all is asked for a tenth finer. A list made anew also holds what these shadows need.
