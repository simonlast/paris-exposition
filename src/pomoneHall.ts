// The inside of Pomone: the hall with its fountain, gallery and lantern.
//
// Measured from the photograph of the hall taken from the exit door and from
// the plan, Roux-Spitz fig. 26. Heights are above the hall floor. Follot's
// colours are nowhere recorded except the gold mosaic of the basin, so every
// other hue is a guess. The part behind the photographer is inferred.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { grow, type Seedling } from './bedding.ts'
import {
  beam,
  box,
  both,
  closeCity,
  drum,
  finish,
  group,
  oval,
  placement,
  relief,
  within,
} from './kit.ts'
import { pomoneFront } from './model.ts'
import { pomoneReliefs } from './pomoneReliefs.ts'
import { pomoneRooms } from './pomoneRooms.ts'
import {
  ball,
  clamp,
  dice,
  ease,
  fuse,
  limb,
  model,
  painted,
  sheet,
  slab,
  turned,
  vase,
  type V3,
} from './southKit.ts'

const plaster = 0xd8cdb8,
  shadeSide = 0xc8bca4,
  ceiling = 0x8a7355,
  plinth = 0x2b2420,
  iron = 0x2d2622,
  bronze = 0x5b4630,
  brass = 0xb08d4c,
  stone = 0xd7c9ad
type Point = [x: number, z: number]

// The eight corners of the hall, clockwise from the left rear.
export const corners: Point[] = [
  [-5, -2.91],
  [-2.95, -5.03],
  [2.95, -5.03],
  [5, -2.91],
  [5, 3.05],
  [2.9, 5.1],
  [-2.9, 5.1],
  [-5, 3.05],
]
// Stand at the middle of a wall seen from inside, left end first, facing in.
export function along(p: Point, q: Point, fn: (length: number) => void) {
  const dx = q[0] - p[0],
    dz = q[1] - p[1]
  group((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, (Math.atan2(dz, dx) * 180) / Math.PI, () =>
    fn(Math.hypot(dx, dz)),
  )
}

// Parts with a picture of their own, or lit from behind by the day outside.
export class Extras {
  private parts = new Map<string, T.BufferGeometry[]>()
  add(kind: string, g: T.BufferGeometry) {
    const list = this.parts.get(kind) ?? []
    list.push(g.applyMatrix4(placement()))
    this.parts.set(kind, list)
  }
  // An upright or level piece of a sheet, by its corner pixels.
  picture(
    w: number,
    h: number,
    [left, top, right, bottom]: number[],
    turn: (g: T.BufferGeometry) => void = () => {},
  ) {
    const g = new T.PlaneGeometry(w, h)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (left + uv.getX(i) * (right - left)) / 2048,
        1 - (bottom + uv.getY(i) * (top - bottom)) / 2048,
      )
    turn(g)
    this.add('rooms', g)
  }
  // Thin cloth against the light. `tone` is its brightness.
  // Through plain glass the garden darkens the lower part.
  light(w: number, h: number, tone: number, x = 0, y = 0, z = 0, folds = 0, garden = false) {
    const n = folds ? folds * 6 : 1
    const g = new T.PlaneGeometry(w, h, n, 6).translate(x, y + h / 2, z)
    const c = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < c.length / 3; i++) {
      const u = i % (n + 1),
        v = Math.floor(i / (n + 1)) / 6
      const k =
        tone * (1 - 0.13 * v) * (folds ? 0.86 + 0.14 * Math.cos(u * 1.047 + 2 * Math.sin(u * 0.31)) : 1)
      const low = garden ? 0.4 + 0.6 * ease(0.75, 0.35, v) : 1
      c.set([k * low, k * 0.95 * low ** 0.8, k * 0.84 * low ** 1.2], i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3))
    this.add('light', g)
  }
  pane(w: number, h: number, x: number, y: number, z: number) {
    const g = new T.PlaneGeometry(w, h, 24, 1)
    const p = g.attributes.position
    const lean = 5 * (Math.sin(x * 9 + z * 5 + y) * 0.5)
    this.glaze(g, (i) => {
      const u = p.getX(i) / w + (0.35 * p.getY(i)) / h + lean
      return (
        0.005 + 0.06 * Math.max(0, Math.sin(u * 5)) ** 6 + 0.03 * Math.max(0, Math.sin(u * 11 + 1)) ** 9
      )
    })
    this.add('glass', g.translate(x, y + h / 2, z))
  }
  glaze(g: T.BufferGeometry, alpha: (i: number) => number) {
    const n = g.attributes.position.count
    const c = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) c.set([0.62, 0.64, 0.58, alpha(i)], i * 4)
    g.setAttribute('color', new T.BufferAttribute(c, 4))
    return g
  }
  finish(scene: T.Object3D, pictures: { floor: T.Texture; rooms: T.Texture }) {
    const looks: Record<string, T.Material> = {
      floor: new T.MeshStandardMaterial({ map: pictures.floor, roughness: 0.42 }),
      rooms: new T.MeshStandardMaterial({ map: pictures.rooms, roughness: 0.93 }),
      light: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      // Plate glass, with a few pale streaks of the windows in it.
      glass: new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    }
    // For the light bake: thin cloth passes about a third of the day.
    looks.light.userData = { sheer: true, albedo: [0.62, 0.52, 1] }
    for (const [kind, list] of this.parts) {
      const mesh = new T.Mesh(mergeGeometries(list), looks[kind])
      mesh.geometry.name = 'Pomone hall · ' + kind
      mesh.receiveShadow = kind !== 'glass'
      mesh.userData.customFinish = true
      mesh.layers.set(closeCity)
      scene.add(mesh)
    }
  }
}

// ------------------------------------------------------------ the gallery
// The well of the gallery is a rounded square, set a little towards the doors.
const well = { x: 0.06, z: 0.95, a: 3.34, b: 3.3 }
const run = 288
const ring = (() => {
  const at = (t: number, off = 0): Point => {
    const p = 2 / 2.35
    const s = Math.sin(t),
      c = Math.cos(t)
    return [
      well.x + (well.a + off) * Math.sign(s) * Math.abs(s) ** p,
      well.z - (well.b + off) * Math.sign(c) * Math.abs(c) ** p,
    ]
  }
  // Even steps along the curve.
  const fine = 4000
  const length = [0]
  let last = at(0)
  for (let i = 1; i <= fine; i++) {
    const next = at((i / fine) * 2 * Math.PI)
    length.push(length[i - 1] + Math.hypot(next[0] - last[0], next[1] - last[1]))
    last = next
  }
  const total = length[fine]
  const angle = (u: number) => {
    const want = (((u % 1) + 1) % 1) * total
    let lo = 0,
      hi = fine
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (length[mid] <= want) lo = mid
      else hi = mid
    }
    return ((lo + (want - length[lo]) / (length[hi] - length[lo])) / fine) * 2 * Math.PI
  }
  return { at: (u: number, off: number) => at(angle(u), off), angle, total }
})()
const angles = Array.from({ length: run + 1 }, (_, i) => ring.angle(i / run))
const ringPoint = (i: number, off: number): Point => {
  const p = 2 / 2.35
  const s = Math.sin(angles[i % run]),
    c = Math.cos(angles[i % run])
  return [
    well.x + (well.a + off) * Math.sign(s) * Math.abs(s) ** p,
    well.z - (well.b + off) * Math.sign(c) * Math.abs(c) ** p,
  ]
}
// Draw a section of [offset, height] round the well, upwards. Offsets grow
// outwards. Each step keeps its arris unless the section is smooth.
function round(section: [number, number][], smooth = false, tone = 0xffffff) {
  const strip = (part: [number, number][]) =>
    sheet(
      run,
      part.length - 1,
      (u, v) => {
        const [off, y] = part[Math.round(v * (part.length - 1))]
        const [x, z] = ringPoint(Math.round(u * run), off)
        return [x, y, z]
      },
      tone,
    )
  if (smooth) return strip(section)
  return fuse(...section.slice(1).map((q, i) => strip([section[i], q])))
}
const arc = (cx: number, cy: number, r: number, from: number, to: number, n: number, reeds = 0) =>
  Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = from + ((to - from) * i) / n
    const q = reeds ? r * (0.8 + 0.2 * Math.abs(Math.sin((reeds * Math.PI * i) / n))) : r
    return [cx + q * Math.cos(a), cy + q * Math.sin(a)]
  })
