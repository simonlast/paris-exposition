import * as T from 'three'
import { beam as strut, both, box as part, drum, finish, group, placement } from './kit.ts'

// Éditions Albert Lévy, plot 55, a wooden house on tall posts over the low
// quay. One solution fits its front in A45420S, its west side in A73764X and
// its roof in the photograph from the air, to about 12 cm: it stands parallel
// to the quay. Within the house x runs east along the front, y up from the
// street and z inland from the wall, all in metres read off those plates.
// The east side, the back and the bridge to the street are inferred.
const stands = { x: -60.19, z: 68.45, bearing: -5.71 }
const east = 5.2,
  west = -5.7,
  mid = (east + west) / 2,
  wide = east - west,
  deep = 10.5,
  floor = 0.64,
  ground = -6.3
const log = 0x978d7c,
  grey = 0x9a958b,
  board = 0xaeaaa1,
  shadow = 0x413c38,
  slate = 0x474a52,
  fresh = 0xb9a07a,
  pale = 0xe9dfc9,
  glass = 0x30363a
// Left to its colour, grey wood would be laid out in courses like stone.
function box(...a: Parameters<typeof part>) {
  finish('timber', () => part(...a))
}
const beam = (...a: Parameters<typeof strut>) => finish('timber', () => strut(...a))
const plain = (...a: Parameters<typeof part>) => finish('paint', () => part(...a))

// A45420S x=150…536, y=535…619. Condensed block capitals, without
// accents on the photographic lettering. Units are twentieths of cap height.
const glyphs: Record<string, string> = {
  E: '0,0 11,0 11,4 5,4 5,8 10,8 10,12 5,12 5,16 11,16 11,20 0,20',
  D: '0,0 7,0 11,2 13,6 13,14 11,18 7,20 0,20;5,4 5,16 7,16 8,14 8,6 7,4',
  I: '0,0 5,0 5,20 0,20',
  T: '4,0 9,0 9,16 13,16 13,20 0,20 0,16 4,16',
  O: '0,6 2,2 5,0 9,0 12,2 14,6 14,14 12,18 9,20 5,20 2,18 0,14;5,6 5,14 6,16 8,16 9,14 9,6 8,4 6,4',
  N: '0,0 4,0 4,10 9,0 13,0 13,20 9,20 9,10 4,20 0,20',
  S: '0,2 4,0 9,0 12,3 12,8 5,14 5,15 6,16 11,15 12,19 9,20 4,20 0,17 0,12 7,6 7,5 6,4 1,5',
  A: '0,0 5,0 6,4 10,4 11,0 16,0 11,20 5,20;6,8 8,16 10,8',
  L: '0,0 11,0 11,4 5,4 5,20 0,20',
  B: '0,0 9,0 13,3 13,8 11,11 13,13 13,17 10,20 0,20;5,4 5,8 8,8 8,4;5,12 5,16 8,16 8,12',
  R: '0,0 5,0 5,7 9,0 14,0 10,8 13,11 13,17 10,20 0,20;5,12 5,16 8,16 8,12',
  V: '5,0 11,0 16,20 11,20 8,8 5,20 0,20',
  Y: '5,0 10,0 10,8 15,20 10,20 7.5,14 5,20 0,20 5,8',
}
function heading(scene: T.Scene) {
  const shapes: T.Shape[] = []
  let x = 0
  for (const ch of 'EDITIONS ALBERT LEVY') {
    if (ch === ' ') {
      x += 5
      continue
    }
    const [contour, ...holes] = glyphs[ch].split(';').map((path) =>
      path.split(' ').map((pair) => {
        const [u, v] = pair.split(',').map(Number)
        return new T.Vector2(u + x, v)
      }),
    )
    const shape = new T.Shape(contour)
    for (const hole of holes) shape.holes.push(new T.Path(hole))
    shapes.push(shape)
    x = Math.max(...contour.map((p) => p.x)) + 1.6
  }
  const g = new T.ExtrudeGeometry(shapes, {
    depth: 1.2,
    bevelSegments: 1,
    bevelSize: 0.12,
    bevelThickness: 0.14,
  })
  g.center().scale(9.5 / x, 0.0345, 0.042)
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xdcd8d0, roughness: 0.65 }))
  const at = new T.Matrix4().makeRotationY(Math.PI).setPosition(0.08, 4.965, -0.02)
  mesh.applyMatrix4(placement().multiply(at))
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}

