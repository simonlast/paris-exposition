# Light and exposure

How the scene is lit, what is settled, and how to check it. Bakes are run by the release thread.

## How it works

- **Daylight of the walk.** `src/light/daylight.ts` holds its look: sky, colour, balance and depth of the film. It counts out of doors; a traced room keeps its own share of light. The sun itself is in `src/light/parisLight.ts`. When it moves, trace again.
- **Sun.** `src/light/parisLight.ts` gives the hour, strength and sky for the walk and for each photograph. The walk is at 8:30 UTC on 21 June, half past nine by the clocks of 1925, with the sun 43 degrees up in the east. Simon asked for it on 24 December 2026. Before, it was a quarter past four on 15 July, equally high in the west. Release 30 had ten in the morning on 28 August, which was cold at the entrance and on the esplanade, where one looks at the shaded side. The sun is 0xffefd9 for photographs and in the bake, and a little warmer on the walk. The low evening sun was 0xffdeb6; under the higher morning sun that turned white plaster and gravel yellow, and Simon chose the look from pictures with the paler one. `bakedSun` in `src/app/world.ts` and `sun` in `src/baked/bounceGrid.json` hold the colour the bounce was traced with. The clear sky gives 0.57 of what it gave before December 2026: on level ground the sun is then about three and a half times the sky, as on a real clear day. Haze raises the share of the sky.
- **Bounced light.** `tools/bounce.mjs` writes the whole site as triangles, and `tools/bounce.py` traces the light into a volume of probes about 1.7 m apart. `src/baked/bounceGrid.json` holds its layout. Two wings carry it to the Concorde gate and past L'Esprit Nouveau.
- **Only real light indoors.** Simon, 22 December 2026: "i think we can make them feel more natural by only using real lights ... it's okay if they get darker". A room gets the daylight that comes in by its doors, windows and glass roofs, its bounces, and lamps that a photograph shows. Never add a glow to walls or goods, a fixed fill, or a boost to one room. If a room is too dark, first check that its openings let the day through in the bake.
- **Glass and cloth.** The bake leaves clear glass out. A pane or cloth that scatters the day needs `userData = { sheer: true, albedo: [0.62, 0.52, 1] }` on its material, and then passes about half of what falls on it. `paintedLight` in `src/kit/kit.ts` is one. Draw it about as bright as the day behind it makes it, .3 to .4 for a roof light under open sky, .3 for the inner glass over Lalique's hall, which its plate shows brighter than the wall below. In a room the trace follows a ray on through such a sheet in both passes, because the loft above it has no probes of its own.
- **Rooms.** An interior needs closer probes, or daylight leaks through its walls and it looks lit from everywhere. Add it to `rooms` in `src/baked/bounceGrid.json`: the centre of its floor, its turn, its size, the number of slices across and `lift`, which stores faint light brighter so that it survives rounding (2 for a room with much glass, 3 for most, 6 for one behind a shaded window). The box should end at the walls, so that no probe stands outside. A box that also covers outside walls needs `inside`, the outline of the room, as the club has: the shader then lights only what lies within it, and the bake drops the probes beyond it. `--pack` applies a changed outline to the last run in a minute. `python3 tools/bounce.py --rooms` then traces only the rooms, if a full bake is on disk. Stained glass from `painting` or `paper` with `lit` passes light in the colours of its picture. The number of rooms costs nothing per pixel to speak of: the shader halves the site until one or two are left to try.
- **Shade on the ground.** `tools/light/floors.py` lays a traced picture of the open sky, one pixel for each 5 or 10 cm, over the ground of the places in `tools/light/floors.json`: the French gallery, the bridge, the esplanade, the right bank, the French village, the pavilions of the Cours Albert and the toy village. All lie on one sheet, `public/light/ground.webp`, which `src/renderer/floor.ts` reads. With names it traces only those places. Trace it again when something that stands there moves: no release does it by itself. A wall that has gone leaves its shade behind as a soft brown stripe on the paving.
- **A new room at once.** `python3 tools/bounce.py 160 --new` traces only rooms that the kept bake lacks, for a first look. `--new="Room name"` traces that room again.
- **A room that moved.** When a building moves, its box in `rooms` moves too. The Dutch hall stood 4.7 m beside its box until 25 December 2026: the front half had the light of the street, and at the edge the grain of the wood chose between the two from dot to dot, so the wall flickered as one walked. `node tools/bounce.mjs "Hall of the Netherlands"` and `python3 tools/bounceRoom.py "Hall of the Netherlands"` trace one room into the present `bounce.bin` in five minutes, without a kept bake. `python3 tools/light/roomPlan.py "Village church" 1.6 4.5` draws the walls with the box on them. End the box behind the inner face of the walls and before the outer one, and give a room that does not fill it an `inside` with the outline of its walls, as the village church has. Where a roof or a bay reaches into it, say in `shapes` in `src/renderer/bounce.ts` what belongs to the room.
- **A box wider than its room.** Ground and walls outside that lie in the box take the light of the room, up to a straight line across the path. Until 25 December 2026 seven boxes did this, most of all the halls behind the Université gates. `skins` in `src/renderer/bounce.ts` turns away only faces that look outwards; to keep out the ground, name the true edges in `shapes`. No new trace is needed.
- **Glass in walls.** The trace leaves out what is transparent, but the windows of the Cours are painted panes (`glass`, `tile`) and count as solid wall. A room behind them gets no day until `panes` in `src/places/cours/index.ts` names them. Look also for a wall that nobody sees from inside, as faces have one side: one closed the chapels of the village church until 25 December 2026.
- **Lamps.** A material with `userData.lamp` sends out light in the trace, exactly as bright as it is drawn. By day a lit chandelier adds only a few percent to a room with windows. If such a room is black, look at the exposure (`white` in `src/renderer/contact.ts`), not at the lamps.
- **First pass.** The first pass has no probes to ask yet, so it follows each ray three steps further. Until 22 December it guessed that every surface saw 60% of the open sky. Two passes could not wear that out, and the back of L'Esprit Nouveau was three to eight times too bright.
- **Only what changed.** Each bake is kept in the project's shared folder, or wherever `BOUNCE_STORE` points: every probe before rounding, and a checksum for each 4 m block of the scene. When `src/baked/bounce.bin` comes from a kept bake, the next one compares the blocks, traces the probes around those that differ and in their shadow, and spreads outwards until nothing differs by more than a stray ray. Rooms may be added, moved or taken out: only the new ones are traced. A changed grid of the site, sun or tracer means everything is traced again, and `--full` asks for it.
- **Shared trace.** `.github/workflows/light.yml` shares a full trace between eighteen free Linux machines. Commit with `[trace light]` in the message, push, and fetch the artifact `light` of that run: `src/baked/bounce.bin` and the kept bake, which goes into the shared folder. No browser or trace has to run on your own machine.
- **Faces turned from the sun** read no shadow, which saves time. They may not count in the mean of their block of four pixels, or their light shows as a white speck on a lit neighbour in shade (release 27, carvings and tree crowns). `litMean` in `src/renderer/shadow.ts` leaves them out. A card may take one difference for the whole block, so never decide for four corners by a mean that can miss one.
- **Shadows.** `src/renderer/shadow.ts` keeps a crisp map 48 m around the visitor and one map of the whole site, drawn once. The second takes over with distance and between 6 and 26 m of height. Its lower three quarters follow the outline in `src/world/fair.ts`, about 12 cm a texel. The top quarter holds the city out to about 1.5 km, about 50 cm a texel. Shadow-only copies of the city's houses and trees stand on the layer `cityShade`.
- **Colour of the shade.** About 25 colour plates show sunlit stone at red 1.03, green 1 and blue 0.94, and shade at 1.02 and 0.96, near lawns too. `plainSky` and `plainBounce` in `src/renderer/bounce.ts` take a little blue out of the light of the sky, most of the warmth out of light thrown back out of doors, and most of the green out of the light from leaves. Until release 36 they took more blue, and shade beside a sunlit road came out browner than on the plates: measure shade against the sunlit part of the same plate (A45557S, A45530), not against white.
- **Exposure.** `src/renderer/contact.ts` measures the picture, mostly around its middle. Outdoors the exposure is fixed, so that shade stays shade. In a picture darker than that the eye makes up for a good half of the missing light, up to 12 times, in 0.9 seconds, and closes in 0.4. The Polish hall comes to about 6 and then matches its plate A45684S. The list `white` names rooms where the eye opens further than elsewhere. Do not raise the limit for all rooms: it also brightens the Polish hall, which Simon found too bright. Photographs follow the same rule. A photographer could expose for longer than the eye adapts, so the `ev` of a survey entry comes on top of it in whole stops. Set it for dark rooms only, and leave the scene about half a stop darker than its plate. A plate without one is opened by `greyDay` in `src/light/parisLight.ts` as its sky is veiled. Check a plate by its sunlit stone first: if that is right and the shade is dark, the sky or the bounce is at fault, not `ev`.
- **Look.** `look` in the same file is the film of the whole fair, on the walk and in the photographs: exposure, balance, how far light and shade part, and how strong colours are. Simon picked it on 22 December 2026 as C of five ("I think I like C the best"), after asking for "photographic quality with deep shadows" without going too far. The five recipes are in `/mnt/project-files/light/outdoor/tools/look.py`. The test pictures had exact light, so set the light right first and leave these numbers alone. Two things changed since: the balance is neutral, because a bluish one made sunlit roads look like snow (A45551), and below `toe` the film flattens out, because on seven plates the deepest shade was 1.6 stops lighter than ours.
- **From the air.** Nothing opens the exposure with height. Where sunlit paving fills the view, the iris closes, and `tests/walk.mjs` fails if more than a fiftieth of a view from 100 m is burnt out. Release 31 lost a tenth of it.
- **Colour of the bounce in photographs.** The bake uses the walking sun, so a photograph gets the bounce scaled and tinted for its own light. Set `bounce` in `parisLight.ts` when the photograph's sun reaches a floor that the walking sun leaves in shade. Without it, a sun more than 12 to 32 degrees from the walk's raises the bounce by up to half.

