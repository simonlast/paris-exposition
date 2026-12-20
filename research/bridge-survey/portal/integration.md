# Western abutment · integrated review

The test is a view of the walkable district. Both the web comparison and the offline capture use the actual world renderer, including sun, atmosphere, the district exposure volume, reflections and other buildings. The two scans provide geometry and relative lighting evidence. They cannot settle exact paint or stone colours.

## Reproduction

Run `npm run compare -- --west`, then `.venv/bin/python research/bridge-survey/portal/judge.py .test/comparisons/751-stone.png`. The diagnostic reads a lossless, half-scale view of the native 1950 × 2040 rectangle at (6520, 2960). The accompanying JPEG pair includes more of the balustrade. Use `npm run test:geometry` to test the actual sightlines, including other district geometry. Run `npm run test:shadow` for the reverse walk and very small motion at former discontinuities. The paired masonry, candelabrum and Pegasus views are named poses in `tests/snapshots.mjs` and can be reopened from the shared comparison links.

## Three independent rounds

The technical and aesthetic columns record separate human-scale judgements by the named critique agents. A 4 would require convincing evidence at the visible resolution and a plausible result from nearby views. A higher crop score does not automatically improve an independent grade.

| Round | Reviewer and assembly | Technical /4 | Aesthetic /4 | Issue found and outcome |
| --- | --- | ---: | ---: | --- |
| 1 · W2 | North bank, SW opening | 2.90 | 2.50 | Open cheek beneath the lamp. Turned the courses through the bearing. |
| 1 · W2 | Ironwork, SW opening | 3.00 | 2.50 | Missing narrow pipe and elbow. Modelled and checked against the measured projection. |
| 2 · W6 | North bank, SW opening | 3.00 | 2.60 | Vault occlusion applied to external stone. Restricted to the interior in both height and width. |
| 2 · W6 | Ironwork, SW opening | 3.25 | 2.90 | Pale board slats lost contrast. Bevelled the individual boards and adjusted joint depth. |
| 2 · W6 | Southern gallery, SW opening | 3.25 | 2.80 | Bright arc at first bore junction. Measured 824 misses in 2736 grazing rays. Closed both ends at each join and repeated with zero misses. |
| 3 · W7 | North bank, SW opening | 3.35 | 3.03 | Sill and fence contact unclear. Checked projected foot and changed the apron grade. |
| 3 · W7 | Ironwork, SW opening | 3.40 | 3.10 | Sign and opening read together. All nine internal sign joints visible. |
| 3 · W8 | Southern gallery, SW opening | 3.45 | 3.10 | Strongest integrated version. Investigate the abrupt boundary of the sun patch on the floor, dark interior on the right and bare wall behind the iron. |

At full frame the north-bank reviewer gave the wider assembly 3.09 technical and 2.77 aesthetic. The iron reviewer gave the full Rol view 3.1 and 2.7, and the Léon moorings 2.75 and 2.35. Preserve this distinction when evaluating a tighter crop. The wider gallery, inferred passages, east bank and three unsurveyed gilt groups remain studies.

## Image measurements

| W8 diagnostic | Score /4 | Located | RMS at half scale | Median contrast relative to Rol |
| --- | ---: | ---: | ---: | ---: |
| Horizontal joints | 4 | 55/55 | 1.3 px | 1.04 |
| Fan grooves | 3 | 33/34 | 4.6 px | 1.60 |
| Inner curve | 3 | 17/17 | 5.9 px | 1.14 |
| Corner | 4 | 11/11 | 1.5 px | 1.10 |
| Other boundaries | 3 | 17/17 | 5.9 px | 0.88 |
| Foot and sill | 3 | 14/14 | 6.9 px | 0.90 |

The crop registration proxy scored 4. Relative brightness across eight patches scored 3 with RMS 0.060, down from 0.131 in W2. The shadow under the lamp ledge now measures 0.24 of the face, compared with 0.27 in Rol. The lower reveal is 0.88 against 0.95 and the dark right interior 0.13 against 0.21. Recessed joints are still too strong in the fan. Check these independently of the average. Keep the visual gate open.

## What the photographs do not establish

- The hidden connection between straight vaults is a smooth interpolation. The opening geometry of the eastern pair uses the west section as a study. The measured northwest stair gate instead needs its own angled splay.
- The outer edge of the paving at the foot of the lamp projects to a grade between −6.14 and −6.07 m in the fitted camera. The model uses a shallow fall from −5.95 m at the landing to about −6.07 m at the foot. Its precise slope is uncertain.
- The pale sign is supported by two views. Its lower end, attachment and any text are unresolved. No lettering has been added. Loose stacks on the April quay were left out of the later summer walk. See [foreground study](../foreground.md).
- Plot 55's rear braces are hidden by the provisional bank. Resolve the ground before moving those structures. See [sightline plan](../plot55.md).
