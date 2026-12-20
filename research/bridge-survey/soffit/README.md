# Painted units above the shopping street

See the [section and registration measurements](soffit.md). Use the original [A45530](../../../public/photos/full/A45530.jpg) and [A47154](../../../public/photos/full/A47154.jpg) scans, by Auguste Léon, Musée départemental Albert-Kahn. The repeated motif is painted on the underside of a recessed board in this reconstruction. The photographs support the pigment boundaries and the shadows from the surrounding rails. Their depth resolution does not distinguish brush thickness or confirm metal leaf.

The 320 × 420 drawing is a manual transcription of the right unit in A45530. Corner picks in native pixels from the top left are (1056,367), (1215,344), (1282,571), (1130,587). The silver-grey bend rises from the lower edge to the right. There are two broken ochre rings at the upper edge, a hollow pale ring below, a second pale sweep clipping the bottom and stacked russet and ochre shapes between them. The scan does not resolve individual stroke edges. Estimated paint contours are perturbed by roughly 1.5 mm RMS at a physical width of 0.9 m, with no artificial lighting, relief or copied photographic grain.

Run `python research/bridge-survey/soffit/paint.py` from the repository root using Pillow, NumPy and PyMuPDF to regenerate the sRGB WebP. Run `python research/bridge-survey/soffit/check.py` to check the asset. The control rectifies each quadrilateral to 160 × 210, compares luminance after a 4 px Gaussian blur and excludes 8 px on each side. Correlation compares the arrangement of shapes, not the exposure or frame registration.

| Unit | Visible portion from top | Upright | Rotated 180° |
|---|---|---:|---:|
| A45530 right, traced | full | .854 | −.103 |
| A45530 left | full | .774 | .013 |
| A45530 bottom | 6/7 | .729 | .021 |
| A47154 upper | full | .498 | −.129 |
| A47154 bottom | 13/14 | .351 | .080 |

The two complete comparison units independently support turning the design at the opposite slope so each reads upright on approach. The **bottom** units helped fit the crop. Their full-design correlations were .054 and .230. In A45530 the rail cuts across the pale lower ring and hides the bottom sweep. In A47154 the lower limit is less certain. A few pixels of corner uncertainty and different exposures limit the interpretation. Pigment hues are estimates, not calibrated reflectance.
