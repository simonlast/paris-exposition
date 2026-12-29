import { britishTrees } from '../places/britain/garden.ts'
import { franche } from '../places/cours/franchePlan.ts'
import { provence } from '../places/cours/provencePlan.ts'
import type { Planting } from './foliage.ts'
import { clearGround } from '../world/model.ts'
import trunks from './northTrees.json' with { type: 'json' }

// The trees of the right bank, from the Pont des Invalides to the Concorde.
// Every trunk is a small circle on plans VI and VII of the official report of
// 1931, good to about a metre. Rows are counted from the river: the parapet, two
// beside the first line of pavilions, the walk, two beside the second line, both
// kerbs of the drive, and single trees. Heights and crowns are inferred from the
// closed canopy in the air photographs of 24 May 1925 and from ground photographs.
export const rows = trunks as [x: number, z: number, row: number][]
// Ground that the plans show. Nothing estimated stands here.
export const onPlan = (x: number, z: number) =>
  x > -247 && x < 346 && z + 0.11 * x > -156.5 && z + 0.1 * x < -75
// What a photograph tells about one tree, by its place on the plan.
const measured: { x: number; z: number; as: Partial<Planting> }[] = [
  // Before Monaco, traced limb by limb. The lines of sight of A45403 and A46149 cross at the
  // foot of the first, 40 cm from its circle on the plan.
  {
    x: 117.2,
    z: -113.6,
    as: { x: 117.07, z: -113.5, height: 16.41, width: 1, angle: 0, exact: true, traced: 1 },
  },
  {
    x: 125.6,
    z: -114.9,
    as: { x: 125.2, z: -114.9, height: 16.41, width: 1, angle: 0, exact: true, traced: 0 },
  },
  // By the parapet behind it. A46149 sees the first one's top 13 m up, and the morning sun
  // passes over the second on to the white wall.
  { x: 127.7, z: -97.2, as: { height: 14.6, width: 0.85 } },
  { x: 135, z: -98, as: { height: 12.4, width: 0.8 } },
  // The three beside the camera of A45403 leave all three paintings clear.
  { x: 117.6, z: -122.1, as: { height: 11, width: 0.5, angle: 1.57 } },
  { x: 124.6, z: -122.9, as: { height: 11, width: 0.65, angle: 5.5 } },
  { x: 123.9, z: -130.7, as: { height: 11, width: 0.5, angle: 3.4 } },
  // Before the Élégance. The ministry's photograph 00159174 sees the front round it.
  { x: 55.3, z: -159.4, as: { height: 17, width: 0.42, exact: true } },
  // The kiosk of the Nacrolaque was built round this one. Its limbs part above the ovals (00159555).
  { x: 37.2, z: -173.3, as: { height: 22, width: 0.8, exact: true, seen: true } },
  // Behind the last gateway. CNAM-III-5 shows its bare twigs over the wing of the Élégance and
  // the loggia clear below them, the air photograph a high crown.
  { x: 35, z: -183.4, as: { height: 20, width: 0.6, high: true } },
  // Beside L'Illustration, clear of its roof as in the colour plate.
  { x: 40.3, z: -157.9, as: { height: 23, width: 0.55 } },
  // On the mound of the mausoleum. The bare one of A47891 stands in outerTrees.
  { x: 110, z: -176.5, as: { height: 14.6, width: 0.8, angle: 5.11 } },
  { x: 100.7, z: -180.1, as: { height: 14.8, width: 0.8, high: true } },
  { x: 95.9, z: -181.9, as: { height: 15, width: 0.8, high: true } },
  { x: 98.4, z: -169.5, as: { height: 14.2, width: 0.66, high: true } },
  // Round the zinc pavilion of the Asturienne. A47889 shows the feet of the first three, and all of
  // them bare up to the eaves.
  { x: 122, z: -177.9, as: { x: 121.8, z: -178.8, height: 16.6, width: 0.6, high: true, exact: true } },
  { x: 117, z: -179.9, as: { x: 118.2, z: -180.2, height: 16, width: 0.6, high: true, exact: true } },
  {
    x: 120.3,
    z: -189.4,
    as: { x: 120.8, z: -189.2, height: 16.8, width: 0.66, high: true, exact: true },
  },
  { x: 111.9, z: -181.8, as: { height: 16.2, width: 0.8, high: true } },
  { x: 107.3, z: -183.6, as: { height: 16.6, width: 0.8, high: true } },
  { x: 117.6, z: -196.1, as: { height: 16.2, width: 0.8, high: true } },
  { x: 106.2, z: -195.1, as: { height: 16.4, width: 0.8, high: true } },
  // Before Limoges. A45563S was taken from between the two: one trunk is cut by the
  // left edge of the plate, the other stands out of the picture on the right.
  {
    x: 109.6,
    z: -129.1,
    as: { x: 109.67, z: -128.42, height: 12, width: 0.36, angle: 5.34, exact: true },
  },
  // The next one stands 25 m from A47895S, a little left of the street lamp.
  {
    x: 102.2,
    z: -128.3,
    as: { x: 103.8, z: -127.5, height: 12, width: 0.36, angle: 5.03, exact: true },
  },
  {
    x: 116.8,
    z: -129.9,
    as: { x: 117.02, z: -130.47, height: 12, width: 0.36, angle: 1.57, exact: true },
  },
  { x: 110.5, z: -121.2, as: { height: 12, width: 0.36, angle: 4.08 } },
  // Only a corner of leaves shows on its left, and the sky is open above the roof.
  { x: 95.1, z: -127.7, as: { height: 14.4, width: 0.72, high: true, angle: 5.34 } },
  { x: 88.1, z: -126.9, as: { height: 15.1, width: 0.75, high: true, angle: 2.09 } },
  { x: 80.8, z: -126.2, as: { height: 14, width: 0.36, angle: 3.4 } },
  // The row behind it, by the tops of its round crowns against that sky.
  { x: 93.2, z: -143.1, as: { height: 11.8, round: true } },
  { x: 86.2, z: -142.3, as: { height: 11.5, round: true } },
  // Right beside the camera of A46130S, which sees only its lowest leaves.
  {
    x: 78.9,
    z: -141.5,
    as: { x: 78.9, z: -142.3, height: 11.5, width: 0.55, round: true, exact: true },
  },
  { x: 85.3, z: -149.4, as: { height: 14.5, round: true } },
  // Behind the box balls of Belgium's garden, by plate XCI of the garden report and A73770X.
  { x: 64.1, z: -141.1, as: { x: 61.8, z: -140.95, height: 14, round: true, exact: true } },
  { x: 62.5, z: -148.4, as: { height: 14, round: true } },
  // Round the ring of Alpes-Maritimes. Its paving lies in the sun, and the morning sun
  // comes over the last three (A45538).
  { x: 77, z: -160.7, as: { height: 18, width: 0.5 } },
  { x: 85.4, z: -161.8, as: { height: 11, width: 0.45, angle: 5.11 } },
  { x: 92.6, z: -162.8, as: { height: 11, width: 0.45, angle: 5.11 } },
  { x: 99.4, z: -163.3, as: { height: 11, width: 0.45, angle: 5.11 } },
  // Before the café Ringuet, by lines of sight from A45691 and A73813X. In both the
  // nearest of its round-headed windows stands clear of their trunks.
  { x: 139.1, z: -124.6, as: { x: 138.6, z: -123.8, height: 19, width: 0.66, exact: true } },
  { x: 131.1, z: -131.5, as: { x: 130.5, z: -129.9, height: 19, width: 0.6, exact: true } },
  // Beside the tower of L'Intransigeant, by its foot and crown in A46208. The sky is open above it, so the next one is no taller.
  { x: -59.6, z: -147.5, as: { height: 10.4, width: 0.6, angle: 0.7, exact: true } },
  { x: -66.6, z: -146.8, as: { height: 10.6, width: 0.7 } },
  // Nor does a branch hang into that picture from the two beside its camera, across the drive.
  { x: -44.1, z: -137, as: { height: 11, width: 0.45, angle: 2 } },
  { x: -51.6, z: -136.2, as: { height: 11, width: 0.5, angle: 4.4 } },
  // Beside Sweden, by their feet in A46147S. The near one is bare for some 7 m.
  { x: 154, z: -117, as: { height: 20.4, width: 0.7 } },
  { x: 159, z: -118, as: { height: 23, width: 0.6 } },
  // On the river side of Sweden: layered chestnuts, bare for a third of their height, whose
  // boughs meet (A45526, A46147S). A45691, taken from beside the first, has only a few leaves
  // in its corner, so the first two turn their boughs away from there.
  { x: 166.1, z: -101.4, as: { height: 8, width: 0.55, angle: 4.19 } },
  { x: 161.3, z: -101, as: { height: 10.5, width: 0.86, angle: 3, high: true } },
  { x: 156.1, z: -100.8, as: { height: 12.5, width: 0.74, angle: 0.6, high: true } },
  { x: 149.3, z: -99.7, as: { height: 11.5, width: 0.78, angle: 5.24, high: true } },
  { x: 141.9, z: -98.7, as: { height: 10.5, width: 0.74, angle: 0.6, high: true } },
  // Beside Belgium. A47136S sees the whole tower over them, from 50 m away.
  { x: 44.5, z: -114.9, as: { height: 10.8, width: 0.88 } },
  { x: 51.2, z: -115.6, as: { height: 12.2, width: 0.9 } },
  { x: 59, z: -116.7, as: { height: 13.4 } },
  { x: 66.2, z: -117.4, as: { height: 14.4 } },
  // Before the Soviet pavilion. A45540S was taken from under them. Dark leaves
  // hang down its right edge.
  { x: -113.4, z: -105.9, as: { height: 14.8, width: 0.72, high: true } },
  { x: -105.8, z: -106.7, as: { height: 11.5, width: 0.55, angle: 0.79, exact: true } },
  { x: -99.1, z: -107.4, as: { height: 14.5, width: 0.45, angle: 1.05, exact: true } },
  // Beside the cameras of A45414S, A45691 and A45542S, whose leaves stay at the edge.
  { x: 270.5, z: -130.9, as: { height: 14.9, width: 0.73, high: true } },
  { x: 266, z: -130.3, as: { height: 14.5, width: 0.75, high: true } },
  // Not sheared like its row: A45414S was taken from under it, and its boughs hang down the right
  // edge only, fitted to that outline.
  {
    x: 260.7,
    z: -129.6,
    as: { height: 11.74, width: 0.511, angle: 1.526, wall: false, round: true, exact: true },
  },
  // The sheared face runs on beside the Czech garden (A45401S, right edge).
  { x: 303.2, z: -134.7, as: { height: 14.4, width: 0.95, angle: 0.0997, wall: true } },
  { x: 307.7, z: -135.2, as: { height: 14.5, width: 0.95, angle: 3.2413, wall: true } },
  // On the open side of the walk before Provence. In A46192S the sun stands 33 degrees up behind
  // them and the whole arcade lies in their shade but for a few flecks, so their crowns close up
  // to 15 m. No leaf of theirs hangs into the picture.
  { x: 245.6, z: -136.8, as: { height: 17, width: 0.8, angle: 0.4, high: true } },
  { x: 250.3, z: -137.3, as: { height: 17.2, width: 0.82, angle: 3.6, high: true } },
  { x: 254.9, z: -137.9, as: { height: 16.8, width: 0.8, angle: 5.2, high: true } },
  { x: 259.8, z: -138.4, as: { height: 17.4, width: 0.8, angle: 1.1, high: true } },
  { x: 264.9, z: -139, as: { height: 16.9, width: 0.82, angle: 4.3, high: true } },
  { x: 269.5, z: -139.6, as: { height: 17.1, width: 0.78, angle: 2.2, high: true } },
  { x: 278.6, z: -140.7, as: { height: 17.2, width: 0.8, angle: 5.9, high: true } },
  // A46128S was taken from its place on plan VI, so it stands a step behind the camera.
  { x: 274.1, z: -140.1, as: { x: 274.8, z: -140.7, height: 16.8, width: 0.8, angle: 3.9, high: true } },
  // South of the fountain by Roux-Spitz, which stands in full sun in A45406S and on plate LXXVIII.
  { x: 202.2, z: -175.4, as: { height: 13, width: 0.55 } },
  { x: 206.7, z: -175.9, as: { height: 13, width: 0.5 } },
  { x: 212.4, z: -176.5, as: { height: 14.4, width: 0.55, high: true } },
  { x: 175.3, z: -102.7, as: { height: 14.3, width: 0.79, high: true } },
  { x: 170.6, z: -101.6, as: { height: 15.1, width: 0.73, high: true, angle: 2.47 } },
  { x: -171.2, z: -99.2, as: { height: 14.4, width: 0.72, high: true } },
  // In the court of Austria. Plate II-69 looks past the trunk of a chestnut on the left, and lets much
  // light through the others.
  { x: 91.9, z: -93.5, as: { x: 91.2, z: -92.9, height: 13, width: 0.42, high: true } },
  { x: 77.7, z: -91.9, as: { height: 15, width: 0.5 } },
  { x: 84.5, z: -92.7, as: { height: 15.5, width: 0.46 } },
  { x: 99.4, z: -94.2, as: { height: 13, width: 0.5 } },
  { x: 106.5, z: -95, as: { height: 14, width: 0.6 } },
  // Before its front stood young trees with thin trunks, by the photograph of the door AUSTRIA.
  { x: 75.8, z: -108.9, as: { height: 8.8, width: 0.62 } },
  { x: 82.7, z: -109.6, as: { height: 9.6, width: 0.6 } },
  { x: 89.9, z: -110.5, as: { height: 8.4, width: 0.64 } },
  { x: 97.3, z: -111.1, as: { height: 9.2, width: 0.6 } },
  { x: 104.2, z: -111.9, as: { height: 8.2, width: 0.58 } },
  // Beside the camera of A47916S, taken in November when the painting over the Yugoslav door
  // showed through bare twigs. High crowns keep it in sight.
  { x: -141.8, z: -95, as: { height: 14.5, width: 0.79, high: true } },
  { x: -134.4, z: -95.7, as: { height: 14.6, width: 0.72, high: true } },
  // Beside the camera of plate II-73. Neither trunk shows, so both stand just past its edge,
  // less than a metre from their circles.
  { x: -118.4, z: -88.6, as: { x: -118.5, z: -89.75, height: 15.1, width: 0.75, high: true } },
  { x: -125.9, z: -87.8, as: { z: -88.6, height: 14.8, width: 0.72, high: true } },
  // Round the Turkish pavilion. In A45418 its dome, mast and flag stand clear over the tent of the
  // restaurant, and only a few twigs show beside them.
  { x: -115.8, z: -71.3, as: { height: 11.4, width: 0.42 } },
  { x: -108.6, z: -71.9, as: { height: 11.1, width: 0.42 } },
  { x: -101.7, z: -72.7, as: { height: 11.7, width: 0.42 } },
  { x: -94.6, z: -73.5, as: { height: 11.2, width: 0.5 } },
  { x: -87.5, z: -74.5, as: { height: 11.6, width: 0.6 } },
  { x: -81, z: -75.4, as: { height: 11.3, width: 0.6 } },
  { x: -111.2, z: -89.4, as: { height: 14.6, width: 0.42 } },
  { x: -103.9, z: -90.1, as: { height: 14.2, width: 0.42 } },
  { x: -96.6, z: -90.9, as: { height: 14.8, width: 0.55 } },
  { x: -89.4, z: -91.9, as: { height: 14.1, width: 0.6 } },
  // Beside the flag of the Greek house: the dark mass at the upper left of A45553.
  { x: -145.3, z: -68.2, as: { height: 12.6, width: 0.85 } },
  { x: -152.3, z: -67.4, as: { height: 12.2, width: 0.55 } },
  // Beside the cameras of the Greek house, A45553 and A47119S.
  { x: -147.4, z: -85.6, as: { height: 15.06, width: 1, angle: 0, exact: true, traced: 8 } },
  { x: -154.6, z: -84.8, as: { height: 14.9, width: 0.6, high: true } },
  { x: -159.7, z: -66.3, as: { x: -159.6, z: -65.6, height: 14.9, width: 0.73, high: true } },
  { x: -166.7, z: -65.7, as: { height: 14.6, width: 0.76, high: true } },
  // Before the Halte-relais. A45626S has no trunk where the plan's ring stands, so it
  // is just past the right edge; the young one is thin, and plate II-51 sees the lattice clear.
  {
    x: -146.5,
    z: -137.6,
    as: { x: -147.2, z: -137.4, height: 14.6, width: 0.74, high: true, exact: true },
  },
  { x: -143.4, z: -167.7, as: { height: 14.8, width: 0.78, high: true } },
  // By the ministry's photograph of the Swiss house.
  { x: -182.5, z: -63.8, as: { x: -182.7, z: -62.8, height: 14.2, width: 0.72, high: true } },
  { x: -174.7, z: -64.5, as: { height: 14.2, width: 0.76, high: true } },
]
// Drawn on the plans, but a photograph was taken from the spot or looks straight
// through it: the Spanish porch (A45542S), the steps of Provence (A46128S) and the walk to
// the Halte-relais (A45625S to A45627S, all three without this trunk).
const gone = (x: number, z: number) =>
  [
    [-177.7, -90.7],
    [274, -140.1],
    [-147.5, -145.1],
  ].some(([a, b]) => Math.hypot(x - a, z - b) < 1)
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const open = (x: number, z: number) =>
  [0, 1, 2, 3, 4, 5].every((k) =>
    clearGround(x + 0.25 * Math.cos(k * 1.0472), z + 0.25 * Math.sin(k * 1.0472)),
  )

