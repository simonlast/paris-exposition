# A73765X · a foreground check on the northern landing

The [12 May scan](../../public/photos/full/A73765X.jpg) includes the north bridgehead, the southern shoulder of the Grand Palais, and the opposite face of Délices. A local fit of the pylon, lamps and gate gave 2.91 × 6.32 px RMS at the bridge. In the full frame that lens put the foreground crowns in front of the palace and clipped three of the six parasols. The error is obvious only when leaving the calibration area. Preserve the [landing-only test](north.md) as originally measured.

## Reproduce

Install the [survey dependencies](grand-palais.md) and run from the repository root.

```sh
.venv/bin/python research/bridge-survey/grand-palais.py --cache /tmp/grand-palais.npy
.venv/bin/python research/bridge-survey/may-depth.py --cache /tmp/grand-palais.npy
node --test tests/future.test.mjs tests/north.test.mjs tests/quayBoat.test.mjs
npm run compare -- --study
```

The last command renders the whole frame and three detail pairs in `.test/studies`. An empty canvas initially went unnoticed because the stationary eye was present but the general view height was missing. The CLI now checks the rendered pixels before saving and the study test requires both heights. These images never enter the human comparison grid, or a camera's acceptance score.

## Method

The [solver](may-depth.py) keeps the eleven original quay marks. It compares nine approximate edge normals to the projected envelope of the permanent building using the same modern returns as the [DELZA solve](delza-depth.md). It adds the positions of the first and fourth visible yellow crowns and the diameters of the first two. Both sets of camera priors favour the lower promenade. Here the widths on Z and Y are relaxed to 7 m and 1.5 m to allow an elevated position. Lens shift remains coupled to tilt. The study keeps the boat pose, all six pole positions, deck elevation, and size and construction of each canopy unchanged. These are model assumptions. Water level and outfit could vary.

There are six caps in the [side view](../../public/photos/full/A73764X.jpg), five whole or partial ones in the foreground of this plate. Test both contiguous assignments. Omitting the last cap gives a robust cost of 14.63 and predicts diameters 312, 281, 255 and 234 px where the first four span roughly 277, 250, 229 and 201 px. Omitting the first gives 10.67 and diameters 269, 246, 227 and 204 px. The [provisional camera](../../tools/studies.mjs) uses the latter. Its optical centre at X −134.42, Y −2.36, Z 80.78 is about 12 m back from the previous estimate. The implied footing requires further investigation. Keep this view out of walking links.

| Check in the native frame | Result |
| --- | --- |
| Pylon and gate RMS in x and y | 2.9, 6.2 px |
| Board triangulated against Rol, distance between rays | 0.11 m |
| Nine roof tangents | within 14.1 px |
| First and fourth cap positions, model minus plate | −4, −14 and +5, +28 px |
| Second, third and fifth positions | +55, +1 and +82, +8 and −89, +41 px |

The other three positions were checked during development. They give a sense of the uncertainty. The first cap outside the frame projects to x −287. The test computes these residuals on the current canopy meshes. It retains the independent A73764X check over all six caps. No individual canopy shift is justified yet. In particular the near coping, gangway, low windows, decorative panels, spacing of the chairs and opposite restaurants are conspicuous discrepancies. The foreground visitors are excluded by project scope.
