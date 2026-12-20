# Reconstruction log

## Pont Alexandre III · review of 01073e0

The street was convincing at thumbnail size. Approaching the glass exposed several failures.

- The reliefs were coloured photographs on planes. Surface shading was already in the colour, so the shadows could never follow the sun.
- A display image filled a four-metre opening regardless of the size of its contents. Walking sideways moved the entire contents together. Hats looked enormous.
- The arches had dark applied tiles and a blank face. The plaster read as mottled blocks. Lettering was stretched across uniform signboards.
- Frame rate and a working camera cannot certify visual quality. Check object dimensions in metres, inspect oblique views and reverse the sun for the same camera before judging the result.

### Next study

Revisit Léon’s street, corner and glazing photographs. Build the details as geometry, keep interpretive choices separate from documented ones and record what survives close inspection here. Preserve the walk, photo comparison and shareable viewpoints.

### Three repeatable comparisons

Scope narrowed to one fully furnished window plus two connected architectural views. A47195 is the face of L’Acropole. A45530 shows Delza from the outer walkway. A47154 shows Lina Mouton from the roadway. Replaced the small archive copies of those CC0 plates with higher resolution versions from the same Commons records.

A73764X and A47104S show the spans from the river. There are pairs of bays between major piers, and the curved crown rises well above the clear opening. The first model placed a tall pier between every pair of individual windows and treated the portal as a separate box. A joint perspective fit using the guide’s 5.5 m gallery width suggests roughly 5 m to the spring and 11–12 m between major piers. The nominal 11 m pylon height in the guide and the apparent heights in the images differ. The central and outer spans need separate treatment.

Use the whole scan, including its margins, to judge framing. A level, shifted lens gives nearly parallel verticals. Tilting a wide game camera up to centre the shop did not reproduce them. These are estimated poses in the model. No original lens, tripod position or exact shop addresses are known.

### First matched render

The double views exposed foreshortening mistakes a street screenshot concealed. The Delza opening occupies just over half the 5.5 m end, and its two piers are fluted across the returns. The underside shows three lanes of alternating ornamental and plain coffers. The lettering in A47195 shows a gap between the L and the angular A, with no clearly visible apostrophe. Preserve the gap on the physical sign. A47154 shows SIEGEL and the vertical fragment ECKER FILS alongside LINA MOUTON. A45530 also shows GIMEL across the road.

