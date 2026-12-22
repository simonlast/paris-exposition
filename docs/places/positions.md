# Finding positions

One unit is one metre. x runs east, z runs south, and the centre of the bridge is 0, 0.

## The air photographs of 24 May 1925

From IGN's open archive, Licence Ouverte 2.0. The files are in the shared project folder under `aerial/`.

- `plan-1925.jpg` looks straight down, north up, 5 pixels to the metre: `x = px / 5 - 230`, `z = py / 5 - 215`. It covers x -230 to 230 and z -168 to 700, and is good to about 2 m at ground level.
- Tall things lean away from about (62, 353) by 1/2200 of their distance for each metre of height. On the Cours-la-Reine that is about 0.2 m per metre. Read the foot, not the roof. Shadows fall north. Until 22 December this page gave a lean more than twice as large, so check positions that were corrected with it.
- The whole scene is drawn beside it at each release. [What differs, in metres](../../critique/layout.md).
- `plan-1925-plots-*.jpg` shows the same with our plots in red.
- A-144_0025 (Grand Palais, Cours-la-Reine, bridge) and A-144_0046 and 0047 (esplanade) are sharp slanted views of every roof.
- More frames are at `data.geopf.fr/telechargement/resource/pva/CF0A-1445`. Ask for one a second.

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
