# M33 independent iron and return review

## Cost and first-surface equivalence

On the B5 combined draft, each side of each of 32 dies used six overlapping blocks for the field, bed and four raised edges. A continuous mitred return preserves the inner opening and outer reach, drops the blind backing and field underside, and removes coincident front surfaces where the horizontal and vertical blocks met. Shells, turned baluster sections, post stations, cap surface, swept mouldings and terminal details were retained.

| Railing only | Source | Revised | Removed |
| --- | ---: | ---: | ---: |
| Triangles | 49,694 | 47,902 | 1,792 |
| Vertices | 38,842 | 35,258 | 3,584 |
| Uploaded geometry bytes | 1,502,266 | 1,380,410 | 121,856 |

These are physical mesh sizes including the byte of baked visibility, signed 16-bit normals, float colour and position and unsigned 16-bit indices. Both sides share the buffers. Full visibility of both sides saves 3,584 submitted triangles on one pass and adds no draw call. There is no measured claim about frame rate or load time.

The CPU test compared the original and revised B5 drafts before the changes to the outer ornament. The web and mirror are byte-identical before any separate web simplification. Rail bounds are identical. All packed normals are unit to 0.00003. The CPU depth check isolates the two die sizes around b = 1.8135 and 5.4405 m. It rasterises the local triangles from ten yaw angles and three elevations, 370 px/m. Across 10,885,062 occupied pixels in 60 views there are 1,079 binary silhouette changes, 0.0099%. Frontal silhouettes agree. Differences concentrate on the old mismatched 1.5–6.5 mm corner steps and the 4.5 mm lower reveal at grazing incidence. At this enlarged scale 188,636 pixels differ in depth by more than 0.1 mm, including the silhouette. Do not claim pixel identity. The first and corrected rail drafts give identical results on this check.

The first optimisation shortened the inset backing to exactly the aperture. This changed a hidden surface that matters to the ambient visibility bake. At height 1.11 on narrow posts, the broad die face interpolated access as low as 0.240686. The normal probe could now miss the near backing and sample below the rim. Restoring the original 23.5 mm projecting bed beneath the lip through Y 1.076, inset 49 mm at each side, keeps the same triangle count. With the corrected line and complete rebake the minimum over 32 × 2 sampled walkway positions is 0.870098. The large dies at 1.11 give 0.8950, and both central fields exceed 0.986. The original >0.70 requirement stays intact. Run `node --test tests/bridgeIron.test.mjs` to check the bake. The exact patch relative to the first optimisation is replacing `face(bed, shadow)` by `face(ring(0.0235, 0.3745, 1.076, 0.049), shadow)` and rebaking. Both variants retain the separate inside wall terminating at the bed.

## End5 and first integration before the revised reduction

Scores below cover the visible subject in each frame. A 3 is a close reading at the available resolution and a 4 would require no discernible discrepancy. The available integrated images were produced before the backing correction. Directly inspect the revised post lighting on the footway after a fresh render. The two structural controls keep the terminal and support projections separate from illumination.

| Subject | End5 technical / visual | Integrated technical / visual | Findings |
| --- | --- | --- | --- |
| Return assembly | 3.2 / 3.0 | 3.2 / 3.0 | Separate turn, supported shaft, raised brow, hollow mouth and scalloped lower edge survive. The sharp repeated flank tips still read as nearly identical cuts. |
| 751 full | 3.0 / 2.8 | 3.0 / 2.8 | Last supports land at the right scale. Missing pale cloth and temporary material, weak contrast below the deck and dark blank shops remain visible. NW counterpart still reads as plain masonry. |
| A73764X full | 3.0 / 2.7 | 3.0 / 2.7 | The short final bay remains distinct. River high-frequency contrast, shallow shop fronts, dock finishes and comparatively pale web behind the swags still differ. |
| W29 | 3.35 / 2.9 | 3.35 / 2.9 | Post width and interval unusually close. Overall darkness of recess and the pipe placement are not matched to this later image. Lower jaw extends too far forward. |
| h38 and mus8 | 3.1 / 2.9 | 3.1 / 2.9 | Both show the upside-down fish, bent stem and opening in the lower part of the face. The fan looks angular. The central mouth now reads as an opening rather than an incised line. |

The full-assembly bearing check gives terminal pitch 234.07 px in W29, 56.04 in Léon and −28.06 at the far end of Rol, against independent readings 234, ~56.5, ~−30. At W29 the projected shaft width is 53.95 px against 54. The two Rol posts are about 20 px too far right together. Keep relative spacing and avoid displacing the surveyed seat. The six-point metal ornament can be compared to the lower arc in W29 and the separate corner in h18. Its precise 1925 finish and date are unresolved. There is insufficient basis to cast all four dolphins from one southwest model.

Against End5, across the right halves of the paired images, the proportion changing by more than 16 levels in any 8-bit channel is 0.058% on 751 and 0.016% on A73764X. On the three independent modern/period photographs the figures are 0% W29, 0.115% h38 and 0.108% mus8. For matching close views the figure is 0.011% on dolphinFront and 0.261% on dolphinSide. These JPEG differences include both rail and web revisions. They cannot identify which component caused a change. The new garlands and brackets views use a different camera from last and knees, so no direct pixel metric applies. Inspect the near edge of the gold scroll, the seat beneath the plain post, the dark underside and fine straight members on foot.

## Light seen through the web

Full-district CPU first hits on the 1440 × 900 walk captures separate two different features. In last, (596,441), (611,436), (629,442), (613,445) and (609,456) reach open water 107–272 m upstream. Pixel (586,409) sees the horizon. At the first sample the eye is 5.8 m above the water on a roughly 241 m sightline. Even a level surface reflects strongly at that angle. Bright sky is physically credible. In monsterSide, (500,426), (503,457), (505,482) and (515,424) first hit the provisional supporting block under plot 54 at X 78.40, across Y −0.68 to −7.32 and Z 44.46–46.28. This is the generic base in architecture.ts. At its outer corner s = z + 0.1 x is about 51.77 m compared with 54.15 m for the modern coping at a = 80. The difference does not establish a historical error since the 1925 substructure is unresolved. The assembly test explicitly preserves sight of this foundation through the opening. Do not add an opaque screen, close the terminal or darken the river to suppress these correct long sightlines. Any future change to the foundation should be informed by an upstream photograph and tested from the bore and the river.

These probes used the preliminary study cameras. The broadside was at (−30, 55), eye −2.2, yaw 90°, pitch −2°. The side camera was at (−28, 56.22), eye −3.5, yaw 98°, pitch 0°. The first integration used the subsequently rejected reduction. See [the measured replacement](../bridge-survey/return/web.md).
