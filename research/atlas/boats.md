# The moorings, April to September 1925

Coordinates in original plate pixels from top left. Léon autochromes are CC0 from the Musée départemental Albert-Kahn, Département des Hauts-de-Seine. The model is a summer study. The dates below are distinct exposures.

## Confirmed in the photographs

- [Agence Rol, 751, 21 April](https://gallica.bnf.fr/ark:/12148/btv1b53145086f), 8470 × 6167. A long dark open craft or barge covers the **north** quay at x75–1675 y3360–3730. Its thin pale strake, low rails, stacked material, rising right-hand end and continuation beyond the left margin are clear. At x80–4200 y4660–5570 the opposite **south** mooring shows the broad decorated steps, four striped standards, dark round opening in the deck and coiled loose lines. A single plate gives no complete length for either hull.
- [Léon, A73765X, 12 May](https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-le-port-des-champs-elysees-avec-la-peniche-delices-de-paul-poiret-le-restaurant-turc-la-corne-d-or-devant-le-grand-palais-et-le-restaurant-la-tamise-vu-depuis-le-quai-d-orsay/617a7a42cf8b8968b337dafb), 2560 × 1899. The same north gate, sign, stair and apron at x1650–2140 y810–1000 have exposed masonry down to the water. The April barge is absent. A yellow parasol hides part of the waterline. Neither the gate apron nor the right-hand corner is screened by a hull in this exposure. The red hull in the foreground has a floral surface, round ports and pale hanging lines.
- [Léon, A73764X, 12 May](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b337dafa), 2560 × 1899. Three large southern hulls in order from the bridge have blue, white and red upper works. At x1510–1595 y1140–1190 the pale rounded end lies under the striped posts. At x1740–1950 y1230–1310 the white hull has a second line of light marks **outside** the row of openings. A separate low dark and pale form shows through the arch at x1258–1360 y1070–1103, with the right half cut by the arch rib.
- [Léon, A45420S, 10 June](https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-rive-gauche-avec-les-trois-peniches-poiret-le-manege-de-la-vie-parisienne-et-les-montagnes-russes/617a7a42cf8b8968b3379f2b), 2560 × 1900. The reverse view at x1735–1980 y1155–1325 resolves **ten** shallow oval highlights, first centre near (1855,1284), last near (1957,1175). Slender straight members run along the line near water level and turn across to the hull at its near end. The white face above carries separate drooping curved fittings with small dark suspended tips. Similar fittings show on the blue face. The frame below is distinct from the fixed upper flower boxes.
- [Léon, A47104S, 24 September](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-peniche-amours-et-rue-des-boutiques-sur-le-pont-alexandre-iii/617a7a42cf8b8968b337a51f), 2560 × 1900. The quay side of the white hull has flowers beneath the arches, scalloped boarding and hanging lines beneath the gangway at x2030–2270 y840–1200. This angle cannot confirm the projecting rack on the river side.

## Interpretation and limits

The [three boats](../../src/places/quays/quayBoat.ts) use a 5 m beam and lengths of about 39.8 m / 35 m / 35 m from the bridge. These are approximate envelopes. In the current A73764X fit the ten projected Amours openings sit 28 px left on average. After that common displacement their horizontal RMS is 0.7 px. The near end window departs by more than the far one. No uniform rescaling follows from this. The [three measured hull waterline errors](../../tests/quayBoat.test.mjs) are 26, 13 and 20 px respectively. In 751 the blue standards miss by up to 36 px horizontally and 87 px vertically. Water level, loading and moorings may change. An initial bow attribution is weak. In the May projection the blue end faces away and the body obscures it. A smaller craft or a projecting structure remains possible.

Using the existing survey cameras and y = −8 m for water, the visible span of the April workboat projects along x ≈ −48 to −28, z ≈ −41 to −40. A six-pixel waterline error changes depth by about a metre. The separate low form under the May bridge projects to x ≈ +54, z ≈ 39–44 at the same plane. A six-pixel change in the assumed waterline moves it along x by about ten metres. Even if this is another boat, beam, depth, occupancy and colour cannot be read securely. Do not place the April vessel permanently or duplicate a Poiret hull under the bridge.

The ten pale ovals are compatible with shallow round dishes or fittings on the members below. Their exact use, fasteners, starts and stops at the far end and colour are uncertain. A local camera fit to June's lower opening edges and a second fit to the May aperture spacing indicate an outboard displacement of order two metres. Measurements of precise locations depend on the selected June lower edge and vary by several decimetres. Neither a working fountain nor a fourth exhibition boat is established by these shapes.

## Délices, the red boat in the two May views

The [near photograph A73765X](../../public/photos/full/A73765X.jpg) shows five round lights at x1359, 1598, 1821, 2028 and 2210. The inclined gangway partly covers the last. The rim near x1359 is about 65 px high, consistent with roughly 0.36 m. The [opposite view A73764X](../../public/photos/full/A73764X.jpg) resolves five pale vertical dividers at x2159, 2184, 2210, 2237 and 2264. Amours partly masks the first bay's left edge around x2135. Those bounds give five estimated dark centres at x2147, 2171.5, 2197, 2223.5 and 2250.5.

The inferred pitch is about 1.94 m. On the 30 m cabin, a common 2 m pitch fits five ports followed by ten rectangular openings. The next seven pale marks at about x2300, 2330, 2361, 2394, 2429, 2462 and 2499 helped choose this spacing. Their centred horizontal RMS was 15.3 px with the former 2.55 m pitch, 3.8 px at 1.875 m and 2.2 px at 2 m. The camera cuts off the far end. Ten rectangular windows and the matching layout on both sides remain estimates.

The modelled port centres project 10.4 px left on average in A73764X, with 0.7 px centred RMS. The berth and deck level remain fixed. The [reverse study camera](../reviews/M38-may.md) still misses the first port by roughly 640 px and loses the last two. Use the reverse view for form and local proportions only. April 751 constrains the nearer blue stair, with no clear control for the red flank.

### Waterline and parasol row

In A73764X the four unobstructed pale uprights end at y1361.5, 1370.5, 1379.5 and 1388.5. These are the steepest light-to-dark transitions in five-pixel strips. Between sections 48 and 6 px above the feet, the bright centres move 0.3–0.9 px left. Wrapping the bands around the model's inward flare would shift their feet roughly 5 px right. A straight facing fits better. At this berth the measured feet imply heights of 0.10–0.16 m above water. The upright bottoms are at 0.11 m and the red backing reaches 0.10 m. The framing now ends 1.6–3.8 px high, previously 22–25 px high. The common horizontal displacement remains. The actual supports, water level and hidden face are uncertain.

A73764X shows six yellow crowns. Five are visible in A73765X. The closest one spans about 277 px, with a 59 px rise and a further 19–39 px drop in five visible scallops. The projected 1.58 m canopy spans 280 px, with a 61 px rise and about 43 px maximum drop. Keep the existing profile. Two longer intervals of 5.30 m and three shorter ones of 3.26 m fit a row 1.61 m riverward of the centreline. This moves the tables and poles 0.12 m outward. Horizontal RMS falls from 25.4 to 19.5 px in A73764X and from 59.5 to 44.0 px in A73765X. Both views informed the placement. The last visible tip in the reverse photograph still misses by 78 px horizontally. Neither this row nor the lower planter edge warrants moving the entire vessel.

### Windows and planter fronts

In A73765X the stepped head near x1100 has a clear upper width of about 141 px and shoulders about 178 px apart against a roughly 280 px pitch. The [model](../../src/places/quays/quayBoat.ts) narrows from a 1.12 m opening to 0.90 m under the head. The 73 mm moulding projection, curtain arrangement and 394 mm outer diameter of the raised rings are estimates. The dark discs close the ports. The net follows the incline between the existing guard rails.

Three dark waves divide the planter faces into four pale strips. Spectral peaks across five unobstructed intervals between stops range from 3.43 to 3.76 cycles. The [paint study](../../src/places/quays/delices.ts) uses 3½. The concentric heads, pale ragged flowers and leaves use the clearer x300–1210 section. Their continuation on hidden bays, exact colours and petal counts are uncertain. The rendered flowers repeat more regularly and stop higher above the water than some marks in the photograph.

Run `python research/bridge-survey/delices.py` with NumPy, Pillow and SciPy to [measure the two plates](../bridge-survey/delices.py). Run `node --test tests/quayBoat.test.mjs` for the four feet, both parasol projections, discs, rim depths, twenty stepped heads and both gangway nets. The test also checks the seating of all twelve uprights and traces their faces at 0° and ±77°. `npm run test:geometry` checks the planted tops on both sides. [Snapshot views](../../tests/snapshots.mjs) include `delicesPlate`, `delices`, `delicesFlowers` and `delicesPromenade`.

### Quay-facing guard and hanging return

At [A73765X](../../public/photos/full/A73765X.jpg) x606–1875 y1153–1315, closely spaced strands hang between pale cords of unequal length. Relative to the planter stops they span about two bays and then three. The dark member x1265–1308 y1360–1590 runs beside the first divider and turns up near the first round light. Two finer strands appear at x1354–1365. The photograph does not establish what they were for or what is behind the quay. [The opposite view](../../public/photos/full/A73764X.jpg) resolves pale lines. A second hanging mesh or matching hook on that side would be conjectural.

[The fit](../reviews/M70.md#délices) uses an estimated 80 mm diameter for the dark return, a 57 × 61 mm mesh and a rounded bead below the planters. The span nearest the landing and all dimensions beyond the visible portions are inferred. Check `delicesHook`, `delicesNet` and `delicesRails` in the [snapshot list](../../tests/snapshots.mjs).

## In the simulation

[Atlas](README.md) · [Stair sections](../bridge-survey/poiret-pc26.md) · [Arch spacing and nets](../bridge-survey/amours.md) · [Motion test](../../tests/treadMotion.mjs) · [Feedback Q02, Q06 and I01–I03](../../docs/feedback.md)

Use the blue boat nearest the bridge as the stair identifier. Names attached to the coloured hulls conflict across sources. Check the [April landing](../../public/photos/full/751.jpg), [May view](../../public/photos/full/A73764X.jpg), [June reverse](../../public/photos/full/A45420S.jpg) and [September quay](../../public/photos/full/A47104S.jpg) separately.

H7 interprets the ten pale marks as concave pieces on paired members, with four bent upper fittings and dark tips. The white hull moves 0.19 m toward the bank to clear the fittings. The dark waterline and squared-off terminal pieces still need review in a closer view. The April workboat and the object beyond the May arch remain separate open questions.

[Four painted shafts](../reviews/M41-standards.md) identifies the alternating hand of the diagonals beneath the studded collars in Rol 751. Count around the hidden side and colour remain provisional.

[Daytime Vedovelli moorings](../bridge-survey/fountains/evidence.md) · The two stepped forms east of the bridge are consistent with idle floating fountains. The 7 m bodies, 5 m pipe rings and 2.5 m cable float spacing come from contemporary engineering accounts. Read Rol 750 together with A73764X. Exact station, secondary pipe layout, openings and obscured words remain estimates. Keep the separate April workboat on the other reach as an open question.

## Rol 751 · April work on the north bank

[April contour check](../bridge-survey/april-hull.md) · The pale line at the far landing gives a usable direction and over 20 m of visible length. Thirty held-out cuts locate that line within 0.65 px RMS. The modelled load would break the quay edge and appear above open water in the May reverse, well beyond the parasol. Keep a dated outline for comparison. The far end, beam and berth for June are unknown.

Rol 751 x75–1675 y3360–3730 on 21 April 1925 shows one side of a long open craft, a pale line close to the water, a dark rising end towards the bridge, a long smooth rounded item, several layers of stacked material and a slanting board. No closed cabin, readable registration or complete length can be resolved. These shapes cannot establish the trade, type of cargo, power source or owner. Léon A73765X on 12 May shows the same gate, stair foot and sign, the stone edge and a bare right corner. Although the parasol obscures part of the water neither a long hull nor its stack survives at the expected position. The two east-side illuminated pontoons and three Poiret vessels are not candidates.

Assuming a trial near side z = −41.1 + 0.032x within a metre, the visible part spans at least 20 m. The long rounded object projects to about 8 m if inset by 0.8 m and the stack to 1.2 m width and 2.2–2.4 m above the water assuming 2.5 m inset. Rol 750 projects the waterline behind a roof at x6190–6440 y2808–2833. Neither the beam nor the hidden stern is established. Keep Q06 open as a dated April discrepancy pending more evidence for summer. Do not switch geometry at a camera boundary.

## PC26 · reverse view of the planted stair

The [A.P. postcard on Ariana Martin’s page](https://www.arianamartin.com/blog/paris-expo-1925) resolves eleven planted treads and two tubs per side per tread. The [two-camera study](../bridge-survey/poiret-pc26.md) supersedes the earlier nine-tread estimate. Allow passages at either side of the 2.70 m stair. The six dark openings have raised frames. Their interior use, the fittings on the landing and the hull identity behind the mooring are uncertain. The light screens have much less contrast with the water than the darker side strips. Exact paint and plant species are unknown.

The [June promenade](../bridge-survey/june.md) obscures part of the April camera's view of the aperture. Keep its rail in the shared June world and test both sides with `poiretSteps`, `poiretPassage` and `poiretTerrace`. `poiretReverse` approximates the postcard direction at permitted flight height. It is outside the set of registered cameras. Use `poiretWalk` to approach on foot and `poiretTubes` for the deck. The archive stores the collector page link only.

The [recesses beneath the planted stair](../bridge-survey/poiret-pc26.md#under-the-planted-steps) have pale reveals and a much darker layer behind. Their depth and backing are inferred. Check the landing and narrow side passage as well as Rol.

## Pont des Invalides and distant berths

The [station study](../bridge-survey/invalides.md) relates the PC26 staircase to the three intermediate piers of the Pont des Invalides. Two hulls appear farther downstream of the April landing. One occupied reach overlaps the distant May berth. The deck shapes and backgrounds differ. Keep the identifications open. Check the pier locations and eye height before using A73764X to extend the river. The simple bridge in the district has the wrong pier count and skew.

### Chair backs on the outboard deck

In [A73765X](../../public/photos/full/A73765X.jpg) two broad, dark backs stand just to the right of the pole at x355. Inspect x397–570. Rotating uniformly spaced chairs to face their tables gave one narrow edge. [M71](../reviews/M71.md#délices) reuses three seats between adjacent tables. The exact angles and positions are estimates. In [A73764X](../../public/photos/full/A73764X.jpg) the same area around x2453–2467 is too crowded to count them independently. The near photograph still has a large vertical offset relative to the deck. Establish the camera height and parapet jointly before changing hull or furniture scale.

### Chairs at the foot of the planted stair

[Rol 751](../../public/photos/full/751.jpg) shows the blue boat on 21 April. Inspect x2590–3376, y5010–5434. A pair of low upholstered seats occupy the flat landing just beyond the clipped shrubs. There are four distinct dark legs at the left edge, with small pale ends and a fifth partially visible through the space under the nearer seat. A continuous dark face carries several pale groups of marks with dark centres. Some shapes look like pairs of flowers above hanging leaves.

The April positions are used as evidence for furnishing this bow. [A45420S](../../public/photos/full/A45420S.jpg) crops the landing away. We have no confirmation that these loose pieces stayed there in June. They are shown as close-packed movable furniture. The curve, fibres, repeat, exact flowers, muted red ground and warm light tips are interpretations. No attribution to a particular textile designer is established.

Using the [stair survey](../bridge-survey/poiret-pc26.md) and a deck at 0.86 m above water, back-project the pale foot tips at (2691,5303), (2746,5341), (2791,5347), (2861,5391) and (2961,5327). The two visible runs between feet are about 56–64 cm, sensitive to the exact foot position. Use an approximately square footprint. The far seat presents a full side on the left. The nearer one shows the light lip of a cushion through the left opening at x2785–2850. Turning this one towards the stair preserves the registration of its four feet and opens the seat on the correct side. The first face-to-face trial left only 14 cm between the two seats.

Near (3195,5275) the pale outline and dark arc fit a turned oval in the deck plane. Sampling the first and last pixels darker than 110 or 125 in each row and column of x3090–3324 y5230–5309 gives axes of 73–78 cm by 38–44 cm at 26–28°. A projected ellipse fits within about 1.5 px median normal distance, against 3.5–4.7 for unrotated axes and 5.3–6.0 for a circle. These fits share the assumed plane. The model cuts a 77 × 42 cm opening through the pale cap and darker backing. No drain, hinge, cover or coaming is identifiable. The inner surface, depth and dark closure at hull level are estimates.

[Contact and contour tests](../../tests/bow.test.mjs) use the actual shadow coordinates under all eight feet, bracket the oval with twenty rays in the plate and check the depth of the opening. [Upholstery tests](../../tests/bowSeat.test.mjs) cover the inner corners, fabric direction and solid joins. The tests establish consistency of the reconstruction. They cannot resolve the original weave, hue or facing of the obscured seat.

### Painted shafts and upper sleeves

The four sleeve feet in [Rol 751](../../public/photos/full/751.jpg) are near (2574,4943), (3045,5209), (3618,4839) and (4136,5044). Inspect 310 px above them. The diagonal bands stop at a nearly flush transition into four staggered levels of pale circles. [Postcard 26](../bridge-survey/poiret-pc26.md) supplies the reverse view of the shallow cap, narrow neck and small oval. The steepness of the cap and number of marks around the hidden side are estimates. The [May plate](../../public/photos/full/A73764X.jpg) contains two tiny patches at x1565–1569 and 1575–1579. The upper portions at y1117–1126 are cooler than the adjacent stems at y1128–1138. The background is blue too. Cool cuffs above darker warm shafts are plausible, with considerable uncertainty.

The rear chair presents more pale areas around a darker floral motif. The nearer chair has dark cloth enclosing several pale marks. Lighting alone does not account for their relative brightness in the present reconstruction. [M74](../reviews/M74.md#chairs-and-standards) separates the grounds and patterns. The weave, exact repeat and colours are conjectural. Keep the positions provisional for June.

### Light chair at the foot of the stair

In [751](../../public/photos/full/751.jpg), the right arm end at x2737–2769 is darker than the figured cloth and turns pale at seat height. The dark run persists across a predicted shadow edge and a 12 px shift of the mask either way. A separate textile facing with a rounded end is an interpretation. There is insufficient evidence to specify leather, hardware or a change to the arm profile. The opposite end is barely visible and borrows the same cut. See the [M75 measurements](../reviews/M75.md).

### September camera, A47104S

Run `python research/bridge-survey/amours-close.py` from the root. Use the [full Autochrome](../../public/photos/full/A47104S.jpg), 2560 × 1900, and the [ironwork survey](../bridge-survey/iron.md). This provisional angle improves the earlier exploratory view by fitting two distances together. It leaves the berth, mesh and permanent lamp positions unchanged.

The left margin hides one of fourteen ordinary west-rail lamps. Ten main globes and six of eight visible white-hull openings set the camera, with loose priors on pitch, roll and vertical shift. On a foreshortened arch the highest point in the image is to the right of its physical apex. The fit projects the arc and estimates that highest point from three neighbouring samples. Test all three possible runs of eight from a row of ten.

| First arch counted from the west | All 13 lamps | All eight curves | Three unused lamps | Two unused curves |
| --- | ---: | ---: | ---: | ---: |
| 1 | 3.31 | 9.38 | 4.79 | 8.26 |
| 2 | 1.78 | 6.95 | 1.66 | 6.34 |
| 3 | 2.04 | 5.77 | 2.78 | 5.48 |

Values are native pixel RMS per coordinate. The third run leaves no extra arch between the last visible opening and the hose and predicts the end port near (2162,1039), about 45 px left of the plate. The alternatives would put one or two openings in the plain end. Their camera positions differ by roughly 2 m per bay. The lamp row alone does not determine the station. The five landmarks withheld from the solve help select the run and should not be treated as a new exposure.

Use [the survey pose](../../src/archive/surveys/amoursSurvey.ts) to examine the lamps, opening crowns and silhouette under the bridge. The terminal guard and boarding post, the lower sills and the arrangement above deck remain conspicuous sources of error. The closest post by the gangway projects to (2146,752), well right of the apparent end of the near guard near x2020. The second September exposure A47105S helps to read edges but is nearly the same viewpoint. The fit does not establish historical water level, prove unchanged mooring since May, or fix the lost edges of the scene.
