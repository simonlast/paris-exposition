# Pools and still water

The 1925 plates show small pools as dark water, a little green with silt (lightness 21 to 36 where it mirrors dark things), that mirrors trees and walls, still as glass, under a thin dark rim. Near your feet you see through it to a silty bottom. A45677, A45691 and A47088S show it best.

## Use it

- A rectangular basin: `stillWater(width, depth, { corner, sunk })` from `src/places/cours/pool.ts`. `sunk` is how far the water stands below the rim. `tiles` lays a tiled floor under clear water.
- A sheet of any outline: `stillSheet(outline)` from the same file.
- Any other shape: name the group or mesh `glazed-water of …`, spelled that way, in a dark colour near 0x1a211b. The kit gives it the water and registers it for a mirror. Named `glazed water`, with a space, it is painted glass, flat and blue.
- Everything outside the pools, the fountains and the river is dry. Only the wall under the rim is wet.
- Don't paint the mirror. It comes from the [one system for all reflections](glass.md#one-system-for-all-reflections).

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

A worker makes the pictures once, when somebody first comes within 150 m: about seven seconds in a container with one core. They take some 28 MB on the card. A dot of the basin's water takes 12 samples of them, and 4 more near by for the light on the floor. `fountainRipples` in `src/places/south/fountainWater.ts` holds the plan and numbers for Lalique's basin.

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

Every flat sheet of water tells [reflections.ts](../src/renderer/reflections.ts) its outline and its height when it is built (`addWater`). From there on it is a plane like a window or the river, and [glass.md](glass.md#one-system-for-all-reflections) says what it shows.

`src/renderer/water.ts` holds the look: how much comes back at each angle, the bottom, the murk, and a breath of wind now and then.

## Traps

- The mirror lies at the water, `sunk` below the sheet at the rim. When it lay at the rim, everything near the edge stood too high and the slab under the Polish urn was gone. It draws nothing lower than 4 cm above the sheet, because slabs seen from below are hollow.
- The bottom gets bright quickly in the sun. In the plates it is hardly there.
