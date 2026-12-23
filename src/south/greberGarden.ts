// The garden of Jacques Gréber between the houses of Fontaine and Lalique. Two colour
// plates show it from the ground, A47177 and A47960S: an eight-sided court of broken
// flags round a plot of grass with a block of rough stone, white stepped boxes full of
// petunias, long slatted benches, and towers of four posts that carry a planted box and
// are wrapped in climbing nasturtiums. The southern half repeats the northern one, as
// plan II draws it. The measures are in jardinSites.ts.
import * as T from 'three'
import { grow, type Seedling } from '../bedding.ts'
import { earth, heap, leafyMound } from '../flowerBeds.ts'
import { grassPlot } from '../gardens.ts'
import { both, finish, group, groundForm, relief } from '../kit.ts'
import { chair } from '../life/index.ts'
import { sites } from '../sculptureSites.ts'
import { dice, fuse, painted, sheet, slab, softSlab, type V3 } from '../southKit.ts'
import { greber, sides } from './jardinSites.ts'
import { cloud, mix, shade } from './plumet.ts'

const slope = Math.tan(Math.PI / 8)
const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('greber-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

type Point = [x: number, z: number]
const octagon = (r: number): Point[] =>
  Array.from({ length: 8 }, (_, k) => {
    const a = ((k + 0.5) * Math.PI) / 4,
      l = r / Math.cos(Math.PI / 8)
    return [l * Math.sin(a), -l * Math.cos(a)]
  })

// ---------------------------------------------------------------- the floor
// What is left of a convex outline on the near side of a line.
function cut(cell: Point[], inside: (p: Point) => number): Point[] {
  const next: Point[] = []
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
  return next
}
const area = (c: Point[]) =>
  Math.abs(c.reduce((sum, [x, z], i) => sum + x * c[(i + 1) % c.length][1] - z * c[(i + 1) % c.length][0], 0)) / 2

// Large flags of pale stone, broken to uneven shapes and laid with open joints of
// earth. Every flag is a little higher or lower than the next. A47177.
function flags(outline: Point[], seed: number) {
  const roll = dice(seed)
  const xs = outline.map((p) => p[0]),
    zs = outline.map((p) => p[1])
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  const step = 0.92
  const at: Point[] = []
  for (let x = x0 - step; x < x1 + step; x += step)
    for (let z = z0 - step; z < z1 + step; z += step) at.push([x + step * roll(), z + step * roll()])
  const parts: T.BufferGeometry[] = []
  for (const [cx, cz] of at) {
    let cell: Point[] = [
      [cx - 2, cz - 2],
      [cx + 2, cz - 2],
      [cx + 2, cz + 2],
      [cx - 2, cz + 2],
    ]
    for (const [x, z] of at) {
      const nx = x - cx,
        nz = z - cz,
        l = Math.hypot(nx, nz)
      if (!l || l > 4) continue
      cell = cut(cell, ([px, pz]) => l / 2 - 0.017 - ((px - cx) * nx + (pz - cz) * nz) / l)
      if (cell.length < 3) break
    }
    outline.forEach(([ax, az], i) => {
      const [bx, bz] = outline[(i + 1) % outline.length],
        l = Math.hypot(bx - ax, bz - az)
      if (cell.length > 2) cell = cut(cell, ([px, pz]) => ((bx - ax) * (pz - az) - (bz - az) * (px - ax)) / l)
    })
    // None lies under the grass.
    const near = octagon(greber.heart.grass + 0.1)
    if (near.every(([ax, az], i) => {
      const [bx, bz] = near[(i + 1) % 8]
      return (bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0
    }))
      continue
    const k = (Math.round(Math.atan2(cx, -cz) / (Math.PI / 4)) * Math.PI) / 4
    if (Math.hypot(cx, cz) < 3) cell = cut(cell, ([px, pz]) => px * Math.sin(k) - pz * Math.cos(k) - greber.heart.grass - 0.1)
    if (cell.length < 3 || area(cell) < 0.02) continue
    const shape = new T.Shape(cell.map(([x, z]) => new T.Vector2(x, -z)))
    const g = new T.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, bevelOffset: -0.006 })
    g.rotateX(-Math.PI / 2).translate(0, 0.012 + 0.007 * roll(), 0)
    const own = mix(0xcfc9bf, 0xe2ddd3, roll())
    parts.push(painted(g, (x, _y, z) => shade(mix(own, 0xb3aa9b, 0.4 * cloud(x * 2.1, z * 2.1)), 0.95 + 0.1 * cloud(x * 17, z * 17))))
  }
  return fuse(...parts)
}

