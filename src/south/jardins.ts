// The two small gardens at the south end of the avenue. Plans II and III of the
// 1925 report give their outlines, a paved court with a half-round basin in one
// and stepped beds with clipped cubes round an eight-sided bed in the other.
// A-144_0047 shows the white walls and benches, the rows of cubes and the loose
// shrubs. No photograph shows them from the ground, so the plants are inferred.
import * as T from 'three'
import { grow, thicket } from '../bedding.ts'
import { boxEdge, heap, rosePier } from '../flowerBeds.ts'
import { lawn } from '../gardens.ts'
import { both, box, finish, group, relief } from '../kit.ts'
import { dice, fuse, painted, planting, sheet, slab, vase, type V3 } from '../southKit.ts'
import { mix, noise } from './plumet.ts'
import { patio, ring, westBeds } from './jardinSites.ts'

const white = 0xefe9db,
  cope = 0xf5f0e4,
  soil = 0x54483a
const slope = Math.tan(Math.PI / 8)
const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0) =>
  relief(key, make, x, y, z, 1, 1, 1, 0xffffff)

// Broken flags of pale stone, cut from cells round uneven points.
function paving() {
  const { west, east, north, south } = patio
  const w = east - west,
    d = south - north,
    roll = dice(4416)
  const nx = 9,
    nz = 7
  const at: [number, number][] = []
  for (let i = -1; i <= nx; i++)
    for (let j = -1; j <= nz; j++)
      at.push([
        ((i + 0.15 + 0.7 * roll()) / nx) * w + west,
        ((j + 0.15 + 0.7 * roll()) / nz) * d + north,
      ])
  const parts: T.BufferGeometry[] = [
    slab((west + east) / 2, 0, (north + south) / 2, w, 0.035, d, 0x8f8672),
  ]
  for (const [cx, cz] of at) {
    let cell: [number, number][] = [
      [west, north],
      [east, north],
      [east, south],
      [west, south],
    ]
    for (const [x, z] of at) {
      if (x === cx && z === cz) continue
      const nX = x - cx,
        nZ = z - cz,
        l = Math.hypot(nX, nZ)
      if (l > 3.5) continue
      // Keep the side nearer to this point, less half a joint.
      const inside = ([px, pz]: [number, number]) =>
        l / 2 - 0.022 - ((px - cx) * nX + (pz - cz) * nZ) / l
      const next: [number, number][] = []
      cell.forEach((p, i) => {
        const q = cell[(i + 1) % cell.length],
          a = inside(p),
          b = inside(q)
        if (a >= 0) next.push(p)
        if (a >= 0 !== b >= 0) {
          const t = a / (a - b)
          next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
        }
      })
      cell = next
      if (cell.length < 3) break
    }
    if (cell.length < 3) continue
    const shape = new T.Shape(cell.map(([x, z]) => new T.Vector2(x, -z)))
    const g = new T.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false })
    g.rotateX(-Math.PI / 2).translate(0, 0.035 + 0.006 * roll(), 0)
    const own = mix(0xd9cfba, 0xf0e8d8, roll())
    parts.push(painted(g, (x, _y, z) => mix(own, 0xb7ab94, 0.35 * noise(x * 2.3, z * 2.3))))
  }
  return fuse(...parts)
}
// Half-round basin against the north wall, brim full.
function basin() {
  const parts: T.BufferGeometry[] = []
  const arc = (r: number, R: number, y: number, h: number, paint: number) => {
    const at = (a: number, q: number, up: number): V3 => [q * Math.cos(a), up, q * Math.sin(a)]
    parts.push(
      sheet(24, 1, (u, v) => at(Math.PI * u, r + (R - r) * (1 - v), y + h), paint),
      sheet(24, 1, (u, v) => at(Math.PI * (1 - u), R, y + h * v), paint),
      sheet(24, 1, (u, v) => at(Math.PI * u, r, y + h * v), paint),
    )
  }
  arc(1.08, 1.3, 0.05, 0.38, cope)
  parts.push(
    sheet(
      24,
      3,
      (u, v) => [1.08 * (1 - v) * Math.cos(Math.PI * u), 0.36, 1.08 * (1 - v) * Math.sin(Math.PI * u)],
      0x31403c,
    ),
    // A shell mouth on the wall and its thread of water.
    slab(0, 0.62, 0.04, 0.34, 0.24, 0.12, cope),
    sheet(1, 8, (u, v) => [(u - 0.5) * 0.09, 0.36 + 0.34 * v, 0.1 + 0.22 * Math.sqrt(1 - v)], 0xc4d0cc),
  )
  return fuse(...parts)
}

// White glazed bowl on the head of a post.
const bowl = () =>
  vase(
    [
      [0.05, 0],
      [0.06, 0.04],
      [0.12, 0.1],
      [0.14, 0.2],
      [0.125, 0.22],
      [0.09, 0.14],
      [0, 0.12],
    ],
    12,
    0xf2efe6,
  )

