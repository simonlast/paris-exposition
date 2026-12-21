// Garden by Vacherot and Riousse between Mulhouse and the Collectionneur. A45514
// and A47055S independently give a plan symmetric about x −23.15 and z 337.56.
// The real lawns lay a step below the pergola floor. Here the ground is level, so
// the pergola floor rises gently to 0.28 m and the steps come down to the lawns.
import * as T from 'three'
import { leaves } from './leaves.ts'
import { backedPane, box, drum, group, relief } from '../kit.ts'
import {
  ball,
  blend,
  block,
  dice,
  fuse,
  limb,
  model,
  painted,
  planting,
  sheet,
  slab,
  turned,
  vase,
  without,
  type V3,
} from '../southKit.ts'

const cx = -23.15,
  cz = 337.56,
  timber = 0x5e3a2c,
  granite = 0xb9b2a2,
  concrete = 0xd5cfbf,
  rose = [0xe9dfd0, 0xd67a83, 0xc94f55]

const speck = (seed: number, tone = granite) => {
  const roll = dice(seed)
  const base = new T.Color(tone),
    c = new T.Color()
  return () =>
    c
      .copy(base)
      .multiplyScalar(0.88 + 0.24 * roll())
      .getHex()
}
// Mosaic post, 2.6 m tall including the three-row chequer cap.
function post() {
  const parts: T.BufferGeometry[] = []
  const tone = speck(3)
  const half = (y: number) => 0.262 - 0.045 * (y / 2.6)
  for (let k = 0; k < 4; k++) {
    const turn = (g: T.BufferGeometry) => {
      const p = g.attributes.position,
        c = Math.cos((k * Math.PI) / 2),
        s = Math.sin((k * Math.PI) / 2)
      for (let i = 0; i < p.count; i++)
        p.setXYZ(i, p.getX(i) * c + p.getZ(i) * s, p.getY(i), p.getZ(i) * c - p.getX(i) * s)
      g.deleteAttribute('normal')
      g.computeVertexNormals()
      parts.push(painted(g))
    }
    turn(
      sheet(
        12,
        60,
        (u, v) => [
          (2 * u - 1) * half(v * 2.32),
          v * 2.32,
          half(v * 2.32) + 0.002 * Math.sin(97 * u + 311 * v),
        ],
        tone,
      ),
    )
    // Hand-set tesserae, slightly irregular in tone.
    const r = dice(k + 9)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const w = 0.44 / 4,
          x = -0.22 + (i + 0.5) * w
        const dark = (i + j) % 2
        const c = new T.Color(dark ? 0x2c3338 : 0xe9e5d6).multiplyScalar(0.85 + 0.3 * r()).getHex()
        turn(slab(x, 2.32 + j * 0.114, 0.214, w - 0.007, 0.107, 0.022, c))
      }
  }
  parts.push(slab(0, 2.3, 0, 0.43, 0.26, 0.43, 0xa49f92), slab(0, 2.55, 0, 0.46, 0.05, 0.46, 0xc4bdad))
  return fuse(...parts)
}
// Nine cross timbers with a stepped joint at each tip rest on two long beams.
function frame() {
  const parts: T.BufferGeometry[] = []
  const wood = (r: number) =>
    new T.Color(timber).multiplyScalar(0.86 + 0.28 * ((((r * 0.618) % 1) + 1) % 1)).getHex()
  for (const x of [-0.57, 0.57]) {
    for (const z of [-1.7, 1.7]) {
      parts.push(slab(x, 2.6, z, 0.37, 0.12, 0.37, wood(x)), slab(x, 2.72, z, 0.33, 0.07, 0.33, wood(z)))
      parts.push(slab(x, 2.78, z, 0.26, 0.22, 0.26, wood(x + z)))
    }
    // Long beam with splayed undersides at the ends.
    const s = new T.Shape()
    s.moveTo(-2.42, 3.3)
      .lineTo(-2.42, 3.16)
      .lineTo(-2.18, 2.98)
      .lineTo(2.18, 2.98)
      .lineTo(2.42, 3.16)
      .lineTo(2.42, 3.3)
      .lineTo(-2.42, 3.3)
    const g = new T.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false })
    g.rotateY(-Math.PI / 2).translate(x + 0.11, 0, 0)
    g.deleteAttribute('uv')
    parts.push(painted(g, wood(x * 3)))
  }
  for (let i = 0; i < 9; i++) {
    const z = -1.94 + (i * 4.24) / 8 - 0.18
    parts.push(slab(0, 3.28, z, 1.62, 0.17, 0.155, wood(i)))
    for (const s of [-1, 1]) {
      parts.push(slab(s * 0.87, 3.28, z, 0.18, 0.25, 0.155, wood(i + 0.3)))
      // The scarf shows as a thin dark stepped line.
      for (const q of [-1, 1]) {
        parts.push(slab(s * 0.8, 3.4, z + q * 0.078, 0.006, 0.13, 0.004, 0x1f1512))
        parts.push(slab(s * 0.85, 3.4, z + q * 0.078, 0.1, 0.006, 0.004, 0x1f1512))
      }
    }
  }
  return fuse(...parts)
}
function climber() {
  const roll = dice(61)
  const parts: T.BufferGeometry[] = []
  const stems: V3[] = []
  // Twining stems with leaves close to the post.
  for (let n = 0; n < 5; n++) {
    let a = roll() * 6.28,
      y = 0,
      last: V3 | undefined
    while (y < 2.2 + roll()) {
      const r = 0.27 + 0.02 * roll(),
        q: V3 = [Math.sin(a) * r * 1.12, y, Math.cos(a) * r * 1.12]
      if (last) {
        const d = new T.Vector3(q[0] - last[0], q[1] - last[1], q[2] - last[2]),
          l = d.length()
        const g = new T.CylinderGeometry(0.006, 0.008, l, 4, 1, true)
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))
        g.translate((q[0] + last[0]) / 2, (q[1] + last[1]) / 2, (q[2] + last[2]) / 2)
        parts.push(painted(g, 0x5b4a34))
      }
      last = q
      stems.push(q)
      a += (roll() - 0.45) * 0.55
      y += 0.16
    }
  }
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    index: number[] = [],
    tone = new T.Color()
  for (let i = 0; i < 1500; i++) {
    const stem = stems[Math.floor(roll() * stems.length)],
      y = stem[1] + (roll() - 0.4) * 0.3,
      a = Math.atan2(stem[0], stem[2]) + (roll() + roll() - 1) * 0.75,
      r = 0.27 + 0.13 * roll() * roll()
    const o = new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r),
      out = new T.Vector3(Math.sin(a), 0.4, Math.cos(a)).normalize()
    const u = new T.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).cross(out).normalize(),
      v = new T.Vector3().crossVectors(out, u)
    const flower = y > 1.2 && roll() < 0.05,
      size = 0.017 + 0.016 * roll()
    tone.setHex(
      flower
        ? rose[Math.floor(roll() * 3)]
        : [0x55702f, 0x6b8440, 0x425a28, 0x7d8f4b][Math.floor(roll() * 4)],
    )
    const first = p.length / 3
    for (const [s, t] of [
      [0, -1],
      [0.7, 0],
      [0, 1],
      [-0.7, 0],
    ]) {
      const q = o
        .clone()
        .addScaledVector(u, s * size)
        .addScaledVector(v, t * size)
      p.push(q.x, q.y, q.z)
      n.push(out.x + u.x * s * 0.6, out.y, out.z + u.z * s * 0.6)
      c.push(tone.r * 255, tone.g * 255, tone.b * 255, 255)
    }
    for (const j of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) index.push(first + j)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
  g.setIndex(index)
  return fuse(...parts, painted(g))
}
const chequer = (
  parts: T.BufferGeometry[],
  a: [number, number],
  b: [number, number],
  y: number,
  h = 0.16,
) => {
  // Kerb with pairs of small dark and white tiles set into both faces.
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    turn = Math.atan2(b[0] - a[0], b[1] - a[1])
  const place = (g: T.BufferGeometry) => {
    g.deleteAttribute('normal')
    g.rotateY(turn).translate(a[0], y, a[1])
    g.computeVertexNormals()
    parts.push(painted(g))
  }
  place(slab(0, 0, l / 2, 0.17, h, l + 0.1, concrete))
  const n = Math.round(l / 0.09)
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1])
      place(
        slab(
          s * 0.084,
          h - 0.1,
          ((i + 0.5) * l) / n,
          0.012,
          0.065,
          l / n - 0.008,
          i % 2 ? 0x31383c : 0xeae6d8,
        ),
      )
}
// Steps, cheek walls and pot plinths, drawn for the east side of the garden.
function terrace() {
  const parts: T.BufferGeometry[] = []
  const stone = speck(21, 0xd8d0be)
  parts.push(
    sheet(8, 2, (u, v) => [-10.6 - 4.4 * u, 0.012 + 0.268 * u, cz - 1.7 + 3.4 * v], stone),
    slab(-15.95, 0, cz, 1.95, 0.28, 3.4, stone),
    slab(-17.1, 0, cz, 0.42, 0.19, 3.1, stone),
    slab(-17.95, 0, cz, 1.32, 0.1, 3.1, stone),
  )
  for (const s of [-1, 1]) {
    const z = cz + s * 1.74
    parts.push(slab(-17.3, 0, z, 1.1, 0.36, 0.34, speck(31 + s, concrete)))
    parts.push(slab(-18.15, 0, z, 0.62, 0.42, 0.56, speck(33 + s, concrete)))
    parts.push(slab(-15.95, 0, cz + s * 1.72, 0.7, 0.62, 0.2, speck(35 + s, concrete)))
    for (let i = 0; i < 6; i++)
      parts.push(
        slab(-16.2 + i * 0.1, 0.42, cz + s * 1.61, 0.055, 0.055, 0.03, i % 2 ? 0x31383c : 0xeae6d8),
      )
  }
  return fuse(...parts)
}
function potShape() {
  const body: [number, number][] = [
    [0.19, 0],
    [0.24, 0.06],
    [0.32, 0.26],
    [0.375, 0.44],
    [0.385, 0.45],
    [0.41, 0.46],
    [0.42, 0.54],
    [0.36, 0.55],
    [0.34, 0.46],
  ]
  const parts = [
    vase(body, 28, (x, y, z) => {
      const a = Math.atan2(x, z),
        leaf = Math.abs((((a * 12) / (Math.PI * 2) + 24) % 1) - 0.5)
      return y > 0.46 ? 0xb39a82 : leaf < (0.36 * (0.46 - y)) / 0.46 + 0.05 ? 0xcdb99f : 0xab8f77
    }),
  ]
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    parts.push(
      painted(
        new T.SphereGeometry(0.03, 6, 4)
          .scale(1, 1, 0.6)
          .rotateY(a)
          .translate(Math.sin(a) * 0.365, 0.36, Math.cos(a) * 0.365),
        0xc0a78f,
      ),
    )
  }
  parts.push(
    painted(new T.CircleGeometry(0.35, 16).rotateX(-Math.PI / 2).translate(0, 0.5, 0), 0x3a2d21),
  )
  return fuse(...parts)
}
// Upright slab with a chequered trough, mask and half bowl. Front +z.
function fountain() {
  const parts: T.BufferGeometry[] = []
  const tone = speck(51, 0xc9c1af)
  parts.push(slab(0, 0, -0.1, 1.42, 1.68, 0.22, tone))
  for (const s of [-1, 1])
    parts.push(
      slab(s * 0.63, 0, 0.02, 0.13, 1.76, 0.42, tone),
      slab(s * 0.82, 0, 0, 0.3, 0.46, 0.34, tone),
      slab(s * 1.05, 0, 0, 0.24, 0.24, 0.34, tone),
    )
  // Trough, seven sided, tapering to the mask.
  const trough = 9
  for (let i = 0; i < trough; i++) {
    const a = ((i + 0.5) / trough - 0.5) * Math.PI
    const x = Math.sin(a) * 0.54,
      z = Math.cos(a) * 0.34
    const g = slab(0, 1.4, 0, 0.21, 0.2, 0.06, 0xd6cfbf)
    g.deleteAttribute('normal')
    g.rotateY(Math.atan2(x / 0.54, z / 0.34)).translate(x, 0, z)
    g.computeVertexNormals()
    parts.push(painted(g))
    for (const j of [0, 1]) {
      const t = slab(
        (j - 0.5) * 0.09,
        1.42 + 0.085 * ((i + j) % 2),
        0.035,
        0.08,
        0.08,
        0.012,
        (i + j) % 2 ? 0xb9a24f : 0x757a72,
      )
      t.deleteAttribute('normal')
      t.rotateY(Math.atan2(x / 0.54, z / 0.34)).translate(x, 0, z)
      t.computeVertexNormals()
      parts.push(painted(t))
    }
  }
  parts.push(
    sheet(
      18,
      5,
      (u, v) => {
        const a = (u - 0.5) * Math.PI,
          r = 0.3 + 0.7 * Math.pow(v, 0.7)
        return [Math.sin(a) * 0.55 * r, 1.12 + 0.29 * v, Math.cos(a) * 0.35 * r]
      },
      tone,
    ),
  )
  parts.push(slab(0, 1.46, 0.08, 0.86, 0.1, 0.26, 0x32281d))
  // Mask with a tiled beard and spout.
  const mask = without(
    blend(
      0.05,
      ball([0, 1.1, 0.1], 0.13, [0.85, 1.1, 0.75]),
      limb([0, 1.14, 0.18], [0, 1.05, 0.21], 0.018, 0.028),
      limb([-0.09, 1.16, 0.17], [-0.02, 1.15, 0.2], 0.02),
      limb([0.09, 1.16, 0.17], [0.02, 1.15, 0.2], 0.02),
      limb([-0.05, 1.0, 0.18], [0.05, 1.0, 0.18], 0.022),
    ),
    block([0, 1.02, 0.22], [0.03, 0.01, 0.04]),
  )
  parts.push(model(mask, [-0.16, 0.92, 0], [0.16, 1.28, 0.26], 26, 0xb9b1a0))
  parts.push(slab(0, 0.82, 0.05, 0.26, 0.2, 0.09, 0xcac3b3))
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++)
      parts.push(
        slab(
          -0.1 + i * 0.05,
          0.83 + j * 0.047,
          0.098,
          0.036,
          0.034,
          0.014,
          (i + j) % 2 ? 0x8f9187 : 0xdcd7c9,
        ),
      )
  // Half bowl.
  const bowl = (r: number, y: number, c: number, back: boolean) =>
    sheet(
      24,
      8,
      (u, v) => {
        const a = (u - 0.5) * Math.PI,
          t = (v * Math.PI) / 2
        return [
          Math.sin(a) * r * Math.sin(t) * 1.25,
          y - 0.32 * Math.cos(t) * (r / 0.42),
          Math.cos(a) * r * Math.sin(t),
        ]
      },
      c,
      back,
    )
  parts.push(bowl(0.42, 0.56, 0xb5ae9e, false), bowl(0.37, 0.57, 0x5d6460, true))
  parts.push(
    sheet(
      24,
      1,
      (u, v) => {
        const a = (u - 0.5) * Math.PI,
          r = 0.42 - 0.06 * v
        return [Math.sin(a) * r * 1.25, 0.565, Math.cos(a) * r]
      },
      0xd6cfbf,
    ),
  )
  for (const a of [-0.8, 0, 0.8])
    parts.push(slab(Math.sin(a) * 0.53, 0.52, Math.cos(a) * 0.44, 0.06, 0.05, 0.08, 0xc9b98d))
  return fuse(...parts)
}
// Rill and keyhole basin, running +z from the wall fountain.
function basin() {
  const parts: T.BufferGeometry[] = []
  const rim = (at: (t: number) => [number, number], n: number, tiles: boolean) => {
    for (let i = 0; i < n; i++) {
      const a = at(i / n),
        b = at((i + 1) / n)
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      const g = slab(0, 0, 0, 0.12, 0.14, l + 0.03, i % 3 ? concrete : 0xc9c2b2)
      const t = slab(0, 0.045, 0, 0.13, 0.06, l * 0.62, i % 2 ? 0x31383c : 0xeae6d8)
      for (const q of tiles ? [g, t] : [g]) {
        q.deleteAttribute('normal')
        q.rotateY(Math.atan2(b[0] - a[0], b[1] - a[1])).translate(
          (a[0] + b[0]) / 2,
          0,
          (a[1] + b[1]) / 2,
        )
        q.computeVertexNormals()
        parts.push(painted(q))
      }
    }
  }
  rim((t) => [-0.95 * Math.cos(Math.PI * t), 0.2 + 0.72 * Math.sin(Math.PI * t)], 26, true)
  for (const s of [-1, 1]) rim((t) => [s * 0.15, 0.92 + 1.08 * t], 8, false)
  const a0 = 0.2
  rim(
    (t) => {
      const a = Math.PI + a0 + t * (Math.PI * 2 - 2 * a0)
      return [Math.sin(a) * 0.58, 2.55 + Math.cos(a) * 0.58]
    },
    30,
    false,
  )
  parts.push(painted(new T.CylinderGeometry(0.2, 0.26, 0.2, 9).translate(0.24, 0.1, 1.95), 0x9b9484))
  return fuse(...parts)
}
const water = (kind: string, shape: () => T.BufferGeometry, x: number, z: number, bearing: number) =>
  relief(
    'vacherot-water-' + kind,
    () => {
      const g = painted(shape(), 0x3d4b43)
      g.name = 'glazed-water-' + kind
      return g
    },
    x,
    0.075,
    z,
    1,
    1,
    1,
    0xffffff,
    bearing,
  )

