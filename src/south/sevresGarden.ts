// The garden between the two halls of Sèvres, inside its rows of piers, from
// A45505 and A47065X. The cameras of both are held by the piers, the urns and
// the Collectionneur, and points on the ground seen in both agree within 10 cm.
// Together they show three of its corners; the fourth mirrors them.
//
// Metres from the middle of the court, x east and z south. Most of it is laid
// out from the garden's own `middle`.
import * as T from 'three'
import { both, box, group, relief } from '../kit.ts'
import { blooms, dice, ease, fuse, hedge, painted, sheet, slab, turned } from '../southKit.ts'
import { grow, pelargoniumTub, type Seedling } from '../bedding.ts'
import { back, cones, fit, fountain, garden, middle, piers, pools, walk } from './sevresSites.ts'
import { mix, noise, white } from './faience.ts'
import { grassPlot, shorn } from '../gardens.ts'

type P2 = [number, number]
const floor = garden.floor * fit.scale
const pave = 0xe4dccb
const reach = back * fit.scale

// Stoneware floor: small square tiles, never two quite alike, with a sprinkle
// of grey ones. A ring of green-grey tiles runs round the fountain and smaller
// rings lie on the four paths. The plate shows arcs of both.
const tile = 0.1
function tiles() {
  const roll = dice(4550),
    p: number[] = [],
    index: number[] = [],
    c: number[] = [],
    tone = new T.Color()
  const grout = new T.Color(0xb7ad9b)
  const quad = (x0: number, x1: number, z0: number, z1: number, t: T.Color) => {
    const k = p.length / 3
    p.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x1, 0, z0)
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
    for (let n = 0; n < 4; n++) c.push(t.r * 255 + 0.5, t.g * 255 + 0.5, t.b * 255 + 0.5, 255)
  }
  const nx = Math.floor(9.5 / tile),
    nz = Math.floor((reach - 0.02) / tile)
  for (let j = -nz; j < nz; j++)
    for (let i = -nx; i < nx; i++) {
      const x = (i + 0.5) * tile,
        z = (j + 0.5) * tile
      const a = Math.abs(x - middle.x),
        b = Math.abs(z - middle.z),
        r = Math.hypot(a, b),
        out = pools.out(x - middle.x)
      const [dark, soft, warm] = [roll(), roll(), roll()]
      const h = tile / 2
      if (a > pools.path - h && a < out + h && b > pools.walk - h && b < pools.up + h)
        if (a > pools.plot - 0.1 - h || b > pools.plot - 0.1 - h) continue
      if (r < fountain.bed - 0.1) continue
      const lobe = Math.min(Math.hypot(a - 3.2, b), Math.hypot(a, b - 3.9))
      const band =
        (Math.abs(r - 2.8) < 0.16 ? 1 : 0) + (Math.abs(lobe - 0.62) < 0.075 && r > 2.3 ? 1 : 0) > 0
      let paint = mix(mix(0xe9e1cf, 0xd8cfbd, soft), 0xd9c3a4, 0.2 * warm)
      if (band) paint = mix(0xaeb7a8, 0xcccdbd, soft)
      else if (dark < 0.014) paint = 0xb5b1a4
      tone.setHex(mix(paint, 0x9c9484, 0.3 * ease(0.5, 0.95, noise(x * 0.9 + 7, z * 0.9))))
      const q = h - 0.0025
      quad(x - q, x + q, z - q, z + q, tone)
      quad(x + q, x + h + 0.0025, z - q, z + q, grout)
      quad(x - q, x + h + 0.0025, z + q, z + h + 0.0025, grout)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(c), 4, true))
  g.setIndex(index)
  g.computeVertexNormals()
  const out = painted(g)
  out.name = 'glazed-tiles of the garden'
  return out
}
// The raised floor as blocks round four sunk pools.
function ground() {
  const wide = 1.5 * garden.pitch * fit.scale,
    top = floor - 0.025
  const block = (x0: number, x1: number, z0: number, z1: number) =>
    box((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.abs(x1 - x0), top, Math.abs(z1 - z0), 0xb3aa98)
  const { x, z } = middle
  block(-wide, wide, z - pools.walk, z + pools.walk)
  for (const v of both) {
    const [near, plot, far, end] = [
      z + v * pools.walk,
      z + v * (pools.plot - 0.02),
      z + v * pools.up,
      v * reach,
    ]
    block(x - pools.path, x + pools.path, near, end)
    for (const u of both) {
      const out = x + u * pools.out(u)
      block(x + u * pools.path, x + u * (pools.plot - 0.02), near, plot)
      block(x + u * pools.path, out, far, end)
      block(out, u * wide, near, end)
    }
  }
  // Paving outside the tiles, under the halls and the urns.
  for (const u of both) box((u * (9.5 + wide)) / 2, floor - 0.02, 0, wide - 9.5, 0.02, 2 * reach, pave)
}

// Rim of a pool, `long` metres of it. The water is on the +z side. Blue tiles
// 11 cm square, clouded, every other one with a dark flower; upright tiles of
// uneven blue go down into the water.
const rim = 0.36
function kerb(long: number, white = long, shift = 0, ends = false) {
  const n = Math.round(long / 0.0275),
    m = 16,
    side = 7,
    edge = 0.03
  const top = pools.top - floor
  const g = sheet(
    n,
    m + side,
    (u, v) => {
      const k = v * (m + side),
        x = (u - 0.5) * long
      if (k <= m) {
        const z = rim * (1 - k / m)
        return [x, top - 0.014 * ease(edge, 0, rim - z) ** 2, z]
      }
      return [x, top - 0.014 - ((k - m) / side) * 0.36, 0]
    },
    () => 0,
  )
  // Turn the sheet over: its rows ran from the water outward.
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getY(i) < top - 0.0145 ? rim + 0.004 : rim - p.getZ(i))
  g.index!.array.reverse()
  g.deleteAttribute('normal')
  g.deleteAttribute('color')
  g.computeVertexNormals()
  const out = painted(g, (x, y, z) => {
    const i = Math.floor(x / 0.11 + 100),
      j = Math.floor(z / 0.11)
    const own = noise(i * 7.3, j * 5.1 + (y < top - 0.02 ? 40 : 0))
    const u = x / 0.11 + 100 - i - 0.5,
      w = z / 0.11 - j - 0.5
    if (y < top - 0.016) {
      const joint = Math.abs(u) > 0.42 ? 0.45 : 0
      return mix(
        mix(mix(0x27407f, 0x86a3cf, own), 0xb8c6d8, 0.4 * noise(x * 40, y * 22)),
        0xd5d8d4,
        joint,
      )
    }
    const cloud = noise(x * 34, z * 34)
    const flower =
      (i + j) % 2 && Math.hypot(u, w) < 0.27 + 0.07 * Math.cos(5 * Math.atan2(u, w)) ? 0.72 : 0
    return mix(
      mix(mix(0x5472a8, 0xa3b7d3, 0.7 * cloud + 0.25 * own), 0x24376f, flower),
      0xc6cdd4,
      Math.max(Math.abs(u), Math.abs(w)) > 0.44 ? 0.35 : 0,
    )
  })
  const parts = [out, slab(0, -0.32, -0.002, long, 0.32 + top - 0.004, 0.004, 0xd8d4c8)]
  // A narrow border of white stone outside, level with the floor.
  parts.push(slab(shift, -0.02, -0.05, white, 0.028, 0.1, 0xe9e5db))
  if (ends)
    for (const e of both)
      parts.push(slab(e * (long / 2 + 0.002), -0.32, rim / 2, 0.004, 0.33 + top - 0.02, rim, 0x4f6da6))
  const all = fuse(...parts)
  all.name = 'glazed-pool rim'
  return all
}
function pool(u: number, v: number) {
  const { walk: near, path, plot, up, water } = pools,
    out = pools.out(u),
    side = u > 0 ? 'east' : 'west'
  const along = (
    key: string,
    long: number,
    make: () => T.BufferGeometry,
    a: number,
    b: number,
    bearing: number,
  ) =>
    relief('sevres-rim ' + key + long.toFixed(2), make, u * a, floor, v * b, 1, 1, 1, 0xffffff, bearing)
  // Round the plot with the cone, where the pool turns its corner.
  const leg = plot - near
  along('plot', leg, () => kerb(leg, leg - 0.1, -0.05 * u * v), plot, near + leg / 2, u > 0 ? -90 : 90)
  const arm = plot + rim - path
  along('corner', arm, () => kerb(arm, arm - rim, 0, true), path + arm / 2, plot, v > 0 ? 0 : 180)
  // The far sides, toward the hall and toward the piers.
  along('out', up - near, () => kerb(up - near), out, (near + up) / 2, u > 0 ? 90 : -90)
  const long = out - rim - path
  along('up', long, () => kerb(long), path + long / 2, up, v > 0 ? 180 : 0)
  relief(
    'sevres-pool ' + side + v,
    () => {
      const sheets = [
        [plot + rim - 0.01, out - rim + 0.01, near - 0.01, up - rim + 0.01],
        [path - 0.01, plot + rim - 0.01, plot + rim - 0.01, up - rim + 0.01],
      ].map(([x0, x1, z0, z1]) =>
        new T.PlaneGeometry(x1 - x0, z1 - z0)
          .rotateX(-Math.PI / 2)
          .translate((x0 + x1) / 2, 0, (z0 + z1) / 2),
      )
      const g = fuse(...sheets.map((q) => painted(q, 0x1a211b)))
      g.name = 'glazed-water of Sèvres'
      return mirrored(g, u, v)
    },
    0,
    water,
    0,
    1,
    1,
    1,
    0xffffff,
    0,
  )
}
// A shape for the other side, with its faces turned back out.
function mirrored(g: T.BufferGeometry, u: number, v: number) {
  if (u * v < 0) {
    const at = g.index!.array
    for (let i = 0; i < at.length; i += 3) [at[i], at[i + 1]] = [at[i + 1], at[i]]
  }
  const p = g.attributes.position,
    n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) * u, p.getY(i), p.getZ(i) * v)
    n.setXYZ(i, n.getX(i) * u, n.getY(i), n.getZ(i) * v)
  }
  return g
}

