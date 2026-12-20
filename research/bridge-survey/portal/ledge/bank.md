# Landing edge below the southwest railing

## The 1925 sightline

Rol 751 resolves a pale coping against dark water. On the original 8470 × 6167 negative, eleven clear cuts between x 5660 and 6560 constrain the edge. The straight embankment used to project above the coping by about 33 pixels. The photograph leaves little room for this extra band. Léon A73764X has a vessel in front of the relevant stretch. A45420S looks along a different part of the quay.

From the repository root run `.venv/bin/python research/bridge-survey/portal/ledge/control.py` with NumPy and Pillow. Keep `lip.mjs` next to it. Node uses the registered 751 camera. The fixed cuts use 13-column median luminance and the first rise through 120/255 within 13 px above and 21 px below the projected coping. Compare to the upper envelope of the two physical edges. Negative offsets mean the modelled edge sits too high. The scripts record the tested sections. The assembled sightline check probes the actual mesh.

| Section | Mean error in px | RMS in px | Median absolute in px |
|---|---:|---:|---:|
| Straight bank | −33.04 | 33.06 | 32.78 |
| Coping alone | +1.15 | 5.28 | 4.73 |
| Narrow apron | −0.29 | 4.14 | 3.01 |

These are fit residuals on one negative. The last two differ by less than the likely blur and registration uncertainty. Depth and height trade off. The reconstruction keeps the previous elevation of −6.11 m, 0.16 m below the railing origin. In the bank frame with origin (0, 0, 56) and rotation atan(0.1) about Y, the outer face retreats from −0.845 to −0.39 m between stations −35.90 and −23.98 m. It returns into the abutment at −23.72 m. This retains solid support down past the river and preserves the grade at the adjoining landings. The exact turn and the concealed section are inferred.

## Later fabric

Use the eight-column cache from `python research/bridge-survey/axes/survey.py --cache /tmp/pont.npy --check`, then `python path/to/evidence.py /tmp/pont.npy`. See the axes study for IGN LiDAR HD, 3 March 2023, Licence Ouverte 2.0, strip and coordinate definitions. In the fence frame the sample extends from −10 to +6 m along the rail and from 0.40 to 1.65 m out toward the river. Only valid class 1 and 2 points are included.

Between heights −6.12 and −5.88 m, 185 returns span strips 39, 40 and 41, with 58, 58 and 69 each. Most are unclassified. They support a modern surface beyond the rail. Its date, paving and extent in April 1925 remain uncertain. Only 15 lower wall returns between −7.40 and −6.30 m occur, all on strip 39. Another 31 around water level, −8.30 to −7.70 m, also come from strip 39 alone. Exclude these from estimating a submerged profile or a step. The three-strip evidence for an upper surface is why the model retains a small apron.

## Ambiguous loop

At 751 x 6650–6840, y 4480–4910 the terminal scroll overlaps another dark loop near x 6750, y 4703. No knot, fixing or independent view establishes a rope or a second scroll. The current sun direction would project the first scroll onto the plinth farther right, around x 6814–6832. This alone cannot establish a separate object. Leave the lower loop unresolved.
