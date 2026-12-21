# Paris 1925 · Reconstruction plan

[Project tracker](TRACKER.md) · [Reported issues](FEEDBACK.md) · [Scene atlas](research/atlas/README.md) · [Work log](LOG.md)

## Current goal

Walk through a freshly built 1925 exhibition on a warm summer afternoon. From a distance the forms and light should be convincing. Up close, visitors should see how a mason cut the stone, where the cloth hangs and which surface reflects the light. Preserve the ten calibrated photographic cameras and the ability to leave any of them on foot.

**The exhibition is new.** Keep bright plaster, crisp edges and clean craftsmanship. Let differences in grain, sheen, joinery, application and exposure break up perfect surfaces. Keep the older bridge and quay on separate material settings. The walk stays sharp. Sound, simulated visitors and focus effects are deferred.

## Ten photographs under active review

**All ten scenes remain open.** Resolve the [feedback register](FEEDBACK.md) and reach photographic quality from the matched camera and on foot in every scene. A strong crop cannot stand in for a whole scene. Track shared stone, cloth and photographic response (M01–03), light, ground, stability, performance, review, sources and foliage (H07–15) across the set.

| Photograph | Feedback | Detail to resolve |
| --- | --- | --- |
| [A47195](public/photos/full/A47195.jpg) · L’Acropole | A01–07, G01–05, H02 | Resolve crest and frame cuts, the typeface stroke by stroke, full-resolution painted panels, the wire name at the door plane and real stock in both cases and the shop. |
| [A45530](public/photos/full/A45530.jpg) · DELZA | D01–08, G01–06, H01–06, H09 | Match underside line and uneven joints, painted flowers vs pale relief, restrained round and triangular stone cuts, angled door clearance, flush physical lettering, loops and tassels. Check pier sections, round finials, crest, curb and backing-away reflections. |
| [A47154](public/photos/full/A47154.jpg) · Lina Mouton | L01–02, G01–07, D08, H02 | Verify pull and sill, posed display figures and garment construction, reflected band, angled ECKER frontage and the same arch decoration from this direction. |
| [751](public/photos/full/751.jpg) · Western quay | Q01–07, H08, H12 | Check projecting key and moving boat steps. Resolve apex figures, arms, faces and scrolls, paving, horse and pylon, opposite hull and evidence for any signboard inscription. |
| [A73764X](public/photos/full/A73764X.jpg) · Invalides | I01–03, F01, Q05 | Count craft separately from the likely fountain pontoons. Compare waterlines, beam, rigging and hanging objects with other exposures. Resolve river trees and distant sculpture. |
| [A47102S](public/photos/full/A47102S.jpg) · Primavera | P01–02, P07, F01 | Match the subtle top curve and dome tangent, stone surface and the branches framing the entrance and skyline. |
| [A47152S](public/photos/full/A47152S.jpg) · Pomone front | P03–05, P07–08, F01 | Resolve tread repeat, nested floral eyes, fans and ridge hierarchy, lettering and glass glints. Protect the sightline through the foliage. |
| [A45587S](public/photos/full/A45587S.jpg) · Pomone garden | P06–07, F01 | Trace continuous interlocking spirals and their crossings along the arcade. Inspect the crown outline, sky openings and garden depth. |
| [A45534](public/photos/full/A45534.jpg) · Britain front | B01–07, F01 | Reconstruct lamp depth and equal fittings, arch cuts, blue and brown devices, view into the furnished interior, verified heraldry, clipped trees and fresh masonry. |
| [A45536](public/photos/full/A45536.jpg) · Britain return | B02–06, G06, F01 | Verify return depth, lantern silhouette, side architecture, standard fronts, reverses, fixings, movement and crowns. Check the lamp separately where visible. |

Keep at least one scene correction moving through evidence, modelling, independent critique and publication while investigating shared rendering changes. Review the ten matched frames on every release. Include before and after measurements, uncertainty and an off-axis inspection link with each significant change. Preserve the same physical object across all cameras.

