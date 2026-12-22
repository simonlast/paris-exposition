# Finding positions

One unit is one metre. x runs east, z runs south, and the centre of the bridge is 0, 0.

## The air photographs of 24 May 1925

From IGN's open archive, Licence Ouverte 2.0. The files are in the shared project folder under `aerial/`.

- `plan-1925.jpg` looks straight down, north up, 5 pixels to the metre: `x = px / 5 - 230`, `z = py / 5 - 215`. It covers x -230 to 230 and z -168 to 700, and is good to about 2 m at ground level.
- Tall things lean away from about (62, 353) by 1/2200 of their distance for each metre of height. On the Cours-la-Reine that is about 0.2 m per metre. Read the foot, not the roof. Shadows fall north. Until 22 December this page gave a lean more than twice as large, so check positions that were corrected with it.
- The whole scene is drawn beside it at each release. [What differs, in metres](../../critique/layout.md).
- `plan-1925-plots-*.jpg` shows the same with our plots in red.
- A-144_0025 (Grand Palais, Cours-la-Reine, bridge) and A-144_0046 and 0047 (esplanade) are sharp slanted views of every roof. Give `tools/airCamera.py` pixels of `public/photos/full/A-144_0025.jpg`: other copies keep the border of the scan, which moves everything 15 m.
- More frames are at `data.geopf.fr/telechargement/resource/pva/CF0A-1445`. Ask for one a second.

## The fair and the survey are two frames

