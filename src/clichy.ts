import { court, seated } from './clichyCourt.ts'
import {
  BufferGeometry,
  Float32BufferAttribute,
  ExtrudeGeometry,
  Shape,
  Vector2,
  Vector3,
  BoxGeometry,
  Color,
  CustomBlending,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  Quaternion,
  SplineCurve,
} from 'three'
import { beam, both, box, drum, group, placement, relief } from './kit.ts'
import { dice, ease, fuse, painted, sheet, type V3 } from './southKit.ts'
import { bows, depth, figure, gallery, jar, level, pylon, terrace, turn, width } from './clichySites.ts'
import { grow, thicket } from './bedding.ts'
import { mound, sward } from './gardens.ts'
import { clichySign, type ClichyFace } from './signs/clichy.ts'
import { inscribe } from './signs/relief.ts'
import { turned } from './turned.ts'

const plaster = 0xf5f2ec,
  edge = 0xf8f5ef,
  base = 0xcbc6ba,
  lead = 0x55504b,
  ink = 0x43464e,
  bronze = 0x5d5450,
  lip = 0x6b6c6d,
  sill = 0.816,
  head = 3.27
// The three oblique views share the same chamfer. Preserve it on the
// sill and all the stepped cornices. The aerial shows it again at the
// north-west corner and square corners on the river road.
const cx = width / 2,
  cz = turn - depth / 2
const perimeter = [
  [0, -3.02],
  [0, 0],
  [turn, turn],
  [width, turn],
  [width, turn - depth],
  [turn, turn - depth],
  [0, 2 * turn - depth],
]
function course(y: number, h: number, out: number, c: number) {
  relief(
    'clichy-shell',
    () => {
      const s = new Shape(perimeter.map(([x, z]) => new Vector2(x - cx, cz - z)))
      return new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2)
    },
    cx,
    y,
    cz,
    1 + out / cx,
    h,
    1 + out / (depth / 2),
    c,
  )
}
function lettering(face: ClichyFace, x: number, y: number, z: number, bearing = 0) {
  inscribe('clichy-' + face, clichySign(face), x, y, z, ink, bearing)
}
// The windows are read from A45499S and A45568S. Behind dark glass with one
// thin bar stand few things: at the corner a dark cloth sewn all over with
// ringed rosettes, spread over a stand under an open white lozenge, and in the
// long window a tall pleated length of stuff with a small card. What the other
// windows held cannot be made out, so they repeat the pleats.
type Spread = (u: number, v: number, out?: number) => V3
const spread: Spread = (u, v, out = 0) => {
  const half = (0.92 - 0.26 * v) * (v < 0.7 ? 1 : Math.sqrt(1 - 0.985 * ((v - 0.7) / 0.3) ** 2))
  const a = 2 * u - 1,
    folds = (1 - v) * (0.014 * Math.sin(a * 17) + 0.02 * Math.sin(a * 7.3 + 1))
  // The lower corners are rounded and the hem hangs a little uneven.
  const hem = 0.06 + 0.16 * Math.max(0, Math.abs(a) - 0.72) ** 1.5
  return [a * half, hem + v * (1.56 - hem), 0.05 - 0.12 * a * a - 0.05 * v + folds + out]
}
function rosetteCloth() {
  const cloth = 0x10121b
  const parts = [sheet(40, 26, (u, v) => spread(u, v), cloth)]
  const roll = dice(45499)
  const placed: V3[] = []
  // A flat ring laid on the cloth.
  const ring = (u: number, v: number, r: number, wide: number, colour: number) => {
    const n = 14
    parts.push(
      sheet(
        n,
        1,
        (t, k) => {
          const a = -t * Math.PI * 2,
            q = r - (1 - k) * wide
          return spread(u + (Math.cos(a) * q) / 1.7, v + (Math.sin(a) * q) / 1.5, 0.004)
        },
        colour,
      ),
    )
  }
  for (let i = 0; i < 9000 && placed.length < 210; i++) {
    const u = 0.07 + 0.86 * roll(),
      v = 0.05 + 0.84 * roll(),
      r = 0.026 + 0.075 * roll() ** 1.5
    // They crowd each other, and smaller ones ride over the rims of larger ones.
    if (placed.some(([a, b, q]) => Math.hypot((a - u) * 1.7, (b - v) * 1.5) < Math.max(q, r) + 0.35 * Math.min(q, r))) continue
    placed.push([u, v, r])
    const tone = [0x4b4e59, 0x3c3f4a, 0x575048][placed.length % 3]
    for (const k of r > 0.055 ? [1, 0.78, 0.54, 0.3] : [1, 0.6]) ring(u, v, r * k, 0.0065, tone)
    ring(u, v, r * 0.14, r * 0.14, tone)
  }
  // The quilted edge.
  for (const [a, b] of [
    [0.012, 0.034],
    [0.966, 0.988],
  ])
    parts.push(sheet(1, 26, (u, v) => spread(a + (b - a) * u, v, 0.004), 0x4d505c))
  return fuse(...parts)
}
// Gathers of uneven depth and spacing.
const fold = (u: number) =>
  0.034 * (0.55 + 0.45 * Math.sin(u * 13 + 2)) * Math.sin(u * 92 + 3.1 * Math.sin(u * 9) + 1.4 * Math.sin(u * 23))