function floor() {
  const { from, gate, half } = greber.floor
  const strip = (s: number): Point[] =>
    s > 0
      ? [
          [from, -half],
          [gate, -half],
          [gate, half],
          [from, half],
        ]
      : [
          [-gate, -half],
          [-from, -half],
          [-from, half],
          [-gate, half],
        ]
  const bed = (outline: Point[]) =>
    new T.ShapeGeometry(new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2)
  // Trodden earth in the joints.
  groundForm('greber-joints', () => bed(octagon(from)).translate(0, 0.022, 0), 0xa59a88)
  finish('stone', () => {
    whole('flags', () => flags(octagon(from), 1925))
    for (const s of both) whole('flags' + s, () => flags(strip(s), 77 + s))
  })
  for (const s of both) groundForm('greber-gate' + s, () => bed(strip(s)).translate(0, 0.02, 0), 0xa59a88)
  // Fine gravel before each side that has no bench, from the kerb to the boxes. Both
  // plates show it in the north, and A47960S in the west.
  const gravel = () =>
    bed([
      [-0.72, -greber.heart.kerb],
      [-1.98, -3.75],
      [-1.98, -from + 0.02],
      [1.98, -from + 0.02],
      [1.98, -3.75],
      [0.72, -greber.heart.kerb],
    ]).translate(0, 0.052, 0)
  for (const a of [0, 90, 180, 270]) group(0, 0, 0, a, () => groundForm('greber-gravel', gravel, 0xcbc4b8))
}

// A block split from the quarry, with a sawn top.
function stone() {
  const { w, d, h } = greber.heart.block
  const g = new T.BoxGeometry(w, h, d, 44, 40, 48)
  const p = g.attributes.position
  const rough = (a: number, b: number) =>
    0.034 * (cloud(a * 7, b * 7) - 0.5) + 0.03 * (cloud(a * 19 + 4, b * 19) - 0.5) + 0.016 * (cloud(a * 51, b * 51 + 9) - 0.5)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const top = y > h / 2 - 1e-4
    // The faces fall back a little toward the sawn edge.
    const fade = Math.min(1, (h / 2 - y) / 0.03)
    const ex = Math.abs(x) > w / 2 - 1e-4,
      ez = Math.abs(z) > d / 2 - 1e-4
    if (ex) p.setX(i, x + Math.sign(x) * fade * rough(z + 3 * Math.sign(x), y))
    if (ez) p.setZ(i, z + Math.sign(z) * fade * rough(x + 5 * Math.sign(z), y + 2))
    if (top) p.setY(i, y + 0.004 * (cloud(x * 12, z * 12) - 0.5))
  }
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  return painted(flat.translate(0, h / 2, 0), (x, y, z) =>
    y > h - 0.01 ? shade(0xd5d0c4, 0.94 + 0.1 * cloud(x * 14, z * 14)) : shade(0xc3bcae, 0.82 + 0.3 * cloud((x + z) * 16, y * 16)),
  )
}
function heart() {
  const { grass, kerb, y, turf, block } = greber.heart
  // Half a side of the kerb: one slab, with an open joint at each end.
  const side = (s: number) => () => {
    const tone = (x: number, _y: number, z: number) => shade(0xd9d4c9, 0.88 + 0.12 * cloud(x * 3 + s, z * 3) + 0.08 * cloud(x * 23, z * 23))
    const g = new T.ExtrudeGeometry(
      new T.Shape(
        (
          [
            [0.007, -kerb],
            [kerb * slope - 0.007, -kerb],
            [grass * slope - 0.007, -grass],
            [0.007, -grass],
          ] as Point[]
        ).map(([x, z]) => new T.Vector2(s * x, -z)),
      ),
      { depth: y - 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, bevelOffset: -0.012 },
    )
    return fuse(painted(g.rotateX(-Math.PI / 2), tone))
  }
  finish('stone', () => {
    for (let k = 0; k < 8; k++) for (const s of both) whole('kerb' + s, side(s), 0, 0, 0, 45 * k)
  })
  grassPlot('greber-grass', octagon(grass + 0.01), () => turf - 0.015)
  finish('stone', () => whole('stone', stone, block.x, turf - 0.03, block.z))
}

