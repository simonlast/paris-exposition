# Far shade from one small file

26 December 2026 · Open the scene faster as detail grows

- **Read** from the mini's first visits: of the 217 MB before the door the large shadow map takes 13.5. It comes in squares, and 38 of 64 are in view from the entrance, as far as the city beyond the river.
- **Now** a rough picture of all 64 comes first, in one file of 2.6 MB: every fourth depth in each direction, a spot of some 45 cm. Between those the page follows the slope, so that no roof stands in the shade of
  its own steps, and keeps the edge where one thing ends before another. Made in 5 s from the squares when the site is built (`tools/roughShade.mjs`), so it needs no Mac.
- Before the door only squares whose middle is nearer than 200 m come in full. Right behind it the others follow, nearest first. The door waits for the rough ones, within the 6 s it may wait for shade.
- **Expected:** some 8 MB, 0.6 to 0.7 s. Not yet timed. A square that hasn't come used to mean no shade at all there, also after a jump back from a photograph. Now it is rough for that moment.
- **Watch for** far shadows whose edge moves in the first second behind the door.

## What else comes before the door

Megabytes, from a visit to 42a32c807: the first view's file 43, pictures 40 (10.6 of them what one looks about in while waiting, 7 the small ones), single pieces now 31, ready-made shapes for the builders 19,
stored light 17, heads of all shapes 15.6, the large shadow map 13.5, trees 10.3, outlines 5, code and shaders 8.5. The ready-made shapes that are drawn from pieces already come without their numbers, 8.7 MB for the whole
fair. The other 10 are houses, reliefs, cloth and shop goods in files of their own.
