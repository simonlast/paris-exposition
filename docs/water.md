# Pools and still water

The 1925 plates show small pools as dark water, a little green with silt (lightness 21 to 36 where it mirrors dark things), that mirrors trees and walls, still as glass, under a thin dark rim. Near your feet you see through it to a silty bottom. A45677, A45691 and A47088S show it best.

## Use it

- A rectangular basin: `stillWater(width, depth, { corner, sunk })` from `src/places/cours/pool.ts`. `sunk` is how far the water stands below the rim. `tiles` lays a tiled floor under clear water.
- A sheet of any outline: `stillSheet(outline, { open: true })` from the same file.
- Say `open: true` when nothing stands in the middle. The surroundings are then seen from the middle of the pool, instead of from near its edge. Where plants stand in the water, `userData.seat` of the sheet names a point well away from them, in its own frame: from close beside leaves the mirror is all streaks (`moserWater`).
- Sheets that lie within a metre of each other and together measure less than 22 m share one picture. That suits a fountain with steps. Say `userData.alone = true` for a basin beside a canal: in a picture taken 5 m away, the pots round the basin broke up into lines of dots.
- Any other shape: name the group or mesh `glazed-water of …`, spelled that way, in a dark colour near 0x1a211b. The kit gives it the water and registers it for a mirror. Named `glazed water`, with a space, it is painted glass, flat and blue.
- Everything outside the pools, the fountains and the river is dry. Only the wall under the rim is wet.
- Don't paint the mirror. The code below finds what each pool shows.

## Jets

`addJet({ from, push, floor, bore, basin })` from `src/renderer/jets.ts`, in metres and metres a second in the scene's frame, while the building is made. `floor` is the height where it lands and `bore` half the width of the thread. `basin` is called once, when somebody first comes near.

Each jet is two ribbons along its arc, turned to the eye: its heart, and the drops that stray. Their water is one picture, `src/renderer/jetPicture.ts`, painted once in the page in about 0.15 s. Across it runs the time at which water left the pipe. A drop keeps that time while it flies, so it keeps its place in the picture, and the picture only slides along the arc. Streaks grow longer as the water falls faster without any further work. Thousands of drops cost as much as the ribbon, and the smaller copies of the picture hold the right mean from afar, so nothing flickers. The first half second is a clear rod. Where a jet lands, crowns from the same picture and beads leap up. The fountain with 128 jets takes a fifth of the triangles of the version with single drops. Drops grow with the width of a ribbon, so a strong jet is several jets beside each other. The jets are not in the mirror, where they would stand still.