// Three shafts, a stepped octagon, a globe and a small figure.
function centrepiece() {
  const parts: T.BufferGeometry[] = []
  const tone = speck(71, 0xe2dccd)
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3
    parts.push(
      painted(
        new T.CylinderGeometry(0.115, 0.125, 1.5, 14).translate(
          Math.sin(a) * 0.17,
          0.75,
          Math.cos(a) * 0.17,
        ),
        tone,
      ),
    )
  }
  for (const [r, y, h] of [
    [0.34, 1.46, 0.07],
    [0.78, 1.53, 0.1],
    [0.62, 1.63, 0.08],
    [0.42, 1.71, 0.07],
  ])
    parts.push(
      painted(
        new T.CylinderGeometry(r, r * 0.97, h, 8).rotateY(Math.PI / 8).translate(0, y + h / 2, 0),
        tone,
      ),
    )
  parts.push(painted(new T.SphereGeometry(0.17, 20, 14).translate(0, 1.95, 0), 0xe9e4d8))
  parts.push(slab(0, 0, 0, 0.75, 0.12, 0.75, tone))
  return fuse(...parts)
}

function pergola(x: number, side: number) {
  group(x, 0, cz, side < 0 ? 180 : 0, () => {
    for (const u of [-0.57, 0.57])
      for (const v of [-1.69, 1.69]) {
        relief('vacherot-post', post, u, 0.26, v, 1, 1, 1, 0xffffff)
        relief(
          'vacherot-climber',
          climber,
          u,
          0.26,
          v,
          1,
          1,
          1,
          0xffffff,
          (u > 0 ? 50 : 190) + (v > 0 ? 95 : 0),
        )
      }
    relief('vacherot-frame', frame, 0, 0.17, 0, 1, 1, 1, 0xffffff)
    for (const [u, v, s] of [
      [0.57, -1.75, 1],
      [0.6, -1.1, 0.8],
      [0.6, 1.4, 1.05],
      [0.57, 0.5, 0.7],
      [-0.57, -1.4, 1],
      [-0.6, 0.3, 0.75],
      [-0.57, 1.6, 0.95],
    ])
      leaves('trail', u, 3.5, v, s, 90 + v * 9)
    for (const [u, v] of [
      [0.2, -1.66],
      [-0.3, 1.86],
      [0.1, -0.6],
      [-0.4, 0.45],
      [0.3, 0.98],
    ])
      leaves('trail', u, 3.62, v, 0.8, v * 20)
  })
}
function pot(x: number, y: number, z: number, plant: string, scale = 0.86) {
  relief('vacherot-pot', potShape, x, y, z, scale, scale, scale, 0xffffff)
  leaves(plant, x, y + 0.46 * scale, z, Math.min(scale, 1.1), x * 90)
}