// The clear edge of the gallery stands a metre inside the cornice.
const lip = -1
function gallery() {
  finish('coat', () => {
    // The sunk ceiling round the well, then the stepped cornice.
    relief(
      'pomone-cornice',
      () =>
        round([
          [0.2, 3.85],
          [0.2, 3.79],
          [0.13, 3.775],
          [0.12, 3.8],
          [0.055, 3.81],
          [0.05, 3.9],
          [0.035, 3.905],
          [0.035, 3.945],
          [0.005, 3.95],
          [0, 4.0],
          [0.17, 4.005],
        ]),
      0,
      0,
      0,
      1,
      1,
      1,
      plaster,
    )
    relief(
      'pomone-reeds',
      () => round(arc(0.115, 4.085, 0.1, Math.PI * 1.5, Math.PI * 0.45, 36, 6), true),
      0,
      0,
      0,
      1,
      1,
      1,
      0x9c8866,
    )
    relief(
      'pomone-cove',
      () =>
        round(
          [
            [0.19, 4.0],
            [0.2, 4.2],
            [0.16, 4.29],
            [0.02, 4.33],
            [-0.5, 4.31],
            [-0.86, 4.3],
          ],
          true,
        ),
      0,
      0,
      0,
      1,
      1,
      1,
      ceiling,
    )
    relief(
      'pomone-fascia',
      () =>
        fuse(
          round(
            [
              [lip + 0.14, 4.3],
              [lip + 0.07, 4.262],
              [lip + 0.025, 4.262],
              [lip + 0.006, 4.285],
              [lip, 4.32],
              [lip, 4.6],
              [lip, 4.95],
            ],
            true,
          ),
          round([
            [lip, 4.95],
            [lip + 0.2, 4.955],
            [lip + 0.2, 4.45],
          ]),
        ),
      0,
      0,
      0,
      1,
      1,
      1,
      0xe2d4b9,
    )
  })
  // Ribbons tie the reeds at even steps, each with a small tab below.
  const ties = 44
  for (let k = 0; k < ties; k++) {
    const [x, z] = ring.at((k + 0.5) / ties, 0.1),
      [X, Z] = ring.at((k + 0.5) / ties, 0)
    group(x, 0, z, (Math.atan2(x - X, Z - z) * 180) / Math.PI, () => {
      relief('pomone-tie', tie, 0, 4.075, 0, 1.15, 1.15, 1.15, 0xe6dcc6)
      box(0, 3.925, 0.09, 0.07, 0.085, 0.045, 0xf0e8d8)
    })
  }
  rail()
  // The gallery floor, and the ceiling of the hall below it.
  relief(
    'pomone-gallery',
    () => level(roomOutline(6.95, 6.95), lip + 0.18, 1),
    0,
    4.45,
    0,
    1,
    1,
    1,
    0x6a4a3c,
  )
  finish('timber', () =>
    relief('pomone-ceiling', () => level(hallOutline(), 0.18, -1), 0, 3.85, 0, 1, 1, 1, ceiling),
  )
}
const tie = () => {
  // Three folds of ribbon across the reeds.
  const parts: T.BufferGeometry[] = []
  for (const [w, r, tone] of [
    [0.1, 0.112, 0xffffff],
    [0.06, 0.126, 0xf0e4cc],
    [0.022, 0.136, 0xffffff],
  ]) {
    const g = new T.CylinderGeometry(r, r, w, 10, 1, false, Math.PI * 0.55, Math.PI * 1.0)
    parts.push(painted(g.rotateZ(Math.PI / 2).toNonIndexed(), tone))
  }
  const g = fuse(...parts)
  return g
}
const roomOutline = (x: number, z: number): Point[] => [
  [-x, -z],
  [x, -z],
  [x, z],
  [-x, z],
]
const hallOutline = (): Point[] => [
  corners[0],
  corners[1],
  corners[2],
  corners[3],
  [5, 4.2],
  [6.95, 4.2],
  [6.95, 6.95],
  [-6.95, 6.95],
  [-6.95, 4.2],
  [-5, 4.2],
]
// A flat sheet with the well cut out, facing up or down.
function level(outline: Point[], off: number, side: number) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  if (off === off)
    shape.holes.push(
      new T.Path(
        Array.from({ length: run / 2 }, (_, i) => {
          const [x, z] = ringPoint(i * 2, off)
          return new T.Vector2(x, -z)
        }),
      ),
    )
  const g = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2)
  if (side < 0) {
    const index = g.index!.array
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
    const n = g.attributes.normal.array
    for (let i = 1; i < n.length; i += 3) n[i] = -1
  }
  return painted(g)
}

// Wrought iron: half fans between low arches, each lined with a bright
// zigzag, under a double hand rail.
const bays = 27
function rail() {
  for (let k = 0; k < bays; k++) {
    const a = ring.at(k / bays, lip + 0.05),
      b = ring.at((k + 1) / bays, lip + 0.05)
    along(a, b, (l) => {
      relief('pomone-arch', arch, 0, 4.955, 0, l / 0.54, 1, 1, 0xffffff)
      relief('pomone-fan', fan, -l / 2, 4.955, 0, 1, 1, 1, 0xffffff)
    })
  }
  relief(
    'pomone-handrail',
    () => {
      const bar = (from: number, y: number, w: number, h: number, tone: number) =>
        round(
          [
            [from, y],
            [from, y + h],
            [from + w, y + h],
            [from + w, y],
            [from, y],
          ],
          false,
          tone,
        )
      return fuse(
        bar(lip + 0.03, 5.352, 0.04, 0.014, 0x3a302a),
        bar(lip + 0.024, 5.392, 0.054, 0.022, 0x2a2320),
        bar(lip + 0.02, 5.414, 0.062, 0.008, 0x8e744c),
      )
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
}
// A flat bar bent along points in the x, y plane.
function strap(points: [number, number][], w: number, d: number, tone: number, z = 0) {
  const parts: T.BufferGeometry[] = []
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [X, Y] = points[i]
    const g = new T.BoxGeometry(w, Math.hypot(X - x, Y - y) + w * 0.35, d)
    g.rotateZ(-Math.atan2(X - x, Y - y)).translate((x + X) / 2, (y + Y) / 2, z)
    parts.push(painted(g, tone))
  }
  return fuse(...parts)
}
const arch = () => {
  const at = (t: number, r: number): [number, number] => {
    const a = Math.PI * (1 - t)
    return [(0.27 - r) * Math.cos(a), (0.385 - r) * Math.sin(a) ** 0.8]
  }
  const n = 22
  return fuse(
    strap(
      Array.from({ length: n + 1 }, (_, i) => at(i / n, 0)),
      0.024,
      0.03,
      iron,
    ),
    strap(
      Array.from({ length: n + 1 }, (_, i) => at(i / n, i % 2 ? 0.02 : 0.05)),
      0.008,
      0.012,
      0xc9b58c,
      0.006,
    ),
  )
}
const fan = () => {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * (i + 0.5)) / 9
    const g = new T.BufferGeometry()
    // A folded blade, wide at the rim.
    const p: number[] = []
    const w = 0.021
    for (const [r, s, z] of [
      [0.03, -0.2, 0],
      [0.03, 0.2, 0],
      [0.132, 1, 0.004],
      [0.14, 0, 0.016],
      [0.132, -1, 0.004],
    ])
      p.push(-r * Math.cos(a) + s * w * Math.sin(a), r * Math.sin(a) + s * w * Math.cos(a), z)
    const f = [0, 3, 4, 0, 1, 3, 1, 2, 3]
    for (const q of [...p]) p.push(q)
    for (let k = 0; k < 5; k++) p[15 + k * 3 + 2] *= -1
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex([...f, ...f.map((v) => v + 5).reverse()])
    parts.push(painted(g.toNonIndexed(), i % 2 ? 0x7c6846 : 0x55452f))
  }
  const rim = Array.from({ length: 15 }, (_, i): [number, number] => {
    const a = (Math.PI * i) / 14
    return [-0.148 * Math.cos(a), 0.148 * Math.sin(a)]
  })
  parts.push(strap(rim, 0.012, 0.026, iron))
  parts.push(
    strap(
      [
        [-0.15, 0.006],
        [0.15, 0.006],
      ],
      0.012,
      0.026,
      iron,
    ),
  )
  return fuse(...parts)
}

// ------------------------------------------------------------ the walls
// Fluted strip pilaster, 1 m wide and high.
const flutes = () =>
  sheet(
    48,
    1,
    (u, v) => [u - 0.5, v, 0.02 * Math.abs(Math.sin(u * 6 * Math.PI)) ** 0.5 - 0.02],
    (x) => (Math.abs(Math.sin((x + 0.5) * 6 * Math.PI)) < 0.24 ? 0xa39474 : 0xffffff),
  )