## Supporting experiments alongside scene work

The supplied experiment notes describe local trials on `5d6569a`. Use them as hypotheses. The new baseline is [M49](https://github.com/simonlast/paris-exposition/commit/c7f8a675dd8f). The gait, street models, glass and river visibility have changed since those trials. Keep experimental URL switches in local studies. Publish a single reviewed result per change.

### Seine and frame pacing

1. Keep the walk sun, air, camera, wind phase and exposure fixed. Compare stock, sediment colour alone, short waves alone and both together. Test a muted olive-brown body colour under separately controlled skylight and direct sun. Keep the sky reflected at grazing angles.
2. Try an intermediate wave strength and the proposed doubling of short-wave slope. Carry the change into the filtered wave variance. Keep the longer swell, shelter under the bridge, distance filtering and current continuous.
3. Use Rol 751 for the broken dark reflection and A73764X for colour and apparent scale. Check the walking rail, arch shadow and a low moving camera. Tint is uncertain. Reject muddy highlights, sparkling pixels, broken reflections or a visible transition to the horizon.
4. Measure first movement, the avenue, the crossing and the river separately. Compare the first three laps with the last five at identical poses. Investigate the increase in CPU time for street mirrors during a sustained walk. Keep the normal resolution and every timing threshold.

### Weight and scale on foot

- M48 already reaches 1.45 m/s in 240 ms. Compare the current immediate stop with a short, cancellable deceleration. Compare 3.6 and 4 m/s for fast travel while retaining separate, fixed 4 m/s test routes. Never coast through a collision or resume after a hidden tab.
- Test motion driven by distance actually travelled. Compare no movement, a smaller amplitude and the proposed 1.4 cm vertical movement with slight lateral sway. Hold the horizon level. Stop cleanly at rest and against obstacles. Provide an off setting and honour reduced motion. Check stairs and narrow shop thresholds.
- Compare 1.58 m with the existing 1.72 m eye at identical floor positions. Treat both as test viewpoints. Leave flight, calibrated plate lenses, saved camera coordinates and reference crops unchanged.

### Fresh finishes, starting at Britain

1. Lock A45534, the doorway at eye height and an oblique pass in raking light. Use the return in A45536 as an independent check. Compare a clean control with subtle material variation alone, then evaluate exposure effects separately.
2. Start with fine mineral grain at real scale, gentle roughness variation, slight changes between adjacent panels, crisp bevels and real joints. At walking distance the wall should still read as freshly finished. If dirt is the first thing visible, reject the treatment.
3. Use the baked sky field as a broad exposure mask. Keep permanent colour separate from ambient shadow. Permit faint runoff only under supported ledges and a restrained near-ground splash trace only where visible in the source. No general soot layer, streak noise across entire façades, chipped corners or dramatic ageing. Use roughness and highlights for edge variation.
4. Apply the same finish controls to eligible masonry in both the district and the locally baked shops. Check DELZA and L’Acropole, and keep glass, gilding, enamel, paint and textiles out of the stone treatment. Study subtle traffic on pavement separately. Preserve detailed castings and inscriptions.

### Photographic response

- Compare the current curve and Khronos PBR Neutral at matched middle grey across all ten pairs. Keep AgX as a control. Use the same linear input, exposure and crop. Review highlight clipping, shadow separation, banner colours, cream stone, glass and lettering alongside the measurements from `tools/outlines.mjs`.
- Trial faint veiling glare separately with zero as the control and 3.5% as an upper trial. Measure HDR filtering, memory and GPU cost. Look for halos, bleeding over lettering and flicker against the sky. Keep the walk sharp. Only combine changes that pass independently.

### Summer foliage and fabric

Treat canopy shape, light and motion as separate problems. Measure sky openings against both river and pavilion views before changing density. Check leaf coverage as textures shrink, build credible twig and branch structure, and test licensed leaf scans, crown self-shadow and backlighting. Give broad branches and finer leaves different responses to the same intermittent breeze. Recheck Britain, Primavera, both Pomone views and Invalides. Revisit banner cloth, verified patterns, attachment points and free hems in the same wind, including reduced motion and a frozen reference frame.

## Acceptance and review

- Capture before and after with identical camera, clock, viewport and renderer settings. Inspect a registered crop, two off-axis views and a real walk. Keep scene-specific coordinates in the survey and test data. Preserve plausible geometry even where improving one image score would reward a shortcut.
- Continue the shop, sculpture, boat and pavilion work in [FEEDBACK.md](FEEDBACK.md) alongside these shared changes. Assign different makers and critics. Log failed trials and distinguish measured features from interpretation.
- Require three adversarial rounds per scene. Both final reviewers must score technical agreement and visual quality at least 3.5/4 each, with no applicable criterion below 3. Resolve blockers and pass the M5 pacing and end-to-end tests before accepting a scene.
- Verify each published milestone with `npm run verify:pages -- grid` plus the new named views. Share the exact tested links. A public study can still have open findings.

## Original prototype brief

**First release** — A browser-based field study of the Exposition internationale des arts décoratifs et industriels modernes. A visitor can orient themselves, walk from one bank to the other, jump to a pavilion and check the evidence. The first pass tests historical layout, scale, views and the feel of exploring. It leaves detailed interiors and final photorealism for later iterations.

## 1. Assemble the evidence

- Locate period plans, architectural plates, photographs, publications and film. Prefer institutional scans and stable item identifiers. Separate contemporary evidence from later interpretation.
- Index by subject, holding institution, date and source. Record rights and keep restricted or uncertain reproductions at their source. Preserve a repeatable way of expanding the index.
- Compare plans with actual views. Track changes between projected designs and built work, especially along the bridge and the Invalides axis.

## 2. Register a master plan

- Choose a legible plan and check orientation, scale, and distortion against permanent landmarks. Record the transform and uncertainties.
- Trace exhibition areas, principal pavilion footprints, major circulation routes, Seine, bridges, landscape and surviving buildings. Use metres. Store reusable data independently of rendering code.
- Distinguish evidence for a location from evidence for a height or façade. Surface doubts in the interface and log discrepancies for follow-up.

## 3. Make the grounds explorable on the web

- Use a shared spatial model for the interactive map and a browser-native 3D walk. Support desktop and touch. Keep navigation and research accessible together.
- Develop recognizable, economical masses, architectural silhouettes, water, daylight, trees, and period street details. Use an illustrative finish consistent with the level of evidence.
- Add named destinations, walkable routes, camera presets, reference links, and a way to recover orientation. Keep the archive usable even if 3D is unavailable.
- Validate geometry, key views, traversal, small screens and a production build. Record what was verified, remaining gaps and how to run the site. Commit and push at meaningful checkpoints.

## 4. Review together

Compare sightlines against period photographs and choose a short route for full reconstruction. Candidate route runs from the bridge boutiques toward the Invalides. Resolve measurements and seek multiple independent views before investing in individual façades.

## 5. After review

Build a benchmark area with measured models, materials, ornaments and historically supported color. Set web performance budgets before expanding across the grounds. Later passes can add timed lighting, working fountains, interior exhibits, and historical camera alignment with image overlays where permitted.

## Bridge and pavilion survey

1. Retain full-size original photographs with their provenance. Separate independent camera stations from stereo companions and supporting evidence.
2. Register the western span, both approaches and the department-store pavilions. Check camera projections, rebuild visible silhouettes and walk out of each comparison.
3. Revisit the Seine against the bridge scans. Verify movement, static archive frames, reflection alignment and frame cost. Publish and repeat the checks on Pages.

The expanded survey goal also calls for subtle photo orbs in the walk, with a hover preview and a click or tap into the matched camera. Use independent reviews for the DELZA pillar study. Resolve the five carved waves and the alternating rounded and angular stone profiles before accepting the close-up. Record landmark disagreements and keep unsupported views out of the matched set.
