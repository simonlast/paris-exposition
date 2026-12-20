# Distant direct shadows under the span

## Evidence

Rol 751, native x1880–5350 y2910–3610, shows a dark underside with local highlights on the first exposed bearings and flanges. The narrow members behind the swags near x5150–6650 are intermittently lit. A73764X x1420–1645 y1000–1090 similarly shows dark gaps between the light piers. The clear opening to the left in Léon is a different direction. [Coyau's underside](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_02.jpg) shows strips of sun on flange edges, rivets and floor beams against a very dark deck. These views establish enclosure and structure. Tone varies with camera, weather and date.

Inspect the free-flight span view, x −29, z 42, eye −3, yaw 48°, pitch 4°, vertical field 55°, 1440 × 900. The uniform light on the underside has two distinct causes.

* Beyond the walking shadow map, direct light fades to unobstructed sun. The local 65 cm iron bake and district sky grid affect indirect light only. At pixels (185,493), (241,478), (313,473), (445,472), (570,477) direct incidence is 0.926, the sky grid reads 0–0.001, and blockers lie 1.30–3.85 m away towards the sun. Projected distances from the shadow focus are 53–71 m, past the 38 m fade. The deck itself blocks these rays.
* The pale vertical wall is a separate object **beyond** the arch. At (490,516), (568,514), (630,513), (700,515), (780,515) rays terminate on the northeast retaining wall at x37–110, z −59 to −67. This is the provisional row of 5 m spaced square projections and horizontal courses from landscape.ts. The wall face has negative solar incidence. The west faces of the projections get direct light at 0.907 incidence even when the wall blocks the sun. In a sample of 205 sun-facing box pixels, 198 had a nearer blocker. The sky grid ends near x72. The wall needs its own physical survey and distant lighting study. The bridge shadow should not swallow this background.

## Correction and controls

For the iron and its reflected copy, mix the full directional shadow sample towards the projected deck visibility over the original fade. Other materials, ambient transfer, reflection passes and geometry stay unchanged. No extra samples. The fade is zero on all registered cameras. At street height it ramps from 27.84 to 38 m in light space.

Intersect the solar ray at y=0 to estimate its longitudinal station z₀. Use the interior section h=max(−.64,.14−.00030 z₀²) metres. At the actual crossing of y=h, |z−z₀| is at most 1.28 m because |h|≤.64 and |sun.z/sun.y|≤2 at all supported times. The receiver must be below the section. Fade inside the solid margins at |x+.0065z| 19.76–19.96 and |z| 62–65 m. These conservative margins can admit some extra light near the underside and at the outer edges.

The CPU test bounds h over every 10 cm interval in z, broadening the interval for the worst sun slope. All eight corners of each resulting skewed box must lie within the actual transformed slab. Convexity then covers the interval. 10,400 corners pass. Along a second 24 m camera track with 1,201 samples the blend weight remains monotone across shadow tile refreshes and changes by under 0.003 per 2 cm step. The separate browser test checks the rendered frames during a flight.

## Results

The CPU ray study includes opaque district casters intersecting x[−72,225], y[−10,1.45], z[−98,98], with an 8 mm face offset and 95 m sunlight limit. Sample pixels every two columns and rows. For x0–656 y425–564 select iron with transverse coordinate above −19 m, y≤0 and solar incidence ≥.05. Of 7,241 samples beyond the fade, 7,151 have a blocker. The projected section removes the equivalent of 6,562 direct-light errors (91.8% of blocked probes) with no false occlusion among 90 clear rays. In x745–1439 y265–459 all 19,215 sun-facing iron samples are inside full map coverage. These estimates use opaque geometry, ignoring moving leaves, alpha, normal perturbation, PCF and multisampling.

Against west4, D1 changes median encoded grey from 65 to 42 over span x120–369 y475–499. The x750–1399 y265–459 window in both span frames is identical. The fixed 751 ironwork, landing and passage JPEG pairs match. D1 and B1 both restore a darkly separated interior under the bright outside arch. The close edge view still shows lit strips and dark diagonal members. B1's new repeating ornament is a separate change. Remaining bright wedges on the distant first ribs are chiefly self-shadow from other beams and the lower steel skin. A supplementary outer rib test only removes a small share. Defer further complexity. The nearest trusses still need the fine floor beams and joint geometry evidenced in the modern view before making further global lighting changes.

Use `node --test tests/shadowDeck.test.mjs` for the geometry and weighting checks. Use `npm run test:shadow` after building to compare views immediately before and after a light-space tile transition, including the arch from the river. Check the stored `span` pose after changing the lighting model. The fixed camera checks retain the original shadow map. This analytic term affects only the free camera.