function pilaster(x: number, y: number, z: number, w: number, h: number) {
  finish('coat', () => box(x, y, z - 0.06, w, h, 0.12, shadeSide))
  relief('pomone-flutes', flutes, x, y, z + 0.022, w, h, 1, plaster)
}
function walls(extra: Extras) {
  // A broad beam runs round the hall over all the openings.
  finish('coat', () => {
    for (let i = 0; i < 8; i++)
      along(corners[i], corners[(i + 1) % 8], (l) => {
        box(0, 3.3, -0.19, l + 0.02, 0.56, 0.38, plaster)
        box(0, 3.285, -0.19, l + 0.01, 0.015, 0.41, 0xe6dabf)
      })
    for (const [x, z] of corners.slice(4, 8))
      if (z > 4) {
        // The two free columns by the doors.
        drum(x, 0, z, 0.2, 3.3, plaster, 24)
        drum(x, 0, z, 0.225, 0.14, plinth, 24)
      } else {
        box(x + Math.sign(x) * 0.12, 0, z, 0.24, 3.3, 0.36, plaster)
        box(x + Math.sign(x) * 0.12, 0, z, 0.27, 0.2, 0.39, plinth)
      }
    // Broad piers either side of the salon, splayed into the opening.
    for (const s of both) {
      box(s * 2.46, 0, -5.15, 1.0, 3.3, 0.24, plaster)
      box(s * 2.46, 0, -5.14, 1.02, 0.2, 0.26, plinth)
      group(s * 1.93, 0, -5.24, s * 78, () => {
        relief('pomone-flutes', flutes, 0, 0, 0.022, 0.3, 3.3, 1, plaster)
      })
      // The splayed jambs of the study and the dining room.
      for (const [z, turn] of [
        [-2.45, 1],
        [2.6, -1],
      ]) {
        box(s * 5.12, 0, z, 0.24, 3.3, 0.92, plaster)
        box(s * 5.11, 0, z, 0.26, 0.2, 0.94, plinth)
        group(s * 5.27, 0, z + turn * 0.49, turn > 0 ? 180 : 0, () =>
          relief('pomone-flutes', flutes, 0, 0, 0.022, 0.32, 3.3, 1, plaster),
        )
      }
    }
  })
  // The two rear corners: a gilded relief over the door of a small room.
  for (const s of both)
    along(corners[s < 0 ? 0 : 2], corners[s < 0 ? 1 : 3], (l) => {
      for (const e of both) {
        finish('coat', () => box(e * (l / 2 - 0.13), 0, -0.1, 0.26, 3.3, 0.2, plaster))
        pilaster(e * (l / 2 - 0.46), 0, -0.05, 0.4, 2.2)
        box(e * (l / 2 - 0.34), 0, -0.07, 0.68, 0.2, 0.2, plinth)
      }
      box(0, 2.2, -0.13, 2.45, 1.1, 0.1, 0x33271b)
      relief('pomone-dancers-' + s, () => pomoneReliefs(s), 0, 2.235, -0.075, 1, 1, 1, 0xffffff)
      // A short fringe under the panel.
      relief('pomone-fringe', fringe, 0, 2.2, -0.05, 1.62, 1, 1, 0xcdb98c)
    })
  // The front bay. The corners bow out round two flower beds, and the stairs
  // to the gallery rise in the towers. Seen on the plan alone.
  finish('coat', () => {
    for (const s of both) {
      box(s * 5.96, 0, 4.1, 1.98, 3.85, 0.16, plaster)
      box(s * 5.06, 0, 3.6, 0.12, 3.3, 1.1, plaster)
      box(s * 6.9, 0, 5.6, 0.12, 3.85, 3, plaster)
      box(s * 2.8, 0, 6.84, 0.42, 3.85, 0.16, plaster)
      box(s * 5.62, 0, 6.88, 2.5, 3.85, 0.1, plaster)
      box(s * 3.7, 3.0, 6.84, 1.42, 0.85, 0.16, plaster)
      box(s * 4.44, 0, 6.88, 0.12, 3, 0.1, plaster)
      relief(
        'pomone-bed-' + s,
        () => {
          const curve = (u: number, off: number): Point => {
            const a = (u * Math.PI) / 2
            return [s * (5.05 + (1.25 + off) * Math.sin(a)), 6.7 - (2.45 + off) * Math.cos(a)]
          }
          const wall = (r0: number, y0: number, r1: number, y1: number) =>
            sheet(
              24,
              1,
              (u, v) => {
                const [x, z] = curve(s > 0 ? u : 1 - u, r0 + (r1 - r0) * v)
                return [x, y0 + (y1 - y0) * v, z]
              },
              0xffffff,
            )
          return fuse(wall(0, 0, 0, 0.42), wall(0, 0.42, 0.14, 0.42), wall(0.14, 0.42, 0.14, 0.3))
        },
        0,
        0,
        0,
        1,
        1,
        1,
        stone,
      )
      // A mirror of daylight falls on the bed from the stair window.
      const roll = dice(s + 9)
      const bed: Seedling[] = [],
        leaves: Seedling[] = []
      for (let i = 0; i < 46; i++) {
        const a = (roll() * Math.PI) / 2,
          r = 0.24 + 0.42 * roll()
        const seedling = {
          x: s * Math.min(6.75, 5.05 + (1.25 + r) * Math.sin(a)),
          y: 0.3,
          z: Math.max(4.28, 6.7 - (2.45 + r) * Math.cos(a)),
          size: 0.8 + 0.3 * roll(),
          turn: roll() * 6.3,
          shade: 0.5,
        }
        if (i % 3) leaves.push(seedling)
        else bed.push({ ...seedling, colour: [0xf4e9d2, 0xe9b9b0, 0xf0d9a0][i % 3] })
      }
      box(s * 6.2, 0, 5.4, 1.25, 0.31, 2.4, 0x3b2f25)
      grow('foliage', leaves)
      grow('pelargonium', bed)
      stairs(s)
    }
    // Over and between the two doors, behind their glass.
    box(0, 3.0, 6.86, 5.2, 0.85, 0.1, plaster)
  })
  for (const x of [-2.36, 0.7, -0.7, 1.54, 2.36]) {
    const w = x === 1.54 ? 0.86 : Math.abs(x) > 2 ? 0.52 : 0.62
    extra.light(w, 2.86, 0.3, x, 0.07, 6.8, 0, true)
    // The lead of the doors against the day.
    relief('pomone-leads', leads, x, 0.07, 6.79, w, 2.86, 1, 0x3a322a)
  }
  extra.light(5.0, 4.2, 0.24, 0, 4.6, 6.78, 40)
}
// Bars and rising arcs, like those of the lights outside. Facing into the hall.
const leads = () => {
  const parts: T.BufferGeometry[] = []
  for (const x of [-0.49, -0.17, 0.17, 0.49]) parts.push(slab(x, 0, 0, 0.014, 1, 0.02, 0xffffff))
  for (const y of [0, 0.27, 0.72, 0.99]) parts.push(slab(0, y, 0, 1, 0.006, 0.02, 0xffffff))
  for (let k = 1; k < 6; k++)
    for (const s of both) {
      const line = Array.from({ length: 11 }, (_, i): [number, number] => {
        const a = (i / 10) * (Math.PI / 2)
        return [s * 0.5 * (k / 6) * Math.sin(a) ** 0.8, 0.28 + 0.43 * (1 - Math.cos(a)) * (0.4 + k / 10)]
      })
      parts.push(strap(line, 0.007, 0.012, 0xffffff))
    }
  return fuse(...parts)
}
const fringe = () => {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < 70; i++) {
    const g = new T.BoxGeometry(0.0085, 0.05, 0.008).translate((i + 0.5) / 70 - 0.5, -0.03, 0)
    parts.push(painted(g, i % 7 ? 0xffffff : 0x8c7a58))
  }
  parts.push(painted(new T.BoxGeometry(1, 0.012, 0.014)))
  return fuse(...parts)
}
// One flight in each tower, from two bowed steps in the hall.
function stairs(s: number) {
  const rise = 4.45 / 26
  for (const [k, w, z] of [
    [0, 1.85, 6.28],
    [1, 1.6, 6.55],
  ]) {
    relief(
      'pomone-bow-step',
      () => fuse(painted(new T.CylinderGeometry(0.5, 0.5, 1, 40, 1, false, Math.PI / 2, Math.PI))),
      s * 3.74,
      k * rise + rise / 2,
      z + 0.35,
      w,
      rise,
      0.9,
      0xe3d8c0,
    )
  }
  for (let k = 2; k < 13; k++) {
    box(s * 3.74, k * rise, 6.62 + 0.26 * (k - 2) + 0.14, 1.36, rise, 0.29, 0xe3d8c0)
    box(s * 3.74, (k + 1) * rise, 6.62 + 0.26 * (k - 2) + 0.13, 0.86, 0.012, 0.27, 0x7d3f35)
  }
  box(s * 3.02, 0, 8.2, 0.08, 4.4, 2.7, shadeSide)
  box(s * 4.46, 0, 8.2, 0.08, 4.4, 2.7, shadeSide)
  box(s * 3.74, 0, 9.5, 1.5, 4.6, 0.08, plaster)
  box(s * 3.74, 4.35, 8.2, 1.5, 0.08, 2.7, plaster)
}

