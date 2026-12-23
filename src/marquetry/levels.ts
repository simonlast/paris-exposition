import * as T from 'three'

// Three shows the first level of a set, then hides it again on the way to the right one.
// Whoever watches `visible` hears of two changes for each of hundreds of sets, in every
// picture, though nothing changed. This finds the same level and only touches the levels
// that change.
const eye = new T.Vector3(),
  at = new T.Vector3()
T.LOD.prototype.update = function (camera) {
  const { levels } = this
  if (levels.length < 2) return
  eye.setFromMatrixPosition(camera.matrixWorld)
  const away =
    eye.distanceTo(at.setFromMatrixPosition(this.matrixWorld)) /
    (camera as unknown as { zoom: number }).zoom
  let i = 1
  for (; i < levels.length; i++) {
    const { distance, hysteresis, object } = levels[i]
    if (away < (object.visible ? distance - distance * hysteresis : distance)) break
  }
  ;(this as unknown as { _currentLevel: number })._currentLevel = i - 1
  levels.forEach(({ object }, k) => {
    if (object.visible !== (k === i - 1)) object.visible = k === i - 1
  })
}
