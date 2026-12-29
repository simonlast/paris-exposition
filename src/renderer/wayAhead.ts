import * as T from 'three'

/**
 * Where an eye on the way will be some pictures later. A mirror takes several pictures to draw, and
 * one that is drawn for where the eye is now is old before it is whole.
 */
export function wayAhead() {
  const step = { place: new T.Vector3(), way: new T.Quaternion() },
    before = { place: new T.Vector3(), way: new T.Quaternion() },
    turned = new T.Quaternion(),
    axis = new T.Vector3()
  return {
    /** Tells it of every picture. */
    follow({ position, quaternion }: T.PerspectiveCamera) {
      step.place.subVectors(position, before.place)
      step.way.copy(quaternion).multiply(before.way.invert())
      // A leap tells nothing about the way.
      if (step.place.length() > 0.5) step.place.set(0, 0, 0)
      before.place.copy(position)
      before.way.copy(quaternion)
    },
    later(eye: T.PerspectiveCamera, pictures: number) {
      const then = new T.PerspectiveCamera().copy(eye, false)
      then.position.addScaledVector(step.place, pictures)
      const { x, y, z, w } = step.way
      const sine = Math.hypot(x, y, z) * Math.sign(w || 1)
      // It never looks so far ahead that what is in view now is out of its picture.
      if (Math.abs(sine) > 1e-6)
        then.quaternion.premultiply(
          turned.setFromAxisAngle(
            axis.set(x, y, z).divideScalar(sine),
            Math.min(0.2, 2 * pictures * Math.asin(Math.min(1, Math.abs(sine)))),
          ),
        )
      then.updateMatrixWorld()
      return then
    },
  }
}
