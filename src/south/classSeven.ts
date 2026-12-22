// The court of the Société des artistes décorateurs, between the two southern
// halls of the French gallery, with the door of class 7. A47983 shows its front
// from the side, A47965S from the opposite wall. The air photograph of 24 May
// 1925 gives the lawns, the marble slabs and the places of the statues.
// Everything is in true metres: x runs east from the middle of the hall, z south
// from the face of the front.
import * as T from 'three'
import { heartBed } from '../flowerBeds.ts'
import { lawn } from '../gardens.ts'
import { both, group, relief } from '../kit.ts'
import { painting } from '../paintings.ts'
import { dice, fuse, painted, sheet, slab, turned, type V3 } from '../southKit.ts'
import { dutchDoor, dutchGlass } from './dutchFront.ts'
import { letter, strip } from '../signs/sticks.ts'
import { solid } from '../signs/solid.ts'
import { cloud, mix, shade } from './plumet.ts'
import { decorators } from './towerSites.ts'

const { north, south, slabs, plinths, figures, fences } = decorators
const plaster = 0xf6efe2,
  gilt = 0xb99a5c

// Measured in both plates at once, to about 5 cm.
const door = -0.17,
  gap = 1.47,
  head = 4.53,
  jamb = 2.09,
  panelAt = 4.96,
  carving = 0.75,
  step = 1.02,
  field = 1.28,
  top = 4.12,
  shelf = 1.44,
  base = 1.1,
  edge = 8.83

// Rain runs down the plaster in fine streaks from the coping (A47983).
const streaked = (x: number, y: number) =>
  mix(
    plaster,
    0xb3a896,
    0.55 * cloud(x * 9, y * 0.5) * cloud(x * 2.3 + 4, y * 0.9) + 0.1 * cloud(x * 31, y * 5),
  )
const footing = (x: number, y: number, z: number) =>
  mix(0xe2dacc, 0xc6bdae, 0.7 * cloud(x * 3 + z, y * 2.4) + 0.3 * cloud(x * 17, y * 15))

