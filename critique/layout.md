# Layout check against the air photograph

The straight-down photograph of 24 May 1925 (A-145_0002) against release 9, 22 December 2026. Rerun it at each release.

## How to run it

```
python3 tools/airSheets.py jobs .test/air
node tools/locate.mjs .test/air                 # wait for six tiles, then create .test/air/stop
python3 tools/airSheets.py sheets .test/air
```

The sheets of the last run are in the shared project folder under `aerial/layout/`. Each sheet has the photograph on the left and the scene on the right, on one grid of site metres. The pair is also a comparison in the archive. It has no orb in the scene.

## How far to trust it

- Positions on the ground are good to about 2 m. Differences under that are not listed.
- **The plane flew at about 2,200 m, not 1,000 m.** The lens of the slanted plates gives that, and so does the lean of the bridge pylons (between 1,980 and 2,130 m). Tall things lean away from about (62, 353) by 1/2200 of their distance for each metre of height. That is 1 to 2 m for a ten metre pavilion on the Cours-la-Reine, less than half of what our notes said until now. Anything placed with the old figure there stands about 2 to 3 m too far south.
- Nothing is seen north of about z -165, so the north half of the Cours-la-Reine, both palaces and the Porte d'Honneur are not checked here. Use A-144_0025 for those.
- Roofs under trees are hidden. Where the scene has a building and the photograph shows only leaves, it says "not seen".
- It is 24 May, before some planting and the last signs. See [what counts](rules.md).

## Differences

"Move" is what the scene has to do. West and north are negative.

### River, city and backdrop

| What | Scene | Photograph | Change |
|---|---|---|---|
| Right bank, east of the bridge | Water's edge at z -67 at x 160, and -83 at x 280 | z -88 and z -101 | The river is 18 to 21 m too narrow there |
| Right bank, exposition platform | Straight bank | A platform out to z -62 at x 20 and -74 at x 140, with a round corner at x 142, then back 15 m to the old wall | Missing |
| Right bank, west of the bridge | Edge at z -27 at x -200 | z -42, with a platform from x -160 to the bridge | 10 to 15 m too narrow |
| Pont des Invalides | Leans the wrong way: centre x -229 at the north end, -233 at the south | x -239 at the north, -229 at the south | Turn about 8° |
| City blocks west of the esplanade | | | Move 5 to 10 m south, more towards the south |
| City blocks east of the esplanade, south of z 280 | | | Move 4 to 8 m south and 3 to 5 m east |
| Quai d'Orsay, x 125 to 285, z 35 to 85 | Thin rows, bare ground | Closed canopy, two to three rows deep | Trees missing |
| Large boat moored at x -108 to -70, z -44 | None | Yes | Missing |

The Invalides moat, its lawns and the south square agree within 2 m, so the city blocks are out against them and not the photograph.

### Cours-la-Reine

| What | Scene | Photograph | Change |
|---|---|---|---|
| Two dense double rows of trees, x -215 to -40 and 40 to 230, z -160 to -60 | Bare sand on the south side, thin rows elsewhere | Closed canopy, with the pavilions in the gaps | The largest difference on the site |
| Japan, by the river (62) | A 33 by 27 m blue roof at (66, -76) | A pyramid roof of 14 by 18 m centred on (67, -78), pergolas west of it at x 49 to 60 | Wrong building |
| Austria (63) | A 30 by 28 m grey shed at (96, -83) | Terraces and stairs at x 80 to 107, z -97 to -73, with a low dark roof at x 94 to 107 | Wrong building |
| Japanese house and garden (62) | House at (30, -94) | Roof at (30, -105) | Move about 10 m north |
| Pavilion 74 | One hall, x 77 to 114 | A round and a square roof at x 78 to 97, then a separate V-shaped one at x 98 to 113 | Wrong shape |
| Belgium (75), east wing | Thin wall and a slender tower at x 58 | A full building, x 43 to 64, z -147 to -134 | Missing |
| South row 78 to 82 | Turkey's dome at (-113, -86) | Dome at (-118, -88), the row runs on as one line of joined roofs | Move about 4 m west |
| Yugoslavia (86) | (-153, -112) | (-153, -116) | Move 4 m north |
| Pavilions 70 to 72 | Three hipped halls | Not seen, trees | Check on A-144_0025 |