// Covered gallery behind the garden, with an open centre bay.
function gallery() {
  const x = -33.2
  const marble = 0xd5d3ca
  for (const s of [-1, 1]) {
    const from = 2.9,
      to = 11.4,
      mid = cz + (s * (from + to)) / 2,
      run = to - from
    box(x - 2.6, 0, mid, 0.2, 3.6, run, 0x9a6f50)
    box(x - 1.2, 3.35, mid, 3, 0.12, run, 0xd9d4c5)
    box(x - 0.2, 4.02, mid, 0.3, 0.62, run, 0xe6e0d1)
    for (let z = from + 0.4; z < to; z += 1.18) {
      box(x + 0.02, 3.94, cz + s * z, 0.3, 0.1, 0.32, 0xece7da)
      leaves('trail', x - 0.1, 4.63, cz + s * z, 1.2, 90)
    }
    // Red tile eave with rolled edges over a pierced iron frieze.
    for (let z = from; z < to; z += 0.2)
      box(x + 0.32, 3.62, cz + s * z, 0.85, 0.05, 0.13, 0x9b4632, 0, 0, -0.28)
    box(x + 0.3, 3.56, mid, 0.85, 0.05, run, 0x6d2d21, 0, 0, -0.28)
    for (const y of [3.18, 3.36]) box(x + 0.06, y, mid, 0.05, 0.03, run, 0x23282b)
    for (let z = from; z < to; z += 0.21) {
      box(x + 0.06, 3.19, cz + s * z, 0.03, 0.22, 0.03, 0x23282b, 0, 0.6)
      box(x + 0.06, 3.19, cz + s * z, 0.03, 0.22, 0.03, 0x23282b, 0, -0.6)
    }
    for (const z of [from + 0.2, from + 2.95, from + 5.7, to - 0.2]) {
      box(x, 0, cz + s * z, 0.26, 3.2, 0.26, marble)
      for (const y of [0.55, 1.75, 2.45]) box(x, y, cz + s * z, 0.27, 0.03, 0.27, 0x30383b)
      box(x, 3.1, cz + s * z, 0.34, 0.09, 0.34, 0xe8e4d8)
    }
    for (const z of [from + 1.6, from + 4.3, from + 7]) {
      backedPane(x - 2.47, 0.3, cz + s * z, 0.05, 2.1, 1.7, 0x42505a)
      box(x - 2.46, 2.45, cz + s * z, 0.06, 0.5, 1.9, 0xbdb7a4)
      for (let i = -2; i <= 2; i++) box(x - 2.42, 0.3, cz + s * z + i * 0.42, 0.05, 2.65, 0.04, 0x2a3134)
    }
  }
}

