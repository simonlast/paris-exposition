# Visual feedback register

[Project tracker](TRACKER.md) · [Work log](LOG.md) · [Photo review](research/reviews/M37-gallery.md)

Record one issue per independently checkable detail. Keep the observation separate from any proposed explanation. **Open** needs investigation. **In progress** has an owner testing a correction. **Recheck** means work exists and still needs visual review. Record the revision, native crop, walking route, measured result and reviewer objections with each change. A published build alone closes nothing. The three rounds and independent scores in the [acceptance criteria](TRACKER.md) still apply.

## Review of [974c8d788049](https://github.com/simonlast/paris-exposition/commit/974c8d788049) · 20 December 2026

The user is reviewing the public M37 build. Reproduce the original framing with the [DELZA scan](public/photos/full/A45530.jpg), [Lina and adjacent shops](public/photos/full/A47154.jpg), [L’Acropole](public/photos/full/A47195.jpg) and [Rol’s bridge view](public/photos/full/751.jpg). Coordinates are native pixels from the top left. The site updates in place, so use the commit for the original geometry.

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| D01 | The arch underside lacks the thin horizontal line and variation in the concrete. The divisions look too straight. | A45530 x300–1560 y100–1110. Measure the line, springing, beam edges, ribs, joints and light positions. Inspect both portals from below. | In progress |
| D02 | The decoration over red looks painted and polychrome. The model shows raised carvings. | Compare repeated motifs in A45530 and A47154 face-on. Use a flat treatment as the control for D08 and retain the actual surrounding frame. Check orientation and shadows in motion. | In progress |
| D03 | The sinuous cuts in the jambs look too strong. The original looks finer and more subtle. | Check the [J6 lip width and contrast](research/delza-cuts.md) against both jambs. Retain the half-round and triangular sections. No metal applied to stone. | In progress |
| D04 | The door looks angled in the photograph. The model has it straight across. | Recover the door plane from jambs, sill, header, scrolls and pull. State what one photograph cannot establish. | In progress |
| D05 | The door overlaps the curved display impossibly in close view. | Confirmed 37 mm of overlap at the right stile plus a clash with the marble. Check plan sections and grazing views at base, mullions and head. Check for a reflection artifact independently. | In progress |
| D06 | DELZA looks inlaid in the disc, not raised in relief. | A45530 x990–1200 y1130–1380. [M44 fitted inserts](research/reviews/M44-delza.md). Check wire contrast at walking height and silhouettes in motion. | Recheck |
| D07 | Subtle stone details are missing around the storefront. | Track the head, sill, skirt, returns, changes in finish and joints separately from the wave cuts. | Open |
| D08 | On reinspection of five close crops the white branch may be in low relief while the red and yellow flowers look painted. | Compare the dark edge on the pale turn across both approaches. Check contrast against other painted edges, then compare flat and shallow physical trials under changing light. Keep the height hypothetical. | In progress |
| G01 | Carvings over the shop windows look poor. | [M62](research/acropole-relief.md) recuts the repeated panel. Recheck the shallow coils and dark gaps. Rectify the friezes and compare individual motifs, edge profiles, spacing, depth and response to light. Distinguish these from the red and yellow paint in the soffit. | In progress |
| G02 | Carvings on the side of the arch also look poor. | Compare the curved band, infill, outer lip and shadow breaks separately at both angles. | Open |
| G03 | The small pillar or turret on top of each intervening pier looks square in the model and cylindrical in the photo. | Check the crown silhouette, visible curvature and profile against elevated and street-level images. | In progress |
| G04 | On the DELZA side the uprights look more triangular than the model’s columns. | Check the folded faces and changes in section separately from the small top cylinder and window jambs. | In progress |
| G05 | The small raised sidewalk and drop of a few inches to street level are missing or invisible. | Measure both edges, step height, walking surface, threshold and contact shadows at DELZA and down the row. | Open |
| G06 | The flags look artificial and should wave subtly. | Check documented count, design, proportions, attachments and cloth shape. Test breeze, calm periods, shadows, reduced motion and frame cost. | In progress |
| G07 | The ECKER frontage is not square with the street. | A47154 x1185–1485 y1010–1510 and the Collas window print. Recover the actual shop plane, returns and reflection. Do not rotate the name alone. | In progress |