export function museumGarden() {
  const { west, east, north, south, wall } = patio
  const mid = (west + east) / 2,
    long = south - north,
    centre = (north + south) / 2
  whole('jardin-paving', paving)
  finish('plaster', () => {
    box(mid, 0, north - 0.12, east - west + 0.48, wall + 0.28, 0.24, white)
    box(mid, wall + 0.28, north - 0.12, east - west + 0.56, 0.06, 0.32, cope)
    for (const s of both) {
      const x = s < 0 ? west - 0.12 : east + 0.12
      box(x, 0, centre + 0.12, 0.24, wall, long - 0.24, white)
      box(x, wall, centre + 0.12, 0.32, 0.06, long - 0.16, cope)
      // End piers of the walls, each with a bowl of flowers.
      box(x, 0, south + 0.12, 0.42, wall + 0.2, 0.42, white)
      box(x, wall + 0.2, south + 0.12, 0.5, 0.06, 0.5, cope)
      planting('flowers', x, wall + 0.26, south + 0.12, 0.5, 0.4, 0.5, [0xd9665a, 0xe48a78])
    }
    // A bench along the back wall on both sides of the basin.
    for (const s of both) {
      box(mid + s * 2.35, 0.05, north + 0.24, 1.7, 0.36, 0.4, white)
      box(mid + s * 2.35, 0.41, north + 0.25, 1.78, 0.06, 0.46, cope)
    }
  })
  whole('jardin-basin', basin, mid, 0, north)
  // Clipped hedge behind the walls, then loose shrubs that thicken outward.
  planting('box', mid, 0, north - 0.52, east - west + 0.9, 1.35, 0.5)
  for (const s of both) {
    const x = (d: number) => mid + s * d
    lawn(x(5.35), 446.3, 3.6, 3.6, 0.05)
    planting('box', x(3.95), 0, centre + 0.3, 0.42, 0.85, long - 0.4)
    if (s < 0) {
      thicket('privet', [x(4.7), 442.1], [x(7.3), 444.5], 16, { size: 2.1, depth: 1.1, shade: 0.15 })
      thicket('privet', [x(7.3), 444.5], [x(7.4), 447.9], 16, { size: 1.9, depth: 0.9, shade: 0.12 })
      thicket('shoot', [x(5), 443.1], [x(6.4), 445], 9, { size: 1.5, depth: 0.9 })
    } else {
      // Toward the avenue a clipped hedge, then climbers on brown posts that
      // carry white bowls. A45504S.
      planting('box', -19.3, 0, 443.8, 0.95, 1.46, 3.7)
      thicket('privet', [-21.7, 447.9], [-18.5, 448.3], 20, { size: 2.5, depth: 0.5, shade: 0.45 })
      for (const [i, u] of [-22.05, -20.04, -18.06].entries()) {
        const v = 448.45 + 0.07 * i
        finish('timber', () => box(u, 0, v, 0.13, 2.3, 0.13, 0x4e2c22))
        whole('jardin-bowl', bowl, u, 2.3, v)
        rosePier(u, 0.05, v, 0.2, 0.2, i + 2, 0.95)
      }
    }
    heap('aster', x(5.2), 447.2, 2, 1.1, {
      tall: 1.5,
      step: 0.27,
      colours: [0xf0d9dc, 0xd9889a, 0xeee6da],
    })
    heap('phlox', x(5.7), 445.5, 1.7, 1.3, {
      tall: 1.7,
      step: 0.2,
      colours: [0xf1ece4, 0xc9a7cf, 0xe3c6d8],
    })
    // The round shrub at the head of the walk.
    planting('ball', x(3.4), 0, 447.85, 1.15, 1.15, 1.15)
  }
  // Three beds across the walk before the review.
  for (const [i, { x0, x1, z0, z1 }] of westBeds.entries()) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0
    lawn(x, z, w, d, 0.05)
    for (const [a, b] of [
      [
        [x0, z0],
        [x1, z0],
      ],
      [
        [x1, z0],
        [x1, z1],
      ],
      [
        [x1, z1],
        [x0, z1],
      ],
      [
        [x0, z1],
        [x0, z0],
      ],
    ] as [[number, number], [number, number]][])
      boxEdge(a, b, 0.04, dice(i * 7 + a[0] + b[1]))
    if (i === 1) {
      heap('pelargonium', x, z, w - 1.3, d - 1.3, {
        tall: 1.1,
        step: 0.3,
        colours: [0xbc4630, 0xc9604a, 0xa83a2c],
      })
      continue
    }
    // Tall shrubs keep to the west side. A45504S looks over the third bed.
    const s = -1
    thicket('privet', [x + s * (w / 2 - 0.7), z0 + 0.5], [x + s * (w / 2 - 0.7), z1 - 0.5], 17, {
      size: 1.9,
      depth: 0.9,
      shade: 0.12,
    })
    heap('aster', x - s * 0.6, z, w - 2.5, d - 1.4, {
      tall: 1.3,
      step: 0.3,
      colours: [0xe7b34a, 0xefe3c4, 0xd98a3a],
    })
    planting('ball', x - s * (w / 2 - 0.85), 0, z0 + 0.95, 0.9, 0.9, 0.9)
  }
}