function front() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // The wall stands in columns, so that the doorway and both recesses are open.
  const roof = (x: number) => (Math.abs(x) > 7.4 ? 9.4 : 11.75 - (Math.abs(x) / 7.4) * 2.25)
  const cuts = [
    -edge,
    -7.4,
    door - panelAt - field,
    door - panelAt + field,
    door - gap,
    0,
    door + gap,
    door + panelAt - field,
    door + panelAt + field,
    7.4,
    edge,
  ]
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]],
      mid = (a + b) / 2
    const from =
      Math.abs(mid - door) < gap ? head : Math.abs(Math.abs(mid - door) - panelAt) < field / 2 ? top : 0
    const n = Math.max(2, Math.round((b - a) * 9))
    add(
      sheet(
        n,
        50,
        (u, v): V3 => {
          const x = a + (b - a) * u
          return [x, from + (roof(x + (u ? -0.001 : 0.001)) - from) * v, 0]
        },
        streaked,
      ),
      // The coping, bright from the air.
      sheet(
        2,
        1,
        (u, v): V3 => {
          const x = a + (b - a) * u
          return [x, roof(x + (u ? -0.001 : 0.001)), 0.06 - 0.42 * v]
        },
        0xfaf5ea,
      ),
    )
  }
  for (const i of both) add(slab(i * (edge - 0.01), 0, -0.18, 0.02, 9.4, 0.36, plaster))
  // Back of the wall, open behind the door.
  for (const i of both) {
    const a = i * edge,
      b = door + i * gap
    add(slab((a + b) / 2, 0, -0.35, Math.abs(a - b), 9.4, 0.02, 0x9d9384))
  }
  add(slab(door, head, -0.35, 2 * gap, 9.4 - head, 0.02, 0x9d9384))
  // A short length of the eave turns the eastern corner.
  add(slab(8.2, 7.86, 0.24, 1.3, 0.16, 0.5, plaster), slab(8.2, 8.02, 0.29, 1.36, 0.3, 0.6, plaster))
  for (const i of both) {
    const X = door + i * panelAt
    // Rough footing, a little proud of the wall, up to the frames.
    const band = (a: number, b: number) =>
      add(slab((a + b) / 2, 0, 0.045, Math.abs(b - a), base, 0.09, footing))
    band(door + i * jamb, X - i * step)
    band(X + i * step, i * edge)
    // The frame falls back to the carving in two steps.
    for (const e of both) {
      add(slab(X + e * ((field + step) / 2), base, -0.13, field - step, top - base, 0.14, streaked))
      add(slab(X + e * ((step + carving) / 2), 0, -0.2, step - carving, top, 0.14, streaked))
    }
    add(slab(X, top - 0.02, -0.12, 2 * field, 0.03, 0.26, shade(plaster, 0.93)))
    // The carved slab rests on a pier that stands out as far as the footing.
    add(slab(X, 0, -0.03, 2 * carving + 0.06, shelf - 0.05, 0.26, footing))
    add(slab(X, shelf - 0.05, -0.02, 2 * carving + 0.12, 0.05, 0.32, plaster))
    add(slab(X, shelf, -0.08, 2 * carving, top - shelf, 0.1, 0xd9d0c0))
    // Flat pilaster and small plate beside the door.
    const w = jamb - gap
    add(slab(door + i * (gap + w / 2), 0, 0.035, w, 5.43, 0.07, streaked))
    add(slab(door + i * (gap + w / 2), 0, 0.06, w + 0.02, base, 0.12, footing))
    add(slab(door + i * 1.8, 1.72, 0.085, 0.4, 0.22, 0.03, 0xe5ddce))
    add(slab(door + i * gap, 0.2, -0.17, 0.03, head - 0.2, 0.34, shade(plaster, 0.92)))
  }
  add(slab(door, head, 0.035, 2 * gap, 5.43 - head, 0.07, streaked))
  add(slab(door, head - 0.01, -0.17, 2 * gap, 0.03, 0.34, shade(plaster, 0.92)))
  // A flat hood, thicker at its foot, with a thinner slab laid on it.
  add(slab(door, 5.3, 0.1, 5.0, 0.14, 0.2, plaster))
  add(
    slab(door, 5.43, 0.24, 5.12, 0.3, 0.48, (x, y) => mix(plaster, 0xc9bfae, 0.6 * cloud(x * 5, y * 9))),
  )
  add(slab(door, 5.73, 0.18, 4.9, 0.12, 0.36, plaster))
  add(slab(door, 0, 0.5, 4.3, 0.12, 1.0, 0xd5ccbc), slab(door, 0.12, 0.2, 3.2, 0.1, 0.5, 0xc8bfae))
  return fuse(...parts)
}
// Two rows of thin gilt letters. The upper is plain in both plates. Of the lower
// the first letters and the end can be read; the rest is the class's own title.
function row(text: string, wide: number, y: number, h: number, t: number, paint: number) {
  const pitch = wide / text.length
  const forms = [...text].flatMap((c, k) => {
    const x = door - wide / 2 + k * pitch
    if (c === ' ') return []
    if (c === '7')
      return strip(
        [
          [x, y + h - t / 2],
          [x + 0.78 * pitch, y + h - t / 2],
          [x + 0.25 * pitch, y + t / 2],
        ],
        t,
      )
    const slim = c === 'I' ? 0.3 : 0
    return letter(c, x + slim * pitch, x + (0.8 - slim) * pitch, y, h, t)
  })
  return painted(solid(forms, 0.07, 0.084), paint)
}
const title = () =>
  fuse(
    row('CLASSE 7', 1.42, 5.0, 0.24, 0.03, gilt),
    row('ENSEMBLES MOBILIER', 2.86, 4.68, 0.17, 0.02, 0xd3c49e),
  )

function paving() {
  const roll = dice(4798),
    parts: T.BufferGeometry[] = []
  for (let z = 0.3; z < south - 0.3; z += 0.62)
    for (let x = -edge; x < edge;) {
      const w = Math.min(0.62 + 0.55 * roll(), edge - x + 0.01)
      const tone = shade(mix(0xe2dacb, 0xb9b0a2, roll() * roll()), 0.95 + 0.08 * roll())
      parts.push(
        slab(x + w / 2, 0, z + 0.3, w - 0.014, 0.05 + 0.004 * roll(), 0.606, (X, _y, Z) =>
          shade(tone, 0.9 + 0.14 * cloud(X * 3.1, Z * 2.7)),
        ),
      )
      x += w
    }
  parts.push(slab(0, 0, south / 2, 2 * edge, 0.035, south, 0x8f8778))
  return fuse(...parts)
}

