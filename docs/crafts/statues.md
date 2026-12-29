# Statues and carvings

[All expert areas](README.md) · code in `tools/sculpture` · places in `src/kit/sculptureSites.ts` · each piece and its sources in `research/sculpture.md`

## Best method

Never model a figure or a carving by hand. Take the form from the photograph, bake it to files and place it.

- **Look for the real piece first.** Name the work and the sculptor. A surviving cast or an open scan beats any reconstruction.
- **Look for later casts of the same figure.** Founders sold small bronzes of exhibition pieces for years, and dealers photograph them from every side. Ten such pictures gave Silvestre's faun in an evening, face, hands and all, where the 1925 print shows a back 180 pixels high. Measure from them, never show them. [How](../../tools/sculpture/pixal/faun/README.md).
- **Cut the finest lines last, through the photograph's own camera.** Computed shapes always come out without lids, lips, fingers or strands. Read those lines in the sharpest photograph, lay them on the skin through its solved camera, and compare clay and photograph pixel for pixel (`detail.py` and `clay.py` in `tools/sculpture/pixal/faun`). Mesh cuts must split neighbours too, or cracks open.
- **Light and shade are the shape, once it is nearly right.** Fit the light of the photograph on the computed shape as nine numbers, then move each point until it is as light or dark as in the print. White stone in the sun gives real folds this way ([woman](../../tools/sculpture/pixal/woman/README.md)). In dull light take dark for deep instead ([peacock](../../tools/sculpture/pixal/peacock/README.md)). A face under 100 pixels gives nothing: lay a measured head on points read in every print.
- **One sharp photograph beats three soft ones** for the shape model.
- **Metal in the shade is not paint.** The scene's shade lit bronze and gold with their full colour, as if matte, so gold looked like yellow paint and bronze like pewter. `castMirror` in `src/kit/sculpture.ts` lets metal send back what it faces: sky, trees or paving. On for the faun and for the mother and child. Since 28 December every other metal has lost its matte coat too (`shadePaint` in `src/renderer/shelter.ts`) and shows what the scene mirrors in it.
- **A scan is a true shape with a blank face.** Keep it for the broad form and add the sculptor's fine carving from sharp close-ups, as directions, never as a redrawn picture. `tools/sculpture/scan` does it. First used on Janniot's group. It is the surest way to keep a sculptor's own style.
- **Carving on a wall.** `tools/sculpture/relief.py` solves a height for every point from the light and shade in the largest square-on plate, then `panel.py` packs it. It takes about a minute and wants 500 photo pixels or more across the panel.
- **Carving under about 200 plate pixels.** Don't solve heights from it. Lay all plates over each other, use their average as the colour of the panel (`painted`) and let the surface lean only 2 to 5 cm with the light (`calm` in `tools/asie.py`). [How](../history/log/2026-12-22-small-carvings.md).
- **Deep relief from one plate.** A fitted relief can't see how far a body stands off the ground behind it. Read that from the cast shadows, outline each body by hand, lowest first, round it, and lay the fitted relief on top (`tools/class_seven_relief.py`). In a washed-out plate, blur a little and raise the tones to a power of 2 or more before tracing. Where no edge can be seen, let forms run into each other; closing them invents a shape. Bevel small chips such as leaves towards their gaps: cut square, they read as a cut-out with black outlines as soon as the sun is behind the wall. [How](../history/log/2026-12-23-class-seven-slabs.md).
- **Beaten metal in raking light.** `tools/pomone_gate.py` adds two plates and averages the grain along the folds only, then sums the slopes across the light. First used on Pomone's gate.
- **Several plates of the same low carving.** Lay them flat, match them to one another and average them before anything else. Three plates of West Africa's band of signs gave a cleaner surface than any single one, good enough to read by its light alone (`tools/africa.py`).
- **When the estimator returns a flat sheet.** Marigold reads the same relief as carved or as empty paper depending on the crop. Give it one figure or group from head to foot, no frame and no white margin, at 700 pixels, sharpened and with full contrast if the photograph is pale, then try four or five seeds. Lay the best readings of every figure over one another. A face under ten pixels cannot be read: take another of the same sculptor's from a sharper cast, turn it to fit, and record it as inferred ([log](../history/log/2026-12-23-bernards-frieze.md), `tools/rotunda_frieze.py`).
- **A flat carving too soft for a height.** When four plates still give only masses, a height solved from them melts and pits. Keep the relief to 3 cm and lay the averaged plate over it as its colour, with cast shadows divided out (`colour` and `sunlit` in `tools/asie.py`). First used on Indochina's glazed panels.
- **One soft plate of cut-out figures.** Trace the outlines on the flattened plate under a centimetre grid, cut them with a clean edge, and let the plate's tone model only what lies inside. Draw no face or feature that the plate does not show.
- **Proportions before carving.** Mark joints on the plate and let `tools/sculpture/body` find a jointed body through the survey's camera, in half a minute. Carve on that body, then look through the plate's camera with `inplate.mjs`. The shaping model guesses its own camera, 7 degrees wrong on the woman with the garland, and her head came out a fifth too small. Hidden limbs come from the found body, a shaded cheek from the sound one.
- **Gilt or pale carving on a dark ground, one plate.** The outline is easy to read, so swell a skin over it, level it off, and let the light and dark strokes of the plate cut hair, scales and claws into it. Shields, straps and scrolls go on as layers. Seconds to run, and it holds from steep angles. First used on the arms of Elizabeth I in Britain (`tools/britain_arms.py`, 400 plate pixels across).
- **Figure seen from several sides.** Start from the sharpest photograph of the real piece. Build each body alone, then the head and hands alone at full resolution, pose them in the photograph without bending them, and join them into one skin. About two hours, mostly unattended.
- **A face or hand the photograph hides.** Take it from the scan of a really carved figure, laid on the eyes, nose, mouth and chin of the fitted head, and record it as inferred. On the garland woman it turned a doll's face into stone in one step; smooth body models never did (`carved.py`, `handcarved.py` in `tools/sculpture/pixal/garland`).
- **Planes that a blur took away.** The computed body is lumpy, smoothed it is putty. Smooth it, then add back the forms between about 1 and 3 cm at 0.9 times (`C` in `join.py` there): belly, thighs and knees read as carved again.
- **Flowers and leaves on a round mass.** Roll the photograph out flat, mark each rose, set every rose and leaf as one stamp, and wrap the strip round again. Heights read from the light gave worms.
- **A figure from a real carved body.** Bend an open scan of a carved figure into the pose, read all parts into one volume so that no seam is left, then correct outlines row by row against the photograph. Worked example and lessons: [tools/sculpture/marble](../../tools/sculpture/marble/README.md).
- **Carved body on a computed pose (29 December 2026, the best route so far).** The shaping model gives pose and outline, but putty for a body. Bend the open scan of a carved figure onto it with broad moves (points every 14 cm, reach 20 cm), turn the head to the plate's marks, take arms from a measured body, join all as distances and even the seams. Knees, belly, feet and face are then right at one stroke. The woman with the tree trunk got 2 and 2.5 from two critics, the best of her court ([steps](../../tools/sculpture/pixal/trunk/README.md)).
- **Cut lines from the plate.** Bark, strands or grooves in sunlight: look for thin dark lines with long strokes in all directions, thin them to their middle, drop the short ones, and carve narrow cuts of uneven depth through the plate's camera. Round ridges between the cuts look like worms (`grooves.py`, `bark.py` in the same folder).
- **A computed shape guesses its depth.** The model made the round trunk a wall 60 cm wide, although it fitted the photograph. Measure the plinth: it says how wide and deep the figure can be.
- **Human figures, since 23 December 2026: part by part beside the photograph.** Every part must be the same form and as beautiful as in the photograph, and one no fails: [the brief](../critique/parts.md). A figure carved on a wall may also go in when it is clearly better than the live one ([how](../critique/statues/README.md)). Generated shapes and smooth body models gave tubes without knees, jaws or ribs. Start from an open scan of a body that a sculptor really carved, and go to the archive's largest scan of the photograph: the one we used of the Marseille bronze was a sixth of its real size.
- **Pass rule, for every new or changed statue, whoever makes it.** Draw the sheet of 20 views, have a fresh critic rank it beside the approved mother and child, and record the result. [The steps](../critique/statues/README.md). `node tools/statueCheck.mjs --check` fails without it. Look at the front alone first. Matching the photograph proves only the photograph's side.
- **Measure what the carving hangs on.** A panel can look wrong because the wall round it is. Cast the edges of the pier through two fitted cameras before touching the relief ([log](../history/log/2026-12-23-bridge-piers.md)).
- **How deep, how close.** The carving over L'Acropole reads as carved because it is: 37 mm between its low and high parts, a point every 8 mm, 13 % of its surface leaning more than 20 degrees. The bridge arches had a point every 3 cm and the pier panels one flat face, and a shading picture did the rest. Simon saw it at once. Build a relief with points under 1 cm apart and about 5 cm of true depth, or the depth its plate shows. Give each form a steep side, then a back that leans and swells. Keep baked light out of its tone. `tools/sculpture/bridgeReliefs.mjs` shows it from below, from the side and close up in five seconds ([log](../history/log/2026-12-23-bridge-piers.md)).
- **Read which side of a form is dark.** Under one light, a dark line on the lit side means the form is tucked in there, and one on the far side means it stands free. The arch flowers overlap like shingles, which their outlines alone did not tell.
- **Depth from one plate's light.** For a low relief of one colour, let the tone give the slope along the light and fit one surface to all of it at once (`tools/sculpture/slope.py`, a second to run). Lit from the same side it gives the plate back, and it holds from the side too. It made the Dutch terracottas. On the glazed panels of Indochina and the colonial gable it lost to averaged plates carved low with the shade in the colour: small busy carving swelled into rubble. Alone it looks like creased leather, because the light says little about edges that run along it: lay soft traced bodies under it. It also rounds every edge, so cut the thin darks of the plate in again, a few mm deep. It lifts grain as well, so level the plain ground, and leave a panel alone when nobody can read its subject in the plate.
- **Dark is not depth.** The bridge's arch flowers were also cut straight from the darkness of the averaged plate. The bench looked crisp, but in place it was coral, and a blind judge preferred the forms traced by eye (3 against 4). In a small plate a dark spot is a thin shadow, wider and softer than its cut. Look at a relief in the scene from below before believing the bench.
- **Reading a repeat through the grain.** Lay every repeat of a pattern over one another, folding mirrored halves, and average them. Then compare the result between photographs. It shows relief that no single repeat does. First used on the Gant tiles, then on the arches and piers of the bridge (`tools/sculpture/bridge_casts.py`).
- **Heaps of fruit and flowers.** When a plate is too small to solve, measure where each large piece sits and join simple forms as distances in a fine grid (`tools/sculpture/arcade_fruit.py`). The fillets and the wear make it one casting. For ornament only, never for a figure.
- **Tone.** Laying the plate's own local tone lightly over the stone made the largest single gain in a carving's crispness.

