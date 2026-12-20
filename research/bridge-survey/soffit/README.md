# Painted flowers and pale relief above the shopping street

See the [section and registration measurements](soffit.md). Use the original [A45530](../../../public/photos/full/A45530.jpg) and [A47154](../../../public/photos/full/A47154.jpg) scans, by Auguste Léon, Musée départemental Albert-Kahn. The trial gives the pale main stroke a shallow profile over painted flowers on a recessed board. The photographs support the pigment boundaries and the shadows from the surrounding rails. Their depth resolution does not distinguish brush thickness or confirm metal leaf.

The 320 × 420 drawing is a manual transcription of the right unit in A45530. Corner picks in native pixels from the top left are (1056,367), (1215,344), (1282,571), (1130,587). The silver-grey bend rises from the lower edge to the right. There are two broken ochre rings at the upper edge, a hollow pale ring below, a second pale sweep clipping the bottom and stacked russet and ochre shapes between them. The scan does not resolve individual stroke edges. Estimated paint contours are perturbed by roughly 1.5 mm RMS at a physical width of 0.9 m, before applying shallow geometry. No illumination from the plates enters the texture.

Run `python research/bridge-survey/soffit/paint.py` from the repository root using Pillow, NumPy and PyMuPDF to regenerate the sRGB WebP. Run `python research/bridge-survey/soffit/check.py` to check the asset. The control rectifies each quadrilateral to 160 × 210, compares luminance after a 4 px Gaussian blur and excludes 8 px on each side. Correlation compares the arrangement of shapes, not the exposure or frame registration.

| Unit | Visible portion from top | Upright | Rotated 180° |
|---|---|---:|---:|
| A45530 right, traced | full | .826 | −.103 |
| A45530 left | full | .808 | .024 |
| A45530 bottom | 6/7 | .703 | .046 |
| A47154 upper | full | .549 | −.126 |
| A47154 bottom | 13/14 | .372 | .075 |

The two complete comparison units independently support turning the design at the opposite slope so each reads upright on approach. The **bottom** units helped fit the crop. Their full-design correlations were .100 and .290. In A45530 the rail cuts across the pale lower ring and hides the bottom sweep. In A47154 the lower limit is less certain. A few pixels of corner uncertainty and different exposures limit the interpretation. Pigment hues are estimates, not calibrated reflectance.

## D08 · distinguishing the finishes

The [flat control](https://github.com/simonlast/paris-exposition/tree/ad0f6ed6c221) treats the entire image as pigment. In the [mixed trial](../../../src/soffitBoard.ts) six facets roll the white turn smoothly into the board. Only that branch rises. The red and yellow flowers and the hollow lower cup retain the board normal. The 8 mm crest is a modelling choice. Over a 0.892 m panel about 150 pixels wide this is only 1.35 pixels even before foreshortening, below corner-pick uncertainty. The two studies also differ in pigment values. Use the [geometry and light tests](../../../tests/soffit.test.mjs) to isolate the effect of changing the normal.

Run `python research/bridge-survey/soffit/edges.py` to sample three sections each across the stem and diagonal. Moving a cut by 18% of the stroke width leaves the diagonal's left-minus-right contrast negative in the traced unit (−35.8 to −11.6) and slightly positive in the other shop's upper panel (+0.3 to +13.5). The lower Lina unit stays negative (−24.7 to −19.1). Painted outlines and the surrounding flowers can explain some of these contrasts. A photograph with a resolved cast shadow or a section drawing would be much stronger evidence for depth.
