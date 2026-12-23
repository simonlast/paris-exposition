# Pomone · light behind the upper transom

## What changed in the interpretation

In [M41](M41-pomone.md) an earlier estimate put the bright field's lower boundary too high to agree with the modelled rear window. [M65](M65-pomone.md) changed the drum from a regular octagon to separate broad walls and corner chamfers. [M81](M81-window.md) tested two paths behind the stair glazing. The same projection can now be checked against the broad glass above the central doors. This is a new interpretation of the bright field. Broad glass is documented. Its exact transmission and the internal obstructions remain uncertain.

Both [A47152S](../../public/photos/full/A47152S.jpg) and [A47153S](../../research/photographs/full/A47153S.jpg) show a pale swath descending to a remarkably straight lower edge. In the coordinate frame of 52 the edge falls near (1275,819), (1325,818) and (1435,812). Brightness continues behind the lead. [The section reproduced by Napolitano, figure 27](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=13) shows the open hall and upper lights. The two exposures share a lens station. They offer different exposures, not independent evidence of depth.

At each 10 px strip starting at x1270 through 1330 and x1420,1430, average grey horizontally. Search for the largest negative slope after smoothing with a 1.65 px Gaussian, over y805–837. Use x−8,y+4 for the corresponding 53 region. The nine strips lie on two clear runs. The intervening strip includes lead arcs and carved glass and cannot independently establish the edge. Project each gradient minimum onto the inside of the opposite wall Z−4.98 m. All nine estimates in both scans fall at Y10.25–10.27 m. At the outer plane Z−5.237 they would instead be near Y10.32. With no movement of the existing drum, model an estimated 11 cm inside frame above Y10.15 on the broad sightline. Confidence is higher in the visible slope than in the cause or the height.

The assembled rear wall spans x1258 to the edge of the transom in this view, with the first narrow bar at x1363. Its corner opening reaches x1062–1150. The two projected apertures correlate with the upper field's luma at r=.44 and .46 on the scans and .14 in the unmodified render. The corner signal alone is weaker, about .14. The dark interval x1160–1240 is an important control. These image statistics do not establish clear glass through the entire aperture. Do not change the lead silhouettes or assign a permanent light colour to the measured pixels.

## Optical model

C1 shares the angular clearance and finite muntin calculations of the stair windows. Trace the local viewing ray through the central relief into the opposite window and the chamfer it faces. Use the same moving sky and estimated .46 transmission term as M81, with front and back sheet losses, weighted by the unscattered proportion and the nominal pane tint. The separate foreground leads stay opaque. Applied pale chips do not transmit the direct beam. Preserve the original local reflection and diffuse treatment outside the sightline. The estimated opening does not trace the pendant, interior furniture, plants or asymmetric interior reveals. It does not imply the pavilion is open to visitors.

Run from the checkout root with one or more native wall captures. Compare both strong patches and the intervening pier. The CPU guard intersects the assembled front mesh before checking the independently projected rear plane. All seven projected samples close on walking nearer to local Z18. This is a check on the ray geometry. Verify the movement and the lit result separately in the renderer.

```sh
.venv/bin/python research/pomone-beam.py "$BEFORE/A47152S-walls.png" "$AFTER/A47152S-walls.png"
.venv/bin/python research/pomone-score.py --against "$BEFORE/A47152S-transom.png" "$AFTER/A47152S-transom.png"
node --test tests/pomoneGlazing.test.mjs
```

## Stair cap colour trial