function pleated() {
  return sheet(
    112,
    3,
    (u, v) => [
      (u - 0.5) * (1 + 0.03 * Math.sin(3 * v)),
      v,
      fold(u + 0.006 * Math.sin(5 * v)) + 0.03 * Math.sin(u * 11) * (1 - 0.6 * v),
    ],
    (x) => (fold(x + 0.5) > 0.006 ? 0x332e36 : 0x17151b),
  )
}
function lozenge(x: number, y: number, z: number) {
  const at: [number, number][] = [
    [0, 0.6],
    [0.2, 0.38],
    [0, 0],
    [-0.2, 0.38],
  ]
  relief(
    'clichy-lozenge',
    () => {
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(at.flatMap(([a, b]) => [a, b, 0]), 3))
      g.setIndex([0, 3, 2, 0, 2, 1])
      return painted(g, 0x8b929a)
    },
    x, y, z, 1, 1, 1, 0xffffff,
  )
  at.forEach(([a, b], i) => {
    const [c, d] = at[(i + 1) % 4]
    beam(x + a, y + b, z + 0.006, x + c, y + d, z + 0.006, 0.012, 0.012, 0x9da2a6)
  })
  beam(x, y, z + 0.008, x, y + 0.6, z + 0.008, 0.01, 0.01, lead)
  beam(x - 0.2, y + 0.38, z + 0.008, x + 0.2, y + 0.38, z + 0.008, 0.01, 0.01, lead)
}
// Panes are collected while the pavilions go up and hung in one draw.
const hung: Matrix4[] = []
const glassy = -0.13
function showcase(w: number, i: number) {
  const open = w - 0.47,
    high = head - sill
  box(0, sill, -0.46, w - 0.1, high, 0.05, 0x0a0a0e)
  box(0, sill, -0.29, open + 0.1, 0.012, 0.3, 0x2b2826)
  for (const s of both) {
    // Deep white reveals, and dark linings behind the glass.
    box(s * (w / 2 - 0.119), sill, -0.215, 0.24, high, 0.43, plaster)
    box(s * (open / 2 - 0.004), sill, glassy - 0.16, 0.012, high, 0.3, 0x0d0d11)
    box(s * (open / 2 - 0.014), sill, glassy, 0.028, high, 0.045, lead)
    // The arms of the rolled awning hang down either side.
    const x = s * (open / 2 + 0.07)
    beam(x, head - 0.02, 0.035, x + 0.012 * s, head - 1.06, 0.05, 0.016, 0.016, ink)
    beam(x + 0.012 * s, head - 1.06, 0.05, x - 0.03 * s, head - 0.98, 0.012, 0.012, 0.012, ink)
  }
  box(0, head - 0.045, 0.03, open + 0.24, 0.03, 0.035, 0x4b4640)
  for (const y of [sill, head - 0.032]) box(0, y, glassy, open, 0.032, 0.05, lead)
  const bar = i === 1 ? -0.14 : 0.11
  box(bar, sill, glassy + 0.004, 0.024, high, 0.034, 0x6d665c)
  hung.push(
    placement().multiply(
      new Matrix4().compose(
        new Vector3(0, (sill + head) / 2, glassy + 0.012),
        new Quaternion(),
        new Vector3(open - 0.05, high - 0.06, 1),
      ),
    ),
  )
  if (i === 1) {
    relief('clichy-cloth', rosetteCloth, 0.33, sill, -0.3, 1, 1, 1, 0xffffff)
    lozenge(0.36, sill + 1.72, -0.29)
    return
  }
  const at = i === 2 ? 0.3 : i === 0 ? -0.35 : 0.2
  relief('clichy-pleats', pleated, at, sill + 0.012, -0.33, 1.07, 1.8, 1, 0xffffff)
  box(at, sill + 1.8, -0.33, 1.12, 0.02, 0.05, 0x6b6156)
  // The long window holds a second, lower length to the left. A45499S.
  if (i === 2) relief('clichy-pleats', pleated, -0.8, sill + 0.012, -0.31, 0.76, 1.1, 0.8, 0xffffff)
  if (i === 2) box(at + 0.42, sill + 1.6, -0.27, 0.18, 0.08, 0.006, 0x8f8d86)
}
// Only a stand-in until the shop windows' own mirrors take the panes over.
export function clichyPanes() {
  const material = new MeshStandardMaterial({
    color: 0x2b3036,
    metalness: 1,
    roughness: 0.05,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  })
  const mesh = new InstancedMesh(new PlaneGeometry(), material, hung.length)
  hung.splice(0).forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.name = 'Place Clichy · glass'
  mesh.userData.customFinish = true
  mesh.userData.shopGlass = true
  mesh.computeBoundingSphere()
  return mesh
}
function vase() {
  // A full shoulder over a narrow foot, drawn as one curve. A45499S.
  const body: [r: number, y: number][] = [
    [0.27, 0],
    [0.345, 0.05],
    [0.43, 0.155],
    [0.485, 0.29],
    [0.5, 0.41],
    [0.488, 0.54],
    [0.45, 0.67],
    [0.392, 0.79],
    [0.338, 0.885],
    [0.33, 0.93],
  ]
  const curve = new SplineCurve(body.map(([r, y]) => new Vector2(r, y)))
  return turned(
    'Clichy vase',
    [
      [0, 0],
      ...curve.getPoints(26).map(({ x, y }): [number, number] => [x, y]),
      [0.366, 0.952],
      [0.378, 0.968],
      [0.378, 0.99],
      [0.366, 1],
      [0.286, 1],
      [0.262, 0.92],
      [0, 0.87],
    ],
    48,
  )
}
// Two gilded fins stand one behind the other, each under a crystal of leaded
// glass. A white blade wall carries the taller one back over the roof. The
// gilding is flat and weathered into long dark runs: A45499S, and nearly clean
// in A45568S. In A45571X the open finial is square-shouldered with two clipped
// upper corners.
const fins = { x: -0.05, wide: 0.82, deep: 0.8, tall: 6.72, low: 5.95, gap: 2.35 }
// Smooth noise on a square lattice.
function drift(x: number, y: number) {
  const hash = (a: number, b: number) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return n - Math.floor(n)
  }
  const i = Math.floor(x),
    j = Math.floor(y),
    a = ease(0, 1, x - i),
    b = ease(0, 1, y - j)
  const low = hash(i, j) * (1 - a) + hash(i + 1, j) * a,
    top = hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a
  return low * (1 - b) + top * b
}
// Leaf over a dark ground, rubbed through in short upright strokes. They are
// thickest above a seam at 45% of the height, and the shaft below is browner
// and smoother. Read from A45499S.
function gilded(high: number) {
  const { wide, deep } = fins
  const gold = new Color(0x9a8763),
    pale = new Color(0xb5a681),
    worn = new Color(0x3b342d),
    earth = new Color(0x7d6a4c),
    tone = new Color()
  const seam = 0.45 * high
  const paint = (x: number, y: number, z: number) => {
    const s = x + 1.31 * z + (Math.abs(z) > deep / 2 - 0.001 ? 0 : 7)
    const upper = ease(seam - 0.04, seam + 0.04, y + 0.05 * Math.sin(s * 9))
    tone.copy(gold).lerp(pale, 0.8 * ease(0.4, 0.85, drift(s * 7, y * 2.6)))
    tone.lerp(earth, (1 - upper) * (0.35 + 0.4 * drift(s * 3, y * 0.6)))
    // Three sizes of stroke, each broken along its length.
    const strokes = Math.max(
      ease(0.54, 0.74, drift(s * 62, y * 5.5)),
      ease(0.6, 0.78, drift(s * 44 + 40, y * 2.3)),
      0.8 * ease(0.55, 0.78, drift(s * 90 + 9, y * 11)),
    )
    const rubbed = 0.6 + 0.4 * drift(s * 1.9 + 5, y * 0.9)
    tone.lerp(worn, strokes * rubbed * (0.25 + 0.55 * upper))
    // Rain and hands have dulled the foot, and the seam shows as a dark line.
    tone.lerp(worn, 0.35 * ease(0.5, 0, y) + 0.4 * ease(0.025, 0, Math.abs(y - seam)))
    return tone.getHex()
  }
  const face = (turn: number, w: number, d: number) => {
    const c = Math.cos(turn),
      n = Math.sin(turn)
    return sheet(84, Math.round(high * 14), (u, v) => {
      const a = (u - 0.5) * w
      return [a * c + (d / 2) * n, v * high, -a * n + (d / 2) * c]
    }, paint)
  }
  return fuse(
    face(0, wide, deep),
    face(Math.PI / 2, deep, wide),
    face(Math.PI, wide, deep),
    face(-Math.PI / 2, deep, wide),
  )
}
function fin(z: number, high: number) {
  const { x, wide, deep } = fins
  relief('clichy-fin-' + high, () => gilded(high), x, 0, z, 1, 1, 1, 0xffffff)
  box(x, high, z, wide + 0.03, 0.04, deep + 0.03, 0x6f5f48)
  crystal(x - 0.1, high + 0.04, z)
}
// Pale panes in thin leads. Six five-sided panes stand round the foot, twelve
// tall ones rise from their points and hollows, and six diamonds close the
// head. A45499S shows every lead.
function crystal(x: number, y: number, z: number) {
  const r = 0.265,
    top = 1.09
  // Even corners are the edges of the prism, odd ones lie between them.
  const at = (k: number, h: number): V3 => {
    const a = (k * Math.PI) / 6,
      q = k % 2 ? r * 0.965 : r
    return [q * Math.cos(a), h, q * Math.sin(a)]
  }
  const low = (k: number) => at(k, k % 2 ? 0.29 : 0.225),
    high = (k: number) => at(k, k % 2 ? 0.945 : 0.855)
  const hub = (k: number): V3 => [0.045 * Math.cos((k * Math.PI) / 6), top, 0.045 * Math.sin((k * Math.PI) / 6)]
  relief(
    'clichy-crystal',
    () => {
      const parts: BufferGeometry[] = []
      const pane = (colour: number, ...p: V3[]) => {
        const g = new BufferGeometry()
        const fan = p.slice(2).flatMap((q, i) => [...p[0], ...q, ...p[i + 1]])
        g.setAttribute('position', new Float32BufferAttribute(fan, 3))
        g.computeVertexNormals()
        parts.push(painted(g, colour))
      }
      const tones = [0xc3ced2, 0xd9dfdd, 0xb4c1c7, 0xcdd6d6, 0xdfe3df]
      for (let k = 0; k < 12; k++) {
        pane(tones[(k * 3) % 5], low(k), low(k + 1), high(k + 1), high(k))
        if (k % 2) continue
        pane(tones[(k + 1) % 5], at(k, 0), at(k + 2, 0), low(k + 2), low(k + 1), low(k))
        pane(tones[(k + 3) % 5], high(k), high(k + 1), hub(k + 1), hub(k + 11), high(k + 11))
      }
      const glass = fuse(...parts)
      glass.name = 'glazed crystal'
      return glass
    },
    x, y, z, 1, 1, 1, 0xffffff,
  )
  const came = (a: V3, b: V3, t = 0.012) =>
    beam(x + a[0], y + a[1], z + a[2], x + b[0], y + b[1], z + b[2], t, t, lead)
  for (let k = 0; k < 12; k++) {
    came(low(k), low(k + 1))
    came(low(k), high(k), k % 2 ? 0.013 : 0.01)
    came(high(k), high(k + 1))
    if (k % 2) came(high(k), hub(k))
    else {
      came(at(k, 0), low(k), 0.014)
      came(at(k, 0.01), at(k + 2, 0.01), 0.02)
    }
  }
}
function mast(turn: number) {
  const { x, tall, low, gap } = fins
  group(0, 0, pylon, 0, () => {
    fin(0, tall)
    fin(-gap, low)
    // The blade wall, and the wire that steadies the finial.
    box(2.1, head, 0, 3.4, tall - head - 0.06, 0.42, plaster)
    box(2.1, tall - 0.06, 0, 3.46, 0.05, 0.5, edge)
    box(-0.55, 0, -gap / 2 + 0.05, 1.3, sill - 0.05, 4.1, plaster)
    box(-0.55, sill - 0.05, -gap / 2 + 0.05, 1.36, 0.05, 4.16, edge)
    const foot = tall + 1,
      top = 0.86,
      w = 0.46
    // The two finials stand a few degrees apart: edge on in A45568S and
    // showing some of their width in A45499S.
    group(x - 0.1, foot, 0, turn, () => {
      for (const s of both) {
        beam(0, 0, s * w * 0.8, 0, top, s * w, 0.034, 0.034, bronze)
        beam(0, top, s * w, 0, top + 0.36, s * 0.05, 0.028, 0.028, bronze)
        for (const v of [0.08, 0.2, 0.33]) {
          beam(0, 0.05, s * v * 0.8, 0, top, s * v, 0.01, 0.01, bronze)
          beam(0, top, s * v, 0, top + 0.36 * (1 - v / 0.6), s * v * 0.45, 0.01, 0.01, bronze)
        }
      }
      for (const [v, half] of [
        [0, w * 0.8],
        [0.42, w * 0.9],
        [top, w],
      ])
        beam(0, v, -half, 0, v, half, 0.012, 0.012, bronze)
      // Short uprights of broken length between the long ones.
      for (let i = 0; i < 11; i++) {
        const v = -0.36 + 0.072 * i,
          from = 0.06 + 0.5 * Math.abs(Math.sin(i * 2.3))
        beam(0, from, v * 0.9, 0, from + 0.2 + 0.16 * Math.abs(Math.sin(i * 4.1)), v * 0.95, 0.013, 0.013, bronze)
      }
    })
    beam(x + 0.1, foot + 0.05, 0, 3.7, tall, 0, 0.02, 0.02, lead)
  })
}
// Small clips hold the lips down, 1.3 m apart.
function clips(y: number, out: number) {
  const ring = perimeter.map(([x, z]) => [cx + (x - cx) * (1 + out / cx), cz + (z - cz) * (1 + out / (depth / 2))])
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length]
    const long = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.round(long / 1.3))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.08) / n
      group(ax + (bx - ax) * t, y, az + (bz - az) * t, (Math.atan2(bz - az, bx - ax) * 180) / Math.PI, () => {
        box(0, 0, -0.03, 0.05, 0.035, 0.09, 0xb9b5ab)
        box(0.03, 0.025, -0.05, 0.09, 0.012, 0.03, 0xb9b5ab)
      })
    }
  })
}
function pavilion(turn: number) {
  course(0, 0.126, 0.184, base)
  course(0.124, 0.057, 0.196, edge)
  course(0.181, sill - 0.181, 0, plaster)
  course(sill - 0.036, 0.036, 0.024, edge)
  course(sill, head - sill, -0.497, 0x141317)
  course(head, 1.504, 0, plaster)
  // A shallow cove, then on every step a sheet-metal lip that stands clear of
  // the wall and throws a thin shadow on it. A45499S.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 1) / 12) * (Math.PI / 2)
    course(head + 1.5 + i * 0.0125, 0.0135, 0.012 + 0.1 * Math.sin(a), edge)
  }
  course(head + 1.65, 0.013, 0.138, lip)
  course(4.932, 0.505, -0.338, plaster)
  course(5.437, 0.013, -0.275, lip)
  course(5.45, 0.62, -1.368, plaster)
  course(6.07, 0.013, -1.3, lip)
  for (const [y, out] of [
    [4.933, 0.11],
    [5.45, -0.3],
    [6.083, -1.325],
  ])
    clips(y, out)
  mast(turn)
  // The glazed roof light, dark from above in the aerial plan.
  box(7.35, 6.06, -6, 6.3, 0.3, 6.7, plaster)
  box(7.35, 6.36, -6, 6, 0.1, 6.4, 0x6d7378)
  for (let i = -3; i <= 3; i++) box(7.35 + i * 0.95, 6.4, -6, 0.05, 0.09, 6.4, lead)
  for (let i = 0; i < perimeter.length; i++) {
    const [x, z] = perimeter[i],
      [X, Z] = perimeter[(i + 1) % perimeter.length],
      w = Math.hypot(X - x, Z - z)
    group((x + X) / 2, 0, (z + Z) / 2, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
      const wall = (from: number, to: number) => {
        box((from + to - w) / 2, sill, -0.34, to - from, head - sill, 0.64, plaster)
      }
      if (i === 2) {
        // One window beside the corner, then plain wall. A45499S.
        group((3 - w) / 2, 0, 0, 0, () => showcase(3, 2))
        wall(3, w)
      } else if (i < 2 || i === 5) showcase(w, i === 5 ? 6 : i)
      else wall(0, w)
      // The west face carries three lines too. Too oblique to read, so they repeat.
      if (i === 0) lettering('front', 0.1, head, 0)
      if (i === 1) lettering('corner', 0, head, 0)
      if (i === 2) lettering('front', 1.5 - w / 2, head, 0)
    })
  }
}