// A73764X, x2190–2472, y825–861. Two depths of dark framing show through the
// high band of the side wall, and the trees beyond.
function clerestory(scene: T.Scene) {
  const panes = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({
      color: 0x252c33,
      roughness: 0.15,
      metalness: 0.025,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    2,
  )
  panes.userData.customFinish = true
  panes.name = 'Hall clerestory'
  panes.receiveShadow = true
  ;[east, west].forEach((x, i) =>
    panes.setMatrixAt(
      i,
      placement().multiply(
        new T.Matrix4().makeScale(0.018, 1.3, deep - 0.3).setPosition(x, 4.9, deep / 2),
      ),
    ),
  )
  scene.add(panes)
}

// Round trunks at the four corners stand on the quay and carry the roof. The
// others stop under the floor.
function posts() {
  finish('timber', () => {
    for (const x of [east, west]) {
      for (const z of [0, deep]) drum(x, ground, z, 0.24, 5.76 - ground, log, 14, 0.94)
      for (const z of [3.55, 6.92]) drum(x, ground, z, 0.17, -ground, log, 10, 0.95)
    }
    drum(0, ground, 0, 0.21, 0.13 - ground, log, 12, 0.95)
    drum(0, ground, deep, 0.21, 0.13 - ground, log, 12, 0.95)
  })
  // A73764X: two long braces cross near z 6.2 over a girder, and run up
  // under the floor. A45420S shows the same frame behind the east side.
  for (const x of [east, west]) {
    beam(x - 0.09, -1.8, 8.6, x - 0.09, 0.16, 3.47, 0.13, 0.2, shadow)
    beam(x + 0.09, -1.82, 4.0, x + 0.09, 0.16, 8.93, 0.13, 0.2, shadow)
    box(x, -1.95, 5.2, 0.16, 0.24, 7.2, grey)
    box(x, 0.13, deep / 2, 0.3, 0.51, deep, grey)
    beam(x, -1.6, 0.1, x, 0.1, 2.1, 0.13, 0.18, shadow)
  }
  // The girder and brace under the front, to the post in the middle.
  box(2.6, -1.95, 0.05, 5.1, 0.24, 0.16, grey)
  beam(4.9, -1.5, 0.1, 2.9, 0.1, 0.1, 0.13, 0.18, shadow)
  box(mid - 0.1, 0.13, 0, wide + 1.1, 0.51, 0.34, grey)
  box(mid, 0.13, deep, wide + 0.6, 0.51, 0.34, grey)
  for (let z = 0.9; z < deep - 0.4; z += 0.95) box(mid, 0.34, z, wide, 0.24, 0.1, shadow)
  box(mid, 0.58, deep / 2, wide + 0.1, 0.06, deep + 0.1, grey)
}

// The front under the row of lamps: a dark board with upright laths behind the
// letters, then pale wallboard around three openings.
function front() {
  box(0.08, 4.25, 0.12, 9.56, 1.5, 0.08, slate)
  for (let i = 0; i <= 13; i++) box(4.62 - i * 0.7, 4.25, 0.07, 0.035, 1.5, 0.035, 0x26282d)
  box(0.08, 4.2, 0.05, 9.56, 0.09, 0.12, grey)
  // Narrow boards beside the western trunk, and a slip beside the eastern.
  box(-4.96, floor, 0.06, 0.42, 5.1, 0.12, log)
  box(4.93, floor, 0.1, 0.12, 5.1, 0.12, log)
  const wall = (a: number, b: number, low: number, high: number) =>
    plain((a + b) / 2, low, 0.14, b - a, high - low, 0.1, board)
  wall(3.72, 4.95, 3.1, 4.25)
  wall(1.75, 3.72, floor, 4.25)
  wall(-3.55, -1.62, floor, 4.25)
  wall(-4.78, -3.55, 3.15, 4.25)
  // Seams of the wallboard.
  for (const x of [3.72, -3.55]) plain(x, 3.12, 0.085, 0.012, 1.1, 0.012, 0x7f7a71)
  for (const [x, w] of [
    [2.73, 1.94],
    [-2.6, 1.9],
  ])
    plain(x, 3.1, 0.085, w, 0.012, 0.012, 0x8d887e)
  for (const [x, w, top] of [
    [4.33, 1.24, 3.1],
    [-4.16, 1.24, 3.15],
  ]) {
    plain(x, floor, 0.5, w, top - floor, 0.04, glass)
    for (const s of both) box(x + s * (w / 2 - 0.03), floor, 0.16, 0.07, top - floor, 0.16, shadow)
    box(x, top - 0.02, 0.1, w + 0.14, 0.09, 0.14, grey)
  }
  // Curtains hang half drawn in the eastern door.
  finish('coat', () => {
    for (let i = 0; i < 9; i++)
      drum(
        4.86 - i * 0.075 - 0.02 * Math.sin(i * 2.3),
        floor + 0.05,
        0.34,
        0.045,
        2.35,
        0x55524e,
        7,
        0.75,
      )
  })
  // Leaves folded back beside both doors.
  plain(3.34, floor, 0.075, 0.68, 2.36, 0.03, 0x9d9a94)
  for (const s of both) plain(3.34 + s * 0.33, floor, 0.06, 0.025, 2.36, 0.025, 0x7d7a74)
  plain(-3.44, floor, 0.02, 0.05, 2.4, 0.26, 0xa5a39d)
  // The great window, with thin pale bars in its lower half.
  const [a, b, head] = [-1.52, 1.66, 4.2]
  const c = (a + b) / 2
  plain(c, floor, 0.42, b - a, head - floor, 0.04, glass)
  for (const x of [a + 0.11, b - 0.11]) box(x, floor, 0.2, 0.22, head - floor, 0.3, shadow)
  box(c, head - 0.17, 0.2, b - a, 0.17, 0.3, shadow)
  for (let i = -3; i <= 3; i++) plain(c + i * 0.4, floor, 0.33, 0.03, 2.3, 0.03, 0xa5a7ad)
  for (const y of [1.25, 2.45]) plain(c, y, 0.33, b - a - 0.4, 0.028, 0.03, 0x8f9299)
  // The lamp that hangs under the balcony.
  finish('paint', () => {
    drum(3.12, -0.02, -0.75, 0.05, 0.2, 0x4b4a48, 10)
    drum(3.12, -0.12, -0.75, 0.24, 0.1, 0x6f6d68, 20, 0.4)
    drum(3.12, -0.28, -0.75, 0.21, 0.16, 0xe8e3d4, 20, 1.1)
    drum(3.12, -0.44, -0.75, 0.1, 0.16, 0xe8e3d4, 20, 2.1)
  })
}

// Panels of the long sides, 1.12 m apart, with the clerestory over them.
function side(x: number) {
  const out = Math.sign(x)
  box(x, floor, deep / 2, 0.16, 0.36, deep - 0.4, 0xaca598)
  const pitch = (deep - 0.6) / 9
  for (let i = 0; i <= 9; i++) {
    const z = 0.3 + i * pitch
    if (i < 9) {
      plain(x, 1, z + pitch / 2, 0.12, 3.22, pitch - 0.012, pale)
      box(x, 4.22, z + pitch / 2, 0.07, 0.62, 0.036, shadow)
    }
    box(x + out * 0.075, 1, z, 0.03, 3.22, 0.05, 0x887e73)
    box(x, 4.2, z, 0.13, 1.4, 0.074, shadow)
  }
  for (const y of [4.2, 4.82, 5.52]) box(x, y, deep / 2, 0.15, 0.06, deep - 0.4, shadow)
}

function back() {
  plain(mid, floor, deep, wide - 0.4, 5.1, 0.12, pale)
  for (let i = 0; i <= 9; i++)
    box(west + 0.3 + (i * (wide - 0.6)) / 9, floor, deep + 0.08, 0.05, 5.1, 0.04, 0x887e73)
  // Double doors at the end of the bridge from the street.
  for (const s of both) {
    box(mid + s * 0.62, floor, deep + 0.09, 1.2, 2.5, 0.08, 0x80786a)
    plain(mid + s * 0.62, floor + 1.1, deep + 0.14, 0.8, 1.15, 0.02, glass)
  }
  box(mid, floor + 2.5, deep + 0.1, 2.7, 0.14, 0.14, grey)
}

// A deep grey band, a gap with blocks in it, and three steps of new wood.
function eaves() {
  const z = deep / 2
  const ring = (y: number, h: number, over: number, thick: number, tone: number) => {
    for (const s of both) {
      box(mid, y, z + s * (z + over - thick / 2), wide + 2 * over, h, thick, tone)
      box(mid + s * (wide / 2 + over - thick / 2), y, z, thick, h, deep + 2 * over - 2 * thick, tone)
    }
  }
  ring(5.72, 0.62, 0.3, 0.3, grey)
  ring(5.68, 0.07, 0.35, 0.36, 0xaaa496)
  ring(6.34, 0.13, 0.12, 0.12, shadow)
  for (const s of both) {
    for (let i = 0; i <= 28; i++) {
      const x = mid + (i / 28 - 0.5) * (wide + 0.5)
      box(x, 6.34, z + s * (z + 0.24), 0.07, 0.13, 0.3, fresh)
    }
    for (let i = 0; i <= 27; i++)
      box(mid + s * (wide / 2 + 0.24), 6.34, (i / 27 - 0.5) * (deep + 0.5) + z, 0.3, 0.13, 0.07, fresh)
  }
  ring(6.47, 0.13, 0.5, 0.6, fresh)
  ring(6.6, 0.12, 0.6, 0.7, 0xb39a74)
  ring(6.72, 0.11, 0.7, 0.8, 0xbfa67f)
  // The roof is flat and pale, with a square of dark glass in its middle.
  plain(mid, 6.52, z, wide + 0.2, 0.2, deep + 0.2, 0xcfc9bb)
  for (const s of both) {
    plain(mid + s * 1.9, 6.7, z, 0.12, 0.3, 4.12, 0xb9b3a6)
    plain(mid, 6.7, z + s * 2, 3.7, 0.3, 0.12, 0xb9b3a6)
  }
  plain(mid, 6.8, z, 3.7, 0.05, 3.9, 0x3b4246)
  for (let i = -2; i <= 2; i++) plain(mid + i * 0.62, 6.84, z, 0.04, 0.05, 3.9, 0x8b8a84)
  for (const x of [-0.65, 0.65]) plain(mid, 6.84, z + x, 3.7, 0.04, 0.04, 0x8b8a84)
  // Small round lamps along the foot of the band.
  finish('paint', () => {
    for (let i = 0; i <= 54; i++) drum(4.86 - i * 0.178, 5.6, -0.1, 0.034, 0.068, 0xf0ead9, 8)
  })
}

// The balcony hangs from the front and passes the western corner.
function balcony() {
  const jut = -1.56,
    [a, b] = [-5.85, 4.71]
  const c = (a + b) / 2,
    span = b - a
  box(c, 0.56, jut / 2, span, 0.09, -jut, grey)
  for (const x of [a + 0.25, -3, 0, 3, b - 0.2]) box(x, 0.36, jut / 2, 0.14, 0.2, -jut, shadow)
  // Thick uprights stand between every eight thin ones.
  const rail = (length: number) => {
    box(0, 0.6, 0, length, 0.35, 0.06, 0xa8936f)
    box(0, 1.84, 0, length, 0.075, 0.12, fresh)
    box(0, 0.95, 0, length, 0.05, 0.08, 0xa8936f)
    const n = Math.round(length / 0.135)
    for (let i = 0; i <= n; i++) {
      const thick = i === 0 || i === n || i % 9 === 4
      box(
        length * (i / n - 0.5),
        0.95,
        0,
        thick ? 0.09 : 0.034,
        0.9,
        thick ? 0.09 : 0.034,
        thick ? 0xb39c74 : [0xb9a47d, 0xad9871, 0xc0ab85][i % 3],
      )
    }
  }
  group(c, 0, jut, 0, () => rail(span))
  for (const x of [a, b]) group(x, 0, jut / 2, 90, () => rail(-jut))
}

// The photograph from the air shows a pale deck from the back to the street,
// where the wall along the quay leaves a gap for it (see landscape.ts).
export const houseBridge = { from: -65, to: -56.2 }
function bridge() {
  const [from, to] = [deep + 0.1, 14.99]
  // Along the bank the middle of the front stands at -61.13.
  const [a, b] = [houseBridge.from + 61.13, houseBridge.to + 61.13]
  const mid = (a + b) / 2
  const long = to - from
  finish('timber', () => {
    for (let i = 0; i < 24; i++) {
      const z = from + ((i + 0.5) * long) / 24
      part(
        mid,
        0.5 - 0.53 * (i / 23),
        z,
        b - a,
        0.05,
        long / 24 - 0.012,
        [0xb3a992, 0xaaa08a, 0xbab09a][(i * 5) % 3],
        0,
        Math.atan(0.53 / long),
      )
    }
  })
  for (const x of [a + 0.3, mid, b - 0.3]) {
    beam(x, 0.36, from, x, -0.2, to, 0.16, 0.26, shadow)
    box(x, ground, from + long * 0.5, 0.2, 6.35, 0.2, log)
  }
  for (const x of [a + 0.08, b - 0.08]) {
    for (const h of [0.5, 0.98]) beam(x, 0.52 + h, from, x, h, to, 0.06, 0.07, fresh)
    for (let i = 0; i <= 4; i++)
      box(x, 0.45 - 0.5 * (i / 4), from + 0.05 + (i / 4) * (long - 0.1), 0.08, 1.08, 0.08, fresh)
  }
}

// A73764X: a hoarding hides the feet of the western frame.
function hoarding() {
  const x = west - 0.75
  for (let i = 0; i < 31; i++) {
    const z = 3.05 + i * 0.248
    box(x, ground, z, 0.05, 3.24 - 0.07 * (i * 0.248), 0.24, i % 3 === 1 ? 0x898074 : 0x7f776d)
  }
  for (const z of [3, 5.5, 8, 10.6]) box(x + 0.09, ground, z, 0.115, 3.1 - 0.07 * (z - 3), 0.128, log)
}

// A point of the house in site metres.
export const onHall = (x: number, y: number, z: number) =>
  new T.Vector3(x, y, z)
    .applyAxisAngle(new T.Vector3(0, 1, 0), (-stands.bearing * Math.PI) / 180)
    .add(new T.Vector3(stands.x, 0, stands.z))

export function quayHall(scene: T.Scene) {
  group(stands.x, 0, stands.z, stands.bearing, () => {
    heading(scene)
    clerestory(scene)
    posts()
    front()
    side(east)
    side(west)
    back()
    eaves()
    balcony()
    bridge()
    hoarding()
  })
}
