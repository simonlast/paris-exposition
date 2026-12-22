# Italy and the outer pavilions

What to take next, with the Porte d'Honneur, Tourisme and Britain, is in [the record](../../critique/views/italy-and-the-outer-pavilions.md).

The Italy thread also owns the main gate, the Tourisme pavilion and Britain.

## Main gate (plot H)

Code in `src/honour.ts` and `src/honour/`, cameras in `src/northSurvey.ts`, [measurements](../../research/atlas/honour.md).

- Position and sizes were solved from three plates together. Do not move it to suit 696 or the air view.
- The pair of banded masts stands beside the gate, on the detailed plan too. Tall double-armed street lamps, 7.8 m high, stand on the paved island and by the west kerb (A45523S, A45525, 696). One photograph alone put the first 5 m too far west; always sight from two.
- CNAM-III-5 is the last gateway of the east side, from the north. The last gateway of each side is wider and has a recess behind it.
- The low fence before the last gateway is cut short to leave a way in, which the photograph does not show.
- The ground before the gate is laid with setts (A46338S).
- Open: the subject over the third gateways, the statue groups behind, and the Grand Palais lantern, which is a dark ribbed dome in A47920.

## Porte d'Orsay

Code in `src/outer/porteOrsay.ts`, camera in `src/outer/survey.ts`, [evidence](../../research/atlas/outer.md).

- Position along the quay is good to about 2 m. The canvas is a copy of two autochromes, made by `tools/voguet.py`.
- The town's ground from x 150 lies 3 cm above the bank. Setts and rails step up there.
- Open: the market stalls to the north, and the back of the canvas, which no photograph shows.

## Italy (plot 83)

Sizes in `src/italy/plan.ts`, cameras in `src/italy/survey.ts`, [evidence and the ranked list of gaps](../../research/atlas/italy.md).

- It stands at x -27.37, z -126.6. The plan, A45536 and A45525 agree. The two views from the river alone would put it 4.5 m further south. Do not move it back to suit them.
- Each capital has a lettered drum. ITA and SAC can be read in A47919S; the rest of the words, ITALIA and SACRA, is a guess.
- The best scans of the front are A47919S and A45523S, in `public/photos/full`. Brasini's drawings and the photographs of Lombardy may only be linked.
- The entrance hall is in `src/italy/hall.ts`, its light in `src/italy/hallLight.ts`. Sizes were solved from A47910 and the front's plan together. The doors swing open as you come up the steps, and the hall is drawn only then. Walking limits are `hallOpen` in `plan.ts`.
- The silver frieze is copied from A47910 by `tools/italyFrieze.py`. Raise the number in its address in `src/italy/index.ts` whenever it changes.
- The hall has its own light, traced from its windows. The sun map does not reach in. A tree crown or a piece of the front that enters the room shows up black.
- Inferred in the hall: the side with the door, the vases by Chini, the copy of the frieze over the vaults and the colours of the leaded glass.
- Missing: the figures and garlands on the side panels, the four bronzes by Cataldi on the hall's columns, the commissioner's office (A47911), the octagonal hall and the rear porch.

## Porte d'Honneur from inside

- From inside (CNAM-II-10) the Grand Palais dome seems to float, with sky under it.

## The outer pavilions

Code in `src/outer`, positions in `src/outer/plan.ts` and the garden around L'Esprit Nouveau in `src/outer/espritGarden.ts`.

- L'Esprit Nouveau faces south, with the diorama hall to the west and the lettered wall to the east. Plumet's plan draws it the other way round, and the photographs and air view overrule it.
- Its position is good to about 1 m: the air view D-117.24 shows the east wall at x -159.7 and the north edge at z -215. Do not move it back east. The photographer of the lettered wall would then stand inside the Grand Palais.
- Colours of walls and rail panels follow Le Corbusier's own caption to the front view: burnt sienna, white, light grey, pale ochre, blue on the inside. The two big letters follow the copy in Bologna.
- Open to visitors on foot. Floor, furniture limits and the way in are `rooms`, `furniture` and `passages` in `src/outer/plan.ts`, checked by `tests/interiors.test.mjs`. The steps by the west door are inferred.
- No trunk stands before the front. The photographs show it bare from the oval hall to the south-east corner, where two trees flank the walk. Keep new planting out of that view.
- Photographs of the Fondation Le Corbusier are for study and links only.
- The west end of the diorama hall touches the palace wing and overlaps it by about a metre. Its real gap is hidden in every picture.
- Kahn's museum serves 2000 pixel scans of most plates. Copies are in the project files under `kahn-full`.
- The Porte d'Orsay stands about x 107, z 79.5, across the Quai d'Orsay (A45692S, A45693S, CNAM-II-49).
- The Halte-relais is plot 110, just south of it and turned about 45 degrees (plate CNAM-II-51).
