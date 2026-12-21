# First western pair above Siégel and Becker

The current simulated shop trays and their upper mouldings do not line up. At the Siégel panel the lower lip hides both upper caps, even though the windows and the horizontal cut below the relief are fairly well placed. Moving the carved motif would have changed its position relative to the opening. The neighboring bay is an important control.

## Sources

* [Léon A47154, 5 October 1925](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-lina-mouton-couture-specialite-robes-de-jeunes-filles/617a7a42cf8b8968b337a5d2), native 2560 × 1900, x1000–1440 y705–1060. Read the dark line below the lower lip and the dark channel behind the little lamps separately. The intervals between lamps get shorter to the left. The first exposed left cap fits below the lip, with an air gap. The dark upper edge near x1125–1160 is the transverse roof behind the cast.
* [Rol 751, 21 April](../public/photos/full/751.jpg), 8470 × 6167, x4050–4420 y2110–2310. The matching pair on the outside of the same block has a gap in the readings behind a foreground lamp. Do not move the entire block to line up with this projection. The cap stations are already surveyed against the second plate and there is a remaining horizontal photo-registration error.
* [Léon A73764X, 12 May](../public/photos/full/A73764X.jpg), 2560 × 1899, x670–860 y802–844. This check is close to broadside. The line of lamps is visible as a blurred strip and independently constrains their spacing between the two low points. The individual lamp count and the curve against the crest cannot be measured reliably here.
* [Herbst plate 32, reproduced in Napolitano figure 7](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=15) includes only the bottom of the ornament. Its two caps, box and upper reveal reinforce the decision to keep the visible lower registration. It does not resolve the coping. See also [existing alignment and rights notes](atlas/siegel.md).

## Measurements

All coordinates in metres are in the bridge frame with the existing photographic lenses. Estimate local luminance minima in narrow manually bounded traces, reject weak minima, and intersect camera rays with the current front offset of the relevant surface. Fit each half separately as Y = h + a (Z − z₀)². Signed differences in adjacent z₀ are much less sensitive to horizontal registration than absolute stations. Because the controls are partly selected by eye and the dark edges are several pixels wide, values below are descriptive. They do not claim surviving survey drawings.

| Native trace | Distance between low points, m | Heights Y, m | Coefficients a, per m |
| --- | ---: | --- | --- |
| A47154 lower lip | 3.97 | 6.14, 6.18 | .151, .149 |
| A47154 lamp strip | 4.00 | 6.41, 6.46 | .128, .129 |
| 751 lower lip | 4.21 | 6.22, 6.20 | .140, .151 |
| 751 lamp strip | 4.24 | 6.48, 6.47 | .128, .125 |
| A73764X lamp strip | 4.10 | 6.40, 6.40 | unresolved |

Taking local maxima along the fitted lamp strips gives median spacings .190/.195 m on A47154 and .200/.205 m on 751. Some outliers miss a light. The proposal uses a 194 mm average station interval and 23 per half. The end count under the piers is estimated. The former lamps followed an intact 5.18 m rhythm with several entirely hidden.

## M64 fit

Only the two faces of the first block south of the west portal change. Replace two equal parabolas from pier centre to pier centre with a continuous double curve spanning the opening to 90 mm into each 1.48 m shaft. Preserve the central high point at Z17.43, draw both lows 2.05 m away, and use the same height through the depth of the building. A shared 6.16 m lower lip and 6.48 m lamp centres leave the upper caps more visible and eliminate an 88 mm step where the two former halves met. The cap line has fewer visible controls than the lamp line. Its height of 6.90 m is an estimate from the exposed skyline. The geometry behind the lip and the continuation inside each pier remain inferred.

The camera, shops, crop rows, lighting, materials, width and depth of the carving, and all subsequent intervals are unchanged. The design adds three shared geometry batches. The district used 39,267,317 bytes vs 39,145,789 in the first shared-cast run. New taper or angle-specific shading has not been introduced.

Native A47154 lower-edge vertical RMS over actual ray hits, 12 samples at Siégel and 11 at Becker, falls from 21.26 to 5.24 pixels and from 18.12 to 6.68 pixels respectively. Both groups were used for design. The relative spacing between projected low points on 751 changes from 256.8 to 204.4 pixels against roughly 210 measured. On A73764X it changes from 119.0 to 93.8 pixels versus about 95 measured. The A73764X lamp line and the modeled lower edge are compared only in spacing. The horizontal station error on Rol remains appreciable, about 55–60 px. The old horizontal bias was smaller on the first sag, larger on the second.


## Check

Run `node tools/geometry.mjs` to measure the lower lip on both sides. The first prototype closed the coping but left a slot above the lower returns. The lower edge now follows the two jamb heights, overlapping each by 4 mm. A narrow vertical gap at the very centre of the paired rear jambs still needs checking. Compare `siegelArc`, `siegelCusp` and `oppositeCasts`.
