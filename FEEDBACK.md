# Visual feedback register

[Project tracker](TRACKER.md) · [Work log](LOG.md) · [Photo review](research/reviews/M37-gallery.md)

Record one issue per independently checkable detail. Keep the observation separate from any proposed explanation. **Open** needs investigation. **In progress** has an owner testing a correction. **Recheck** means work exists and still needs visual review. Record the revision, native crop, walking route, measured result and reviewer objections with each change. A published build alone closes nothing. The three rounds and independent scores in the [acceptance criteria](TRACKER.md) still apply.

## Review of [974c8d788049](https://github.com/simonlast/paris-exposition/commit/974c8d788049) · 20 December 2026

The user is reviewing the public M37 build. Reproduce the original framing with the [DELZA scan](public/photos/full/A45530.jpg), [Lina and adjacent shops](public/photos/full/A47154.jpg), [L’Acropole](public/photos/full/A47195.jpg) and [Rol’s bridge view](public/photos/full/751.jpg). Coordinates are native pixels from the top left. The site updates in place, so use the commit for the original geometry.

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| D01 | The arch underside lacks the thin horizontal line and variation in the concrete. The divisions look too straight. | A45530 x300–1560 y100–1110. Measure the line, springing, beam edges, ribs, joints and light positions. Inspect both portals from below. | In progress |
| D02 | The decoration over red looks painted and polychrome. The model shows raised carvings. | Compare repeated motifs in A45530 and A47154 face-on. Use flat paint with no modeled ornament height, keep the actual surrounding frame. Check orientation and shadows in motion. | In progress |
| D03 | The sinuous cuts in the jambs look too strong. The original looks finer and more subtle. | Compare wave width, depth cues and contrast at both jambs. Retain the half-round and triangular sections. No metal applied to stone. | In progress |
| D04 | The door looks angled in the photograph. The model has it straight across. | Recover the door plane from jambs, sill, header, scrolls and pull. State what one photograph cannot establish. | In progress |
| D05 | The door overlaps the curved display impossibly in close view. | Confirmed 37 mm of overlap at the right stile plus a clash with the marble. Check plan sections and grazing views at base, mullions and head. Check for a reflection artifact independently. | In progress |
| D06 | DELZA looks inlaid in the disc, not raised in relief. | A45530 x990–1200 y1130–1380. Model physical inserts, verify face depth, finish and exact contours from oblique and close views. | In progress |
| D07 | Subtle stone details are missing around the storefront. | Track the head, sill, skirt, returns, changes in finish and joints separately from the wave cuts. | Open |
| G01 | Carvings over the shop windows look poor. | Rectify the friezes and compare individual motifs, edge profiles, spacing, depth and response to light. Distinguish these from the flat soffit paintings. | Open |
| G02 | Carvings on the side of the arch also look poor. | Compare the curved band, infill, outer lip and shadow breaks separately at both angles. | Open |
| G03 | The small pillar or turret on top of each intervening pier looks square in the model and cylindrical in the photo. | Check the crown silhouette, visible curvature and profile against elevated and street-level images. | Open |
| G04 | On the DELZA side the uprights look more triangular than the model’s columns. | Check the folded faces and changes in section separately from the small top cylinder and window jambs. | Open |
| G05 | The small raised sidewalk and drop of a few inches to street level are missing or invisible. | Measure both edges, step height, walking surface, threshold and contact shadows at DELZA and down the row. | Open |
| G06 | The flags look artificial and should wave subtly. | Check documented count, design, proportions, attachments and cloth shape. Test breeze, calm periods, shadows, reduced motion and frame cost. | Open |
| G07 | The ECKER frontage is not square with the street. | A47154 x1185–1485 y1010–1510 and the Collas window print. Recover the actual shop plane, returns and reflection. Do not rotate the name alone. | Open |