## Photographs with light of their own

Simon accepted one look for the whole fair on 24 December 2026 ("ok let's ship it and get it fully baked"). `src/light/look.ts` holds it: how strong and warm the sun is at each height, the sky, the exposure rule and the film. Nothing in it may be tuned for one place. A photograph gives only its day and hour (`src/light/parisLight.ts`), its clouds and its haze (`src/light/weather.ts`). A photograph without sky, such as a room or a covered walk, is printed until its palest eighth is pale (`print`), as the plates are. Haze thins with height, or the photographs from the air drown in it (`hazeHeight` in `contact.ts`). The walk doesn't do that: there a room is darker than the street.

A photograph is a still picture, so its light is traced ahead, dot by dot, for its own sun: `public/light/plates/<id>-sky.webp`, `-sun.webp` and `-depth.webp`, together 0.3 to 0.8 MB, fetched when the photograph is opened. The page draws the scene once as always and once in its bare paint (`smoke` below zero in `air.ts`), multiplies the paint with that light and measures the exposure from the result (`plateQuad` in `contact.ts`). Sky and sun are stored apart, so the look, the clouds and the haze can change without a new trace. A photograph that is not in `src/archive/surveys/lightPlates.json` keeps the light described above.

    node tools/fair.mjs
    CHROME=/opt/pw-browsers/chromium node tools/light/plate/draw.mjs .test/plates A45530
    python3 tools/light/tracer/photo.py .test/plates A45530

