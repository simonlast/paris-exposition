# Western key · galley, flanking figures and clearance

This measurement study extends the [four-camera fit](README.md). It concerns the Seine and the arms of Paris on the downstream face. Look east from the river. N is the figure on the left, S on the right. The [credits, licences and original image hashes](sources.csv) apply to the photographs used for measurement. No image files are needed to reproduce the calculations.

## Evidence

| Feature | Measured constraint | Limits |
| --- | --- | --- |
| Armorial field | The frontal outline spans approximately 2.01 m along the bridge and 1.10 m vertically, from Y 1.07 to 2.16 m. The ship faces north. | The outline assumes a plane at X −20.65 m. At its lowest point it would sink into the existing cornice. The true backing curves. |
| Seven oars | The blade ends run from station −0.257 to +0.479 m, rising from Y 0.917 to 0.988 m. Adjacent spacing is 0.116–0.127 m along the bridge. | In c17 the five identifiable blade tips miss by 58–151 mm. Count and overall spacing are more reliable than individual angles. |
| Volutes | The two lower scroll eyes are near (−20.95, 0.78, 1.25) and (−20.93, 0.82, 3.18) m. The modelled fascia is about 0.38 and 0.34 m behind them respectively. | The south eye misses by 66 mm in c17. No third view was measured for the north eye. |
| Hanging legs | Both knees project to about X −21.5 m. The north toes turn back towards the girder. The south toes project towards the river. | The north toe check misses by 60 mm in b3. The earlier south [right foot](points.csv) checks miss by 45–126 mm. The estimated gap to the iron differs by over a metre. Mirroring one leg would lose this distinction. |
| Lower flower | The six-point ornament spans about 0.84 × 0.80 m. The central mark lies roughly 0.13 m in front of the current rib. | The points are a frontal trace. Petal depth and attachment are unresolved. |

Reject the N urn aperture match. Its two fitted observations already disagree by about 37 cm at the object. Elbows, fingers, toes and rounded anatomical centres can shift appreciably with viewpoint. A small two-view discrepancy alone does not establish a depth. The S elbow has a 5 mm fit residual yet misses by 249 mm in c17. Modern reed tips give an approximate height of 4.39 m above the survey datum. Their number and state in 1925 remain uncertain.

## Controls and reproduction

[Pairs](pairs.csv) contains 37 manual feature correspondences in the preview coordinates defined in the [camera study](README.md). The first 21 used enlargements of three native crops. The crop origins and widths in pixels are c10 (1900,420), 1300 shown at 1000, b2 (1780,885), 1390 shown at 800, and c17 (2350,900), 790 shown at 580. Converted fractions retain the scale conversion, without implying subpixel accuracy. The remaining marks use full previews. The b3 image follows the same single rotation as the calibration. A blank means no measurement.

[Measures](measures.csv) uses only c10 and b2 to triangulate each point. Cameras stay fixed. Fit maximum is the larger of those two reprojection errors, scaled by range over focal length to approximate transverse millimetres. The c17 and b3 errors use the same scale on observations withheld from triangulation. All four poses contain calibration errors. None of these numbers bounds the true depth error.

[Traces](traces.csv) gives 105 ordered frontal marks in c10. Each group of marks is back-projected onto a stated constant-X plane in [contours](contours.csv). These are outline guides. No second camera measured those planes. X points east, Y up and Z south, in metres. The station b follows [bridgeSurvey.ts](../../../src/archive/surveys/bridgeSurvey.ts). The final four columns in both output tables predict native pixel locations for the [April Rol plate](../../../public/photos/full/751.jpg) and [May Léon autochrome](../../../public/photos/full/A73764X.jpg). Inspect x2780–3220, y2600–3070 and x280–525, y860–990 respectively. Neither plate contributed image coordinates to this fit.

[Contact](contact.csv) samples the assembled bridge iron along parallel rays from X −24 m to −19 m. A positive clearance is the distance from the landmark eastwards to the first visible metal at that Y and Z. An empty hit means no surface in that interval. The last 13 rays sample a central section at Z 2.14 m. The fascia projects to X −20.67 m at Y 1.05 m and retreats to X −20.20 m at Y 1.75 m. Keep air behind the upper work and check where the lower curls meet the metal. These are model clearances, without evidence of concealed fittings.

From the repository root with the existing project dependencies plus NumPy and SciPy, run

```sh
python research/bridge-survey/cartouche/fit.py
python research/bridge-survey/cartouche/measures.py
node research/bridge-survey/cartouche/contact.mjs
```

The latter two check the published tables. Pass `--out DIRECTORY` to either to write new tables. The contact test always reads the neighbouring measures.csv and points.csv. Recheck those before interpreting a changed clearance.