## Materials and photographic quality

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| M01 | Stone reads as synthetic and digital, including close views. | Check the scale of granular detail, joints, wear, variation, grazing highlights, indirect light and shadow contact in both light and shade. | Open |
| M02 | Awnings do not read as cloth. | Check drape, thickness, hem, seam, tension, weave, translucency, reflection and shadow against the paired photos. | Open |
| M03 | The scene as a whole is immediately identifiable as a simulation. A viewer should have to look twice to tell it from a photograph. | Judge full-size, unlabelled walking stills as well as paired crops. Record the first obvious visual tells separately from the geometric score. Verify in motion and judge material and lighting together. | Open |

## Lina Mouton

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| L01 | The interior is too simple. The figures need convincing bodies and beautifully made, historically accurate clothes. | A47154. Identify the static mannequins, their poses, head shapes, garments, hems, material, drape, stands and occlusion. Keep them distinct from visitors. | Open |
| L02 | There is no handle on the door. | Locate the pull, anchors, dimensions and finish in the original scan. Verify attachment and visibility through the glass. | Open |

## Earlier feedback still relevant

| ID | Observation or request | Follow-up |
| --- | --- | --- |
| H01 | The first reliefs were flat, with shading that did not change in the light. Stone and archways looked artificial. | Recheck G01–G04 with raking light and silhouette tests. Separate cast stone, painted surfaces and inlay by evidence. |
| H02 | Displays looked flat and hats too large. Lettering was poor. | Recheck case depth, scale, stock, mounting and physical lettering against each source. No guessed stock. |
| H03 | Check arch scale. Both larger and smaller openings exist. | Preserve the distinction between portals and solve with multiple plates. Do not force them to a common scale. |
| H04 | The sign reads DELZA, not PIZA. The lettering must have exactly the right shape and be physical. | Name corrected. D06 still open. Retain letter and wire silhouettes when changing depth. |
| H05 | The cord, internal shape of the loop and tassel looked like a simple coil. | Recheck the modeled folds, tension, suspension rings and both drops, including their shadows. |
| H06 | Waves are cut directly in stone without gilding. Flutes alternate with angled facets. | See D03, D07 and G04. Review from grazing angles as well as the plate. |
| H07 | Everything looked too perfect. Lighting, stone texture and air lacked photographic realism. Early colour technology may shift hues. | Check exposure, texture scale, sky movement, late summer afternoon light and atmosphere across views. Do not reproduce scan grain as material. |
| H08 | Ground needs actual depth and grit. River water should look realistic. | Review visible wear, shadows, the curb in G05 and moving water from bridge and bank. |
| H09 | Shadows jump while walking backward from DELZA. Reflections in the glass jitter. | Recheck the original backward route, pure turns, small lateral steps and camera departures. Retain motion probes. |
| H10 | Walking has jitter and dropped frames. | Measure frame intervals, tails and individual GPU passes. Record missed budgets even with a good average. |
| H11 | Foliage looks stiff and sparse. Paris in summer should feel lush, with occasional light breezes. | Recheck species, canopy volume, motion, contact and self-shadow. Keep simulated people out for now. |
| H12 | The hand-built statue was an obvious facsimile. | Check separate native silhouettes, landmarks, unseen angles and material, including poor scores. |
| H13 | Most of the ten comparisons still lack detail and convincing realism. | All ten remain open. Require photographic and aesthetic critique in three rounds and keep the human comparison grid separate from analysis tools. |
| H14 | New references belong in a future comparison set. | Keep accession, full resolution where available, rights, related camera and intended measurement. Separate later controls and unregistered views from graded cameras. |

## Lessons

- A frontal match alone cannot reveal an intersection behind a frame. Pair a close oblique with a plan section for glazing and door repairs.
- A contour can belong to a paint boundary, an inlay or a cast edge. Check repeated motifs, parallax and cast shadows before adding depth.
- Keep the original reported symptom even when the proposed cause changes. A plausible render and a passing geometric test answer different questions.