// Clay pot, 55 cm across, with waves pressed round it, and clipped box.
function pot() {
  const waves = (a: number, y: number) => {
    const s = (a / Math.PI) * 14
    const q =
      Math.sin(s * Math.PI + 1.1 * Math.sin(y * 62)) * Math.sin(y * 88 + 0.8 * Math.sin(s * Math.PI * 2))
    return ease(0.07, 0.1, y) * ease(0.29, 0.26, y) * ease(0.05, 0.5, q)
  }
  const line = (y: number) => 0.252 + 0.015 * ease(0, 0.3, y) - 0.014 * ease(0.03, 0, y)
  const clay = (x: number, y: number, z: number) =>
    mix(
      mix(0x857a6c, 0x5d564d, noise(x * 5 + 3, y * 7 + z * 4)),
      0xb3ab9d,
      0.35 * ease(0.6, 0.9, noise(x * 16, y * 13 + z * 11)),
    )
  const wall = sheet(
    168,
    44,
    (u, v) => {
      const a = u * 2 * Math.PI,
        y = v * 0.315,
        r = line(y) + 0.006 * waves(a, y) + (Math.abs(y - 0.055) < 0.005 ? -0.004 : 0)
      return [r * Math.sin(a), y, r * Math.cos(a)]
    },
    clay,
  )
  return fuse(
    wall,
    turned(
      [
        [0.267, 0.313],
        [0.29, 0.32],
        [0.294, 0.338],
        [0.286, 0.354],
        [0.262, 0.356],
        [0.25, 0.345],
        [0.245, 0.3],
      ],
      48,
      clay,
    ),
    turned(
      [
        [0.247, 0.302],
        [0, 0.31],
      ],
      24,
      (x, _y, z) => mix(0x3a3026, 0x584a3a, noise(x * 30, z * 30)),
    ),
  )
}
function potted(x: number, y: number, z: number) {
  const turn = (Math.round(x * 31 + z * 57) * 47) % 360,
    k = 1 + 0.05 * Math.sin(x * 9 + z * 5)
  relief('sevres-pot', pot, x, y, z, 0.79, 0.92, 0.79, 0xffffff, turn)
  shorn(
    x,
    y + 0.28,
    z,
    [
      [0.2, 0.02],
      [0.29, 0.13],
      [0.325, 0.27],
      [0.305, 0.43],
      [0.24, 0.57],
      [0.14, 0.67],
      [0, 0.71],
    ].map(([r, h]): P2 => [r * k, h * k]),
    0.6,
  )
}

