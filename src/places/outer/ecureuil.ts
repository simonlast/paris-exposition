import { Form, type XYZ } from '../cours/form.ts'
import { bend, court, floors, hall, kitchen, rooms, sheds, wallTop } from './ecureuilPlan.ts'
import { face, roof } from './offices.ts'
import { height } from './officesPlan.ts'

// Restaurant de l'Écureuil under the trees of the esplanade. Only plan II and the photographs from
// the air show it, so its walls, sashes and flat roofs are those of the other light halls between
// the trees, inferred and plain. All doors are shut.
const white = 0xe7e2d5
const trim = 0xe6dfd0
const lead = 0x8f9296

export function ecureuil() {
  const f = new Form(45)
  const { l, r, n, s } = hall
  const { r: east, n: north, s: front } = kitchen
  // The dining room and its entrance. Along a wall `from` and `to` run to the right as one faces it.
  face(
    f,
    l,
    0,
    90,
    n,
    s,
    [
      [534.1, 536.5],
      [538.1, 540.7],
      [542.1, 543.4],
      [544.9, 545.6],
    ],
    [
      [536.8, 537.8],
      [546.1, 547.6],
    ],
  )
  face(f, 0, s, 0, l, r, [[93.6, 98.1]], [[91.75, 92.85]])
  face(f, 0, n, 180, -r, -l, [], [])
  // Towards the court the dining room is blind, and the entrance opens in glazed doors.
  face(
    f,
    r,
    0,
    -90,
    -s,
    -front,
    [],
    [
      [-547.4, -546],
      [-545.9, -544.5],
    ],
  )
  // Kitchens: the yard side with its windows, and the front on the court.
  face(
    f,
    0,
    north,
    180,
    -east,
    -r,
    [
      [-112.9, -110.1],
      [-108.2, -106],
      [-104.4, -101.2],
    ],
    [[-114.6, -113.7]],
  )
  face(
    f,
    east,
    0,
    -90,
    -rooms.s,
    -north,
    [
      [-535.8, -533.6],
      [-545.2, -543],
    ],
    [[-540.4, -539]],
  )
  face(f, 0, front, 0, r, bend.x + 0.05, [], [[106.45, 107.5]])
  face(f, 0, rooms.s, 0, rooms.l, rooms.r, [], [])
  face(f, rooms.l, 0, 90, bend.z, rooms.s, [], [[543.95, 544.8]])
  // The bend.
  const n0 = 24
  const at = (k: number, y: number, out = 0): XYZ => {
    const a = (Math.PI / 2) * (k / n0)
    return [bend.x + (bend.r + out) * Math.sin(a), y, bend.z - (bend.r + out) * Math.cos(a)]
  }
  for (let k = 0; k < n0; k++) {
    f.use('roughcast', white)
    f.quad(at(k, -0.05), at(k + 1, -0.05), at(k + 1, height), at(k, height))
    f.use('stone', 0xa49c8c)
    f.quad(at(k, -0.05, -0.045), at(k + 1, -0.05, -0.045), at(k + 1, 0.31, -0.045), at(k, 0.31, -0.045))
    f.quad(at(k, 0.31, -0.045), at(k + 1, 0.31, -0.045), at(k + 1, 0.31), at(k, 0.31))
    f.use('plaster', trim)
    f.quad(
      at(k, height - 0.02, -0.14),
      at(k + 1, height - 0.02, -0.14),
      at(k + 1, height + 0.17, -0.14),
      at(k, height + 0.17, -0.14),
    )
    f.quad(
      at(k + 1, height - 0.02, -0.14),
      at(k, height - 0.02, -0.14),
      at(k, height - 0.02),
      at(k + 1, height - 0.02),
    )
    f.use('zinc', lead)
    // Its roof runs from the wall to the outer edge.
    const [a, b] = [at(k, height + 0.17, -0.14), at(k + 1, height + 0.17, -0.14)]
    f.quad([a[0], a[1], a[2]], [b[0], b[1], b[2]], [rooms.r, b[1], b[2]], [rooms.r, a[1], a[2]])
  }
  roof(f, l, r, n, s, 0)
  roof(f, r, east, north, front, 0.006)
  roof(f, rooms.l, rooms.r, front - 0.2, rooms.s, 0.012)
  // Low walls round the open court.
  const low = (x0: number, x1: number, z0: number, z1: number) => {
    const [w, d] = [Math.max(0.22, x1 - x0), Math.max(0.22, z1 - z0)]
    f.use('roughcast', white)
    f.box((x0 + x1) / 2, -0.05, (z0 + z1) / 2, w, wallTop + 0.05, d, 0.012)
    f.use('stone', 0xb9b1a1)
    f.box((x0 + x1) / 2, wallTop, (z0 + z1) / 2, w + 0.1, 0.07, d + 0.1, 0.012)
  }
  low(court.l, court.l, s, court.s)
  low(court.r, court.r, rooms.s, court.side[0])
  low(court.r, court.r, court.side[1], court.s)
  low(court.l - 0.11, court.gap[0], court.s, court.s)
  low(court.gap[1], court.r + 0.11, court.s, court.s)
  for (const [x, z, radius] of floors) {
    f.use('stone', 0xc9c0ae)
    f.lathe(
      x,
      z,
      [
        [-0.05, radius],
        [0.024, radius],
      ],
      64,
    )
    // Flat on top, so that the stone lies in one plan and does not run to the middle.
    const rim = (k: number): XYZ => [
      x + radius * Math.cos((k * Math.PI) / 32),
      0.024,
      z + radius * Math.sin((k * Math.PI) / 32),
    ]
    for (let k = 0; k < 64; k++) f.tri([x, 0.024, z], rim(k + 1), rim(k))
  }
  for (const shed of sheds) {
    face(
      f,
      shed.l,
      0,
      90,
      shed.n,
      shed.s,
      [],
      [
        [shed.n + 1.9, shed.n + 2.9],
        [shed.s - 2.4, shed.s - 1.4],
      ],
    )
    face(f, shed.r, 0, -90, -shed.s, -shed.n, [], [])
    face(f, 0, shed.s, 0, shed.l, shed.r, [], [])
    face(f, 0, shed.n, 180, -shed.r, -shed.l, [], [])
    roof(f, shed.l, shed.r, shed.n, shed.s, 0)
  }
  return f
}