// Lawn outline on the east side, as x and distance from the axis. The kerb
// follows the round path about the centre basin.
const edge: [number, number][] = [
  [-18.5, 1.62],
  [-19.95, 1.7],
  [-20.65, 2.25],
  [-20.5, 2.42],
  [-21.4, 3.2],
  [-22.1, 3.95],
  [-22.1, 7.1],
]
function lawn(s: number) {
  const parts: T.BufferGeometry[] = []
  for (let i = 1; i < edge.length; i++)
    chequer(parts, [edge[i - 1][0], s * edge[i - 1][1]], [edge[i][0], s * edge[i][1]], 0)
  const shape = new T.Shape(outline.map(([x, v]) => new T.Vector2(x, v)))
  const base = new T.ShapeGeometry(shape).rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2)
  if (s > 0) base.index!.array.reverse()
  const flat = base.toNonIndexed()
  flat.deleteAttribute('uv')
  flat.deleteAttribute('normal')
  flat.computeVertexNormals()
  parts.push(painted(flat.translate(0, 0.03, 0), 0x7f865a))
  return fuse(...parts)
}
// Turf comes in half-metre patches, instanced inside the outline.
const outline: [number, number][] = [[-15.7, 1.9], ...edge, [-15.7, 7.1]]
function inside(x: number, v: number) {
  let hit = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [X, V] = outline[i],
      [x1, v1] = outline[j]
    if (V > v !== v1 > v && x < ((x1 - X) * (v - V)) / (v1 - V) + X) hit = !hit
  }
  return hit
}
const turf: [number, number][] = []
for (let x = -21.85; x < -15.7; x += 0.5)
  for (let v = 1.9; v < 7.1; v += 0.5)
    if ([-0.24, 0.24].every((q) => inside(x + q, v + q) && inside(x + q, v - q))) turf.push([x, v])
