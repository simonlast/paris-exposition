import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { levels } from '../../albert/quayLevels.ts'
import { meshGuard } from '../boatParts.ts'
import { beam, both, box, finish, group, relief } from '../../../kit/kit.ts'
import { wireEdges } from '../../../kit/wire.ts'
import { Strips } from './hullForm.ts'

// Parts that the boats of the Cours Albert Ier share. Heights are from the water.
export const water = -8
export const quay = levels.edge - water
export { shore } from './decks.ts'

// Points across the front, or a fine scalloped fringe along a side.
export function hem(
  length: number,
  pitch: number,
  deep: number,
  point: number,
  profile: (t: number) => number,
) {
  const v: number[] = []
  const n = Math.round(length / pitch)
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      m = (i + 0.5) / n
    const x = (t: number) => (t - 0.5) * length
    const p = [
      [x(a), profile(a), 0],
      [x(a), profile(a) - deep, 0],
      [x(b), profile(b) - deep, 0],
      [x(b), profile(b), 0],
    ]
    const tip = [x(m), profile(m) - deep - point, 0]
    for (const f of [
      [p[0], p[1], p[2]],
      [p[0], p[2], p[3]],
      [p[1], tip, p[2]],
    ]) {
      v.push(...f.flat())
      v.push(...f[0], ...f[2], ...f[1])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  g.name = 'Awning hem'
  return g
}

export function rope(a: number[], b: number[], sag: number) {
  const make = () => {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const low = from.clone().add(to).multiplyScalar(0.5)
    low.y -= sag * 2
    const g = new T.TubeGeometry(new T.QuadraticBezierCurve3(from, low, to), 16, 0.014, 5, false)
    g.name = 'Mooring line'
    return g
  }
  relief('mooring-line' + [...a, ...b, sag], make, 0, 0, 0, 1, 1, 1, 0xb3a282)
}

// The guard of the Amours barge, repeated over `n` bays and sheared to a slope.
export function slopingNet(long: number, drop: number, n: number, tall: number) {
  const guard = meshGuard()
  const bays = Array.from({ length: n }, (_, i) =>
    guard.clone().applyMatrix4(
      // prettier-ignore
      new T.Matrix4().set(
        long / n, 0, 0, (long * i) / n,
        drop / n, tall / 0.611, 0, (drop * i) / n,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ),
    ),
  )
  const net = mergeGeometries(bays)
  net.name = 'amours-net'
  return wireEdges(net)
}

// A gangway from the quay at z = 0 out over the water to `long`, down or up to
// `deck`. The floor is carried on two beams, with a net below each handrail.
export type Walk = {
  x: number
  from: number
  to: number
  deck: number
  wide: number
  paint: number
  dark: number
}
export function gangway({ x, from, to, deck, wide, paint, dark }: Walk) {
  const long = to - from + 0.7,
    drop = deck - quay - 0.04
  const slope = Math.atan2(drop, long),
    whole = Math.hypot(long, drop)
  const n = Math.max(3, Math.round(long / 1.5))
  const middle = quay + 0.04 + drop / 2
  group(x, 0, from - 0.5, 0, () => {
    finish('timber', () => {
      const boards = Math.round(whole / 0.2)
      for (let i = 0; i < boards; i++) {
        const t = (i + 0.5) / boards
        box(
          0,
          quay + drop * t,
          long * t,
          wide,
          0.04,
          whole / boards - 0.012,
          i % 3 ? 0x7a6650 : 0x6b5844,
          0,
          -slope,
        )
      }
      for (const k of both)
        box(k * (wide / 2 - 0.1), middle - 0.24, long / 2, 0.09, 0.18, whole, dark, 0, -slope)
    })
    finish('paint', () => {
      for (const k of both) {
        const side = k * (wide / 2 - 0.03)
        for (let i = 0; i <= n; i++)
          box(side, quay + (drop * i) / n, (long * i) / n, 0.055, 1.05, 0.055, paint)
        beam(side, quay + 1.07, 0, side, quay + drop + 1.07, long, 0.06, 0.05, paint)
        beam(side, quay + 0.16, 0, side, quay + drop + 0.16, long, 0.035, 0.035, paint)
        // The net hangs between the two rails and follows their slope.
        const key = ['gangway-net', long.toFixed(3), drop.toFixed(3)].join(' ')
        relief(key, () => slopingNet(long, drop, n, 0.89), side, quay + 0.18, 0, 1, 1, 1, 0xd9cfb8, 90)
      }
    })
  })
}

// A rowing boat moored to the quay, bow at x.
export function skiff(
  x: number,
  z: number,
  turn: number,
  long: number,
  hull: number,
  inner: number,
  cover = false,
) {
  group(x, 0, z, turn, () => {
    const s = new Strips({ long, half: long * 0.155, bow: long * 0.55, stern: long * 0.35, full: 2 })
    const top = (u: number) => 0.42 + 0.2 * (1 - u / long) ** 3 + 0.05 * (u / long) ** 3
    for (const k of both) {
      s.course('hull', k, 0, long, -0.25, top, -0.2, 0)
      s.course('inner', -k, 0.04, long - 0.04, 0.05, top, -0.12, -0.05)
      s.strake('rail', k, 0, long, (u) => top(u) - 0.03, 0.055, 0.03, -0.06)
    }
    s.deck('inner', 0.1, long - 0.05, 0.12, 0.1)
    if (cover) s.deck('cover', 0.03, long - 0.03, (u) => top(u) + 0.035, 0.02)
    s.hang('skiff' + long + ':' + hull + cover, {
      hull: [hull, 'paint'],
      inner: [inner, 'timber'],
      rail: [0x5b4632, 'timber'],
      ...(cover ? { cover: [0xcfc7b2, 'plain'] as [number, 'plain'] } : {}),
    })
    if (cover) return
    finish('timber', () => {
      for (const u of [0.24, 0.5, 0.76]) box(-u * long, 0.34, 0, 0.24, 0.035, long * 0.24, 0x8a6f50)
      for (const k of both) {
        beam(-0.2 * long, 0.42, k * 0.1, -0.86 * long, 0.44, k * 0.24, 0.045, 0.045, 0xa58a63)
        box(-0.84 * long, 0.4, k * 0.23, 0.5, 0.02, 0.12, 0xa58a63, k * 8)
      }
    })
  })
}
