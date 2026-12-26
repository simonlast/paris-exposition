# Shadows and mirrors ask for shapes once the door is open

26 December 2026 · Open the scene faster as detail grows

- **Read** from the Mac mini's lists of a new visitor at 100 Mbit/s. When the first picture is drawn, after about 13.5 s, only 1,200 to
  1,500 of the 33,000 pieces in view are too rough to be shown. With the sun counting a 64th (the-eye-opens-the-door) the
  eye had all of these after 16.5 s, 5.5 s sooner than without. Yet the door opened after 21.2 s: it also waits until
  what stands around the eye is there in a coarse shape, and those steps stood in line with 150 MB for the sun's map.
- So the 64th won 0.7 s and no more, as the wait only moved from the first view to its surroundings.
- **On the live page** (55.13) it was worse. The file of the first view came to its end only after 27.3 s, together with
  the door, as it got a fifth of the line beside those small parts.
- **Now** (`unseen` in `src/marquetry/chooser.ts` and `joined.ts`): until the door opens only the eye asks, and what stands around it
  as before. Outlines come as before, so no house casts the shadow of a block. When the door opens, the sun's map
  and the mirrors are drawn again and ask. This replaces the 64th at the opening. After a jump all stays as it was.
- **To see on the mini:** how coarse the shadows are in the first seconds, and how soon they are fine. The map is drawn again at most every 120 pictures while shapes are on
  their way (`recast`), which may be too seldom here.
- Tried in a container on the live page with these lines changed: it opens, and the sun is asked again after the door.
  Without a real card nothing is ever missed there, so neither the gain nor the shadows can be seen.
- **Next:** the 1,500 pieces themselves. The list of the first view is made in a window of 1440 x 900, the mini's visitor has
  1512 x 982, so all is asked for a tenth finer.