function blades() {
  const roll = dice(23)
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    index: number[] = [],
    tone = new T.Color()
  for (let i = 0; i < 260; i++) {
    const x = (roll() - 0.5) * 0.54,
      z = (roll() - 0.5) * 0.54
    const a = roll() * 6.28,
      h = 0.02 + 0.026 * roll(),
      w = 0.004 + 0.004 * roll()
    tone.setHex([0x8d9368, 0x81895e, 0x9ba076, 0x777f56][Math.floor(roll() * 4)])
    const f = p.length / 3
    for (const [u, y, b] of [
      [-w, 0, 0],
      [w, 0, 0],
      [0, h, 0.014],
    ]) {
      p.push(x + Math.cos(a) * u + Math.sin(a) * b, y, z + Math.sin(a) * u - Math.cos(a) * b)
      n.push(0, 1, 0)
      c.push(tone.r * 255, tone.g * 255, tone.b * 255, 255)
    }
    index.push(f, f + 1, f + 2, f, f + 2, f + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
  g.setIndex(index)
  return painted(g)
}
export function vacherot() {
  for (const side of [1, -1]) {
    const at = (x: number) => cx + side * (x - cx)
    pergola(at(-16.24), side)
    relief(
      'vacherot-terrace',
      terrace,
      side > 0 ? 0 : 2 * cx,
      0,
      side > 0 ? 0 : 2 * cz,
      1,
      1,
      1,
      0xffffff,
      side > 0 ? 0 : 180,
    )
    for (const s of [-1, 1]) {
      pot(at(-18.15), 0.42, cz + s * 1.74, side > 0 ? 'petunia' : 'potted')
      relief(
        'vacherot-lawn' + s * side,
        () => lawn(s * side),
        side > 0 ? 0 : 2 * cx,
        0,
        cz,
        1,
        1,
        1,
        0xffffff,
        side > 0 ? 0 : 180,
      )
      turf.forEach(([u, v], i) =>
        relief('vacherot-turf', blades, at(u), 0.03, cz + s * v, 1, 1, 1, 0xffffff, (i % 4) * 90),
      )
      // Wall fountains sit in the four corners and face the centre.
      const heading = (side > 0 ? 270 : 90) + s * side * 34
      const x = at(-17.4),
        z = cz + s * 6.15,
        turn = heading - 180
      relief('vacherot-fountain', fountain, x, 0, z, 1, 1, 1, 0xffffff, turn)
      relief('vacherot-basin', basin, x, 0, z, 1, 1, 1, 0xffffff, turn)
      water(
        'pool',
        () => new T.CircleGeometry(0.56, 28).rotateX(-Math.PI / 2).translate(0, 0, 2.55),
        x,
        z,
        turn,
      )
      water(
        'foot',
        () =>
          new T.CircleGeometry(0.88, 24, Math.PI, Math.PI).rotateX(-Math.PI / 2).translate(0, 0, 0.2),
        x,
        z,
        turn,
      )
      water('rill', () => slab(0, -0.002, 1.5, 0.24, 0.002, 1.3, 0x3d4b43), x, z, turn)
      leaves('trail', x, 1.6, z, 1.15, turn, 0.7)
      leaves('potted', x, 1.44, z, 1.1, turn, 0.42)
      // Lily pads in the round pool.
      const q = (heading * Math.PI) / 180,
        px = x + Math.sin(q) * 2.55,
        pz = z - Math.cos(q) * 2.55
      for (let i = 0; i < 6; i++)
        drum(
          px + Math.sin(i * 2.4) * 0.13 * Math.sqrt(i),
          0.078,
          pz + Math.cos(i * 2.4) * 0.13 * Math.sqrt(i),
          0.05 + 0.012 * (i % 3),
          0.006,
          i % 3 ? 0x7d8a63 : 0x94996f,
          9,
        )
      const plant = (kind: string, list: number[][]) => {
        for (const [u, v, k, t] of list) leaves(kind, at(u), 0, cz + s * v, k, u * 97 + v * 41, t ?? k)
      }
      plant('yew', [
        [side > 0 ? -19.2 : -18.62, side > 0 ? 3.1 : 2.72, 1],
        [-21.72, 5.45, 1.08],
      ])
      plant('cypress', [
        [-16.1, 7.2, 1],
        [-18.6, 7.5, 0.94],
        [-15.5, 4.4, 0.8],
      ])
      plant('nasturtium', [
        [-16.4, 5.2, 1.25],
        [-16, 4, 1.15],
        [-18.9, 7, 1.2],
        [-20, 7.1, 1.15],
        [-16.5, 3, 0.95],
        [-20.9, 3.75, 0.62],
      ])
      plant('bedding', [
        [-17.4, 2.5, 0.95],
        [-16.4, 2.4, 0.95],
        [-17.3, 3.4, 0.9],
        [-21, 6.7, 0.95],
        [-20.2, 6.6, 0.6],
      ])
      for (let u = -19.3; u < -15.4; u += 1.2)
        leaves('shrub', at(u), 0, cz + s * 7.95, 1, u * 7 > -130 ? 0 : 180)
      for (let v = 2.7; v < 8; v += 1.24)
        leaves('shrub', at(-14.75), 0, cz + s * v, 1, 90 + (Math.round(v) % 2) * 180, 0.95)
    }
  }
  // A larger pot stands where the north path leaves the lawn.
  pot(-22.84, 0, 331.28, 'petunia', 1.45)
  leaves('nasturtium', -22.84, 0.62, 331.28, 0.92)
  // Centre basin inside a grass ring with rose bushes.
  relief('vacherot-centre', centrepiece, cx, 0.02, cz, 1, 1, 1, 0xffffff)
  relief(
    'vacherot-figure',
    () =>
      model(
        blend(
          0.03,
          limb([0, 0.02, 0], [0, 0.22, 0.01], 0.035, 0.045),
          limb([0, 0.24, 0.01], [0, 0.36, 0], 0.05),
          ball([0, 0.44, 0.01], 0.045),
          limb([-0.05, 0.35, 0], [-0.15, 0.27, 0.08], 0.018),
          limb([0.05, 0.35, 0], [0.12, 0.47, 0.03], 0.018),
        ),
        [-0.2, 0, -0.12],
        [0.2, 0.52, 0.14],
        30,
        0xe6e0d3,
      ),
    cx,
    2.13,
    cz,
    1,
    1,
    1,
    0xffffff,
  )
  relief(
    'vacherot-ring',
    () =>
      fuse(
        turned(
          [
            [1.05, 0],
            [1.05, 0.16],
            [0.92, 0.16],
            [0.92, 0.05],
          ],
          48,
          concrete,
        ),
        painted(
          new T.RingGeometry(1.04, 1.95, 64, 3).rotateX(-Math.PI / 2).translate(0, 0.05, 0),
          0x6d8740,
        ),
        turned(
          [
            [2.02, 0],
            [2.02, 0.07],
            [1.94, 0.07],
          ],
          64,
          0xc9c1ae,
        ),
      ),
    cx,
    0,
    cz,
    1,
    1,
    1,
    0xffffff,
  )
  water('centre', () => new T.CircleGeometry(0.94, 40).rotateX(-Math.PI / 2), cx, cz, 0)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    planting('flowers', cx + Math.sin(a) * 1.5, 0, cz + Math.cos(a) * 1.5, 0.5, 0.34, 0.5, rose)
  }
  // Avenue border: shrub hedge, geraniums, box edging and a strip of turf.
  for (const s of [-1, 1]) {
    for (let v = 2.9; v < 11.4; v += 1.22)
      leaves(
        'shrub',
        -13.55,
        0,
        cz + s * v,
        1,
        90 + (Math.round(v * 3) % 2) * 180,
        1.02 + 0.06 * Math.sin(v * 5),
      )
    for (let v = 2.9; v < 11.4; v += 1.18)
      for (const u of [-12.3, -11.12])
        leaves('geranium', u, 0, cz + s * v, 1, 90 * Math.round(v * 7 + u))
    for (let v = 2.75; v < 11.6; v += 0.98) leaves('edging', -10.36, 0, cz + s * v, 1, 90)
    for (let u = -12.6; u < -10.2; u += 0.96)
      for (const v of [2.2, 11.65]) leaves('edging', u, 0, cz + s * v, 1, 0)
  }
  drum(cx, 0.02, cz, 0.3, 0.1, concrete, 8)
  gallery()
}