Monaco, Sweden, Poland and the long Austrian hall are right.

### South esplanade

| What | Scene | Photograph | Change |
|---|---|---|---|
| Curved covered walks from the south wine towers to the Cour des Métiers | None | Two quarter circles, from (-43, 478) round to (-28, 511), and the mirror of it | Missing |
| Lalique fountain | Basin 12 m wide at z 493, with two pale triangles beside it | Basin 18 m wide at (-1, 491), no triangles | Too small |
| Round fountain (37b) | (0, 288) | (-1, 295.5), 16 m wide | Move 7 m south |
| Copenhagen (43) | Two octagons, 11.6 m | Two white roofs, 12 by 17 m, straight on the west and curved on the east, x -52 to -40, z 145 to 162 and 180 to 196 | Wrong shape |
| Nancy, south end | A second small dome at (21, 410) | Flat roof there, one dome at (24, 392) | Remove it |
| Maison Fontaine (12) | Flat white roof | A dark dome 13 m wide at (24, 431) | Dome missing |
| Roubaix (16) | Square, (24.6, 349) | Octagon of 18.5 by 17 m at (25, 352.5) | Move 3 m south, wrong shape |
| Garden south of Maison Fontaine | None | Octagonal, 17 m wide, at (24, 449) | Missing |
| Mulhouse (17) | 11 m wide | 17 m wide, x -35 to -17 | Too narrow |
| Lyon (15) | Lantern at (-24, 387) and a half dome at z 403 | One octagonal lantern at (-26, 392), cut corners at both ends | Wrong roof |
| Whole west row, plots 11 to 19 | | | Move about 2.5 m west |
| North-west wine tower | (-53.5, 297) | (-55.8, 294) | Move 2 m west and 3 m north |
| Cour des Métiers, court | Opening 24.5 m wide, centre z 542 | 21 m, centre z 545 | Move 3 m south, smaller |
| Cour des Métiers, sides | White roofs fill z 512 to 535 | West: an open pergola. East: a small pavilion at x 32 to 47, z 518 to 533 | Wrong shape |
| Pavilion 38's twin of the Diamantaires | None | An 11 m octagon at (47, 267) | Missing |

The avenue, both galleries, the other three towers, Studium Louvre, La Maîtrise (within 3 m) and the four domes of the court entrance are right.

### Ground and gardens

| What | Scene | Photograph | Change |
|---|---|---|---|
| North avenue lawns | Two, at z 172 | Six, with cut corners, 28 m wide, centred on z 138, 172 and 205 on both sides. The pavilions stand in them | Four missing |
| Hedges on the south avenue | Strips 1.2 m wide at x -12.5 and 12 | Beds 4 to 4.5 m wide, x -15.7 to -11.6 and 9.4 to 13.6, open at each cross path | Too thin |
| Beds round the Sèvres oval | Two | Ten or more, between z 215 and 250 on both sides | Missing |
| Sèvres garden | Two white roofs on sand | A planted oval, dark with a pale kerb, x -31 to 30, z 257 to 277 | Missing |
| Large Sèvres jars | x -13.3, -4.2, 4.7, 13.3 | x -18, -7.5, 3, 13.3 | Wider spacing |
| Tram loop | None | A dark oval, x -60 to -2, z 84 to 103 | Missing |
| Trees between the quay and the station, x -110 to -50, z 75 to 118, and x 50 to 100, z 78 to 98 | About eight | Closed canopy | Missing |
| Round pavilion on the lower quay | None | 20 m across at (-157, 75) | Missing |
| Pavillon du Vitrail (53) | A box, x 94 to 148 | Three gables side by side, x 88 to 120, z 40 to 55 | 28 m too long |

## What this check does not say

It compares where things are and what shape their roofs have. It says nothing about fronts, materials or height.