The [official report, volume II, p.40](https://cnum.cnam.fr/pgi/redir.php?ident=4XAE94.2&onglet=c) describes the stepped crown and the two projecting stair enclosures beside the oblong entrance. Its comparison to a sparkling crystal block is a general impression. [L’Architecte, June 1925, p.63](https://gargantuart.com/books/l-architecte-1925-06) supports decorated fibrous plaster over wood and iron. Neither specifies these horizontal bands' colour or material. The tested warm grey therefore remains an estimate.

Measured at x1718 the middle cap runs y758–776 and y757–775 in the two registered scans, y763–781 in M82. At x1723 the upper cap runs y642–660 and y641–659 versus y650–668. Both edges move together, so a darker line cannot fix the displacement. West offsets are far smaller. Moving all tiers up by 23, 28, 42 mm reduces the RMS deviation on 30 underside points from 4.40 to 2.09 px but moves the west too high. A freer image-plane fit that includes a small roll, vertical shift and scale adjustment gives .55 px but puts both transom head corners about 19 px too high. Keep the existing lens and geometry. The x1723 upper cap in 52/53 has a nearly even midtone across the face (roughly 102/144). M82 carries a lighter stripe, from 69 to 79 and back. C2 uses a common finish on the face and the narrow raised profile, preserving the 7.5 mm step. Inspect the shadow beneath it and adjacent bevels independently.

## Results before the refraction experiment

The native comparison uses fixed coordinates, no local exposure matching. Upper-field r covers x950–1489 and y740–891, including the intervening opaque leads. The two plate values correlate .898 with one another. The two trials match pixel for pixel there. Values below are median greys out of 255.

| Version | Main | Below | Right | Chamfer | Intervening pier | r vs 52 / 53 |
|---|---:|---:|---:|---:|---:|---:|
| 52 | 164 | 102 | 167 | 146 | 118 | |
| 53 | 216 | 145 | 220 | 199 | 170 | |
| M82 | 93 | 74 | 113 | 111 | 111 | .066 / .075 |
| C1, C2 | 153 | 74 | 161 | 160 | 111 | .286 / .304 |

**C1, 3.3 technical and 3.05 aesthetic as maker.** The [whole transom check](../pomone-score.py) moves from .519 to .610 coarse r with .296 fine r in both renders. The 337,77 cm patch reaches 166 vs 163 in the plate. C1 changes samples by more than one RGB level only between x1056–1504 and y713–826 in the full wall capture. The main light and second light become legible through the separate metal frame. But the main drop is +79 against +62/+71. The chamfer loses some dark interior. Two of the nine selected bands still place the strongest fall more than 5 cm away from the expected height. Local fine correlations fall by .014 in the upper scales and .009 across the corona, with losses at all nine offsets in the scales. Assuming a straight line through pressed relief washes out the fluted interior. The 21-frame stair sweep shows the movement of the upper eastern glint, but crops most of the central field.

**C2, 3.3 technical and 3.1 aesthetic as maker.** Across six caps the central stripe stood 9.8–10.5 levels above the average of the upper and lower face. It now stands .5–1.1 levels higher against −1.2 to +1.4 in 52 and −.5 to +5.6 in 53. At x1718 the upper, raised, lower and shadow samples move from 69/79/68/54 to 95/96/94/61, against 90/94/94/65 in 52. At x593 the new 95/95/93 against 78/81/86 in 52 looks slightly too bright. A side-by-side CPU comparison changes 12 tints among 2,853 submitted instances and no transforms, indices or geometry attributes. The 48 assembled glazing tests include a ray check at the toes and shoulders of the caps. The six projected widths and the inner and outer post transitions are retained. No change in the physical landing heights or camera, so the eastern registration residual remains. Use the [stair profile check](../pomone-fascia.py) with the same wall captures.

```sh
.venv/bin/python research/pomone-fascia.py "$BEFORE/A47152S-walls.png" "$AFTER/A47152S-walls.png"
```

## Pressed glass and motion

The C3 refraction trial traces into glass with index 1.5 and back out through a planar rear face. Applied everywhere, it refracts the artificial curvature of even the rolled background sheet, raising the field under the glint to 139/255. The signed step falls from 79 to 4. Restricting differential refraction to positive pressed relief (C4, full by 2 mm) restores the straight edge. Interpolated normals avoid taking derivatives of derivative-based lighting normals. C5 mixes in a bounded scattered lobe. C9 keeps the two lobes and uses a small angular blur for the direct beam. The amount scattered, the absorption and the camber of the metal are estimates. C9 and C12 give 148 over 80, a step of 68, vs 62 and 71 in the photographs. C12 still misses the two leftmost edge heights by 15 and 7 cm.

The 21-frame lateral check uses the 660 × 350 crop of a 1600 × 1024 frame. At each interpolated eye, project points at glass depth 7.034 m from a 2 cm lattice. Retain only the upper field Y6.40–8.45 m inside the crop with a 6 px margin. Compare adjacent valid greys at corresponding locations. C3, C4, C5, C9 and C12 mean absolute differences were 7.05, 6.96, 6.90, 6.33 and 6.28. C12 peaked at 6.88 and the maximum change in the visible mean was .24. This includes legitimate glint travel and parallax of the raised curves. Small flickers remain near the crossing. The stair-only sweep uses different positions and is not comparable.

## Upper left crossing

Use the [two fixed rectifications](../pomone-score.py). In chart centimetres the left arch rises past (91,94) to the descending diagonal near (114,75). The former model carried a 7 cm bar from there across the face of a fan to (198.5,54). A section perpendicular to the old curve finds strong contrast before the crossing. Average 18 cm of run, find the maximum within 7 cm either side, and subtract the average at ±9 cm. The segment centred near (105,82) gives +50 and +63 grey levels in 52 and 53. At (120,72), (136,64) and (154,58) the same calculation gives 0–2 levels across both exposures. The photographs instead show a thin lead rising from the fork under a dark cup with a pale triangular hub near (129,59).

C10 stops the rising member at the fork and moves the upper diagonal elbow from (67,35) to (70,33). These are estimates within several centimetres. The narrow lead separates two fields, and one spurious sliver of glass disappears. Mark 32 joins 33, with the remaining sheet IDs preserved. C10 exposes crossed flutes which had been hidden under the heavy arch. C12 ends the main pressed fan above the narrow lead, trims the small fan below it, and separates the leftmost strokes from the diagonal. The exact fold count and depth are interpretations. The new flutes clear the rail in plan by at least 3 mm. The backing stays continuous. In an independent projection on a 5 mm grid over x90–175, y30–97.5 cm, exposed backing accounted for 502 of 22,950 samples before, 475 after. The projected area of the 119 glazed outlines increases from 18.6396 to 18.71685 m². Regeneration can change the starting vertex and sub-centimetre rounding of a neighbouring polygon.

```sh
.venv/bin/python tools/pomone.py
node --test tests/pomoneGlazing.test.mjs
.venv/bin/python research/pomone-score.py --layers "$BEFORE/A47152S-transom.png" "$AFTER/A47152S-transom.png"
```

| Region | 1.4 cm C9 → C12 | 3.2 cm | 7 cm |
|---|---:|---:|---:|
| Upper left | .188 → .208 | .407 → .435 | .547 → .594 |
| High right | .201 → .224 | .046 → .052 | .542 → .503 |
| Full field | .273 → .275 | .410 → .416 | .515 → .525 |

For a local check, rectify at 2 px/cm and subtract the 9 cm Gaussian from the 3 cm Gaussian before cropping. Correlation against 52 and 53 at the fork (x94–178, y17–108) rises from .086/.134 to .199/.233. In the cup alone (x119–157, y37–75) it rises from .033/−.011 to .234/.201. At finer scale (1 and 3 cm) the cup still scores −.071/−.064. The source has a stronger dark interior and more legible short transverse flutes. Neither result is independent validation, as both exposures guided placement. The simultaneous changes on the opposite side explain part of the full-field gain. The four broken margins below the right eye read less heavily in C12 than C10. Their fine correlation over x318–397, y63–85 improves from .444/.517 in C9 to .557/.600 in C12, while the 3 and 9 cm result declines from .663/.687 to .626/.660. The upper-right eye itself is still too bright.

As maker of the left correction I rate C12 3.35 technical and 3.1 visual for this area. The clear notch and seated folds are preferable to the crossing in C10. The remaining broad glare at the cup and coarse agreement loss around the upper-right eye warrant a separate study of pane tint and relief, without reducing the light across the whole transom.