// ------------------------------------------------------------ the lantern
// Four long faces and four shorter cuts, as outside.
const broad = 4.93,
  short = (broad * 2.95) / 5.3
const rim: Point[] = [
  [-short, -broad],
  [short, -broad],
  [broad, -short],
  [broad, short],
  [short, broad],
  [-short, broad],
  [-broad, short],
  [-broad, -short],
]
function octagon(fn: (side: number, l: number) => void) {
  for (let i = 0; i < 8; i++) along(rim[i], rim[(i + 1) % 8], (l) => fn(i, l))
}
function lantern(extra: Extras) {
  octagon((i, l) => {
    const cut = i % 2 === 1
    // Posts at the corners of the upper storey, a deep head and a curtain pole.
    finish('coat', () => {
      box(l / 2, 4.45, -0.06, 0.24, 3.7, 0.2, plaster, 22.5)
      box(0, 7.42, -0.07, l, 0.52, 0.1, plaster)
      box(0, 7.4, -0.05, l, 0.03, 0.14, 0xe6dabf)
      box(0, 7.94, -0.12, l, 0.2, 0.06, 0x2c241d)
      box(0, 8.1, -0.05, l, 0.045, 0.2, 0x8b795a)
    })
    beam(-l / 2 + 0.06, 8.0, 0.03, l / 2 - 0.06, 8.0, 0.03, 0.026, 0.026, 0xd8cdb4)
    // Dark rooms with drawn curtains behind the gallery.
    if (i !== 4) {
      box(0, 4.45, -0.42, l, 3.0, 0.06, [0x3b2a2c, 0x2f3130, 0x3a3024][i % 3])
      for (let k = 0; k < 9; k++)
        box((k - 4) * (l / 9), 4.46, -0.36, 0.13, 2.96, 0.06, k % 2 ? 0x4a3533 : 0x43302e)
      for (const s of both) box((s * l) / 6, 4.45, -0.31, 0.05, 2.97, 0.05, 0x7a6142)
    }
    // Leaves cast in low relief, silvered, up to the windows and between them.
    const half = cut ? 0.74 : 2.19
    const tile = 0.55
    const cover = (x0: number, x1: number, y0: number, y1: number) => {
      const nx = Math.max(1, Math.round((x1 - x0) / tile)),
        ny = Math.max(1, Math.round((y1 - y0) / tile))
      for (let a = 0; a < nx; a++)
        for (let b = 0; b < ny; b++)
          relief(
            'pomone-leaves-' + ((a * 2 + b + i) % 3),
            () => leaves((a * 2 + b + i) % 3),
            x0 + ((a + 0.5) * (x1 - x0)) / nx,
            y0 + (b * (y1 - y0)) / ny,
            0,
            (x1 - x0) / nx,
            (y1 - y0) / ny,
            1,
            0xffffff,
          )
    }
    const sill = 8.73,
      head = 10.11
    for (const [y, h] of [
      [8.12, 0.63],
      [10.1, 0.68],
    ])
      box(0, y, -0.03, l, h, 0.03, 0x756850)
    for (const s of both) box((s * (l / 2 + half)) / 2, 8.7, -0.03, l / 2 - half, 1.45, 0.03, 0x756850)
    cover(-l / 2, l / 2, 8.145, sill)
    for (const s of both) cover(s < 0 ? -l / 2 : half, s < 0 ? -half : l / 2, sill, head)
    cover(-l / 2, l / 2, head, 10.76)
    // Blinds let down over the glass, with an openwork hem.
    const blinds = cut
      ? [[0, 1.46]]
      : [
          [-1.1, 2.06],
          [1.1, 2.06],
        ]
    for (const [x, w] of blinds) {
      extra.light(w, 1.66, 0.09, x, 8.56, 0.045)
      extra.light(w + 0.05, 0.012, 0.7, x, 8.555, 0.05)
      const slots = Math.round(w / 0.075)
      for (let k = 0; k < slots; k++)
        extra.light(0.028, 0.1, 1.0, x + ((k + 0.5) / slots - 0.5) * w, 8.45, 0.045)
      for (const y of [8.44, 8.55]) extra.light(w, 0.014, 0.85, x, y, 0.046)
      for (const s of both) box(x + (s * (w + 0.03)) / 2, 8.44, 0.03, 0.02, 1.68, 0.03, 0xcdbb95)
    }
  })
  finish('coat', () => {
    // The lid of the lantern, with one step.
    relief('pomone-lid', () => level(rim, NaN, -1), 0, 10.76, 0, 1, 1, 1, 0xe6dcc6)
    for (let k = 0; k < 2; k++)
      octagon((_, l) => box(0, 10.68 - k * 0.06, 0.05 - k * 0.05, l, 0.08, 0.2, k ? plaster : 0xe9dfca))
  })
  // Upper rooms: outer walls and ceiling.
  for (let i = 0; i < 4; i++)
    group(0, 0, 0, i * 90, () => {
      box(0, 4.45, -6.93, 13.9, 3.6, 0.06, [0x7d6a4c, 0x6d5a50][i % 2])
    })
}
function leaves(seed: number) {
  const roll = dice(seed * 77 + 5)
  // Overlapping fronds, one size of leaf, each with a midrib and barbs.
  const fronds = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 0.382 + roll() * 0.1) % 1) - 0.5,
    y: (i + 0.5) / 34 - 0.12,
    a: (roll() - 0.5) * 2.1,
    l: 0.24 + 0.1 * roll(),
    z: 0.35 + 0.5 * roll(),
  }))
  const buds = Array.from({ length: 5 }, () => [roll() - 0.5, roll(), 0.02 + 0.012 * roll()])
  const height = (x: number, y: number) => {
    let h = 0.06
    for (const f of fronds)
      for (const wrap of [-1, 0, 1])
        for (const lift of [-1, 0, 1]) {
          const dx = x - f.x - wrap,
            dy = y - f.y - lift
          const u = (dx * Math.sin(f.a) + dy * Math.cos(f.a)) / f.l
          if (u < 0 || u > 1) continue
          const v = dx * Math.cos(f.a) - dy * Math.sin(f.a)
          const w = 0.047 * Math.sin(Math.PI * u ** 0.75)
          const q = Math.abs(v) / w
          if (q > 1) continue
          const barb = 0.5 + 0.5 * Math.sin((u * f.l - Math.abs(v) * 0.9) * 330)
          h = Math.max(h, f.z * (1 - 0.45 * q) * (0.72 + 0.28 * barb) + (q < 0.09 ? 0.12 : 0))
        }
    for (const [bx, by, r] of buds) {
      const d = Math.hypot(x - bx, y - by) / r
      if (d < 1) h = Math.max(h, 0.75 + 0.35 * Math.sqrt(1 - d * d))
    }
    return h
  }
  const n = 110
  const g = sheet(
    n,
    n,
    (u, v) => [u - 0.5, v, 0.02 * height(u - 0.5, v)],
    (x, y, z) => {
      const k = clamp(z / 0.02)
      return k > 0.95 ? 0xd2c5a6 : k > 0.55 ? 0xb9a886 : k > 0.25 ? 0xab9b7b : 0x958566
    },
  )
  return g
}