// The fountain is a cross of four walls that go down in rounded steps. White
// tiles with thin drawn lines on the sides, sea-green glaze over the top, for
// water that runs from the box in the middle. The spout shows in the plate.
const half = 0.14
const steps: P2[] = [
  [0.74, 1.05],
  [1.02, 0.9],
  [1.29, 0.76],
  [1.54, 0.63],
  [1.8, 0.49],
  [fountain.arm, 0.36],
]
function outline() {
  const line: P2[] = [[0, steps[0][1]]]
  steps.forEach(([x, y], i) => {
    const next = steps[i + 1]
    if (!next) return void line.push([x, y])
    // A round nose, then a small hollow where it meets the next step.
    const r = y - next[1] - 0.025
    for (let k = 0; k <= 7; k++) {
      const a = (k / 7) * (Math.PI / 2)
      line.push([x - r + r * Math.sin(a), y - r + r * Math.cos(a)])
    }
    for (let k = 1; k <= 3; k++) {
      const a = (k / 3) * (Math.PI / 2)
      line.push([x + 0.025 * (1 - Math.cos(a)), y - r - 0.025 * Math.sin(a)])
    }
  })
  return line
}
function arm() {
  const line = outline()
  const over = (x: number) => {
    for (let i = 1; i < line.length; i++)
      if (x <= line[i][0]) {
        const [a, b] = [line[i - 1], line[i]]
        return a[1] + ((b[1] - a[1]) * (x - a[0])) / Math.max(1e-6, b[0] - a[0])
      }
    return line.at(-1)![1]
  }
  const paint = (x: number, y: number) =>
    mix(0xf0ece2, 0xd2ccbd, 0.5 * noise(x * 2.4, y * 3) + 0.4 * ease(0.2, 0, y) * noise(x * 6, y * 4))
  // Thin lines on the tiles: long curls, a ring near the foot, and the joints.
  const lines: { at: (t: number) => P2; w: number; n: number; tone: number }[] = []
  const curl = (cx: number, cy: number, r: number, from: number, to: number, w = 0.006) =>
    lines.push({
      at: (t) => {
        const a = from + (to - from) * t,
          q = r * (1 - 0.12 * t)
        return [cx + q * Math.cos(a), cy + q * Math.sin(a)]
      },
      w,
      n: 40,
      tone: 0x7f857c,
    })
  curl(1.5, 0.17, 0.1, 0, 6.6)
  curl(0.72, 0.1, 0.66, 0.25, 2)
  curl(0.72, 0.08, 0.72, 0.5, 1.6, 0.005)
  curl(0.35, 1.02, 0.55, -1.7, -0.2)
  curl(1.08, 0.66, 0.3, 2.3, 4.4)
  curl(0.34, 0.3, 0.2, -2.2, 2.4)
  curl(0.55, 0.32, 0.12, 0.5, 5)
  for (let y = 0.24; y < 1.05; y += 0.24)
    lines.push({ at: (t) => [t * fountain.arm, y], w: 0.003, n: 60, tone: 0xb3afa3 })
  for (let x = 0.3; x < fountain.arm; x += 0.3)
    lines.push({ at: (t) => [x, t * 1.06], w: 0.003, n: 30, tone: 0xb3afa3 })
  const parts: T.BufferGeometry[] = []
  for (const s of both)
    parts.push(
      sheet(
        44,
        10,
        (u, v) => {
          const x = (s > 0 ? u : 1 - u) * fountain.arm
          return [x, over(x) * v, s * half]
        },
        paint,
      ),
    )
  for (const s of both)
    for (const { at, w, n, tone } of lines)
      for (let i = 0; i < n; i++) {
        const [x, y] = at(i / n),
          [X, Y] = at((i + 1) / n)
        if (Math.max(y - over(x), Y - over(X)) > -0.03 || Math.min(x, X) < half) continue
        const l = Math.hypot(X - x, Y - y) || 1,
          a = (-(Y - y) / l) * w * 0.5,
          b = ((X - x) / l) * w * 0.5
        parts.push(
          sheet(
            1,
            1,
            (u, v) => [
              x + (X - x) * u + a * (2 * v - 1),
              y + (Y - y) * u + b * (2 * v - 1),
              s * (half + 0.0012),
            ],
            tone,
            s < 0,
          ),
        )
      }
  // Bowed white end with a dark foot stone.
  parts.push(
    sheet(
      10,
      2,
      (u, v) => [fountain.arm + 0.03 * Math.cos((u - 0.5) * Math.PI), 0.35 * v, (0.5 - u) * 2 * half],
      0xf2eee5,
    ),
    slab(fountain.arm + 0.04, 0, 0, 0.12, 0.07, 0.34, 0x8b8c84),
  )
  const glaze = (x: number, y: number, z: number) =>
    mix(
      mix(0xb9c9bb, 0x7e9a8b, ease(0.25, 0.9, noise(z * 26, x * 3 + y * 3))),
      0xe3e6da,
      0.55 * ease(0.55, 0.9, noise(x * 8 + 5, z * 9 + y * 6)),
    )
  const path: P2[] = [...line, [fountain.arm + 0.05, 0.36], [fountain.arm + 0.055, 0.325]]
  const wide = half + 0.028
  parts.push(
    sheet(
      8,
      path.length - 1,
      (u, v) => {
        const [x, y] = path[Math.round(v * (path.length - 1))],
          z = (0.5 - u) * 2 * wide
        // The channel is a little hollow between raised borders.
        return [x, y + 0.03 - 0.014 * ease(1, 0.55, Math.abs(z) / wide), z]
      },
      glaze,
      true,
    ),
  )
  for (const s of both)
    parts.push(
      sheet(
        path.length - 1,
        1,
        (u, v) => {
          const [x, y] = path[Math.round(u * (path.length - 1))]
          return [x, y + 0.03 - 0.045 * (1 - v), s * wide]
        },
        0x9db0a2,
        s < 0,
      ),
      // The coping casts a thin line on the tiles, so its underside is closed.
      sheet(
        path.length - 1,
        1,
        (u, v) => {
          const [x, y] = path[Math.round(u * (path.length - 1))]
          return [x, y - 0.015, s * (half + (wide - half) * v)]
        },
        0x7f8f84,
        s > 0,
      ),
    )
  const g = fuse(...parts)
  g.name = 'glazed-fountain arm'
  return g
}
// The long planter over the crossing. It stands across the corners between the
// arms, on a white pier, and swells out like a boat.
function trough() {
  const line: P2[] = [
    [0.27, 0],
    [0.27, 0.92],
    [0.2, 0.92],
    [0.25, 0.94],
    [0.4, 1.02],
    [0.49, 1.14],
    [0.52, 1.28],
    [0.52, 1.3],
    [0.545, 1.31],
    [0.545, 1.36],
    [0.5, 1.36],
    [0.49, 1.32],
  ]
  const tone = (x: number, y: number, z: number) =>
    y < 0.921
      ? mix(0xf0ece2, 0xcfc8b9, 0.6 * noise(x * 3 + z * 2, y * 3))
      : mix(0x9fb7ac, 0x5f8178, ease(0.2, 0.85, noise(x * 9 + z * 7, y * 8)))
  const parts: T.BufferGeometry[] = [slab(0, 1.3, 0, 0.98, 0.02, 0.98, 0x3d3328)]
  for (let k = 0; k < 4; k++) {
    const side: T.BufferGeometry[] = []
    for (let i = 1; i < line.length; i++) {
      const [[r, y], [R, Y]] = [line[i - 1], line[i]]
      side.push(
        sheet(
          16,
          i === 1 ? 6 : 2,
          (u, v) => {
            const q = r + (R - r) * v
            return [(u - 0.5) * 2 * q, y + (Y - y) * v, q]
          },
          tone,
        ),
      )
    }
    // Round mouth of the spout, over the bed.
    side.push(
      painted(new T.TorusGeometry(0.04, 0.014, 8, 20).rotateX(0.75).translate(0, 1.02, 0.42), 0xc9d2c4),
      painted(new T.CircleGeometry(0.038, 16).rotateX(0.75).translate(0, 1.02, 0.418), 0x20241f),
    )
    parts.push(fuse(...side).rotateY((k * Math.PI) / 2))
  }
  const g = fuse(...parts)
  g.name = 'glazed-fountain box'
  return g
}
function water() {
  group(0, floor, 0, 0, () => {
    for (const a of [0, 90, 180, 270]) relief('sevres-fountain arm', arm, 0, 0, 0, 1, 1, 1, 0xffffff, a)
    relief('sevres-fountain box', trough, 0, 0, 0, 1, 1, 1, 0xffffff, 45)
    pelargoniumTub(0, 0, 0.5, { y: 1.31, rim: 1.36, colours: [0xa8402c, 0x9a3626, 0xb8533a] })
    // Round bed with a kerb of green-grey stoneware.
    relief(
      'sevres-bed',
      () =>
        fuse(
          turned(
            [
              [fountain.bed + 0.005, 0],
              [fountain.bed, 0.055],
              [fountain.bed - 0.01, 0.065],
              [fountain.bed - 0.09, 0.065],
              [fountain.bed - 0.1, 0.05],
              [fountain.bed - 0.1, 0.02],
            ],
            72,
            (px, y, pz) => mix(0xa9b3a7, 0xcfd2c6, noise(Math.atan2(px, pz) * 9, y * 30)),
          ),
          turned(
            [
              [fountain.bed - 0.1, 0.03],
              [0, 0.05],
            ],
            48,
            (px, _y, pz) => mix(0x3b3026, 0x5a4a39, noise(px * 9, pz * 9)),
          ),
        ),
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
    )
    const roll = dice(91),
      leaves: Seedling[] = []
    for (let i = 0; i < 330; i++) {
      const r = (fountain.bed - 0.16) * Math.sqrt((i + 0.5) / 330),
        a = i * 2.39996 + 0.5 * roll()
      const px = r * Math.sin(a),
        pz = r * Math.cos(a)
      if (Math.min(Math.abs(px), Math.abs(pz)) < half + 0.09) continue
      leaves.push({
        x: px,
        y: 0.04,
        z: pz,
        size: 0.85 + 0.35 * roll(),
        height: 0.75 + 0.45 * roll(),
        turn: roll() * 6.3,
        tilt: new T.Vector3(
          0.3 * (roll() - 0.5) + 0.14 * Math.sin(a) * (r / fountain.bed) ** 4,
          1,
          0.3 * (roll() - 0.5) + 0.14 * Math.cos(a) * (r / fountain.bed) ** 4,
        ).normalize(),
      })
    }
    grow('claret', leaves)
  })
}