// --------------------------------------------------------------- the boxes
// Painted boards. A rounded lip runs along the top, and a groove a third of the way up.
const white = 0xdedcd6
const board = (x: number, y: number, z: number) => shade(white, 0.92 + 0.1 * cloud(x * 3 + z, y * 5) + 0.04 * cloud(x * 31, y * 7 + z * 31))
// `x0` to `x1` and `z0` to `z1`, with the soil 5 cm below the lip. Boxes of one size share a shape.
function trough(x0: number, x1: number, z0: number, z1: number, top: number, y = 0) {
  const w = x1 - x0,
    d = z1 - z0,
    t = 0.035
  const key = [w, d, top].map((v) => v.toFixed(2)).join()
  finish('coat', () =>
    whole(
      'box' + key,
      () => {
        const parts: T.BufferGeometry[] = []
        const lap = Math.min(0.34, top * 0.55)
        for (const s of both) {
          parts.push(softSlab(0, 0, (s * (d - t)) / 2, w, lap - 0.006, t, board, 0.004))
          parts.push(softSlab(0, lap + 0.006, (s * (d - t)) / 2, w, top - lap - 0.03, t, board, 0.004))
          parts.push(softSlab((s * (w - t)) / 2, 0, 0, t, lap - 0.006, d - 2 * t, board, 0.004))
          parts.push(softSlab((s * (w - t)) / 2, lap + 0.006, 0, t, top - lap - 0.03, d - 2 * t, board, 0.004))
          parts.push(slab(0, 0.01, s * (d / 2 - t - 0.004), w - 2 * t, top - 0.05, 0.008, 0x8f8c86))
          parts.push(slab(s * (w / 2 - t - 0.004), 0.01, 0, 0.008, top - 0.05, d - 2 * t, 0x8f8c86))
          parts.push(softSlab(0, top - 0.03, s * (d / 2 - t / 2 + 0.008), w + 0.05, 0.03, t + 0.03, board, 0.012))
          parts.push(softSlab(s * (w / 2 - t / 2 + 0.008), top - 0.03, 0, t + 0.03, 0.03, d - t, board, 0.012))
        }
        return fuse(...parts)
      },
      (x0 + x1) / 2,
      y,
      (z0 + z1) / 2,
    ),
  )
  soil(x0 + t, x1 - t, z0 + t, z1 - t, y + top - 0.06)
}
const soil = (x0: number, x1: number, z0: number, z1: number, y: number) => {
  const w = (x1 - x0) / 2,
    d = (z1 - z0) / 2
  earth(
    [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ],
    y,
    (x0 + x1) / 2,
    (z0 + z1) / 2,
    (x, z) => 0.02 * cloud(x * 8, z * 8),
    0.12,
  )
}

const violet = [0x6a5790, 0x7666a0, 0x857aac, 0x8d86b4, 0xdedae0, 0x7a5a86, 0x5b4f8c]
// Petunias that have grown into one another by October: more leaves than flowers. They
// lean over the edge toward the court.
function petunias(x0: number, x1: number, z0: number, z1: number, y: number, seed: number, tall = 1, share = 0.1) {
  const r = dice(seed)
  const bloom: Seedling[] = [],
    green: Seedling[] = []
  const nx = Math.max(1, Math.round((x1 - x0) / 0.15)),
    nz = Math.max(1, Math.round((z1 - z0) / 0.16))
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = x0 + ((i + 0.15 + 0.7 * r()) / nx) * (x1 - x0),
        z = z0 + ((j + 0.15 + 0.7 * r()) / nz) * (z1 - z0)
      const front = j === nz - 1
      const size = 0.72 + 0.34 * r()
      ;(r() < share ? bloom : green).push({
        x,
        y: y - 0.01,
        z,
        size,
        height: size * tall * (0.95 + 0.4 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.5 * (r() - 0.5), 1, (front ? 0.2 + 0.45 * r() : 0) + 0.35 * (r() - 0.5)).normalize(),
        colour: violet[Math.floor(violet.length * r())],
      })
    }
  grow('petunia', bloom)
  grow('petuniaLate', green)
}

