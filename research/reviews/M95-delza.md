# DELZA · the banded rail and hangers

[Auguste Léon, 18 June 1925, A45530, Musée départemental Albert-Kahn](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b3379ef9). Use the [2560 × 1900 scan](../../public/photos/full/A45530.jpg) at x861–1334 y1078–1433. [Tétard, EALP 0 221](https://dr.madparis.fr/IMG/jpg/ealp_0_221.jpg) independently reflects the disc, hangers and horizontal rail at x876–1144 y985–1212. The reflection supports their arrangement and scale. It does not settle the rail section or finish.

The roll occupies y1349–1368, just above a narrow line at y1371. Inspect the ends separately. Between x896 and 1011 the narrow warm strips appear darker than the broad cool fields. The right end catches more light. The prior evenly spaced metal collars made bright yellow stripes across a very dark rail. The 122 mm cylinder also crossed the face of its support and the back of the disc by up to 64 mm.

Read the warm strips by averaging R minus B over y1352–1367. The peaks lie about 2 px right of the shadowed edges. At y1359, take the centres of the warm strips and their darker shoulders at x896, 915, 934, 954, 973, 991, 1011 and 1174, 1195, 1216, 1236, 1257, 1278, 1299. The mean pitches are 19.17 and 20.83 px. Intersect those rays with local z=.129 m and fit a single 137 mm pitch. Phase is about −48 mm relative to the shop axis. The earlier pitch was 117 mm, about 16.6 and 18.2 px. The real strip count behind the disc and at the jambs is unresolved.

- The new 120 mm high roll starts 90 mm in front of the shop plane. Its 36 mm projection seats on the existing lintel, now faced at 93 mm. Each 34 mm band turns back into the roll at both ends of its width and rises 3 mm. The 23 instances share one profile. The closest point of the roll and bands stops 3 mm behind the back of the metal disc.
- The upper rings bear on the rod. A previously open cut on the backs of the hangers is closed. Both lower cut ends lie inside the rail. Preserve the unequal cord silhouettes, longitudinal folds and the [five inlaid strokes](M44-delza.md). Small changes to gathering, wire and cloth finish reduce the repeated bead effect and excessive yellow glint. Positions of the five inlaid strokes and their terminals are unchanged.
- The photograph constrains relative tone and interval. Section, depth, attachment behind the disc, the exact alloy and cloth colours are inferred. The model uses a level rail. Its projected centre rises from y1363 to y1356 where the photographed rail appears closer to level. No camera or per-side material adjustment.

## Trials and checks

At the registered 1440 px wide whole view, resize each JPEG to 2560 × 1900 using bicubic interpolation. Take median sRGB luma (0.299 R + 0.587 G + 0.114 B), y1351–1363, x896–1010 and 1174–1298. For a local sign check, average the seven centres per side and the seven points 8 px to their left over y1353–1361. These downsampled measurements are diagnostic. Glints, reflections and grain limit comparison to the autochrome.

| Trial | Left / right median | Left strip / field | Right strip / field |
|---|---|---|---|
| A45530 | 143 / 145 | 122 / 145 | 149 / 146 |
| M94 | 105 / 108 | 119 / 111 | 118 / 126 |
| R1 | 130 / 129 | 135 / 124 | 140 / 127 |
| R2 | 128 / 126 | 114 / 127 | 117 / 130 |

R1 improved the pitch and brightness but retained the reversal at left. R2 restores the left contrast direction. At right the photograph is still brighter, with more variation than the simulated rail. Keep a single physical finish. The E arm and A crossbar are slender in the whole view but readable on approach. R3 seats both lower ends a further 10 mm into the roll and caps the upper returns.

Run `node --test tests/{delza,matches,occluders}.test.mjs` for 14 measured stripe and 12 field first hits, lower hook contacts, upper hangers, jamb and cord silhouettes, glazing and inlay checks. All 26 passed. Existing 32-point door and scallop maximum remains 3.43 px. Regenerate the local daylight field after geometry changes. For native detail use `COMPARE_IDS=A45530 COMPARE_DIR=.test/inlay node tools/compare.mjs --raw` followed by `.venv/bin/python research/delza-inlay.py .test/inlay/A45530-inlay.png`.

The isolated refined DELZA assembly changes from 304 to 300 placements in 70 geometry/material batches. Expanded triangles fall from 224,490 to 224,134. Unique attributes and indices plus 80 bytes per instance drop from 4,434,916 to 4,413,040 bytes. The local daylight payload drops 3,382 bytes. No new pass, texture or shader.

### Final visual check

R3, technical 3.5/4, appearance 3.25/4. At 1440 px width all six rounded rail measurements agree with R2. In the 948 × 712 inlay cut resized to native scale the rail medians are 129 and 128, and left strip / field 121 / 127, right 123 / 128. The M44 letter test gives .8832 detail correlation versus .8803 on the saved M87 comparison. All ten measured centres are within .79 native pixels of the photograph. Both oblique approaches show the hooks turning behind the roll without a bright cut end or interference with the sign face. The gilded hairlines still carry too evenly through the reflections. The photo gives weaker support to the precise folds than to their overall envelopes. Still photographs do not test glint in motion.