The full recipe is in `tools/sculpture/README.md`.

**Known weakness.** The sides no photograph shows are a good guess, not a record. Say which they are for each piece. Reliefs still come out softer than statues.

## A relief is real shape

> the new reliefs on the bridge column and arches look flat and fake. make sure all carved reliefs everywhere are actually 3d. the one above the shops looks good
>
> Simon, 23 December 2026

- Model the depth. A flat sheet with cut edges, a bump map or a picture with its shade painted in does not count, however good it looks from the front.
- A form turns: a limb is round, its far side falls away, and its edge throws a shadow in low sun. One height with a rolled rim is a biscuit cutter.
- Give the depth in centimetres, from the plate's shadows or a surviving cast. The dancers over the Collectionneur's windows stand about 8 cm out, over 1.9 m.
- Test it steeply from the side, with the sun along the wall. A flat piece shows at once.
- If the plate is too small to give real shape, look for the surviving piece, a cast or another edition first. A calm surface with the plate's tone (above, "under about 200 plate pixels") is a last resort for carving nobody can come near.

## Test pieces

<!-- pieces -->

### Mother and child, Lambert garden

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Mother and child, Lambert garden, photograph](pictures/mother-and-child/photo.jpg) | ![Mother and child, Lambert garden, version 2](pictures/mother-and-child/2.jpg) | ![Mother and child, Lambert garden, version 1](pictures/mother-and-child/1.jpg) |