The [Musée des Arts Décoratifs register](https://dr.madparis.fr/les-boutiques-du-pont-alexandre-iii) identifies Acropole as shop 23, Siegel as 26 and Boucher et Delorme as responsible for the staff work. The surfaces should read as fine cast plaster. Brown weathered blockwork was a poor fit.

### Lettering and a second look at the glass

I initially misread the mark in A45530. Simon identified DELZA. Enlarging the disc revealed the very fine lines joining the heavy strokes. Replacing the text string alone would still have given the wrong silhouette. I traced the five dark contours and ten finer paths in `src/lettering.ts`. The model now has bevelled solids, edging, round wires and terminals. A second inspection from below exposed missing lower clips and an opaque panel behind the disc. I rebuilt the hangers, clips, rail and upper glazing. The paths are my interpretation of the scan. The alloy, depth and rear construction are unknown.

The Acropole opening now has angled glass faces, projecting plinths, shelves, small vessels and figures. Only the painted upper panes use the photograph as surface colour. I removed the overscale hat displays and the old illustrated window backgrounds. The Acropole panel and coffer ornament are modelled reliefs. Reversing the sun in development changed the highlights along the relief, the shadows across the sign and the reflected brightness of the glass. The recurring carvings are simplified and too uniform. The dark interiors and distant roofline still differ visibly from the plates.

### Registration and review

`npm run compare` records all three full-frame pairs. The seven selected landmarks per plate give RMS errors of 0.62% for A47195, 1.32% for A45530 and 1.04% for A47154, relative to scan width. These are fit residuals. They say nothing about the accuracy of a letter or ornament between anchors. Check those close up, then move sideways to inspect their depth. Recheck the foreground curb and the visibility of the bridge pylon in A47154 before refining distant decoration.

The mobile walking pad could obscure a comparison even after being hidden. The touch test now checks both stacking order and pad visibility. New geometry tests check depth and finite normals. See [bridge notes](research/bridge.md) for the evidence, assumptions and review cameras.

### Caption clipping on phones

A 390 × 844 capture at 3× pixel density showed the opaque header covering the first caption and part of A47195. The two image boxes were still equal. The comparison now reserves the actual header height and lets long captions extend outwards in landscape. Cycled through all three plates at eight viewport sizes from 320 × 568 to 1440 × 900. All 24 layouts passed after the fix. The desktop and touch browser suites now exercise **Next photo** through all three views and check the edges against the header, both captions and the walking button.

For rechecking movement, copy the comparison link, reopen it, choose **Walk from here** and copy the new link. The first two ground coordinates must be identical. Moving forward must change them. This passed locally for each scene using both keyboard and emulated touch.

### Close comparisons from the locked cameras

The full photographs hid errors in the sign geometry. I added `npm run compare -- --details` to project a smaller rectangle of each shifted plate directly onto the render target. Both sides use the same rectangle. The procedure leaves the camera position, direction and focal length alone. The three sign crops and one plaster detail are saved beside the complete pairs.

The DELZA disc was about 18 px left and 15 px high on the 1180 px reference. Moving the camera to favour the disc made the piers worse. Recessing the glass and lowering the mount brought the disc centre within about 3 px. This depth is one plausible fit. Recessing the glass also exposed an intersection with the building core and an obstructed L on Lina Mouton. I corrected the inner returns and thinned the Lina Mouton strokes. Narrowing the ribs and building raised areas behind them reduced the tubular appearance of the Acropole plaster. The central motif and the shapes inside each scroll are still approximate.

The updated seven-point RMS figures are 0.61% (A47195), 1.08% (A45530) and 0.95% (A47154). The most visible remaining errors are the pier silhouettes in the distance, incomplete reflections in the near glass, missing smaller display objects and the simplified relief. The photographs do not resolve every line or supply the dimensions of the sign fittings.

### DELZA · suspended ornament

Simon pointed out the repeated coil and cylindrical ends. Under enlargement of [Léon’s A45530](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b3379ef9), the long ridges run along the two curves. Only a short section around the bottom gathers into a cluster. The ends splay and finish in rounded, divided tips. The previous rods extended about 15 cm too far at the model scale.

I measured each side separately. The loops and ends share one indexed mesh with a varying section and a fine directional surface texture. The rings, fastenings and unevenly spaced lower scallops are separate solids. Widening the opening to an estimated 3.18 m let the ends clear the fluted returns. The photograph shows two pairs of sinuous lines on each jamb. I treated the ornament as gilt pleats. The source cannot settle its material, strand count, reverse side or exact knot construction.

The dark offset repeat behind the folds moves with the eye in the model. A small planar reflection on the upper glass captures the adjacent hardware. A probe from the window centre missed it entirely. The pass runs only with this pane in view and reuses its image for a stationary eye. The colours of the reflected architecture still differ from the photograph.

I compared the matched view, a close frontal view, two oblique views and reversed sunlight. The new test projects the ornament mesh at eight places on the full 2560 × 1900 plate and measures both flared ends. A cylinder fails even if it reaches the correct height. The close comparison also caught zero-width scallops during development. The lower rail, shadows, surface finish and fine knots remain estimates.

Run `npm run compare -- --details` for the separate ornament crop. The DELZA route in `npm run bench` checks the actual start and movement via shared camera coordinates. Static plate comparisons no longer redraw for water animation. Hosted browser tests request reduced motion, and the local and public browser runs also test standard motion.

### DELZA · door, bow window and framing

I used the uncropped 2560 × 1900 A45530 for the measured points. The original is checked in under research for repeatable comparisons. Only the smaller copy is deployed. The camera stayed fixed. The new full-shop and lower-window crops cover (631, 965, 932, 795) and (855, 1331, 492, 405) on that plate, in left, top, width, height order.

The lower band has ten scallops. The first ones are narrow, then two are especially wide. I fitted the seams and made the upper glass, shelf, stone, piping and pendants follow the same changing depth. The door has four inward-turning scrolls down each side and a projecting diagonal pull. The card is visible but the writing is unreadable. I left the card blank and the interior sparse. The depth near the door, stone identity, exact folds, wire sections, colours and reflected street remain uncertain. I used [ambientCG Marble 006](https://ambientcg.com/view?id=Marble006) for the pale veins.

The first render obscured the banded rail with a new beam. Recessing it revealed the bottom edge of the disc again. I adjusted the physical lettering, rim, folds, paired waves and returns. A more grazing sun in the plate view brings light to the paving and right jamb. The window probe must include the height of the deck. An early version reflected the street from just above the pavement. Downward rays now meet the ground continuously and the surface normals turn around the bow.

With the fixed camera the new 32 samples of the pull, scrolls and seams are within 3.48 px at the measured features. These are fit checks against the same image used to place the geometry. They cannot establish its depth or the identity of the finishes. The plate still has more varied highlights, especially at the lower edge of the sign, and different objects reflected in the glass. The exact construction inside the gathers cannot be established at this resolution.

Local verification passed on the M5. I checked the plate, the separate crops, front and oblique walk views and reversed sunlight. All ten tests and both desktop and emulated touch runs passed with standard and reduced motion. The 1440 × 900 Chrome benchmark travelled 11.67 m toward DELZA at 60.01 fps with 18.4 ms at the 95th percentile. The other three routes averaged 59.95–60.00 fps. These are short local measurements.

### DELZA · lighting at walking distance

A45530 puts the front in shade with the right return in sun. The old broad fill made the recesses under the cornice, the folded ends and both sides of the door look equally exposed. The street shadow map also covered about 22 mm per texel up close. Several wires fit inside a single texel.

I kept the fitted camera and the physical letters. I separated direct sun from the visibility of sky and pavement, using the model itself to sample the two hemispheres. The small sun map now covers 8 m at 3.9 mm per texel. The gilding sees the street and the bent glass varies with the eye. I compared the full shop, window, folds and lettering, then reversed the sun in the development build. The first version of the new tessellation treated some custom cylinders as unit primitives, which enlarged some fittings. That mistake now has a regression test. Another test reprojects the same areas of both panes after a sideways step.

The direct shadows, changing highlights and shaded reveals are clearer. The scene beyond the window is incomplete. Reflections, exact finishes and the balance of sky and ground light remain interpretations. The A45530 comparison uses the estimated historical lighting direction. The walking view keeps the warmer sun. I added no extra stock, signage or simulated film defects to obscure these differences.

The renderer now has a checked-in 443,338-byte visibility field for 221,653 vertices across 76 opaque batches. A check on the input geometry and file length runs before deployment. This is local, static visibility. Moving figures would need their own lighting and shadow treatment.

### DELZA · cost of a moving view

The first instrumented run with local lighting drew a median 6.93 million triangles per frame including secondary cameras. The main scene was only part of the cost. I split repeated objects into spatial groups, gave reflections separate indices for the relief and small lamps, and selected main-view detail using projected error. Keeping the lens shift and focal length in this decision matters when inspecting a small crop of the plate. The median is now about 3.55 million triangles, a 49% reduction. This is a comparison within the lighting iteration.

Four short local production runs on the M5, Chrome 1440 × 900 at DPR 1, averaged 59.99–60.02 fps. The p95 draw interval was 17.2–17.6 ms. On the first run the median CPU submission was 1.5 ms and the median GPU measurements were 1.93 ms for the windows, 0.88 ms for the river, 5.49 ms for the main view and 4.86 ms for contact shading. Median GPU pass sums across the four runs ranged from 10.86 to 13.10 ms. The p95 sums reached 22.15 ms. Timers varied enough that a triangle reduction alone cannot establish a proportional GPU speedup.

All 17 unit checks passed, plus desktop and emulated touch with standard and reduced motion. The sideways test travelled 1.67 m. The four-route uninstrumented local benchmark measured 60.03 fps on the 11.67 m approach. The [engine guide](ENGINE.md) records the test commands, limitations, rendering research and a staged plan for scaling beyond this resident world.

### Late June light over the bridge

The walking study uses 18 June 1925, the date of A45530. Simon asked for light before golden hour, so I moved the test from 15:30 to 18:30 Paris summer time. The sun crosses from southwest to west-northwest. The resulting light grazes the upper facades and leaves the DELZA front in shade. The sky and solar light share the same direction, using the true bearing of the bridge. The archive has separate lighting for the June and October exposures.

The old sky included a second, fixed source of glare. I registered the new sky against the brightest sample in the source HDR image and moved the surrounding cloud layer in projection. The motion loops slowly and is disabled on the plate. The height of the cloud layer, visibility and weather are interpretations. The distant air loses contrast with distance and height above the river changes the amount of haze. The first integration applied the atmosphere twice to cloned DELZA finishes. Capturing their original shader before binding the air pass fixed the shader error.

### Ground, reflections and movement

The first trial replaced the oversized paver image with two continuous scans. Close inspection caught vertical streaking on the curb and aggregate set below the triangles of the road. I now project the grain around the profile and interpolate the rendered triangles at each chip, including the nonuniform vertex spacing at the gutter. A ray test checks this independently. The street centre is about 36 mm higher than the channel. The footway has a separate surface, with a bevel and rounded front on each of 280 curb stones. The camber, wear, chips and curb lengths are plausible interpretations. The archive does not resolve those measurements.

The first trial looked too clean. I introduced small changes of polish and weathering, then reduced the broad stains after reviewing both approaches. The river shares the sky's direction of light and responds to it through ripples. When the eye stays still, cached secondary views and the ambient probe do not track every small change in cloud position. The sky is an animated photographic layer, with no evolving storm system or moving cloud shadows.

I inspected the three historical pairs, the DELZA crops, the threshold, the road in both directions and the westward arch. The 22 unit tests, desktop and emulated touch with both motion settings, sideways reflection test and timed weather test passed locally. Over 3.4 seconds the mean absolute green-channel difference in the sky was about 2 on a 0–255 scale with zero on the road. The motion-reduced view and A45530 stayed pixel identical. The M5 production approach at 1440 × 900 averaged 60.03 fps with a 17.2 ms p95 draw interval. The median of the GPU pass sums was 15.24 ms and the p95 triangle count was 3.88 million. Reflections use the lower density ground and omit individual chips.

### Bridge survey · source selection

All three existing cameras face shops. I reviewed the broader collection by physical sightline. A47105S repeats A47104S and A47103S repeats A47102S as stereo companions. I kept the original catalogue records and selected one eye per pair for detailed work. The April Rol negatives add an oblique view under the western span and a south approach above the inaugural crowd. Six newly local Albert-Kahn views show Britain from two angles, the relationship with Italy, Japan with Belgium behind it, Belgium's facade and the garden behind Pomone.

Saved 16 full Commons originals including the three shops. The largest is 8470 × 6167. A47195 tops out at 1520 × 2048 in this source. No enlargement. The museum download page requests sign-in. The 58 MB of originals are available separately from the archive thumbnails. Cross-checking credits also caught the date of Lina Mouton in our notes. Its museum record gives 5 October, a week before L’Acropole.

### Ten stations and the bridge approaches

Milestone 1 went live at c8d00e655aa4. The version in the shared URL agreed with the deployment. I opened all 16 scan links via the public archive and verified the returned JPEGs byte for byte.

Seven new camera estimates now join the three shops. The [survey](research/survey.md) keeps the weaker observations and failed fits visible. The south approach on Rol 100313 is still too ambiguous. I kept the image as evidence. I used the two views each of Pomone and Britain to check depth, and the side view of Primavera to constrain its roof. The physical letters are studies of the visible text. Relative tones are more useful than sampling the autochromes for absolute colour.

My first Rol 100132 render showed a tree and solid paving across the opening where the image shows the railway at a lower level. I cut back the quay, revised the arch to the AFGC span and rise, and added the recessed masonry openings, suspended ironwork and lamps. The first Primavera view revealed a speculative flower bed across the foreground. I removed it. These are silhouette studies. Detail and surface quality are still well short of the photographs.

The 105 projected points across ten plates give camera RMS errors of 0.28–1.15% of image width. Desktop and touch passed the full walk, archive and marker checks. All 80 screen size and plate combinations passed. The first performance run exceeded 4 million triangles at p95. I shared instance data with a simpler sphere for the small reflection targets. The repeat run reached 60.05 fps on this M5 with 3.95 million triangles at p95 and a 13.2 ms median GPU pass sum.

### Backwards from DELZA

I added [the project tracker](TRACKER.md) for handoffs and release checks. We found two lighting transitions. Recentring the directional shadow every 12 m moved its texels across stationary stone. Leaving the street also switched off both contact shading and highlight compression. Replaying a 0.6 mm crossing near z = 6 m changed 2.87% of the image by more than ten RGB levels. The initial stabilized pass reduced this to 0.17%. A separate change in elevation at the deck edge needs to be kept out of lighting measurements.

### Reading the stone at full resolution

The first pass looked plausible from a distance but failed on the actual image. One return hid a cut. Another version opened the grooves on the wrong side of each bend. Independent reviews of the native A45530 crop identified the vertical breaks between channels and the changing width of the two bright edges. I rebuilt each jamb as one section with a round, a moving V cut and a straight triangular ridge. The camera test now samples 20 extrema and checks visibility from the lens with 400 rays. I reduced the sheen on the straight edge after checking under reversed sun. The finish, depth and slight drift in the verticals remain estimates. See [the crop notes](research/bridge.md). Run `npm run compare -- --details` for both sides and `npm run survey` for a sheet of all ten pairs.

The second milestone passed the live interaction tests but missed the M5 GPU pass target on repeat at 17.50 ms despite 60 fps. I removed unused alpha from the HDR colour buffer, kept four samples and factored out the zero terms in the inverse projection. The first repeat recorded 13.49 ms across passes and 4.21 ms for the resolve and contact shading. The profiler now measures from the actual key events. An extra idle frame before keydown could have no mirror samples.

For walking, shadows move by whole texels in the sun's frame. The edge fades before the next refresh. A separate aerial map resolution still changes at 16 m. Keeping a consistent render target while walking and smoothing elevation at the abutment reduced changed pixels there to 0.40% for a 0.6 mm crossing. At DELZA the z = 6 m test at x = 18 m measured 0.13%. The same browser walked backwards out of A45530 past z = 18 m. These tests cover discrete boundaries, not every possible route.

### Stone and shadow release

[3d7b7435c96f](https://github.com/simonlast/paris-exposition/commit/3d7b7435c96f) passed Pages, desktop, emulated touch, orbs, reflections, the nine shadow crossings and two backwards walks on the public build. The 11 m approach drew 60.04 fps at 17.6 ms p95 on the M5. The median GPU pass sum was 18.59 ms, with 8.97 ms for the scene and 6.15 ms for contact including multisample resolve. This exceeds our ceilings, despite passing locally. Frame intervals and WebGL timer results describe different things. Keep both.

### Testing the south opening and Pomone garden

The width of the smaller southern opening was wrong. Two projections from different positions agree on a clear opening near 8.6 m. The six bays still fit when the last four become a little narrower. Removed an unsupported sheet of glass between the return flutes. The [portal study](research/portal-study.md) separates the width checks from the errors in position.

Pomone's rear view was missing the stair and gallery. The garden now shares its five treads with a continuous walk surface. We checked ascent, descent and the raised edges. A second agent compared ten corners and vessel endpoints from the built meshes with A45587S. The neighbouring building still occludes too much of A47096S to call it a registered view.

### What the independent DELZA review caught

Passing the projection and visibility tests did not make the broad faces read correctly. The left pair of faces differed by 2 brightness levels in the render and 25 in the plate. We tested the sky contribution on each facet using the actual blurred environment around the sun, preserving the shadow and daylight visibility calculations. The new left pair differs by 27. On the inner right it is 29 against 26. On the outer right it is 55 against 76. We kept that last miss visible, since exposure and indirect illumination are uncertain. A second reviewer checked both jambs, the walk and the obliques. The crop test now compares relative contrast in three bands down each pair. A single average could hide a flat section.

### Where the quay interpretation failed

I had read the long lines in the foreground of Rol 100132 as a railway. Checking the full negative disproved the model. One of the two tracks ran into solid masonry. Two independent reviewers and I saw tightly grouped lengths of stock and overlapping boards, with no clear paired rails continuing through the passage. Removed both tracks, the sleepers and the railway attribution. The lowered quay and rusticated opening are visible. The stored material and the exact extent of the passage are uncertain.

The same review found that the near pylon obscured the shop arch. Replacing the symmetric positions with the four skewed footprint centres and rechecking both bridge cameras cleared the opening. The right pier remains partly hidden. Corrected the marker occlusion and walk boundaries together, checked old camera locations and seated the plinths 4 cm into the paving without moving their tops.

### The river and the frame budget

A reflected camera has to invert the shifted principal point as well as pitch. The oblique clip plane now excludes submerged masonry. A filtered slope texture supplies three scales of ripples, with depth setting the distortion and lens focal length setting the blur. A reviewer found a line where wind strength followed the projected sun shadow. Separated shelter from lighting. The mirror updates at rest twice a second for drifting clouds. The frozen plate and reduced-motion checks compare whole frames. The actual surface stays planar, bridge shadows use envelopes and the long view still shows more horizontal ripple contrast than the scan.

The first combined build drew 60 fps but ran above the GPU pass budgets. I grouped the scroll and coffer batches spatially, avoiding roughly 250,000 hidden triangles in one passage frame. A single multisample colour and depth target now serves every camera. The screen pass schedules all twelve golden-angle depth reads independently. An eight-sample trial was not needed. The complete local suite measured 60.03 fps on the walk and 60.00 fps over water. Median pass sums were 14.99 and 15.81 ms. Subsequent checks tightened walking clearance and removed the two unsupported tracks.

The stair review found a sawtooth shadow from an unsupported projecting nosing. Removing that lip kept the five photographed upper edges and reduced the spread in brightness on the risers from 19 to 7 levels. The final ten-point garden RMS is 22.2 px at 2560 px wide. Run `npm run qa` to repeat the full sequence locally, then `npm run qa -- --live` after Pages publishes HEAD.

Final clean local pass after the quay and clearance corrections completed all 44 tests and both browser routes. The walk and flight drew 60.04 and 60.02 fps with 17.5 ms p95 intervals. GPU pass medians summed per frame were 14.23 and 15.72 ms respectively. The replay command now rejects blocked walking positions, unknown plate IDs and any unexpected change of camera during restoration. Old matched links still use the latest plate calibration.

### Public release and timing control

[818f22d2b885](https://github.com/simonlast/paris-exposition/actions/runs/50589922583) passed Pages. The versioned link served the expected build while the bare URL at one edge still served the previous page. All sixteen originals and their previews matched local bytes. Both the new bundle and the eleven older assets remained available. The ten public comparison pairs and contact sheet matched the local captures byte for byte. Eight viewport sizes passed for every plate. Opening each photo from the archive and walking away worked on desktop and emulated touch. A separate Pomone walk logged 217 camera heights, rising from 1.72 m to 2.354 m and returning to 1.72 m. The public reverse walk from DELZA reached z = 21.17 m. The largest change in the nine 0.6 mm crossings was 0.383% of pixels over the colour threshold.

The river flight passed at 60.01 fps with a 12.55 ms median GPU pass sum. The three DELZA approaches reached 60.01–60.06 fps. The stage medians summed per frame were 18.66, 14.73 and 18.07 ms. Runs 1 and 3 missed the scene, contact and total GPU limits. The slowest individual frame interval was 18.8 ms. On those two runs the sum of all GPU stage durations exceeded the duration of the walk. No queries were missing or disjoint. These timings cannot be treated as a literal measure of wall time.

I repeated the same walk with a single GPU query around each frame. GPU medians were 9.43, 10.56 and 11.24 ms. The 95th percentiles were 13.66, 14.17 and 14.29 ms. The first moving frame in run 1 took 37.98 ms. Including a final GPU completion fence gave 59.44–59.93 completed frames per second. The control explains why we should keep both measurements. It does not establish which driver or scheduling behaviour causes the difference. The stage failures remain open. Both profiles and the river run now execute serially even if a budget fails.

### Western quay and measurement tools

The [timing release](https://github.com/simonlast/paris-exposition/commit/2b0df7e2f65f) passed all 49 checks and public camera routes. The completed approach ran at 59.76 fps with GPU p50 8.33 ms and p95 13.89 ms. Stage medians summed per frame reached 13.99 ms for the walk and 9.18 ms for the river.

For the new study the lead rebuilt the western passage from Rol's full scan. A horizontal course and a fan stone now meet at one mitre. Both continue into the vault. The image establishes the visible returns. It cannot establish the full underground route. Three agents built the iron, lamp standards, shafts, boats and Lévy hall. Their cross-checks are in the [adversarial review](research/reviews/west.md). The detailed sculpture at the top of the southwest pylon remains a silhouette study.

The narrower pylon made an old orb test fail. An independent ray against the actual geometry confirmed the unobstructed line from (28, −69). Retain that check and a true obstruction from (28, −65). The low-flight bookmark permits inspection above the Seine and landing, without creating a fictitious staircase down from the upper walk.

The early integrated build drew 4.24 million triangles at p95 during the DELZA approach, with 114.3 ms city construction. Visibility now packs lamp matrices with the visible subset first, keeps the complete shadow set, and culls each distant tower independently. Direct indexed normals and typed casting buffers brought city time to 80.9 ms and triangles to 3.84 million in one local run. Stage timings still varied, including a 17.77 ms GPU sum above budget. Keep the original limits. A first successful run is insufficient evidence of consistent timing.

The scorer uses the actual generated cross-sections after posing and projects the selected detail level. The reviewers independently scored anatomy and detail 1/4. A 64% silhouette overlap and 20% boundary F1 expose a problem that the successful lamp tip test missed. Keep separate critiques and redraw the reference mask only to correct evidence errors.

A second QA run found a real stability regression at x = 21, z = 75. Changed pixels clustered in the lower right of the frame, where two flat support boxes ended at exactly the height of the bank. Lowering their tops 3 cm reduced the fraction changing by more than ten intensity levels across the 0.6 mm move from 1.637% to 0.124%. The same run walked backward from DELZA to z = 21.72. The original test thresholds remain in force.

The [three-camera study](research/ronde.md) locates hand, knee, foot and ornament features on the southwest cast. Reprojection error alone understates the uncertainty in depth. Keep the physical observations, current procedural approximation and independent reviews distinct until a replacement is tested.

### Release 362f3b6247c3 and next priorities

The published quay milestone passed 80 viewport and camera layouts, 20 archive jumps with walking, the backwards DELZA path, and the scorecard controls on desktop and mobile. Whole-frame DELZA ran at 59.74 fps and 11.12 ms GPU median. The river passed 60 fps but missed the 16.7 ms stage budget at 18.08 ms. The separate whole-workload check introduced in the previous log entry remains necessary. The review threshold is still open.

### Mirror visibility and the cost of hidden detail

A single sphere kept a long row of shops alive in narrow reflections. The CPU audit also found 42 instances whose warped geometries inherited undersized bounds from a cloned panel. Recomputing the bounds and sharing identical panels left zero failures and preserved all 211,077 baked vertices across 75 batches. Per-camera trimming now skips only trailing groups wholly outside that view so the retained instance IDs still index the same light samples. In the integrated street and kit trial, a DELZA view shed about one million triangles and 117 draws with zero changed pixels in the sampled comparisons. These checks share cached showcase reflections and do not establish a frame-time gain.

The deck hid the river from 93 of 167 sampled approach poses in a CPU prototype. A second reviewer checked the tilted shore limits and highlighted the shifted near-plane corner and front-face test. The catch was render order. A shop pane can still show the preceding water reflection before the next river pass runs. Skipping it safely would require preserving prior camera and lighting state. We stopped at the proof and kept the river pass.

### Summer trees

The distant tree masses became flat streaks from the path in the first pass. A second reviewer pointed out how palmate the hanging sprays are in A45402. We compared the high irregular crowns on A45420S and the tiered light and deep shade on A45534. Two tapered, forked trunk forms carry folded branch fans and a finer set of shoots inside 48 m. We thinned coverage when seen edge-on, darkened the shade and kept a common wind phase in world space. The fourth trial staggered the forks but produced pointed silhouettes over the row, so the third trial remains.

The 501 existing trees use 28 static batches before culling. Each core has 480 triangles compared with 564 previously. Visible nearby trees add 1,560 triangles each. Browser checks covered the deck, quay, path, row, trunk, aerial view and two archive stations. CPU tests check reflected geometry, wind allowance and frozen time. Regenerating the 275 KiB atlas gave identical bytes. Species, exact positions and seasonal changes are unresolved. Grazing clusters and branch seams still read artificially under a tree. Cached shadows use the still core.

### Southwest bronze, three isolated trials

The earlier DELZA jamb review showed why an apparent match from a single angle can hide a physical error. At the lamp, the finial aligned while the silhouette and pose did not. First inspected the actual 751 crop independently of the other reviewers. Recorded those findings before changing the casting.

Two explicitly identified photographs of the same downstream lamp gave a stereo pair. A third view checked 35 triangulated surface observations. Only 24 passed the reprojection and sensitivity checks. Depth varied by a median 8.5 cm across alternate fits. A dense stereo sweep recovered disconnected patches. No scan-quality surface emerged. A direct transplant into 751 missed the base and finial by different amounts. Kept the archival camera fixed and tested a provisional 1.56 m bronze footprint and separate vertical alignment.

Three isolated 3D candidates share the original historical landmarks. The second confines the trial to the southwest lamp. Reviewers caught the misplaced pole, repeated fish, spikes in the garland and toes resembling loose beads. The third reshaped those parts and used actual triangle intersections to verify contact throughout the lower bronze at all three detail levels. This check cannot establish smooth anatomical joins. The arm and chin still have visible seams.

The third trial improved 751 contour overlap from 64% to 86%, boundary F1 from 20% to 52% and median landmark error from 53 to 8.6 px. All eleven measured centres fit within 16 px. The D contour was inspected between trials and counts as validation. F stayed out of the fitting process and reached 10 of 10 within 12 px. Both show similar directions. E, a much more oblique view with uncertain corner identity, reached only 3 of 8. The camera fit and manual picks limit these numbers. The other side remains unresolved. Keep the original and proposed geometry separate until surface quality, visibility and runtime pass independent checks.

### Glass motion checks

A bright line near the DELZA bow initially looked like unstable reflection. Green-channel residuals in the bow region reached 79 levels at the 99.9th percentile on a half-millimetre camera step. A difference image placed nearly all of that spike on a metal mullion. Its 7 mm radius rod projects to about three pixels and intersects its bronze backing. The glass alone remained within one level on that translation. A single broad crop would have attributed the spike to the wrong material.

Run node tests/glassMotion.mjs on Vite. GLASS_BASE=1 substitutes .test/engine/glass.ts for src/streetMaterials.ts only. The baseline copied from the earlier revision also predates pane scissoring. This comparison does not isolate changes in unrelated materials or lighting. Both measurements use one browser page, zero pitch, 1440×900 and reduced motion, with real hash changes. Reproject the two 0.01° yaw neighbours along the same visible rays. For translation use a symmetric half-millimetre strafe without forcing any single depth. Record the absolute deviation from the two-neighbour mean on the green channel. Static A/B/A returns matched every PNG byte, with real movement on every pane.

The multisampled targets reduced the flat pane yaw tail over 10 levels from 0.101% to 0.012%. Its 99.9th percentile fell from 10.10 to 6.27. The transom translation changed from 2.5 to 1 at the same percentile. DELZA bow glass stayed at 1.21 in yaw and 1 in translation. Before specular filtering the adjacent narrow metal control alone remained near 88 in yaw. The enamel and stone controls remained unchanged. Saved the PNGs and metrics in .test/engine/glass-base and .test/engine/glass-current. These small motions test local stability. They cannot certify distant visibility cutoffs, turning a corner, or a changed lighting key.

The fourth revision separated the projected foot and knee and connected the shin through the ankle. Rechecking the actual integrated mesh gives 86.9% overlap and 55.5% boundary F1. The remaining disagreement at the grip, drapery and faces is visible on the second independent review. The gilded group is still offline. Its five-camera landmark fit improves on the old guess but a false wing surface closed a leg gap from below. Keep checks at steep angles.

### Motion, glass and the comparison viewer

The original 1440 × 900 route missed an important workload. On a 1512 × 982 viewport at DPR 2 a walk down the gallery took 25.7 ms at p95 and 74.3 ms at worst. Cropping the glass render alone still measured 26.2 ms at p95 and risked stale border pixels. I dropped that experiment. The fixed walking budget is now 1.6 million pixels at four samples. Plates retain 2.6 million. Rerunning the five routes with the new foliage gave 59.8–60 fps with a remaining single-frame spike on the avenue.

The glass reviewer isolated three panes and a thin metal joint. Subpixel camera movement made the joint flash by 88 brightness levels. Increasing roughness did not help. Interpolating the baked lighting and light coordinates at covered MSAA samples lowered the yaw residual at p99.9 to 9.95 and the sideways residual to 7. A separate multisample pass on ordinary panes lowered their yaw residual from 10.1 to 6.27. The test also requires exact equality on returning to the initial pose. New panels should be tested against a nearby opaque strip.

The comparison grid is for browsing. It borrows the live renderer only while walking is paused. Zooming reprojects the chosen sub-frame and uses the native historical scan. Keep image analysis in the standalone tools. Do not load photographic originals for a normal walk.

### M7 deployment and moving checks

Published 5f24c6b9cac2. The public grid passed the ten-pair desktop and touch suite. A second test opened the archive, entered each pair, switched to Explore and measured movement from all twenty starts. Ten direct desktop shares reopened at the correct plate. The live bronze study returned 11/11, 87% overlap and 55% boundary agreement at both widths. The five motion routes returned 58.8–60 fps. The whole DELZA query took 12.49 ms median. Pass profiling failed at 18.37 ms total, with the scene and contact over budget. Never infer smooth motion from average fps.

### M8 · Acropole

The first shop revision got brighter without fixing the letter feet. Inspecting the actual facade from below revealed the projecting lip masking both Ls. After repositioning the lip and correcting the case geometry, ray tests from the source and three obliques cleared the full feet. The measured head joints improved from 16.62 to 5.85 px RMS at 1520 × 2048. Two critics then found the empty display and the thin wirework. [Evidence and limits](research/acropole.md) include the uncertainty in the wirework and the glare retained on the transom. Visual review stays open.

### Trees, rounds 5 and 6

The straight clipped edges above Britain prompted a third tree form and finer folded sprays. The permanent mesh grew to 694 triangles per tree. Two reviewers caught the first ground-light trial darkening the entire foreground. At the same path pose we reduced mean darkening in the bottom fifth from 17.9 to 8.5 levels while retaining about 29 levels of darkening beside the foot. The 480 KiB ground field looks up local trees and tubs, attenuating indirect light only. The three-run median of whole-frame GPU medians at 1196 × 812 was 4.98 ms with it and 4.79 without it in the garden, 4.55 and 4.83 on the quay. No clear result on the quay. Idle gust checks changed canopy pixels, the archive and reduced-motion draws stayed identical at zero wind. A hard edge at the root and the stationary shadow silhouette are still visible.

### M8 · British pavilion

A45534 and A45536 constrain the crown tops, stair-side pots, lamp, masts, chair groups and trim. [A46152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-la-grande-bretagne-facade-laterale/617a7a42cf8b8968b337a59a) resolves two blue planted vessels on deep square bases beside the fountain. Stem heights were wrong in R1 because the worksheet confused crown centres with crown tops. Independent reviewers caught this, then checked both revised views. At 2560 × 1900, the new British test measures seven front and eleven side projected crown tops before cutout. RMS fell from 43.3/37.5 to 8.5/8.2 pixels. It also checks stems, two lamp globes, pot and tree collision and every matched camera. The narrower, cooler verge shaft and lowered pendants follow a further check of the full scan after R3b.

The photographic evidence does not identify species, every seat or exact trunk positions. The three side pot feet are obscured. Projected trim spacing and lower curls are approximations. The crest, flags and the observed shadow on the right shoulder remain unresolved. A trial cast shadow from the right mast at the simulation sun angle missed the wall. Do not bake it onto the surface. The near steps remain lighter than the scans.

### M8 · West passage

[Four more iterations](research/reviews/west.md) against the native 751 crop and nine other views revealed an inverted flange and the difference between stone profile, loss of ambient light and direct sunlight. The bright line vanished in both directions after the geometric repair. The 1.78 m return follows the photographed vertical break. Keep inspecting the same upright from low flight. Do not infer missing equipment or doorway detail from the black area.

### M8 · Walking and hidden surfaces

A trace of the avenue walk found five pairs of depth shaders compiling 1.46 seconds into the route, at the first shadow refresh. The preceding shop depth pass had a different light count during startup. Keeping the light layers consistent reduced the ten shader submissions to zero in repeated traces. The movement test records every shader type on each route and rejects new depth shaders on the avenue. The isolated high-DPI run still reached only 56.9 fps and the whole-frame DELZA query measured 12.54 ms median. The much higher pass sum does not establish that any one shader is the bottleneck. An experimental build with the entire contact calculation bypassed still reported a 5.54 ms median for the final draw, so we kept all 12 samples.

A triangle audit also found the entire 140 m long road and both footways in most views. Clip the contiguous draw range against the measured bounds of successive rows. Across ten fixed camera comparisons the trimmed batches and row ranges changed zero pixels. The first DELZA pose skipped 1,139,712 triangles in total before adding the shop wall tests.

### M8 · Shop occlusion

The shop row shared large draws. A CPU triangle audit showed that a single opaque case back could hide hundreds of thousands of relief triangles. Derive the occluders from solid boxes in the real scene. Exclude transparent, clipped and off-axis surfaces. Trim only a hidden suffix, preserving baked instance indices. The isolated comparison found zero RGB changes on 16 views. The integrated visibility check at the first DELZA pose skips 1,484,112 triangles and 156 draws, including the previous culling and the new road cuts. All ten views compare pixel-exactly. A subsequent walk measured 11.43 ms whole-frame GPU median, 13.93 ms pass sum. The moving river still exceeded budget at 18.08 ms despite 60 fps. The average hides substantial variation in pass timings across runs.

### Pomone, cut glass

The first lead drawing read as a pattern on a dark board. Both reviewers pointed to the bright fragments high in A47152S. We polygonized the traced bars into 105 openings and tilted individual panes. A stronger reflection lost the lettering, so round seven reduced that gain and kept the changing sky direction. Six fitted marks give 12 px RMS on the full scan. The gate contact test initially misclassified parallel axes from Float32 transforms. We verified all 100 rib endpoints independently within 0.1 mm. Remaining issues include opaque doors, glare over some letters, estimated small motifs and provisional masonry finishes. See research/pomone.md.

### M8 verification and next cameras

Release 69fc6cc69884 passed 88 unit tests, desktop and touch interactions, visibility, reflections, shadows and the full live QA run. Desktop and phone walked away from all ten exact cameras. The public benchmark reported 11.54 ms median whole DELZA GPU, 15.34 ms instrumented pass sum, 14.71 ms river sum, 59.1–60 fps across five high-DPI walks. The crossing maximum still reached 54.7 ms. Local repeats missed the same budgets at 19.95 ms DELZA pass sum and 21.3 ms avenue p95. Record both. An occasional smooth run is insufficient evidence of stable pacing.

### M9 measurement

The [paired contour check](research/registration.md) makes a useful distinction between covering the photographed edges and adding many unsupported edges. At 512 px, British front improved 60.3→73.8 and Acropole 59.0→68.7 after subtracting the displaced controls. The controls alone often get more than 40% raw agreement. A bright sky, close vegetation or different plate border can still bias this comparison. Never use the number by itself to accept a scene.

### M9 · Lina Mouton

A47154 crops the L at the jamb. The early sketch treated that as a graphic problem and showed the upright from too many angles. A ray from the camera now meets stone first at three points on the upright and reaches the foot directly. Walking in front reveals the whole raised letter. Eight projected points on the glazing and lettering must stay below 9 px RMS and 16 px maximum on the 2560 px plate. The first lower corner missed by 17 px and led to a 64 mm sill correction.

The R2 display read as flat and the R3 plinth intersected the surround. R4 split the two panes and rebuilt the leaded bands as individually bevelled pieces. R5 split the garments, shelf shading and narrow stands from the probe. Two critics gave the sign up to 3.6/4 technical but the display as little as 2.6 for appearance. They found the train too symmetrical and the side cuts missing. R6 wrapped four physical cuts around the corner, but the wall backing reached into the opening. R7 trimmed it back. Recheck the bodice, eave spot, glass at grazing angles and lack of convincing texture. Colour, textile folds and supports are inferences. No people or simulated mannequin anatomy were introduced.

### Pomone garden

The floor and glossy panes looked blank even with the June camera. Rectifying A45587S resolved four frieze intervals per bay. I rebuilt the beaded rings, grids, recessed lights, folding chairs and planted urns as instanced geometry. One garden hook serves the photograph and the walk. The stair and urn checks still measure 22.2 px RMS and 34.8 px maximum on 2560 px. A second reviewer challenged the striped apron from a standing view. Removing the flush receiver from the shadow caster list cleared the bands while preserving cast shadows from the chairs. Comparing contact off and on also showed that the street-only contact pass had hidden relief at this pavilion. The upper seats still project about 30 px high, a partial right seat is missing, and the glass lacks local reflections.

### Britain and Primavera

The top of the British arch was blank in both 18 June exposures. The third exposure A45535 helped isolate the pale supporter against the plaster. The first version of the royal arms left the horn visually detached and the tail too angular. Two independent close reviews led to the horn and mane corrections and a curled tail supported by A45535. The final 3,656 triangles have physical depth and the bounding edges in both registered plate views miss by at most 11.7 pixels of 2560. The small shield devices remain schematic and the motto is unresolved. Compare the [source crops](research/pavilion-details.md).

The first Primavera roof showed daylight between the cone and eaves from the side, then a slice of dome through the canopy from straight ahead. Front and side MAD photographs also revealed ridged columns and alternating roof fields with tilted lenses. Rebuilt the junction, added the curved canopy, offset fluting, raised mosaic, planted baskets and beds, and separated wire seating from the rows of folding chairs on the apron. The baskets project 9.4 and 24.5 pixels above their apparent tops before alpha cutout. Compare the trees behind the entrance by silhouette only. Their depth, exact chair placement, plant density and opaque lens treatment need stronger evidence.

The digitized May 1925 issue of La Science et la Vie misreads the diameter as 50 m. The [page image](https://cnum.cnam.fr/pgi/fpage.php?SCVIE.095/57/100/102/0/0) confirms 20 m. It documents a wrought iron sign over the door, although the September photographs only show its first few letters. The preceding page identifies gold threads, black and gold mosaic and a wider range of lens colors for a subsequent material pass.

### M9 · whole frames and enlarged details

A single number for the street concealed real progress on the Lina sign. The 512 px corrected detail score increased from 17.1 to 42.5 while the street lost 1.1 points. Share the rectangles between capture and measurement. The largest remaining gap in the measured details is the west ironwork at 11.1. Two reviewers independently saw a discrepancy in where the lamps fall relative to the end of the bridge. Check the actual count and camera before changing the pitch.

The first integrated test passed 102 unit checks and all functional suites. Five routes measured 58.6–60 fps with a maximum gap of 45.1 ms. The whole-frame GPU measurement was 12.27 ms median. Contact p50 was 5.18 ms and river pass sum 19.68 ms, both over budget. On an independent repeat the river reached 14.86 ms while the DELZA sum missed at 19.25 ms. These timings fluctuate enough to warrant repeating in the same thermal conditions.

The movement probe saw 4, 6 and 12 shader sources submitted on the crossing, river and garden routes. Preparing all materials before binding shadow fade left six and twelve submissions. A source diff found the missing shadow-focus uniform. Binding first and preparing programs on a linear render target eliminated new submissions on both repeat routes. Preparation cost 98.3 ms and first submission took 334 ms. Gaps up to 43.5 ms and over-budget GPU pass times remained even after eliminating that compilation. Keep the motion gate and timings separate.

### M9 · public checks and release links

Commit ca70ced4bdb3 deployed after the hosted tests. Querying the directory before the deployment completed cached M8 against the new build query. Reloading a copied link exposed the mismatch. The explicit index.html path served M9 and preserved all six shared destinations across reloads. Use this path for release checks and verify the actual build from the site. Promoted the 20 archive walks to a checked-in script and exercised it on M9. The separate layout sweep passed all 80 cases. Desktop, touch, the gallery, scene comparisons, weather, orbs, shadow and glass functional checks passed.

Public timing was mixed. DELZA whole-frame GPU median was 10.19 ms. The instrumented pass sums were 14.74 ms at DELZA and 14.76 ms on the river. Contact missed at 5.05 ms versus 5. The avenue route reached 53.4 fps with a 24.1 ms p95 interval. All five routes submitted zero new shader sources. No performance sign-off.

### Pomone · gate leaves and glass

In the first portal trial the same dark backing filled both doorways. A47152S shows a different return on either side, and the Roux-Spitz section shows a central hall. Opening the left doorway into the shell revealed the missing wall returns. At both gates, a geometric contact check now follows each rib back into the jamb. The reflective right leaf and four sidelights use five thin faces over solid glazing, all excluded from their own local cube. A reviewer saw that the upper field lost its lead pattern under that reflection. We kept the nearby reflection at door height, eased it out over the last four metres of the 32 m range and left the transom on its own sky response. The entrance stays inside eight batches and 49,962 triangles. A close view confirmed a chair crossing the hedge, so the chairs moved clear of the planter. The room remains unfurnished and its light is an estimate.

### A73764X · canopy behind the arch

The southern skyline went blank behind the shops. Measuring 51 columns across x 1230–1730 on the full plate gave a 31.6 px RMS difference against the silhouette including the cornices. Nine existing trees and a single additional crown bring the trial to 13.2 px. This is an in-sample fit. Depth is ambiguous, so the stems follow the two existing shore rows except for one beyond the stained-glass pavilion. A test restricted to branch cores missed a close pass by a moving tip. We moved one trunk 60 cm east and tested all 22,540 core and fine triangles against the two expanded roof envelopes. In the other nine registered views no pixel changed by more than 8/255 in any channel. The largest mean absolute per-pixel peak channel change was 0.0022/255.

A small white hull or landing at x 1512–1595, y 1136–1189 in Léon's May view would appear near x 1456, y 4724 in Rol 751. Rol shows open water there. The June view A45420S also shows no such hull beside the blue staircase. We left it out pending stronger evidence of its duration and identity.

### M10 · British arms

The earlier straight limbs met their projected bounds but the animals looked jointed from below. Sweeping tapered sections through the bodies, paws, manes, hooves and tails improved the silhouettes from street level. The closer view also exposed a stick figure inside the shield. The smaller devices now have raised outlines. The carving costs 5,178 triangles, inside the 5,500 limit, and the maximum projected extent error is still 11.7 px in the two plates. No inscription has been inferred from unreadable pixels.

### M10 · register the iron and join it to the pier

A fixed-depth rib under a low arch made the bridge look heavy. Mouton's sections constrain its depth. A shared curve now drives both the mesh and sunlight on water. Raising the crown 1.11 m improved the distant A73764X outline. The Rol close-up and Léon lamp stations favoured different spacing. We kept 31 bays and recorded the disagreement in [the ironwork notes](research/ironwork.md). A ray test through both sides of each flange catches vertical offsets in the main and reflected meshes.

The conservation study and later detail photographs distinguish pearl-painted iron, copper and local gilding. We revised the masks, partial shells, ribbons, swag folds and shadows around the stepped cornice. The first oblique review caught a flash of water between the arch and stone that the plate comparison barely revealed. Extending the outer flange into the pier closed the gap. The next view exposed thin horizontal braces ending in air. They now meet the uprights and follow the local elevation. The close-up still needs finer modelling of the garlands and a better projection of the lamps.

### M10 · frame traversal

Restricting the scissor to the visible window area agreed at every pixel in 50 frozen cameras, but the normal avenue walk slowed to about 49 fps. Narrowing the mirror projection also cut roughly 100 draws but changed a few street pixels. We discarded both experiments. Instead the static scene now shares world matrices across the reflection and main passes. The moving sun and its target update together whenever the shadow projection moves. Wind and water live in the shaders. New moving objects will need to update their own branch before rendering.

The initial traversal check agreed at every pixel across the same 50 views. The persistent regression renders the optimized path first, so that the reference traversal cannot accidentally refresh a stale transform before the test. An early avenue trial averaged 57.5 fps but the p95 interval was 25 ms, still above 21 ms. Watch the tail even when the mean meets budget.

### West mouth at 751, R8–R16

In Rol 100132, x7280–7740 y3800–4480 resolves a thin seam across the returned courses. At x7780 y3690–4540 one upright with a stepped foot is visible. I followed it down to the apron and left its unseen counterpart out. The timber and deep shade hide the slab pattern, post section, upper bearing and far end. The stagger, 4.5–7.5 mm bevel heights, 12 mm rebate and 14.5 m closure are modeling estimates.

The bright R9 apron exposed a hard change at the threshold. R16 continues the same beveled stone surface inside. I integrated sky exposure over an equivalent rectangular opening and estimated a small sunlight bounce under the barrel. The floor also tests direct rays against the elliptical mouth. This preserves the long summer shaft of sun without lifting the whole interior. The rib contact check prompted a 0.30 m extension of the near rolls and footing to bridge z=53.68. I registered each cap vertex to the same station as the barrel so the new transverse joint stays closed.

Checked the 751 crop and oblique, threshold, return, joint and footing views. The close views still reveal uniform paving courses and a simplified dark far closure. Four CPU tests pass, including 50 downward floor probes, sky attenuation and the 11-course profile at z=53.73. The passage uses one mesh, 53,892 triangles. The final cap alignment and indexed bevel also pass these checks.

Adding individual slabs pushed the district to 40,448,664 bytes. The rounded ashlar pieces stored six vertices per quad, duplicating identical attributes. Building the same bevel on an indexed 3×3 grid per face saves 2,006,400 bytes, down to 38,442,264. We kept the existing 40 MB limit.

At the opposite springing, Rol resolves a strip at water level, upright bearings and a boss. Exposing the boss on the near side contradicted the overlap of the pier. The visible far end now has the raised pin. All fifteen ribs have support, continuing the partially visible structure by symmetry. The ledge and gaps are tested with horizontal rays at both banks. A roughly 210 px vertical error at the far end of 751 remains under investigation.

### M10 · public verification at 2bbc2b4b4bb3

Verified the actual revision against the copied URLs, including low flight and both matched bridge photographs. Desktop, touch, 80 layouts, 20 departures, shadow movement, reflections, comparison controls, weather and the matched cameras worked. The high-density walks measured 60 fps backwards at DELZA, 51.2 on the avenue, 60 crossing, 60 over the river and 59.1 in the garden. The avenue p95 interval was 23.9 ms, the worst garden frame 88.3 ms. No new shaders appeared during movement. Whole-frame GPU median was 9.24 ms on the DELZA walk. The separate pass probe recorded contact at 5.17 ms, city construction at 103.1 ms and river pass sum at 17.50 ms. These fail the budgets. See the [milestone table](TRACKER.md).

### M11 · visibility in the upper panes

The visible window samples only a small region of its reflected scene. Project each pane's full bounds through the unchanged mirror matrix, enlarge its footprint by the shader ripple and three texels, then test static batches against those small frusta. At an eye-plane crossing the projected bounds become unbounded, so that mirror keeps every candidate. The ordinary lamps use the same immutable reflected batch treatment. No target resize, reordering, change in sampling or new resolution modes.

An independent sweep of 47 views and the 15-view integrated visibility test found zero changed pixels. Four alternating avenue walks at 1569 × 1019 reduced 1,156 calls and 3.9M triangles to 1,014 and 3.3M at p95. Average frame rate moved from 52.6–52.9 to 53.7–55.5. Both still missed the budget. Comparing against an untrimmed renderer also counts earlier optimizations, so keep these measurements separate.

### Avenue · avoiding fragment work in the street mirrors

The remaining full-size mirrors still shaded the sky, paving and distant façades around the pane outlines. We kept the camera, texture and sample locations and drew a depth-only border outside the union of projected panes. A single 16-triangle frame serves both mirrors on a dedicated layer. The primary and shadow cameras never enable it. Moving the virtual eye through a pane disables this optimization. The ripple and filter probe now checks the depth opening as well as the geometric bounds.

The isolated comparison found no changed pixels at 47 fixed cameras. Two alternating 1569 × 1019 avenue walks with the border had whole-frame GPU medians of 10.2 and 10.6 ms versus 12.0 and 12.1 ms without. The geometric mask was active throughout. Two additional draws per frame moved average FPS from 53.8 and 52.9 to 56.4 and 55.7. Frame interval p95 was 21.8 and 23.2 ms with the border, 22.6 and 23.2 without. This improves the median but still misses the pacing target.

The final static review used 540 poses including shifted lenses. Of 722 mirror calls, 467 used the depth border. All 55,404 edge probes, including 1,698 clamped samples, stayed in bounds. The optimized path also matched the unrestricted draw at all 15 integration cameras.

### North-west stair

In 751 x390–1080 y2950–3430 the long rail breaks into two runs. The horizontal landing is most obvious near x744–824. Ten dark intervals appear on each rake. Two groups of nine turned balusters now have top and bottom faces cut to the rails. The lower terminal carries a stone ball. The stair wall uses the same eleven rolled courses as the gate. The first trial's straight support looked flat in the river view and left the portal handrail out of reach. The low camera exposed the unsupported upper edge, which the adjoining parapet now closes. The isolated stair has 17,256 triangles. A sweep of 160 vertical and 3,200 horizontal rays found no open face along the visible wall. The tread count, run, depth, lengths of the bottom shaft and exact moldings are estimates.

### M11 · north landing

Previously the solid bank concealed a portal. Opening the terrain exposed an unsupported lamp and tree. The upper walking boundary now follows the cut. Removing the tree preserves the seeded planting sequence. R1 exposed missing courses and a rail gap. R2 split the vaulted shell from the southwest paving and post so three openings share one mesh. The stair string, urn base, upper balustrade and quay edge were added after oblique checks. The aperture facing the Seine uses the same radial pattern at smaller scale. Its first iron grille filled nearly the entire vault. Enlargements from Rol and Jarvis both showed a pronounced splay. R5 adds a separate converging return, ending on the inset grille. See [the independent review](research/reviews/north.md). Twelve-point-two out of 100 in the enlarged edge diagnostic is low. The estimate still omits the lion, neighbouring sculpture, boat and other details in the April scene.

Packing unit normals into normalized 16-bit components reduced the district geometry from 39,963,892 to 39,410,184 bytes before adding the splayed return, without moving the vertices. The final district is 39,490,374 bytes. The first assembled run counted fewer avenue draws but the timings still exceeded budget. Three traces put the longest avenue gap right after the first moving shadow refresh. Measure that separately before changing the distances.

### M11 · deployed measurements

[Build 2fab509](https://simonlast.org/paris-exposition/index.html?v=2fab50945c20#0,-36,-39,-2,10,0,1,-1,explore) passed Pages checks, 13 shared URLs including clipboard round trips, desktop and touch, and the complete live QA script. The high-density motion test on an Apple M5 at 1569 × 1019 drew the avenue in 1,049 calls and 3.7 million triangles at 59.1 fps. Walking backwards at DELZA reached 60 fps. All five routes passed 57 fps and 21 ms p95. The 36.4 ms maximum on the avenue and 70.8 ms in the garden still matter. Earlier repeat runs under load missed the budget. Keep reporting the slow frames.

Holding sun and shadow work constant did not remove the avenue hitch. Repeating the route from another start moved the hitch in time but kept it around z = 15. The two photo markers appeared and disappeared three times as their rounded distance crossed 48 px. Measuring before rounding removed two transitions. The remaining hitch moved to the new first appearance of the marker. This explains why optimizing shadow refresh was ineffective and leaves the cause of the first appearance cost open.

A tilt trial on the Rol plate improved the distant landing and ironwork while hurting the nearer railing. That argues for fitting both banks together. Neither a new camera nor new station heights entered this build.

### M12 · finding the missing shadows

Invalides was looking towards a bridge 225 m away with its 96 m shadow volume centred 24 m ahead. Both river cameras now centre their shadow maps on the subject. Tests project top and bottom corners of both abutments and check that departure restores the walking map. The changing sky exposure is a separate issue. The shop bake resolves DELZA at high density, but most other surfaces received uniform ambient light under the sky, inside recesses and beneath the span.

The first volume trial improved the British entrance and the bridge. Two independent reviewers caught lost detail in the coffers and shop cases. The second pass returned more indirect light in overcast conditions and preserved more fill in the deepest shadow. A single world-space lookup serves all views. It adds 8 MiB of texture memory and about 1.84 MB of compressed transfer. Initial motion tests at 1569 × 1019 gave 59.1–60 fps, with a remaining 77.9 ms outlier in the garden. The marker experiment confirmed that changing the overlap test to unrounded coordinates eliminates the repeated blink, but a stationary mouse over the view can still trigger a long frame when a marker enters.

The garden urns and Primavera awning support the simulated sun direction. The first render of the garden was substantially too dim relative to the scan. We tested exposure compensation over the whole frame, including the sky and paving, keeping the estimated direction. Five archive exposures now differ from the walking exposure. They remain estimates. Shadow visibility, tone response, and the historical colour of painted material are separate uncertainties.

The [eleventh lamp study](research/studies/ronde11/README.md) improved the Rol outline to 90.7% overlap and 72.9% boundary F1. It lost five landmarks in the reserved D view. Both reviews kept anatomy and sculptural detail at 2/4. We saved the measurement script, geometry and criticism outside the runtime.

### M12 · glare on a small turn and two material studies

The desktop and touch walkthrough passed, then the 0.01° glass test caught a jump on the vertical bronze edge. I cancelled publication of ab8b151. Returning to the old tone curve still left 2.893% of its pixels over the 10-level limit. Extra glass fill alone did not fix it. The measured edge was at x945 on the standard 1440 × 900 DELZA capture.

We measured vertical median green levels between y230 and 474 on the 900 px A45530 window subframes. The four bars reached 148–180 on the plate and 228–234 on the first render. The bronze and its thin gilt trim now use lower reflectance and the glass returns slightly more diffuse light. The same peaks reached 170–179. The reprojection p99.9 dropped from 14.18 to 8.76 and no sampled mullion pixels exceeded 10. No test threshold changed. These readings judge contrast within the photograph. They cannot establish the alloy or true colour.

### L’Acropole · separating the case from the wall

The room behind L’Acropole used to end in a single pale horizontal division. We tested the same A47195 crop, both obliques and a pavement view. The first deeper version passed the shop-only rays and still lost its verticals in the real scene. The opaque 1.86 m core across the shop row intercepted the view at 1.82 m. Narrowing the whole row proved the cause. A local recess restores the back frame while retaining the neighbours and opposite wall. The revised test checks the assembled backing and display together. Both reviewers preferred the unobstructed version. The right vessel still has less contrast than in the photograph.

### Primavera · cast glass against the sky

The roof initially looked uniformly pale in a front approach. A47102S shows subtle variation among lenses and small highlights. The photographed shadow under the sign cornice already reaches approximately the PRIMAVERA baseline. With the present model, 09:24 UTC gives 0.74 m of shadow on that panel, around 43% of its height. Reversing the light would contradict the awning shadow. I kept the date and light and tested six material variants in four views.

The chosen treatment varies tint from pale tan to opal and uses a Beer–Lambert approximation for the light returning through the cap from its backing. Its opaque render pass keeps the existing sun and sky reflections and casts the original shadow. It adds one 39,024-byte vertex attribute. Positions, normals, indices and all eight placements matched the previous 22,240 triangles exactly. A second reviewer independently preferred the lighter treatment. Darker variants looked perforated at walking distance. As a check, grayscale standard deviation divided by mean on a central roof crop was 0.065 on the photograph, 0.058 before and 0.067 after. The field was x359–640, y316–447 on 1200 × 891 images smoothed at σ1 pixel. This is a local contrast comparison only. The low facet count remains evident up close.

### M12 · coverage and performance

We extended the registered crops from 15 to 23. Every graded photograph now has a detail comparison. The Lina neighbours score only 5.7 despite a full-frame outline score of 57.9. Their wide shared pier and missing displays are clear in the new crop. The archive panes of the two British views also conceal substantial differences in the portal returns. Open the new images before accepting any aggregate score.

The second integrated run passed both glass-motion sequences, all 15 static visibility comparisons, the two colour targets, navigation, route checks, weather, shadow and reflection checks and all detail captures. Pass-by-pass GPU time and frame pacing still vary. The whole approach averaged 59.78 completed fps, but the avenue reached 23.1 ms p95 and the river took 16.93 ms across individually timed passes. All five walks met the motion thresholds on repeat, with an 82.2 ms garden outlier. Contact shading and the river still exceeded the per-pass targets on repeat. Keep those limits unchanged. The first capture of the Pomone light probe at 32 m uploads previously unseen textures and buffers. Allocating the target early did not solve the hitch.

### M12 · published checks on 0a06d0b5e4d3

Pages served the expected revision on all 13 snapshot links. Desktop and touch passed, as did all 80 layout checks and 20 departures. Five live traversals averaged 58.9–60 fps, including walking backwards from DELZA. A single garden frame took 67.9 ms. Whole-frame GPU p50 was 10.35 ms. With each pass timed separately, contact shading crossed its 5 ms limit and the total was 17.99 ms on the shop route, 17.14 ms at the river. Release QA therefore exited 1. Retain the test and investigate in isolation. In particular, average fps obscures the garden frame.

Eight outline scores improved. A73764X slipped by 0.9 and A45534 by 0.2. Check both angles of every entrance and keep the full-scale photo alongside a moving view. Two independent reviewers of the next portal trial caught symmetrical doors and flat medallions that the whole-image metric scarcely sees.

### M13 · storefronts, roof and portal

A47154 and A45530 exposed a mistaken assumption of identical display openings. The shared pier between the October windows was four times the observed width. The first trial moved both pairs in the same direction, which pushed the GIMEL door across its outer pier on the opposite run. Keeping the June opening at its earlier station restores both ornaments. A joint camera fit to the October windows and the end glass retains the L occlusion and registered corners. A corresponding June fit failed three independent close tests and was discarded. We kept the lower cost relief grid and copied the horizon occlusion already computed on the finer carving. Increasing relief depth instead had added more than 100,000 triangles through level selection.

For the British pavilion the first splay brought the plaques onto the visible return, but the opening looked blocked. The second pass cut the wall and inserted doors. Reviewers caught repeated leaves, hovering wires and zero-area fan triangles. The oblique plate reveals a right leaf that is nearly invisible from the front. The third pass used separate leaf angles and one contour per setting. High contrast turned these into icons. We reduced it and recovered finer divides from the original scans. A fourth pass set the grille into the doorway, exposing unsupported wire ends. A fifth added a recessed collar, corrected the planter rotation and rounded the display volume. The eleven small finishes share 51,045 triangles across eleven custom batches. Rays clear the doorway at eye height above the display. Five right setting centres project at 2.8 px RMS from the front and 9.1 from the side. These are fitting checks. The [notes](research/pavilion-details.md) distinguish observed contours from inferred depths.

Across 23 captures the fine corrected contour score on the British door changed from 44.2 to 64.9 front and 41.7 to 56.5 side. The adjacent shops improved from 5.7 to 23.4. The latter is still conspicuously weak. Whole-frame A47154 moved from 57.9 to 66.9, A45534 from 75.5 to 77.5 and A45536 from 60.1 to 63.3. A45530 went from 59.0 to 58.9. Different poses help one landmark more than another. The [Petit Palais study](research/petit-palais.md) separates the much closer skyline shape from the unresolved 207 px horizontal shift. Moving the dome to compensate contradicted its footprint and aligning the camera for this one element spoiled the bridge controls. The axis remains provisional.

First-use upload tests reproduced a 79.6 ms CPU frame in the garden. Early allocation alone did not help. Triggering three existing textures during shader preparation shortened this to 22.9 and 25.5 ms in two isolated runs, adding roughly 41–56 ms during startup. The full fixed walk remains the test for visible hitches. Isolated tests on the contact filter showed a timing split even for a bypass, so the renderer retains its seventeen samples and the original performance limits.

### M13 · wirework and timings

The integrated fifth entrance passed the local release suite. Walking backwards, along the avenue, across the bridge, over the river and through the garden returned 58.1–59.8 fps. The garden maximum was 46.1 ms. The first-use change helps but a hitch remains. One query alone on the contact pass measured 5.66 ms at 59.90 completed fps. The same route with no timers ran at 59.74 completed fps. These runs do not support removing contact samples and both kept the GPU completion fence.

Further inspection of A45534 shows coupled eyelets on each knot, two horizontal stays and wires curving consistently across the rows. The first wire trial had the bend backwards. In the full-resolution front plate, sampling 36 wire segments across four rows gave a peak two pixels inside each upper junction's straight chord at mid-height (mean luminance 224, versus 166 on the chord). The revised curve therefore fans out by 25 mm at mid-height from each lower junction. We moved the two stays to the four- and six-knot rows, raised the recess and added the crown eyelets. With 52,255 triangles the portal remains below the 54,000 test limit, still eleven draws for the bespoke geometry. Bright inlays, wire thickness and taper remain interpretive.

After rebaking the seventh pass, the front detail scored 66.1 and the oblique detail 57.0 against the fifth pass’s 64.9 and 56.5. The [front photograph](public/photos/full/A45534.jpg) and the side photograph now both show the wire stays at the same junctions as the model. This does not resolve the missing inscriptions or the farther planter occlusion.

### M13 · Pages verification, bc47be075c45

[Published build](https://simonlast.org/paris-exposition/index.html?v=bc47be075c45#0,70,94,29,-37,-11,1,-1,comparisons). All 138 local tests passed. The CI deployment succeeded. We opened and reshared 20 direct views, checked 80 layouts and left all ten camera pairs on both phone and desktop, with no browser errors. The whole walk measured 59.65 completed fps, GPU median 12.08 ms. The five high-density motion tests passed, averaging 58.6–60.0 fps. The garden's longest frame reached 49.5 ms, down from 67.9 on M12.

Live QA returned 1. With separate queries contact shading measured 5.16 ms against a target of 5, and the river's median GPU sum was 19.19 ms against 16.7. Locally the latter also failed at 18.13 ms in the last run. Keep the limits, the stand-alone controls and the separate whole-frame tests. Timing each pass separately has substantial measurement overhead. The worst individual frames still need work regardless of instrumentation.

Reviews on the fifth and seventh entrance passes agreed on the better door, wirework and plaque silhouettes. The side-view planter occlusion, nearly blank upper interior and the distant flank remain conspicuous. Neither view clears the aesthetic bar. The western shop windows score far below the main openings and need a stronger match to the displays and lighting.

## M14 · resolving details that disagree at different distances

The [western passage](research/west-courses.md) had the right number of courses but the wrong pitch. I measured ten creases at three stations and made them a projection test. The central strip went from 10.8 to 3.0 px RMS. The first trials left a short return, an eighth trial lost a ridge and the eleventh added an extra roll. Kept the tenth with the redundant infill removed. Reallocated samples from the barrel to the reveal to stay below the mesh cap. The fine edge agreement went from 32.5 to 33.8, while the north landing fell from 14.6 to 13.4. The floor shadow cuts too abruptly and the junction at the lamp plinth remains weak. The measured improvement does not settle the whole view.

The [short roofs](research/gallery-roofs.md) explain how the crest can fill the gap in 751 and leave sky in A73764X. They add 800 triangles and two draws. The individual slopes agree much better than their projected locations. The 751 roof crop still measures just 1.7 on the fine edge metric. Investigate the heights of successive piers with independent photographs.

- Rectifying A47154 separated two different casts previously represented by one stretched scroll. The first trial put a grid seam through the springing and let the last lamp float. The selected version splits the surface at the physical break, mounts the bulbs on sockets, and derives their spacing from distance around the curved edge.
- A UV check found that 41,617 of 162,720 triangles on the high-resolution bay panel and 740 of 9,472 on the pier had mixed projection axes at their corners. Kept a single metric chart through each relief and filtered the repeating height profile before sampling. A trial reconstructing normals from the source profile did little more. Fine diagonal speckle persists at high magnification, especially on receding plaster. Investigate screen-space contact shading independently before changing the source shapes again.
- A7 paired screenshots, evaluated on the local native crops with the project edge metric, gave a fine overlap score of 34.0 from 29.3 at the A47154 shoulder and 69.3 from 66.8 across the plate. A45530 went to 59.2 from 58.3. Five CPU tests passed. Sharing connectivity across grids of identical dimensions saved 1,566,720 bytes in the isolated district. Each grid keeps its own height and normal data.

The new concert hall lantern has a glazed drum, stepped finials, lattice and ship vane. Its reprojection residuals of 7.1 and 14.3 pixels on the two British views are encouraging. The distant DELZA view still misses by about 197 px. The combined build improved the side view from 63.3 to 67.9 and Lina Mouton from 66.9 to 69.0 on the 512 px corrected edge metric. Those scores include the new relief and lantern together and have different sampling from the isolated trials. Glass motion and visibility tests passed. Total district geometry fell from 39.5 to 38.7 MB.

### M14 · contact shadows on slanted surfaces

A flat grey wall sloping away from the camera gave pixel values of 140–143 at 10 m. The depth texture returns the nearest sample. The shader was reconstructing the point at the requested fractional coordinate instead of the centre of the sampled texel. Rounding the offset consistently across the twelve directions made the wall read 143 throughout the test patch. A 250 mm block showed no contact darkening because it exceeded the 99 mm kernel reach at 3 m. A 25 mm projection gave 97–143, confirming the shader is still active. The new `npm run test:contact` uses a shifted lens, five plane orientations and this positive control. This isolates one artefact. The measured error of three grey levels cannot explain all the texture noise on reliefs.

### M14 · British fountain court

The oblique summer plate shows three openings on the side where the first model had a solid wall behind panes. The [August stereo views](research/fountain-court.md) resolved the bowed stiles, projecting crowns, coupled scrolls and the thirteen grooves under the hood. Photographs of a separate fountain were misleading and were excluded. The sixth trial closes the lower tips of the scalloped reveal and backs the lobes. The test casts rays through all three cutouts and checks twelve projected window measurements (5.8 px RMS). The niche still lacks its ceramic figure and the surrounding garden is sparse.

### M14 · the west span

Matching the ironwork to both plates suggests a rough painted finish and a much darker recessed strip. The [sampling rectangles](research/ironwork.md) allow comparison without assuming the original paint colour. The fifth trial has median intensities for face, garland, rib and recess of 143, 136, 173 and 75 versus 145, 147, 174 and 61 in Rol. On A73764X the rib is 129 versus 109. The sixth made the diagonal bracing too prominent and introduced gaps in the leaves. Kept the fifth. The transverse braces, flared clasps and folded ridges add 20,344 triangles in total across both sides at close range, with no additional draws. Leaves and stems still read angular from underneath.

Independent review of the combined build gave technical and aesthetic estimates of 3.45 and 3.1 for the west passage, 2.7 and 2.6 for the gallery roofs, and 3.15 and 2.85 for the portal shoulder. In particular the capped piers miss their relationship to the lamps, some scrolls look oversized and the far side of the arch is too light. These remain open. All 147 CPU tests passed, as did the type check and geometry budget. The measured district buffers use 38,678,048 bytes.

### M14 · Pages verification, 159f6ab223dc

[The ten pairs](https://simonlast.org/paris-exposition/index.html?v=159f6ab223dc#0,70,94,29,-37,-11,1,-1,comparisons) and 28 native details were captured locally. The integrated 512-pixel edge scores are 66.0 on 751, 45.5 on A73764X, 60.5 on DELZA, 70.6 on L’Acropole, 69.1 on Lina, 72.9 on Primavera, 74.4 and 76.6 at Pomone, 78.2 and 68.7 at Britain. The bright horizontal glazing bars and the missing stepped projection beneath the lantern remain open in the British court. The 751 ironwork crop slipped to 17.1 and A73764X regressed. Keep the new brace orientation, which the plates support, and work on the legibility of the rib and carved garlands.

Opened and shared 24 links on Pages, checked 80 phone and desktop layouts and walked out of all ten camera pairs on both devices. No browser errors. Whole-frame median GPU time was 10.53 ms at 59.88 completed fps. Live release QA exited 1. Isolated contact timing within the pass sweep was 5.48 ms against 5 ms. River flight p95 and p99 intervals were 22.2 and 38.4 ms. The local run missed the avenue budget at 56.4 fps and the summed river budget at 18.76 ms. The live river sum passed at 14.73 ms. Reproduce with `node tests/motion.mjs avenue` or `node tests/motion.mjs river` after building.

## M15 · the hidden river and the plaster seam

The avenue trace showed a river reflection almost every frame. The renderer now bounds the cone of rays from the eye to the open channel, allowing for skewed banks and lens shifts. Over the central 38 × 86 m of deck the paving is above 0.8 m. If every ray to the water must first cross this area, the main mirror can skip work. We leave the water surface itself in the scene, including in reflections. The conservative test gives up if even one corner points too far across the bridge.

The first isolated avenue walk improved from 56.4 to 59.8 fps, 1,127 to 855 calls at p95 and 4.1 to 3.4 million triangles. The 23 frozen comparisons showed zero different pixels, including nearby views on either side of the boundary. An independent check traced 29,253 samples from 1,991 accepted cameras against 79 slab transforms, including shore rays, and sampled 1,470 additional reflected rays through the shop windows. No exposed water was found. These are samples and do not prove coverage for every auxiliary probe.

The cast plaster was periodic before horizon sampling but its one-dimensional array offsets wrapped across rows and missed adjacent tiles vertically. That produced a 3.516 mm discontinuity in height and a 0.127 jump in vertex shading. Wrap neighbours in each axis independently, excluding the duplicated endpoint. Adjacent tiles now agree exactly in height and occlusion. Native crops changed little. The dominant remaining problem is detail lost in transferring the original curls to the sloping grids. The [height trial](research/gallery-roofs.md) also failed to uncover the horse without sacrificing the documented roof silhouette. Kept the current gallery and Lina camera.

### M15 · alternate panes on the lamps

Rol shows a narrow pane between two stiles occupying 19–24% of the head at its equator. Earlier models had eight equal panes and the distant version lost all the stiles. Four broad panes with pressed motifs now alternate with four narrow returns. The first trials exposed triangular finials and a pinched foot at a distance. Reallocated polygons from the shaft to restore each stepped crown. Transparent trials let the background relief show through the glass almost undistorted and failed to resolve overlapping lanterns. Kept the eighth, more diffusing version. It is still too opaque. See the [measurement record](research/ironwork.md).

### Pomone · planting and long sight lines

A wider crown improved the garden silhouette while intruding on the other registered view. Moving along the first sight line and testing both views plus actual triangle clearances resolved most of that conflict. A fitted solid ellipse scored higher overlap than every real cutout canopy even though it lost the visible gaps. Keep both the edge error and a visual check. Projection checks shape. The exact planting depth is uncertain.

Four separate octahedra per flower made the heads look like spikes. A single folded bloom halved the geometry per head, leaving room for the narrow flower band and turf beside the chair. A regular seed progression made the lawn look striped. A local random sequence removed those lines without changing shared placement. The vase on the right catches more light than in the plate, while the turning and feet now read closer to the photographed contour. The small seat at the lower right is present.

The projected crown overlap increased from 0.479 to 0.789. The mean vertical error dropped from 81.4 to 22.5 pixels. The tested frontage and clearance constraints are in tests/gardenCanopy.test.mjs. R6 uses 51,130 triangles versus 51,648. Four sunlight studies still missed the deep shadow across the right vase. We retained the existing illumination and documented the mismatch.

### M15 · central cheek normals and river view

Reconstruct the slope of a leaf from the original metric height grid and sample it at the corresponding position on the arch. Keep geometric normals at cut edges. The central side panels use 117 × 90 cells, aligning the repeated design in the straight section. Against the denser original, the angular RMS discrepancy fell from 14.63° to 7.02° and the depth discrepancy from 2.79 to 1.97 mm. Buffer use rose by 475,360 bytes to 39,153,408 for the district. The geometry limit is unchanged. The casts still look soft relative to the photograph.

Extended the opaque shop-wall test to 150 m to include the river approach. At x −104 and y 1.72, it removes another 105,062 triangles and forty draws. At y 7 it removes another 33,280 triangles and fifteen draws. Across 41 views there were no changed RGB pixels. The full integrated 23-view test and glass motion checks passed.

The new `npm run snapshots` suite checked 26 fixed views locally. It restores each from a fresh document, waits for the fonts and grid, captures the frame, then uses Share to check the actual camera and save the link alongside the image. It complements the dynamic departure tests on the ten plate cameras.

### M15 · fifth independent review of the bronze

The release test correctly stopped when the hash of the lamp changed. The bronze and the case above it occupy one metal mesh. A direct comparison with 814d2e3 recovered the previous reviewed hash and established exact equality of all 12,610 projected and local positions, normals, colours and 23,453 triangle triplets touching the scoring window. The 191,154 foreground pixels, marks and reserved-camera results were identical. We now fingerprint all triangles whose bounding boxes intersect the full study rectangle, even if all three corners are outside. The fingerprint includes winding, crop, subpixel positions and marks. A separate test challenges all four cases.

Two reviewers independently returned 2/4 for gesture, 3/4 for silhouette, 1/4 for sculptural detail and 2/4 for material under the new lighting. One additionally scored the oblique views 2/4. Both reviewed the native 751 crop and five rendered angles against modern photographs. The knee, grip, lower garlands, animal relief and surface response block acceptance. Retain the previous reviews in the repository.

### M15 · adversarial checks across the ten photographs

- On A47154, rectification at 180 samples per metre recovers dominant offsets (0.933, 0.044) and (0.011, 0.978) m with correlations 0.767 and 0.762. Half-pitch correlations stay below 0.10. On A45530, which has stronger foreshortening, the corresponding pitch is larger. Keep the 0.96 × 0.98 m repeat. In the 11–16 cycles per repeat band the source has 13.9% of the tile energy and the model has 7.5%. Narrower cuts and folded rims need to survive the inclined mesh.
- A third look around the bridge found a strip of pink deck projecting through the stone under the west coping. At the adjacent plinth the render smooths a normal across an actual corner. These are visible defects in the model. A separate dark vertical line on the pier is a splayed return supported by Rol.
- Measured central crown widths in Rol and Léon are 160 and 108 pixels. The model gives 207 and 146. A 4.72 m width and a 0.68 m drop below the chord give 157 and 111. The changed curve makes the vertical error in Rol worse by 22 px. Keep this trial out of the published version while checking the camera and soffit against a third view.
- The garden's right urn measures 94/172 as bright as the centre one in A45587S and 181/180 in the model. At the British pavilion the visible parapet should conceal another 70–85 pixels of the lantern. The right wing lacks the triangular shade in A45534. On A47152S only the upper portion of the glass is dark (80 versus 116 in the scan). A global exposure change would darken or lighten other areas that already agree.
- The engine check passed 155 automated tests and the local five-route motion test (59.5–60 fps). On the avenue, p95 draw calls dropped from 1,127 to 853. The maximum frame was 40.5 ms on this route. The full local release command still exited 1. Whole-frame median GPU time was 11.12 ms. The individually timed scene, contact pass and sum exceeded their targets at 10.10, 7.95 and 21.30 ms respectively.

### M15 · Pages verification

[Build 40c1a16](https://github.com/simonlast/paris-exposition/actions/runs/50616039466) deployed. Opened and shared 26 inspection views, plus four lighting and detail angles. Checked 80 layouts and walked out of all ten matched photographs on both desktop and touch. No browser errors. The local interactive review at `.test/m15/Paris-1925-Fifteenth-Review.html` uses the verified live camera URLs. All 38 choices, zoom and navigation passed at 1440, 390 and 320 px. The review shows the critics’ comments and scores independently of the measured edges and luminance. The best pair of grades is 3/4 each for DELZA and Britain front. All ten remain open.

Live release QA exited 1 on timing. The completed workload was 58.77 fps at 10.30 ms median GPU time. The per-pass sweep measured contact at 5.20 ms versus 5 and the river sum at 17.95 ms versus 16.7. The five walking routes in order measured 60, 60, 59.8, 57.1 and 59.6 fps. The river turn had 22.2 and 39 ms p95 and p99, with a 49.1 ms maximum. Repeating the separate straight flight gave 60 fps and a 14.46 ms median pass sum and completed downstream, reduced-motion and static A73764X checks.

## M16 · the central gallery, passage and British forecourt

**River.** A trace from (−103, 7, 10) showed 1.67 million triangles in the water mirror alone, including the whole DELZA sign seen through the solid bridge. Tested the central 38 × 86 m of the deck at 650 mm elevation as an occluding surface. Only the Seine camera looks through this surface from below. The reflection now submits 1.20 million triangles, with 107 fewer draws in that view. Matched all RGB pixels against untrimmed renders across 26 views. The CPU test checks each extremal ray against a cambered slab. The flight timing assertion now runs after the downstream, reduced-motion and static controls so a slow flight cannot mask those results.

**Arch.** The first two-view solution narrowed the crown but increased the vertical miss by 22 px. Solving relative to flanking pier heights and inspecting two night views corrected the dip without dropping the whole soffit. [Crown measurements and sources](research/central-crown.md) record the residual position errors separately. The joint bulbs are each present only once.

**Western passage.** The exposed cut edge was a real defect, with 141 of 363 sight lines hitting the slab at each opening. Setting back ten segments and returning the plinth facing fixed the cut and the corner normals. On its own, this worsened the luminance correlation with Rol from 0.43 to 0.38. A per-vertex solar cutoff interpolated too far across the tall radial stones. The final solution uses the actual coping section both for the geometry and to intersect the sun ray at each lip. Ten lighting and section trials improved the correlation to 0.68. Over x415–640 and y243–268 of the 900 px passage crop the mean went from 143 to 80 against 59. Plinth face and side went from 194/199 to 194/160 against 217/173. The wedge of daylight in the vault and the short footing still need work.

**Britain.** Four tests of the hall, eight of the flags. An independent published angle showed a fourth window where only a slit is visible on A45536. The new bay adds 2,342 triangles to the same two draws. A near view exposed missing crossbar ties and a CPU check found the standard tips inside the wall by up to 273 mm. The lower cloth now turns out around each pole, with a regression test for all three. The projected front shadow overlaps 0.769 of its union with the reference, compared with zero previously. A separate side check shows that all 515 sampled shadow points are hidden behind our entrance. See [the evidence and alternatives](research/fountain-court.md). The sculpture remains absent.

**Surfaces.** Replaced unfiltered procedural grain on the shared district finish with metric samples of the existing plaster and wear scans. The first oblique projection streaked across the entrance and urns. Two projections at different scales resolved that pattern. The independent reviewer measured high-frequency standard deviation on the fountain wall rising from 0.84 to 1.56 with less than a level of change in the mean. Reduced the broad mottling for the final version. Kept the existing global lighting and highlight response after testing an alternate curve.

Independent judgments still fall below the acceptance threshold. Western passage 3.1/2.8 and 3.2/3, British front 3/2.8 and 3.3/3.1, side 2.7/2.5 and 3.1/2.8, technical then aesthetic out of four. The first reviewer assessed F8 and the second F7, before the last adjustment to the folds. The passage grades apply to the crop alone. These are interim reviews.

**Local release checks.** 163 CPU tests, browser checks, 26 visibility pairs, assembled casts and refreshed lighting passed. The five high-density routes met the motion gates at 59.1–60 fps. On the river turn p95 draw count was 1,025 and p95 triangle count 3.7 million. Its worst single frame took 50.4 ms. Completed workload 59.58 fps, 12.55 ms median GPU time. Overall QA exited 1 on the separate pass timings. Scene, contact and sum medians were 9.45, 7.66 and 20.09 ms. The river sum was 17.49 ms. The timing issue remains open.

### M16 on Pages · 0f2f52273358

[Deployment](https://github.com/simonlast/paris-exposition/actions/runs/50619057851) succeeded. All 30 shared snapshots reopened. Desktop and touch walks, the comparison grid, scorecard, archive markers, reversing from DELZA, glass, clouds and Seine controls ran. All ten camera departures worked on phone and desktop without browser errors. The 80 viewport checks and the separate local review of ten pairs and 28 crops at three sizes passed. Only the two British plates have new full-image judgments. No scene has passed acceptance.

Live QA exited 1. The five high-density routes averaged 58.8–59.8 fps. The river turn included a 51.7 ms frame. The full workload ran at 57.93 fps with 11.03 ms median GPU time. The 99th percentile frame interval was 35.9 ms against 34. In the instrumented pass run the contact and summed medians were 5.12 and 18.37 ms against 5 and 16.7. The separate river sum passed at 15.35 ms. Keep the budgets and measure frame intervals as well as the GPU. A timing failure does not become a pass through averaging.

### Bridge survey · offline research after M16

The [camera and section studies](research/bridge-survey/README.md) explain several discrepancies that survived earlier refinements.

- A survey of 241,200 modern returns places the west cap axes 136.30 m apart. The model gives 131.33. The convention for the old map, the four-cap frame and the local sculpture frame differs. Use the conversion recorded with each measurement. Repeating the remote extraction reproduced the tables. The sparse survey cannot see the underside at midspan.
- The first pose used shoe columns with globe rows. Picking both ends separately and verifying vertical drift supports a camera roll of about −2.4° in Rol. The ball and upper stair break now land within seven pixels without fitting them. A six metre drop to the landing resolves the earlier submerged plinth contacts. The north stair appears to have three runs. Slides of individual pillars would also move the gallery relative to its shops.
- Two independent sets of bed marks give about 40 cm pitch. A circular section predicts six withheld points with less than half the radial error of an ellipse. Correcting the ellipse metric to use distances along the same radial ray changes its error from about 9.4 to 9.3 cm. The inferred aperture depth also predicts a second view. A half-metre shoulder would nevertheless double the actual visible step. Resolve relief, shadow and depth separately.
- Paired views put the centre crest at Z +2.27 and the south portal near +49.9. The intervening upper decoration falls about 2.9 m. The fourth pier is now about 2.5 m too tall. This contributes to the missing horse in Lina. Protect local door scales and lettering when redistributing the bays.
- The southwest Pegasus mesh fits the 259 available upper returns with 7.9 cm median vertex distance and 8.8 cm when withholding each flight line. Its close-up review is still 2/4 technical and 1.5/4 aesthetic. The jaw, reins hand, hem, tail, base and extra space below the belly are unresolved. The offline viewer passed four viewport tests and reset checks. The live model remains unchanged.

### M17 · southwest passage section, research branch

[Reproduction and judgments](research/bridge-survey/portal/README.md). The same surveyed section renders from Rol, Léon, walking height and a reversed light. Nine trials used the original camera crops. The exterior corner initially moved in the wrong direction as the stone swelled. Reversing the return reduced error from 12.4 to 1.5 pixels. The measured bends cut the course error from 5.3 to 1.3 pixels. The shadow below the ledge now reads 28% of the face against 27% in Rol. The measured sunlit return reads 94% against 95%. The ratio error over seven regions fell from 0.224 to 0.071. Testing seven solar times alone did not solve the lighting.

Reviewers found a 127.5 mm opening under the first courses, daylight beneath the coping and later a 7 mm slit under the parapet. Extend the actual returns, then ray-test from inside the vault as well as from the camera. All 593 checks pass after correcting the far ends. The geometry dropped from 37,568 triangles in D to 31,376 in I. All four captures use three calls including shadow and presentation. This is an isolated assembly with studio surroundings, separate from the M16 walk.

Three rounds of critique plus a final verification still leave the masonry below acceptance. Current judgments are 3.1/2.9 and 3.2/3.0. The image judge gives the base 1/4. Do not treat the best-aligned seams as a pass for the entire image. The Léon camera sees through the shortened barrel. A real connection to the span and lower quay must precede judging through-light or the contact with the apron.

## M18 · bringing the survey into the walk

Reprojected 751 and A73764X with the surveyed caps, fitted rail drift, a lower deck and nonzero plate roll. A shifted plate with roll changes both pitch and yaw on departure. An inverse-projection test now checks the centre ray on all ten plates. The reflection reverses roll as well as pitch. Re-established the solid slab plane at +25 cm, testing the slanted segments and their transverse offset. The camera diagnostics now read native controls, including withheld shoes and shell centres. Their RMS errors are 0.23% and 0.07% of plate width. The two old shop tripod heights had absorbed some camber. Correcting them and the SIEGEL panel height restored the window and lettering tests.

The first integrated frame hid most of the bollard and apron. The old ground plane continued over the new void. Moved the cut back to the sightline of the upper walk and moved the lowered walking bookmarks with the apron. Two reviewers found the open end beside the terminating iron, an extra projection from the pylon and an unresolved upright. Turned the bolsters into the bearing, adjusted the pier and built the visible return of the pipe. Evidence and limitations are in research/bridge-survey/iron.md and research/north-landing.md.

The full district gave the ledge 52% of face brightness against 27% on the scan. W2 relative light RMS 0.131. Extracted the shop shadow filter so a 1024 square light frustum can also resolve small reliefs on this separate static mesh. The frustum is updated on sun direction changes. The first material clone accidentally inherited the atmospheric shader twice when its source was wrapped after binding. Capturing its compile hook at binding fixed the WebGL error. W4 ledge ratio 26%, RMS 0.063. Original diagnostic untouched. Run npm run compare -- --west then .venv/bin/python research/bridge-survey/portal/judge.py .test/comparisons/751-stone.png. The first integrated checkpoint passed 170 CPU tests and built locally. The base, far wall, adjacent roofs and shadows still need attention. No visual pass.

### M18 · closing the passage and reviewing it in the full scene

The open space below the deck is now connected. Grazing rays found 824 leaks at the first vault junction. Closing both annuli corrected all 2736 rays. Foreground checks caught a floating sign shaft and eight unsupported brace ends. Added regression probes after sinking them into their supports. The apron had two surfaces at the same elevation. Grading the paving reduced the fraction of pixels that changed under a tiny camera move from 5.59% to 0.19%. The skewed rail could also trap a reverse walk from DELZA. Projecting motion along the rail restores the walk in both directions.

[Three rounds of reviews, image scores and limits](research/bridge-survey/portal/integration.md) record the W2 to W8 changes. The weakest crop diagnostic has reached 3/4, while independent walking reviews remain below acceptance. Direct comparison links preserve the selected plate, zoom and centre. Test the centre after browser clamping. A centre of 0.815 lies just outside the image at 2.7× zoom.

Trimmed opaque shadow work and checked the saved and fresh shadow maps at 26 views each. No pixels changed. The small upper transom reflection changed at most six pixels by a single channel step at 1440 × 900 across twelve checks. W8 moving tests gave 59.1–59.8 fps with zero new shaders across five routes. Separate GPU timing queries and city construction still exceeded their targets. Rejected a slower array rewrite, retained a simpler zero-angle matrix and shared colour path after the team verified matching transforms and colours on 42,720 instances. The palette is discarded after each upload.

### M18 · published review build

[2746928572d0](https://github.com/simonlast/paris-exposition/commit/2746928572d0) passed 174 local tests and [the Pages check](https://github.com/simonlast/paris-exposition/actions/runs/50625914389). Local QA originally exceeded the instrumented river sum at 18.71 ms and the avenue motion p95 at 22.8 ms. Seven of the first eight long gaps fell in the opening quarter-second of movement. On a separate run the same river trace reached 16.33 ms and the avenue p95 reached 18.6 ms. Retain both sets of numbers.

On Pages, 33 poses opened, all ten pairs appeared on desktop and touch, and 80 viewport checks passed. Walking backwards from DELZA crossed the skewed rail approach. The five movement routes recorded 58.8–59.8 fps, p95 at most 18.9 ms, zero movement shader compiles and a worst gap of 48.1 ms. The DELZA whole-frame run completed at 59.63 fps, median 10.94 ms on the GPU. The river pass sum median was 15.87 ms. Release QA returned a failure on the separate DELZA contact timer, 5.21 ms against 5.00 ms. The budgets remain unchanged.

Departure from all ten cameras on desktop and all ten on touch passed without browser errors. The isolated Pages pass profile brought median contact time to 4.91 ms, while scene time rose to 8.82 ms and the sum reached 17.32 ms. Neither run clears all the timing limits. The next profiler records a GPU completion fence in both modes to expose any queue building up during the separate queries. It leaves the original budget checks intact.

## M19 · diffuse transfer and shadow sampling

[Light transfer](research/bridge-survey/portal/lighting.md) for the southwest opening uses five exchanges between 1,920 patches. The initial approximation to the two adjacent faces at the bottom admitted too much energy. Integrating the common edge removed 112 invalid rows. The runtime sample replaces local diffuse lighting under the vault. It has no baked direct shadow. A ray check of the northern floor found an entirely separate problem. It still used the 16 m straight section as the distance to the opposite mouth. The two west floors now use their respective measured spans and meet the adjoining paving in one texture frame.

Independent L3, L6 and L8 reviews found a dark seam, excessive fan depth and two different sampling artefacts. The L8 light residual was 0.022 and 147 of 148 registration probes were found. [The wall test](research/bridge-survey/portal/stripes.md) confirmed a 104.7 mm period predicted by the local shadow texel size. Improving the angular bias alone fixed that wall but left a high-frequency pattern on the lamp base. Test the full bilinear footprint against both. Independent [board measurements](research/bridge-survey/portal/board.md) point to a contrast error at the timber ends. Keep the measured width and turn.

A sightline through the centre of the arch ended against the provisional 1.57 km ground box about four metres past the far mouth. [The southeast landing](research/bridge-survey/southeast.md) extends the low walk to plot 54. The straight upper parapet, tree depths and sloping return are estimates constrained by the plan and the modern surface. The visible building footing beyond remains provisional.

The first integrated geometry run rejected a missing upper joint. The crown taper had changed the plane of the last measured bed by 8.5 mm. Starting at the measured bed restored the eleventh registration, with no change to the test. L9 passed 176 CPU tests. The filter footprint reduced the plinth spectral peak from 1.214 to 0.028, and the periodic wall component from 1.677 to 0.034. A boundary check still failed at the end of the lower sill. At half-size column 564 the ray moves from the outer face to a wall 23 mm farther back. The light field is too coarse to account for that contact. Added the projected solid angle of the lip to indirect light on the receiving wall. L10 recovered all 17 boundary points. Light RMS 0.024, 147 of 148 total registrations, no category below 3/4. The technical and aesthetic reviews remain open. The southeast apron also exposes a small bright strip of the provisional embankment under the iron in Léon.

### M19 · Pages verification and next priorities

Published [33977a4cf238](https://github.com/simonlast/paris-exposition/commit/33977a4cf238) through [the verified Pages workflow](https://github.com/simonlast/paris-exposition/actions/runs/50627393975). All 176 unit tests, assembled geometry and lighting checks passed locally. The 33 shared poses and 80 live layout checks passed. Final L10 feedback on the southwest opening ranged from 3.5 to 3.6 for technical agreement and 3.2 to 3.45 for visual quality. The [complete ten-view review](research/reviews/M19.md) shows why this small cut cannot stand in for either river photograph.

Both local and live QA exited nonzero on performance. All five movement routes passed on Pages, including the reverse approach from DELZA. They held 58.6–59.8 fps and required no shader compiles. The longest gap on the river turn was 51.7 ms. The live DELZA whole-frame GPU median was 10.47 ms, p95 14.06 ms, with completion at 59.68 fps. The separate pass profile reported 8.58 ms for the scene, 5.26 for contact and a 16.71 ms median sum. All three exceed their budgets. For the river flight the 165 frames contained 3704 ms of separate GPU queries over 2753 ms of input. The pass sum median was 23.02 ms despite a 16.7 ms median interval. There is no completion fence on that river trace. Attribute the difference before reducing quality. Preserve the budget and investigate why preparing windows costs 4.41 ms at the median over the river.

In Léon, one region under the arch is too bright while a nearer control already agrees. A diagnostic isolated reflected green from transmitted and scattered light. The dominant term is reflection. The [independent ray calculation](research/bridge-survey/water/README.md) gives a first estimate of the visibility of the underside as unresolved waves flatten. It does not explain the entire dark stripe. Test integrated slope variance against a planar control before changing the water.

Verified all 20 desktop and touch camera departures with no browser errors. Each of the ten direct comparison links in the review opened the correct plate and original scan on the live build. Keep each new pair set with its own outline and lighting JSON. Old JSON in a reused output folder proved misleading during the audit.

## M20 · foreground study

Rectifying [Rol's photographed stair](research/bridge-survey/poiret.md) put the diagonal pitch at 0.15 m, with 0.875 m between tread edges. The first continuous screen looked closer but its two layers stood 9 and 20 mm clear of the backing. Corrected the embedment. The first stair fit accumulated over 100 px of drift at the upper end. Moving the cabin edge 0.385 m and preserving the measured repeat brought the eight control errors from 67.47 to 8.37 px RMS. None of the seven cabin apertures was removed. Nine treads and the precise upper edge are estimates. All 36 pots have contact. The boats together use 64,528 triangles and 20 batches. Three final reviews of the stair and bow range from 3.1–3.3 technical and 2.6–2.95 aesthetic. Keep the visible side opening, low rail, tread shadows, foredeck fittings and clipped shrubs open.

The [apron beyond plot 54](research/bridge-survey/southeast.md) previously met a repeating 6.9 m deck at a right angle. A new survey strip and the plan support a continuation with a slight taper. The trial reduced the bright pixels above 156 in the Léon subrectangle x1426–1464, y416–425 from 165 to 48. The plot footing itself is unconfirmed and remains visible.

The integrated study branch passed 177 CPU tests, assembled geometry, daylight and sky checks, the production build, desktop and touch browser checks, and five movement routes. The aperture tests still register 147/148 probes with light RMS 0.024, wall periodic RMS 0.034, plinth peak 0.028 and median floor transition 1.68 px. No visual acceptance. These changes are on the study branch. Pages currently serves M19.

## M21 · The limestone capital and the last iron bay

Enlarged the Rol scan from (6510,2430). The old square lamp cap had four vertices per ring with smoothed corner normals and inherited the casting’s rotation. Splitting the arrises and turning the table back onto the abutment gave a much better silhouette. It also made the measured right-hand shadow worse. The ratio between the shaded lip and the sweep went from 0.701 to 0.819 against Rol’s 0.385. Adding the table to the existing local sun map brought this to 0.736. A narrower throat, two fillets and projected sky visibility computed from the limiting tangent of each ring brought it to 0.387. The other face went from 0.934 to 0.850 against 0.926 and the leading pier is still too dark. Reproduce with `python research/bridge-survey/portal/capital.py .test/comparisons` after a west capture. These are relative display tones in the registered view. They do not establish material reflectance.

The first shader trial failed because it read the live material hook after atmosphere and shadow setup. Capturing the base hook before decoration avoids duplicate declarations. Turning off the distant shadow in an isolated test removed diagonal lines on the pedestal. Thickening the intersecting panels into the die removed that interference with both shadow fields active. The table uses one shared mesh geometry across three detail levels and its reflection. The renderer only needs one copy to cast into the arch map. The lens tests probe six native contour points and cast two April sunlight rays through the actual capital.

The [terminal iron study](research/bridge-survey/terminal.md) recovered a second elbow and moved three minor uprights using the two cameras. The last post still crosses the elbow too early. Lowered the skew return below the pavement after camera rays exposed a 13 mm penetration. In the [landing](research/bridge-survey/foreground.md) the five stays, four curling tips, diagonal jogs and thin reverse wires replace eight stays and disconnected strokes. The 18 mm board estimate fits the end silhouette better. Its bevel required a matching occlusion ramp. The shaft shadow is unresolved. Measured illumination coefficients on the vault now use the current hemisphere and the cosine-weighted upper panorama. The original fixed coefficients corresponded closely to April light, leaving the walk too dark. V5’s much brighter paving failed the moving-light shadow check at 0.040. V6 with mean linear albedo near the bake’s 0.29 still gave 0.053. The active sky in V7 gives 0.056, inside the existing 0.055–0.11 interval. Shadow width 1.79 px and position error 0.95 px. The wall periodic component dropped to 0.019. The assembled Rol test retains 147/148 observations, light RMS 0.024. The foot residual increased from 6.9 to 7.3 px. Keep it open.

The three successive lamp-base critiques by the same reviewer were 3.10/2.55, 3.15/2.65 and 3.40/3.05 for technical agreement and aesthetics out of four. Another final inspection gave 3.30/3.15. The tighter silhouette and real shadow helped. Baluster spacing, the first support and the diagonal grain still look synthetic. Quay iron 3.15/2.95, landing rail 3.20/3.05. The full photos contain substantially more unmodelled detail. No acceptance.

### M21 · Measure complete frames over the Seine

The DELZA transom refreshes across the river. A conservative pane mask and a back-face test saved 111,200 submitted triangles and seven draws near X −103. Pixel readback matched in the mirror and main view at 28 cameras. Three complete-flight medians with the change (12.26, 13.27 and 13.12 ms) failed to improve on the original (10.80, 8.55 and 12.81 ms). Deferred that code. In a separate diagnostic, holding the entire transom every other pair of frames saved 0.94 and 0.72 ms at the median of two runs of 41 quartets in opposite orders. All 82 quartets were faster with stale pixels, but the measured effect is far smaller than the earlier 4.41 ms window pass timer suggested. The actual mirror stays live.

Both river runs now insert one completion fence at key release, following the DELZA approach test. Capture the whole query separately so a pass-boundary effect on the tile renderer cannot be confused with sustained end-to-end latency. Retained the existing pass caps and added the independent whole-frame gate at 57 completed fps, median GPU 16.7 ms and 21/34 ms p95/p99 intervals.

### M21 · release verification

[Pages run for dd82d3081720](https://github.com/simonlast/paris-exposition/actions/runs/50630992163) deployed. On this machine the 182 unit tests, geometry and transfer checks, browser interactions, registered pairs, glass, orbs, sky, shadow and all local motion routes passed. The live client also passed the 37 saved links, the 80 layout checks and the functional checks. All twenty archive departures passed without browser errors on desktop and phone layouts. The release missed performance targets. On the M5 the DELZA full-frame median was 10.57 ms locally and 11.61 ms live, with 59.16 and 59.02 fps through the release fence. The corresponding separate contact timings were 5.21 and 5.61 ms, and the sums 17.34 and 18.14 ms. The river full-frame median was 8.50 ms locally and 10.75 ms live at nearly 60 fps. The separate sums were 15.95 and 19.90 ms. On the live backwards walk the 95th percentile reached 21.7 ms, above the 21 ms requirement. Four other walks passed. Performance remains open.

Alternating timing boundaries over the same approach in groups of four frames gave a median difference of 5.35 ms between summing scene and contact and measuring both in one query. Keeping earlier pass queries and changing just this last boundary still changed the sum in all 41 groups in each order, by medians 6.20 and 4.92 ms. The joined interval cost only 0.55 ms more than the isolated scene in a third comparison. These timings cannot reliably assign that extra cost to the final shader. Keep the original thresholds, use complete frames for comparisons and check frame intervals on real walks.

### M22 · sculpture, illumination and distance

The [lower landing ornament](research/bridge-survey/bollard.md) compared badly at the waist and head. The first change fixed the broad taper. The second recovered the octagonal foot and the return of the shoots. The silhouette fits the measured widths to 6.1 px RMS, down from 37.3, with the triangle count unchanged. The tip remains roughly 25 px left of the scan. The [short iron garland](research/bridge-survey/garland.md) is present at the two western corners. A crude first projecting block was too dark, the second hook had a partial gap and the third curled tip folded through itself. The fourth has a closed profile and the attachment meets the masonry. Both registered angles have rays through and above the swag. The earlier garlands still look inflated beside the later close photograph.

The finite pavement outside the arch reflects light back through the opening. Intersect vertical strips of the aperture with the oblique quay edges, far end and soffit. Integrate projected area in height and sample the diffuse sky at the centres of the subdivisions. Eight subdivisions left 0.0041 peak error against 96. Use 32 and check both axes with finer integration. The model ignores the shallow dip of the paving and shadows on the open apron. No extra runtime sample or lighting volume. The sky symmetry check now runs before this asymmetric source is added. Keep a separate monotonicity check on the actual floor. In the first trial the right interior rose from 0.19 to 0.20 against a target of 0.21. The interior crown went from 0.16 to 0.17 against 0.14, so it still needs review.

Reducing distant passage geometry removed about 96,000 submitted triangles on the river route. Even with projected deviation below 0.16 px it changed an arch shadow by 117 levels. Rejected. Instead store unit normals in signed 16-bit components after accumulating them at full precision. This saves six bytes per vertex on the ironwork. Check every direction against its unpacked counterpart.

The existing district memory check omitted the iron assembly. Measured it separately just like the lamps. The M21 iron used 7,252,164 bytes of backing storage, including unused generator capacity. With the short return and smaller normals the three layers share 6,483,024 bytes across both sides. Set a 7 MB ceiling on this group. The 40 MB district and 10 MB lamp limits are unchanged. The combined landing, bridge and apron retain 147 of 148 observations, the 1.3 px course error and 0.024 light error. The walk shadow width is 1.78 px and the floor ratio 0.058.

### M22 · successive carving and visibility trials

[Compare the rounds](research/reviews/M22.md). A later frontal control reveals different shell arrangements on either side of the mask. Early leaves looked like ridged strips, the spirals like bolts. The second and fourth versions broke up the short return. The fifth restored its contact and a misplaced lip. The sixth curls the lower edge and projects the spire into the light. Twenty-five surface rays check the alternating motifs. No extra draw. Recesses still read as polygonal and the foil coverage remains uncertain.

The [local visibility bake](research/bridge-survey/access.md) initially darkened the entire balcony panel by sampling buried corners. Sampling the interiors helped the panel but lost the backing under applied trim. The third bake moves sites away from short-range blockages on broad flat triangles. The panel and its backing in the balcony crop now measure 80 and 93 green levels against 81 and 98 without the field. Sixty-four ray probes now guard the two surfaces on the 32 posts. Allocated ironwork geometry totals 6,683,861 bytes with the new field. The offline solver runs from the same packed geometry as the renderer.

Rejected a [split reflection model](research/bridge-survey/water/slope.md). Integrating the spread of wave slopes against the arch gave a better geometric estimate of the obstructed light than three fixed samples. The first attempt reflected the bridge onto water behind the span. The second removed most of the wedge but left a broken line, an overbright centre and a minimum 19 rows too low. Retained the live water treatment.

### M22 · shaft depth and the first backward steps

The [seventh revision](research/reviews/M22.md) leaves the flange width fixed and recesses the shaft by 20 cm, using Léon to check a change fitted in Rol. The rendered clear interval went from 143 to 159 pixels against 165. The [tests](tests/ironRelief.test.mjs) also check the adjacent support. Added close views of the shells and landing finial. The initial snapshot requested 4.25× while the control displayed 4.3×. Requesting 4.3× fixed the mismatch. Verified both shared URLs by reading back the clipboard.

In the first local QA run all five walks passed. Independent whole-frame medians at DELZA and on the river were 11.88 and 10.29 ms. The pass profiles missed the scene, contact, sum and city construction limits in one or both runs. The first frames on the live M21 backward walk were costly. A higher part of the deck covers the Seine near midspan. Intersect the frustum with the river strip, bound the resulting ray crossings at the crown and keep the existing conservative rule elsewhere. Only use the extension outside the street mirrors and below the transom. Checked 60 direct and shadow views and 21 view transitions with identical rendered pixels. At the starting position this eliminates 127 draws and 436,040 submitted triangles. This does not establish a constant time saving. The new backward run was 60 fps, p95 18.4 ms and worst 36.7 ms. The integrated build passed 189 tests, transfer checks and desktop and touch navigation.

### M22 · live verification and tool corrections

[Pages deployment of 90d045e7125a](https://github.com/simonlast/paris-exposition/actions/runs/50633716206) succeeded. The local and live clients passed the 39 saved links, including the two new crops. The first local timing analysis stopped because three frames omitted the river behind the crown. The test harness now records whether each river submission began. It measures the stage on submitted frames and includes all frames in the totals. A missing timer on submitted work still fails, as do a contradictory timer and a route with no river samples. Seven timing tests pass. The corrected harness ran the two local DELZA traces again and the full live suite. These are test changes only.

On the M5, local whole-frame medians were 10.75 ms on approach and 12.45 ms over water, with 59.25 and 59.80 fps through completion. The local pass profile missed contact and city setup with 5.01 and 101.1 ms. On the live build the whole-frame medians were 10.16 and 11.18 ms, with 57.81 and 59.66 completed fps. The live pass sums were 15.66 and 14.81 ms. Scene 8.20 ms, contact 5.19 ms and city 103.7 ms exceeded their separate limits on the approach. The five live walks passed, including backwards at 60 fps, p95 17.3 ms. The river turn still had a 45.9 ms outlier. Local and live results vary between runs. The performance gate remains open.

### M23 · local displacement as a diagnostic

The global edge score dropped on the corrected posts. Added a [local displacement check](research/offsets.md) and measured the [full set](research/reviews/M22-measurements.md). Contrast can reverse between a printed photograph and the rendered day. The matching features therefore encode orientation modulo 180 degrees. A reverse check initially discarded upward shifts on narrow fasciae. Clip the search to complete windows on either side. A second synthetic control with a 64 px repeat slipped through as a perfect match to the wrong bay. Looking for competing peaks at twice the allowed displacement catches that example. Longer periods can still alias. Six controls pass. Always report the regions without usable evidence.

All 80 live layout combinations and all 20 departures from the ten live archive cameras passed without browser errors. The overall QA command returned 1 on the three performance limits above. The 21-view transition test passed independently.

### M23 · bearing and landing

The landing post was displaced independently of the rail. Moving it 92 mm along the coping and folding the lobes brought the native centre error from 24 to 2.8 px RMS over eleven levels and width error from 6.09 to 3.32 over thirteen. The local detector moved from −8 to −1. The foot remains too high by about 40 native px. The maker scored the result 3.6/3.25 and the other reviewer 3.4/3.0. [Measured sections](research/bridge-survey/bollard.md).

The [steel trials](research/bridge-survey/steel.md) exposed unsupported ends. The first repair seated the tip, the second lifted the lower channel 210 mm and restored its lips, the third seated twelve ends 23 mm into the shafts. A CPU test checks all twelve. Channel error fell from 38.6 to 18.8 px RMS. At 512 px, raw F1 rose .723 → .731, corrected .349 → .356. The lower lip is still too dark, one rod slopes incorrectly and post centres miss by 26–37 native px. The independent reviewer scored the three repairs 2.7/2.5, 3.0/2.8 and 3.2/2.9. The maker scored the last 3.5/3.2. Both details remain open. The combined build passed the CPU and visibility suite, four links and 21 transition checks.

Six interleaved startup trials with identical output found only 0.28 ms median elapsed and 0.75 ms CPU improvement from packing and reusing scratch arrays. Kept the simpler implementation. The baseline spent 30.74 ms on architecture, 27.90 on the bridge, 22.28 on lamps and 21.23 on trees. Optimising a single buffer cannot recover the whole shortfall.

### M23 · light on the iron foot and the Lina display

In both later photographs the bright shoe widens toward the rib. Reusing the fan from the capital had reversed its silhouette and turned the broad face away from the light. A new flared relief sits under a projecting ledge. Reviewed both registered cameras, the span and an oblique view, including a check for a hollow underside. All fourteen feet passed the flare and support tests. [Dimensions and highlight probes](research/bridge-survey/steel.md#the-bright-foot-below-the-upright). In Rol the bright percentile is close, but midtones are still low. The three reviews were 3.4/3.1 for the shoe, 3.3/3.2 for the shoe and 3.35/3.05 for the wider ironwork. The continuous relief along the rib is the next clear error. Two independent traces point to three repeats per bay where the mesh uses four.

[The A47154 trials](research/lina/README.md) separated the movement of the sign from errors in the surrounding architecture. Lowered the physical letters, set the backs against their support and fitted the strokes, then recut the diagonals. Two earlier sets of opposing bevels actually crossed. Insetting before clipping keeps a short return from folding over. Swapped self-lit lettering for reflected light. The first jamb repair still left the L clipped because a perpendicular wall extended beyond the carving. Restoring the shared setback exposed the foot without losing the occlusion of the upright. Three nearby eye positions saw the whole L. The independent fine-outline diagnostic improved from 28.6 to 60.8 and the broad light measure from 52.8 to 84.9. The scan and outline measurements reuse one photograph.

A small, geometry-derived sky field captures the contact of each character against the backing. It took about ten seconds offline on this Mac and occupies 27.4 kB. The final stroke error is 0.54 px RMS across 37 observations of ten features. The fascia moved through 3.5/3.1, 3.45/3.1 and 3.7/3.3 across three review stages. The latest full view was 3.0/2.7. The display, reflections and distant skyline are weaker. Keep the scene open. All 195 CPU checks, desktop and touch journeys, 21 river transitions, the new inspection and walk links and three bridge links passed locally before the full timing runs.

### M23 deployment and timing

[2a24498bfff6 deployed](https://github.com/simonlast/paris-exposition/actions/runs/50636410859). All 41 links survived loading and sharing back, including the two new Lina viewpoints. The [review](research/reviews/M23.md) compares the matched cameras. The complete [diagnostic table](research/reviews/M23-measurements.md) can now be regenerated with [one report command](research/offsets.md). No visual promotion.

Whole-frame medians at DELZA and over water were 11.65 and 12.67 ms locally with 59.52 and 59.67 fps through completion. On Pages they were 10.52 and 10.21 ms, 59.14 and 59.63 fps. The instrumented sums were 16.49 and 19.71 ms locally, 16.72 and 16.95 ms live. The separate DELZA contact and city limits missed both times, 5.83 and 104.3 ms locally and 5.50 and 102.1 ms live. The local river turn p99 was 34.6 ms, live 34.3 ms against 34. The live maximum gap was 49 ms. Both QA runs correctly returned nonzero. The other four routes passed both times, including walking backwards at 60 fps.

### M24 · locating the hitch

The first CPU spike took 46.8 ms in the river submission even though GPU timing was 11.4 ms across the entire frame. The shader compilation counter read zero. Instrumenting common draw, buffer and query calls missed the stall. Timing all WebGL calls found getProgramInfoLog and getShaderInfoLog reading the driver logs when an already linked material first became visible. A compile-only test cannot catch that.

After compileAsync resolves, read the prepared programs’ uniform tables while still loading. The first lookup performs the program checks and caches locations. Retain all error reporting. M5 river turns in alternating order BAABBA, B with this change, gave worst CPU submissions of 10.9, 60.2, 52.6, 9.7, 4.7 and 42.5 ms. Shader preparation medians were 133.9 ms with the change and 128.3 without. This heavy instrumentation is useful for diagnosis only. In a second run counting just the synchronous program checks and shader submissions, all five routes passed at 59.5–60 fps with no such calls during movement. River p99 was 22.6 ms and worst 38.8. The crossing still had a 45.3 ms outlier. The permanent test counts both types of work.

### M24 · shadow reach, scroll spacing and an independent camera check

M23 live follow-up completed all 80 layout checks and 20 departures from ten archive poses without a browser error.

The moving light map ran out below the bridge. A [projection of the deck](research/bridge-survey/deck.md) on the iron recovers the equivalent of 6,562 of 7,151 blocked rays in a 7,241-ray sample. All 90 clear rays remain clear. The near sample of 19,215 stays with the detailed shadow map. The distant span patch fell from 65 to 42 median grey. Geometry and continuity checks cover 10,400 slab corners and 1,201 fade positions. The bright band behind it belongs to the northeast bank, which needs a separate geometry check.

[Three rib iterations](research/bridge-survey/pitch.md) found a strong count match but poor light and dark agreement in Rol. Moving the casting in depth helped both photos. A free camera then revealed a support corner coming through the underside. Seating each foot along the slope fixed that. The shared ironwork retains 103,936 triangles and drops 4,089 vertices. All 24,312 open-edge probes sit in the plate. The maker scored the near work 3.1 technical and 2.5 aesthetic, the independent review 3.3 and 3.0. The gilded turns and crests are still faceted. No visual promotion.

Four [later camera fits](research/bridge-survey/cartouche/README.md) and the sparse survey give an initial scale for the missing central ornament. Nose and chin cross-checks miss by 22–93 mm. Hands and feet fare worse. Keep the study separate from visible geometry until the evidence supports it. The portable fit and both repeat tests reproduce locally. All 199 automated unit checks, desktop and touch journeys, seven selected links, the extended shadow walk and 21 river transitions passed before the timed suite.

### M24 · live and timed

[1b4c75c0e405 deployed](https://github.com/simonlast/paris-exposition/actions/runs/50638397786). The 43 links, desktop and touch, 80 viewport cases and ten pairs passed. No motion route logged a new shader or diagnostic read. The five live routes passed at 58.8–60 fps. River p99 fell from 34.3 to 20.1 ms and the maximum from 49 to 38.8 ms. Backwards p95 was 18.4 ms. Crossing still had a 48.1 ms frame. Local avenue p95 missed at 23 ms.

The timing command still returned nonzero. Measured through the GPU fence, DELZA and river delivered 59.92 and 59.71 fps on Pages and 58.49 and 59.73 locally. Whole-frame GPU medians were 10.42 and 13.49 ms live, 12.42 and 11.82 locally. Timed pass sums were 19.26 and 21.58 ms live, 21.24 and 20.06 locally. Live DELZA scene, contact and city cost 8.97, 7.32 and 102.9 ms. Preserve the original limits while isolating submission and resolve costs. The warm-up removes one measured stall. It cannot fix every missed frame.

All 20 departures from the historical cameras passed on desktop and phone with no browser errors.

### M25 · opening the western bank

The previous slab obscured ten of twelve [trestle probes](research/bridge-survey/plot55.md). The complete district obscured all twelve. Opened a 75 m lower promenade, measured the dip against the survey, moved two boat approaches and seven trees to solid upper ground and kept the remaining seeded positions. Trial one exposed a seam along the exact western edge. Trial two left 10.5 cm open at the opposite join. The third backs the surface with overlapping slabs and turns the last edge down. The visible rear crossing then missed two measured diagonals by 21.18 px. Two fits reached 1.60 px. Only the shorter front bay leaves the first post at the hall corner. Shallowing the fascia kept all twelve first hits on actual diagonals. The projection into the June view remains uncertain.

In [June](research/bridge-survey/june.md) the off-axis tower position exposed a 200 m map error. Revised the direction and checked the new projection with the tower withheld. Traced the braced promenade rail and the missing blue gangway, opening both the rail and the planter across the sloping threshold. The independent review caught the early termination of the rail. Seven more intervals sit on an extension that stops just before the April coping. The survey checks verify all three gangways. The June and May screen positions agree much better horizontally than vertically. Omitted unreadable poster graphics. Trial five had visible gaps at the shrub roots and a diagonal paving pattern on the screen. Widened the low sprays and confined that pattern to upward faces. Moorings fine agreement went from 38.5 to 42.2. The full Invalides plate stayed at 48.7.

[North gate](research/north-landing.md) contrast RMS fell from .067 to .038. Removed concealed triangles and used the space for the [gilded eyes](research/bridge-survey/rib.md). The first turn made a strong gold V. The second hid it behind a sharp point. The third shortened the turn and smoothed the lip. Full Rol repeat agreement rose from .081 to .381, but the tight window only reached .052 and Léon moved from .549 to .538. The closest reviewer estimates remain around 3.2 technical and 2.9 aesthetic. No scene acceptance.

An agent wrote the prepared model file through a scratch symlink. The contents matched the planned change byte for byte. Removed the write path. Future scratch variants must use standalone files at every write destination.

### M25 · live review and return-path diagnostics

[Deployed aa10eb82ef94](https://github.com/simonlast/paris-exposition/actions/runs/50640604372). Local check passed 200 tests. All 47 public links round-tripped, including the three new western views and north grille. Both desktop and touch passed. The [adversarial reviews](research/reviews/M25.md) and [full table](research/reviews/M25-measurements.md) keep all ten cameras open. May moorings fine agreement went from 38.5 to 42.2. Only eight of 63 windows matched reliably. The width and light of the upper glazing, blank bank, open horizon and unresolved central ornament still dominate the wider view.

The frozen reverse flight compares 33 poses after drawing 322 frames. The original path dipped below the flight limit behind the quay. Moving the fifth bend 2 m toward the river kept every sample reachable. A red overlay marks where any channel changed by more than ten codes on return. The largest cluster, 938 of 576,000 pixels, lands on the gilded figure. Removing hysteresis from the static levels removed that cluster in a trial. The lamp and far shop fronts still differed. Preserve hysteresis for now to avoid toggling near a threshold.

Five live motion routes passed at 59.8–60 fps with zero first-use shader checks. Worst gaps remain visible at 35.8 ms backwards from DELZA and 43.3 ms while turning across the bridge. On twelve instrumented passes the first title or orb visibility mutation coincided with the longest gap. A separate compositing layer and leaving the walk button untouched failed to fix it. Holding the midpoint label shifted the delay to the next orb change. Browser tracing shows roughly 21–28 ms ahead of the animation callbacks in the affected frames. It does not identify the internal cause. A same-text idle write did not resolve it either. Avoid changing geometry quality or preloading a meaningless mutation on that evidence.

QA still returned nonzero. At DELZA and the river the whole-frame GPU medians were 9.90 and 12.79 ms live, 11.53 and 10.01 ms local. Live throughput through completion was 59.14 and 59.48 fps. The separate contact pass took 5.08 and 5.86 ms against 5 ms. Sum medians were 14.89 and 18.92 against 16.7. Local contact was 5.64 and 3.48 with sums 16.95 and 14.70. City setup also missed 100 ms locally. Keep these separate from movement pacing.

All 80 layout combinations and 20 archive departures across desktop and touch passed.

### M26 · the intervening iron shafts

The main lamp seats and principal uprights share much of the same leftward error. Keep the main axes. The [narrower uprights](research/bridge-survey/supports.md) at the three offset ends benefit from another 90 mm of setback. Widths of 35.7 and 39.5 px now compare with 36 and 40 in Rol. Their centres remain 48 and 41 px left. Removing the buried foot at these stations saves 144 triangles. The assembled crop improved from 38.4 to 39.6 fine, with no change to the primary supports. The new ray tests check the rib, fascia, collar and channel at these sections.

Trimming the conservative vertex capacities in the lamp builder cut reserved buffers from 9,115,416 to 7,681,608 bytes with the same 7,292,448 used. Sharing the glass would require managing a second construction dependency and did not show a useful cold-start speedup in the trial. Preserve the simpler version.

### M26 · the white hull and the northeast foot

[May and September evidence](research/bridge-survey/amours.md) supports ten arch bays with a 2.26 m pitch. The earlier twelve ran too close together. After removing the mean horizontal error, spacing RMS fell from 5.6 to 0.8 px. Mean displacement remains about 35 px. Preserve the calibrated hull stations and the end frames. The new low flight along the promenade is an exploratory sight line. The foreground guard occludes the side of the ship there. The dates of the fittings need separate scrutiny.

The first iteration kept the angular green clumps. The second grew seven overlapping foliage sprays and the third folded two over the planter edge. Their anchored roots and flexible tips use the grove's existing texture and clock. The physical wire guard, ten recessed openings, curved trough with twenty scallops across both sides, trim and vegetation bring all three ships to 64,376 triangles in 26 batches. One test mistook deck vegetation for trees ashore. Separate the supports and intersect the actual trough under every spray. Read the [independent critique](research/reviews/M26.md).

The [northeast landing](research/bridge-survey/northeast.md) opens the far passage, returns the masonry around the stair, seats the plinth and closes two gables. The original pylon probes are now over the cut. Retain their exact rays at walking height in flight, and add a probe on the remaining upper footway. Skipping one tree here shifted distant rooflines. Consuming the same random sequence restored the western crown positions. The bank shader preserves shadow from the continuous wall outside the active map. The new and old stone surfaces still meet visibly.

Local build, 207 unit tests, geometry and light data checks, desktop and touch, orbs, shadow transitions and five new bookmarks passed. The frozen route and 21 mirror transitions also passed before opening the low aerial route. Performance and live checks follow separately.

### M26 · public test at f7fb3fee2803

[Deployment](https://github.com/simonlast/paris-exposition/actions/runs/50643273129) succeeded. All 52 bookmarks, pointer and touch walkthroughs, 80 layouts and 20 departures passed. All five recorded live routes ran at 58.6–60 fps, including 60 backwards, with worst intervals of 34–46 ms. [Ten views and 28 details](research/reviews/M26-measurements.md) include 39.6 fine for the ironwork and 42.4 for the May moorings. That leaves only 10/72 and 8/63 windows with confident registrations. None accepted.

Keep the timing failures. Whole frames locally cost 12.16 and 12.76 ms median GPU at DELZA and the river. The DELZA p95 interval missed 21 ms. City setup took 107.4 ms against 100. Separately instrumented pass sums were 15.55 and 20.22 ms. Live DELZA fell to 55.93 completed fps and p95 frame GPU time rose to 24.93 ms. The live river frame median was 8.54 ms. Separately timed pass sums were 18.78 and 18.83 ms, contact 5.11 and 4.52 ms. Keep real input pacing, frame completion and per-pass attribution separate.

### M27 · spatial filtering and the edge of a planter

A distant guard projects to only 0.17–0.26 pixels per wire. The seven trials compared motion and fidelity separately. The softest cut the fraction of unstable tiles on the vertical sweep from 43.72% to 12.27%, but retained only 70% of the target contrast. Reject it. Integrate the two edges with a tent filter in screen space. An independent projection audit found up to 0.193 px centroid drift at a grazing angle. Cancelling perspective interpolation brought that below 0.01 px. The integrated camera test reports 15.32% unstable tiles and 87.66% reference contrast for the distant net. The mean absolute error is 5.42 levels against an unfiltered 10× control. The remaining flicker includes chairs behind the guard.

A single repeated sky field produced a false shadow at the last fan, then an abrupt line across an otherwise continuous panel. Trace the actual ten fans, trough and short landing end, unwrapping the two ends separately. Moving the join to the end window and aligning the two strips gave identical samples through five mip reductions and a maximum difference of 1.25/255 after six. The field is 29,896 bytes. All three ships remain at 64,376 triangles and 26 batches. No shadow, plant or wire is copied from the reference image.

[Plot 55](research/bridge-survey/plot55.md) now has recessed doors, through glazing and a measured rhythm under the roof. The far right highlights in May are still unexplained. The stair skirt now covers the tapering opening over the landing. The complete geometry test revealed a stale bound on a deformed Primavera part and now checks the retained and intermediate allocations separately. Before the lamp trials, assembled backing storage was 62,236,688 bytes and cumulative intermediate geometry 18,252,932. Regenerating the shelter field after a panel order change fixed the stale geometry check. All 215 CPU tests, the rail comparison, assembly and light checks and desktop and touch interactions passed.

### M27 · Southwest lamps, bridge shade and cross-checks

The [independent glass review](research/reviews/M27-glass.md) records four rounds. The first glass trial admitted a sharp grid of buildings through what should be a pressed pattern. A second restored the glints but lost the size of the central button. The modern B photograph gives 47–49 peaks in 78 of 81 trials, centred on 48, and a button roughly a quarter of the pane width. Model the broad bulge and button in the mesh, then integrate the flutes in its normal and transmission calculation. Narrow panes, flared skirts and side bowls have distinct responses. The apparent rear cage comes from the local ray direction and the ring section. The cap and seat limit the far intersection. The modern photographs inform construction. They cannot recover exact period optical properties.

Eight stays replace the solid socket. Shell clips, shelves and a folded finial take their proportions from the oblique and frontal studies. A second reviewer caught an 8 mm metal protrusion through a groove. The new cap rays intersect the offending section, which a vertex check missed. A separate experiment with the contact pass disabled identified the distant wall as the source of false horizontal marks across the lamp. Writing the pane's depth fixed those marks while retaining contact shading. The sculpture itself still needs work.

[Under the bridge](research/bridge-survey/access.md) the 65 cm visibility radius omitted the 40 m deck. Evaluate the open angles beneath the raised road at the original quadrature sites. The offline version kept interior detail and avoided two extra angle evaluations for every shaded fragment. The [key study](research/bridge-survey/cartouche/relief.md) adds 37 stereo landmarks, 105 frontal samples and 65 clearance probes. Toe depths differ by more than a metre. A mirrored figure or flat shield would fail these controls.

The [boat review](research/reviews/M27-boat.md) caught a 6.6 mm gap under the top slat of each chair. Continuing the rear support along its existing slope gives all 480 contacts across 60 chairs. All 240 feet already touch the deck. The deck composition and shadows remain weak.

The new affine bounds calculation uses the coefficient signs in each row to choose the corners attaining the two extrema. Checking 42,110 instance transforms against the original eight-corner calculation gave identical bounds throughout. The isolated operation got cheaper. Assess total scene setup independently.

A replay on the 31,046 city transforms saved only 0.05–0.30 ms after warmup. Cold times depended more on ordering than method. The local browser still took 107.6 ms in the city stage. Keep the exact corner calculation with its negative-scale, shear, LOD union, partial batch and 1 mm margin regression. There is no demonstrated improvement to total startup. Further changes here are low priority.

Local M27 QA passed the 218-test suite and browser interactions. The extra static bounds regression also passed independently. DELZA and river whole-frame GPU medians were 11.68 and 10.47 ms at 59.15 and 59.66 completed fps. Separate GPU pass medians totaled 16.88 and 15.00 ms. Keep DELZA contact 5.61 ms, total 16.88 ms and city 107.6 ms open. The five input routes averaged 57.1–60 fps with no new shader compilation or synchronous program checks. The avenue missed the p95 gate at 22.1 ms. Backwards reached 60 fps with a 34.5 ms worst frame. The garden hit 54 ms. The aggregate QA exit was nonzero.

## M27 public check and the next studies

The [Pages deployment](https://github.com/simonlast/paris-exposition/actions/runs/50646884933) served a0545b8c3a79. Reopened all 55 shared links in Chrome. Desktop and touch controls, ten keyboard comparisons, scorecard, orbs, shadows, window reflections and weather passed. The [camera survey](research/reviews/M27-measurements.md) covers ten plates and 28 enlargements. Across all cameras the best full edge agreement is 78.8 but only 15 of 54 independent patches match in that frame. The lamp close-up improves from 42.5 to 45.4, with eight of 153 matches. That leaves most local form unresolved. Keep the visual gate open on all ten.

Live timing returned nonzero. Whole-frame medians were 11.89 and 11.94 ms on DELZA and the river at 58.98 and 59.86 fps through completion. When timed separately, the contact medians were 7.82 and 3.91 ms. Pass sums were 18.18 and 18.84 ms. The approach missed the 100 ms city setup budget at 105.4 ms. The flight missed 4.5 ms for river reflection at 4.53 ms. Keep the same budgets. The assembled CPU geometry required 61,330,792 live bytes and 62,265,128 bytes of allocated buffers. This counts geometry, not texture, GPU or process memory.

All five live motion routes passed at 59.1–60 fps with p95 intervals of 17.4–19.8 ms. Keep the 41.4 ms worst frame on the garden route in view. No new shader compiles during the routes. Checked 80 viewport and plate combinations and walked away from each archival camera on desktop and phone, with no reported browser errors. Read the [independent landing review](research/reviews/M27-west.md) before the next pass. The roll ends, north bank fittings and incorrect light at the inner edge need more work.

### M28 · Empty mirrors

A shop row occupies a much larger box than its 12 or 13 glazed panes. The precise test already visited every pane, then rendered the whole row when none could contribute. A completed empty scan now omits that pass before allocating a new target size. Unknown geometry or a near-plane crossing still requests every potentially visible reflector. The next frame checks both rows again.

Run `npm run test:visibility`, then build and run `node tests/performance.mjs --oblique=east` and `--oblique=west`. All 64 paired colour or depth-refresh frames were pixel identical with culling disabled and enabled. Compared with the M27 deployment, the local east walk reduced median calls from 598 to 391 and triangles from 1,910,361 to 1,549,428. West fell from 750 to 667 and 2,795,905 to 2,656,879. The median CPU time in street mirrors changed from 1.2 to 0.0 ms east and 1.5 to 0.9 ms west. The 0.8 s traces start at x 4.7 and −7.9 respectively, z 0, yaw 60°, pitch −3°. Local and deployed frame counts and sample positions differ. These diagnostics do not establish a citywide gain or replace release profiles.

### M28 · Deck height and both landings

The new fixed views in `npm run compare -- --west` use the same 1440 × 900 viewport as the [deck and glass review](research/reviews/M28-deck.md). Two new paired crops also measure the central arms before any new bronze is accepted. The [independent study](research/reviews/M28-west.md) refers to an experimental setting, omitted from the M28 release. The surrounding figures account for much of the missing silhouette.

The first group of chairs and tables had all its feet on the deck but looked weightless. In the model both restaurant decks lie outside the main sky grid. Integrate short-range sky visibility on three horizontal receivers with 48 directions at 32 samples per metre. Within 1.05 m this includes chair seats and tabletops. Omit moving leaves. In the shader the same material serves all three decks, without paving joints. A one-sided mesh rendered from both sides preserves the parasol underside and releases enough triangles for 24-sided tabletops. The final assembly uses 64,856 triangles in 31 batches within the existing boat limits.

The deck test projects each of 296 chair feet and 30 central pedestals onto the actual surface and compares sky access with the surrounding 7 cm ring. A blank image, uniform darkness and a shift of two texels each failed. [Léon's photographs](research/bridge-survey/furniture.md) resolve the horizontal rails, open backs and canopy sizes better than individual seat positions. Rigid hem shapes and the far yellow canopies still need work. A duplicated gangway post disguised a missing one on the adjacent boat. Count physical contacts at each end rather than just checking the total count.

The source of the May detail regression was the hall. Changing wire or the planter shading in isolation left fine agreement at 41.5. The older hall gave 42.6. The revised [clerestory](research/bridge-survey/plot55.md) keeps the through view with a lighter rear return, dark subdivisions in the lower panes and a weaker eave contrast. The combined trial reached 42.2. Window contrast remains compressed. A low view exposed a protruding cut at each trestle. Test the eight actual corners of all eight diagonal ends against the receiving timbers. The rear brace registration is 2.05 px RMS.

The [north landing](research/bridge-survey/north.md) gains a board, bollard and short rail from two camera projections. Keep the unidentified inscription blank. The [southwest roll trials](research/reviews/M28-landing.md) found excess shade masked a continued flat inner surface. Keep the 69 mm roll with a quarter ellipse at the end of the reveal. It trades a little registration for stronger relief. The darker background is still unresolved. Between the measured rings of the finest glass, cubic interpolation rounds the square solar highlight. The more distant historical image remains unchanged.

Rechecking the human-facing links revealed that the test camera could fly to the tables where the public camera could not. Use the same berth transform in both. The two new low corridors allow a seated group to be inspected at eye height. A reviewer then found two failures. Rounding the floor for a URL could invalidate a correctly shared camera. Intersecting the actual cloth triangles with the eye plane found the lower red skirts intruding on one boundary. Round the floor once and reserve clearance from the cloth. Keep clear of the north bollard too.

Local tests on the assembled release passed all 228 CPU checks and desktop and touch controls. Opening the seven new or changed bookmarks and sharing again returned the same camera, including both rounded minimum heights. In the first QA pass all five motion routes completed at 58.3–60 fps. DELZA and river whole-frame GPU medians were 11.71 and 12.41 ms, with 59.51 and 59.95 fps through completion. Timed pass sums were 18.89 and 16.05 ms. The DELZA scene, contact, total and startup limits still failed. The aperture optimization only reduces work in some views. It does not resolve the separate pass timing problem on approach.

The three short reverse sweeps were pixel identical at all 27 repeated positions. The long western sweep also passed all 33 retraces, followed by all 21 reflection transitions. The arch stripe test gave 0.017 RMS and 0.014 residual fraction. The final wall probes give light falloff 4/4 with relative RMS 0.026. The lowest geometry category is 3/4. Use 2560 × 1899 for the new May key crop. The older moorings crop retains its 1900-line chart for comparison with historical scores.

## M28 public verification and western metalwork

Pages published [38106c8c599b](https://github.com/simonlast/paris-exposition/actions/runs/50649614608). The public checks reopened 61 bookmarks, passed desktop and touch walking and sharing, the grid, scorecard, pins, shadow walk, reflections and weather, and captured the ten matched plates. The 80 viewport and plate combinations had no overlaps. See [measurements](research/reviews/M28-measurements.md) for coverage. Two new crops put numbers on the empty mounting for the arms of Paris. Fine agreement is 5.7 in Rol and 6.3 in Léon, with no accepted windows. These two crops should remain in the set even after the central galley improves. Both include areas occupied by the flanking bronzes.

The public QA run failed the performance gate. The DELZA approach completed 56.54 fps with a 29.1 ms p95 interval, despite a 9.46 ms whole-frame GPU median. A separate approach recorded scene 9.52, contact 5.81, pass sum 19.01 ms and city construction 106.7 ms. The river whole route completed 59.88 fps and the split sum was 16.2 ms. Of the five motion runs, the river missed its limit with 57.6 fps and 11 late frames. Backward travel from DELZA held 59.8 fps. The subsequent lighter approach benchmark reached 60.03 fps. Keep both results. The shorter run does not explain the delays in the release run.

I tested submitting adjacent depth reads earlier in the contact shader. Both versions agreed exactly across 11,193,345 pixels and carried identical geometry on the repeat route once a distant camera reset lamp detail before each pass. The first order gained 0.430 ms, the reverse lost 0.064 ms. Retain the original. The large sum from separate timing queries is a warning to profile the whole frame after every change.

The public camera test then walked away from all ten images on desktop and phone. All 20 departures succeeded without browser errors.

For the [distant bridge plates](research/reviews/M29-depth.md), setting the near plane to 4 m leaves over 13 m clear on Rol and 44 m on Léon. The measured hit counts stayed identical at 850,690 and 784,593. Walking needs 0.12 m clearance. Moving it for all cameras would cut off the nearest displays. Keep the limit with each plate and test both projection matrices on the first frame after a handoff. The two controls passed on the same Chrome run as the ten foreground measurements.

A bright gap beside the inner support remained after changing indirect light. At panel coordinates 529–555 by 788–801 in the passage comparison, Rol averaged 24.79, the first support 68.37, and the light-only trial 68.23. The longer bearing gave 55.13. It screens a lit part of the arch lining. Its visible shoulder and vertical break constrain the projection, though its hidden section is an estimate. Centre the paving and vault terms on the same footprint. New rays reject the former section and check contact through the stepped base.

The [parasols](research/reviews/M29-hem.md) had both cloth self-shadow bands and real motion behind them. A slope offset on the depth material cured the bands without affecting either deck control. R8 read as a row of slits. The narrower tapered R9 fringe has a smoother fold normal across the hanging threads. Keep it in a shared material outside the stone pass. Both return sweeps were exact. The projected fabric meets the new motion limit, with greater pitch error than the old opaque silhouette. The raw wide crop and separate water measurement both exceed the same limit. Keep both in the report. A known continuous signal just above two pixels per period can also fail bilinear motion reprojection, so compare against integrated radiance before filtering the river.

The [downstream galley](research/bridge-survey/cartouche/study.md) showed why a depth check can be misleading. V6 passed all anchor checks, yet the isolated main sail missed the side silhouette by 37.92 px RMS. A rolled return and a separate raised lip cut this to 4.95 px, while frontal error fell from 12.81 to 1.41 px. A wider root carries the last blade above the hull. The flower trial moved the independent b3 check from 32.55 to 38.62 px. Restore its central depth before accepting the extra rings. The [independent review](research/reviews/M29-key.md) remains below the visual gate. The two period cameras preserve the shape of the whole group better than its small details. The surrounding bronze is absent.

The V9 build passed 237 CPU tests, desktop and touch smoke, 64 visibility comparisons, all ten near-distance checks and the three new public camera definitions locally. The oblique galley sweep ran 82 frames with nine retraces. Its worst return changed 0.089% of pixels above threshold, visible through gaps between balusters. This passes the existing limit but warrants an isolated look at the background. The full scene uses 62,673,654 allocated geometry bytes, 61,739,318 uploaded and 18,339,044 cumulative intermediate bytes.

The [river integration control](research/reviews/M29-river.md) separates pitch shimmer from loss of fine detail. Replaying just the water on the native crop came within 0.39 levels. The 16×16 and 32×32 controls have 0.977 gradient correlation. The low-cost two-ray and three-ray approximations looked steadier but lost too much wave contrast. Keep the current shader while seeking a better speed and accuracy trade. Both 82-frame restaurant sweeps then returned exact images at all nine sampled poses per route.

The [crest test](research/bridge-survey/cartouche/crest.md) measures where dark material first interrupts seven narrow strips in 1925. Modern translucent tips would rise about 0.66 m above the heads that better fit the plates. The photographs cannot rule out missing transparent parts. Keep only the compact dark group. V10 established the height, V11 staggered the stalks and introduced folded shoulders and V12 narrowed the fluted shell and doubled the turned lips. With the enlarged setting, the complete 15,974-triangle key still adds one indexed mesh. This includes 3,490 triangles for the upper detail. The historical brightness and colour are especially uncertain on gilding. Test both the brighter field and dark apron against more than one camera. The warmer finish with a lighter bronze ridge retained more structure in the shadows.

The gallery panel seen through the balusters changed between full and reduced triangles on a reverse flight. Omitting glass and moving lamps did not change the error. Ray hits on frames 5 and 15 identified 117×90 and 80×60 relief grids at 0.854–0.958 px projected error, inside the 0.8–1.0 transition. A single 0.9 threshold gave identical returns but would alternate during small movements across that threshold. Smaller index strides and a larger perspective bound reduced the worst error from 510 pixels to 427 and 357 respectively and moved the changes elsewhere. The shorter stride exceeded district storage and more than doubled the mirror triangles for panels. Keep the prior selection rule. Share the reduced indices of panels with common topology and continue measuring displacement for each casting. This saves 173,016 bytes without changing a single triangle. Total assembled allocation with the new crest is 62,588,955 bytes, uploads 61,654,619 and intermediate buffers 18,339,044.

Close historical matches are still open. The V8 ship scored 3.35 for technical and 3.1 for appearance in one independent review. The V12 crest received 3.3 and 3.05. The combined silhouette still lacks most of its sculptural mass. Neither a good fit of the isolated sail nor repeated inspections give the group a pass.

## M29 · Public verification at dafaf47cd01d

The [paired measurements](research/reviews/M29-measurements.md) cover all ten cameras and thirty crops. The [folded crest](research/bridge-survey/cartouche/shell.md) and shield raise fine edge agreement from 5.7 to 11.1 in Rol and from 6.3 to 13.3 in Léon. Only 0/90 and 2/36 local windows match. The absent figures explain a large area of that miss. The arch still matches all 55 sampled course positions, with roughly 1.3 px RMS error. Its broad light score fell from 81.2 to 80.6. Léon’s mooring detail fell from 42.1 to 41.5. These are reasons to keep the views under review.

The gallery through the balusters produced a visible return error. Reversing a flight with lighting and time held fixed changed 510 of 576,000 pixels on frame 5 by more than ten levels. Isolating successive materials located the change in a pair of stone relief panels near their detail boundary. Removing hysteresis made identical poses agree, but brought back switching during small movements. Moving the grid boundary also moved the error. Retain the motion tests and measure alternate representations against identical camera sequences.

The local release check passed 238 automated tests. The [Pages run](https://github.com/simonlast/paris-exposition/actions/runs/50652871074) deployed the study. All 64 bookmarks opened. Desktop and touch checks passed walking, sharing, photo navigation and maps.

Both performance runs failed. Whole-frame GPU medians were 9.76 and 8.20 ms locally, 10.95 and 12.39 ms live at DELZA and the river. The live DELZA walk completed 56.66 fps with 22.7 ms p95. Split queries gave 5.84 ms for contact and 108.5 ms for city construction. The river pass sum was 17.12 ms. Backing away from DELZA ran at 60 fps and 17.5 ms p95 on the separate live motion test. The avenue missed its 21 ms p95 gate at 21.2 ms live and 21.8 ms locally. The crossing had a 43.3 ms outlier. Keep the original thresholds.

All 80 live viewport and plate layouts and 20 camera departures passed. Browser errors were empty. The separate live benchmark at the shops recorded 19.3 ms p95.

### M30 · Paving contacts and balustrade

Projecting the landing onto the wrong axis would still produce plausible dark areas. The new test samples the actual feet, casts through the first surface and checks the filtered sky at seven contacts against nearby open paving. The 48-direction, 24 texel/m chart is 47 KB and uses the existing stone draw. In the walk the band just beyond the north post dropped from 104 to 83 on the 255-level scale, while the paving 32 px away changed by one. This is a short-range visibility estimate over the existing horizon approximation. At the threshold the large-scale aperture and near wall can still account for some of the same shade.

The two [parapet projections](research/bridge-survey/portal/parapet.md) favour a wide, plain centre with a narrow return on either side. The test now checks the exposed edges, 612 ring contacts and 426 rays along the panel. Two independent still reviews scored it 3.5/3.15 and 3.45/3.1 for technical/aesthetic quality. Behind the columns the gaps remain too light. A trial that forced more of the vault lighting onto the ends of the rolls reduced a 35 px transition to 32.5 where the negative shows 3.5. The oblique walk also revealed a false scalloped shadow. Keep the original lighting. Direct sun reaches parts of the lining behind the mouldings. Check actual end planes and ray paths before repeating the experiment.

### M30 · A common visibility tool and a tighter joint

The [post study](research/reviews/M30-post.md) reproduces the width measurements and distinguishes observed details from estimated repeats. The second trial fit the width best, yet angular peaks made an unconvincing close view. The third trades 1.4 px of width RMS for softer silhouette turns. Unrolling over the turned profile eliminates the smear on the stem. One reviewer caught a gap of up to 1.54 mm between the 24-sided neck and 48-sided shoulder. Extending the inner lip down by 5 mm seats it by at least 3.14 mm. The new regression checks 96 directions. The two independent close reviews were 3.5/3.1 and 3.35/3.25. The tips still look angular.

The galley, shafts and post now share one cosine-weighted integrator and stale-data check. The ship’s 8,315 baked values remained byte-identical. [Baluster occlusion](research/bridge-survey/portal/parapet.md#sky-between-the-shafts) helps the reverse view. The groove on the foot remains relatively darker than in the negative. Updating the post changed the floor blocker fingerprint even though the rays gave the same paving samples. The duplicated name for the old high crest bookmark also masked a test route. Both views now have distinct names.

### M30 · Southwest iron and construction timing

Seven unobscured upright sections were too wide. The two long curls were too high. Refitting the long run brings the largest of six independent handrail offsets from 24.2 to 5.2 px. The second trial seated the feet but left a brace tip partially out of its post. The third checks all 40 upper rim samples. The chamfered rising straps and thin returns approach median contrast 77/20 versus Rol’s 78/13. Uprights are still too dark. All new public camera poses must round-trip through the real navigation limits. Two low inspection poses violated the flight floor. Both links now sit at −3.70 m with a steeper pitch.

The new `npm run bench:construction` builds a fresh district nine times after image decode. It keeps the existing inclusive startup probes. It is a diagnostic separate from the release test. The trial with flat JS number arrays made city assembly slower, about 132 ms versus 117. Reusing the last cell, integer keys and direct matrix math made no repeatable difference. Keep the original instance path.

Eighteen flat placards rendered directory names in Georgia. Their lettering and support were unverified. Removing them preserves the named map and the measured physical shop lettering. It also removes the browser canvas stub from the geometry check. Paired fresh-page trials suggested several milliseconds saved. In the next run city construction was still 111.6 ms median. The bridge, lamps and architecture accounted for 25.3, 18.5 and 27.8 ms respectively. Keep the 100 ms gate.

### M30 · The relief behind the parapet

The first trial tied the surface normals to one filtered chart. It reduced the worst frozen return mismatch from 510 to 239 pixels. Changing the sampling gradients or adding a second parallax lookup had little benefit. A vertex transition moved the shape toward the next density while preserving the true full mesh nearby. Two different panels were responsible. Using one distance for all of them lost roughly a third of the contrast of the arch from across the avenue. Even individual vertex depths softened several distant shop panels too soon.

Use the projected geometric error of the entire batch. Only the omitted vertices of these vertical reliefs approach their actual replacement triangles. Transition from 1.025 to 0.86 px and swap indices below 0.8 px. A batch supplies one float only when its weight changes. Positions, colour and normals stay shared. Mirrors keep their fixed anchors. The [contact study](research/reviews/M30-rail.md) covers the foreground ironwork. Revisit the arch with the across and galley views. Keep camera-independent shadows under review, as the sun still sees the original grids.

At frames 5/10/15 of the galley reversal, 510/316/451 pixels became 4/15/12 in the trial. The assembled return and north landing checks passed. The northern retraces agreed exactly. The longer western sweep retained a 0.163% worst area above ten levels. The new test also checks 22 shared grids, their mirrors, the switch and stationary update counts. In separate 1440 px inspections the across-avenue frame had 21,735 pixels changing by over ten in the global trial and none in the final one. Léon A45530 still had 15 and Rol 751 had 201 compared with the original geometry in the same scene.

### M30 · Public study at a5c75892c41c

The [landing review](research/reviews/M30-landing.md) gives 3.1/4 for construction and 2.6 for appearance. Fitting the rail did not resolve the missing separation against the water. The balusters still have three openings with only 18, 6 and 27 levels of contrast against 187, 163 and 150 in the image. Follow the sightlines across the deck before changing the stone. The [second reviewer](research/reviews/M30-relief.md) found much steadier relief in motion at 3.8/3.6 but gave the front of the DELZA arch 2.3/2.3. The incised sprays lack the overlapping leaves in both colour views.

Over the [full set](research/reviews/M30-measurements.md) Rol passage fine agreement went from 64.6 to 66.6 and associated windows from 22 to 23 of 99. Southwest landing median offset improved from 6.1 to 1.4 px with fewer matches, 11 versus 14. Its brightness agreement rose from 80.4 to 81.9. Keep the reduced coverage visible.

The local 247 tests and browser checks passed. Whole-frame GPU medians were 10.13 ms at DELZA and 11.81 on the river. Separate sums were 17.21 and 18.74 against 16.7. DELZA contact took 5.09 against 5, reflection p95 4.21 against 4 and city setup 109 against 100 ms. The five movement tests passed at 58.8–60 fps. One crossing frame reached 41.2 ms.

[Pages](https://github.com/simonlast/paris-exposition/actions/runs/50655870888) deployed successfully. All 70 public bookmarks round-tripped and the desktop and touch flows passed. The five routes delivered 58.6–60 fps including 60 backing away from DELZA. The slowest single frame was 44.8 ms in the garden. Public whole-frame GPU medians at DELZA and on the river were 12.31 and 12.61 ms with completed throughput 58.42 and 59.62 fps. Live QA returned 1. The separate contact medians were 4.93 and 5.16 ms against 5. Pass sums were 14.43 and 17.34 against 16.7. The city took 109.5 ms in the separate DELZA run.

All 80 public layouts and 20 desktop and phone departures from the photographic cameras passed with no reported browser errors. The separate shop test recorded 18.6 ms p95.

## M31 · One glass assembly per density

The twin types of high standard have different lower castings. They use the same pressed lantern glass. Share that mesh per density and copy the common upper bronze into each existing batch after constructing its stem. Compare all attributes, triangle indices and survey marks with the independently generated southwest standard. All nine lamp checks passed. The geometry inventory counts 17 lamp geometries instead of 20 at the same 62 meshes. Live buffer length fell from 7,403,184 to 6,700,536 bytes, with 730,224 fewer allocated bytes. Alternating startup trials drifted as the machine warmed. Claim only the storage saving.

### M31 · Southwest bank and attached relief

The tan shelf was a poor match. Removing it cleared the view of water, but the modern IGN points include a shoulder outboard of the rail. At first we underestimated the height of the camera by using the pavement as datum. The 1925 sightline clears enough of the rail to measure a useful upper limit. Eleven cut lines through Rol give RMS 33.06 px for the straight strip, 5.28 for removing it and 4.14 for the [narrow return](research/bridge-survey/portal/ledge/bank.md) in the existing stone batch. Keep the estimate of width separate from evidence for the edge. The secondary loop under the last curl remains unconfirmed.

The [parapet sightlines](research/reviews/M31-openings.md) hit sunlit street and stucco. Moving the sun only partly resolves the light between the shafts and breaks six cornice controls. Omit any additional structure until its position is better known. More samples on the lower volutes and turned bud reduce visible facets in both post views. Their unseen tips are still interpolated.

The [two gallery joints](research/reviews/M31-shoulder.md) had depth differences up to 11.83 and 6.33 mm. Both pairs now coincide within 0.01 mm. Common slopes reduce RMS angular disagreement from 14.53° and 13.56° to 0.22° and 0.50°. The first attempt flipped shading normals relative to several steep triangles. The selected version transitions back to geometric normals over one leaf repeat. Test both index sets. The [independent inspection](research/reviews/M31-gallery.md) still finds ridges in the inclined detail.

### M31 · Rolled stone and filled beds

The centered error of the [ten measured brightness bands](research/bridge-survey/portal/courses/README.md) reveals a problem that the spacing and whole-image scores missed. Lower minus upper measured +50.1 gray levels in Rol, −20.4 in M30. Paving bounce alone is too small. The revised stone combines slope-dependent darkening, weak vertical wash and reflected sun from the paving. Separate the exterior courses from the other surfaces by vertex data. A trial using thresholds in space cut through the moulding. Another put a bright false edge across the bend and lost three of eleven outer corners. The assembled face gives +43.9 and 5.91 levels centered error against the original 29.17. The chemistry and lighting remain estimates.

The four inner planes are measured behind the groove, not the peak of the roll. The outer face uses thirteen clear joints and four less certain ones on the first and last courses. A 3 mm recess is an estimate. The [review](research/reviews/M31-seams.md) caught a dotted bed on the plinth. All 90 depth probes struck masonry. The opposed chamfers were subpixel, leaving dark points in 139 of 174 columns. Filling just inside the two lips and retaining a 20 mm upright opening brought that down to 3. The original has none. The third interior seam is still too bright in the edge of the shadow.

All 55 course and 11 arris controls register at RMS 1.3 and 1.5 pixels on the half-size stone crop. One fan groove remains missed. One profile detects three extra minima around a vertical joint. Use `npm run test:west -- pier` for the new 122-frame reversal. All thirteen compared poses agreed exactly with time held. North, galley and the full western sweep passed. Live geometry buffers total 61,212,973 bytes with 1,104 meshes against 61,644,159 at the prior release. The district alone has only 45,514 bytes remaining.

### M31 · Selecting the rising joint

In a [separate plinth review](research/reviews/M31-plinth.md) the 20 mm clear opening was much brighter along its height than the historical seam. Retain the J12 12 mm opening. Repeating on the assembled wall gave 17.5 versus 14 levels of local vertical contrast, down from 27.75. The horizontal bed retained two outliers of 174. This check is sensitive to film blur and the reversed trend along the joint is still unresolved. The 13 stationary comparisons on the 122-frame pier reversal agreed again. The projecting face earned 3.5 technical and 3.2 aesthetic in that review. The wider passage earned 2.9 and 2.6.

The first complete check rejected the old direct visibility data after the gallery grids gained rows. The landing map and diffuse sky bake alone were insufficient. Regenerated the direct field and restarted the full suite.
