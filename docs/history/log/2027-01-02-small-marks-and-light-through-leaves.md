# Small marks stay, light falls through far crowns, and no leaf becomes a shard

Three faults that the Mac mini's film showed in the first cut of all shapes that is judged by pictures.

**The clock on the tourism pavilion had no hours.** Its marks are 12 cm wide. They went at 60 m, where they are still two and a
half dots. A step is judged by pictures of parts of the shape, and a mark is next to nothing of all that changes in
those. Now a step also tells which small parts go with it (`goes` in `cut.ts`), and each of those spots is drawn with and
without them (`missed` in `measure.ts`). It stays for as long as somebody would see it go. In a mass of leaves others
stand for the one that goes, so there nothing is asked. Tried before: a limit by the width of a part alone. It kept the
marks, but the pavilion took up to twenty times the triangles, as most such parts are hidden or look like what is behind.

**The shade of a tree closed up into one dark patch from 4.5 m on.** The sun takes simpler forms of a crown than the eye. Their
leaves grew towards the middle of the crown, and had to cover as much sky as all leaves do. So they filled the middle:
of a chestnut 5 % let light through close by, and .1 % in the form that is 11 cm off. `tools/plants/crownSizes.mjs` now also
holds how much light comes through the middle, and looks from above as the sun does. Leaves grow inwards half as much
(`growsInward`). The plainest forms cover up to a seventh less at their rim, and all keep within the limit for sticking out.

**Single leaves of a plant were far too large from 5.5 m on.** "No more than six dots" was twelve, since the limit for all shapes
is a whole dot and no longer half a one. Now it is six.

Triangles, in millions, with the first such cut and now: no change in the bridge, the gate and Moser's garden for all that is no
plant (every 40th shape). Plants in Moser's garden 1.3 and 2.1 (every 7th). Eight dots would be 1.7, and there shards
still show.

Tests: "The small marks of a large thing", "No step of a bush" (`cut.test.mjs`), "A crown gets neither denser nor thinner"
(`foliage.test.mjs`).