Position and direction of every dot come from the picture that the page draws, never from the exported shapes: those are coarser, and with them Bernard's dancers (A46160) vanished and roof edges turned black. Many walls are built of skins some millimetres apart, and some shapes are turned inside out. A dot under the outer skin came out black (the gable in A47175S, the vases of the wine towers in A45505), and so did the thin sides of frames and steps, where the depth of the page is a few centimetres off: black dashes along every edge (A45677). So every dot starts at the page's own place or 4 mm before the shape that the eye meets in the trace, whichever comes first (`dots` in `photo.py`). From there it may rise through a skin that it lies under, such as the edge of a lawn (black bands in A45526), where page and trace differ, and 10 cm at most, or it ends inside a statue that stands before the wall (CNAM-XI-26), but never go through a surface that faces it, such as the next step (`at_surface` in `light.py`). Look at every carving before a plate goes live.

The tracer takes paint literally. Milk glass had a purple paint that only corrected the old bake, and it dyed all of Lalique's hall (A46182S). Give a surface its real colour, and mend a wrong tint in the light instead. Cloth that lets light through must not give back more than it gets (`cloth` in `finish.py`).

What the scene draws ready lit, such as water, is marked in red in the depth file and only made a little darker. Dark glass and lacquer keep what the scene draws in them, but only where that is brighter than dull paint as dark could ever be (`mirrored` in `contact.ts`). A plain limit on the paint made dark walls blotchy, stone by stone (A48037S, CNAM-XI-21).

