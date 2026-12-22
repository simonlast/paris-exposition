import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { decodeCast, lightCasts, sculpture, unseen } from '../src/sculpture.ts'
import { sites } from '../src/sculptureSites.ts'
import { lightStatues } from '../tools/statues.mjs'

const full = (name) => decodeCast(new Uint8Array(readFileSync(`public/sculpture/${name}.bin`)).buffer, name)
const light = lightCasts(new Uint8Array(lightStatues('.')))

test('The light file holds the light shape of every statue, number for number', () => {
  for (const name of new Set(sites.map((s) => s.cast))) {
    const { far } = full(name),
      own = light.get(name).far
    assert.equal(own.userData.unit, far.userData.unit)
    assert.deepEqual(own.index.array, far.index.array)
    for (const key of ['position', 'normal'])
      assert.deepEqual(own.attributes[key].array, far.attributes[key].array)
  }
})
test('A statue that waits for its full shape is drawn light from every distance', () => {
  const scene = new T.Scene()
  const maps = () => ({ normals: new T.Texture(), shade: new T.Texture() })
  const stock = new Map([...light].map(([name, cast]) => [name, { ...cast, ...maps(), late: true }]))
  const { waiting } = sculpture(scene, stock)
  assert.equal(waiting.length, sites.length)
  scene.updateMatrixWorld(true)
  const eye = new T.PerspectiveCamera()
  for (const { lod, near, far } of waiting) {
    eye.position.copy(lod.position)
    eye.updateMatrixWorld()
    lod.update(eye)
    assert.ok(far.visible && !near.visible)
  }
})
test('A statue changes only where nobody sees it, or before someone who stands and waits', () => {
  assert.ok(unseen(60, 55, true, 0, 0))
  assert.ok(unseen(5, 55, false, 0, 0))
  assert.ok(unseen(5, 55, true, 3, 0))
  assert.ok(!unseen(5, 55, true, 0, 1))
  assert.ok(unseen(5, 55, true, 0, 3))
})