// One metre of low fence: iron posts, wire woven in diamonds and small hoops on top.
function wire() {
  const parts: T.BufferGeometry[] = [],
    iron = 0x6b675e,
    high = 0.34
  const thread = (a: V3, b: V3, w: number) => {
    const [x, y] = [b[0] - a[0], b[1] - a[1]]
    const g = new T.BoxGeometry(w, Math.hypot(x, y), w).rotateZ(-Math.atan2(x, y))
    return painted(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]), iron)
  }
  parts.push(slab(-0.5, 0, 0, 0.02, high + 0.07, 0.02, 0x58544c))
  for (const y of [0.05, high]) parts.push(slab(0, y, 0, 1, 0.006, 0.006, iron))
  for (let k = -5; k < 16; k++)
    for (const i of both) {
      // Cut every slanting wire at the ends of the bay.
      const from = -0.5 + k / 16,
        run = high - 0.05
      const a = Math.max(-0.5, from),
        b = Math.min(0.5, from + run)
      if (b - a < 0.02) continue
      parts.push(
        thread([i * a, 0.05 + a - from, 0.002 * i], [i * b, 0.05 + b - from, 0.002 * i], 0.0035),
      )
    }
  for (let k = 0; k < 10; k++)
    parts.push(
      painted(new T.TorusGeometry(0.05, 0.0025, 3, 7, Math.PI).translate((k - 4.5) / 10, high, 0), iron),
    )
  return fuse(...parts)
}
function run(points: readonly (readonly [number, number])[]) {
  for (let k = 1; k < points.length; k++) {
    const [[a, b], [c, d]] = [points[k - 1], points[k]]
    const long = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(long))
    group(0, 0.05, 0, 0, () => {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n
        group(a + (c - a) * t, 0, b + (d - b) * t, (Math.atan2(d - b, c - a) * 180) / Math.PI, () =>
          relief('decorators-wire', wire, 0, 0, 0, long / n, 1, 1, 0xffffff),
        )
      }
    })
  }
}

// Plinth of one pale block. The figures belong to the statues' own work.
const plinth = () =>
  fuse(
    slab(0, 0, 0, 1, 1, 1, (x, y, z) =>
      mix(0xeae3d6, 0xbcb2a2, 0.75 * cloud(x * 4 + z * 3, y * 5) + (y < 0.1 ? 0.2 : 0)),
    ),
  )
const marble = () =>
  fuse(
    ...[0, 1, 2, 3].map((k) =>
      slab(0, 0, (k - 1.5) / 4, 1, 1, 0.246, (x, _y, z) =>
        mix(0xfbf8f1, 0xd3cdc3, 0.6 * cloud(x * 5 + k * 3, z * 9)),
      ),
    ),
  )
// Dark boxes on the lawns, tipped towards the statues. Probably floodlights.
const lamp = () =>
  fuse(
    painted(new T.BoxGeometry(0.3, 0.24, 0.26).rotateX(-0.5).translate(0, 0.17, 0), 0x54565c),
    painted(new T.BoxGeometry(0.24, 0.18, 0.012).rotateX(-0.5).translate(0, 0.234, 0.114), 0x77797c),
  )
const column = () =>
  fuse(
    turned(
      [
        [0.26, 0],
        [0.25, 0.3],
        [0.235, 2.4],
        [0.2, 4.55],
        [0.27, 4.66],
        [0.42, 4.84],
      ],
      20,
      0xd9d2c4,
    ),
    slab(0, 4.84, 0, 0.95, 0.26, 0.95, 0xe3dccf),
  )

const oval = (x: number, z: number, a: number, b: number) =>
  Array.from({ length: 12 }, (_, k): [number, number] => [
    x + a * Math.cos((k * Math.PI) / 6),
    z + b * Math.sin((k * Math.PI) / 6),
  ])
