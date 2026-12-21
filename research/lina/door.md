# Lina Mouton, door hardware and sill

## Evidence

Use the two sources in [the window study](display.md). Auguste Léon’s 5 October 1925 autochrome A47154 shows a dark, narrow lever rising to the lock stile at native (2141,1347) to (2155,1343). Its body is about 3 ± 1 pixels thick. An indistinct mass with a narrow glint lies near (2135,1359). The Bourdier print, reproduced in Huergo Cardoso fig. 11, resolves a narrow open door at this end and dark hardware on the edge. It has different stock and does not establish the frontal shape of the grip.

The first trial's short thin tip missed the lower dark patch. The second trial's round knob dominated it. A small tapered downturn is the compromise. At the Léon camera, the final swept centreline passes through (2142.8,1346.2) and the terminal centre projects to (2133.8,1357.7). At x2142 the projected shaft extends from row 1344.8 to 1348.5. A ray near (2134,1358) passes through the grip, then the glass, then a garment at local depth −0.555 m. In the display reconstruction the arms do not reach the patch. The source itself cannot exclude an overlap with clothing, reflection or a shadow. The dark metal appearance and extent of the return are provisional. There is no readable keyhole.

## Sill and supports

Use the same 410 × 410 crop beginning at (2030,1120). At each x take the mean of seven adjacent luminance samples. Find the largest drop over three rows in 369–383 and the largest rise over three rows in 390–406. The upper and lower edges follow different slopes either side of the upright. The field below the sill is darkest on the narrow door. The fixed window has a slightly lower top rail at the junction, with a thin glint on top. The base edge fades into the footway and is a weak depth constraint.

| Crop x | Upper edge in photo | Projected rail centre | Lower edge in photo |
|---|---|---|---|
|60, 80, 100, 118|376, 376, 376, 376|381, 380, 379, 378|405, 404, 403, 403|
|152, 201, 260, 321, 350|378, 377, 375, 373, 372|381, 379, 377, 374, 373|402, 401, 399, 397, 396|

The rail centre is 1–5 pixels below that gradient, with a 4–5 px rail profile. These are related controls in one photograph. Retain the measured ground and existing jambs. The full-width room floor had been visible through the dark base. The closer review also exposed an overlap between the old lower rail and the raised display shelf.

The final door is a closed, static reconstruction. Heights are above the shop datum. The display skin at 0.291 m retains its 0.5 mm rendering offset above its backing. The backing enters the floor by 0.5 mm. The shelf front lies 15 mm behind the deepest part of the door leaf, the room floor 10 mm behind. The lower edge at 0.190 m clears the threshold by 4 mm. The fixed right jamb backs the 3 mm joint. Motion, hinge construction and a clear swing through the displayed stock have not been established.

The 24 mm wide plate seats 3 mm into the door stile with 1.5 mm free at the trim. The spindle engages the plate by 4.5 mm with 1 mm lateral clearance. Both open end rings of the lever lie inside the solids. Four pieces share one 844-triangle geometry and use the existing dark metal material. No pane, stock, camera or collision changes.

## Verification

Run `node --test tests/lina.test.mjs` from the project root. Ten tests pass including the original six, six backing rays, visible shaft on three photo rays, oblique line of sight, buried sweep boundaries and lower door clearances. The tests use unbatched objects. Also inspect actual renders for baked lighting, bevels and reflections. TypeScript passed with `tsc --noEmit`.

Trial H4b was viewed in the locked plate, two detail crops and five stationary walking poses. A close inspection uses (−10.4, 8.20), eye 1.72, yaw 180°, pitch −37°. Approach from (−9.26, 8.19) at −125°, −23° and (−11.6, 8.19) at 125°, −22°. No renderer or WebGL errors were reported. Two independent reviewers preferred H4 to the shorter H1 or heavy H2 and scored it 3.25–3.3/4 technical and 3.0–3.1/4 visual. H4b keeps that lever while narrowing its mounting and clearing the shelf and floor. Surface reflection at the foot remains ambiguous.
