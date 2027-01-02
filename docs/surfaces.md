# The surfaces of the fair

> yeah light and surfaces makes sense we should go much deeper there
>
> Simon, 23 December 2026, after comparing us with Unreal's demos

Those demos rest on scans of real things: colour, relief and roughness taken together from one piece of stone. Ours mostly borrow a scan's grain and lay it over one tone. This page lists what a visitor sees most and closest, what we have, and what each needs. The order is a judgement from the critics' answers (pale stone and plaster give away 14 of 22 photographs, leaves 19 of 79), not a count of dots.

## What every surface must have

1. **Tone from the plate.** Measure red over blue, brightness and spread in linear light, the plate beside ours, in sun and in shade. A scan gives relief and variation, never the colour of 1925.
2. **Relief from a scan, colour and relief from the same spot.** A pore must be dark where it is deep. Roughness changes with them.
3. **Things that stand, stand.** Where a surface is rougher than it is wide (gravel, roughcast, bark, grass) a flat picture turns into streaks. Follow the line of sight through it (`src/renderer/standing.ts`) or build it.
4. **No repeat.** Lay the scan on twice at sizes that never meet (`scanStone`), turn it from slab to slab, and add slow changes over metres that belong to the place: feet, rain, soot.
5. **Edges that were used.** Rounded by 3 to 8 mm, paler where rubbed, chipped here and there, dirt in the corner.
6. **Dry and dusty.** Roughness .85 or more outdoors, except polished marble, glazed tile, glass and enamel.
7. **Seen from eye height and from 50 cm, in the study's new light.** A good surface in flat light still looks fake.

## The list

