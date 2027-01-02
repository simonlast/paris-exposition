import * as T from 'three'

const clip = new T.Matrix4()

/**
 * Sides that hold whatever can throw a shadow into what a camera sees: its own ones that one can't
 * leave by going towards the sun, and those through its edges along the light. All of them pass
 * through what is in view, so nothing whose shadow is seen lies outside of any.
 */
export function castsInto(view: T.PerspectiveCamera, sun: T.Vector3) {
  clip.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
  const { planes } = new T.Frustum().setFromProjectionMatrix(
    clip,
    view.coordinateSystem,
    view.reversedDepth,
  )
  const from = new T.Vector3().setFromMatrixPosition(view.matrixWorld)
  const edges = [-1, 1].flatMap((x) =>
    [-1, 1].map((y) => new T.Vector3(x, y, 0.5).unproject(view).sub(from).normalize()),
  )
  const sides = planes.filter(({ normal }) => normal.dot(sun) >= 0)
  for (const edge of edges) {
    const normal = new T.Vector3().crossVectors(edge, sun)
    if (normal.length() < 1e-3) continue
    normal.normalize()
    if (edges.some((other) => other.dot(normal) < -1e-6)) normal.negate()
    if (edges.some((other) => other.dot(normal) < -1e-6)) continue
    sides.push(new T.Plane().setFromNormalAndCoplanarPoint(normal, from))
  }
  return sides
}

/** The two of them that together leave out most of a map of the sun. */
export function sharpestTwo(sides: T.Plane[], map: T.OrthographicCamera, height: number) {
  const { elements } = map.matrixWorld
  const down = new T.Vector3(-elements[8], -elements[9], -elements[10])
  const spots: T.Vector3[] = []
  for (let i = 0; i < 81; i++) {
    const spot = new T.Vector3((i % 9) / 4 - 1, Math.floor(i / 9) / 4 - 1, 0).unproject(map)
    spots.push(spot.addScaledVector(down, (height - spot.y) / (down.y || -1)))
  }
  let best: T.Plane[] = [],
    most = 0
  const out = sides.map((side) => spots.map((spot) => side.distanceToPoint(spot) < 0))
  for (let a = 0; a < sides.length; a++)
    for (let b = a; b < sides.length; b++) {
      const many = spots.filter((_, i) => out[a][i] || out[b][i]).length
      if (many > most) [best, most] = [a === b ? [sides[a]] : [sides[a], sides[b]], many]
    }
  return best
}