What makes water look like water, from the photograph and a [slow film of a garden fountain](https://archive.org/details/4k-free-stock-footage-mariojrmatos-water-jet-fountain) (Mário J. R. Matos, CC BY 4.0):

- Falling water is separate streaks, never a veil. A soft white ribbon looks like a ghost.
- It is greyer than the sky and brighter than a wall. Pure white looks like paint. Only a few drops catch the sun.
- Where drops land the surface has rings, low torn crowns and beads that leap a hand high. No lasting foam.
- The basin is restless everywhere, most near the jets, and what it mirrors breaks up in long pieces.

## Waves under jets

Water that falls into a basin moves all of it: rings run out from every place where jets land, cross, and come back from the rim. Simon on 26 December, of a version with waves only near the jets and a random chop elsewhere: a "very local effect" that "doesn't perturb at all in more global effect".

- **The whole basin:** `src/renderer/swell.ts`. Jets that never rest keep a steady swell, a sum of eight wavelengths from 17 cm to 1.1 m. Each swings at the one pace that weight and surface tension give it. For each the wave equation is worked out on a grid with the true plan of the basin, its rim and the stones in it, until as much dies as comes in. What is kept are two still pictures a wavelength: how far every place swings in time with a clock, and a quarter turn later. All moments in between follow from these two, exactly, and nothing repeats. So the shapes of the rings, their crossings and echoes are true, and no frame works out any wave.
- **Light on the floor:** the same waves say how domed the water is. Domes gather the light and hollows spread it (`swellBend`), which draws the bright nets that wander over the floor. Read only within some metres.
- **Single drops:** `src/renderer/rippleLoop.ts`, a loop of small rings 1.6 m wide and 1.6 s long, only where drops land.
- **Small round basins:** `stirredBasin` in `fountainWater.ts` has rings of five wavelengths that run in and out from the circle where the threads land, and those the rim sends back.

- **Hard landings:** `src/renderer/froth.ts` is one picture of foam and bubbles. `churned` in `fountainWater.ts` lays it where jets land: closed in the middle, torn into lace as it rides outwards, over a pale cloud of bubbles. The jets add spray and mist by how fast they land (`force` in `jets.ts`). Keep the cloud small: when it reached a metre and a half the whole basin went milky.

A worker makes the pictures once, when somebody first comes within 150 m: about seven seconds in a container with one core. They take some 25 MB on the card. Once a frame, and only while the basin is in sight, `stirWaves` in `src/renderer/ripples.ts` adds all waves up into one picture of 512 dots a side: slope, dome and the square of the slope, by which far water knows how rough it is. So a dot of water reads one place for all waves. When every dot added them up by itself, 12 looks and 4 more for the floor, the Mac mini took 3.5 ms more at 11 m, and the basin had to wait.

Stirred water doesn't follow each mirrored ray either (`poolRough` in `around.ts`): the long waves alone say how far away the mirrored thing is, in three looks, and the rings of drops only turn the ray. Taken from level water instead, the distance jumped at the edge of every mast and house, and drew straight upright lines through the waves. Rays followed one by one through steep waves broke up into dots.

Tried and dropped: rings painted with sines over a whole basin (they look like contour lines or syrup), faint rings of single drops everywhere (it seems to rain), and a random chop away from the jets, which has nothing to do with them.

- Lalique's fountain (`src/places/south/lalique.ts`) has one from each of its 128 scrolls. The only photograph with the water running was taken at night, [Roger-Viollet 261022](https://www.galerie-roger-viollet.fr/en/photo-exhibition-of-the-decorative-arts-of-1925-paris-261022-924584112). A45486 and two postcards show it dry by day. We chose the running water. The arcs were read off that photograph: they slope down at once, at about 2 metres a second at the top and 3.4 at the foot, stay fine threads for two metres and all land 2.9 to 3.7 m from the middle.
- The child's fountain in Vacherot's garden (`curtain` in `src/places/south/vacherot.ts`) was running in September: in A46722S and A46721S fine threads fall from the rim of the lowest disc all round, clearest at its sides, and the water is bright in a ring below. In A47055S a thread hangs from the left lip of the wall fountain. The other lips and the other three fountains are taken to run too.
- The fountain of the City of Paris (`spouts` in `src/places/outer/ville.ts`) has a thread below the spout on the right in A47657S and A47658S. All four are taken to run.
- Pomone's hall has a small jet, after the photograph of the hall. Jets are lit by the open sky, so one indoors needs `room`, the light of the room against that of the sky, or it glows blue.
- Not running in any photograph: Sèvres, Guévrékian's pipes, Alpes-Maritimes, Monaco, Britain, Greece, Nancy, the village. They stay still. The arches of the Nymphéas garden glitter from glass beads, not from water.
- A fountain with a goat's head and two spouts runs in A46209, A46717S and A46718S. Its place is not known, so it isn't built.
- The fountain heads of the main gate are plaster, cast to look like water. Nothing runs there.
- Roux-Spitz's fountain stands dry over a still basin in its plate (volume XI, LXXVIII). No picture of it running was found on 23 December 2026. The Canadian Centre for Architecture has an album of the architect's fountains, not online ([record](https://www.cca.qc.ca/en/search/details/collection/object/421)).
- Moser's garden (`src/places/outer/moser.ts`) has one tall jet by day, in the middle of the pebble round (volume XI, LVI). The plate shows one slender stem that loosens above two metres, and its pebbles stay plain to see. Its top is above the edge of the plate, so 3.3 m is a guess from how it thins. In A45406S it is turned off, with `off`.

## How it works

Within 45 m of a pool, `src/renderer/around.ts` looks around once from 30 cm above the water and keeps what it saw with its distances. Every pixel of the water follows its mirrored ray through that picture, with long strides where a small map says the air is empty and short steps near things. It takes eight steps a stride, and four among the waves of Lalique's basin (`steps` of `poolAround`), where nobody sees what is narrower than a hand. Every dot of water does this while one moves, so each step counts: near the rim half the screen is water. So the mirror is right from every side, and standing at a pool costs no drawing. The picture is taken ahead by `tools/makeMirrors.mjs` as two files, the light and the distances, which lie at the home of the shapes. `src/baked/pools.json` names them, and `src/renderer/poolFiles.ts` fetches them beside the page and puts one strip on the card in each frame. **When something round a pool changes, push a commit with `[take pools]` in its message:** GitHub's machines take them again ([mirrors.yml](../.github/workflows/mirrors.yml)) and leaves `src/baked/pools.json` in the artifact "mirrors", to be committed. Pools round which all is as before keep their files. Old files do no harm but for a mirror that lacks the change until one stands still. A pool that has moved, or has no files, is drawn while you walk: each of the nine sides in six parts (`turn` of `renderStatic`), one every third frame, or every second within 12 m. That cost 17 ms in each of those frames on the Mac mini. Three pools can have a mirror at a time, because Moser's ring, canal and basin lie side by side.

In a photograph, and for whoever has a pool before them, every pool gets a true mirror (`drawMirrors`, `atRest`): the fair drawn once more from the eye's own image under the water, as shop windows do. Nothing can tear, and edges are as sharp as the picture. It has to be in plain sight and fill at least a thousandth of the picture, three times that on the way. A photograph has room for four, a walker for three.

**On the way too** (`onTheWay`). Each mirror holds how far away everything in it is, and a dot of water follows its ray through that, as shop windows do, so one mirror fits the next steps as well. Meanwhile the next one is drawn, for where the eye will be by then, in six upright strips, one every third frame. Each strip is a small picture of its own: drawn as sixteen parts of one large picture, all its samples were fetched and put back in every frame, which took 3.9 ms in Moser's garden. The next one is begun once the eye is 30 cm from where the last was drawn (`worn`), after a rest at once: begun sooner it took a third more pictures and was no truer (.38 beside .34 off the true mirror in a test pool). It reaches past the screen for whoever turns. Whoever stops keeps the last one until that of their own place is whole, and sees no change. Until 29 December 2026 only somebody at rest had a true mirror, and on the way the round picture showed: taken from one point, it can't know what stands behind a pillar at the rim, so rows of pillars broke into combs of stripes and the sky was gone. Simon: "reflections in water look really bad when you're moving, then slowly resolve when you stop". The round picture now only shows in the first frames, for small pools far off, and at the edge of a quick turn. Each strip has only the leaves of the trees that stand in it (`drawMirror`): with those of the whole mirror in each, a strip at Moser drew 4 to 5 million triangles for 95 by 69 dots.

**Turning away and back.** There is room for two rows of mirrors. Of two that were drawn near by, the one that shows more water beyond what the new one shows stays, and a mirror of where somebody stood and looked counts nine times one of the way (`putAside`). Counted in dots, half a pool drawn on the way passed for the whole, and a glance away of one second still cost the left half its mirror. In each frame the row that shows more counts (`turnBack`). Whoever glances aside while walking on has left both behind. Where a tenth of the water in view lacks a mirror, the next one therefore gets a strip with every frame (`bare`), and out of sight nothing fades. Until 29 December 2026 the mirror of the last corner in view replaced the whole one, and whoever turned back saw the round picture, combs of stripes and all, for half a second. Simon had named it.

The copy of a mirror counts the two dots round the edge of a thing as part of that thing (`copy` in `around.ts`). They hold some of its colour, smoothed. Followed with what lies behind, they left every pillar with steps and a thorn at its top as one walked. Following each edge dot four times mended a third of it at four times the work, this most of it for next to nothing.

**Turning away and back.** There is room for two rows of mirrors. Of two that were drawn near by, the one that shows more water beyond what the new one shows stays, and a mirror of where somebody stood and looked counts nine times one of the way (`putAside`). Counted in dots, half a pool drawn on the way passed for the whole, and a glance away of one second still cost the left half its mirror. In each frame the row that shows more counts (`turnBack`). Whoever glances aside while walking on has left both behind. Where a tenth of the water in view lacks a mirror, the next one therefore gets a strip with every frame (`bare`), and out of sight nothing fades. Until 29 December 2026 the mirror of the last corner in view replaced the whole one, and whoever turned back saw the round picture, combs of stripes and all, for half a second. Simon had named it.

A second picture leaves out what stands within 2.9 m of the rim. When a ray passes behind an urn or a flower pot, both pictures are followed. Whatever the ray meets first counts: something in the second picture, or the next thing in the first one, where the ray comes out from behind the urn.

`src/renderer/water.ts` holds the look: how much comes back at each angle, the bottom, the murk, and a breath of wind now and then.

Until a pool has its first picture, `waterPlain` gives back soft crowns with the sky between them. After the page opens that can last many seconds, because no picture is drawn while the rest of the fair arrives.

## Traps

- The true mirror lies at the water, `sunk` below the sheet at the rim. When it lay at the rim, everything near the edge stood too high and the slab under the Polish urn was gone. It draws nothing lower than 4 cm above the sheet, because slabs seen from below are hollow.
- A photo view says nothing about the mirror that somebody sees while walking. Look at both.
- The hard places for the traced picture are narrow canals with pots along the rim, seen along their length from afar (A45406S).
- A building closer than 2.9 m to the rim is cut open in the second picture, and shows its dark inside. So a ray must never stay in that picture once it has come out from behind the urn. When it did, A47088S had black hairlines and a dark rim round the mirrored vase.
- What no side has filled must hold plain sky and never zeros. A distance of 0 stops every ray at once.
- To try a change of the shader in seconds, read the stored picture back once and run `aroundGLSL` over it on an empty page.
- Judge the mirror close up along pillars and urns. Teeth there mean steps that are too long.
- The picture knows only the first thing in each direction. What hides behind an urn comes from the second picture, and what hides behind that is stretched.
- Rays ignore whatever is lower than 10 cm above the water, because that is the paving. In the middle of a round or square basin the limit is 3 cm, so a pillar in the water touches its mirror image. A basin of an odd shape keeps 10 cm.
- One place cannot see a pillar all round, and half its mirror image is lost. Put `pillar` in the name, `glazed-water round a pillar`. Then the second picture is taken from across it, instead of without the rim.
- Plants that sway stand still in the mirror.
- The bottom gets bright quickly in the sun. In the plates it is hardly there.
- The mirror has to follow the sun: the files hold the walk's daylight, so a change of that needs all of them anew (`--all`).
