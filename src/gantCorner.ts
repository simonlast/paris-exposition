import { drum, group, relief } from './kit.ts'
import { grow, pelargoniumTub, thicket } from './bedding.ts'
import { grassPlot } from './gardens.ts'
import { east, north, south, west } from './gantSite.ts'
import { boxSoil, kerb, lip, planter, tubRadius } from './lambert.ts'

// The small lawn between the avenue and the garden porch of the glove
// pavilion, with one of Lambert's flower boxes. The aerial of 24 May 1925 gives
// its outline to half a metre, A47967S its kerb and A47096S its far end. Three
// chairs stand on the footway in front of it.
type Point = [x: number, z: number]
const sill = 0.205

// The outline `inset` metres inside the edge of the soil, with the lawn on the
// right of the run. The south-western corner is cut wide.
const outline = (inset: number): Point[] => {
  const corner = (x: number, z: number, r: number, from: number, stones = 3): Point[] =>
    Array.from({ length: stones + 1 }, (_, i) => {
      const a = from + (i / stones) * (Math.PI / 2)
      return [x + (r - inset) * Math.cos(a), z + (r - inset) * Math.sin(a)]
    })
  const q = Math.PI / 2
  return [
    ...corner(west + 1.9, south - 1.9, 1.9, q, 4),
    ...corner(west + 1, north + 1, 1, 2 * q),
    ...corner(east - 0.8, north + 0.8, 0.8, 3 * q),
    ...corner(east - 0.5, south - 0.5, 0.5, 4 * q),
  ]
}
const box = { x: 11.85, z: 147.55, scale: 0.94 }
const fir = { x: 12.3, z: 145.05 }

export function gantCorner() {
  const line = outline(0)
  kerb('gant-kerb', [...line, line[0]])
  grassPlot('gant-corner', outline(lip), () => sill, { tile: 0.4 })
  relief('lambert-planter', planter, box.x, sill - 0.02, box.z, box.scale, 1, box.scale, 0xffffff)
  group(box.x, sill - 0.02, box.z, 0, () =>
    pelargoniumTub(0, 0, tubRadius * box.scale - 0.05, {
      y: boxSoil,
      rim: boxSoil + 0.03,
      colours: [0xeab9c8, 0xf0d0da, 0xe4a9bb, 0xf3e0e4],
    }),
  )
  // Fuller of flower than the others, on the side of the avenue most.
  for (const [x, count] of [
    [box.x - 0.45, 9],
    [box.x, 9],
    [box.x + 0.4, 6],
  ])
    thicket('pelargonium', [x, box.z - 0.65], [x, box.z + 0.65], count, {
      y: sill + boxSoil + 0.06,
      size: 1.2,
      depth: 0.4,
      uneven: 0.12,
      colours: [0xeab9c8, 0xf0d0da, 0xe4a9bb],
    })
  // A thin feathery fir in a dark tub, lower and looser than those on the avenue.
  drum(fir.x, sill, fir.z, 0.2, 0.42, 0x2f302f, 12, 1.12)
  grow('spruce', [{ x: fir.x, y: sill + 0.38, z: fir.z, size: 0.4, height: 0.45, turn: 1.1 }])
  // Pale-edged leaves in a loose drift along the wall and round the tub.
  thicket('broadleaf', [11.25, 144.65], [12.9, 144.75], 15, {
    y: sill,
    size: 1.05,
    depth: 0.5,
    uneven: 0.25,
  })
  thicket('pallid', [11.2, 145.35], [12.75, 145.55], 13, {
    y: sill,
    size: 0.95,
    depth: 0.45,
    uneven: 0.3,
  })
  thicket('broadleaf', [11.35, 145.9], [12.75, 146.25], 13, {
    y: sill,
    size: 0.8,
    depth: 0.45,
    uneven: 0.35,
  })
  // One small rose, almost over.
  grow('standardRose', [
    { x: 11.9, y: sill, z: 145.75, size: 0.62, height: 0.72, turn: 2, colour: 0xe8b8b4 },
  ])
}