// ------------------------------------------------------------ the fountain
function fountain(extra: Extras) {
  finish('coat', () => {
    for (let k = 0; k < 4; k++)
      group(0, 0, 0, k * 90, () => {
        // Four benches of pale stone round the basin.
        box(0, 0, 1.06, 1.0, 0.09, 0.45, stone)
        box(0, 0.09, 1.055, 1.0, 0.27, 0.44, 0xddd0b5)
        box(0, 0.36, 1.055, 1.03, 0.055, 0.475, 0xe3d7be)
        box(0, 0.345, 1.06, 1.015, 0.015, 0.455, 0xc4b594)
        box(0, 0, 0.8, 1.12, 0.52, 0.09, stone)
        box(0, 0.52, 0.8, 1.14, 0.03, 0.13, 0xe3d7be)
      })
    for (let k = 0; k < 4; k++)
      group(0, 0, 0, 45 + k * 90, () => box(0, 0, 0.965, 0.5, 0.46, 0.08, stone))
  })
  // Gold mosaic lines the pool, as a description of 1925 says.
  relief('pomone-pool', pool, 0, 0.12, 0, 1, 1, 1, 0xffffff)
  extra.add(
    'glass',
    extra.glaze(
      new T.CircleGeometry(0.86, 8, Math.PI / 8).rotateX(-Math.PI / 2).translate(0, 0.4, 0),
      () => 0.05,
    ),
  )
  relief('pomone-tiers', tiers, 0, 0.14, 0, 1, 1, 1, 0xffffff)
  // The jet falls back in a few thin arcs.
  const roll = dice(4)
  for (let k = 0; k < 9; k++) {
    const a = roll() * 6.3,
      reach = 0.03 + 0.05 * roll(),
      top = 0.2 + 0.12 * roll()
    let last: V3 = [0, 1.19, 0]
    for (let i = 1; i <= 7; i++) {
      const t = i / 7
      const next: V3 = [reach * t * Math.sin(a), 1.19 + top * 4 * t * (1 - t), reach * t * Math.cos(a)]
      beam(...last, ...next, 0.0035, 0.0035, 0xf4f5f0)
      last = next
    }
  }
  // Fluted round planters fill the corners between the benches.
  for (let k = 0; k < 4; k++)
    group(0, 0, 0, 45 + k * 90, () => {
      relief('pomone-planter', planter, 0, 0, 1.23, 1, 1, 1, stone)
      drum(0, 0.36, 1.23, 0.3, 0.03, 0x2d241b, 16)
      const r = dice(31 + k)
      const box: Seedling[] = [],
        flowers: Seedling[] = [],
        hosta: Seedling[] = []
      for (let i = 0; i < 90; i++) {
        const y = 1 - (1.65 * (i + 0.5)) / 90,
          a = i * 2.39996
        const q = Math.sqrt(1 - y * y)
        const n = new T.Vector3(q * Math.cos(a), y, q * Math.sin(a))
        const s = 0.155 + 0.02 * r()
        box.push({
          x: n.x * s,
          y: 0.62 + n.y * s,
          z: 1.2 + n.z * s,
          size: 0.72 + 0.3 * r(),
          turn: r() * 6.3,
          tilt: n,
        })
      }
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * 6.283 + r() * 0.4
        const p = { x: 0.25 * Math.sin(a), y: 0.36, z: 1.23 + 0.25 * Math.cos(a), turn: r() * 6.3 }
        const tilt = new T.Vector3(0.5 * Math.sin(a), 1, 0.5 * Math.cos(a)).normalize()
        flowers.push({ ...p, size: 0.62 + 0.22 * r(), tilt, colour: i % 4 ? 0xfaf4df : 0xf3dc8c })
        relief(
          'pomone-hosta',
          hostaLeaf,
          0.24 * Math.sin(a + 0.3),
          0.37,
          1.23 + 0.24 * Math.cos(a + 0.3),
          0.9 + 0.35 * r(),
          0.8 + 0.5 * r(),
          0.9 + 0.4 * r(),
          [0xffffff, 0xdfe6cf, 0xeef0dc][i % 3],
          -((a + 0.3) * 180) / Math.PI,
        )
      }
      grow('box', box)
      grow('pelargonium', flowers)
      grow('foliage', hosta)
    })
}
const hostaLeaf = () =>
  sheet(
    8,
    9,
    (u, v) => {
      const w = 0.062 * Math.sin(Math.PI * clamp(v * 0.97 + 0.03) ** 0.7),
        q = u * 2 - 1
      return [q * w, 0.03 + 0.11 * Math.sin(v * 2.5) + 0.014 * q * q, 0.02 + 0.2 * v]
    },
    (x, _y, z) => (Math.abs(x) > 0.034 ? 0xd9dcb4 : Math.round(z * 90) % 2 ? 0x5f7a45 : 0x6c8850),
  )
const pool = () => {
  const roll = dice(12)
  const tones = [0xc79a3e, 0xd9b25a, 0xb0832f, 0xe6c878, 0x9d7a3a]
  const wall = sheet(
    96,
    12,
    (u, v) => {
      const a = u * 2 * Math.PI
      const r = 0.88 / Math.max(...[0, 1, 2, 3].map((k) => Math.abs(Math.cos(a - (k * Math.PI) / 4))))
      const inward = 1 - v
      return [
        -Math.sin(a) * r * (0.2 + 0.8 * Math.min(1, inward * 2)),
        inward < 0.5 ? 0 : (inward - 0.5) * 0.66,
        Math.cos(a) * r * (0.2 + 0.8 * Math.min(1, inward * 2)),
      ]
    },
    () => tones[Math.floor(roll() * 5)],
  )
  return wall
}
// Three cups of one veined stone, each with ten hollow sides and a thick rim.
const tiers = () => {
  const parts: T.BufferGeometry[] = []
  const sides = 16
  for (const [y0, y1, r0, r1, lipR] of [
    [0, 0.64, 0.19, 0.31, 0.355],
    [0.64, 0.9, 0.115, 0.2, 0.232],
    [0.9, 1.065, 0.07, 0.115, 0.138],
  ]) {
    const n = sides * 6
    const hollow = (u: number) => 1 - 0.035 * Math.abs(Math.sin(u * sides * Math.PI))
    const tone = (x: number, y: number, z: number) => {
      const w = Math.sin(y * 23 + 3 * Math.sin(x * 19 + z * 7) + z * 11)
      return w > 0.93 ? 0xa98d68 : w > 0.6 ? 0xc6ab83 : 0xd2b993
    }
    parts.push(
      sheet(
        n,
        14,
        (u, v) => {
          const a = u * 2 * Math.PI,
            r = (r0 + (r1 - r0) * (0.25 * v + 0.75 * v ** 2.6)) * hollow(u)
          return [r * Math.sin(a), y0 + (y1 - y0 - 0.045) * v, r * Math.cos(a)]
        },
        tone,
      ),
    )
    const edge: [number, number][] = [
      [r1, y1 - 0.045],
      [lipR, y1 - 0.038],
      [lipR, y1],
      [lipR * 0.88, y1],
      [lipR * 0.8, y1 - 0.05],
      [0, y1 - 0.05],
    ]
    for (let i = 1; i < edge.length; i++)
      parts.push(
        sheet(
          n,
          1,
          (u, v) => {
            const a = u * 2 * Math.PI,
              r = (edge[i - 1][0] + (edge[i][0] - edge[i - 1][0]) * v) * hollow(u)
            return [r * Math.sin(a), edge[i - 1][1] + (edge[i][1] - edge[i - 1][1]) * v, r * Math.cos(a)]
          },
          i === 5 ? 0x9aa39a : 0xdcc6a2,
        ),
      )
  }
  return fuse(...parts)
}
const planter = () => {
  const n = 26
  const body = sheet(
    n * 5,
    12,
    (u, v) => {
      const a = u * 2 * Math.PI
      const lobe = Math.abs(Math.sin(u * n * Math.PI)) ** 0.6
      const r = (0.215 + 0.155 * Math.sin(v * 1.35) ** 0.8) * (0.945 + 0.055 * lobe)
      return [r * Math.sin(a), 0.1 + 0.27 * v, r * Math.cos(a)]
    },
    0xffffff,
  )
  return fuse(
    turned(
      [
        [0.27, 0],
        [0.27, 0.075],
        [0.22, 0.1],
      ],
      40,
      0xf2ead8,
    ),
    body,
    turned(
      [
        [0.35, 0.365],
        [0.385, 0.375],
        [0.392, 0.4],
        [0.375, 0.418],
        [0.33, 0.418],
        [0.32, 0.36],
      ],
      52,
      0xffffff,
    ),
  )
}

