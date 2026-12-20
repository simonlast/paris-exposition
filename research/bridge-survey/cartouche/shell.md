# The western shell and its folded edges

The dark crest reaches 3.713 m in the bridge survey frame. It carries a compact cluster of buds and blades behind the fluted shell. [The two 1925 exposures](crest.md) support the broad mass at that height. The height, width and silhouettes of the clear fittings in recent photographs do not transfer reliably. The model leaves the taller lighting spray out. The exact number of buds, their spacing and how their concealed roots attach remain estimates.

## What changed

The baseline ended at 3.06 m with six regular projections above the shell. The first trial added overlapping blades at the crest and five flutes, including the partial edges. The second replaced the exposed smooth bar behind them with larger folded leaves. The third narrowed the visible fan, turned the lip over a second thin raised edge and curved the shoulders into the two open scrolls. All three retain the measured southern eye. The reduced image error at the crest cannot validate the precise foliage, finish, rear construction or missing figures.

| Measurement | Baseline | Third trial |
| --- | ---: | ---: |
| Rol, absolute error across four strips, px | 50.6–69.8 | 3.7–11.9 |
| Léon, absolute error across three strips, px | 9.1–12.2 | 1.8–6.1 |
| Triangles, whole key with ship | 12,484 | 15,974 |

The [height study](crest.md) gives the measurement method and per-strip direction of the errors. The second and third trials share the same measured upper profile. The measurements guided the work and are not blind validation. The third trial has 8,315 vertices in the same indexed draw. The geometry checks include seating on the iron, connected closed components, volume, face intersections and the main cloth in both modern photographs.

## The remaining difference

The most informative crop in [B2](sources.csv) starts at **(2036,824)**, size **708 × 578** native pixels. Use (280,120) at the same size in the diagnostic B2 render when the capture starts at (1756,704). The corresponding frontal crop in C10 starts at (1980,440), size 1130 × 619. Prefer a near limit of 4 m for the distant comparison to suppress depth-buffer speckles. The cameras were fitted to landmarks on the main relief, not to the shape of the shell.

1. **The lower fan stays too wide.** In the B2 crop, one bright land runs approximately from (386,271) to (432,363), moving 46 px to the right. The projected high line of the corresponding model flute moves only about 6 px between (376,267) and (382,370). The next raised land in the photograph runs from about (439,241) to (467,340). In the third trial the middle flute is nearly vertical at x429–430 over those rows. Part of the displacement may come from light direction. Constrain the lower throat using both views before moving any shoulder or crest anchor.
2. **Transverse relief is much too coarse.** The eight vertical intervals in the current shell loft span 449 mm. The alternating offset on those rows produces four waves, roughly 51 px per cycle near the centre of B2. In the photograph fine shading crosses the visible flutes at roughly 7–13 px intervals. The range is an estimate, since glints merge at some ridges. The visible spacing corresponds to about 16–28 mm along the central surface. It gives no direct measure of cutting depth or exact ridge count.
3. **The lips still read as separate caps.** The photograph shows thin, undercut returns sweeping from the adjacent leaves over the fan. In the third trial broad facets interrupt that flow. The high blades, inner scrolls and the small gaps against the background are also too regular. At walking distance the narrow throat, shadow under the rim and turn of the shoulders matter more than the fine cross ridges. The bracket still lacks the flanking figures and surrounding detail.

To reproduce the spacing estimate in the B2 crop, take 11 luminance samples centred on each row of the two lines above, perpendicular to the line. Also inspect (497,267) to (508,343) at the right. Average across the samples, subtract a five-pixel Gaussian blur from a one-pixel blur along the profile, and find peaks at least six rows apart with prominence at least three grey levels. Along the first two tracks there are several successive 7–10 px gaps and occasional merged 16–17 px gaps. The last track includes three 12 px intervals. Grading the mesh by contrast alone would risk rewarding noise or specular streaks.

## Next pass

First fit the visible valleys and lower throat in the frontal and oblique crops. Keep the central crown, crest height, attachment and eye positions fixed. Then sweep the rolled edges continuously from the flute walls to their lips, preserving visible recesses and avoiding sharp seams between solids. Only after that, test true cross ridges on the close surface. At a pitch near 22 mm over 449 mm, two rows per ridge require about 41 rows instead of nine. For 24 vertices per section this would add about 1,536 triangles unless the hidden reverse shares fewer subdivisions. Recover budget or measure an alternative before committing. Check the close pair and the actual low river approach. Do not bake the highlights or change the physical crest to imitate the modern sky.