// Drawn one by one in coursTrees.ts and places/britain/garden.ts.
const lean = (5.71 * Math.PI) / 180
const elsewhere = [
  ...britishTrees,
  ...[
    ...franche.trees.map((t) => [franche.site, t] as const),
    ...provence.trees.map((u) => [provence.site, [u, 2.1]] as const),
  ].map(([{ x, z }, [u, v]]) => ({
    x: x + u * Math.cos(lean) + v * Math.sin(lean),
    z: z - u * Math.sin(lean) + v * Math.cos(lean),
  })),
]

export function northTrees(): Planting[] {
  const trees: Planting[] = []
  for (const [i, [x, z, row]] of rows.entries()) {
    // Below the street wall, on the ledge of the tram: river/tramway.ts.
    // The first of that row, at x 107.4, stood where the terrace of Austria closes the ledge.
    if (row === 0 && x > 107) continue
    if (gone(x, z)) continue
    if (elsewhere.some((t) => Math.hypot(t.x - x, t.z - z) < 3)) continue
    const known = measured.find((m) => Math.hypot(m.x - x, m.z - z) < 1.6)?.as
    if (!known && !open(x, z)) continue
    // A47212S sees the ring of the Concorde gate open towards the square.
    if (Math.hypot(x - 338, z + 147.1) < 17 && x > 333) continue
    const r = wave(i + 9)
    // Young trees on the parapet, seen one by one with 3 to 4 m crowns.
    if (row === 0 && x < 168)
      trees.push({ x, z, height: 6.3 + 1.5 * wave(i + 3), width: 0.95, angle: 6.283 * wave(i + 60) })
    // Between Sweden and the Czechs the row is sheared into a wall (A45526).
    // Neighbours close up into one face, turned end for end at random.
    else if (row === 2 && x > 130 && x < 300)
      trees.push({
        x,
        z,
        height: 14.2 + 0.5 * r,
        width: 0.95,
        angle: 0.0997 + (r > 0.5 ? Math.PI : 0),
        wall: true,
        ...known,
      })
    // Its twin on the river side. A45677 looks down between the two: crowns 14 m
    // high that reach 3 m towards the pavilions. Any wider, and a bough grew
    // through the wall into the painted hall of Poland.
    else if (row === 1 && x > 140)
      trees.push({
        x,
        z,
        height: (x > 303 ? 11.6 : 13.6) + 1.2 * r,
        width: 0.41 + 0.05 * wave(i + 3),
        angle: 6.283 * wave(i + 7),
        ...known,
      })
    else
      trees.push({
        x,
        z,
        // Low about the ring at the Concorde: the sky shows above them in A47212S.
        // The parapet row is taken to be as low as its neighbours.
        // The air photograph of 9 October 1925 (D-117_0024) looks along the rows from the west.
        // Over the trunks of the plan stand round crowns 8 to 9 m wide, some 12 to 13 m high:
        // the roofs, the walks and the drive lie open between them. East of x 190 the plate is
        // too dark, and the same rows are taken to run on.
        height:
          x > 303 && row > 1
            ? 11.6 + 2 * r
            : row === 0
              ? 12.8 + 1.4 * r
              : row > 7
                ? 16.4 + 3.2 * r
                : 13.4 + 1.7 * r,
        width: row > 0 && row < 8 ? 0.77 + 0.1 * wave(i + 3) : 0.9 + 0.14 * wave(i + 3),
        angle: 6.283 * wave(i + 7),
        within: row > 0 && row < 7,
        ...known,
      })
  }
  return trees
}