### The new tracer

`tools/light/tracer` replaced an own tracer that thinned the crowns to get enough light under them. [Mitsuba 3](https://www.mitsuba-renderer.org) meets the rays, Open Image Denoise takes out the last grain, and Blender's Cycles was the check: the same room comes out within 0.2 % with matt paint and a few percent with gloss and metal. `node tools/fair.mjs` exports the whole fair with every leaf (4 minutes, 3 GB). Then `photo.py` traces photographs and `points.py` any points of the walk, with the light as four weights by direction and its noise. Nothing is left out or lightened as a correction.

A view of the walk can be traced like a photograph, in the walk's own light, to hold any store against it: `draw.mjs <folder> "--at=shadow:3,-5,1.62,45,-4"`, then `photo.py <folder> shadow --apart`, which also keeps sky, sun and thrown back light of every dot apart in `shadow-light.npz`. With its files in `public/light/plates`, `draw.mjs --picture "--at=…"` draws the finished picture.

### The sun in a view of its own

Trial of 25 December 2026, not on the site yet. The walk's sun stands still, so its shadow is kept once, as heights seen from the sun, 1 cm a spot, in pages of 128 x 128, coarser with distance. Beside the long trace, dots off by more than half the sun within 8 m were 0.01 % at the bridge's shadow, in 0.8 ms on the Mac mini with 16 rays (1.2 to 1.5 ms with 32, before they stopped early). What stays on the surfaces is the light of sky and walls, in 10 cm spots that keep its direction.

`?sun=NAME` draws the walk with the files in `public/light/sun/NAME` (`src/light/sunView.ts`). `tools/light/sunview/pages.py` makes them from `node tools/fair.mjs`, with `--near=3,-5,6` for one place; a commit with `[trace the sun of RUN]` makes the whole fair on GitHub, about 1.6 GB, of which a place needs some 17 MB. It loads for each tile only what a beam of the sun meets (`column.py`): the whole neighbourhood took ten times the memory. To draw it, `node tools/light/plate/draw.mjs <folder> --at=shadow:3,-5,1.62,45,-4 --picture --query=sun=bridge`.

Lessons: hold a dot against its own plane under the middle of the spot, then 9 mm of bias is enough; the bridge's pavement lies in two skins 6 mm apart, which 6 mm showed as small floating shadows. Take that plane from the neighbouring dots, not from the finish's bumps, or the soft edges get dark flecks. Look for what throws the shade within one spot too, and let every ray fall elsewhere in it, or edges get teeth.

Trees change with nearly every release, so the leaves of a photograph no longer stand where they were traced. A dot that finds no neighbour at its own distance takes the light of the nearest one up to a hundred dots away (`lightAt` in `src/renderer/contact.ts`). Without that, shifted leaves had black rims before the sky (A47995). Glass and lacquer keep what the scene drew in them, held down as much as the sky is, or panes shine under a closed sky (A45409S).

- Four cores make about half a million paths a second for a photograph under trees, a million for shops. It needs 12 GB of memory.
- Rows of black dashes on slates, tiles and mouldings (11 of 21 views) came from asking for light only at the middle of a dot: an edge thinner than that is then all there or not at all. Now each dot asks at eight places in its square (`beside` in photo.py), each with the page's idea of the face that lies there. Along outlines cleaning drew the black of the sky inwards, so dots without light first take that of their nearest neighbour (`filled`).
- Four rays to the sun for each path made it more than twice as slow under trees. One is right.
- Shaded walls under trees turn olive (A46147S). That is real: only a sixtieth of the open sky shows there, the rest comes through and off leaves. With half the leaves the ratio of blue to green rises only from 0.70 to 0.77, and the wall in the plate is darker still, so our crowns are not too thick. Pale paint in the shade of 105 photographs is a fifth of a stop yellower than in the plates, as our chosen warm light is in the sun too, and only A46147S is far off. So the one look stays as it is.

Trace a photograph again when something in its picture, or something that shades it, has moved: a thing that stands where the plate has none takes the light of its nearest neighbour, which shows as ghosts of the old shapes. `.github/workflows/plates.yml` does all photographs on free machines, in two halves: a commit with `[draw photographs]` has Macs draw them and export the shapes, and one with `[trace photographs]` traces from the drawings of the runs named in `tools/light/plate/drawn.txt`. `[draw again]` draws only those in `again.txt`. `[only again]` beside `[trace photographs]` traces only those. `mend` at the end of a line of `drawn.txt` traces only the dots that the list's light has wrong (`misplaced`), half a minute a photograph; `0/4` traces the first of four shares. A Mac now and then loses a photograph, so count them. A better tracer needs no new drawings. Fetch the artifact `plates` and commit its `src/archive/surveys/lightPlates.json`. The files themselves, about 170 MB for all, go to the bucket beside the shapes, named by what is in them. A commit with `[look at photographs]` then has Macs draw the finished pictures with that list (artifacts `pictures-N`).

## Checking against exact light

    node tools/bounce.mjs
    CHROME=/opt/pw-browsers/chromium node tools/light/capture.mjs polishHall
    python3 tools/light/reference.py polishHall
    python3 tools/light/compare.py polishHall

The last command writes the live picture, the same picture under path-traced light and a map of the difference to `.test/light/compare`. Red is too bright and blue too dark. Views are in `tools/light/views.json`. Run the bake and the tracer alone: they share about 2 GB of triangles.

## Checking the tones against the plates

`tools/tones` measures how far the scene is from every sunny colour plate, by material and by distance. Run it on each release and compare the totals.

1. Commit with `[draw tones <full commit>]` in the message and a change in `tools/tones`, or start `.github/workflows/tones.yml` by hand. Twenty machines draw 110 views in about 100 minutes, with the material, paint, slope and distance of each pixel. Ask the release thread first. For a few views, run `node tools/tones/draw.mjs A45488` yourself.
   Without a graphics card, a shader takes up to half a minute to translate, once for each layout of the target. So the sheets are drawn on a target like that of the view (`viewTarget`), and each machine takes photos taken near each other.
2. Fetch the artifacts `tones-*` into `.test/tones` and run `python3 tools/tones/compare.py 36`. It takes a minute, prints the tables and writes `docs/critique/tones/36.json`.

One fit takes the faults of the plates (exposure, contrast, cast, faded edges) apart from ours, because a plate's fault touches everything in one photo and ours comes back on the same material in many. What all plates share is listed by itself. The plates are in `tools/tones/plates.json`: add a new sunny colour photo there, as `wet` if its ground is.

## The hour of a photograph

`python3 tools/light/hours.py A47100:267` draws a photo's view with the sun at every hour of its day, beside the plate. Pick the tile whose shadows fall as in the plate and set that hour in `src/light/parisLight.ts`. The number is the day of the year; the museum's list dates its plates. It needs the triangles of `node tools/bounce.mjs`. A wrong hour looks like wrong paint: the Polish court wall was grey, and the Polish hall dull, until the sun stood where it did in July 1925.

## Checking the paint in the bake

    node tools/bounce.mjs
    CHROME=/opt/pw-browsers/chromium node tools/light/paint.mjs
    python3 tools/light/paint.py --check

The bake reads paint from the materials and never runs their shaders. A shader that strays about the mean of its scan, or stores its paint in its own way, is then read several times too dark or too bright, and whole pavilions with it. This draws the scene in its bare paint from 60 places and lists every material that differs. Run it when a new finish arrives. `userData.shade`, `roots` and `albedo` on a material tell the bake the truth; `tools/exportBounce.js` reads them.

## Checking rooms for light leaks

    node tools/bounce.mjs
    python3 tools/light/leaks.py --check

It looks all round from several places in each room of `tools/light/rooms.json` and fails on any lone sliver of sky or sun under 5 cm wide. The edge of a board in a broad beam is also narrow, so the check steps 10 cm into the room and passes a strip where the beam is still there. A lit speck shorter than 6 cm passes too. Pictures with the slivers marked go to `.test/light/leaks`. It takes under 20 seconds once the triangles are written, so run it with every bake. Add each room that opens.

## Checking how bright the rooms are

`tools/roomLight.mjs` runs at the end of every bake and stops it when the mean light of a room moved by more than a third since the last commit. The new volume is on disk by then: look at the room, and commit it if the change is meant. `npm run check:assets` also fails when the faint light of a room was stored without being lifted first.

## Traps

- Walls, floors and ceilings that only touch edge to edge let light through, really and in the shadow map. Run each past the next by 8 cm, and give a wall that stands in the sun some thickness.
- A face that the sun only grazes shades itself in saw teeth unless it is sampled from further out. `grazing` in `shadow.ts` does that.
- The bake throws away a probe that mostly sees the backs of faces, as if it lay inside stone. A room that stays black in a new bake may be built inside out. Vertex colours that hold data instead of paint need `userData.toned`, as on the quay stone.
- A name in `shelter.ts` can clash with one in a finish. The material then vanishes and only the browser's console says so.

- Ribs, reeds and openwork closer than about a metre get the same light inside as in front, since the probes stand 1.7 m apart. Trace the shape on its own and give its inner sides that share, as in `src/places/honour/screen.ts`.
- A material whose colour the export cannot read counts as white paper and floods its neighbours with light. The export lists these under `unread`.
- A dark or orange room is usually paint standing in for missing light. Fix the light and take the plate's colour for the paint.
- Turning shadow samples per pixel leaves dots or combs. Each block of two by two pixels now shares its samples instead.
- One byte a channel cannot hold a one percent share of sky. Dark white walls came out in green and grey stains until rooms stored skylight together with the bounce.
- Bark must not have a fixed share of the sky (`CROWN_LIGHT`), or trunks in shade turn pale. Leaves still do.

- The wide grid also has probes inside each room. They are as dark as the room, and nothing reads them there, but their dark bled through the wall onto shallow corners outside. `fill()` in `tools/bounce.py` now counts them as buried.

## Open

- The space right under benches and in deep niches is still up to a stop too bright.
- Crisp shadows in photographs climb in small steps on long cornices, because the map holds about 5 cm a texel there.
- A porch or an open passage less than about 4 m deep also needs a room volume, or it is as bright as the street. The passage of Tunisia and the porch of Algeria have one. Give it `lift` 1, and name it in `fronts` in `src/renderer/bounce.ts`, where its shade thins out towards the street.
- A room volume is a box. Where the room has cut corners, name it in `corners` in `src/renderer/bounce.ts`, or its light glows on the outside of the corner walls, as it did on Pomone's crown.
- The two long galleries of the esplanade still have the coarse probes of the site.
- Italy's hall has its own light, in `src/places/italy/hallLight.ts`. The light its walls return is one fixed value. It is what the windows and the door can give, but it is the same everywhere.
- Air in a room carries no outdoor haze (`roomAir`). If a dark room looks milky, check first that its surfaces lie inside the room's box.
- A room with a `lantern` takes that opening in seven parts, so each carved face gets its own light and sheen. `opening` in `src/renderer/bounce.ts` corrects its size and adds the beams that shade it, without a new bake.
- Glass lets all light through in the bake. For the beam itself, `beams` and `glazed` in `src/renderer/shadow.ts` say how much sun a leaded roof lets through and how far it spreads.
