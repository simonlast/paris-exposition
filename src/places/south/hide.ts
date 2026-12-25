// A dressed skin lying on a floor: its leather cut along an outline, and hair in tufts
// that lie down along it and stand up in drifts.
import * as T from 'three'
import { clamp, dice, ease, painted, sown } from '../../kit/southKit.ts'
import { cloud, mix } from './plumet.ts'

type Point = readonly [number, number]
type Coat = {
  // The way the hair lies, in radians from +z toward +x.
  lie: number
  // Tufts to the square metre, and the length of one.
  dense: number
  long: number
  dark: number
  light: number
  seed: number
}
// How far a point lies inside the outline.
const inside = (line: Point[], x: number, z: number) => {
  let within = false,
    near = 9
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [a, b] = line[i],
      [c, d] = line[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) within = !within
    const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))
    near = Math.min(near, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)))
  }
  return within ? near : -near
}
export function hide(line: Point[], { lie, dense, long, dark, light, seed }: Coat) {
  const roll = dice(seed)
  const shape = new T.Shape(line.map(([x, z]) => new T.Vector2(x, -z)))
  const leather = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, 0.012, 0)
  leather.deleteAttribute('uv')
  const tuft = new T.BufferGeometry()
  tuft.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.0032, 0, 0, 0.0032, 0, 0, 0.0018, 0.017, 0.02, -0.0018, 0.017, 0.02, 0, 0.018, 0.05],
      3,
    ),
  )
  tuft.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 2, 1, 0, 3, 2, 0, 4, 2, 3])
  tuft.computeVertexNormals()
  // Lit as one coat and not blade by blade.
  const n = tuft.attributes.normal
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.94, 0.34)
  const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])]
  const [x0, z0] = [Math.min(...xs), Math.min(...zs)],
    [w, d] = [Math.max(...xs) - x0, Math.max(...zs) - z0]
  const frames: T.Matrix4[] = []
  const m = new T.Matrix4(),
    turn = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < dense * w * d; i++) {
    const x = x0 + w * roll(),
      z = z0 + d * roll(),
      deep = inside(line, x, z)
    if (deep < 0.004) continue
    let way = lie + 1.5 * (cloud(x * 3.2, z * 3.2) - 0.5)
    // Along the edge it falls outward over the leather.
    if (deep < 0.05) {
      const out = Math.atan2(deep - inside(line, x + 0.004, z), deep - inside(line, x, z + 0.004))
      const by = Math.atan2(Math.sin(out - way), Math.cos(out - way))
      way += by * ease(0.05, 0.01, deep)
    }
    way += 0.7 * (roll() - 0.5)
    const size = (0.75 + 0.6 * roll()) * (long / 0.05)
    m.compose(
      new T.Vector3(x, 0.01 + 0.022 * ease(0, 0.12, deep) * (0.6 + 0.8 * cloud(x * 9, z * 9)), z),
      turn.setFromAxisAngle(up, way),
      new T.Vector3(size, size * (0.7 + 0.5 * ease(0, 0.1, deep)), size),
    )
    frames.push(m.clone())
  }
  const parts = [
    painted(leather, dark),
    sown(tuft, frames, (x, y, z) =>
      mix(dark, light, clamp(0.12 + 6 * (y - 0.02) + 0.55 * (cloud(x * 60, z * 60) - 0.3))),
    ),
  ]
  return parts
}
