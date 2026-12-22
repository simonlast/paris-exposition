# Light and exposure

How the scene is lit, what is settled, and how to check it. Bakes are run by the release thread.

## How it works

- **Sun.** `src/parisLight.ts` gives the hour, strength and sky for the walk and for each photograph. The walk is at 17:00 UTC on 18 June with a sun of 0xffdeb6, about as warm as a real sun 28 degrees up. An oranger sun (0xffdaa8) turned white plaster yellow and its shade brown, and a paler one (0xffe4c6) lost two blind judgings for looking cold. Photographs have a sun of 0xffefd9.
- **Bounced light.** `tools/bounce.mjs` writes the whole site as triangles, and `tools/bounce.py` traces the light into a volume of probes about 1.7 m apart. `src/bounceGrid.json` holds its layout. Two wings carry it to the Concorde gate and past L'Esprit Nouveau.
- **Rooms.** An interior needs closer probes, or daylight leaks through its walls and it looks lit from everywhere. Add it to `rooms` in `src/bounceGrid.json`: the centre of its floor, its turn, its size, the number of slices across and `lift`, which stores faint light brighter so that it survives rounding (3 for a room with a glass roof, 6 for one behind a shaded window). `python3 tools/bounce.py --rooms` then traces only the rooms, in about five minutes, if a full bake is on disk. A box that also covers outside walls needs `inside`, the outline of the room, as the club has. The shader then lights only what lies within it, and the bake drops the probes beyond it, which would carry daylight through the wall. `--pack` applies a changed outline to the last run in a minute. Stained glass from `painting` or `paper` with `lit` passes light in the colours of its picture.
- **Faces turned from the sun** read no shadow, which saves time. They may not count in the mean of their block of four pixels, or their light shows as a white speck on a lit neighbour in shade (release 27, carvings and tree crowns). `litMean` in `src/renderer/shadow.ts` leaves them out. A card may take one difference for the whole block, so never decide for four corners by a mean that can miss one.
- **Only what changed.** Each bake is kept in the project's shared folder, or wherever `BOUNCE_STORE` points: every probe before rounding, and a checksum for each 4 m block of the scene. When `src/bounce.bin` comes from a kept bake, the next one compares the blocks, traces the probes around those that differ and in their shadow, and spreads outwards until nothing differs by more than a stray ray. A changed layout, sun or tracer means everything is traced again, and `--full` asks for it.
- **Shadows.** `src/renderer/shadow.ts` keeps a crisp map 48 m around the visitor and one map of the whole site, drawn once. The second takes over with distance and between 6 and 26 m of height. Its lower three quarters follow the outline in `src/fair.ts`, about 12 cm a texel. The top quarter holds the city out to about 1.5 km, about 50 cm a texel. Shadow-only copies of the city's houses and trees stand on the layer `cityShade`.
- **Colour of the shade.** About 25 colour plates show sunlit stone at red 1.03, green 1 and blue 0.94, and shade at 1.02 and 0.96, near lawns too. `plainSky` and `plainBounce` in `src/renderer/bounce.ts` take some blue out of the light of the sky and most of the green out of the light from leaves.
- **Exposure.** `src/renderer/contact.ts` measures the picture, mostly around its middle, and opens or closes like an eye: up to 4.6 times, and further only in the darkest rooms, 0.9 seconds to open and 0.4 to close. Photographs keep the fixed exposure of their survey entry.
- **Colour of the bounce in photographs.** The bake uses the walking sun, so a photograph gets the bounce scaled and tinted for its own light. Set `bounce` in `parisLight.ts` when the photograph's sun reaches a floor that the walking sun leaves in shade.

## Checking against exact light

    node tools/bounce.mjs
    CHROME=/opt/pw-browsers/chromium node tools/light/capture.mjs polishHall
    python3 tools/light/reference.py polishHall
    python3 tools/light/compare.py polishHall

The last command writes the live picture, the same picture under path-traced light and a map of the difference to `.test/light/compare`. Red is too bright and blue too dark. Views are in `tools/light/views.json`. Run the bake and the tracer alone: they share about 2 GB of triangles.

## The hour of a photograph

`python3 tools/light/hours.py A47100:267` draws a photo's view with the sun at every hour of its day, beside the plate. Pick the tile whose shadows fall as in the plate and set that hour in `src/parisLight.ts`. The number is the day of the year; the museum's list dates its plates. It needs the triangles of `node tools/bounce.mjs`. A wrong hour looks like wrong paint: the Polish court wall was grey, and the Polish hall dull, until the sun stood where it did in July 1925.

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

- Ribs, reeds and openwork closer than about a metre get the same light inside as in front, since the probes stand 1.7 m apart. Trace the shape on its own and give its inner sides that share, as in `src/honour/screen.ts`.
- A material whose colour the export cannot read counts as white paper and floods its neighbours with light. The export lists these under `unread`.
- A dark or orange room is usually paint standing in for missing light. Fix the light and take the plate's colour for the paint.
- Turning shadow samples per pixel leaves dots or combs. Each block of two by two pixels now shares its samples instead.
- One byte a channel cannot hold a one percent share of sky. Dark white walls came out in green and grey stains until rooms stored skylight together with the bounce.
- Bark must not have a fixed share of the sky (`CROWN_LIGHT`), or trunks in shade turn pale. Leaves still do.

- The wide grid also has probes inside each room. They are as dark as the room, and nothing reads them there, but their dark bled through the wall onto shallow corners outside. `fill()` in `tools/bounce.py` now counts them as buried.

## Open

- The space right under benches and in deep niches is still up to a stop too bright.
- Crisp shadows in photographs climb in small steps on long cornices, because the map holds about 5 cm a texel there.
- A porch or an open passage less than about 4 m deep also needs a room volume, or it is as bright as the street. The passage of Tunisia and the porch of Algeria have one. Give it `gain` 1 and `lift` 1, and name it in `fronts` in `src/renderer/bounce.ts`, where its shade thins out towards the street.
- L'Esprit Nouveau is still about half a stop too bright against exact light.
- A room volume is a box. Where the room has cut corners, name it in `corners` in `src/renderer/bounce.ts`, or its light glows on the outside of the corner walls, as it did on Pomone's crown.
- Air in a room carries no outdoor haze (`roomAir`). If a dark room looks milky, check first that its surfaces lie inside the room's box.
- A room with a `lantern` takes that opening in seven parts, so each carved face gets its own light and sheen. `opening` in `src/renderer/bounce.ts` corrects its size and adds the beams that shade it, without a new bake.
- Glass lets all light through in the bake, so the leaded lantern of the Polish hall throws a sharper patch of sun than the photographs show.