## Materials and photographic quality

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| M01 | Stone reads as synthetic and digital, including close views. | Check the scale of granular detail, joints, wear, variation, grazing highlights, indirect light and shadow contact in both light and shade. | Open |
| M02 | Awnings do not read as cloth. | Check drape, thickness, hem, seam, tension, weave, translucency, reflection and shadow against the paired photos. | Open |
| M03 | The scene as a whole is immediately identifiable as a simulation. A viewer should have to look twice to tell it from a photograph. | [Optics and control renders](research/reviews/M47-optics.md). The M46 feedback raises a shared camera, lighting and texture issue even when the geometry is close. Isolate surface colour from reflected light and the camera response. Judge full-size, unlabelled walking stills as well as paired crops. Record the first obvious visual tells separately from the geometric score. Verify in motion and judge material and lighting together. | Open |

## Lina Mouton

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| L01 | The interior is too simple. The figures need convincing bodies and beautifully made, historically accurate clothes. | [M48 Blender study](research/lina/display.md). Three dresses on rigid forms. Verify uncertain heads, reflection at shoulder level, stance and the left sweep in the actual pane. | In progress |
| L02 | There is no handle on the door. | [H4b](research/lina/door.md) follows the dark shaft in A47154. Check the tapered end and closed leaf from both approaches. | Recheck |

