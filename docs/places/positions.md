# Finding positions

One unit is one metre. x runs east, z runs south, and the centre of the bridge is 0, 0.

## The air photographs of 24 May 1925

From IGN's open archive, Licence Ouverte 2.0. The files are in the shared project folder under `aerial/`.

- `plan-1925.jpg` looks straight down, north up, 5 pixels to the metre: `x = px / 5 - 230`, `z = py / 5 - 215`. It covers x -230 to 230 and z -168 to 700, and is good to about 2 m at ground level.
- Tall things lean away from about (62, 353) by 1/2200 of their distance for each metre of height. On the Cours-la-Reine that is about 0.2 m per metre. Read the foot, not the roof. Shadows fall north. Until 22 December this page gave a lean more than twice as large, so check positions that were corrected with it.
- The whole scene is drawn beside it at each release. [What differs, in metres](../critique/layout.md).
- `plan-1925-plots-*.jpg` shows the same with our plots in red.
- A-144_0025 (Grand Palais, Cours-la-Reine, bridge) and A-144_0046 and 0047 (esplanade) are sharp slanted views of every roof. Give `tools/airCamera.py` pixels of `public/photos/full/A-144_0025.jpg`: other copies keep the border of the scan, which moves everything 15 m.
- More frames are at `data.geopf.fr/telechargement/resource/pva/CF0A-1445`. Ask for one a second.

## The fair and the survey are two frames

`plan-1925.jpg` is about 2% larger than the modern survey (IGN's houses, LiDAR, the bridge) and turned by half a degree. South of the river most pavilions were placed on it, so the scene there is in the frame of that photograph and a surveyed thing beside it stands up to 15 m out. One map fits 18 surveyed places, each left out in turn, to 0.9 m:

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

- **Placing something read off IGN or OpenStreetMap on the left bank?** Carry it over with `settle` in `src/places/city/frame.ts`. `tools/parisCity.py` does it for the houses and streets.
- **Placing something read off `plan-1925.jpg` or fitted to pavilions?** Change nothing.
- **The right bank follows the survey**, see below. Do not carry anything there with that map.
- Beyond the edge of the photograph (x -330 to 400) the map is a guess. It fades out between 1,000 and 1,200 m from the bridge.
- Heights: the scene is level, Paris is not. Against the bridge the esplanade lies 1 to 2.6 m lower, the front of the Invalides 2 m higher and its dome 3.7 m higher (IGN terrain model). The building carries that difference.
- Measure it again with `tools/airFrame.py` (20 seconds).

### The right bank stands on the official plans

Since release 24 everything north of the river follows plans VI, VII, IX and XI of the [official report](https://cnum.cnam.fr/pgi/redir.php?ident=GDFOLXAE11&onglet=c). They may be measured and linked, not published. Laid over IGN's survey photographs of today and of 1950 to 1965, with the bridge, the river walls and the palaces as marks, each is right to about a metre.

| Plan | Ground | Frame |
| --- | --- | --- |
| VI | Bridge to the Concorde | `x = 405.347 - 0.18498 X - 0.021983 Y`, `z = -92.345 + 0.021983 X - 0.18498 Y` |
| VII | Pont des Invalides to the bridge | `x = 104.123 - 0.190347 X - 0.0201329 Y`, `z = -50.476 + 0.0207078 X - 0.1874755 Y` |
| IX, XI | Cours Albert I<sup>er</sup> | `frames` in [`src/places/albert/plan.ts`](../../src/places/albert/plan.ts) |

X and Y are pixels of the plate scaled to 1900 wide. Scripts are in `outline/north-block/` of the shared folder.

- **Trust the plan over A-144_0025 away from the bridge.** Its camera was solved on the four pylons. East of x 140 it reads 2 to 4 m wrong, and on the low quays about 2 m too far south.
- **Trust photographs for shape, and the plan for size.** A pavilion fitted to its photographs alone can be any size. Sweden stood 16% too large until plate VI fixed its front at 9 m. Bretagne was 13% too large, Poland 5%. The quickest check is to lay the footprint that stops a visitor (`inside` in `src/world/model.ts`), the cameras and the trunks over the plan: a trunk or a fence in front of a lens means that something has the wrong size. Poland was 8 m too long behind a correct front; the section's own floor plan and three photographs settled it (`polishPlan` in `src/places/cours/plan.ts`). The Netherlands and Czechoslovakia stand at their places on plate VI since then.
- **The main gate** is a compromise. Plan VII puts its middle at x 0.6 and its front pillars at z -161.3. A46137S, which looks across it to the clock tower, wants 1.5 m further west and 1 m further north. It stands at -0.2 and -162.6. RP-F-2012-96-155, from the Petit Palais, asks for the same: with the camera solved on the gate's own shafts, the clock tower comes out 0.75 degrees too far right, which a gate about 1.5 m further west would mend.
- **Trunks, kerbs and boards** come straight from the plans: `src/plants/northTrees.json`, `src/ground/layout.ts` and `src/places/gates/fencePlan.ts`.
- Do not move the palaces, the clock tower or L'Esprit Nouveau. They follow the survey, and plan VII agrees with them.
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
- `src/world/places.json` holds the general plan, and `src/world/model.ts` overrides many sizes and positions. Check both before calling a building wrong.
- Museum dates can be wrong. A47963 is catalogued as 30 November, but its shadows fit mid-September.

## Adding a photo comparison

- Skip a photograph whose place and direction nearly repeat an existing one. The ones left out are in [shop cameras](../../research/shop-cameras.md).
- Draw a rough camera, match about ten corners by eye, find them in the scene and solve. Under 2% of the picture height is a good fit. A large miss usually means that the scene is wrong, not the camera.
- When a building moves, move its cameras too, and compare again.
- Crop report plates with `tools/plates.py`. Set the box by hand when the sky is pale.
- Run `npm run bake -- sources` afterwards. A new comparison needs a catalogue entry.
