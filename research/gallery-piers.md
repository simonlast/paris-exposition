## Gallery piers and DELZA return

[18 June A45530](../public/photos/full/A45530.jpg) x1540–1800 y285–570 shows a narrow raised post cutting the two shallow dipping bands on the turret. The next turret, x1800–2040 y750–940, shows the pattern again. [5 October A47154](../public/photos/full/A47154.jpg) x1400–1800 y100–420 looks into a different side under diffuse light. The [April Rol](../public/photos/full/751.jpg) x5050–5460 y1700–2000 confirms successive alternating crests and vertical planes. The [28 April opposite end](../public/photos/full/753.jpg) x4840–5300 y1420–1710 shows the same upper rhythm over a **square** capital. These are distinct sections. On the [12 May broadside](../public/photos/full/A73764X.jpg) the dark head resolves to only about 30 pixels.

### G03 · profile

The model retains the square lower capital, puts a fitted round drum above it and carries two curved rims through eight narrow uprights. Eight is an estimate from projecting the four visible faces around the circumference. There is no unobstructed top view. The plain upper closure, radius, pigment and backs of the fins are inferred. The former inset tone is carried over the upper drum. No separate form was added at the small glint below the lamp.

The figures are native widths in pixels. Read the outline of the raised head against the sky, excluding the broad double cornice. Allow ±3 px on the soft May outline and roughly ±5–12 px on the other views. Lens and pose uncertainty are additional.

| Control | Left–right | Observed | Square envelope | G3 |
|---|---:|---:|---:|---:|
| A45530 nearest | 1558–1736 | 178 | 203 | 201 |
| A45530 next | 1874–2001 | 127 | 123 | 131 |
| A47154 nearest | 1500–1699 | 199 | 235 | 204 |
| 751 third | 5133–5342 | 209 | 225 | 198 |
| A73764X second | 873–904 | 31 | 27 | 31 |
| A73764X third | 1109–1138 | 29 | 26 | 30 |

A round section explains the relative change between broadside and oblique views better than the previous square. The nearest DELZA tower remains too broad. The A47154 crown stands too high against the lower courses and the second A45530 crown remains about 22 px left. These errors could also involve the gallery and camera solutions. No axis or camera moved. The closed drum uses 672 triangles per instance, replacing 576 plus nine boxes.

### G04 · side of DELZA

The visible outer return on A45530 x1510–1660 y1050–1670 has four main grooves. Inspect a greyscale mean over ±9 rows and smooth horizontally with Gaussian σ1.6 px. At row 1324 strongest local minima are x1547, 1577, 1606, 1632. Their 26–30 px spacing is nearly twice the projected pitch of the old eight shafts. Each has a narrow shadow and a triangular recess just under the head. The grooves drift slightly left down the plate. A47154 shows a distinct meandering cut on the Lina return. We retained that treatment and left unevidenced returns alone.

The first trial hid the last recess inside the square pier and washed out the other three. A diagonal cut into the lower shaft now allows the return to meet it. Each broad folded face has a shallow setback. The lamp edge above continues to the foot with an angled face instead of a square strip. Exact angles, the start of each fold in depth and the rear joint are inferred. The model's first-hit depth breaks at row 1324 are x1543, 1573, 1603, 1629. The intended dark valleys are just beside them. The last treatment reduced the excessively hard strips in the second trial. Daylight under the head remains too even, the nearest corner looks darker than the plate in some views, and the bright upper shaft beside the lamp is still wider than in the image. This is a partial match, about 3.1/4 for structure and 2.8/4 for appearance in the registered crops.

Use `node --test tests/arcade.test.mjs` to project the upper mesh and verify closed edges. Recompute the light buffers after changing geometry. Run `node tools/geometry.mjs` for full-scene first-hit checks at rows 1174, 1324 and 1580, soffit clearance and the pre-existing roof probes. The matched plates should be checked alongside walking views from either direction on the pavilion side.