## Quai · [Agence Rol 751](public/photos/full/751.jpg)

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| Q01 | The centre stone of the grooved concrete arch on the right has disappeared. It should project. | [K5](research/bridge-survey/portal/key.md) closes the initial gap. Test continuity through the bore and compare the width of the two neighbouring stones with the key in a frontal view. The oblique view alone hid an oversized left neighbour. | In progress |
| Q02 | Boat steps flicker strongly during movement. Eliminate flicker everywhere. | M47 removed coplanar strips at the blue landing and red end. [M62](research/bridge-survey/poiret-pc26.md) replaces the nine-tread estimate. Check the eleven planted treads and landing from 751, sideways, backing up and approaching. Search the other vessels for coincident surfaces. [M73](research/atlas/boats.md#chairs-at-the-foot-of-the-planted-stair) adds the loose chairs and cuts the oval landing. Check the finials, cuff and paving contrast independently. | In progress |
| Q03 | The sculpture at the apex of the bridge is wrong. | [M45 double lip](research/bridge-survey/cartouche/rim.md) and [M54 pendant](research/reviews/M54-canopy.md#bridge-and-shop). The surrounding figures and smaller scrolls still need reconstruction against both banks. | In progress |
| Q04 | Street level looks artificial. | [M73](research/reviews/M73.md#southwest-quay) adds the measured curb and mooring pin, softens the apron and resolves bright pavement flecks. Continue the wear, coping seam and pin shadow study. | In progress |
| Q05 | The distant horse on a high pylon looks obviously fake. | [Northwest Sciences study](research/reviews/M59-sciences.md) still needs wing, hoof, underside and facial work. [Southwest foreleg edit](research/bridge-survey/southwest/knee.md). Check the actual group, attitude, proportions and silhouette at native resolution and against detail records. | Open |
| Q06 | A whole vessel is missing across the river. | [M72](research/bridge-survey/april-hull.md) finds a conflict with bare water in May. Keep the April geometry as a dated study. [M68](research/bridge-survey/invalides.md) separates the April cargo near the landing from two distant silhouettes in PC26. Verify mooring, length and occlusion by date. | In progress |
| Q07 | The lined signboard needs writing. What did it say? | Inspect around x8040 y4100–4800 and alternate exposures. Distinguish a verified inscription from an inferred function. | Open |

## Invalides · [A73764X](public/photos/full/A73764X.jpg)

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| I01 | Some boats are missing. | M47 adds two likely [fountain pontoons](research/bridge-survey/fountains/evidence.md) from 750 and A73764X. Check the separate workboat in 751 and remaining moorings. | In progress |
| I02 | Boat sizes look unrealistic. | The [PC26 survey](research/bridge-survey/poiret-pc26.md) constrains one stair width. Match waterlines, beam, deck heights and relative lengths to bridge dimensions and bank features. | In progress |
| I03 | Fine details including something hanging off a boat are missing. | [M66](research/atlas/boats.md#délices-the-red-boat-in-the-two-may-views) reconstructs the gangway nets, planter waves, five ports and cabin paint. [M67](research/atlas/boats.md#délices-the-red-boat-in-the-two-may-views) fits the lower ends of the dividers. [M70](research/reviews/M70.md#délices) adds the near-side hook shape and a slack guard based on A73765X. [M71](research/reviews/M71.md#délices) tests the visible slats from the two shorelines. Resolve the pale diagonal, moorings and quay height separately. | In progress |
| F01 | Trees look conspicuously artificial. [M62](research/foliage/upperSprays.md) breaks up the band. The river tree is now a little dark. [M61](research/reviews/M61-acropole.md) separates two terminal fans. A broad flat band and the thin shoulder at Primavera remain. [M60](research/reviews/M60-doors-and-trees.md) still shows broad compressed branches and a garden gap. The M59 follow-up calls for a fundamental improvement to whole trees even after their movement is corrected. [M59 walking review](research/reviews/M59-sciences.md) covers the low forks and remaining cutout leaves. Foliage is a major realism blocker across Invalides, Primavera and both Pomone views. Push the whole tree further, including close branches and the skyline. [M52 results](research/reviews/M52-trees.md) and [M53 under the crown](research/reviews/M53-shoots.md). [M54](research/reviews/M54-canopy.md) still shows stiff junctions, flat middle-distance sprays and excessive density on the right of the river group. [M55](research/reviews/M55-growth.md) improves lower limbs and the clipped trees. The repeated seams, upper silhouette at Primavera, river opening and Britain corner remain open. [M56](research/reviews/M56-forecourt.md) adds two photographed plantings and addresses the worst upper outline errors. The first fan at Primavera, individual blooms, missing seating and right edge above the Seine remained visible gaps. [M57](research/reviews/M57-aisle.md) recovers the foreground groups and improves the upper fork. [M58](research/reviews/M58-crowns.md) splits the second wedge over the eave and rebuilds the shaded forks and lower trim. The west-facing diagonal, distant British brightness and excess contrast at Pomone remain visible. | Research current real-time techniques. Compare crown silhouette, sky gaps, branching, leaf groups, light through leaves, material and wind against all four plates. Inspect in motion for shimmer and measure GPU cost. | In progress |
| F02 | Moving closer to or away from trees makes them appear to move wildly. A slow fade still visibly changes the tree. | [M64](research/foliage/approach.md) holds the near twigs and canopy in place across all 48 sweeps. [M72](research/reviews/M72.md#motion-and-replay) checks the path against the chairs and filters fine leaf cutouts. Check the quay silhouette and full motion. [M62](research/foliage/sky-response.md) caught movement contrast missed by a return check. [M60 controlled walk](research/reviews/M60-doors-and-trees.md) shows zero visible displacement over 2 cm. Reproduce with wind stopped. Separate real parallax, movement of the vertices, and changing coverage in both directions at every detail transition. Then verify normal wind and mirror views. | In progress |

## [Primavera](public/photos/full/A47102S.jpg), Pomone [front](public/photos/full/A47152S.jpg) and [garden](public/photos/full/A45587S.jpg)

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| P01 | Primavera is too geometric. A subtle curve at the top is missing. | Fit the upper contour and its tangent against the scan, distinguish lens effects from roof shape. | In progress |
| P02 | Primavera stone and other surfaces look too perfect and fake. | Review M01 and F01 here. Inspect surface scale and light falloff in the original and from walking height. | Open |
| P03 | Pomone front stairs have the wrong pattern. | [M65](research/reviews/M65-pomone.md#entrance-stair) rebuilt all nine risers. The [M69 octagonal cases](research/reviews/M69-cases.md) had level feet. [M70](research/reviews/M70.md) fits sloping shoulders and raises the dark base around both corners. [M71](research/reviews/M71.md#western-paint) extends the lit diagonal support. [M72](research/reviews/M72.md#stair) fits the taper and opens the nine steps. Resolve the western toe and left-end cut. [M73](research/reviews/M73.md#entering-pomone) removes the buried stair shadow casters. Check daylight from both sides and continue the left return study. | In progress |
| P04 | The broad divisions of the Pomone front are plausible but the semicircles inside are completely wrong. The glass mosaic needs a fresh start. | Trace the actual interior repeats, intersections, borders and terminations from rectified close crops. Check against independent bays. | In progress |
| P08 | The missing hierarchy of shapes inside the glazing is the main realism issue after M40. | [M68](research/reviews/M68-glass.md) corrects the lower east pocket. The upper hook remains a weak match. [M64 stepped return](research/pomone-return.md). [M46 scallops](research/reviews/M46-nested.md). [M45 upper folds](research/reviews/M45-folds.md). Check the empty areas between ridges and the broad right crescent. Check relative scale and the fine outlines inside the two word bands at the lens and in motion. | In progress |
| P05 | The original glass catches light beautifully. The user reviewed M40 and found the glass improved but still far from realistic. | Compare underfilled areas, fluting, local reflection, frame shadow, transmitted light and letter contrast separately. Check highlights through a slow oblique walk and at the distant lens. | In progress |
| P06 | On the long building in the garden, the pattern should interlock in spirals. The model has circles. | [M71](research/reviews/M71.md#gallery) seats the paired scrolls on both faces, weaves the tie behind the raised leaves and models the shafts and drops. [M74](research/reviews/M74.md#gallery) refits the seven carved clusters, enclosed backing and grille. Check fine flower detail, surface finish, cases and the short end against A47099. | In progress |
| P09 | Pomone outer walls have sparse raised gold lines. The original looks painted and covers much more of the exterior. | [Wall evidence](research/atlas/pomone.md#outer-wall-decoration). [M64](research/pomone-walls.md) replaces the rods with surface decoration across the wall faces. [M65](research/reviews/M65-pomone.md) adds the high window band and beaded cornice and steps in the wings. [M66](research/reviews/M66.md) adjusts the painted field, fits the outer bevel separately and tests seven traced paths. [M67](research/reviews/M67-wall.md) wraps the stroke across all three west faces and isolates the four eastern dots. [M68](research/reviews/M68.md) redraws the two fields below the windows and removes residual metallic shading. [M69](research/reviews/M69.md) refits the three setbacks, corrects the shared drawing below the sills and measures stroke width separately. [M70](research/reviews/M70.md) separates west and east stroke weights with the same pigment mask. [M71](research/reviews/M71.md#western-paint) replaces the western repeats with a traced fan and separate descending marks on the adjacent face. [M72](research/reviews/M72.md#local-agreement) adds lighter oblique marks within the irregular painted borders. The four jambs continue below the sills and the upper western bevel carries three pale dots and a weaker fourth. Resolve the return shadow, broader decoration and rear coverage. [M73](research/reviews/M73.md#wall-fields) gives the western salon and eastern hatch separate flat drawings. [M74](research/reviews/M74.md#paint) traces the low fan and outer trail in both photographs. Fine seams and pale marks remain uncertain. | In progress |
| P07 | Foliage looks wrong at Primavera, at the Pomone entrance and in the garden. | Each view needs its own F01 check. Improving the close tree at one angle alone cannot close this. | In progress |

## Britain · [front](public/photos/full/A45534.jpg) and [return](public/photos/full/A45536.jpg)

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| B01 | Street lamp looks extremely simple. | Inspect the foot, shaft section, arms, attachments, caps, glazing and pendants at full resolution. | In progress |
| B07 | The two lights beside Britain hang at unnaturally different heights. Fitting their projected positions may have distorted the object. | [M50](research/atlas/britain.md#street-lamp--m50) uses identical level fittings in depth. Checked broadside, on foot and against A45534. Verify the shaft shadow and lips next. | In progress |
| B08 | The floor inside Britain flickers heavily as the camera moves. | [M51 cuts and measurements](research/reviews/M51-entrance.md#b08--floor-flicker). The dark finish, fifth tread and foundations shared the same depth. Check the street, doorway, interior, reverse and oblique motion with `npm run test:britain-floor`. | Fixed in model, local test passed |
| B02 | The entrance is broadly credible but lacks the fine detail of the original arch. | Check reveals, edges, joints, grilles, borders and hardware from both sides. | Open |
| B03 | The blue and brown circular details read as arbitrary shapes. | Identify what each roundel depicted from archival close views or makers’ records. Check individual designs at walking distance. | Open |
| B04 | The open doorway looks empty. | Reconstruct what was visible beyond the threshold from the entrance sight line. Verify furnishings against interior photos or a plan. | Open |
| B05 | The side standards have unconvincing patterns at close range. | Identify each device, edges, proportions, reverse and attachment in both photos. Wind alone cannot fix this. | In progress |
| B06 | Foliage and stone still read as artificial. | Check F01 and M01 separately on the clipped specimens, avenue trees, light façade and shaded recesses. | Open |

## [L’Acropole](public/photos/full/A47195.jpg)

| ID | What the user saw | Evidence or check needed | State |
| --- | --- | --- | --- |
| A01 | The carved stone above the storefront is wrong here too. Why is it different from the others? | M63 shares the same carving and finish across the rows. [M64](research/west-coping.md) restores clearance over Siégel. Check the paired rear jambs. [M62](research/acropole-relief.md) checks G01 on A47195 and A47154. Check lower scrolls and end cuts at both piers. | In progress |
| A02 | The stone cuts around the frame lack detail. | Trace the head, rebates, jambs, sill and end profile separately at full 1520 × 2048. | Open |
| A03 | Fascia lettering still looks wrong at close range. Precise typeface is essential. | [M61 cut lettering](research/acropole.md#cut-metal-above-the-doors) improves the outline. Compare each character silhouette including terminals, width, counter, spacing, slope and baseline. Check the flat-topped A and punctuation against the source. | In progress |
| A04 | Painted panels above doors are pixelated. | [M61](research/acropole-panels.md) rectifies the six paintings. Inspect the veiled left panel and source resolution. Recover outlines, paint and colour detail at walking distance. Check for fixed glare and compression. | In progress |
| A05 | Stylized wire lettering appears inside the shop. Both leaves must **clearly read L’ACROPOLE** on or immediately behind the door glass, including the final E. | [M60 physical lettering and sight lines](research/acropole.md#door-lettering-w11) pass. [M61](research/acropole.md#reading-the-shop-from-the-pavement) restores the right cheek and separates the last L and E from the rail at street scale. [M62](research/acropole.md#how-much-of-each-wire-survives-the-room-behind-it) recovers the left initial and R from the approach. Right initial still dark across the street. [M54 rails](research/acropole.md#acropole-door-scrolls) are mounted 9 mm outside the glass. Compare the upper light and reflections from either side before deciding depth. [M55 upper panes](research/reviews/M55-growth.md#glass-and-submission-cost) still read dark. | In progress |
| A06 | The shop interior needs fully realized objects. | The October vessel shoulder now has a [fitted profile](research/acropole.md#lacropole--returns-and-the-right-rear-display). Build an inventory of visible contents, supports and scale, separate from the cases. | In progress |
| A07 | The window cabinets and their contents need close-up detail and beauty. | Resolve silhouettes, materials, bases, spacing, contact and visibility of objects through the three cases. | Open |

## Walk experiments and fresh finishes

The [current plan](PLAN.md) incorporates the user’s experiments on 5d6569a. Test each against M49. Keep experimental observations distinct from measurements reproduced in this repository.

| ID | Feedback | Check | State |
| --- | --- | --- | --- |
| W01 | Avoid teal, mirror-like water. Explore a more turbid olive-brown Seine with broken highlights. | Separate sediment tint from short waves, test intermediate and doubled slope and inspect under-bridge darkness, moving glints and distant aliasing. | In progress |
| W02 | Make scale and walking pace convincing. | Retain 1.45 m/s, test acceleration and braking, optional restrained head motion, reduced motion, fast speed and eye height independently. Preserve archive poses. | In progress |
| W03 | The exhibition buildings should look fairly new. Keep weathering light. | Start with subtle fresh finish variation and crisp edges at Britain. Reject conspicuous ageing, blanket grime or manufactured-looking drip patterns. Verify the shops separately. | Open |
| W04 | Evaluate photographic response across all ten pairs. | Compare Neutral at matched midtones, measure contrast and clipping, then test a separate very faint glare treatment. Keep the walk sharp. | Open |
| W06 | Directional indirect light needs a Britain pilot. | Compare coloured Cycles bounce with the current field on soffits, reveal and drum recesses. Report bake and runtime costs. | Open |
| W07 | Scanned finishes need to hold up from centimetres to street width. | Use CC0 PBR sets and mipmapped KTX2. Inspect Britain, the balustrade and gravel at 30 cm, 5 m and 10 m. | Open |
| W05 | Lush foliage and credible moving cloth remain priorities. | Carry F01, G06 and H15 together through the summer wind and lighting checks. | In progress |

Sound is out of scope for this pass. No visitors or focus blur. A future optical study would need to distinguish the glazing, the transmitted display and the reflected scene.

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
| H09 | Shadows jump while walking backward from DELZA. Reflections in the glass jitter. | [M67](research/reviews/M67.md#lina-mouton) fixes a lamp shadow that varied with arrival order. Recheck the original backward route, pure turns, small lateral steps and camera departures. Retain motion probes. |
| H10 | Walking has jitter and dropped frames. | [M47](research/reviews/M48-walk.md) still missed the diagonal, avenue, crossing and river cadence gates. M48 reduces unnecessary reflection work. [M49](research/reviews/M49-orbs.md) isolates the orb brightness transition. [M67](research/reviews/M67.md#lina-mouton) replaces a 30–32 ms window capture on the reverse walk. Keep the cold approach and frame completion times separate. |
| H11 | Prioritize a stunning result and prove it runs smoothly on the actual M5. Broad compatibility, phones and old laptops are outside the performance target. | Test the real Metal adapter at fixed quality, include sustained turns and a visible browser check. Compare fine detail against native rendering. Distinguish display, frame starts, GPU work and completion. |
| H15 | Foliage looks stiff and sparse. Paris in summer should feel lush, with occasional light breezes. | Recheck species, canopy volume, motion, contact and self-shadow. Keep simulated people out for now. |
| H12 | The hand-built statue was an obvious facsimile. | Check separate native silhouettes, landmarks, unseen angles and material, including poor scores. |
| H13 | Most of the ten comparisons still lack detail and convincing realism. | All ten remain open. Require photographic and aesthetic critique in three rounds and keep the human comparison grid separate from analysis tools. |
| H14 | New references belong in a future comparison set. | Keep accession, full resolution where available, rights, related camera and intended measurement. Separate later controls and unregistered views from graded cameras. |

## Lessons

- A frontal match alone cannot reveal an intersection behind a frame. Pair a close oblique with a plan section for glazing and door repairs.
- A contour can belong to a paint boundary, an inlay or a cast edge. Check repeated motifs, parallax and cast shadows before adding depth.
- Keep the original reported symptom even when the proposed cause changes. A plausible render and a passing geometric test answer different questions.