`plan-1925.jpg` is about 2% larger than the modern survey (IGN's houses, LiDAR, the bridge) and turned by half a degree. Most pavilions were placed on it, so the scene is in the frame of that photograph and a surveyed thing beside it stands up to 15 m out. One map fits 18 surveyed places, each left out in turn, to 0.9 m:

`w = -0.0000030554 x + 0.0000107465 z + 1`, `X = (1.0171 x + 0.00356868 z - 0.411699) / w`, `Z = (-0.0149579 x + 1.03019 z - 3.44103) / w`

| Surveyed place                         | Moves in x | Moves in z |
| -------------------------------------- | ---------: | ---------: |
| Bridge, north pylons                   |         -1 |         -5 |
| Bridge, south pylons                   |          0 |   -1 to -2 |
| Grand Palais, south front (-92, -151)  |         -3 |         -7 |
| Petit Palais, south corner (118, -228) |         +1 |        -13 |
| Houses west of the esplanade, z 520    |         -1 |        +13 |
| Houses east of the esplanade, z 510    |         +3 |         +7 |
| Invalides, front (0, 731)              |         +2 |        +13 |

- **Placing something read off IGN or OpenStreetMap on the left bank?** Carry it over with `settle` in `src/backdrop/frame.ts`. `tools/parisCity.py` does it for the houses and streets.
- **Placing something read off `plan-1925.jpg` or fitted to pavilions?** Change nothing.
- **The right bank follows the survey.** Both palaces, the clock tower, L'Esprit Nouveau, the river walls and the Place de la Concorde are right against the bridge. The pavilions and the gate were read off `plan-1925.jpg` and stand too far north, by the table below. When you rebuild one of them, put it where `tools/airCamera.py` says.
- Do not move the palaces north to meet the pavilions. We tried 6 m on 22 December: the clock tower left its place in A46137S and 696, and no comparison gained.
- Beyond the edge of the photograph (x -330 to 400) the map is a guess. It fades out between 1,000 and 1,200 m from the bridge.
- Heights: the scene is level, Paris is not. Against the bridge the esplanade lies 1 to 2.6 m lower, the front of the Invalides 2 m higher and its dome 3.7 m higher (IGN terrain model). The building carries that difference.
- Measure it again with `tools/airFrame.py` (20 seconds).

### How far the right bank is out

From A-144_0025, whose camera is solved on the four pylons alone. Good to about 1 m. Metres that the scene's version has to move, east and south positive.

| What                   |     East |     South |
| ---------------------- | -------: | --------: |
| Porte d'Honneur        |       -3 |        +6 |
| Clock tower            |        0 |        +2 |
| Italy                  |       +1 |  +4 to +5 |
| Great Britain          | +1 to +2 |        +6 |
| La Tamise, upper roof  |       +4 |        +4 |
| Belgium                |        0 |        +6 |
| Austria, the long hall | -1 to -5 | +7 to +10 |
| Monaco                 |       -1 |        +8 |
| Sweden                 | -1 to -3 |  +8 to +9 |

### One map for the right bank, and a drive of its own

Measured on 22 December 2026 for the move of the north block. Laid flat in the frame of the bridge, A-144_0025 and `plan-1925.jpg` (through the map above) show the same kerbs, shadows and walls between Britain, Belgium and the gate within about a metre. So the ground there is fixed by two photographs. Sheets and script: `outline/north-block/` in the shared folder.

- **No single shift fits.** Everything that was read off `plan-1925.jpg` moves back through the inverse of that map. That is 4 m south at Turkey, 5 to 6 m at Britain and Italy, 8 m at Belgium, Austria and the gate, 9 m at Sweden, 10 m at Poland, with 3 m west there and 3 m east at Yugoslavia. Roofs that were read without their lean move 1 to 2 m less, which gives the measured table above. The same holds for the rows of trees.
- East of x 230 no photograph checks the map. It asks for 13 m at the Concorde gate, which nothing confirms.
- **The gate** has its front pillars on z -162 (ours -167.1) at x -14, -7.3, 7.2 and 13.7, so its middle is x -0.1 (ours 2.48). Its four rows are 11 m apart, as built.
- **The Cours-la-Reine drive is wrong by more than the rest.** Its middle runs through (-210, -124), (-125, -133.6), (30, -151.7) and (140, -162.7), 8 to 9 m wide. Ours is z = -156 - 0.1 x: 7.5 m too far north in the east and 10 to 11 m in the west. The southern front of the gate stands 6 m clear of the drive, on a pale pavement.
- **The forecourt has another shape than ours.** Two cobbled fans meet at a mouth 5 m wide at (-0.5, -160), the west kerb of the avenue behind the gate runs at x -6 and the east one at x 9.5, and a tramway bends from the drive into the bridge round a mast on a round island at (12.4, -136).
- To lay the slanted scan flat, a pixel of the 3600 px picture is 1.79195 pixels of the full scan, from (147.9, 151.0). Scaling by the widths is wrong by 5% and moves the ground by up to 10 m.

## Plumet's plan of 1925

Pixels of the full scan (steedman 145): `x = (1156 - X) * 0.47`, `z = (1400 - Y) * 0.47`. It was printed before everything was built. Where photographs and the air view agree against it, follow them.

## Which source to trust

1. The air photograph for where a thing stands.
2. Several ground photographs solved together for its size and height.
3. The plan for what the others do not show.

- Fits that agree with each other can all be wrong. The Lambert gardens' cameras agreed and were 10 m out. Italy was fitted to two views from the same side and was 4.5 m out. Tie every fit to a point measured from elsewhere.
- Solve several plates at once with one shared layout, and give the air positions as loose limits.
- A camera height of about 1.55 m gives the scale.
- `src/places.json` holds the general plan, and `src/model.ts` overrides many sizes and positions. Check both before calling a building wrong.
- Museum dates can be wrong. A47963 is catalogued as 30 November, but its shadows fit mid-September.

## Adding a photo comparison

- Skip a photograph whose place and direction nearly repeat an existing one. The ones left out are in [shop cameras](../../research/shop-cameras.md).
- Draw a rough camera, match about ten corners by eye, find them in the scene and solve. Under 2% of the picture height is a good fit. A large miss usually means that the scene is wrong, not the camera.
- When a building moves, move its cameras too, and compare again.
- Crop report plates with `tools/plates.py`. Set the box by hand when the sky is pale.
- Run `npm run sources` afterwards. A new comparison needs a catalogue entry.