// -------------------------------------------------------------- the towers
const paint = 0xa9a8a5
function frame() {
  const { leg, foot, rim, half, low } = greber.tower
  const tone = (x: number, y: number, z: number) => shade(paint, 0.88 + 0.16 * cloud(x * 21 + z * 13, y * 2.4))
  const parts: T.BufferGeometry[] = []
  for (const i of both) for (const j of both) parts.push(softSlab(i * leg, 0, j * leg, 0.055, foot, 0.055, tone, 0.004))
  // Short ties between the posts of one tower.
  for (const y of [1.55, 2.14, 2.82])
    for (const s of both) {
      parts.push(slab(0, y, s * (leg + 0.034), 2 * leg + 0.06, 0.045, 0.014, tone))
      parts.push(slab(s * (leg + 0.034), y, 0, 0.014, 0.045, 2 * leg + 0.06, tone))
    }
  // The box flares upward from a flat rim. Its soil lies a hand below the edge.
  parts.push(softSlab(0, foot - 0.045, 0, 2 * low + 0.02, 0.045, 2 * low + 0.02, tone, 0.004))
  const wall = (x: number, y: number, z: number) => shade(0x9d9b98, 0.88 + 0.16 * cloud(x * 5 + z * 5, y * 9))
  for (let k = 0; k < 4; k++) {
    const turn = (g: T.BufferGeometry) => g.rotateY((k * Math.PI) / 2)
    const face = (inset: number, flip: boolean, dark: number) =>
      turn(
        sheet(6, 3, (u, v): V3 => {
          const a = low + (half - low) * v - inset
          return [(flip ? 1 - 2 * u : 2 * u - 1) * a, foot + (rim - foot) * v, a]
        }, (x, y, z) => shade(wall(x, y, z), dark)),
      )
    parts.push(face(0, false, 1), face(0.022, true, 0.8))
    parts.push(
      turn(
        sheet(1, 1, (u, v): V3 => {
          const a = half - 0.022 * v
          return [(2 * u - 1) * a, rim, a]
        }, wall),
      ),
    )
  }
  parts.push(slab(0, rim - 0.07, 0, 2 * half - 0.12, 0.015, 2 * half - 0.12, 0x4a3e30))
  return fuse(...parts)
}
// Nasturtiums round the posts, in the frame of a tower: `top` is how high they have
// climbed and `full` how thickly. They bulge at breast height and thin out upward.
function nasturtiums(base: number, top: number, full: number, seed: number) {
  const r = dice(seed)
  const plants: Seedling[] = []
  const { leg } = greber.tower
  for (let y = base; y < top - 0.2; y += 0.135)
    for (let i = 0; i < 9; i++) {
      const a = (2 * Math.PI * (i + 0.8 * r())) / 9 + y * 3
      const t = (y - base) / (top - base)
      if (r() > full * (1.25 - 0.55 * t ** 3)) continue
      const c = Math.sin(a),
        s = Math.cos(a)
      const post = (leg + 0.03) / Math.max(Math.abs(c), Math.abs(s))
      const swell = 0.12 * Math.sin(Math.PI * Math.min(1, 0.25 + 0.8 * t)) + 0.07 * (cloud(3 * a + seed, 2.3 * y) - 0.4)
      const out = Math.max(0.05, 0.75 * post + swell - 0.1 * t ** 2)
      const size = 0.9 + 0.35 * r()
      plants.push({
        x: c * out,
        y: y + 0.08 * (r() - 0.5),
        z: s * out,
        size,
        height: size,
        turn: a + 0.5 * (r() - 0.5),
        tilt: new T.Vector3(0.22 * (r() - 0.5), 1, 0.22 * (r() - 0.5)).normalize(),
        shade: 0.3 * (1 - t) * r(),
      })
    }
  // Single shoots go on up the posts.
  for (let k = 0; k < 5; k++) {
    const i = both[k % 2],
      j = both[(k >> 1) % 2]
    for (let y = top - 0.25; y < top + 0.35 * r(); y += 0.22)
      plants.push({ x: i * leg, y, z: j * leg, size: 0.6, height: 0.7, turn: 6.3 * r(), tilt: new T.Vector3(0.3 * (r() - 0.5), 1, 0.3 * (r() - 0.5)).normalize() })
  }
  grow('climbingNasturtium', plants)
}
function tower(x: number, z: number, base: number, climb: number, full: number, seed: number) {
  const { rim, half } = greber.tower
  group(x, 0, z, 0, () => {
    finish('timber', () => whole('tower', frame))
    // Thin wild-looking growth on top, against the sky.
    heap('leggy', 0, 0, 1.7 * half, 1.7 * half, { y: rim - 0.07, tall: 0.5, size: 0.5, step: 0.2, dome: 0.1, lean: 0.35, wave: 0.5, colours: [0xd8cfc0, 0xe2b56a, 0xb9a7b8] })
    heap('sprig', 0, 0, 1.6 * half, 1.6 * half, { y: rim - 0.07, tall: 0.38, size: 0.45, step: 0.22, dome: 0, lean: 0.4, wave: 0.5 })
    nasturtiums(base, climb, full, seed)
  })
}