// Low white seat on the edge of a pool, hollowed along its top, between two
// blocks that go up in steps. A small head stood on each block.
const seatLong = 1.9
function seat() {
  const tone = (x: number, y: number, z: number) =>
    mix(0xf0ebe0, 0xc4bcac, 0.45 * noise(x * 3 + 2, z * 3 + y * 5))
  const parts: T.BufferGeometry[] = []
  for (const e of both)
    for (let k = 0; k < 4; k++)
      parts.push(
        slab(
          0,
          k ? 0.2 + 0.07 * k : 0,
          (e * (seatLong - 0.44)) / 2,
          0.56 - 0.1 * k,
          k ? 0.07 : 0.27,
          0.44 - 0.07 * k,
          tone,
        ),
      )
  parts.push(
    sheet(
      40,
      16,
      (u, v) => {
        const z = (u - 0.5) * (seatLong - 0.8),
          a = (v - 0.5) * Math.PI
        const h = 0.17 + 0.1 * (2 * u - 1) ** 2
        return [0.25 * Math.sin(a), h * Math.max(0, Math.cos(a)) ** 0.35, z]
      },
      tone,
    ),
  )
  return fuse(...parts)
}
function planter(x: number, z: number) {
  const green = 0x35443a
  box(x, floor + 0.05, z, 1.24, 0.47, 0.44, green)
  box(x, floor + 0.5, z, 1.28, 0.04, 0.48, green)
  for (const u of both)
    for (const v of both) box(x + u * 0.55, floor, z + v * 0.17, 0.07, 0.06, 0.07, green)
  blooms(
    x,
    floor + 0.5,
    z,
    1.14,
    0.4,
    0.36,
    x > 0 ? [0xe9e4d8, 0xd98f7d, 0xe9e4d8] : [0xb5402e, 0xe9e4d8, 0xe9e4d8],
    true,
  )
}