Scans are CC0 from [Poly Haven](https://polyhaven.com/textures) (P) and [ambientCG](https://ambientcg.com) (A). They were picked from preview pictures and have to prove themselves beside the plate.

| # | Surface | Now | Best scan to try | What the photographs of 1925 show | Owner |
|---|---|---|---|---|---|
| 1 | Pale plaster and staff of the pavilions | One tone, scanned grain, even pores | A Plaster001 and Plaster002 for relief, A Concrete034 for slow stains | New that spring: no cracks or peeling. Float marks, joints half stopped, soot under ledges, mud splashed at the foot | surfaces |
| 2 | Gravel of paths and courts | A flat scan, streaks at eye height; standing stones on trial at A45409S | none for the stones; P stadium_limestone_gravel_floor for the dust between | Pale limestone chips with dark ones among them, darker beside beds and doors | ground |
| 3 | Limestone and cast stone: steps, plinths, quays | Grain without beds or shells | A Travertine009 at low strength, A Concrete048 for cast blocks | Blocks that differ slightly, worn step edges, dark foot (A45409S) | surfaces |
| 4 | Trodden earth and sand | One scan, too even and too warm in shade | A Ground102, P park_dirt | Pale where people walk, twigs and leaves at the sides (A47996S) | ground |
| 5 | Leaves of trees and hedges | Flat green, equally lit through the crown | scans in use, LeafSet014 to 029 | Nearly black inside, olive to grey, bright only at the rim (A47999) | trees |
| 6 | Lawn | Blades near by, a flat tone beyond | A Grass004 for tone, blades stay built | Uneven, yellow in patches, long at the edges | ground |
| 7 | Bark | Even lilac-grey stripes | P bark_platanus for planes, A Bark014 for chestnuts | Dark trunk with light only on its edge (A48000) | trees |
| 8 | Marble | Traced from plates, soft within 1 m | the plate for the veins, A Marble022 for the grain between | Every slab different, waxed or matt outdoors (A45409S) | surfaces |
| 9 | Painted wood: chairs, fences, shutters, booths | One flat colour with faint grain | A PaintedWood009C for relief under paint | Fresh paint, brush marks, bare edges on chairs | surfaces |
| 10 | Roughcast of village walls | Even coarse speckle at any distance | P plastered_wall_05, standing grains near by | Fine trowel ridges, a soft tone from 30 m (A47999) | bridge plaster |
| 11 | Brick | Laid brick by brick, tones too alike | P brick_wall_10 for the face of a brick only | Courses and tones differ by building; measure each | surfaces |
| 12 | Paving, setts, asphalt | Scanned, blank from afar | P cobblestone_floor_08, A PavingStones151 | Sand in the joints, crown worn pale | ground |
| 13 | Roof tiles, slate, zinc | Even rows, too red | P clay_roof_tiles_02 for one tile | Rows wander, tones mixed (A48000) | surfaces with the village |
| 14 | Iron, bronze, gilding | `agedMetal.ts`, dust and film | A PaintedMetal004 for knocks only | Dull, dusty on top, dark in hollows (A73764X) | surfaces |
| 15 | Awnings, curtains, flags | Woven grain, few folds | none chosen | Sagging, faded along the top | cloth, flags |

## Found so far

**Plaster (1).** The grain on our plaster came from a scan of cast concrete. `tools/plaster_scan.py` packs a scan of real floated plaster, with tone and slopes from the same spot, into channels of the `wear` picture that nobody read, so it costs no picture. `floatedPlaster` in `src/renderer/scans.ts` lays it on: arcs of the float, and torn sand between them. It covers boxes in `PLASTER` and `COAT` and the `plaster` of the `Form` pavilions. It does not reach forms with their own paint yet, because carved ones would get trowel marks. From across the street A45579S is nearly even, so clouds of tone on new staff are held to a third. On that plate the walls measure .49 with red over blue 1.2 to 1.3, ours .17 to .22 and 1.0: that is the light, not the paint.

**Round shafts:** choose the plane of the scan grain by grain, or the change of plane is a ruled line down the column.

**Patterns (bricks, joints, courses).** Draw them once into a picture that repeats: write `tools/patterns/<name>.glsl`, run `node tools/patterns.mjs`. Colour goes into the picture, and how far things stand out into its fourth channel. The card makes the coarser copies, so nothing in a finish asks how far off it is. Held against 64 looks a dot on a wall from 1 to 60 m, the formula for Italy's bricks was 11 to 16 % too dark from 25 m on, with less than half of their play left. The picture is 2 % too bright at most and keeps four fifths of it. Within 5 m the formula was sharper by a little, and the grain hides that.

## First three

1. **Pale plaster** (1), at Belgium and on the esplanade: it is on most of the fair and is named most often.
2. **Limestone and cast stone** (3), at the Ville de Paris, the steps and the quays.
3. **Gravel** (2), by the ground thread, from the stones of A45409S.

The trees thread takes leaves and bark at the same time. Each counts as done when a blind judge prefers it at eye height and at 50 cm, its time is measured, and its line here says what was found.

## Blank surfaces, one after the other

Simon, 27 December 2026: "Like a lot of places have like pretty blank textures, like just looks like a flat polygon or something, and that really detracts from the realism."

Walk the usual ways, list what is flat by how much of the view it fills, and mend from the top.

- **In the scene:** a scan of floated plaster and slow stains on every pale wall (`stainShare` in `src/renderer/scans.ts`, 3 or 4 picture readings a dot), thin cracks in cement, loose pebbles on roads (`src/renderer/pebbles.ts`, one sparse layer without a picture), the splashed foot of the Provence street wall, and the French gallery's plaster copied from its plate (`tools/court_plaster.py`), and `tyrol`, the fine roughcast of the Maison de Tous. Plain plaster in rooms (`indoors walls`, `indoors ceiling`) and polished floors (`glazed floor`) take `src/renderer/roomFinish.ts`: marks of the float or clouds in the stone, never weather. The other shapes named `indoors` are cloth, furniture and plaster together and stay smooth until they are told apart.
- **Next:** the town hall's tower in one white tone (A47996S), ground that still looks smooth beside its plate (A46201, A45671S's drive), shaded concrete, walls of the halls. Mud lacks patches several metres wide (A45405). Streaks lie over the tops of the bridge's plinths (14.7, -8.7).
- **Leave Britain's stains as they are.** Its plate shows a clean wall in the sun.
- **Render on the bridge is even.** The beam over the sign in A45530 strays by under 1 % of its tone at every size from 4 to 30 cm, and two blind judges called more than that blotches. Clouds go over metres. A bump that looks right in full sun mottles a wall the sun only grazes, so look at both (`limewash` in `src/kit/streetMaterials.ts`). Measure on a patch without a shadow edge in it.
- **Compare at one size.** A picture 800 dots wide looks flatter than one of 1,200, and that is not the wall's fault. Italy's brick, drawn at 1,200 dots beside an older picture of 1,600, lost with two judges for that reason alone.
- **Italy's front (A47919S):** joints, a dark line under every step, grey dies and greyer flutes, all by height and without another picture reading. Two fresh judges chose it, one clearly and one narrowly. Soot in upright streaks looked painted on; let it follow the mouldings. The grey panels had clouds the size of a hand and a grid from a sand picture that came back every 23 cm. Their grain is computed now, one reading fewer, with thin scars above the band. Still open: larger repairs and paler strips along the edges of the piers, bricks that read as thin dashes.
- **The club's porch (A45586, A45609)** had its plasters the wrong way round: lumpy pillars under a smooth, cloudy wall. Look on every plate for which part was floated and which was thrown before choosing a finish.
- **Mud (A45405)** has its tone apart from its relief in `daub`, so that the dabs show in the shade, and its stains are colours of the corners. A direction for a picture taken from the face itself, on an uneven wall, draws worms: lay it on the nearest fixed plane.
- **Lay the plate flat before calling a floor blank.** The grey sheet round the garden court (A46166S) was no blank surface but the wrong one: herringbone brick, a pale band and earth lie there. A dozen lines of numpy with the fitted camera (yaw, pitch, fov, shift) give its sizes to a few centimetres.
- **Limewashed brick (A45440), tried and lost:** one smooth sheet per course, with fewer dark joints. Four of four fresh judges kept the brick that is there: its lumps and the soft broken shadow under each course matter more than the flat face. To mend next: finer grain on the sunlit low wall, and its shaded ends, whose joints are ruled too neatly.
- **A marble has every tone (A45594S).** The red pillars of the French gallery cut a scan into a dark ground and pale pieces. Two tones look like camouflage. Their own picture, lifted from two plates, was there all along: taken as it is, from ground through dim pieces to white, with the scan only breaking up the blur, it matches the plate and takes one reading less.
- **Count before you colour (A45401S, A46201).** The red glass of Czechoslovakia looked like planks because its courses were a third too tall. The spectrum of a strip of the plate gives their number in seconds: 32 on the pier in both.
- **Fresh paint has no stains.** The dolls' pavilion (A47224S) got clouds on its cream boards, and a judge saw concrete. `gypsum` is the finish for painted boards.
- **A cast or printed pattern repeats: average its copies.** Lay the wall flat, find the repeat in its autocorrelation, bring the copies over each other and take the middle value. Five to twelve copies cleared the grain of an autochrome and gave Pomone's walls their real design (`tools/pomone_garden.py`). Look for it on friezes, wallpapers, tiles and grilles.
- **Relief stays flat in shade.** Pits, lumps and mottle have to be painted into a shape's own colours, as on the bakery's pillars (A47999).
- **Try a wall on a small copy first.** The same formula in numpy, at the plate's own scale beside the plate, shows in seconds what a drawing shows in ten minutes.
- **Fine roughcast is even (A45637, A45638S, A47999).** Its small share of clouds stood in a branch it never reached, so it looked like marble at Spain and in the village. The ripples come from the readings that were there. Both judges chose it, and both still find them a little too regular.
- Gravel that stands up in three sizes took up to 30 steps a dot and new shapes. It was dropped for the pebbles.