function border(x: number, a: number, b: number, wide: number, level = gallery.count * gallery.rise) {
  const z = 0.5 * (a + b),
    d = b - a
  box(x, level, z, wide, 0.132, d, base)
  box(x, level + 0.132, z, wide - 0.094, 0.018, d - 0.094, 0x594333)
  // Pelargoniums of every red and pink, uneven and spilling over the edge,
  // with leafier plants among them. A45571X and A47098.
  const mixed = [0x9c2f24, 0xb8462f, 0xd9a090, 0xe6d3c4, 0xa83a3a, 0xc9776c]
  const lie = { y: level + 0.13, shade: 0.1 }
  thicket('pelargonium', [x, a + 0.05], [x, b - 0.05], Math.ceil(d / 0.2), {
    ...lie,
    size: 0.7,
    depth: wide * 0.75,
    uneven: 0.35,
    colours: mixed,
  })
  thicket('foliage', [x, a + 0.1], [x, b - 0.1], Math.ceil(d / 0.6), {
    ...lie,
    size: 0.6,
    depth: wide * 0.6,
    uneven: 0.4,
  })
}
function grass() {
  const g = new BoxGeometry(1, 1, 1),
    p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) < 0 ? 0 : p.getX(i) + 0.5 + 0.22)
  g.computeVertexNormals()
  return g
}
// Turf on a slope, from the foot at x to the head at X.
function slope(key: string, x: number, X: number, z: number, d: number, low: number, high: number) {
  sward(key, () => {
    const g = new BufferGeometry(),
      a = z - d / 2,
      b = z + d / 2
    g.setAttribute(
      'position',
      new Float32BufferAttribute([x, low, a, x, low, b, X, high, a, X, high, b], 3),
    )
    g.setIndex(x < X ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 2, 3, 1])
    g.computeVertexNormals()
    return g
  })
  const n = Math.max(1, Math.round(d / 0.56)),
    m = Math.max(1, Math.round(Math.abs(X - x) / 0.56))
  const lean = new Vector3(low - high, X - x, 0).normalize()
  if (lean.y < 0) lean.negate()
  grow(
    'sward',
    Array.from({ length: n * m }, (_, i) => {
      const t = ((i % m) + 0.5) / m,
        v = z - d / 2 + ((Math.floor(i / m) + 0.5) * d) / n
      return {
        x: x + (X - x) * t,
        y: low + (high - low) * t,
        z: v,
        height: 0.9 + 0.25 * Math.sin(i * 1.7),
        turn: (i * 7 * Math.PI) / 2,
        tilt: lean,
      }
    }),
  )
}
function steps() {
  const g = gallery,
    center = g.entry,
    span = g.tread * g.count,
    x = g.edge - span,
    w = g.half * 2
  for (let i = 0; i < g.count; i++) {
    box(x + (i + 0.5) * g.tread, 0, center, g.tread, (i + 1) * g.rise, w, plaster)
    box(x + i * g.tread - 0.007, (i + 1) * g.rise - 0.029, center, 0.017, 0.029, w, edge)
  }
  for (const l of both) {
    const z = center + l * (g.half + 0.1)
    relief('clichy-grade', grass, (x + g.edge) / 2, 0, z, span, level, 0.2, plaster)
    const a = l < 0 ? g.north : center + g.half + 0.2,
      b = l < 0 ? center - g.half - 0.2 : g.south
    const side = (a + b) * 0.5
    slope('clichy-slope' + l, x, g.edge, side, b - a, 0.13, level + 0.03)
    box(x - 0.05, 0, side, 0.13, 0.153, b - a, base)
    box(g.edge + 0.069, level - 0.04, z, 0.139, 0.202, 0.2, edge)
    box(x - 0.05, 0, z + l * 0.07, 0.34, 0.26, 0.34, edge)
  }
}
function arcade() {
  const g = gallery,
    d = g.south - g.north,
    z = (g.north + g.south) * 0.5,
    center = (g.west + g.east) * 0.5,
    w = g.east - g.west,
    h = 3.238
  box((g.edge + g.back) * 0.5, 0, z, g.back - g.edge, level, d, 0xd4cbb9)
  steps()
  // Continuous roof. Over the way through it is a foot higher from side to side,
  // with the name to the east (A45571X) and the device to the west (A45590).
  box(center, h + 0.194, z, w + 0.35, 0.361, d, plaster)
  box(center, h + 0.555, z, w - 0.346, 0.043, d, edge)
  box(center, h + 0.598, g.exit, w - 0.36, 0.33, 2.6, plaster)
  box(center, h + 0.928, g.exit, w - 0.4, 0.043, 2.652, edge)
  // Where it meets each pavilion a taller, broader bay carries the fascia out
  // to the west. A45590 shows its corner pier, the aerial both of them.
  for (const [a, b] of [
    [g.north, g.porches[0] + 0.18],
    [g.porches[1] - 0.18, g.south],
  ]) {
    const lo = g.porch - 0.18,
      hi = g.east + 0.18
    box((lo + hi) / 2, h, (a + b) / 2, hi - lo, 0.94, b - a, plaster)
    box((lo + hi) / 2, h + 0.94, (a + b) / 2, hi - lo + 0.07, 0.04, b - a + 0.07, edge)
    border(g.porch - 0.456, a + 0.1, b - 0.1, 0.528)
    const pier = a === g.north ? g.porches[0] : g.porches[1]
    box(g.porch, 0, pier, 0.346, h, 0.346, plaster)
    box(g.porch, 0, pier, 0.36, level + 0.188, 0.362, base)
  }
  for (const x of [g.west, g.east]) {
    const west = x === g.west,
      cap = 0.33,
      face = x + (west ? -0.181 : 0.181)
    const lo = g.porches[0] + 0.18,
      hi = g.porches[1] - 0.18
    box(x, h, (lo + hi) / 2, 0.36, 0.598, hi - lo, plaster)
    for (const [a, b] of [
      [lo, g.exit - 1.3],
      [g.exit + 1.3, hi],
    ])
      box(x, h + 0.574, (a + b) / 2, 0.407, 0.043, b - a, edge)
    box(x, h + 0.598, g.exit, 0.36, cap, 2.6, plaster)
    box(x, h + 0.598 + cap, g.exit, 0.402, 0.043, 2.652, edge)
    if (west) lettering('west', face, h + 0.46, g.exit, 90)
    else lettering('east', face, h, g.exit, -90)
    for (const a of west ? g.piers : g.eastPiers) {
      box(x, level, a, 0.346, h - level, 0.346, plaster)
      box(x, level, a, 0.359, 0.188, 0.362, base)
      box(x, h - 0.052, a, 0.353, 0.052, 0.354, edge)
    }
    // The tiny repeats line the underside of the inner ledge.
    box(x + (west ? 0.181 : -0.181), h + 0.071, (lo + hi) * 0.5, 0.069, 0.119, hi - lo, 0xcac1b0)
    for (let i = 0; i < 61; i++)
      drum(
        x + (west ? 0.241 : -0.241),
        h + 0.137,
        lo + ((i + 0.5) * (hi - lo)) / 61,
        0.039,
        0.063,
        0xb4a990,
        6,
      )
    const step = west ? g.entry : g.exit
    const [first, last] = west ? g.porches : [g.north, g.south]
    for (const [a, b] of [
      [first, step - g.half],
      [step + g.half, last],
    ])
      border(x + (west ? -0.456 : 0.455), a + 0.1, b - 0.1, 0.528)
  }
  for (let i = 0; i < 5; i++) {
    const a = g.north + 1.74 + ((d - 3.48) * i) / 4
    drum(center, h + 0.169, a, 0.183, 0.027, lead)
    drum(center, h + 0.155, a, 0.134, 0.023, edge)
  }
  // The doors of both pavilions open under the gallery.
  for (const [v, s] of [
    [g.north, 1],
    [g.south, -1],
  ]) {
    const at = 48.3
    box(at, level, v + s * 0.02, 2.02, 2.36, 0.09, 0x2c2a2b)
    box(at, level + 2.34, v + s * 0.05, 2.2, 0.09, 0.16, edge)
    for (const u of [-0.5, 0.5]) {
      box(at + u, level + 0.1, v + s * 0.075, 0.86, 2.12, 0.035, 0x40383a)
      box(at + u, level + 0.55, v + s * 0.1, 0.62, 1.55, 0.02, 0x4f5358)
    }
  }
  // A strip of turf lies level between the flowers and the head of the slope.
  const lawn = g.porch - 0.72 - g.edge
  for (const [a, b] of [
    [g.north, g.entry - g.half],
    [g.entry + g.half, g.south],
  ])
    slope('clichy-strip' + a, g.edge, g.edge + lawn, (a + b) / 2, b - a, level + 0.03, level + 0.03)
}
// Two ends replace both generic towers. The open arcade is emitted once.
export function clichy() {
  bows.forEach((b, i) => group(b.x, 0, b.z, 0, () => pavilion(i ? 13 : 0)))
  arcade()
  court()
  seated(figure.x, figure.z)
  // A45499S. A great jar on the ledge beside the south window, with loose
  // flowering stems over its lip.
  relief('clichy-vase', vase, jar.x, terrace.high, jar.z, 1.04, 1.26, 1.04, plaster)
  drum(jar.x, terrace.high + 1.15, jar.z, 0.27, 0.067, 0x544433)
  mound(jar.x, jar.z, 0.25, { y: terrace.high + 1.18, rim: terrace.high + 1.25, rise: 0.42, drop: 0.24, flowers: 'pale' })
}