export function sevresGarden() {
  ground()
  relief('sevres-tiles', tiles, 0, floor, 0, 1, 1, 1, 0xffffff)
  group(middle.x, 0, middle.z, 0, () => {
    const plain = (key: string, w: number, h: number, d: number, x: number, y: number, z: number) =>
      relief(
        key,
        () =>
          slab(0, 0, 0, w, h, d, (a, b, c) => mix(0xe9e4d8, 0xc0b9aa, 0.4 * noise(a * 3 + c, b * 7))),
        x,
        y,
        z,
        1,
        1,
        1,
        0xffffff,
      )
    const deep = pools.water - 0.1,
      tall = floor + walk.h - deep,
      stand = floor + walk.h
    for (const u of both)
      for (const v of both) {
        pool(u, v)
        const out = pools.out(u) + 0.15,
          z = (v * (walk.inner + pools.walk)) / 2
        // The walks lie between raised edges: clipped box in pots beside those to
        // the halls, a low seat over the water beside those to the piers.
        plain(
          'sevres-edge' + u,
          out - walk.from,
          tall,
          pools.walk - walk.inner,
          (u * (out + walk.from)) / 2,
          deep,
          z,
        )
        for (let i = 0; i < 5; i++) potted(u * (5.87 + (i * (out - 6.25)) / 4), stand, z)
        const wide = 0.65,
          end = pools.up + 0.15,
          from = pools.plot - 0.05
        const x = u * (pools.path - wide / 2)
        plain('sevres-edge', wide, tall, end - from, x, deep, (v * (end + from)) / 2)
        relief('sevres-seat', seat, x, stand, v * (from + 0.04 + seatLong / 2), 1, 1, 1, 0xffffff)
        // Bases of the reclining figures.
        relief(
          'sevres-base',
          () => slab(0, 0, 0, 1.03, 0.15, 0.63, white),
          u * 4.98,
          stand,
          z,
          1,
          1,
          1,
          0xffffff,
        )
        // A blunt cone of box in a corner of grass.
        const { x: cx, z: cz, r } = cones,
          h = 1.63
        shorn(
          u * cx,
          floor,
          v * cz,
          [
            [0.9 * r, 0.03],
            [r, 0.16 * h],
            [0.83 * r, 0.42 * h],
            [0.56 * r, 0.76 * h],
            [0.42 * r, 0.93 * h],
            [0.3 * r, 0.985 * h],
            [0, h],
          ],
          0.9,
        )
        const q = pools.plot - 0.1
        const line: P2[] = (
          [
            [q, q],
            [q, 3],
            [4.3, 3.2],
            [3.2, 4.3],
            [2.95, q],
          ] as P2[]
        ).map(([a, b]) => [u * Math.max(a, pools.path), v * b])
        grassPlot('sevres-corner' + u + v, line, () => floor + 0.012, { tile: 0.3 })
      }
    water()
  })
  for (const s of both) {
    for (const u of both) planter(u * 2.07, s * (piers.z - 0.12))
    piers.x.slice(1).forEach((x, i) => {
      const from = piers.x[i]
      // Clipped evergreen in every opening but the middle three.
      if (Math.abs(from + x) / 2 > 3)
        hedge((from + x) / 2, floor, s * (piers.z - 0.5), x - from, 0.66, 0.5)
    })
  }
}