function garden() {
  const white = 0xffffff
  relief('decorators-paving', paving, 0, 0, 0, 1, 1, 1, white)
  for (const [x, z, w, d] of slabs) relief('decorators-marble', marble, x, 0.05, z, w, 0.095, d, white)
  for (const [x, z, w, h, d, y] of plinths) relief('decorators-plinth', plinth, x, y, z, w, h, d, white)
  for (const { x, z, foot, height, facing, blocks } of figures) {
    const c = Math.cos((facing * Math.PI) / 180),
      n = Math.sin((facing * Math.PI) / 180)
    for (const [u, v, w, d] of blocks)
      relief(
        'decorators-plinth',
        plinth,
        x + u * c + v * n,
        foot,
        z - u * n + v * c,
        w,
        height,
        d,
        0xdfe2e3,
        -facing,
      )
  }
  for (const [a, b, c, d] of [
    [-7, 3.2, -2.5, 15.4],
    [-2.5, 3.2, -2.02, 5.7],
    [-2.5, 12.9, -2.02, 15.4],
    [3, 0.4, 8.5, 6],
    [2.42, 1.4, 3, 4.6],
    [3, 11.5, 8.5, 17.6],
    [2.42, 12.7, 3, 16.4],
  ])
    lawn((a + c) / 2, (b + d) / 2, c - a, d - b, 0.09)
  for (const f of fences) run(f)
  // Lozenges of pale leaves round small dark red hearts, set close on the grass.
  const beds: [number, number, number, number][] = [
    ...[4, 5.1, 6.2, 7.3, 8.4, 9.5, 10.6, 11.7, 12.8, 13.9, 15].map(
      (z, k): [number, number, number, number] => [k % 2 ? -6 : -6.25, z, 0.66, 0.44],
    ),
    [-4.4, 4.5, 0.8, 0.45],
    [-2.9, 4.4, 0.5, 0.55],
    [-4.35, 8.85, 0.85, 0.36],
    [-4.35, 13, 0.85, 0.42],
    [-4.35, 14.4, 0.85, 0.5],
    ...[6.3, 7.6, 8.9, 10.2, 11.5, 12.8, 14.2].map((z): [number, number, number, number] => [
      -3.0,
      z,
      0.38,
      0.5,
    ]),
  ]
  for (const [from, y0, y1] of [
    [0, 0.98, 5.22],
    [11.1, 12.2, 16.9],
  ])
    beds.push(
      [4.6, y0, 0.72, 0.36],
      [6.3, y0, 0.72, 0.36],
      [7.7, y0 + 0.7, 0.46, 0.6],
      [7.75, from + 3, 0.46, 0.6],
      [7.7, y1 - 0.7, 0.46, 0.6],
      [6.3, y1, 0.72, 0.4],
      [4.7, y1, 0.72, 0.4],
      [3.45, from + 4.1, 0.46, 0.5],
      [3.3, from + 2.7, 0.46, 0.5],
    )
  for (const [x, z, a, b] of beds)
    heartBed(oval(x, z, 0.86 * a, 0.86 * b), { grass: 0, band: 0.26, y: 0.06, pale: true })
  for (const [x, z, turn] of [
    [-6.05, 10.05, 60],
    [-6.2, 6.75, 60],
    [3.9, 5, 330],
  ])
    relief('decorators-lamp', lamp, x, 0.1, z, 0.8, 0.8, 0.8, white, turn)
  relief('decorators-column', column, 15.66, 0, 6.2, 1, 1, 1, white)
}

export function decoratorsCourt(middle: number) {
  const outline: [number, number][] = [
    [-carving, shelf],
    [carving, shelf],
    [carving, top - 0.03],
    [-carving, top - 0.03],
  ]
  group(middle, 0, north, 0, () => {
    relief('decorators-front', front, 0, 0, 0, 1, 1, 1, 0xffffff)
    relief('decorators-title', title, 0, 0, 0, 1, 1, 1, 0xffffff)
    painting('classe-7-left', outline, door - panelAt, 0, -0.026, { tone: 0xd9d2c4 })
    painting('classe-7-right', outline, door + panelAt, 0, -0.026, { tone: 0xd9d2c4 })
    // The leaves and grilles are those of the Dutch front, a size smaller.
    const w = gap / 1.615,
      h = head / 5.32
    for (const [key, make] of [
      ['decorators-door', () => dutchDoor(true)],
      ['gallery-dutch-glass', dutchGlass],
    ] as const)
      relief(key, make, door - 0.09 * w, 0, 0, w, h, w, 0xffffff)
    garden()
  })
  // No plate shows the opposite wall, which must have matched this one.
  group(middle, 0, north + south, 180, () => {
    relief('decorators-front', front, 0, 0, 0, 1, 1, 1, 0xffffff)
    const w = gap / 1.615,
      h = head / 5.32
    relief('decorators-door', () => dutchDoor(true), door - 0.09 * w, 0, 0, w, h, w, 0xffffff)
    relief('gallery-dutch-glass', dutchGlass, door - 0.09 * w, 0, 0, w, h, w, 0xffffff)
  })
}