- **2, 2026-12-22.** TRELLIS.2 from two averaged plates. Shape 0.7, detail 0.25, crisp 0.57. Lost: crisp. The pose, the bobbed hair and the climbing child follow the plate. Still too soft: outlines are rounded off, and the child melts into her leg.
- **1, 2026-12-22.** Modelled by hand from simple volumes. Shape 0.31, detail 0.19, crisp 0.65. A stand-in. Wrong pose, wrong proportions and no face.

Photograph: Roger Dumas, Musée départemental Albert-Kahn, [A45593S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-jardin-de-jacques-lambert-sur-la-terrasse-de-la-gare-et-pavillon-du-gant-vue-vers-le-pont-alexandre-iii/617a7a42cf8b8968b337a3bc), CC BY-SA 4.0.

### Carving over L’Acropole

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Carving over L’Acropole, photograph](pictures/acropole/photo.jpg) | ![Carving over L’Acropole, version 2](pictures/acropole/2.jpg) | ![Carving over L’Acropole, version 1](pictures/acropole/1.jpg) |

- **2, 2026-12-22.** Height solved from the shading of the plate. Shape 0.88, detail 0.66, crisp 0.74. Lost: crisp. The drawing now follows the plate line by line. The edges look sanded down, which the crisp number shows.
- **1, 2026-12-22.** Traced by hand as a chart of heights. Shape 0.62, detail 0.36, crisp 1.03. Crisp, but the drawing is wrong and the two halves mirror each other. The real ones differ.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A47195](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-une-boutique-d-art-moderne/617a7a42cf8b8968b337a6c3), CC0 1.0.

