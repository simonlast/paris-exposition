import * as T from 'three'
import { later } from 'virtual:shapes'
import { reachOf } from '../../renderer/later.ts'

/** What stands around a visitor when the site opens. `focal` is in pixels. */
export type Around = { eye: T.Vector3; view: T.Frustum; focal: number }
// Behind the visitor, wait only for what is this close, in metres. The rest comes
// before anyone has turned round.
const close = 30

const ball = new T.Sphere()
/** The files with shapes whose light version would show. Without `around`, all. */
export function neededAt(around?: Around) {
  return later.flatMap(({ shapes }, file) => {
    const needed = shapes.some((shape) => {
      if (!around) return true
      const reach = reachOf(shape, around.focal)
      return shape.balls.some(([x, y, z, r]) => {
        ball.set(ball.center.set(x, y, z), r)
        const away = ball.distanceToPoint(around.eye)
        return away < Math.min(close, reach) || (away < reach && around.view.intersectsSphere(ball))
      })
    })
    return needed ? [file] : []
  })
}