// ------------------------------------------------------------- the benches
// Slats screwed to curved legs, with a gap between each two. A47177, A47960S.
function bench() {
  const { from, half, seat, back } = greber.bench
  // From the rolled front edge over the seat and up the back. z is the distance behind the front.
  const curve = new T.CatmullRomCurve3(
    [
      [0.02, seat - 0.07],
      [0, seat - 0.02],
      [0.05, seat + 0.01],
      [0.2, seat - 0.005],
      [0.34, seat - 0.015],
      [0.42, seat + 0.05],
      [0.47, seat + 0.2],
      [0.52, seat + 0.37],
      [0.585, back],
    ].map(([z, y]) => new T.Vector3(0, y, -z)),
  )
  const n = 15
  const parts: T.BufferGeometry[] = []
  const roll = dice(47)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const p = curve.getPointAt(t),
      d = curve.getTangentAt(t)
    // Broad boards alternate with narrow ones.
    const wide = i % 2 ? 0.04 : 0.058
    const own = mix(0x6f4a37, 0x8d6550, roll())
    const g = softSlab(0, 0, 0, 2 * half, 0.024, wide, (x, _y, z) => shade(own, 0.84 + 0.22 * cloud(x * 1.7 + i * 7, z * 60) + 0.08 * cloud(x * 40, i)), 0.006)
    g.translate(0, -0.012, 0).rotateX(Math.atan2(d.y, -d.z)).translate(0, p.y, p.z)
    parts.push(g)
  }
  const wood = (x: number, y: number, z: number) => shade(0x7d6350, 0.85 + 0.2 * cloud(x * 9 + z * 20, y * 5))
  for (const u of [-half + 0.14, -half / 3, half / 3, half - 0.14]) {
    parts.push(softSlab(u, 0, -0.07, 0.07, seat - 0.05, 0.075, wood, 0.005))
    parts.push(softSlab(u, 0, -0.4, 0.07, seat - 0.05, 0.075, wood, 0.005))
    parts.push(softSlab(u, seat - 0.09, -0.24, 0.06, 0.06, 0.42, wood, 0.005))
    parts.push(softSlab(0, 0, 0, 0.055, back - seat - 0.02, 0.05, wood, 0.005).rotateX(-0.2).translate(u, seat, -0.47))
  }
  return fuse(...parts).translate(0, 0, -from)
}

