import * as T from 'three'
import { Masonry } from './quayStone.ts'

// Rol 751 x6580–6730, y2640–3870. One dark upright crosses the last
// swag but passes behind the stone drip. Its upper mouth is open. The
// lower bend disappears at the arris. Function and hidden run unknown.
export function quayPipe(scene: T.Scene) {
  const cast = new Masonry()
  const x = -23.975,
    z = 58.053
  const bottom = new T.Vector3(x + 0.073, -2.56, z + 0.015)
  const top = new T.Vector3(x, 1.64, z)
  const r = 0.069
  function tube(a: T.Vector3, b: T.Vector3, radius: number, n = 14) {
    const d = b.clone().sub(a)
    const g = new T.CylinderGeometry(radius, radius, d.length(), n)
    const p = a.clone().lerp(b, 0.5)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))
    cast.add(g.translate(p.x, p.y, p.z))
  }
  tube(bottom, top, r)
  tube(top.clone().lerp(bottom, 0.073), top.clone().lerp(bottom, 0.08), r + 0.005)
  const join = new T.Vector3(bottom.x, -2.72, bottom.z)
  const bend = new T.Vector3(bottom.x + 0.045, join.y, bottom.z + 0.17)
  cast.add(new T.TubeGeometry(new T.QuadraticBezierCurve3(bottom, join, bend), 6, r, 14))
  tube(bend, new T.Vector3(bend.x + 0.048, join.y, bend.z + 0.18), r)
  // Small projecting socket, with an actual recessed bore.
  const mouth = new T.Vector3(x - 0.127, 1.567, z - 0.018)
  const socket = new T.LatheGeometry(
    [
      new T.Vector2(0.041, 0.104),
      new T.Vector2(0.041, 0.014),
      new T.Vector2(0.045, 0.012),
      new T.Vector2(0.045, 0.002),
      new T.Vector2(0.043, 0),
      new T.Vector2(0.034, 0),
      new T.Vector2(0.033, 0.003),
      new T.Vector2(0.033, 0.095),
    ],
    14,
  )
  socket.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0.14).normalize()),
  )
  cast.add(socket.translate(mouth.x, mouth.y, mouth.z))
  const mesh = cast.finish(
    scene,
    new T.MeshStandardMaterial({
      color: 0x343433,
      roughness: 0.59,
      metalness: 0.32,
      vertexColors: true,
    }),
  )
  mesh.name = 'Southwest upright'
}
