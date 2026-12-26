import * as T from 'three'
import { bridgePoint, surveyPitch } from '../../archive/surveys/bridgeSurvey.ts'
import { Masonry } from './quayStone.ts'

// Rol 751 x6580–6730, y2640–3870. One dark upright crosses the last
// swag but passes behind the stone drip. Its upper mouth is open. The
// lower bend disappears at the arris. Function and hidden run unknown.
export function quayPipe(scene: T.Scene) {
  const cast = new Masonry()
  const x = -23.975,
    z = 58.053
  const bottom = new T.Vector3(x + 0.073, -2.72, z + 0.015)
  const top = new T.Vector3(x, 1.64, z)
  // Straight runs share their final rings with the round bend. The
  // upper pipe needs caps, the two ends of the lower one enter pilasters.
  function elbow(
    a: T.Vector3,
    corner: T.Vector3,
    b: T.Vector3,
    radius: number,
    n: number,
    caps: boolean,
  ) {
    const toward = (p: T.Vector3) =>
      corner.clone().addScaledVector(p.clone().sub(corner).normalize(), radius * 2.1)
    const curve = new T.QuadraticBezierCurve3(toward(a), corner, toward(b))
    const axis = a.clone().sub(corner).cross(b.clone().sub(corner)).normalize()
    const g = new T.CylinderGeometry(radius, radius, 1, n, 6, !caps)
    const { position, normal } = g.attributes
    const offset = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const t = 0.5 - position.getY(i)
      const q = T.MathUtils.clamp((t * 6 - 1) / 4, 0, 1)
      const p = t === 0 ? a : t === 1 ? b : curve.getPoint(q)
      const up = curve.getTangent(q).negate()
      const right = axis.clone().cross(up)
      const u = position.getX(i),
        v = position.getZ(i)
      offset.copy(axis).multiplyScalar(u).addScaledVector(right, v)
      position.setXYZ(i, p.x + offset.x, p.y + offset.y, p.z + offset.z)
      if (normal.getY(i)) offset.copy(up).multiplyScalar(normal.getY(i))
      else offset.normalize()
      normal.setXYZ(i, offset.x, offset.y, offset.z)
    }
    cast.add(g)
  }
  function band(a: T.Vector3, b: T.Vector3, t: number, radius: number, width: number) {
    const p = a.clone().lerp(b, t)
    const g = new T.CylinderGeometry(radius, radius, width, 10)
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()),
    )
    cast.add(g.translate(p.x, p.y, p.z))
  }
  elbow(top, bottom, bottom.clone().add(new T.Vector3(0.093, 0, 0.35)), 0.069, 12, true)
  band(top, bottom, 0.074, 0.075, 0.03)

  // A separate heavier elbow appears below the transverse beam in 751,
  // x6410–6670, y3910–4090. The glint in A73764X near x1573 constrains
  // its depth weakly. Fade into the adjacent pilasters at the obscured ends.
  const at = (u: number, h: number, b: number) => {
    const point = bridgePoint(u, b)
    return new T.Vector3(point.x, h, point.z)
  }
  const first = at(-19.96, -4.05, 13.5 * surveyPitch)
  const low = at(-19.24, -4.725, 49.66)
  const last = at(-19.995, -3.135, 14.5 * surveyPitch)
  elbow(first, low, last, 0.14, 9, false)
  band(first, low, 0.735, 0.165, 0.073)
  band(low, last, 0.263, 0.155, 0.046)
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
