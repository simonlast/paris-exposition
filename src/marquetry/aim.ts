import * as T from 'three'
import type { Copy, Lists } from './lists.ts'
import type { Shape } from './store.ts'

/**
 * How far a shader bends, at most, any vertex of a shape that lies in the ball given: x, y, z and
 * radius, all as the shape has them.
 */
export type Bends = (x: number, y: number, z: number, radius: number) => number
/** A shape set somewhere, as the card wants to know it. */
export type Stood = Copy & {
  /** Three rows of four numbers that place it. */
  rows: ArrayLike<number>
  /** By how much it is stretched here at most. */
  most: number
  moves?: number
  bends?: Bends
  /** Whether it is made of many small loose parts, as leaves are. */
  massed?: boolean
  /** Whether it may ever stand elsewhere (`move`). */
  travels?: boolean
}
/** The same with what is needed to look at it from the processor. */
export type Placed = Copy & {
  box: T.Box3
  place: ArrayLike<number>
  // The way into its own space, and by how much it is stretched here.
  back: T.Matrix4
  most: number
  least: number
  /** How far the shader carries a vertex of it at most, if that is known. */
  moves?: number
  bends?: Bends
}
/**
 * As box.applyMatrix4, for a matrix that only places, turns and stretches. Three moves all eight
 * corners. The ends of each part of the sums come to the same, to the last bit.
 */
export function boxMoved(box: T.Box3, { elements: m }: T.Matrix4, to: T.Box3) {
  const { min, max } = box
  if (max.x < min.x || max.y < min.y || max.z < min.z) return to.copy(box)
  const { x: ax, y: ay, z: az } = min,
    { x: bx, y: by, z: bz } = max
  const end = (a: number, b: number, c: number, d: number, least: boolean) => {
    const x = least === a > 0 ? ax * a : bx * a
    const y = least === b > 0 ? ay * b : by * b
    const z = least === c > 0 ? az * c : bz * c
    return x + y + z + d
  }
  to.min.set(
    end(m[0], m[4], m[8], m[12], true),
    end(m[1], m[5], m[9], m[13], true),
    end(m[2], m[6], m[10], m[14], true),
  )
  to.max.set(
    end(m[0], m[4], m[8], m[12], false),
    end(m[1], m[5], m[9], m[13], false),
    end(m[2], m[6], m[10], m[14], false),
  )
  return to
}
export function placedAt(place: T.Matrix4, shape: Shape, base: number, box: T.Box3): Placed {
  const { x, y, z } = new T.Vector3().setFromMatrixScale(place)
  return {
    box,
    place: place.elements,
    back: place.clone().invert(),
    most: Math.max(x, y, z),
    least: Math.min(x, y, z),
    base,
    shape,
  }
}
export type View = {
  frustum: T.Frustum
  /** Where the eye is. */
  eye: T.Vector3
  /** The size of a unit, one unit away, in pixels. */
  focal: number
  /** How far off a piece may be, in pixels. */
  error: number
  /** For a view from the sun, where everything is equally far: the width of a pixel. */
  texel?: number
  /** Whether something in this box is behind something else. */
  hidden?: (box: T.Box3) => boolean | undefined
}
const sides = Array.from({ length: 6 }, () => new T.Plane())
const middle = new T.Vector3(),
  ball = new T.Sphere(),
  round = new T.Box3()

function ballOf({ place: m, most, shape }: Placed, piece: number) {
  const list = shape.ball
  const x = list[4 * piece],
    y = list[4 * piece + 1],
    z = list[4 * piece + 2]
  ball.center.set(
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  )
  ball.radius = list[4 * piece + 3] * most
  return ball
}
export const inView = (frustum: T.Frustum) => (copy: Copy, piece: number) =>
  frustum.intersectsSphere(ballOf(copy as Placed, piece))

/**
 * Put the pieces of one copy that are in view in the lists, each as fine as its
 * distance needs. Tells how many triangles of it are drawn.
 */
export function aim(lists: Lists, copy: Placed, view: View, strain = 1) {
  const { box, place: m, back, most, least, shape } = copy
  const { eye, focal, error, texel, hidden } = view
  let slope: number
  if (texel) {
    // Fine enough for the picture that is lit by it: what is drawn there is finer,
    // and must not stand in its own shade.
    middle.addVectors(box.min, box.max).multiplyScalar(0.5)
    middle.y += 1e4
    slope = (0.2 * texel * least) / (1e4 * most)
  } else {
    middle.copy(eye)
    slope = (error * least) / (most * focal)
  }
  slope *= strain
  const away = box.distanceToPoint(middle) / most
  const seen = lists.aim(copy, middle.applyMatrix4(back), away, slope)
  let { triangles } = seen
  const { cut, slot } = seen
  if (seen.held === cut.length) return triangles
  // The sides of the view, in the space of the shape. Lengths stay as they are here.
  const many = shape.count.length > 8
  if (many)
    view.frustum.planes.forEach(({ normal: { x, y, z }, constant }, i) => {
      sides[i].normal.set(
        x * m[0] + y * m[1] + z * m[2],
        x * m[4] + y * m[5] + z * m[6],
        x * m[8] + y * m[9] + z * m[10],
      )
      sides[i].constant = x * m[12] + y * m[13] + z * m[14] + constant
    })
  const balls = shape.ball
  pieces: for (let i = 0; i < cut.length; i++) {
    if (slot[i] >= 0) continue
    const k = 4 * cut[i]
    if (many) {
      const x = balls[k],
        y = balls[k + 1],
        z = balls[k + 2],
        r = balls[k + 3] * most
      for (const { normal, constant } of sides)
        if (normal.x * x + normal.y * y + normal.z * z + constant < -r) continue pieces
      if (hidden?.(ballOf(copy, cut[i]).getBoundingBox(round))) continue
    }
    lists.show(seen, i)
    triangles += shape.count[cut[i]] / 3
  }
  return triangles
}
