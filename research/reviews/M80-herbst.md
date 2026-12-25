# M80 · Pleyel reflection follow-up

## What is missing

The likely cause is the **east frontage**. The east avenue at positive Z is still generic dark rooms and no Herbst fascia (`src/places/bridge/street.ts` bay, `src/places/bridge/shops/boutiques.ts` room). `quayWindow` actually spans the west window and door with one plane at X −8.49 m. `shopGlass(-1)` requests east reflected row 4, including registered opaque objects, plus ground and city. Transparent layer 3 stays out of recursive mirrors. That will not suppress a real opaque shop sign.

The [Herbst plate reproduced by Carl Esther](https://www.pianosesther.be/Pleyel-Histoire/Devanture-Boutique-Pleyel-Paris-1925.jpg) has the reversed letters **above the piano** (mirror x20–380, y170–410, see y287–290). This independent view does not establish their visibility in the door of [Maciet 309-20-39](https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-pleyel.jpg). Check the [opposite shop](https://dr.madparis.fr/IMG/jpg/maciet-309-20-69_expo-1925-herbst.jpg) and its other [views](../atlas/register.md) before placing it. Dates of installation unconfirmed. Keep third-party pictures link-only.

Run `python3 research/bridge-survey/siegel/mirror.py` at root. Plates 32 and 37, independent of Pleyel, give centre Z ≈21.50 m, aperture ≈3.52 m, held stem RMS 0.53 px. Unknown recess, scale and lens limit absolute accuracy. This station conflicts with the east pier at 21.25 m between bays 18.375 and 23.928 m. Resolve the *east stations* before implementing a sign. Do not move Pleyel or superimpose letters on its glass.

Flat mirror sanity check with east target (8.49, Z). For eye (x,z), pane hit station = z + (Z−z)(x+8.49)/(x+25.47). Local U = (25.929−hit) × 5.75/5.1. At Z=21.50, U=1.13 in `pleyelAvenue`, 1.22 in `pleyelDoor` (door interval ~0.95–1.78), −0.31 in `pleyelPair` (main pane), **4.01 outside both** at the Maciet camera in `tools/studies.mjs`. These are horizontal predictions before wire, height or pillar occlusion. Solve Esther separately and hold out several reflected stem ends.

## Motion risk, code review only

No stale update cadence apparent. The visible west mirror redraws each scene frame into its own 4-sample target, at most 2/3 linear size or 960 px long side. The world-fixed 0.0014 UV ripple reaches 1.34 mirror pixels. `paneMask.ts` pads by that ripple plus three texels. The grille and placard are eye geometry, so increasing mirror resolution alone would miss their edges. At a 1260 × 810, 55° view the 12.4 mm vertical bars span roughly 4.9 px at Door and 1.9 at Avenue. Card strokes (3.26–5.71 mm, raised 0.5 mm) span only ~0.5–0.9 px at Avenue, less around joins. The larger concern is coverage on the lettering and reflective edges. A still cannot establish temporal flicker.

Next check a short lateral strafe through Door, Avenue and Card, return along the same poses, freeze environment and hold drawing size fixed. Compare repeat poses exactly. Track intermediate edges by projecting the actual wire and tilted letter plane separately from the virtual east wall. If the jump follows the ink, compare a coverage-filtered rendering of the same traced paths. If it follows the east wall, compare ordinary masks against the untrimmed visibility control and then isolate sampling. Preserve the grille geometry, aperture and glass response pending measurement.
