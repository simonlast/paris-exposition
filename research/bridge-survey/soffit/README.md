# Painted flowers and pale relief above the shopping street

See the [section and registration measurements](soffit.md). Use the original [A45530](../../../public/photos/full/A45530.jpg) and [A47154](../../../public/photos/full/A47154.jpg) scans, by Auguste Léon, Musée départemental Albert-Kahn. The trial gives the pale main stroke a shallow profile over painted flowers on a recessed board. The photographs support the pigment boundaries and the shadows from the surrounding rails. Their depth resolution does not distinguish brush thickness or confirm metal leaf.

The 320 × 420 drawing is a manual transcription of the right unit in A45530. Corner picks in native pixels from the top left are (1056,367), (1215,344), (1282,571), (1130,587). The silver-grey bend rises from the lower edge to the right. There are two broken ochre rings at the upper edge, a hollow pale ring below, a second pale sweep clipping the bottom and stacked russet and ochre shapes between them. The scan does not resolve individual stroke edges. Estimated paint contours are perturbed by roughly 1.5 mm RMS at a physical width of 0.9 m, before applying shallow geometry. No illumination from the plates enters the texture.

Run `python research/bridge-survey/soffit/paint.py` from the repository root using Pillow, NumPy and PyMuPDF to regenerate the sRGB WebP. Run `python research/bridge-survey/soffit/check.py` to check the asset. The control rectifies each quadrilateral to 160 × 210, compares luminance after a 4 px Gaussian blur and excludes 8 px on each side. Correlation compares the arrangement of shapes, not the exposure or frame registration.

| Unit | Visible portion from top | Upright | Rotated 180° |
|---|---|---:|---:|
| A45530 right, traced | full | .858 | −.123 |
| A45530 left | full | .797 | .000 |
| A45530 bottom | 6/7 | .728 | .036 |
| A47154 upper | full | .548 | −.127 |
| A47154 bottom | 13/14 | .384 | .104 |

The two complete comparison units independently support turning the design at the opposite slope so each reads upright on approach. The **bottom** units helped fit the crop. Their full-design correlations were .095 and .283. In A45530 the rail cuts across the pale lower ring and hides the bottom sweep. In A47154 the lower limit is less certain. A few pixels of corner uncertainty and different exposures limit the interpretation. Pigment hues are estimates, not calibrated reflectance.

## D08 · distinguishing the finishes

The [flat control](https://github.com/simonlast/paris-exposition/tree/ad0f6ed6c221) treats the entire image as pigment. In the [mixed trial](../../../src/places/bridge/shops/soffitBoard.ts) six facets roll the white turn smoothly into the board. Only that branch rises. The red and yellow flowers and the hollow lower cup retain the board normal. The 8 mm crest is a modelling choice. Over a 0.892 m panel about 150 pixels wide this is only 1.35 pixels even before foreshortening, below corner-pick uncertainty. The two studies also differ in pigment values. Use the [geometry and light tests](../../../tests/soffit.test.mjs) to isolate the effect of changing the normal.

Run `python research/bridge-survey/soffit/edges.py` to sample three sections each across the stem and diagonal. Moving a cut by 18% of the stroke width leaves the diagonal's left-minus-right contrast negative in the traced unit (−35.8 to −11.6) and slightly positive in the other shop's upper panel (+0.3 to +13.5). The lower Lina unit stays negative (−24.7 to −19.1). Painted outlines and the surrounding flowers can explain some of these contrasts. A photograph with a resolved cast shadow or a section drawing would be much stronger evidence for depth.

## Upper-left curl and pale turn

In the three DELZA panels, the warm lobe near (58, 64) on the 320 × 420 drawing is wider than in the first trace, with a thinner brown opening around (32, 61). A second indentation appears toward the upper edge. The model gives these strokes curved painted contours. Their fine boundaries are estimates. Neither plate establishes a separate raised roll here.

C1 changed only this contour and fill. C2 also reduced the pale turn's RGB entries by 21%, cutting the left DELZA correlation from .808 to .734. C3 additionally reduced the turn's crest from 8 to 6.65 mm. It changed the five correlations by at most .006 and provided little evidence to alter the section. C5 retains the 8 mm section and reduces the turn's RGB entries by 10% before the pigment conversion. The cup and plain fields are unchanged. The measured turns remain brighter than the surrounding rail suggests.

| [Rendered detail](relative.md) | Earlier | C1 | C5 |
|---|---:|---:|---:|
| DELZA right | .814 | .835 | .850 |
| DELZA left | .808 | .808 | .786 |
| DELZA bottom | .713 | .726 | .741 |
| Lina upper | .559 | .580 | .555 |
| Lina bottom | .348 | .373 | .362 |
| Mean absolute error in curl contrast | .070 | .048 | .048 |
| Mean absolute error in turn contrast | .142 | .142 | .093 |

Correlation here includes the rendered daylight, exposure and surface relief. The orientation table above compares the unlit WebP. The left repeat pays the greatest cost for the gentler stem. The curl now reads too light in the left panel and the large corner offsets persist. Improving the shared placement remains a separate study.

Run from the repository root after any other scene bakes. The Becker walking probe includes the upper return above Lina.

```sh
python3 research/bridge-survey/soffit/paint.py
python3 research/bridge-survey/soffit/check.py
node --test tests/soffit.test.mjs
PYTHON=.venv/bin/python node tools/probe.mjs
PYTHON=.venv/bin/python node tools/probe.mjs --check
npm run compare -- --details
python3 research/bridge-survey/soffit/register.py .test/comparisons
```
