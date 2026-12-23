# Paul Dumas, the beaten sign

23 December 2026 · Bridge shops

> I think the texture is not right though. Like if you zoom in, you can see in the original, it looks like it's a metal plate that was sort of banged from the other side to create these little dipples. But I think you just drew circles, which looks completely wrong.
>
> Simon, 23 December 2026

He is right. The plate at full size shows low round bumps, edge to edge, uneven, with a thin crease between them. Each is light above and dark below.

## Worked

- **The places of the bumps come from the plate.** `tools/storefront/dumas_sheet.py` brings Maciet 309-20-34 square to the sign with the plate's own camera, hides letters, bars and shadows, and keeps the middle of every bump it can tell apart: 4,448 of them, about 18 mm across. Where something covers the sheet, they go on at the same spacing. Only the middles are stored.
- **Relief from caps that meet.** Every middle gets a round cap, and the highest cap wins at each point (`beaten` in `src/dumas.ts`). That alone gives domes that touch and creases between them, 1.6 mm deep. No tone is drawn. The sun does the shading, and a point deep between two crowns sees less of the sky.
- **Shadows of thin strips.** Letters and bars are 12 to 16 mm wide, less than one point of the sun's shadow map. The picture that holds the slopes also holds how far each strip stands out, and each point of the sheet looks through it towards the sun. The letters now stand 15 mm off the sheet, not 30.
- **Every line slid onto the plate.** A script moves each stroke until it lies on the brightest pixels, and each zigzag until it lies on the darkest. Letters had been up to 14 mm off and the lower zigzag 25 mm too low. The E has a full foot, half lost in a dark patch, where we had a short one and a square stop.
- **Letters as flat strips**, 14 mm wide as in the plate, square at the ends, with soft uneven patches of tone. Bars are flat too, not round cords.

- **Shade.** From release 31 the front stands in shade on the walk, and the bumps vanished. `src/renderer/shelter.ts` writes the light of the shade anew after `aomap_fragment`, so a finish that changes it there is overwritten. The sheet now does it just before `totalDiffuse`: the upper side of a bump gets more of the sky, the lower side and the crease less. Keep it weak (1.1 times the tilt); at 3 it looks like pebbles.

- **Name before bumps.** On the live front, lit bumps were as bright as the letters. The sheet is now darker and warmer (0x5f5a50), its bumps 1.1 mm deep and struck with more uneven weight, the bars nearly black as in the plate, and the letters pale with bands of tarnish. Checked at 5, 15 and 30 m, in the light of the plate and of the walk.

## Did not work

- Bosses with a shiny finish: gold pebbles.
- A critic failed the first relief version at 2.5: the bumps were too small, because too many had been added between those that were read, and flat on top. They are now fewer and evenly round.
- Judging tone in a tight crop of the scene. The exposure follows the crop, so everything turns pale. Cut the crop out of the whole view.
- Dull dark dots in a pale net. Near the middle of the sign the light turns and the plate shows the crease as the paler part. That small piece was read as hollows and drawn as tone over the whole sheet. Look at the whole surface at full size before deciding which way a relief goes, and never draw the shading.

## Inferred

- The metal and its colour. The plate is grey.
- The bumps behind letters, bars and awning, and those of the soffit.
