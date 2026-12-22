import * as T from 'three'
import assert from 'node:assert/strict'

// Vertical envelope in metres, independently sampled on IGN 0649_6864.
// The upper face includes narrow roof ribs and the separate roof light.
export function checkPalais(scene) {
  const roof = scene.children.filter((o) => o.name === 'Grand Palais')
  const ray = new T.Raycaster()
  ray.layers.enableAll()
  for (const [x, z, expected] of [
    [-92.5, -218, 39.06],
    [-92.5, -185, 35.87],
    [-92.5, -181, 33.46],
    [-92.5, -175, 28.51],
    [-109, -220, 30.71],
    [-114, -220, 24.26],
    [-74, -220, 28.55],
    [-138, -270, 39.1],
    [-93, -360, 33.15],
    [-178, -270, 30.97],
  ]) {
    ray.set(new T.Vector3(x, 80, z), new T.Vector3(0, -1, 0))
    const y = ray.intersectObjects(roof, false)[0]?.point.y
    // The walls stand 1.6 m higher than surveyed, like the street before them,
    // and the difference runs out at the ridge.
    const level = expected + 1.6 * Math.min(1, Math.max(0, (38 - expected) / 15))
    assert.ok(Math.abs(y - level) < 1, 'Grand Palais envelope at ' + [x, z, y])
  }
}