// ----------------------------------------------------------- the two kinds of side
// In the frame of a side the court is +z and the side itself lies at -z.
function rails(x0: number, x1: number, z: number) {
  finish('timber', () => {
    for (const [i, y] of greber.rails.entries()) {
      // The lowest runs between two towers only, as on the right of A47177.
      const from = i ? x0 : x1 - greber.tower.pitch
      whole('rail' + (i ? '' : '-low'), () => slab(0, 0, 0, x1 - from, 0.045, 0.02, (x, _y, z) => shade(paint, 0.9 + 0.14 * cloud(x * 5, z * 20))), (from + x1) / 2, y, z)
    }
  })
}
// How high the climbers of each row have got, and how full they are, from left to right.
const climb = {
  north: [2.98, 2.95, 2.75, 1.75],
  west: [2.35, 2.62, 2.95, 2.85],
  east: [2.95, 2.9, 2.98, 2.92],
}
function row(shift: number, tops: number[], seed: number, base: number) {
  const { from, pitch, leg } = greber.tower
  tops.forEach((top, i) => tower(shift + (i - 1.5) * pitch, -from, base, top, top < 2 ? 0.75 : 1, seed + i))
  rails(shift - 1.5 * pitch - leg, shift + 1.5 * pitch + leg, -from + leg + 0.045)
}
function upper(shift: number) {
  const { from, back, half, top } = greber.high
  trough(shift - half, shift + half, -back, -from, top)
  // Low and close, a washed-out blue. The leaves of the climbers come down into it.
  heap('ageratum', shift, -from - 0.2, 2 * half - 0.1, 0.3, { y: top - 0.06, tall: 0.62, size: 0.8, step: 0.17, dome: 0.15, lean: 0.5, colours: [0x9aa0b8, 0xa9afc2, 0x8e93ad, 0xb8bcc8] })
}
// A woman's bowed head on a tapering pillar. The pillar is here and the head, with the
// sloping shoulders it grows from, is a cast in sculptureSites.ts. While that rests there
// is no pillar either.
const headed = sites.some((s) => s.cast === 'greber-head')
function pillar() {
  const { from, wide, foot, shoulder } = greber.herm
  const tone = (x: number, y: number, z: number) => shade(0xe6e2d9, 0.93 + 0.09 * cloud(x * 9 + z * 7, y * 3))
  finish('coat', () =>
    whole(
      'pillar',
      () => {
        const base = 0.12
        const face = (k: number) =>
          sheet(2, 12, (u, v): V3 => {
            const a = (foot + (wide - foot) * v) / 2 + 0.0015
            return [(2 * u - 1) * a, base + (shoulder - base) * v, a]
          }, tone).rotateY((k * Math.PI) / 2)
        return fuse(softSlab(0, 0, 0, foot + 0.02, base, foot + 0.02, tone, 0.008), ...[0, 1, 2, 3].map(face))
      },
      0,
      0.03,
      -from,
    ),
  )
}
function straight(seed: number) {
  if (headed) pillar()
  const { low, middle, high } = greber
  for (const s of both) {
    const span = (a: number, b: number): [number, number] => (s < 0 ? [-b, -a] : [a, b])
    const [a, b] = span(low.to[0], low.to[1])
    trough(a, b, -middle.from - 0.02, -low.from, low.top)
    petunias(a + 0.04, b - 0.04, -middle.from + 0.05, -low.from - 0.05, low.top - 0.06, seed + s, 0.75, 0.12)
    const [c, d] = span(middle.to[0], middle.to[1])
    trough(c, d, -high.from, -middle.from, middle.top)
    petunias(c, d, -high.from + 0.05, -middle.from - 0.06, middle.top - 0.06, seed + 5 * s, 0.6, 0.1)
  }
  // Between the upper boxes the bank rises behind the pillar.
  trough(-low.to[0], low.to[0], -high.from, -low.from - 0.42, low.top)
  petunias(-low.to[0] + 0.03, low.to[0] - 0.03, -high.from + 0.1, -low.from - 0.47, low.top - 0.06, seed + 9, 1, 0.12)
  for (const s of both) {
    const [a, b] = s < 0 ? [-middle.to[0], -low.to[0]] : [low.to[0], middle.to[0]]
    trough(a, b, -high.from, -middle.from - 0.1, 0.55)
    petunias(a, b, -high.from + 0.05, -middle.from - 0.12, 0.5, seed + 13 * s, 0.9, 0.12)
  }
  upper(0)
}
function slanting(shift: number, seed: number, open: boolean) {
  const { block, bank, high } = greber
  finish('timber', () => whole('bench', bench))
  // A47960S looks past the western end of the north-western bench and shows no box there.
  for (const s of open ? [1] : both) {
    const [a, b] = s < 0 ? [-block.to[1], -block.to[0]] : [block.to[0], block.to[1]]
    trough(a, b, -block.back, -block.from, block.top)
    petunias(a, b, -block.back + 0.05, -block.from - 0.04, block.top - 0.06, seed + 3 * s, 0.75, 0.1)
  }
  const half = bank.from * slope + 0.25
  trough(-half, half, -high.from, -bank.from, bank.top)
  // A loose bank behind the bench: old petunias with pot marigolds standing out of them.
  petunias(-half, half, -high.from, -bank.from - 0.05, bank.top - 0.06, seed + 21, 1.05, 0.06)
  heap('marigold', 0, -(bank.from + high.from) / 2, 2 * half - 0.2, 0.8, { y: bank.top - 0.06, tall: 1.25, size: 1, step: 0.36, colours: [0xd9a441, 0xe0b659, 0xcf8f35] })
  upper(shift / 2)
}

