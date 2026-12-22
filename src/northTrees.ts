import { britishTrees } from './britainGarden.ts'
import type { Planting } from './foliage.ts'
import { clearGround } from './model.ts'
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
  // Before Monaco (A45403, A46149). Turned so that the drawn panels show between
  // the two trunks, as they do in the plate. Both stand on its sight lines, the
  // western one 1.5 m from its circle on the plan. Their crowns start higher too.
  { x: 117.2, z: -113.6, as: { height: 19.4, width: 0.68, angle: 3.2, exact: true } },
  { x: 125.6, z: -114.9, as: { height: 19.4, width: 0.68, angle: 1.31, exact: true } },
  // Beside Sweden, by their feet in A46147S. The near one is bare for some 7 m.
  { x: 154, z: -117, as: { height: 20.4 } },
  { x: 159, z: -118, as: { height: 23, width: 0.72 } },
]
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const open = (x: number, z: number) =>
  [0, 1, 2, 3, 4, 5].every((k) =>
    clearGround(x + 0.25 * Math.cos(k * 1.0472), z + 0.25 * Math.sin(k * 1.0472)),
  )

export function northTrees(): Planting[] {
  const trees: Planting[] = []
  for (const [i, [x, z, row]] of rows.entries()) {
    // Drawn one by one in britainGarden.ts.
    if (britishTrees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.5)) continue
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
    else if (row === 2 && x > 138 && x < 300)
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
    // high that reach 3 m towards the pavilions.
    else if (row === 1 && x > 140)
      trees.push({
        x,
        z,
        height: (x > 303 ? 11.6 : 13.6) + 1.2 * r,
        width: 0.5 + 0.06 * wave(i + 3),
        angle: 6.283 * wave(i + 7),
        ...known,
      })
    else
      trees.push({
        x,
        z,
        // Low about the ring at the Concorde: the sky shows above them in A47212S.
        // The parapet row is taken to be as low as its neighbours.
        height: x > 303 && row > 1 ? 11.6 + 2 * r : row === 0 ? 12.8 + 1.4 * r : 16.4 + 3.2 * r,
        width: 0.9 + 0.14 * wave(i + 3),
        angle: 6.283 * wave(i + 7),
        within: row > 0 && row < 7,
        ...known,
      })
  }
  return trees
}