// One side of a stepped bed: a prism between two sides of the octagon.
function tier(from: number, to: number, y: number, h: number, face: number, top: number) {
  const end = (a: number, s: number) => s * a * slope
  return fuse(
    sheet(1, 1, (u, v) => [end(from, 2 * u - 1), y + h * v, -from], face),
    sheet(1, 1, (u, v) => [end(to, 1 - 2 * u), y + h * v, -to], face),
    ...both.map((s) =>
      sheet(
        1,
        1,
        (u, v): V3 => {
          const a = s > 0 ? from + (to - from) * u : to + (from - to) * u
          return [end(a, s), y + h * v, -a]
        },
        face,
      ),
    ),
    sheet(
      6,
      2,
      (u, v): V3 => {
        const a = from + (to - from) * v
        return [end(a, 2 * u - 1), y + h, -a]
      },
      top,
    ),
  )
}
export function fontaineGarden() {
  const { x, z, heart, bench, step, bank, turf, edge } = ring
  group(x, 0, z, 0, () => {
    for (const half of [0, 180])
      for (const turn of [-45, 0, 45])
        group(0, 0, 0, half - turn, () => {
          const long = (a: number) => 2 * a * slope
          finish('plaster', () => {
            whole('jardin-bench', () => tier(bench, bench + 0.36, 0, 0.42, white, cope))
            whole('jardin-kerb', () => tier(step - 0.1, step, 0, 0.5, white, cope))
            whole('jardin-kerb2', () => tier(bank - 0.12, bank, 0.3, 0.55, white, cope))
          })
          whole('jardin-soil', () => tier(step, bank - 0.12, 0, 0.42, white, soil))
          whole('jardin-soil2', () => tier(bank, turf, 0, 0.78, white, soil))
          heap('phlox', 0, -(step + bank) / 2 + 0.05, long(step) - 0.1, bank - step - 0.24, {
            y: 0.42,
            tall: 1.35,
            step: 0.17,
            power: 9,
            lean: 0.25,
            colours: turn ? [0xeee8dc, 0xe3c6d8, 0xd9a9bb] : [0xc9667a, 0xd57f8c, 0xeee8dc],
          })
          // Clipped cubes of box stand in a row along the upper step.
          for (let i = 0; i < 4; i++) {
            const u = ((i - 1.5) / 4) * long(bank)
            planting('box', u, 0.78, -(bank + turf) / 2, 0.62, 0.62, 0.62)
          }
          for (let i = 0; i < 3; i++)
            planting(
              'flowers',
              ((i - 1) / 4) * long(bank),
              0.78,
              -(bank + turf) / 2,
              0.5,
              0.34,
              0.6,
              [0xf0ead9, 0xe7d9c0],
            )
          if (turn) {
            thicket('privet', [-long(turf) / 2, -turf - 0.6], [long(turf) / 2, -turf - 0.6], 13, {
              size: 1.35,
              depth: 0.6,
              shade: 0.12,
            })
          } else planting('box', 0, 0, -(turf + 0.65), long(turf) - 0.6, 1.75, 0.6)
        })
    // Heart of the garden: a raised eight-sided bed round a pale jar of flowers.
    for (let k = 0; k < 8; k++)
      group(0, 0, 0, k * 45, () => {
        finish('plaster', () =>
          whole('jardin-heart', () => tier(heart - 0.24, heart, 0, 0.36, white, cope)),
        )
        whole('jardin-heart-soil', () => tier(0.02, heart - 0.24, 0, 0.28, white, soil))
      })
    heap('pelargonium', 0, 0, 2 * heart - 0.7, 2 * heart - 0.7, {
      y: 0.28,
      tall: 1.1,
      step: 0.27,
      power: 2.6,
      colours: [0xe08a6a, 0xd9665a, 0xf0dccb],
    })
    grow(
      'hollyhock',
      Array.from({ length: 5 }, (_, i) => ({
        x: 0.42 * Math.cos(i * 1.26),
        y: 0.28,
        z: 0.42 * Math.sin(i * 1.26),
        size: 0.8,
        height: 0.8 + 0.08 * (i % 3),
        turn: i * 2.1,
        colour: [0xf0d9d4, 0xd98a96, 0xeee6da][i % 3],
      })),
    )
    // Turf outside the steps, north and south only.
    for (const s of both) lawn(0, s * ((turf + edge) / 2 + 0.1), 6.4, edge - turf - 0.1, 0.05)
  })
}