// ------------------------------------------------------------ the showcases
const wood = 0x6d5238
function showcases(extra: Extras) {
  let seed = 0
  for (const z of [-1.77, 2.0])
    for (const x of [-1.89, 1.89]) group(x, 0, z, 45, () => showcase(extra, seed++))
}
const festoon = () => {
  // A lunette heaped with fruit inside a double rim.
  const roll = dice(8)
  const fruit = Array.from({ length: 46 }, () => {
    const a = Math.PI * roll(),
      r = 0.8 * Math.sqrt(roll())
    return [r * Math.cos(a), -r * Math.sin(a), 0.1 + 0.08 * roll()]
  })
  const n = 46
  return sheet(
    n,
    24,
    (u, v) => {
      const a = Math.PI * u,
        r = 1 - v
      const x = Math.cos(Math.PI - a) * r,
        y = -Math.sin(a) * r
      let h = 0.12
      if (r > 0.8) h = 0.35 + 0.25 * Math.abs(Math.sin((r - 0.8) * 31))
      else
        for (const [fx, fy, fr] of fruit) {
          const d = Math.hypot(x - fx, y - fy) / fr
          if (d < 1) h = Math.max(h, 0.25 + 0.75 * Math.sqrt(1 - d * d))
        }
      return [x * 0.105, y * 0.135, 0.022 * h]
    },
    (_x, _y, z) => (z > 0.017 ? 0x9c7b4a : z > 0.01 ? 0x6b5233 : 0x2e2419),
  )
}
const tassel = () =>
  sheet(
    24,
    20,
    (u, v) => {
      const a = u * 6.283
      const r = 0.017 * (0.9 + 0.12 * Math.sin(v * 63)) * (v < 0.06 ? 0.8 : 1)
      return [r * Math.sin(a), -0.2 + 0.2 * v, r * Math.cos(a)]
    },
    (_x, y) => (Math.round(y * 100) % 2 ? 0x92754a : 0x5f4a30),
  )
const rosette = () => {
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 14; k++) {
    const inner = k >= 8,
      a = k * (inner ? 1.047 : 0.785)
    const l = inner ? 0.028 : 0.048
    parts.push(
      sheet(
        4,
        5,
        (u, v) => {
          const w = (u - 0.5) * 0.03 * Math.sin(Math.PI * (v * 0.85 + 0.08)),
            q = v * l
          return [
            q * Math.cos(a) - w * Math.sin(a),
            q * Math.sin(a) + w * Math.cos(a),
            (inner ? 0.014 : 0.004) + 0.018 * Math.sin(v * 2.2),
          ]
        },
        inner ? 0xa8854e : 0x7a5e38,
      ),
    )
  }
  return fuse(...parts, painted(new T.SphereGeometry(0.012, 10, 8).translate(0, 0, 0.02), 0xc4a062))
}
function showcase(extra: Extras, seed: number) {
  const w = 0.69,
    h = w / 2
  finish('timber', () => {
    for (const a of both)
      for (const b of both) {
        box(a * (h - 0.018), 0.05, b * (h - 0.018), 0.034, 0.77, 0.034, wood)
        drum(a * (h - 0.018), 0, b * (h - 0.018), 0.013, 0.06, bronze, 8)
        box(a * (h - 0.014), 0.86, b * (h - 0.014), 0.03, 0.89, 0.03, wood)
        relief('pomone-tassel', tassel, a * (h - 0.004), 0.8, b * (h - 0.004), 1, 1, 1, 0xffffff)
      }
    // Foot, floor and the stepped lid with its cut corners.
    box(0, 0.8, 0, w + 0.03, 0.035, w + 0.03, wood)
    box(0, 0.835, 0, w + 0.012, 0.03, w + 0.012, 0x7a5e41)
    box(0, 1.745, 0, w + 0.014, 0.05, w + 0.014, wood)
    box(0, 1.795, 0, w + 0.05, 0.022, w + 0.05, 0x7a5e41)
    box(0, 1.817, 0, w - 0.02, 0.022, w - 0.02, wood)
    box(0, 1.839, 0, w - 0.1, 0.02, w - 0.1, 0x7a5e41)
  })
  for (let k = 0; k < 4; k++)
    group(0, 0, 0, k * 90, () => {
      for (const x of [-0.21, 0, 0.21])
        relief('pomone-festoon', festoon, x, 0.8, h - 0.012, 1, 1, 1, 0xffffff)
      box(0, 0.785, h - 0.014, w - 0.05, 0.016, 0.02, bronze)
      // Two pairs of crossed rods, each with a flower where they meet.
      for (const [z, y] of [
        [h - 0.03, 0.4],
        [h - 0.1, 0.44],
      ]) {
        beam(-0.31, 0.1, z, 0.31, 0.72, z, 0.0085, 0.0085, 0x5a4a3a)
        beam(0.31, 0.1, z, -0.31, 0.72, z, 0.0085, 0.0085, 0x5a4a3a)
        relief('pomone-rosette', rosette, 0, y - 0.0, z + 0.006, 1, 1, 1, 0xffffff)
      }
      box(0, 0.085, h - 0.02, w - 0.06, 0.012, 0.012, iron)
      extra.pane(w - 0.05, 0.88, 0, 0.865, h - 0.01)
    })
  // A brass column with its brackets carries two plate glass shelves.
  drum(0, 0.865, 0, 0.012, 0.88, brass, 12)
  for (const y of [1.14, 1.42]) {
    drum(0, y - 0.03, 0, 0.02, 0.03, brass, 12)
    for (const turn of [45, 135]) box(0, y - 0.014, 0, 0.78, 0.01, 0.012, brass, turn)
    extra.add(
      'glass',
      extra.glaze(new T.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2).translate(0, y, 0), () => 0.03),
    )
    for (const turn of [0, 90, 180, 270])
      group(0, 0, 0, turn, () => box(0, y - 0.004, 0.31, 0.62, 0.008, 0.003, 0x6f8b7f))
  }
  goods(seed)
}

