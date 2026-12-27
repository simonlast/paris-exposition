import * as T from 'three'
import { Finish, type Mass } from './mass.ts'

// Parts that the stone bridges west of the fair share.

// A block that is also seen from the water, so it has an underside. What stands on it covers the
// place `under`, west to east and then north to south: no top is drawn there, or the two would
// fight for the same dots from the air.
export function solid(
  m: Mass,
  x: number,
  y: number,
  z: number,
  wide: number,
  high: number,
  deep: number,
  tint: number,
  finish = Finish.stone,
  under?: [number, number, number, number],
) {
  const a = x - wide / 2,
    b = x + wide / 2,
    c = z - deep / 2,
    d = z + deep / 2,
    e = y + high
  if (!under) m.box(x, y, z, wide, high, deep, tint, finish)
  else {
    m.quad([a, y, d], [b, y, d], [b, e, d], [a, e, d], tint, finish, 0, y)
    m.quad([b, y, c], [a, y, c], [a, e, c], [b, e, c], tint, finish, 0, y)
    m.quad([b, y, d], [b, y, c], [b, e, c], [b, e, d], tint, finish, 0, y)
    m.quad([a, y, c], [a, y, d], [a, e, d], [a, e, c], tint, finish, 0, y)
    const [p, q] = under.slice(0, 2).map((v) => Math.min(b, Math.max(a, v)))
    const [r, s] = under.slice(2).map((v) => Math.min(d, Math.max(c, v)))
    for (const [x0, x1, z0, z1] of [
      [a, b, c, r],
      [a, b, s, d],
      [a, p, r, s],
      [q, b, r, s],
    ])
      if (x1 - x0 > 1e-6 && z1 - z0 > 1e-6)
        m.quad([x0, e, z1], [x1, e, z1], [x1, e, z0], [x0, e, z0], tint, finish)
  }
  m.quad([a, y, c], [b, y, c], [b, y, d], [a, y, d], tint, finish)
}

// A wall that goes round a pier with round ends. The profile runs upward as [half its thickness, height, colour].
// `blunt` flattens the ends: 1 is a half circle. With `one` only the end towards +z is round.
export function round(
  m: Mass,
  x: number,
  reach: number,
  profile: [number, number, number][],
  blunt = 1,
  one = false,
) {
  const sides = 20
  const plan: [number, number, number, number][] = []
  for (const s of [1, -1])
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides - 0.5) * Math.PI + (s < 0 ? Math.PI : 0)
      plan.push([Math.sin(a), s < 0 && one ? 0 : Math.cos(a), s * reach, 0])
    }
  plan.push(plan[0])
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1],
      [r1, y1, tint] = profile[i]
    const size = Math.hypot(y1 - y0, r0 - r1) || 1,
      flat = (y1 - y0) / size,
      up = (r0 - r1) / size
    let run = 0,
      before: number[] | undefined
    plan.forEach(([s, c, z], k) => {
      if (k) {
        const [a, b, d] = plan[k - 1]
        run += Math.hypot((s - a) * r0, (c - b) * r0 * blunt + z - d)
      }
      const length = Math.hypot(s * blunt, c) || 1,
        nx = (s * blunt * flat) / length,
        nz = (c * flat) / length
      const row = [
        m.vertex(x + s * r0, y0, z + c * r0 * blunt, nx, up, nz, run, y0, tint, Finish.stone),
        m.vertex(x + s * r1, y1, z + c * r1 * blunt, nx, up, nz, run, y1, tint, Finish.stone),
      ]
      if (before) m.face(before[0], row[0], row[1], before[1])
      before = row
    })
  }
}

// `spots` along the bridge, up, and across it. Everything on the other face is turned about.
export function repeat(
  name: string,
  part: Mass,
  material: T.Material,
  spots: T.Vector3Tuple[],
  bridge: { x: number; z: number; bearing: number },
) {
  const site = new T.Matrix4()
    .makeRotationY((-bridge.bearing * Math.PI) / 180)
    .setPosition(bridge.x, 0, bridge.z)
  const mesh = new T.InstancedMesh(part.shape(), material, spots.length)
  mesh.name = name
  spots.forEach(([x, y, z], i) =>
    mesh.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationY(z > 0 ? 0 : Math.PI)
        .setPosition(x, y, z)
        .premultiply(site),
    ),
  )
  mesh.computeBoundingSphere()
  mesh.receiveShadow = true
  // District gives every other set the plaster of the fair, and this finish is that of all monuments.
  mesh.userData.customFinish = true
  return mesh
}
