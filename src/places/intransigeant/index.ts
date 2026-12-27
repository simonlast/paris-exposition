import { beam, box, finish, relief } from '../../kit/kit.ts'
import { mast } from '../../kit/flags/mast.ts'
import { bush, cone, dice, lawn, petals, sow } from '../../plants/gardens.ts'
import { doorway, fluted, gate, glazing, hold, hulls, masonry, sails } from './tower.ts'
import { bed, body, steps } from './plan.ts'

// The tower of the newspaper L'Intransigeant. Henry Favier's work,
// after the plates on its door. Cast staff in a cool pale grey, as
// in A46208, a little darker and yellower round the door. The carving hangs in sculptureSites.ts.
const staff = 0xcfd1cf
const near = 0xb9b7af
export function intransigeantTower() {
  finish('coat', () => {
    const put = (key: string, make: () => ReturnType<typeof masonry>, c: number) =>
      relief('intransigeant-' + key, make, 0, 0, 0, 1, 1, 1, c)
    put('masonry', () => masonry(), staff)
    put('slots', () => masonry(true), 0x7f8385)
    put('neck', fluted, staff)
    put('hulls', hulls, staff)
    put('sails', sails, 0xd6d8d6)
    put('hold', hold, 0x2f3132)
    put('door', () => doorway(), near)
    put('door-slots', () => doorway(true), 0x6a6962)
  })
  finish('paint', () => {
    relief('intransigeant-gate', gate, 0, 0, 0, 1, 1, 1, 0x8d877b)
    relief('intransigeant-glass', glazing, 0, 0, 0, 1, 1, 1, 0x14171a)
  })
  // French colours, limp beside their staff.
  mast({ height: 5, foot: 0.055, tip: 0.03, colour: 0xc9c9c4, end: 'ball' }, 0, 16.2, 0, {
    kind: 'limp',
    design: 'france',
    size: 0.72,
  })
  for (const s of [-1, 1]) garden(s)
}

// One side of the planted ground, as A46208 shows it to the left of the steps: red flowers along
// the wall, a yellow edging, grass and low hoops of cane. A leafy bush covers the corner.
function garden(s: number) {
  const { from, to, wide } = bed
  const soil = 0.05
  const wall = body.half,
    rim = s * (wall + wide)
  box((from + to) / 2, -0.05, s * (wall + wide / 2), to - from, soil + 0.05, wide, 0x43382a)
  box(
    (wall + to) / 2,
    -0.05,
    s * ((wall + steps.cheek) / 2),
    to - wall,
    0.1,
    wall - steps.cheek,
    0x43382a,
  )
  lawn((from + to) / 2, s * (wall + wide - 0.24), to - from, 0.48, soil + 0.01)
  lawn(to - 0.22, s * ((wall + steps.cheek) / 2 + 0.33), 0.44, wall - steps.cheek + 0.66, soil + 0.01)
  const r = dice(3, s)
  const row = (x0: number, z0: number, x1: number, z1: number, size: number, dyes: number[]) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / (0.36 * size + 0.04))
    sow(
      'geranium',
      Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5 + 0.7 * (r() - 0.5)) / n
        return [
          x0 + (x1 - x0) * t + 0.05 * (r() - 0.5),
          soil,
          s * (z0 + (z1 - z0) * t + 0.09 * (r() - 0.5)),
          size * (0.8 + 0.4 * r()),
          dyes[Math.floor(dyes.length * r())],
        ]
      }),
    )
  }
  const red = petals.scarlet,
    yellow = [0xb8ab3e, 0xc6b84c, 0x9c9a3c]
  const edge = wall + 0.76
  row(from + 0.1, wall + 0.16, wall, wall + 0.16, 0.62, red)
  row(from + 0.1, wall + 0.35, wall + 0.3, wall + 0.35, 0.58, red)
  row(from + 0.1, wall + 0.53, wall + 0.45, wall + 0.53, 0.5, red)
  row(from + 0.1, edge - 0.08, 3.3, edge - 0.08, 0.42, yellow)
  row(from + 0.1, edge + 0.05, 3.3, edge + 0.05, 0.38, yellow)
  row(3.35, steps.cheek + 0.1, 3.35, edge, 0.4, yellow)
  row(3.17, steps.cheek + 0.1, 3.17, edge - 0.15, 0.55, red)
  // Dense and pointed, but never clipped smooth.
  cone(wall + 0.12, s * (wall - 0.2), 0.3, 1.8, soil)
  bush(wall + 0.12, s * (wall - 0.2), 0.34, 1.75, soil, true)
  // Bent canes, each crossing the next.
  const hoop = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.24)
    for (let i = 0; i < n; i++) {
      const lean = 0.02 * (r() - 0.5),
        high = 0.27 + 0.03 * r()
      const at = (t: number) => {
        const u = (i + 1.7 * t) / n
        return [
          x0 + (x1 - x0) * u,
          high * Math.sin(Math.PI * t) ** 0.62,
          z0 + (z1 - z0) * u + lean,
        ] as const
      }
      for (let k = 0; k < 6; k++) {
        const [a, b] = [at(k / 6), at((k + 1) / 6)]
        beam(a[0], a[1], a[2], b[0], b[1], b[2], 0.011, 0.011, 0x7d6a4c)
      }
    }
  }
  hoop(from, rim, to - 0.1, rim)
  hoop(to, rim, to, s * (steps.cheek + 0.2))
}