// Wares of the Atelier: tureens, vases, cut glass, tea sets, plates and
// framed miniatures. Shapes follow the photograph, their decoration is guessed.
const band = (tones: number[], at: number[]) => (_x: number, y: number) => {
  let i = 0
  while (i < at.length && y > at[i]) i++
  return tones[i % tones.length]
}
const wares: Record<string, () => T.BufferGeometry> = {
  tureen: () =>
    vase(
      [
        [0, 0],
        [0.045, 0],
        [0.03, 0.02],
        [0.075, 0.05],
        [0.09, 0.085],
        [0.088, 0.1],
        [0.092, 0.104],
        [0.07, 0.13],
        [0.02, 0.15],
        [0.01, 0.16],
        [0.018, 0.172],
        [0, 0.184],
      ],
      28,
      band([0x9fb0c0, 0xf4eee0, 0x3f5878, 0xf4eee0, 0x3f5878], [0.02, 0.078, 0.092, 0.14]),
    ),
  urn: () =>
    vase(
      [
        [0, 0],
        [0.04, 0],
        [0.026, 0.02],
        [0.07, 0.08],
        [0.078, 0.14],
        [0.05, 0.19],
        [0.034, 0.21],
        [0.05, 0.225],
        [0.03, 0.25],
        [0.006, 0.262],
        [0.012, 0.275],
        [0, 0.286],
      ],
      28,
      band([0xd8a24a, 0xf2ebdc, 0x9e3f38, 0xf2ebdc, 0xd8a24a], [0.02, 0.1, 0.13, 0.2]),
    ),
  crystal: () =>
    fuse(
      turned(
        [
          [0.03, 0],
          [0.045, 0.02],
          [0.082, 0.07],
          [0.078, 0.11],
          [0.055, 0.135],
          [0.07, 0.15],
        ],
        14,
        0xb9c4bd,
      ),
    ),
  decanter: () =>
    vase(
      [
        [0, 0],
        [0.05, 0],
        [0.062, 0.03],
        [0.055, 0.075],
        [0.016, 0.115],
        [0.013, 0.17],
        [0.02, 0.18],
        [0.009, 0.186],
        [0.021, 0.21],
        [0, 0.232],
      ],
      18,
      0xaebab4,
    ),
  goblet: () =>
    vase(
      [
        [0, 0],
        [0.026, 0.001],
        [0.004, 0.01],
        [0.004, 0.06],
        [0.024, 0.08],
        [0.03, 0.105],
        [0.027, 0.135],
      ],
      16,
      0xc3ccc5,
    ),
  jar: () =>
    vase(
      [
        [0, 0],
        [0.04, 0],
        [0.07, 0.035],
        [0.072, 0.065],
        [0.05, 0.095],
        [0.03, 0.1],
        [0.034, 0.112],
        [0.012, 0.125],
        [0, 0.135],
      ],
      26,
      band([0x2b2a30, 0x5a3b30, 0x2b2a30, 0xb08a4a], [0.03, 0.05, 0.096]),
    ),
  cup: () =>
    fuse(
      vase(
        [
          [0, 0],
          [0.055, 0.002],
          [0.066, 0.01],
          [0.03, 0.008],
        ],
        24,
        0xf2ebdc,
      ),
      vase(
        [
          [0.02, 0.01],
          [0.034, 0.03],
          [0.04, 0.055],
          [0.036, 0.055],
        ],
        24,
        band([0xf6f0e2, 0x6d86a0, 0xf6f0e2], [0.036, 0.044]),
      ),
      strap(
        [
          [0.036, 0.048],
          [0.056, 0.046],
          [0.054, 0.028],
          [0.032, 0.024],
        ],
        0.005,
        0.006,
        0xf6f0e2,
      ),
    ),
  teapot: () =>
    fuse(
      vase(
        [
          [0, 0],
          [0.04, 0],
          [0.07, 0.035],
          [0.066, 0.07],
          [0.04, 0.092],
          [0.036, 0.096],
          [0.01, 0.108],
          [0.012, 0.12],
          [0, 0.127],
        ],
        26,
        band([0xf6f0e2, 0x6d86a0, 0xf6f0e2, 0x6d86a0], [0.044, 0.058, 0.11]),
      ),
      strap(
        [
          [0.058, 0.03],
          [0.09, 0.045],
          [0.104, 0.085],
        ],
        0.015,
        0.014,
        0xf6f0e2,
      ),
      strap(
        [
          [-0.05, 0.078],
          [-0.088, 0.08],
          [-0.092, 0.045],
          [-0.058, 0.03],
        ],
        0.008,
        0.01,
        0xf6f0e2,
      ),
    ),
  plate: () =>
    turned(
      [
        [0, 0.004],
        [0.075, 0.004],
        [0.082, 0.008],
        [0.12, 0.018],
        [0.122, 0.02],
      ],
      36,
      (x, _y, z) => {
        const r = Math.hypot(x, z)
        return r > 0.114 ? 0xb8913f : r > 0.098 && r < 0.108 ? 0x54708c : 0xf4eee0
      },
    ),
}
const shelves: [string, number, number, number][][][] = [
  // Left front: decorated faience above, glasses, dark jars and plates below.
  [
    [
      ['jar', -0.2, 0.12, 1.15],
      ['cup', -0.04, 0.23, 1],
      ['tureen', 0, -0.2, 0.85],
      ['plate', 0.08, 0.1, 1.15],
      ['plate', 0.08, 0.1, 1.05],
      ['jar', 0.18, -0.16, 0.95],
      ['tureen', 0.2, 0.18, 0.7],
      ['plate', -0.12, -0.16, 0.9],
    ],
    [
      ['decanter', -0.16, 0.12, 0.9],
      ['decanter', 0.1, -0.1, 1],
      ['goblet', -0.02, 0.2, 1],
      ['goblet', 0.06, 0.18, 1],
      ['goblet', 0.14, 0.2, 1],
      ['goblet', 0.21, 0.1, 1],
      ['goblet', -0.24, -0.1, 1],
      ['goblet', -0.2, -0.2, 0.9],
      ['crystal', 0.2, -0.18, 0.8],
    ],
    [
      ['tureen', -0.17, 0.1, 1.1],
      ['urn', 0.14, 0.12, 1.05],
      ['jar', 0, 0.21, 0.8],
      ['crystal', 0.21, -0.17, 0.9],
      ['tureen', 0.06, -0.16, 0.9],
      ['goblet', -0.2, -0.16, 1.1],
    ],
  ],
  // Right front: a tea set, framed miniatures and cut glass.
  [
    [
      ['teapot', 0, 0.02, 1],
      ['cup', -0.2, 0.16, 1],
      ['cup', -0.1, 0.22, 1],
      ['cup', 0.09, 0.21, 1],
      ['cup', 0.21, 0.13, 1],
      ['cup', -0.22, -0.06, 1],
      ['jar', 0.18, -0.12, 0.7],
      ['cup', 0, -0.2, 1],
    ],
    [
      ['jar', 0, 0.02, 1.25],
      ['cup', 0.2, -0.1, 1],
      ['cup', 0.2, -0.22, 1],
      ['tureen', -0.02, -0.21, 0.8],
      ['plate', -0.17, -0.15, 0.7],
    ],
    [
      ['crystal', -0.17, 0.1, 1.05],
      ['tureen', 0.02, 0.06, 1.15],
      ['crystal', 0.19, 0.1, 0.95],
      ['crystal', 0, -0.19, 1.2],
    ],
  ],
]
function goods(seed: number) {
  const rows = shelves[(seed === 2 ? 0 : seed === 3 ? 1 : seed + 1) % 2]
  const swing = seed * 90
  group(0, 0, 0, swing, () => {
    rows.forEach((row, i) => {
      const y = [0.866, 1.141, 1.421][i]
      row.forEach(([kind, x, z, s], k) =>
        relief(
          'pomone-ware-' + kind,
          wares[kind],
          x,
          y + (kind === 'plate' && k === 2 ? 0.02 : 0),
          z,
          s,
          s,
          s,
          [0xffffff, 0xf4efe4, 0xf2e6d8][(k + seed) % 3],
          k * 67,
        ),
      )
      if (rows === shelves[1] && i === 1)
        for (const [x, z, turn] of [
          [-0.15, 0.16, -28],
          [-0.05, 0.2, -10],
          [0.09, 0.19, 14],
          [0.18, 0.12, 34],
        ])
          group(x, y, z, turn, () => {
            box(0, 0.002, 0, 0.09, 0.12, 0.008, 0xb08d4c, 0, -0.25)
            box(0, 0.014, 0.006, 0.066, 0.094, 0.006, [0x4a5a58, 0x6a4038, 0x55603f][k3(x)], 0, -0.25)
          })
    })
  })
}
const k3 = (x: number) => Math.abs(Math.round(x * 100)) % 3

// ------------------------------------------------------------ on the gallery
// A tube through elliptic rings [y, half width, half depth, x, z].
function body(rings: number[][], folds: number, depth: number, paint: Parameters<typeof sheet>[3]) {
  return sheet(
    56,
    rings.length * 5,
    (u, v) => {
      const t = v * (rings.length - 1),
        i = Math.min(rings.length - 2, Math.floor(t)),
        f = ease(0, 1, t - i)
      const [y, w, d, cx, cz] = rings[i].map((a, k) =>
        k === 0 ? a + (rings[i + 1][0] - a) * (t - i) : a + (rings[i + 1][k] - a) * f,
      )
      const a = u * 6.28318
      const pleat = 1 + depth * (1 - v) * Math.sin(a * folds + 2 * Math.sin(a * 3))
      return [cx + w * pleat * Math.sin(a), y, cz + d * pleat * Math.cos(a)]
    },
    paint,
  )
}
const skin = 0xe2c4a2
function bust(x: number, cap: number) {
  const head = model(
    (a, y, z) => {
      const parts = [
        ball([x, 1.6, 0.015], 0.098, [0.8, 1.16, 0.96])(a, y, z),
        limb([x, 1.36, -0.02], [x, 1.52, 0], 0.052, 0.045)(a, y, z),
        ball([x, 1.57, 0.112], 0.014, [0.8, 1.6, 1])(a, y, z),
        limb([x - 0.17, 1.35, -0.02], [x + 0.17, 1.35, -0.02], 0.05)(a, y, z),
      ]
      let d = parts[0]
      for (const e of parts.slice(1)) {
        const h = Math.max(0.05 - Math.abs(d - e), 0) / 0.05
        d = Math.min(d, e) - h * h * 0.05 * 0.25
      }
      return d
    },
    [x - 0.25, 1.28, -0.14],
    [x + 0.25, 1.75, 0.16],
    54,
    (a, y, z) => {
      const back = y > 1.6 + (z > 0.05 ? 0.05 : 0) || (z < 0.0 && y > 1.52)
      if (back) return cap
      return z > 0.06 && y < 1.55 && y > 1.535 && Math.abs(a - x) < 0.022 ? 0xa04a3e : skin
    },
  )
  return head
}
const arms = (x: number, bent: boolean, tone: number) => {
  const parts: T.BufferGeometry[] = []
  for (const s of both) {
    const elbow: V3 = bent && s < 0 ? [x - 0.36, 1.13, -0.06] : [x + s * 0.24, 1.08, -0.01]
    const hand: V3 = bent && s < 0 ? [x - 0.17, 0.98, 0.06] : [x + s * 0.23, 0.83, 0.08]
    const f = [limb([x + s * 0.18, 1.35, -0.01], elbow, 0.045, 0.036), limb(elbow, hand, 0.036, 0.026)]
    const lo: V3 = [Math.min(elbow[0], hand[0], x + s * 0.18) - 0.07, 0.76, -0.14],
      hi: V3 = [Math.max(elbow[0], hand[0], x + s * 0.18) + 0.07, 1.43, 0.16]
    parts.push(model((a, y, z) => Math.min(f[0](a, y, z), f[1](a, y, z)), lo, hi, 36, tone))
  }
  return parts
}
// Dresses of 1925 hang straight from the shoulder to a low waist.
const straight = (hem: number, wide: number) => [
  [hem, 0.21 * wide, 0.17 * wide, 0, 0],
  [0.8, 0.205 * wide, 0.16 * wide, 0, 0],
  [0.92, 0.2 * wide, 0.15 * wide, 0, 0],
  [1.1, 0.178 * wide, 0.13 * wide, 0, 0],
  [1.28, 0.19 * wide, 0.125 * wide, 0, 0],
  [1.37, 0.17 * wide, 0.09 * wide, 0, -0.01],
  [1.41, 0.07 * wide, 0.06 * wide, 0, -0.02],
]
const legs = () =>
  both.map((s) =>
    body(
      [
        [0, 0.04, 0.09, s * 0.08, 0.04],
        [0.07, 0.035, 0.05, s * 0.08, 0],
        [0.3, 0.052, 0.055, s * 0.08, 0],
        [0.6, 0.055, 0.055, s * 0.08, 0],
      ],
      1,
      0,
      (_x, y) => (y < 0.08 ? 0x2a2220 : 0xcfae88),
    ),
  )