// South of the western opening the boxes turn the corner and step up away from the walk,
// with a tower on them. A47960S shows that there is no such thing north of the opening.
// Nothing shows the eastern one, so it has none.
function gate() {
  const { low, high, in: inner, near, far, lip, top } = greber.gate
  trough(-low, -high, near - 0.12, far, lip)
  trough(-high, -inner, near + 0.1, far, top)
  const plant = (x0: number, x1: number, z0: number, y: number, k: number, tall: number) =>
    group((x0 + x1) / 2, 0, (z0 + far) / 2, 90, () => {
      const w = (far - z0) / 2,
        d = (x1 - x0) / 2
      petunias(-w + 0.03, w - 0.03, -d + 0.03, d - 0.03, y, 296 + k, tall, 0.1)
    })
  plant(-low, -high, near - 0.12, lip - 0.06, 1, 0.75)
  plant(-high, -inner, near + 0.1, top - 0.06, 2, 0.8)
}

// Dark shrubs with small leaves, each its own height, that stand up between the towers.
function shrubs([ax, az]: Point, [bx, bz]: Point, count: number, seed: number, tall = 1) {
  const roll = dice(seed)
  for (let i = 0; i < count; i++) {
    const t = (i + 0.3 + 0.4 * roll()) / count
    const wide = 0.72 + 0.4 * roll(),
      high = tall * (1.75 + 0.75 * roll())
    leafyMound('bigleaf', [ax + (bx - ax) * t, 0, az + (bz - az) * t], [wide, high, wide * 0.9], seed * 9 + i, { step: 0.17, long: 0.4, shade: 0.12 })
  }
}

export function greberGarden() {
  const { x, z, gate: ends, edge } = greber
  group(x, 0, z, 0, () => {
    floor()
    heart()
    for (const a of sides)
      group(0, 0, 0, a, () => {
        const south = Math.abs(a) > 90
        if (a % 90 === 0) {
          straight(south ? 90 : 40)
          row(0, south ? [...climb.north].reverse() : climb.north, south ? 95 : 45, greber.high.top - 0.05)
          shrubs([-3.5, -edge + 0.45], [3.5, -edge + 0.45], 7, 11 + a)
          // Two small conifers look over the box on the right of A47177.
          if (!south) grow('thuja', [{ x: 1.35, y: 0, z: -7.95, size: 0.5, height: 0.62, turn: 1 }])
        } else {
          // The rows stand toward the north or the south, away from the openings.
          const pole = a === 45 || a === 225 ? -1 : 1
          const shift = pole * greber.tower.shift
          slanting(shift, 60 + a, a === -45)
          const tops = a === 45 ? climb.east : climb.west
          row(shift, pole < 0 && a !== 45 ? [...tops].reverse() : tops, 160 + a, greber.high.top - 0.05)
          shrubs([-2.5, -edge + 0.3], [2.5, -edge + 0.3], 5, 23 + a)
          // Taller shrubs close the corners between the rows.
          shrubs([pole * 2.5, -6.55], [pole * 3.0, -7.6], 3, 31 + a, 1.12)
        }
      })
    gate()
    tower(ends.tower[0], ends.tower[1], ends.top - 0.05, 2.75, 1, 511)
    // A dark evergreen at the western opening, A47960S.
    leafyMound('bigleaf', [-7.15, 0, 0.64], [0.74, 0.78, 0.74], 47960, { step: 0.12, long: 0.24 })
  })
  // Garden chairs, as they stood in the two plates.
  for (const [dx, dz, facing, kind] of [
    [0.38, -5.05, 200, 'slat'],
    [-1.75, -3.9, 150, 'slat'],
    [-2.35, -3.55, 140, 'iron'],
    [-2.95, -3.1, 135, 'slat'],
  ] as const)
    chair(kind, x + dx, z + dz, facing, 0.05)
}
