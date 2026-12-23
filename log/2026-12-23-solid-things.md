# Nobody walks through solid things any more

23 December 2026 · Interface

## Worked

- The finished fair was laid under the walking rules, every 25 cm. The outlines in `src/model.ts` are drawn by hand, and about 700 m² of solid things had been forgotten or built later: the steps of the Grand Palais, shops and rides in the park, terrace walls, balustrades, a lamp post by Lambert's garden.
- `tools/solidMap.mjs` now reads them off the finished scene in the same pass as the lawns, and writes `src/solids.json`. It only ever closes ground, off the lawns, in the 20 cm squares where something rises from below the brow (1.4 m) to above the hip (80 cm). A new building needs no outline any more to be solid.
- 219 random visitors with `node tools/wander.mjs`: no jolt on foot, no dead end.

- The map found a fault nobody saw while one could walk through it: the boards of the Porte d'Orsay ran across the mouth of the east footbridge of the Pavillon du Vitrail. Plan V carries them about 4 m out from the parapet, past both footbridges, and in A45693S the two booths hide that stretch. They now step back east of the footbridge, and one can go in by one arm and out by the other.

- The same reading finds floors that the rules do not know: 47 patches, about 900 m², where the feet stood 20 to 40 cm too deep or too high. Christofle and Baccarat, the toy court and mill, Asie, a porch of the Grand Palais, the Petit Palais steps. A patch counts when it is 60 cm wide and a square metre large. The rule heights in `src/model.ts` stay for everything else.

## By choice

- A square stays open where a photographer stood in 1925, on the lawns as well. A47910 was taken a hand's width from a pilaster, A45691 at the edge of a bed.
- Two things give way: the doors of the Italian hall, which open for whoever comes, and the low gates round the middle of the Cour des Métiers. Those were shut in 1925, but behind them lies grass one can walk on.
- The first gateway west of the main gate is closed to visitors, because CNAM-II-10 shows a barrier on both sides of its pier. The other gateways are open.

## Did not work

- Keeping 22 cm away from everything solid. It shut eleven doorways and aisles that the tests walk through.
- Counting everything above 55 cm. Sills, kerbs and plinths closed ways in.

- Asking the walking rules at every square of the fair took over four minutes. Asked only where a floor is off, the whole reading takes two.

## Open

- What lies flat but is no floor, such as water or a plant stand, must be named in `noFloor`.
- Low flight, about 7 m up, still drops in steps of about 20 cm where the street ends above the low quay by the village (-365, -37 to -358, -22). `rolling` in `src/model.ts` now takes the ground at 96 scattered points instead of 49 in rings, which took away about half of the steps. More points smooth it further but cost time in every frame.
- What moves or opens must be named in `givesWay` in `tools/solidMap.mjs`.
