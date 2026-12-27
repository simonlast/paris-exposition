# Poiret’s blue boat · the missing side passages

This revises the [earlier stair survey](poiret.md). The nine treads and 4.70 m overall width were estimates derived from one side of the stair. A reverse postcard view resolves **eleven planted treads, twelve risers and an open passage on each side**. Narrowing the stair also brings the two rows of pots into agreement within the original registered photograph.

## Sources and use

- [A.P. postcard 26, reproduced by Ariana Martin](https://www.arianamartin.com/blog/paris-expo-1925). Look for the postcard of Paul Poiret’s barges, captioned “Péniches Paul Poiret – Amours, Délices, Orgues”. PC26 is our study identifier. The printed card identifies the 1925 exposition. The exposure date and photographer have not been established. [Study resolution](https://images.squarespace-cdn.com/content/v1/5eba6070466679466960f810/7b089677-e9a6-4496-a7ab-358d8d9f3a18/Paul%2BPoiret%2BPeniches.jpeg?format=1500w) was 1500 × 1012, SHA-256 `e0b3fc89dbba9cd2204a6e8601a6d11c07dd0d1301d305ba033ef0acbe5ebd1c`. Reproduction rights are unconfirmed. Keep the queue entry link-only. The survey scripts contain numeric measurements and use no downloaded image.
- [Agence Rol, 21 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145086f). On the [8470 × 6167 scan](../../public/photos/full/751.jpg), read x0–2650 y5100–5700 for the stair, x1200–2350 y5510–5760 for the low guard and x2559–3810 y5050–5480 for the landing. The four painted posts give the established position of the boat.
- [Auguste Léon, 10 June 1925](../../public/photos/full/A45420S.jpg), x470–1160 y1280–1815. The opposite side confirms paired pots, return lattice, dark apertures, narrow side passage and the recess below the head of the stair. [Léon’s May view](../../public/photos/full/A73764X.jpg) mainly constrains the hull, cabin and mooring. The stair is partly hidden.

## Counting and scaling

On PC26 enlarge the rectangle at (615,500), 545 × 398 native pixels, by 2. Each shrub on the near margin has a square tub under it. The first four centres in the enlargement are approximately (52,132), (80,146), (96,174), (130,186). The middle two blend together at small size. Follow the eleven pairs to the last tub at (734,655). The narrow aperture lies under the fourth tread from the top, eighth from the bottom. Rol’s near-black aperture at x170–400 matches that tread. The pair of lights above it falls outside the left edge of Rol.

The [PC26 fit](pc26.py) uses 44 manually selected shrub centres, a pinhole camera, a provisional optical centre and a weak pose prior. Hold the new run and heights fixed when varying width. Half-spacing refers to the distance from the stair centreline to each row of pots.

| Half-spacing | Centre RMS in PC26 pixels | Camera roll |
| --- | ---: | ---: |
| 2.21 m | 8.10 | 10.92° |
| 1.256 m, fitted with prior | 1.94 | −0.30° |
| 1.21 m, model | 1.94 | −0.97° |

The first solution conflicts with the nearly vertical posts. The narrower study projects their two upper tips with residuals of about (−14,+17) and (+13,+5) native pixels. These points did not enter the fit. The postcard is a partial study, with no new camera in the graded set. The small difference between the two narrow solutions is below the precision of locating the shrub centres.

An [independent measurement](poiret-rows.py) intersects 16 near and 15 far centres in Rol with putative planes at ±d. Fit an intercept, tread number and alternating term to each row separately. At d = 2.21 m the near and far pitch estimates are 0.874 and 0.931 m. The mean vertical inconsistency is 0.464 m. At d = 1.21 m the pitches are 0.906 and 0.901 m and the inconsistency falls to 0.050 m. Matching pitches alone gives d = 1.297 m, or 1.24–1.32 m when dropping one tier at a time. There is still a roughly 12 cm longitudinal discrepancy, plausibly from heading, lens or foliage uncertainty.

## Measured construction

Use the local coordinates from the [first survey](poiret.md). X runs toward the bridge, Y up from water level and Z toward the quay. At a lip half-width of 1.35 m the eight Rol nosings give a 0.906 m going and 0.148 m rise. Extrapolated landing levels are 0.84 and 2.62 m. Retain the gangway and deck at Y = 2.57 m. Distribute twelve equal rises down to 0.86 m over eleven planted treads running from X = 2.293 m to 12.27 m. The original eight corner errors improve from 8.37 to 6.03 native pixels RMS. The hull, four standard positions, moorings and camera are unchanged.

- The horizontal landing edge through (2559,5477), (2876,5420), (3299,5336), (3810,5246) at Z = 1.35 m implies Y = 0.85–0.87 m and a forward extent near X = 16.82 m. The width beyond the measured edge and shape of the hidden underside remain uncertain.
- The tall opening’s upper edge in Rol, (170,5631) to (400,5598), projects near X = 5.19–5.80 m, Y = 1.67–1.69 m. PC26 gives about 5.06–5.78 m and 1.57–1.59 m. Favour the registered April rays. PC26 locates the paired opening near X = 2.35–3.97 m, Y = 1.45–2.05 m. Clip the two physical lattice directions around raised frames. Both views show a dark recess at the stairhead. Neither shows its interior, so the recess has a closed backing. Keep seven cabin bays. The June braced barrier and projecting apron partly mask the April opening in the assembled view. A geometric test of the boat alone does not imply that the assembled view has a clear sightline.
- Rol resolves the last four uprights of a low rail near (1350,5715), (1700,5655), (2025,5593), (2335,5540). With Z = 2.417 m they imply approximately 1 m centres and a rail top near Y = 1.14 m. The full number of posts, lower tie and matching far side are estimates. Mesh and seasonal planting beside this rail remain unresolved.
- Two pale tubes on the landing have visible dark ends. Back-project (3507,5098), (3714,5190), (3455,5224) and (3665,5174) to the estimated axis plane Y = 0.96 m. This gives the two spans in `bowFittings`. The fitted endpoints are within two native pixels by construction. The radius, recessed dark bore and supports are estimates. Three loose returns approximate visible curves on the plane Y ≈ 0.87 m. The number of separate lines, fastening and purpose of the fitting cannot be recovered. The dark oval, loose furniture and other unresolved marks have been left out.
- The lower crop of PC26 shows a white rim behind the outer posts. A pale end at x1511–1593 y1158–1186 in A73764X could be a small separate craft, approximately 3.2 m across at the assumed mooring. The visible line on the card cannot establish the vessel’s identity, length, or duration of stay. Rol shows open water there. No fourth hull is inferred.

The side lattice has a light backing behind more distinct rising strips. The short crossed screens above the treads are light grey in Rol, almost disappearing against the water. Hue and exact paint reflectance are unresolved. The clipped shrubs use a single slightly irregular 80-triangle form with planting rotations and modest colour differences. Individual leaves, the exact cultivar and a few tray fittings remain unresolved.

## Reproduce

From the root of the complete scene, rebuild the deck and full sky maps before judging shading. A stale sky field leaves a false dark shadow where the broad stair used to be.

```sh
.venv/bin/python research/bridge-survey/pc26.py
.venv/bin/python research/bridge-survey/poiret-rows.py
node tools/boatDecks.mjs
npm run bake -- shelter
node --test tests/future.test.mjs tests/quayBoat.test.mjs
node tests/treadMotion.mjs
npm run test:geometry
npm run compare -- --west
```

The two survey scripts use NumPy, and PC26 also uses SciPy. The boat tests verify all 44 tub and shrub contacts, screen spacing and coverage, clear passage, aperture frames, rail posts, landing faces and real tube bores. The three boats rise from 64,460 triangles in 34 batches to 68,568 in 35. The extra batch is shared by both tubes and their dark interiors.

Before the clustered leaf pass, the motion test retained all 7 × 31 probes per tread and the same 17 translated frames on each route. At the registered Rol angle the thin grilles cross the sampled view of the steps. Dark navy grilles yielded 6.85% above 12 luminance levels. Slate blue yielded 4.62%, the selected light grey 3.24% and near-white 2.67%. Light grey retains more visible separation than white in the near view. All 32,900 valid Rol samples remain in the selected result. Lateral, backward and near tracks had 0.070%, 0.288% and 0.422% respectively. Exact returns changed by zero. The original limits of 5% for Rol and 1% for each close route are unchanged.


## Poiret planted pairs

Rol 751, PC26 and A45420S constrain 44 dark, compact crowns and the light square tubs under them. They do not resolve the species, inner structure, leaf colour or individual twigs. Keep the surveyed pot centres, heights, yaw variation and 1.21 m half-spacing. A few rounded profiles blend into one another in the archive. Do not model a continuous hedge.

Use the district grove atlas and the planted-box material. A four-sided leader tapers from 12 mm to 5 mm radius. All four lower corners enter the same tub. A spiral of 36 branch sprays starts directly on that stem, each pair of root vertices straddling the axis symmetrically. Roll the sprays around their own direction and use the two dense atlas cells for small changes of scale. Darker interiors respond to real sun and sky. There is no change to the photographed cameras, interaction, texture payload, material program or tree parameters.

Each plant keeps 80 triangles, eight of wood and 72 for the leaves. All 44 share one draw. The compiled geometry is 154 × 32 + 240 × 2 = 5,408 bytes, formerly 240 × 32 = 7,680. Tip weight 7/255 and maximum sway .070 m bound the motion near 2 mm. A 2.3 mm local margin covers even the shortest plant. The shader keeps roots fixed. The cards are oriented in 3D and have fine relief from the shared atlas. At extreme magnification they remain small intersecting leaf sprays, and some tubs show a narrow strip of white behind the leader. The photographs do not settle whether they had a separate top rim.

The combined build with individual sprays changes the fine edges. Compute the same residuals above 12 again after rebuilding the deck, sky and shop probes. These regions also contain moving leaves and subpixel metal. A screen's high-contrast edge can pass over a tread probe even when the tread returns exactly. An independent ray check of the earlier 2,254 failures assigned only 114 to changing foreground identity. Keep every probe.

M62 after integrating the new foliage response and rebuilding all fields. Samples over 12 were 3.830% on Rol (32,900 probes), 0.117% lateral, 0.592% backing up and 0.743% approaching (35,805 probes each). All four returned exactly. These are image changes, including parallax. They cannot prove that every piece of metal stays stable.

## Under the planted steps

On PC26 the two upper openings share a pale vertical post. Below it, a second pale edge runs just inside the sill. In Rol the narrow upright opening at x170–400 has a near-black centre with a brighter edge on the left. A thin line through it near y5700 continues across unrelated surfaces and is excluded. A45420S supports dark divisions on the opposite flank. None of these views resolves glazing, an interior, or hardware clearly enough to model. Small round forms below are still unassigned.

Run `python poiret-lights.py` beside `pc26.py` with NumPy and SciPy. Optionally pass the 1500 × 1012 PC26 file identified above, using Pillow. The 44 shrub centres constrain the oblique view independently of the openings. In eleven rows at y630–640 the post measures 3.17 px median at half contrast, with 2.82–3.43 px across 60–40% contrast. A 48 mm post would span only 1.21 px seen as a flat strip. Its exposed return brings this to 3.41 px at 44 mm depth, or 5.71 px if the entire 90 mm were pale. Exposure, blur and uncertainty in the fitted view preclude resolving exact depths.

The support has real cutouts, pale jambs, heads and sills, narrower dark stops and a recessed closed face. The pale reveal ends after 44 mm. The remaining 46 mm and the original dark blue-grey finish are estimates. The sides receive independent ambient occlusion from their own framing, computed with 48 cosine-weighted rays per texel at 32 texels per metre. Both fields use spare margins of the deck visibility map. In this study, mean visibility within 50 mm of an edge was 0.58–0.62 against 0.90–0.94 at 200–250 mm. The difference reads most clearly on a low river approach. Little of the reveal is visible in the two registered views.

After geometry changes run `node tools/boatDecks.mjs` and `npm run bake -- shelter`. Check the recess and contact rays with `node --test tests/quayBoat.test.mjs`, then run `node tests/treadMotion.mjs` for the four approaches.