<!-- /pieces -->

## What Simon said

- 22 December 2026, on version 2 of both pieces: “It looks like you're getting a bit more accurate with the posing on the statue and the shape of the fresco, but the statue there looks quite blurry compared to the real one, which is much sharper.” The baby and the mother's leg are “blurred”, and it “needs to be fully accurate”. The carving looks “like it's been sanded down”, “losing all the fine details”. “Maybe you need to use, like, a combined approach, you know, where you start with the right proportions, but then you know, get it to, like, 100% accuracy.”
- 22 December 2026, on the Lambert garden: “the statue's not perfect yet, but it's looking pretty good, to be honest”.
- 22 December 2026: “we need to come up with state-of-the-art techniques for extracting these artistic pieces (murals, statues, ...) in a maximally lifelike way, where it actually expresses the artist and the exact details”.
- 22 December 2026: the carved front of Belgium “needs a lot of work”, and at Weil the “carvings are not right”.
- 22 December 2026, on the bridge: “You did a nice job on the fresco above the shops on the bridge”, but the one “on the pillar between the shops” and the one “in the big arch on the side” look “pretty bad”.

- 22 December 2026, 05:35 UTC, on version 3 of the mother and child: “It needs to look aesthetically good from all the perspectives. … If they're off even a little bit, it looks pretty horrible.”
- 22 December 2026, 08:18 UTC, on version 5, rebuilt from the Marseille photograph: “the statue's looking much better. I think this is the sort of quality we should be aiming for all the statues in the entire simulation.”
- 22 December 2026, 20:15 UTC, on the woman with the garland in the decorators' court: “decorators court sstatues look very off from a frontal perspective. make sure when you build stsatues you're checking perspectives and not just optimizing for the perspective of the comparison.”

## Tried and dropped

| Tried                                                              | Why it was dropped                                                                |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Colour photographs on flat planes                                  | The shading was in the colour, so shadows could never follow the sun              |
| Figures built from simple volumes                                  | Read at once as mannequins. Pose and proportions were wrong                       |
| Tracing a carving by hand as a chart of heights                    | Crisp, but the drawing was wrong, and mirroring one half invented the other       |
| Shading a carving with the plate's own soft tone and a soft height | Reads as dough. Cut the shadows with a clean edge and take the shade from the cut |
| One pass from a blurred plate to form                              | Right proportions, soft edges, melted bodies                                      |
| Bending the mesh to the plate's outline                            | 99% right from the front, badly wrong from the side                               |

## Next

- Sharpen both test pieces and compare again.
- Then Italy's two niche figures, the other Lambert figures, the Belgian frieze and Weil.
- Later: the Dutch door terracottas (A46154), La Maîtrise, the bridge groups, Kuna's marble and the Lalique fountain.
- One plate leaves the depth of a relief open. Find an oblique view or a cast shadow for L’Acropole.