const models: (() => T.BufferGeometry)[] = [
  // Lamé evening dress, one hand on the hip, bare arms.
  () =>
    fuse(
      ...legs(),
      body(straight(0.42, 0.96), 15, 0.05, (x, y, z) => {
        const q = Math.sin(x * 62 + 2 * Math.sin(y * 21)) * Math.sin(y * 44 + z * 30)
        return q > 0.35 ? 0xdcc487 : q < -0.4 ? 0x7e6b4c : 0xb39c68
      }),
      bust(0, 0x3a2a20),
      ...arms(0, true, skin),
    ),
  // White beaded blouse.
  () =>
    fuse(
      ...legs(),
      body(straight(0.46, 1), 20, 0.03, (x, y, z) =>
        Math.sin(x * 95 + z * 60) * Math.sin(y * 88) > 0.86 ? 0xc6b391 : 0xf1ead9,
      ),
      bust(0, 0xcdb48f),
      ...arms(0, false, 0xefe7d5),
    ),
  // A plain long coat with a turned collar.
  () =>
    fuse(
      ...legs(),
      body(straight(0.34, 1.12), 7, 0.05, 0xb9a487),
      bust(0, 0xc9ae88),
      ...arms(0, false, 0xb9a487),
      body(
        [
          [1.3, 0.2, 0.14, 0, -0.01],
          [1.4, 0.13, 0.11, 0, -0.02],
          [1.45, 0.085, 0.085, 0, -0.03],
        ],
        1,
        0,
        0xa8927a,
      ),
    ),
  // Full printed skirt and a dark fur cape.
  () =>
    fuse(
      ...legs(),
      body(
        [
          [0.3, 0.33, 0.29, 0, 0],
          [0.6, 0.29, 0.25, 0, 0],
          [0.95, 0.21, 0.17, 0, 0],
          [1.15, 0.17, 0.13, 0, 0],
          [1.3, 0.16, 0.12, 0, 0],
        ],
        13,
        0.09,
        (x, y, z) => {
          const a = Math.atan2(x, z) * 13,
            row = y * 13 + 0.5 * Math.floor(a / 1.57)
          const q = Math.sin(a) + 1.1 * Math.sin(row * 2.6)
          return q > 0.7 ? 0x3e3a3c : q > 0.15 ? 0xa56a52 : 0xe6d6b6
        },
      ),
      bust(0, 0x4a3426),
      body(
        [
          [1.06, 0.27, 0.21, 0, 0],
          [1.2, 0.3, 0.23, 0, 0],
          [1.34, 0.24, 0.18, 0, 0],
          [1.43, 0.12, 0.12, 0, -0.01],
        ],
        31,
        0.035,
        (x, y, z) => (Math.sin(y * 70 + Math.sin(x * 40 + z * 30)) > 0 ? 0x2d2320 : 0x40322c),
      ),
    ),
]
function above() {
  // Five figures turned to one another and a tall basket of flowers. Those
  // out of the photograph, at the front, are left out.
  for (const [k, u, back, turn] of [
    [2, 0.905, 0.5, 140],
    [0, 0.945, 0.45, 100],
    [1, 0.965, 0.72, 195],
    [2, 0.99, 0.62, 175],
    [3, 0.057, 0.6, 160],
  ]) {
    const [x, z] = ring.at(u, lip + back)
    relief('pomone-figure-' + k, models[k], x, 4.45, z, 1, 1, 1, 0xffffff, turn)
    drum(x, 4.45, z, 0.17, 0.02, 0x5a4634, 20)
  }
  const [x, z] = ring.at(0.022, lip + 0.62)
  drum(x, 4.45, z, 0.24, 0.05, 0x3b2c22, 20)
  drum(x, 4.5, z, 0.05, 0.42, 0x3b2c22, 12)
  relief('pomone-basket', basket, x, 4.9, z, 1, 1, 1, 0xffffff)
  const roll = dice(17)
  const blossom: Seedling[] = []
  for (let i = 0; i < 60; i++) {
    const t = i / 60,
      a = i * 2.4,
      r = 0.07 + 0.2 * Math.sin(Math.PI * (0.15 + 0.8 * t)) * (0.6 + 0.4 * roll())
    blossom.push({
      x: x + r * Math.sin(a),
      y: 5.1 + 0.98 * t,
      z: z + r * Math.cos(a),
      size: 0.6 + 0.3 * roll(),
      turn: roll() * 6.3,
      tilt: new T.Vector3(Math.sin(a), 0.5 + t, Math.cos(a)).normalize(),
      colour: i % 5 ? 0xf0b7b4 : 0xf6ded6,
    })
  }
  grow('pelargonium', blossom)
}
const basket = () =>
  sheet(
    60,
    14,
    (u, v) => {
      const a = u * 6.28318
      const weave = 0.006 * Math.sin(a * 30) * Math.sin(v * 44)
      const r = 0.12 + 0.05 * v + weave
      return [r * Math.sin(a), 0.24 * v, r * Math.cos(a)]
    },
    (_x, y) => (Math.round(y * 60) % 2 ? 0x8a6a42 : 0x6d5233),
  )

// Ropes keep visitors in the hall, as in the photograph.
export function rope(p: Point, q: Point, y = 0.72, sag = 0.16) {
  const n = 14
  let last: V3 = [p[0], y, p[1]]
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const next: V3 = [p[0] + (q[0] - p[0]) * t, y - sag * 4 * t * (1 - t), p[1] + (q[1] - p[1]) * t]
    beam(...last, ...next, 0.02, 0.02, 0x7c5a3a)
    last = next
  }
  for (const [x, z] of [p, q]) oval(x, y - 0.03, z, 0.05, 0.06, 0.05, brass)
}

// Place everything in the kit. The workshop runs this too, for the shapes alone.
export function pomoneInside() {
  const extra = new Extras()
  group(0, pomoneFront.landing, 0, 0, () => {
    // The mosaic, one repeat to 2.5 m, inside a border of pale slabs.
    const floor = new T.ShapeGeometry(
      new T.Shape(hallOutline().map(([x, z]) => new T.Vector2(x, -z))),
    ).rotateX(-Math.PI / 2)
    const at = floor.attributes.position,
      uv = floor.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 2.5 + 0.2, -at.getZ(i) / 2.5 + 0.35)
    extra.add('floor', floor.translate(0, 0.012, 0))
    finish('marble', () => {
      for (const i of [0, 1, 2, 3, 7])
        along(corners[i], corners[(i + 1) % 8], (l) => box(0, -0.01, 0.13, l, 0.0285, 0.27, 0xd9cdb4))
      box(0, -0.01, 6.6, 5.3, 0.0285, 0.42, 0xd9cdb4)
    })
    gallery()
    walls(extra)
    lantern(extra)
    fountain(extra)
    showcases(extra)
    above()
    pomoneRooms(extra)
    rope([-1.9, -5.3], [1.9, -5.3], 0.72, 0.2)
    for (const s of both) {
      rope([s * 5.2, -1.95], [s * 5.2, 2.1], 0.72, 0.28)
      rope([s * 3.42, -4.62], [s * 4.58, -3.42], 0.72, 0.12)
    }
  })
  return extra
}
export function pomoneHall(
  scene: T.Object3D,
  frame: T.Matrix4,
  pictures: { floor: T.Texture; rooms: T.Texture },
) {
  within(frame, () => pomoneInside().finish(scene, pictures))
}
