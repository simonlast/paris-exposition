import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'

test('A set shows the level that three shows, and touches only what changes', async () => {
  const three = T.LOD.prototype.update
  await import('../src/marquetry/levels.ts')
  assert.notEqual(T.LOD.prototype.update, three)
  let touched = 0
  const make = () => {
    const lod = new T.LOD()
    for (const [distance, hysteresis] of [
      [0, 0],
      [10, 0.1],
      [25, 0],
      [60, 0.2],
    ])
      lod.addLevel(new T.Object3D(), distance, hysteresis)
    return lod
  }
  const [a, b] = [make(), make()]
  for (const { object } of b.levels) {
    let value = object.visible
    Object.defineProperty(object, 'visible', { get: () => value, set: (n) => ((value = n), touched++) })
  }
  const camera = new T.PerspectiveCamera()
  let before = -1
  for (let i = 0; i < 400; i++) {
    camera.position.x = 40 + 45 * Math.sin(i * 0.37) * Math.cos(i * 0.011)
    camera.zoom = i % 50 < 40 ? 1 : 1.7
    camera.updateMatrixWorld()
    three.call(a, camera)
    touched = 0
    b.update(camera)
    assert.deepEqual(
      b.levels.map((l) => l.object.visible),
      a.levels.map((l) => l.object.visible),
    )
    assert.equal(b.getCurrentLevel(), a.getCurrentLevel())
    if (b.getCurrentLevel() === before) assert.equal(touched, 0)
    before = b.getCurrentLevel()
  }
})
